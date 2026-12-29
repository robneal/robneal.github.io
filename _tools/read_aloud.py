#!/usr/bin/env python3
"""
Make the recording for the About section, or use one you made yourself.

    python3 _tools/read_aloud.py --script            what to read out loud
    python3 _tools/read_aloud.py --from me.m4a       use your own recording of it
    python3 _tools/read_aloud.py                     have the AI voice read it

All three need ffmpeg and:  pip install numpy soundfile
The AI voice also needs:    pip install sherpa-onnx
and its model, about 130 MB, unpacked next to where you run this:
    https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2

Either way it writes audio/about-me.mp3, puts every sentence's start time into
index.html, and saves how loud the voice is from moment to moment, which is what
moves the bars on the player. Leave a short breath between sentences when you
record. That's how it finds them.

The voice is Supertonic 3's M3, a low, steady American one. It runs on your
computer, so nothing is sent anywhere and it costs nothing.
"""
import glob
import html.parser
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'audio', 'about-me')
VOICE = 7     # M3. The men are 5 to 9
SPEED = .87
STEP = .08    # seconds between loudness readings

# The page is written to be scanned. This is the same thing the way you'd say it,
# keyed by how each sentence on the page starts. No match, and it's read as is.
SAY = [
	('I studied information technology',
		'I studied information technology at Rutgers, with a minor in entrepreneurship, where I helped run RISE Weekend, a thirty-six hour startup competition.'),
	('After graduation',
		'After graduation, I worked as an engineer at a medical publisher, a big investment company, a crypto startup, and a fitness platform.'),
	('I also run my own',
		'I also run my own marketing consultancy, to help others solve the right problem.'),
	('Outside of work',
		'Outside of work, I enjoy salsa dancing, figure drawing, painting, psychology, teaching, volunteering, and comedy, both stand-up and improv.'),
	('Daxko',
		'Most recently, I was the tech lead for SugarWOD, at Daxko, from twenty twenty-two to twenty twenty-six.'),
	('Led the web app',
		'I led the web app and the Node backend, for a platform with over one point two million athletes, and more than thirty thousand gyms.'),
	('Worked with DevOps',
		'I worked with our DevOps team to move it from Heroku to Kubernetes.'),
	('Mentored two',
		'And I mentored two developers. One of them is a senior engineer now.'),
	('Mem Protocol',
		'Before that, I was at Mem Protocol, from twenty twenty-one to twenty twenty-two.'),
	('Owned the Next.js',
		'I owned the Next.js and GraphQL front end of a Web3 question and answer app, and decentralized identity platform. I also worked on its Solidity contracts, on Polygon.'),
	('The demos',
		'The demos I built helped secure a three point one million dollar seed round, led by a16z.'),
	('Vanguard',
		'From twenty nineteen to twenty twenty-one, I was at Vanguard.'),
	('Built the UI',
		'I built the interface and the APIs that teams across the company used to launch A/B tests.'),
	('Created Dexter',
		'I created Dexter, a command line tool that handled compliant deployments to AWS, for more than fifteen teams.'),
	('Shipped design',
		'And I shipped design system components, and pages that get some of Vanguard’s highest traffic.'),
	('Wolters Kluwer',
		'And from twenty seventeen to twenty nineteen, I was at Wolters Kluwer.'),
	('Moved Nursing',
		'I moved NursingCenter.com to a component library, with its own style guide, and rewrote the CSS.'),
	('Designed and built',
		'And I designed and built the components, working with designers, .NET developers, and product managers.'),
]

# How the AI voice needs some names spelled to say them right.
SOUNDS = [
	('RISE Weekend', 'Rise Weekend'),
	('SugarWOD', 'Sugar Wahd'),
	('Daxko', 'Dax co'),
	('Next.js', 'Next Jay Ess'),
	('Web3', 'Web Three'),
	('a16z', 'A sixteen Z'),
	('A/B tests', 'A-B tests'),
	('Wolters Kluwer', 'Wolters Clewer'),
	('NursingCenter.com', 'Nursing Center dot com'),
	('.NET', 'dot net'),
]


class Sentences(html.parser.HTMLParser):
	"""Everything with class="said" on the page: [name of its section, words, whether it opens a take]."""

	def __init__(self):
		super().__init__()
		self.found, self.depth, self.tag, self.fresh = [], 0, None, False

	def handle_starttag(self, tag, attrs):
		if self.depth:
			self.depth += tag == self.tag
			if tag != 'span':
				self.found[-1][1] += ' '  # a job's name and role are on two lines
		elif tag == 'p':
			# A new paragraph opens a take, unless it goes with the job named above it.
			self.fresh = 'job__about' not in (dict(attrs).get('class') or '')
		elif 'said' in (dict(attrs).get('class') or '').split():
			part = dict(attrs).get('data-part')
			self.depth, self.tag = 1, tag
			self.found.append([part, '', bool(part) or self.fresh])
			self.fresh = False

	def handle_endtag(self, tag):
		if self.depth and tag == self.tag:
			self.depth -= 1

	def handle_data(self, data):
		if self.depth:
			self.found[-1][1] += data


def spoken(text):
	for start, said in SAY:
		if text.startswith(start):
			return said
	return text


def sounds(text):
	for written, said in SOUNDS:
		text = text.replace(written, said)
	return text


def loudness(sound, rate, step):
	import numpy as np
	size = int(step * rate)
	return np.sqrt([np.mean(sound[i:i + size] ** 2) for i in range(0, max(1, len(sound) - size), size)])


