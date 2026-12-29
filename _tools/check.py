#!/usr/bin/env python3
"""
Check the site before it goes out. Nothing to install.

    python3 _tools/check.py

The numbers match _design/system-checks.md. This half reads the files. The other
half, _tools/check_in_browser.js, opens the page in a real browser.
"""
import json
import os
import re
import struct
import sys
from urllib.parse import unquote, urlsplit

import build
from page import ROOT, SITE, address, pages, read, source

BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'Claude-SearchBot', 'PerplexityBot']
# What makes a shop link yours. Audible's own site uses a code where Amazon uses a tag.
SHOPS = {'amazon.com': ['tag=patternsofmar-20'], 'audible.com': ['tag=patternsofmar-20', 'source_code=ASSGB149080119000H']}
results = []


def check(number, name):
	"""A check is a function that gives back a list of what's wrong."""
	def add(find):
		try:
			wrong = [w for w in find() if w]
		except Exception as error:  # a check that breaks is a check that fails
			wrong = ['%s: %s' % (type(error).__name__, error)]
		results.append((number, name, wrong))
	return add


def on_disk(path):
	return os.path.isfile(os.path.join(ROOT, path))


HTML = pages()
PAGES = {name: read(name) for name in HTML}
ALL = dict(PAGES, **({'404.html': read('404.html')} if on_disk('404.html') else {}))
try:
	OLD, CANT_BUILD = build.stale(), None
except Exception as error:
	OLD, CANT_BUILD = [], '_tools/build.py can’t read index.html (%s: %s). Something it looks for was renamed.' % (type(error).__name__, error)


def each(find, group=None):
	for name, page in (group or PAGES).items():
		for wrong in find(name, page):
			if wrong:
				yield '%s: %s' % (name, wrong)


def meta(page, name):
	tags = page.all('meta', property=name) or page.all('meta', name=name)
	return tags[0].get('content').strip() if tags else ''


# 1. Search engines and AI can find it ------------------------------------------

@check('1.1', 'The sitemap lists every page and is up to date')
def _():
	yield 'sitemap.xml' in OLD and 'sitemap.xml is out of date. Run python3 _tools/build.py'
	listed = re.findall(r'<loc>(.*?)</loc>', source('sitemap.xml'))
	yield sorted(listed) != sorted(map(address, HTML)) and 'the sitemap and the pages don’t match'


@check('1.2', 'robots.txt lets search engines and AI search in')
def _():
	text = source('robots.txt')
	yield 'Sitemap: %ssitemap.xml' % SITE not in text and 'no Sitemap line'
	for bot in BOTS:
		yield 'User-agent: ' + bot not in text and bot + ' isn’t named'
	for rule in re.findall(r'^Disallow:\s*(\S+)', text, re.M):
		yield 'it blocks ' + rule


@check('1.3', 'No page asks to be left out of search')
def _():
	return each(lambda n, p: ['has noindex' for m in p.all('meta') if 'noindex' in m.get('content').lower()])


@check('1.4', 'Every page names its own address as the canonical one')
def _():
	def find(name, page):
		found = [l.get('href') for l in page.all('link', rel='canonical')]
		yield found != [address(name)] and 'canonical is %s, not %s' % (found or 'missing', address(name))
	return each(find)


@check('1.5', 'llms.txt is plain Markdown and is up to date')
def _():
	text = source('llms.txt')
	yield 'llms.txt' in OLD and 'llms.txt is out of date. Run python3 _tools/build.py'
	yield len(re.findall(r'^# ', text, re.M)) != 1 and 'it needs exactly one # heading'
	yield not re.search(r'^# .+\n\n> .+', text) and 'the > summary should come right after the heading'
	yield re.search(r'<[a-z]+[ >]', text) and 'it has HTML in it'
	after = text.split('\n## ', 1)[-1]
	for line in re.findall(r'^- .*', after, re.M):
		yield not re.match(r'- \[[^\]]+\]\([^)]+\): .+', line) and 'a link has no description: ' + line[:60]


# 2. Everybody can use it --------------------------------------------------------

