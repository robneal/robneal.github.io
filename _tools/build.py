#!/usr/bin/env python3
"""
Write everything that search engines and AI assistants read, from the words on the page.

    python3 _tools/build.py

Run it after you change any words, links, books or jobs. It fills in:

    sitemap.xml   every page there is
    llms.txt      a plain summary for AI assistants
    index.html    the facts for search engines (<script id="facts">), the email
                  links, and the years of experience

Don't edit those by hand. Change the page, then run this. _tools/check.py says so
if you forget. With --check it writes nothing and lists what's out of date.
"""
import datetime
import hashlib
import json
import os
import re
import sys

from page import ROOT, SITE, address, pages, read, source

ME = SITE + '#robert'
WALLETS = ('app.zerion.io',)


def years_since(start, today=None):
	today = today or datetime.date.today()
	year, month = map(int, start.split('-'))
	return today.year - year - (today.month < month)


def fill_in(html):
	"""The email links and the years, so they're right before any script runs."""
	email = re.search(r'<meta name="contact-address" content="([^"]*)"', html).group(1).strip()
	if email:
		html = re.sub(r'href="[^"]*"( data-email[ >])', r'href="mailto:%s"\1' % email, html)
		html = re.sub(r'(data-email-text>)[^<]*', r'\g<1>' + email, html)
	return re.sub(r'(data-years-since="([^"]+)">)[^<]*', lambda m: '%s%d+' % (m[1], years_since(m[2])), html)


def links(node):
	return [a.get('href') for a in node.all('a') if a.get('href').startswith('http')]


def read_facts():
	page = read('index.html')
	fact = {n.get('data-fact'): n.text() for n in page.walk() if 'data-fact' in n}
	meta = {m.get('name') or m.get('property'): m.get('content') for m in page.all('meta')}

	projects = [{
		'name': p.one('a', 'project__link').text(unseen=False),
		'url': p.one('a', 'project__link').get('href'),
		'about': p.one('p', 'project__about').text(),
	} for p in page.all('article', 'project')]

	skills = [{
		'name': s.one('h3').text(),
		'about': s.one('p', 'skill__about').text(),
		'tools': [(dt.text(), dd.text()) for dt, dd in zip(s.all('dt'), s.all('dd'))] or [('', s.one('p', 'skill__tools').text())],
	} for s in page.all('div', 'skill')]

	jobs = [{
		'company': j.one('h3').text(),
		'role': j.one('p', 'job__role').text(),
		'about': j.one('p', 'job__about').text(),
	} for j in page.all('li', 'job')]

	books = [{
		'title': b.one('span', 'spine__title').text(),
		'author': b.one('span', 'book-facts__author').text(),
		'about': b.one('p', 'book-facts__about').text(),
		'read': (b.one('a', data_way='read') or b).get('href'),
		'listen': (b.one('a', data_way='listen') or b).get('href'),
	} for b in page.all('li', 'spine-slot')]

	profiles = []
	for href in links(page.one('div', 'hero__links')):
		profiles.append(href)

	return {
		'name': page.one('p', 'site-footer__signature').text(),
		'role': fact['role'],
		'school': fact['school'],
		'tagline': page.one('h1').text(),
		'intro': page.one('p', 'hero__intro').text(),
		'summary': meta['description'],
		'picture': meta['og:image'],
		'email': meta['contact-address'],
		'about': [p.text() for p in page.one('section', id='about').one('div', 'about__words').all('p') if p.one('span', 'said')],
		'books_intro': page.one('p', 'books__intro').text(),
		'resume': SITE + page.one('a', 'btn').get('href'),
		'profiles': profiles,
		'projects': projects, 'skills': skills, 'jobs': jobs, 'books': books,
	}


def split_tools(text):
	return [t.strip() for t in text.split(',')]


