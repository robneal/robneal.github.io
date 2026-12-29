/*
	Listen to the About section. The recording and the page share one set of
	times: every sentence is <span class="said" data-at="seconds">, written by
	_tools/read_aloud.py. It also writes how loud the voice is from moment to
	moment, so the bars on the player move with the actual words.

	Without this script you get the browser's own audio controls.
*/
(function () {
	'use strict';

	var slot = document.querySelector('.listen');
	if (!slot) return;

	var player = slot.querySelector('.listen__player');
	var audio = slot.querySelector('.listen__audio');
	var one = function (name) { return player.querySelector(name); };
	var seek = one('.listen__seek');
	var along = one('.listen__along');
	var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
	var SPEEDS = [1, 1.25, 1.5, .75];
	var length = Number(audio.dataset.length);

	var lines = Array.from(document.querySelectorAll('.said')).map(function (el) {
		return { el: el, at: Number(el.dataset.at), part: el.dataset.part };
	});
	var parts = lines.filter(function (line) { return line.part; });
	parts.forEach(function (part) {
		var job = part.el.closest('.job');
		part.button = job && job.querySelector('[data-listen-from]');
	});

	// The button beside the title. It does the same as the one on the player.
	var early = document.querySelector('.about__listen');

	var started = false;   // pressed play at least once
	var following = true;  // Read along: keep the sentence on screen
	var away = false;      // the player's place on the page is off screen
	var closed = false;
	var now = null;
	var place = null;

	function clock(seconds) {
		var s = Math.max(0, Math.round(seconds));
		return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
	}

	function time() { return place === null ? audio.currentTime : place; }

	function lastBefore(list, seconds) {
		var found = list[0];
		list.forEach(function (item) { if (item.at <= seconds + 0.05) found = item; });
		return found;
	}

	// The voice ------------------------------------------------------------ /
	// The middle bar is right now. To its left is what was just said, and to its
	// right is what's coming.
	var BARS = 19;
	var voice = null;
	var bars = [];
	var REST = [.16, .24, .2, .32, .22, .38, .26, .3, .2, .4, .22, .34, .26, .3, .18, .36, .22, .28, .16];
	for (var i = 0; i < BARS; i += 1) bars.push(one('.listen__voice').appendChild(document.createElement('i')));

	function loudAt(seconds) {
		if (!voice) return 0;
		var spot = seconds / voice.every;
		var first = Math.floor(spot);
		var level = function (n) { return parseInt(voice.levels[n] || '0', 16) / 15; };
		return level(first) + (level(first + 1) - level(first)) * (spot - first);
	}

	function drawVoice() {
		var talking = !audio.paused && voice && !calm.matches;
		bars.forEach(function (bar, n) {
			var from = n - (BARS - 1) / 2;
			var size = talking ? .1 + .9 * loudAt(time() + from * voice.every) * (1 - Math.abs(from) / BARS) : REST[n];
			bar.style.transform = 'scaleY(' + size.toFixed(3) + ')';
		});
	}

	function getVoice() {
		// Loaded as a script so the bars still move when the page is opened as a file.
		if (!voice) voice = window.aboutMeVoice || null;
	}

	// Playing -------------------------------------------------------------- /
	function goTo(seconds) {
		place = Math.min(Math.max(0, seconds), length - 0.5);
		if (audio.readyState) { audio.currentTime = place; place = null; }
		show();
	}

	function play(seconds) {
		started = true;
		closed = false;
		getVoice();
		if (seconds !== undefined) goTo(seconds);
		var playing = audio.play();
		if (playing) playing.catch(function () { show(); });
	}

	function toggle() { if (audio.paused) play(); else audio.pause(); }

	// Drawing -------------------------------------------------------------- /
	function show() {
		var t = time();
		var playing = !audio.paused;
		var part = lastBefore(parts, t);
		var line = started ? lastBefore(lines, t) : null;

		player.classList.toggle('is-playing', playing);
		one('.listen__play .unseen').textContent = playing ? 'Pause' : 'Play';
		early.classList.toggle('is-playing', playing);
		early.querySelector('.about__verb').textContent = playing ? 'Pause' : 'Listen';
		seek.value = t;
		seek.setAttribute('aria-valuetext', clock(t) + ' of ' + clock(length) + ', ' + part.part);
		along.setAttribute('aria-pressed', String(following && started));

		if (started) {
			one('.listen__part').textContent = part.part;
			one('.listen__time').textContent = clock(t) + ' of ' + clock(length);
		}

		parts.forEach(function (item) {
			var here = started && item === part;
			item.mark.classList.toggle('is-now', here);
			if (!item.button) return;
			item.button.classList.toggle('is-playing', here && playing);
			item.button.querySelector('.unseen').textContent = here && playing ? 'Pause' : 'Listen from ' + item.part;
		});

		move();
		if (line === now) return;
		if (now) now.el.classList.remove('is-now');
		if (line) line.el.classList.add('is-now');
		now = line;
		if (line && playing && following) keepInView(line.el);
	}

	// The parts that move all the time are drawn on every frame, but only while it's on.
	function move() {
		player.style.setProperty('--at', Math.min(1, time() / length));
		drawVoice();
	}

	function everyFrame() {
		move();
		if (!audio.paused) requestAnimationFrame(everyFrame);
	}

	function keepInView(el) {
		var box = el.getBoundingClientRect();
		if (box.top > 110 && box.bottom < window.innerHeight - 240) return;
		window.scrollTo({
			top: window.scrollY + box.top - window.innerHeight * 0.32,
			behavior: calm.matches ? 'auto' : 'smooth'
		});
	}

	function follow(yes) {
		if (following === yes) return;
		following = yes;
		along.setAttribute('aria-pressed', String(yes && started));
	}

	// Scrolled past the player while it's on? It waits at the bottom of the window.
	function dock() {
		var docked = started && away && !closed;
		if (docked === player.classList.contains('is-docked')) return;
		slot.style.minHeight = docked ? slot.offsetHeight + 'px' : '';
		player.classList.toggle('is-docked', docked);
	}

	// Wiring --------------------------------------------------------------- /
	parts.forEach(function (part, n) {
		var mark = document.createElement('button');
		mark.type = 'button';
		mark.tabIndex = -1; // the slider and the play buttons cover this for keyboards
		mark.className = 'listen__mark';
		mark.style.setProperty('--at', part.at / length);
		mark.textContent = part.part.split(' ')[0];
		mark.addEventListener('click', function () { play(part.at); });
		one('.listen__parts').append(mark);
		part.mark = mark;

		// A gap in the ledge where one part ends and the next begins.
		if (n > 0) {
			var gap = document.createElement('i');
			gap.className = 'listen__gap';
			gap.style.setProperty('--at', part.at / length);
			one('.listen__rail').insertBefore(gap, seek);
		}

		if (!part.button) return;
		part.button.hidden = false;
		part.button.addEventListener('click', function () {
			if (part.button.classList.contains('is-playing')) audio.pause();
			else if (started && lastBefore(parts, time()) === part && time() > part.at + 0.1) play();
			else play(part.at);
		});
	});

	// Once it's on, any sentence is a place to listen from.
	lines.forEach(function (line) {
		line.el.addEventListener('click', function () {
			if (started && !String(window.getSelection())) play(line.at);
		});
	});

	one('.listen__play').addEventListener('click', toggle);
	early.addEventListener('click', toggle);
	early.hidden = false;
	player.querySelectorAll('[data-step]').forEach(function (button) {
		button.addEventListener('click', function () { started = true; goTo(time() + Number(button.dataset.step)); });
	});
	one('.listen__speed').addEventListener('click', function (event) {
		var next = SPEEDS[(SPEEDS.indexOf(audio.playbackRate) + 1) % SPEEDS.length];
		audio.playbackRate = next;
		event.currentTarget.firstChild.textContent = next + '×';
	});
	one('.listen__close').addEventListener('click', function () { audio.pause(); closed = true; dock(); });
	seek.addEventListener('input', function () { started = true; closed = false; goTo(Number(seek.value)); });

	// Scrolling away turns Read along off. Pressing it takes you back to the
	// sentence being read, and follows it from there.
	along.addEventListener('click', function () {
		if (following && started) { follow(false); return; }
		follow(true);
		if (audio.paused) play();
		if (now) keepInView(now.el);
	});
	['wheel', 'touchmove'].forEach(function (name) {
		window.addEventListener(name, function () { if (!audio.paused) follow(false); }, { passive: true });
	});
	window.addEventListener('keydown', function (event) {
		if (!audio.paused && event.target === document.body && /^(Arrow(Up|Down)|Page|Home|End)/.test(event.key)) follow(false);
	});

	audio.addEventListener('loadedmetadata', function () {
		if (place !== null) { audio.currentTime = place; place = null; }
	});
	['play', 'pause', 'timeupdate', 'seeked'].forEach(function (name) { audio.addEventListener(name, show); });
	audio.addEventListener('play', function () { dock(); requestAnimationFrame(everyFrame); });
	audio.addEventListener('ended', function () {
		started = false;
		audio.currentTime = 0;
		show();
		dock();
		one('.listen__part').textContent = 'That’s everything';
		one('.listen__time').textContent = 'Thanks for listening';
	});

	new IntersectionObserver(function (entries) {
		away = !entries[entries.length - 1].isIntersecting;
		dock();
	}).observe(slot);

	audio.controls = false;
	player.hidden = false;
	document.documentElement.classList.add('can-listen');
	window.listenToAbout = function () { play(0); };
	show();
}());