def line_up(sound, rate, lines):
	"""When each line starts. Every line should take time in step with its length,
	so this picks the pauses that fit best, and prefers the longer ones."""
	import numpy as np
	level = loudness(sound, rate, .01)
	quiet = level < max(.004, np.percentile(level, 90) * .06)
	talk = np.where(~quiet)[0]
	first, last = talk[0] / 100, (talk[-1] + 1) / 100
	pauses, i = [], talk[0]
	while i < talk[-1]:
		j = i
		while quiet[j]:
			j += 1
		if j - i >= 12:
			pauses.append((i / 100, j / 100))
		i = max(j, i + 1)

	size = [len(line) for line in lines]
	pace = (last - first) / sum(size)
	# best[n][p]: cheapest way to end line n at pause p
	ends = pauses + [(last, last)]
	best = [{-1: (0, None)}]
	for n, letters in enumerate(size):
		row = {}
		for p, (stop, _) in enumerate(ends):
			if (n == len(size) - 1) != (p == len(ends) - 1):
				continue
			for q, (cost, _) in best[-1].items():
				if q >= p:
					continue
				start = first if q < 0 else ends[q][1]
				off = (stop - start) / (letters * pace) - 1
				price = cost + off * off * letters - min(1.2, ends[p][1] - ends[p][0]) * 14
				if p not in row or price < row[p][0]:
					row[p] = (price, q)
		best.append(row)
	picked, p = [], len(ends) - 1
	for row in reversed(best[1:]):
		p = row[p][1]
		picked.append(p)
	return [first if p < 0 else ends[p][1] for p in reversed(picked)]


def speak(found):
	"""One take per paragraph, so the voice carries on from one sentence to the next."""
	import numpy as np
	import sherpa_onnx

	home = glob.glob('sherpa-onnx-supertonic-3*/')[0]
	files = dict(duration_predictor='duration_predictor.int8.onnx', text_encoder='text_encoder.int8.onnx',
		vector_estimator='vector_estimator.int8.onnx', vocoder='vocoder.int8.onnx',
		tts_json='tts.json', unicode_indexer='unicode_indexer.bin', voice_style='voice.bin')
	model = sherpa_onnx.OfflineTtsSupertonicModelConfig(**{key: home + name for key, name in files.items()})
	voice = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=model, num_threads=2)))
	rate = voice.sample_rate

	takes = []
	for part, text, opens in found:
		if opens:
			takes.append((part, []))
		takes[-1][1].append(sounds(spoken(text)))

	sound, times = [np.zeros(int(.2 * rate))], []
	for n, (part, lines) in enumerate(takes):
		how = sherpa_onnx.GenerationConfig()
		how.sid, how.speed, how.num_steps, how.extra = VOICE, SPEED, 16, {'lang': 'en'}
		clip = np.array(voice.generate(' '.join(lines), how).samples)
		at = line_up(clip, rate, lines)
		talk = np.where(np.abs(clip) > .01)[0]
		begin = max(0, talk[0] - int(.03 * rate))
		clip = clip[begin:talk[-1] + int(.12 * rate)]
		so_far = sum(map(len, sound)) / rate
		times += [so_far + start - begin / rate for start in at]
		# A longer breath before a new job than between two paragraphs.
		new_part = n + 1 < len(takes) and takes[n + 1][0]
		sound += [clip, np.zeros(int((.95 if new_part else .6) * rate))]
	return np.concatenate(sound), rate, times


def main():
	with open(PAGE, encoding='utf-8') as f:
		page = f.read()
	reader = Sentences()
	reader.feed(page)
	found = [(part, ' '.join(text.split()), opens) for part, text, opens in reader.found]

	if '--script' in sys.argv:
		for part, text, opens in found:
			print(('\n' if opens else '') + spoken(text))
		return

	import numpy as np
	import soundfile as sf

	os.makedirs(os.path.dirname(OUT), exist_ok=True)
	with tempfile.TemporaryDirectory() as folder:
		wav = os.path.join(folder, 'about.wav')
		if '--from' in sys.argv:
			mine = sys.argv[sys.argv.index('--from') + 1]
			subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', mine, '-ac', '1', '-ar', '44100', wav], check=True)
			sound, rate = sf.read(wav)
			times = line_up(sound, rate, [spoken(text) for _, text, _ in found])
		else:
			sound, rate, times = speak(found)
			sf.write(wav, sound / np.abs(sound).max() * .89, rate)
		subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-17:TP=-1.5:LRA=11',
			'-ar', '44100', '-ac', '1', '-b:a', '80k', OUT + '.mp3'], check=True)

	length = len(sound) / rate
	level = loudness(sound, rate, STEP)
	level = np.clip(level / np.percentile(level, 97), 0, 1) ** .7
	with open(OUT + '.js', 'w') as f:
		f.write('window.aboutMeVoice = ')
		json.dump({'every': STEP, 'levels': ''.join('%x' % round(v * 15) for v in level)}, f)
		f.write(';\n')

	at = iter(times)
	page = re.sub(r'data-at="[^"]*"', lambda m: 'data-at="%.2f"' % max(0, next(at) - .05), page)
	page = re.sub(r'data-length="[^"]*"', 'data-length="%.2f"' % length, page)
	page = re.sub(r'(class="listen__seek"[^>]* max=")[^"]*', r'\g<1>%d' % round(length), page)
	with open(PAGE, 'w', encoding='utf-8') as f:
		f.write(page)
	print('%d sentences, %d seconds' % (len(times), length))


if __name__ == '__main__':
	main()