def write_facts(f):
	"""schema.org facts, for the script tag in the page head."""
	person = {
		'@type': 'Person', '@id': ME, 'name': f['name'], 'jobTitle': f['role'], 'description': f['intro'],
		'url': SITE, 'image': f['picture'], 'email': 'mailto:' + f['email'],
		'sameAs': f['profiles'],
		'alumniOf': {'@type': 'CollegeOrUniversity', 'name': f['school']},
		'knowsAbout': [s['name'] for s in f['skills']] + [t for s in f['skills'] for _, tools in s['tools'] for t in split_tools(tools)],
	}
	if not f['email']:
		del person['email']
	made = [{
		'@type': 'ListItem', 'position': n + 1,
		'item': {'@type': 'WebSite', 'name': p['name'], 'url': p['url'], 'description': p['about'], 'creator': {'@id': ME}},
	} for n, p in enumerate(f['projects'])]
	shelf = [{
		'@type': 'ListItem', 'position': n + 1,
		'item': {'@type': 'Book' if b['read'] else 'Audiobook', 'name': b['title'], 'author': [{'@type': 'Person', 'name': a} for a in authors(b['author'])]},
	} for n, b in enumerate(f['books'])]
	graph = [
		{'@type': 'WebSite', '@id': SITE + '#site', 'url': SITE, 'name': f['name'], 'description': f['summary'], 'inLanguage': 'en', 'publisher': {'@id': ME}},
		{'@type': 'ProfilePage', '@id': SITE + '#page', 'url': SITE, 'name': '%s | %s' % (f['name'], f['role']), 'isPartOf': {'@id': SITE + '#site'}, 'mainEntity': {'@id': ME}},
		person,
		{'@type': 'ItemList', 'name': 'Projects by ' + f['name'], 'itemListElement': made},
		{'@type': 'ItemList', 'name': 'Books %s recommends' % f['name'], 'itemListElement': shelf},
	]
	rows = ',\n'.join('\t\t' + json.dumps(thing, ensure_ascii=False) for thing in graph)
	return ('{"@context": "https://schema.org", "@graph": [\n%s\n\t]}' % rows).replace('</', '<\\/')


def authors(text):
	# "Lao Tzu, translated by Stephen Mitchell" has one author. "Chip Heath and Dan Heath" has two.
	return [a.strip() for a in re.split(r' and | with ', text.split(', translated')[0])]


def write_llms(f):
	out = ['# ' + f['name'], '', '> ' + f['summary'], '', f['intro'], '', 'What I do:', '']
	for s in f['skills']:
		tools = '. '.join((name + ': ' if name else '') + tools for name, tools in s['tools'])
		out.append('- **%s.** %s %s.' % (s['name'], s['about'], tools))
	out += ['', 'Where I’ve worked:', '']
	out += ['- **%s**, %s. %s' % (j['company'], j['role'], j['about']) for j in f['jobs']]
	out += ['', 'About me:', ''] + ['\n\n'.join(f['about'])]
	out += ['', '## Projects', ''] + ['- [%s](%s): %s' % (p['name'], p['url'], p['about']) for p in f['projects']]
	out += ['', '## Hire me or write to me', '', '- [Resume](%s): As a PDF.' % f['resume']]
	if f['email']:
		out.append('- [Email](mailto:%s): %s, the best way to reach me.' % (f['email'], f['email']))
	names = {'linkedin.com': ('LinkedIn', 'Work history and messages.'), 'github.com': ('GitHub', 'Code, including this site.')}
	for href in f['profiles']:
		for host, (name, about) in names.items():
			if host in href:
				out.append('- [%s](%s): %s' % (name, href, about))
	books = ', '.join('%s (%s)' % (b['title'], b['author']) for b in f['books'])
	out += ['', '## Books', '', '- [My recommended books](%s#books): %s Here they are: %s.' % (SITE, f['books_intro'], books)]
	return '\n'.join(out) + '\n'


def mark(name, text):
	return hashlib.sha256((name + text).encode()).hexdigest()[:12]


def write_sitemap(texts):
	"""A page keeps its date until its words change. The mark beside it is how we know."""
	path = os.path.join(ROOT, 'sitemap.xml')
	old = source('sitemap.xml') if os.path.exists(path) else ''
	rows = []
	for name in pages():
		seen = mark(name, texts.get(name) or source(name))
		kept = re.search(r'<loc>%s</loc><lastmod>([\d-]+)</lastmod></url><!-- %s -->' % (re.escape(address(name)), seen), old)
		rows.append('\t<url><loc>%s</loc><lastmod>%s</lastmod></url><!-- %s -->' % (address(name), kept[1] if kept else datetime.date.today().isoformat(), seen))
	return '<?xml version="1.0" encoding="UTF-8"?>\n<!-- Written by _tools/build.py -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n%s\n</urlset>\n' % '\n'.join(rows)


def build():
	"""What each file should say, given the page as it is now."""
	home = fill_in(source('index.html'))
	facts = read_facts()
	home = re.sub(r'(<script type="application/ld\+json" id="facts">).*?(</script>)', lambda m: m[1] + write_facts(facts) + m[2], home, flags=re.S)
	return {'index.html': home, 'llms.txt': write_llms(facts), 'sitemap.xml': write_sitemap({'index.html': home})}


def stale():
	return [name for name, text in build().items() if not os.path.exists(os.path.join(ROOT, name)) or source(name) != text]


def main():
	if '--check' in sys.argv:
		old = stale()
		print('Out of date: ' + ', '.join(old) if old else 'Up to date.')
		sys.exit(bool(old))
	for _ in range(2):  # the second time reads what the first one filled in
		for name, text in build().items():
			with open(os.path.join(ROOT, name), 'w', encoding='utf-8', newline='\n') as f:
				f.write(text)
	print('Wrote index.html, llms.txt and sitemap.xml')


if __name__ == '__main__':
	main()