@check('2.1', 'One header, one main and one footer, and every section has a name')
def _():
	def find(name, page):
		yield from ('line %s' % w for w in page.wrong)
		for tag in ('header', 'main', 'footer'):
			own = [n for n in page.all(tag) if not n.inside('article', 'section', 'main')]
			yield len(own) != 1 and '%d <%s> for the page, not 1' % (len(own), tag)
		yield not page.all('nav') and 'no <nav>'
		for nav in page.all('nav'):
			yield not nav.get('aria-label') and 'a <nav> has no name'
		ids = {n.get('id') for n in page.walk() if n.get('id')}
		for n in page.walk():
			for ref in n.get('aria-labelledby').split():
				yield ref not in ids and 'aria-labelledby points at #%s, which isn’t there' % ref
		seen = [n.get('id') for n in page.walk() if n.get('id')]
		yield len(seen) != len(set(seen)) and 'an id is used twice'
		yield not page.one('html').get('lang') and 'no lang on <html>'
	return each(find, ALL)


@check('2.2', 'Buttons do things, links go places, and nothing else is clickable')
def _():
	def find(name, page):
		for n in page.walk():
			yield n.tag not in ('button', 'a', 'input', 'form') and ('onclick' in n or n.get('role') in ('button', 'link')) and 'line %d: <%s> acts like a button' % (n.line, n.tag)
			yield n.tag == 'a' and not n.get('href').strip('#') and 'line %d: a link goes nowhere' % n.line
			yield n.tag == 'button' and not n.get('type') and 'line %d: a button has no type' % n.line
			if n.tag in ('a', 'button'):
				named = n.get('aria-label') or n.text() or any(i.get('alt') for i in n.all('img'))
				yield not named and 'line %d: a <%s> has no words' % (n.line, n.tag)
				yield n.inside('a', 'button') and 'line %d: a <%s> is inside another control' % (n.line, n.tag)
	return each(find, ALL)


@check('2.3', 'One h1, and headings go down one step at a time')
def _():
	def find(name, page):
		levels = [int(n.tag[1]) for n in page.all('h1 h2 h3 h4 h5 h6')]
		yield levels.count(1) != 1 and '%d h1 headings' % levels.count(1)
		yield levels[:1] != [1] and 'the first heading isn’t the h1'
		for a, b in zip(levels, levels[1:]):
			yield b > a + 1 and 'an h%d comes right after an h%d' % (b, a)
	return each(find, ALL)


@check('2.4', 'Every field has a label and says what fills it in')
def _():
	def find(name, page):
		labels = {l.get('for') for l in page.all('label')}
		for n in page.all('input select textarea'):
			if n.get('type') == 'hidden':
				continue
			yield n.get('id') not in labels and not n.inside('label') and 'line %d: a field has no <label>' % n.line
			yield 'autocomplete' not in n and 'line %d: a field has no autocomplete' % n.line
	return each(find, ALL)


@check('2.5', 'The first link skips to the content')
def _():
	def find(name, page):
		first = page.one('body').one('a')
		target = first.get('href')[1:]
		yield 'skip-link' not in first.classes() and 'the first link isn’t the skip link'
		main = page.one('main')
		yield (not main or main.get('id') != target or main.get('tabindex') != '-1') and 'the skip link doesn’t land on <main>'
	return each(find, ALL)


@check('2.6', 'Pictures are described, or marked as decoration')
def _():
	return each(lambda n, p: ['line %d: %s has no alt' % (i.line, i.get('src')) for i in p.all('img') if 'alt' not in i], ALL)


@check('2.7', 'Pictures have a width and a height, so nothing jumps')
def _():
	return each(lambda n, p: ['line %d: %s' % (i.line, i.get('src')) for i in p.all('img') if not (i.get('width').isdigit() and i.get('height').isdigit())], ALL)


# 3. It reads well when it's found or shared -------------------------------------

@check('3.1', 'Every page has its own title, up to 60 characters')
def _():
	titles = [p.one('title').text() for p in ALL.values()]
	yield len(titles) != len(set(titles)) and 'two pages have the same title'
	yield from ('%d characters: %s' % (len(t), t) for t in titles if not 0 < len(t) <= 60)


@check('3.2', 'Every page has its own description, 120 to 160 characters')
def _():
	texts = [meta(p, 'description') for p in ALL.values()]
	yield len(texts) != len(set(texts)) and 'two pages have the same description'
	yield from ('%d characters: %s' % (len(t), t) for t in texts if not 120 <= len(t) <= 160)


