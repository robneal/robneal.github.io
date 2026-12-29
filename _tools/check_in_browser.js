/*
	Opens the site in a real browser and checks what only a browser can tell.

	    npm --prefix _tools run browser

	The numbers match _design/system-checks.md. The first time, get the browser with
	npm --prefix _tools install && npm --prefix _tools run setup
	Add an address to check a site that's already up: ... run browser -- https://www.robneal.me/
*/
'use strict';
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const { chromium } = require('playwright');
const { Readability } = require('@mozilla/readability');
const { JSDOM } = require('jsdom');

const PORT = 8231;
const SIZES = [[1440, 900], [820, 1180], [390, 844], [320, 640]];
const away = process.argv[2];
const home = away || `http://127.0.0.1:${PORT}/`;
const results = [];
const note = (number, name, wrong) => results.push([number, name, wrong.filter(Boolean)]);
const wait = ms => new Promise(done => setTimeout(done, ms));
const tidy = text => text.replace(/\s+/g, ' ').replace(/ ([,.?!:;)])/g, '$1').trim();

async function serve() {
	const python = spawn('python3', [path.join(__dirname, 'preview.py'), String(PORT)], { stdio: 'ignore' });
	for (let tries = 0; tries < 40; tries += 1) {
		const up = await new Promise(done => http.get(home, r => { r.resume(); done(true); }).on('error', () => done(false)));
		if (up) return python;
		await wait(150);
	}
	python.kill();
	throw new Error('The preview server didn’t start');
}

