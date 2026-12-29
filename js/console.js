/*
	For people who open the console. It says hello, draws a picture and hands
	over a few commands: robert.help(), robert.work(), and so on. Clicking the
	signature at the bottom of the page opens the same thing on the page.

	The commands read what they know from the page, so there is nothing to
	update here when a job or a book changes.
*/
(function () {
	'use strict';

	// Me, on the ledge, in braille dots. SEAT is the row the ledge runs through.
	var FIGURE = [
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⢠⢠⢢⢲⢤⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡰⡃⢌⢎⢞⠍⠗⠽⣢⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢕⠡⠠⠈⠪⡆⡈⡅⣕⡆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢕⢠⠎⠔⠉⠋⠹⡬⢑⢓⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠘⠔⠈⠀⢢⡥⣧⢡⡀⠀⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢌⠑⢙⢉⣼⠀⢠⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠐⠉⠀⡠⠨⣂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡀⣀⠀⠀⠀⠀⢔⠠⠩⡢⢣⣽⣳⡶⡦⣄⣀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣀⢄⣔⡮⣺⢸⢵⢆⣀⠈⠀⢀⢠⣡⣵⣟⣷⢳⣟⢯⣗⢯⣯⢶⢤⡀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⡼⡮⣷⢵⡫⣞⢵⡫⣞⣽⢽⣻⢽⣻⡽⣞⣷⣻⢵⣻⢱⣟⢽⣺⡻⣽⣺⢦⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣪⡯⣺⡻⣽⢝⣯⣗⢿⡽⣪⢷⣏⢯⢿⢽⣽⢵⣳⣗⢵⣻⣹⡪⣟⣞⡯⣗⣟⣯⣇⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⢧⡳⣝⢮⡇⣟⡭⣷⣳⢻⣽⡺⡪⣟⣯⣝⢽⣺⢽⣺⣺⡺⣮⣪⣏⢞⢮⢯⢷⢽⣺⢾⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠐⠻⢯⢿⣽⣽⣎⢺⢸⢽⣞⡵⣫⣿⣪⢎⢷⣻⣺⡺⡽⡮⣗⢯⡷⡧⣗⢕⡯⣞⣯⡿⣽⣽⡆',
		'⠀⠀⠀⠀⠀⠀⠀⠀⡐⡨⢠⢂⢎⢎⠷⡓⠘⡕⡽⣽⣺⢕⣿⣺⣣⣫⢞⣷⢯⢯⡺⡽⡽⡾⣽⢇⢷⢽⣳⡿⡽⠷⢯⠧',
		'⠀⠀⠀⠀⠀⠀⠀⡂⡢⡪⡪⡎⡇⡃⠀⠀⠀⠨⢸⢹⡷⣝⣞⡷⡷⣕⢵⢝⣽⡹⡺⡫⣯⡫⡯⡃⠋⠁⢄⠢⡪⣩⡒⠅',
		'⠀⠀⠀⠀⠀⠀⡊⡐⡨⢰⢊⠔⠁⠀⠀⠀⠀⠀⡁⡇⡟⣗⣿⢯⣟⣷⣳⢣⡳⡯⣯⣳⡽⣻⣪⡂⡂⠁⠂⠕⢕⡵⡱⠀',
		'⠀⠀⠀⠀⠀⠂⠡⠀⠊⠔⠍⡎⡆⠀⠀⠀⠀⠀⠢⡊⡜⡼⡹⣽⣺⡳⣟⣷⣫⣞⣝⢾⣻⣵⣳⡓⡐⢀⠄⡕⡵⡱⡱⠁',
		'⠀⠀⣀⢴⢶⣺⣖⣦⣐⠈⢈⠐⢑⠥⡀⡀⠀⠀⠘⢜⡔⡕⡝⡜⡯⣿⣵⣳⡻⡮⣟⣽⣝⣵⡕⢅⢂⢕⢜⡮⡣⢣⢃⠀',
		'⠠⠽⡽⡽⣝⢮⡏⣿⢽⣢⠀⠈⠀⠸⡸⢜⢕⡀⠀⠳⡧⢗⡵⡧⢗⢵⢻⠽⡻⣯⣷⢿⠝⢊⠄⡢⣣⢗⢯⠪⡪⠣⠂⠀',
		'⠕⡹⣱⢧⡙⡆⢿⡈⢿⢒⠅⡀⢽⡂⠌⡜⣕⢧⡢⡢⢔⢯⢞⣞⡷⠿⢯⢿⠽⡚⡊⣑⢬⡢⡏⠞⢑⠡⠂⠅⠀⠁⠀⠀',
		'⢁⢪⢸⢩⠳⢬⡒⢝⡌⠇⡪⢀⠪⣇⠨⠂⡆⠳⡑⢭⡊⢍⣐⢂⢚⠒⡂⠀⠀⡨⣎⠎⡊⠄⢂⠡⠠⣠⡾⡇⠀⠀⠀⠀',
		'⠐⡂⢕⣍⡻⢖⣮⣕⣅⡑⢈⢂⠱⣳⡂⡆⢕⡈⣇⢕⢭⠢⣁⢋⢊⢔⢜⡔⢆⣤⣴⢷⣻⡻⣟⣽⣻⢽⢽⣻⠀⠀⠀⠀',
		'⠀⠢⢑⢎⡞⣜⢞⣽⣮⡢⠀⡂⠕⢭⢲⠨⠀⡂⢱⠠⡣⢃⢂⢎⢜⡜⡼⢪⡻⡽⡯⡿⡽⣝⡷⡽⣪⡯⣳⢽⠀⠀⠀⠀',
		'⠀⢈⢂⠯⣖⢅⢏⢞⣞⣗⠄⠀⢂⠢⡉⡲⡅⠆⢌⢔⢐⢀⠎⢐⢁⠑⡸⡡⡫⡽⡽⣝⢽⡜⣞⢽⢱⣫⢮⠎⠀⠀⠀⠀',
		'⠀⠀⠔⡡⠻⣷⡪⡸⢜⣞⡂⠀⠀⠂⠂⢆⢊⢊⠆⠅⠂⠔⠡⠁⠂⢜⠜⡱⣹⢝⣎⢷⡪⡕⢜⢜⢕⢇⣯⠃⠀⠀⠀⠀',
		'⠀⠀⠐⡡⢅⠝⣿⣜⢵⢕⡧⠀⠀⠀⠀⠀⠈⠀⠁⠡⢁⠁⡂⠡⠨⡪⢪⢸⢵⡫⡿⡜⡆⡎⡅⡗⠝⠜⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠈⡢⢃⢕⠿⣭⢓⡣⡀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠈⠀⢱⢊⠆⣗⣝⣽⣜⢽⡕⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⢊⢎⣄⡍⡑⢵⢱⢂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⡆⡪⢪⡪⣞⢼⡺⣝⠆⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⡪⡸⣸⡸⣰⢅⢗⠄⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⢜⢌⢪⢎⢞⡽⣱⢯⡳⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠫⡪⣪⢖⡕⣎⢆⠀⠀⠀⠀⠀⠀⠀⠀⠀⢐⢕⠜⡜⡵⡫⡮⡳⣝⠂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⢣⠢⣲⢪⠮⠺⠕⠀⠀⠀⠀⠀⠀⠀⠀⠠⡑⣕⢭⡪⢗⣝⢵⣫⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠁⢠⢴⣄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠖⡡⠷⡵⣫⢞⡺⣝⠂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⡠⣝⢽⣺⣟⢶⢤⢖⣆⠀⠀⠀⠀⢰⠡⡊⡭⡾⣜⡮⡮⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠠⡸⡼⡯⣷⡿⣝⢾⢕⢗⡄⠀⠀⢐⢇⢋⠪⡪⣺⢳⣫⠃⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⡀⡝⣼⣻⣻⢷⡫⡎⡞⠝⠑⠁⠀⠀⢼⡳⣕⢧⣪⠽⣝⠂⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠠⡮⣞⢿⡮⣗⣟⢯⠊⠀⠀⠀⠀⠀⠀⣂⣁⡫⣗⢝⢼⡽⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⡫⢽⢽⢽⡺⠳⠋⠁⠀⠀⠀⠀⠀⠀⢌⢶⢥⣑⠽⣺⡸⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡤⣦⣄⢉⠑⢟⣞⠇⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⢯⢮⢽⢽⢷⠀⠀⠈⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⠼⡭⣗⢿⢽⡽⣳⡄⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢀⣸⢽⡺⣵⢿⢽⡺⣗⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⡠⣞⣽⣺⣻⢼⢯⣻⡽⡝⠁⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⢐⢮⡳⣟⡾⡯⡷⣻⡮⡏⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀',
		'⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠃⠯⡺⡽⡽⡝⠵⠋⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀'
	];
	var SEAT = 26;

	var LINKS = {
		wallet: 'https://app.zerion.io/robertneal.eth/overview',
		github: 'https://github.com/robneal',
		source: 'https://github.com/robneal/robneal.github.io',
		linkedin: 'https://www.linkedin.com/in/robertneal3/',
		resume: new URL('Robert_Neal_Resume.pdf', document.baseURI).href
	};

	// The email address is set once, near the top of the page.
	function email() {
		var setting = document.querySelector('meta[name="contact-address"]');
		var address = setting && setting.content.trim();
		return address ? [['Email', address, 'mailto:' + address]] : [];
	}

	var words = function (el) { return el.textContent.trim().replace(/\s+/g, ' '); };

	// Every command returns what to say, and rows of [name, text, link].
	var COMMANDS = {
		help: {
			about: 'this list',
			run: function () {
				return {
					say: 'Here’s what you can ask for.',
					rows: Object.keys(COMMANDS).map(function (name) { return [name, COMMANDS[name].about]; })
				};
			}
		},
		work: {
			about: 'where I’ve worked',
			run: function () {
				return {
					say: 'Newest first.',
					rows: Array.from(document.querySelectorAll('.job')).map(function (job) {
						var dates = words(job.querySelector('.job__dates'));
						return [dates, words(job.querySelector('.job__title')) + ', ' + words(job.querySelector('.job__role')).replace(dates, '').replace(/[,\s]+$/, '')];
					})
				};
			}
		},
		books: {
			about: 'the ones I’d recommend, in order',
			run: function () {
				return {
					say: 'Start with number one.',
					rows: Array.from(document.querySelectorAll('.spine')).map(function (spine, i) {
						return [String(i + 1), words(spine.querySelector('.spine__title')) + ', by ' + words(spine.parentNode.querySelector('.book-facts__author'))];
					})
				};
			}
		},
		listen: {
			about: 'hear the About section',
			run: function () {
				if (window.listenToAbout) window.listenToAbout();
				return { say: 'Playing. It’s about two minutes.', rows: [], close: true };
			}
		},
		wallet: {
			about: 'robertneal.eth',
			run: function () {
				return { say: 'This is my name on Ethereum.', rows: [['robertneal.eth', 'on Zerion', LINKS.wallet]] };
			}
		},
		resume: {
			about: 'the PDF',
			run: function () { return { say: 'One click and it’s yours.', rows: [['Resume', 'PDF', LINKS.resume]] }; }
		},
		code: {
			about: 'GitHub, and how this site is built',
			run: function () {
				return { say: 'No framework here. Plain HTML, Sass and JavaScript.', rows: [['GitHub', 'robneal', LINKS.github], ['This site', 'the source', LINKS.source]] };
			}
		},
		contact: {
			about: 'how to reach me',
			run: function () {
				return { say: 'Tell me you came in through the console.', rows: email().concat([['LinkedIn', 'robertneal3', LINKS.linkedin]]) };
			}
		}
	};

	// In the browser's console --------------------------------------------- /
	var STYLE = {
		art: 'color:#C4DAD9;background:#312D32;font:11px/15px Menlo,Consolas,monospace;padding:0 6px;display:inline-block',
		name: 'font:800 26px/1.5 "Schibsted Grotesk",system-ui,sans-serif',
		text: 'font:14px/1.6 system-ui,sans-serif',
		key: 'color:#4F8F8D;font:700 13px/1.7 Menlo,Consolas,monospace',
		value: 'font:13px/1.7 Menlo,Consolas,monospace'
	};

	function printRows(rows) {
		if (!rows.length) return;
		var wide = Math.max.apply(null, rows.map(function (row) { return row[0].length; })) + 3;
		var styles = [];
		var text = rows.map(function (row) {
			styles.push(STYLE.key, STYLE.value);
			return '%c' + row[0].padEnd(wide) + '%c' + (/^http/.test(row[2]) ? row[2] : row[1]);
		}).join('\n');
		console.log.apply(console, [text].concat(styles));
	}

	window.robert = {};
	Object.keys(COMMANDS).forEach(function (name) {
		window.robert[name] = function () {
			var answer = COMMANDS[name].run();
			printRows(answer.rows);
			return answer.say;
		};
	});

	// The ledge runs out to both sides of me.
	var art = FIGURE.map(function (line, row) {
		var out = row === SEAT ? '⠶' : '⠀';
		if (row === SEAT) line = line.replace(/^⠀+|⠀+$/g, function (gap) { return out.repeat(gap.length); });
		return out + line + out.repeat(3);
	}).join('\n');

	console.log('%c' + art, STYLE.art);
	console.log('%cHi, I’m Robert.', STYLE.name);
	console.log('%cYou opened the console, so let’s skip the sales page.', STYLE.text);
	printRows([
		['robertneal.eth', 'on Zerion', LINKS.wallet],
		['GitHub', 'robneal', LINKS.github],
		['This site', 'the source', LINKS.source],
		['Resume', 'PDF', LINKS.resume]
	].concat(email()));
	console.log('%cThere’s more. Type %crobert.help()', STYLE.text, STYLE.key);

	// On the page ----------------------------------------------------------- /
	var signature = document.querySelector('.site-footer__signature');
	if (!signature || !window.HTMLDialogElement) return;

	function make(tag, name, text) {
		var el = document.createElement(tag);
		if (name) el.className = name;
		if (text) el.textContent = text;
		return el;
	}

	var panel, output, input;

	function answerWith(answer) {
		output.append(make('p', 'console__say', answer.say));
		if (!answer.rows.length) return;
		var list = make('dl', 'console__rows');
		answer.rows.forEach(function (row) {
			list.append(make('dt', '', row[0]));
			var value = make('dd', '', row[2] ? '' : row[1]);
			if (row[2]) {
				var link = make('a', '', row[1]);
				link.href = row[2];
				if (!/^mailto:/.test(row[2])) { link.target = '_blank'; link.rel = 'noopener'; }
				value.append(link);
			}
			list.append(value);
		});
		output.append(list);
	}

	function run(typed) {
		// robert.help() works here too.
		var name = typed.trim().toLowerCase().replace(/^robert\./, '').replace(/\(\s*\)?;?$/, '');
		if (!name) return;
		if (name === 'exit' || name === 'close') { panel.close(); return; }
		if (name === 'clear') { output.replaceChildren(); return; }

		var asked = make('p', 'console__asked', name);
		output.append(asked);
		var command = Object.prototype.hasOwnProperty.call(COMMANDS, name) && COMMANDS[name];
		if (!command) {
			output.append(make('p', 'console__say', 'I don’t know that one. Try help.'));
		} else {
			var answer = command.run();
			answerWith(answer);
			if (answer.close) { panel.close(); return; }
		}
		output.scrollTop = asked.offsetTop - output.offsetTop - 8;
	}

	function build() {
		panel = make('dialog', 'console');
		panel.setAttribute('aria-label', 'Robert’s console');

		var figure = make('pre', 'console__figure', FIGURE.join('\n'));
		figure.setAttribute('aria-hidden', 'true');

		var close = make('button', 'console__close');
		close.type = 'button';
		close.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4 4 16"></path></svg><span class="unseen">Close</span>';
		close.addEventListener('click', function () { panel.close(); });

		output = make('div', 'console__output');
		output.setAttribute('aria-live', 'polite');
		output.tabIndex = 0;
		output.append(make('p', 'console__say', 'You found the console. The same commands work in your browser’s own one, starting with robert.help().'));
		answerWith({ say: '', rows: [['On-chain', 'robertneal.eth', LINKS.wallet], ['Code', 'github.com/robneal', LINKS.github], ['Resume', 'PDF', LINKS.resume]].concat(email()) });

		var keys = make('div', 'console__keys');
		Object.keys(COMMANDS).forEach(function (name) {
			var key = make('button', '', name);
			key.type = 'button';
			key.addEventListener('click', function () { run(name); });
			keys.append(key);
		});

		var form = make('form', 'console__prompt');
		input = make('input');
		input.type = 'text';
		input.id = 'console-command';
		var label = make('label', 'unseen', 'Type a command');
		label.htmlFor = input.id;
		input.placeholder = 'type help, or pick one above';
		['autocomplete', 'autocapitalize', 'spellcheck'].forEach(function (name) { input.setAttribute(name, name === 'spellcheck' ? 'false' : 'off'); });
		form.append(label, input);
		form.addEventListener('submit', function (event) { event.preventDefault(); run(input.value); input.value = ''; });

		panel.append(figure, make('p', 'console__name', 'Hi, I’m Robert.'), output, keys, form, close);
		// A click outside the panel closes it.
		panel.addEventListener('click', function (event) { if (event.target === panel && event.clientY < panel.getBoundingClientRect().top) panel.close(); });
		document.querySelector('.page').append(panel);
	}

	var button = make('button', '', signature.textContent);
	button.type = 'button';
	button.setAttribute('aria-haspopup', 'dialog');
	button.title = 'Open the console';
	button.addEventListener('click', function () {
		if (!panel) build();
		panel.showModal();
		if (window.matchMedia('(hover: hover)').matches) input.focus(); // no surprise keyboard on phones
	});
	signature.replaceChildren(button);
}());
