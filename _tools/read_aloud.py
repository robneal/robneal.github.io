#!/usr/bin/env python3
"""
Make the recording for the About section again after you change its words.

    pip install kokoro-onnx soundfile        (and have ffmpeg)
    curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx
    curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
    python3 _tools/read_aloud.py             (add --check to see what it will say)

It reads every <span class="said"> in index.html, writes audio/about-me.mp3 and
puts each sentence's start time back in the page. The voice is Kokoro, an open
model under Apache 2.0, so nothing is sent anywhere and it costs nothing.

To use your own voice instead, record the same sentences in the same order,
save them as audio/about-me.mp3 and correct the data-at times by hand.
"""
import html.parser
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGE = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'audio', 'about-me.mp3')
VOICE = {'am_onyx': .55, 'am_michael': .45}
SPEED = .95

YEARS = {2017: 'twenty seventeen', 2019: 'twenty nineteen', 2021: 'twenty twenty-one', 2022: 'twenty twenty-two', 2026: 'twenty twenty-six'}

# How to say what the page writes. Add a line when it gets something wrong.
SAY = [
	(r'(\d{4}) to (\d{4})', lambda m: ', %s to %s.' % tuple(YEARS.get(int(y), y) for y in m.groups())),
	('RISE Weekend', 'Rise Weekend'), ('36-hour', 'thirty-six hour'), ('SugarWOD', 'Sugar Wod'), ('Daxko', 'Dax-koh'),
	(r'Node\.js', 'Node J S'), (r'Next\.js', 'Next J S'), ('GraphQL', 'Graph Q L'), ('DevOps', 'Dev Ops'),
	(r'1\.2M\+', 'more than one point two million'), (r'30,000\+', 'more than thirty thousand'), (r'15\+ teams', 'more than fifteen teams'),
	('Web3 Q&A', 'Web Three Q and A'), (r'a \$3\.1M', 'a three point one million dollar'), ('a16z', 'A sixteen Z'),
	('A/B tests', 'A B tests'), ('CI/CD', 'C I C D'), ('AWS', 'A W S'), (r'NursingCenter\.com', 'Nursing Center dot com'),
	('the CSS', 'the C S S'), (r'\.NET', 'dot net'), ('UX', 'U X'), ('UI', 'U I'), ('APIs', 'A P eyes'), ('’', "'"),
]


class Sentences(html.parser.HTMLParser):
	def __init__(self):
		super().__init__()
		self.found, self.depth = [], 0

	def handle_starttag(self, tag, attrs):
		if tag != 'span':
			return
		if self.depth:
			self.depth += 1
		elif dict(attrs).get('class') == 'said':
			self.depth = 1
			self.found.append([dict(attrs).get('data-part'), ''])

	def handle_endtag(self, tag):
		if tag == 'span' and self.depth:
			self.depth -= 1

	def handle_data(self, data):
		if self.depth:
			self.found[-1][1] += data


def spoken(text):
	for written, said in SAY:
		text = re.sub(written, said, text)
	return text.replace(' ,', ',')


def main():
	with open(PAGE, encoding='utf-8') as f:
		page = f.read()
	reader = Sentences()
	reader.feed(page)
	if '--check' in sys.argv:
		for part, text in reader.found:
			print(('\n%s\n' % part if part else '') + '  ' + spoken(text))
		return

	import numpy as np
	import soundfile as sf
	from kokoro_onnx import Kokoro

	kokoro = Kokoro('kokoro-v1.0.onnx', 'voices-v1.0.bin')
	voice = sum(kokoro.get_voice_style(name) * share for name, share in VOICE.items())
	rate = 24000
	silence = lambda seconds: np.zeros(int(seconds * rate))
	sound, times = [silence(.25)], []

	for i, (part, text) in enumerate(reader.found):
		clip, rate = kokoro.create(spoken(text), voice=voice, speed=SPEED, lang='en-us')
		loud = np.where(np.abs(clip) > .008)[0]
		clip = clip[max(0, loud[0] - int(.02 * rate)):loud[-1] + int(.06 * rate)]
		times.append(sum(map(len, sound)) / rate)
		last = i + 1 == len(reader.found) or reader.found[i + 1][0]
		title = part and i > 0
		sound += [clip, silence(.5 if title else .95 if last else .42)]

	sound = np.concatenate(sound)
	length = len(sound) / rate
	os.makedirs(os.path.dirname(OUT), exist_ok=True)
	with tempfile.TemporaryDirectory() as folder:
		wav = os.path.join(folder, 'about.wav')
		sf.write(wav, sound / np.abs(sound).max() * .89, rate)
		subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', 'loudnorm=I=-18:TP=-1.5:LRA=9',
			'-ar', '44100', '-ac', '1', '-b:a', '64k', OUT], check=True)

	at = iter(times)
	page = re.sub(r'data-at="[^"]*"', lambda m: 'data-at="%.2f"' % next(at), page)
	page = re.sub(r'data-length="[^"]*"', 'data-length="%.2f"' % length, page)
	page = re.sub(r'(class="listen__seek"[^>]* max=")[^"]*', r'\g<1>%d' % round(length), page)
	with open(PAGE, 'w', encoding='utf-8') as f:
		f.write(page)
	print('%d sentences, %d seconds' % (len(times), length))


if __name__ == '__main__':
	main()