// Everything there is to read on the page, taken from the page itself, so this list never goes out of date.
const LINES = () => [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd')]
	.filter(el => !el.closest('[aria-hidden="true"], .listen, .open-book, [hidden]') && el.textContent.trim())
	.map(el => { const copy = el.cloneNode(true); copy.querySelectorAll('.unseen, svg').forEach(x => x.remove()); return copy.textContent.replace(/\s+/g, ' ').trim(); });

async function run(browser) {
	const wrong = { focus: [], shift: [], axe: [], reader: [], tree: [], hidden: [], scroll: [], calm: [], errors: [], sideways: [], console: [] };

	for (const [width, height] of SIZES) {
		const context = await browser.newContext({ viewport: { width, height } });
		const page = await context.newPage();
		page.on('console', m => m.type() === 'error' && wrong.errors.push(`${width}: ${m.text()}`));
		page.on('pageerror', e => wrong.errors.push(`${width}: ${e}`));
		page.on('response', r => r.status() >= 400 && wrong.errors.push(`${width}: ${r.status()} for ${r.url()}`));
		await page.addInitScript(() => {
			window.shift = 0;
			new PerformanceObserver(list => list.getEntries().forEach(e => { if (!e.hadRecentInput) window.shift += e.value; })).observe({ type: 'layout-shift', buffered: true });
		});
		await page.goto(home, { waitUntil: 'load' });
		await wait(1600);

		// 2.9 and 2.10: before anybody scrolls
		const lines = await page.evaluate(LINES);
		const seen = await page.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd, footer p')]
			.filter(el => !el.closest('[hidden], .open-book') && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })).map(el => el.textContent.trim().slice(0, 50)));
		wrong.hidden.push(...seen.map(t => `${width}: hidden until you scroll: ${t}`));

		const devtools = await context.newCDPSession(page);
		const { nodes } = await devtools.send('Accessibility.getFullAXTree');
		const words = tidy(nodes.filter(n => !n.ignored && n.role && n.role.value === 'StaticText' && n.name).map(n => n.name.value).join(' ')).replace(/ /g, '');
		wrong.tree.push(...lines.filter(l => !words.includes(l.replace(/ /g, ''))).map(l => `${width}: a screen reader misses: ${l.slice(0, 60)}`));

		const dom = new JSDOM(await page.content(), { url: 'https://www.robneal.me/' });
		const article = new Readability(dom.window.document).parse();
		const read = article ? article.textContent.replace(/\s/g, '') : '';
		wrong.reader.push(...lines.filter(l => !read.includes(l.replace(/\s/g, ''))).map(l => `${width}: reader view misses: ${l.slice(0, 60)}`));

		// 2.8
		await page.addScriptTag({ path: require.resolve('axe-core') });
		const broken = await page.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }))
			.violations.map(v => `${v.help} (${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')})`));
		wrong.axe.push(...broken.map(b => `${width}: ${b}`));

		// 2.7 and 4.6: all the way down and back
		const tall = await page.evaluate(() => document.documentElement.scrollHeight);
		for (let y = 0; y < tall; y += height * .6) {
			await page.mouse.wheel(0, height * .6);
			await wait(110);
		}
		await wait(1100);
		const end = await page.evaluate(() => ({
			shift: window.shift,
			over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
			wide: [...document.querySelectorAll('header *, main *, footer *')].filter(el => el.checkVisibility() && !el.closest('[class*="unseen"], .listen__player') && el.getBoundingClientRect().right > innerWidth + 1 && !clipped(el)).slice(0, 3).map(el => el.className || el.tagName),
			waiting: document.querySelectorAll('.is-waiting').length
		}), await page.evaluate(() => {
			window.clipped = el => { for (let p = el.parentElement; p; p = p.parentElement) if (/hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX)) return true; return false; };
		}));
		if (end.shift > .1) wrong.shift.push(`${width}: ${end.shift.toFixed(3)}`);
		if (end.over > 0) wrong.sideways.push(`${width}: ${end.over}px too wide: ${end.wide.join(', ')}`);
		if (end.waiting) wrong.scroll.push(`${width}: ${end.waiting} things never appeared`);

		// 2.5: tab through everything, with smooth scrolling off so each stop is measured at rest
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await page.evaluate(() => { document.activeElement.blur(); scrollTo({ top: 0, behavior: 'instant' }); });
		const reached = new Set();
		const all = await page.evaluate(() => [...document.querySelectorAll('a[href], button, input')].filter(el => el.checkVisibility({ visibilityProperty: true }) && el.tabIndex >= 0).map((el, i) => { el.dataset.stop = i; return i; }).length);
		for (let i = 0; i < all + 5; i += 1) {
			await page.keyboard.press('Tab');
			const stop = await page.evaluate(() => {
				const el = document.activeElement;
				if (!el || el === document.body) return null;
				// The ring can be on the control, on something in it, on its parent, or drawn with ::after.
				const near = [el, ...el.querySelectorAll('*'), el.parentElement].flatMap(x => [[x, getComputedStyle(x)], [x, getComputedStyle(x, '::after')]]);
				const [owner, ring] = near.find(([, s]) => s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || [];
				let under = owner ? owner.parentElement : document.body;
				while (under.parentElement && /, 0\)$|transparent/.test(getComputedStyle(under).backgroundColor)) under = under.parentElement;
				const box = el.getBoundingClientRect();
				const light = color => { const [r, g, b] = color.match(/[\d.]+/g).map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
				const pair = ring ? [light(ring.outlineColor), light(getComputedStyle(under).backgroundColor)].sort((a, b) => b - a) : [1, 0];
				const contrast = (pair[0] + .05) / (pair[1] + .05);
				const skip = el.matches('.skip-link') && box.top >= 0; // it only shows up when you're on it
				const bar = document.querySelector('.site-header').getBoundingClientRect().bottom;
				return { id: el.dataset.stop, name: (el.getAttribute('aria-label') || el.textContent).trim().replace(/\s+/g, ' ').slice(0, 40), lit: !!ring || skip, faint: !skip && contrast < 3 && contrast.toFixed(1), covered: box.height > 2 && !el.closest('.site-header, .skip-link') && box.bottom <= bar };
			});
			if (!stop) continue;
			if (!reached.has(stop.id) && !stop.lit) wrong.focus.push(`${width}: no ring around "${stop.name}"`);
			if (!reached.has(stop.id) && stop.faint) wrong.focus.push(`${width}: the ring around "${stop.name}" is too faint, ${stop.faint} to 1`);
			if (!reached.has(stop.id) && stop.covered) wrong.focus.push(`${width}: the header covers "${stop.name}"`);
			reached.add(stop.id);
		}
		if (reached.size < all) wrong.focus.push(`${width}: Tab reaches ${reached.size} of ${all} controls`);
		await context.close();
	}

	// 2.11: for people who ask for less motion
	const calm = await (await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } })).newPage();
	await calm.goto(home);
	await wait(500);
	const moving = await calm.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || (a.effect.target && a.effect.target.className)));
	wrong.calm.push(...moving.map(m => `still moving: ${m}`));

	// 4.2: an address that isn't there. The preview server sends the page too.
	const lost = await calm.goto(home + 'not-a-page/at-all');
	const status = lost.status();
	const heading = await calm.evaluate(() => document.querySelector('h1') && document.querySelector('h1').textContent);

	note('2.5', 'Tab reaches every control, with a ring you can see', wrong.focus);
	note('2.7', 'Nothing jumps while you read (layout shift up to 0.1)', wrong.shift);
	note('2.8', 'axe finds nothing wrong (WCAG 2.2 AA)', wrong.axe);
	note('2.9', 'A screen reader gets every word', wrong.tree);
	note('2.9', 'Reader view gets every word', wrong.reader);
	note('2.10', 'Nothing is hidden before you scroll, or left behind after', wrong.hidden.concat(wrong.scroll));
	note('2.11', 'It keeps still for people who ask for less motion', wrong.calm);
	note('4.2', 'An address that doesn’t exist sends a real 404', [status !== 404 && `it sent ${status}`, !/isn’t here/.test(heading || '') && 'it isn’t our page']);
	note('4.5', 'No errors in the console, and no missing files', [...new Set(wrong.errors)]);
	note('4.6', 'No sideways scrolling, down to 320 wide', wrong.sideways);
}

(async () => {
	const server = away ? null : await serve();
	const browser = await chromium.launch();
	try {
		await run(browser);
	} finally {
		await browser.close();
		if (server) server.kill();
	}
	console.log(`\nIn a browser, at ${SIZES.map(s => s[0]).join(', ')} wide`);
	results.forEach(([number, name, wrong]) => {
		console.log(`  ${wrong.length ? '✗' : '✓'} ${number} ${name}`);
		wrong.slice(0, 8).forEach(w => console.log('        ' + w));
		if (wrong.length > 8) console.log(`        and ${wrong.length - 8} more`);
	});
	const bad = results.filter(r => r[2].length).length;
	console.log(`\n${results.length - bad} of ${results.length} pass.`);
	process.exit(bad ? 1 : 0);
})();