def picture_size(path):
	with open(os.path.join(ROOT, path), 'rb') as f:
		data = f.read()
	if data[:8] == b'\x89PNG\r\n\x1a\n':
		return struct.unpack('>II', data[16:24])
	at = 2
	while at < len(data):
		kind, size = data[at + 1], struct.unpack('>H', data[at + 2:at + 4])[0]
		if 0xC0 <= kind <= 0xCF and kind not in (0xC4, 0xC8, 0xCC):
			return struct.unpack('>HH', data[at + 5:at + 9])[::-1]
		at += 2 + size


@check('3.3', 'Shared links have a title, words and a picture')
def _():
	def find(name, page):
		for tag in ('og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:image:alt', 'twitter:card', 'twitter:title', 'twitter:description', 'twitter:image'):
			yield not meta(page, tag) and 'no ' + tag
		yield meta(page, 'og:url') != address(name) and 'og:url isn’t this page’s address'
		picture = meta(page, 'og:image')
		path = picture.replace(SITE, '')
		if not picture.startswith(SITE) or not on_disk(path):
			yield 'og:image has to be a file on %s' % SITE
			return
		size = picture_size(path)
		yield size != (1200, 630) and 'the share picture is %d by %d, not 1200 by 630' % size
		yield size != (int(meta(page, 'og:image:width') or 0), int(meta(page, 'og:image:height') or 0)) and 'og:image:width and height are wrong'
		yield os.path.getsize(os.path.join(ROOT, path)) > 300_000 and 'the share picture is over 300 KB, and WhatsApp may skip it'
	return each(find)


@check('3.4', 'The facts for search engines match the words on the page')
def _():
	yield CANT_BUILD
	yield 'index.html' in OLD and 'the facts, an email link or the years are out of date. Run python3 _tools/build.py'
	for name in HTML:
		found = re.findall(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', source(name), re.S)
		yield not found and name + ' has none'
		things = [t for f in found for t in (lambda d: d.get('@graph', [d]))(json.loads(f))]
		kinds = {t.get('@type') for t in things}
		yield name == 'index.html' and not {'Person', 'WebSite'} <= kinds and 'the homepage needs Person and WebSite'
		yield name != 'index.html' and 'BreadcrumbList' not in kinds and name + ' needs a BreadcrumbList'


@check('3.5', 'The icons and manifest.json are there and valid')
def _():
	manifest = json.loads(source('manifest.json'))
	for key in ('name', 'short_name', 'start_url', 'icons', 'theme_color'):
		yield not manifest.get(key) and 'manifest.json has no ' + key
	sizes = set()
	for icon in manifest['icons']:
		path = icon['src'].lstrip('/')
		if not on_disk(path):
			yield path + ' is missing'
			continue
		real = '%dx%d' % picture_size(path)
		sizes.add(real)
		yield real != icon['sizes'] and '%s is %s, not %s' % (path, real, icon['sizes'])
	yield not {'192x192', '512x512'} <= sizes and 'it needs a 192 and a 512 icon'
	yield not on_disk('favicon.ico') and 'no favicon.ico'
	for name, page in PAGES.items():
		rels = {l.get('rel') for l in page.all('link')}
		yield not {'icon', 'apple-touch-icon', 'manifest'} <= rels and name + ' doesn’t link to all of them'


# 4. It loads cleanly -------------------------------------------------------------

@check('4.1', 'The words are in the page before any script runs')
def _():
	page = PAGES['index.html']
	yield len(page.one('main').text().split()) < 600 and 'there are fewer than 600 words in <main>'
	for section in page.one('main').children:
		if hasattr(section, 'tag') and section.tag == 'section':
			yield not section.one('h1 h2') and 'a section has no heading'
			yield len(section.text().split()) < 15 and '#%s is nearly empty' % section.get('id')
	for script in page.all('script'):
		yield script.get('src') and 'defer' not in script and script.get('src') + ' isn’t deferred'


@check('4.2', 'An address that doesn’t exist gets a real page')
def _():
	yield not on_disk('404.html') and '404.html is missing'
	for n in ALL['404.html'].walk():
		for attr in ('href', 'src'):
			link = n.get(attr)
			yield link and not re.match(r'/|#|https?:|mailto:', link) and '%s has to start with a slash' % link


@check('4.3', 'Every link and file on the site goes somewhere')
def _():
	def find(name, page):
		for n in page.walk():
			found = [n.get('href'), n.get('src')] + [s.split()[0] for s in n.get('srcset').split(',') if s.strip()] + [n.get('data-cover')]
			for link in filter(None, found):
				if re.match(r'(https?|mailto|data):', link):
					if not link.startswith(SITE):
						continue
					link = link[len(SITE) - 1:]
				parts = urlsplit(link)
				path = unquote(parts.path)
				path = path.lstrip('/') if path.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(name), path)) if path else name
				if not path or os.path.isdir(os.path.join(ROOT, path)):
					path = os.path.join(path, 'index.html').lstrip('./')
				if not on_disk(path):
					yield 'line %d: %s isn’t there' % (n.line, link)
				elif parts.fragment and path in ALL and not [x for x in ALL[path].walk() if x.get('id') == parts.fragment]:
					yield 'line %d: nothing on the page is called #%s' % (n.line, parts.fragment)
	yield from each(find, ALL)
	for path in re.findall(r'url\(["\']?([^"\')]+)', source('css/main.css')):
		yield not path.startswith('data:') and not on_disk(os.path.normpath(os.path.join('css', path.split('?')[0].split('#')[0]))) and 'main.css wants %s' % path


@check('4.4', 'Nothing unfinished or secret is left in the files')
def _():
	files = [n for n in list(ALL) + ['llms.txt', 'robots.txt'] if on_disk(n)] + ['js/' + f for f in os.listdir(os.path.join(ROOT, 'js'))]
	for name in files:
		text = source(name)
		for word in re.findall(r'\bTODO\b|\bFIXME\b|lorem ipsum|\{\{|process\.env\.\w+|localhost', text, re.I):
			yield '%s has "%s" in it' % (name, word)
		yield re.search(r'\b(sk-[\w-]{20,}|gh[pousr]_\w{30,}|AKIA[0-9A-Z]{16})\b', text) and name + ' has something that looks like a secret key'


# 5. Our own rules ----------------------------------------------------------------

@check('5.1', 'Links to other sites open in a new tab, and say so')
def _():
	def find(name, page):
		for a in page.all('a'):
			href = a.get('href')
			away = href.startswith('http') and not href.startswith(SITE)
			if not away and not href.endswith('.pdf'):
				continue
			yield a.get('target') != '_blank' and 'line %d: %s opens over this page' % (a.line, href)
			yield 'noopener' not in a.get('rel') and 'line %d: %s has no rel="noopener"' % (a.line, href)
			yield 'opens in a new tab' not in a.text() + a.get('aria-label') and 'line %d: %s doesn’t say it opens a new tab' % (a.line, href)
	return each(find, ALL)


@check('5.2', 'Shop links carry your affiliate tag and are marked as sponsored')
def _():
	def find(name, page):
		shops = [a for a in page.all('a') if any(urlsplit(a.get('href')).netloc.endswith(s) for s in SHOPS)]
		for a in shops:
			codes = [c for shop, codes in SHOPS.items() if urlsplit(a.get('href')).netloc.endswith(shop) for c in codes]
			yield not any(c in a.get('href') for c in codes) and 'line %d: %s has no tag' % (a.line, a.get('href'))
			yield 'sponsored' not in a.get('rel') and 'line %d: %s isn’t marked sponsored' % (a.line, a.get('href'))
		yield shops and 'As an Amazon Associate' not in page.text() and 'the "As an Amazon Associate" line is missing'
	return each(find, ALL)


GROUPS = {
	'1': 'Search engines and AI can find it', '2': 'Everybody can use it', '3': 'It reads well when it’s found or shared',
	'4': 'It loads cleanly', '5': 'Our own rules',
}


def main():
	last = None
	for number, name, wrong in results:
		if number[0] != last:
			last = number[0]
			print('\n%s. %s' % (last, GROUPS[last]))
		print('  %s %s %s' % ('✗' if wrong else '✓', number, name))
		for line in wrong[:8]:
			print('        ' + line)
		if len(wrong) > 8:
			print('        and %d more' % (len(wrong) - 8))
	bad = sum(bool(w) for _, _, w in results)
	print('\n%d of %d pass.%s' % (len(results) - bad, len(results), '' if bad else ' Next: npm --prefix _tools run browser'))
	sys.exit(bool(bad))


if __name__ == '__main__':
	main()
