/*
	Listen to the About section. The recording and the page share one set of
	times: every sentence is <span class="said" data-at="seconds">, written by
	_tools/read_aloud.py. The player lights up the sentence being read, keeps it
	on screen, and follows you down the page if you scroll past it.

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
	var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
	var SPEEDS = [1, 1.25, 1.5];
	var length = Number(audio.dataset.length);

	var lines = Array.from(document.querySelectorAll('.said')).map(function (el) {
		return { el: el, at: Number(el.dataset.at), part: el.dataset.part };
	});
	var parts = lines.filter(function (line) { return line.part; });
	parts.forEach(function (part) {
		var job = part.el.closest('.job');
		part.button = job && job.querySelector('[data-listen-from]');
	});

	var started = false;   // pressed play at least once
	var following = false; // keep the sentence on screen until the reader scrolls
	var away = false;      // the player's place on the page is off screen
	var closed = false;
	var now = null;
	var place = null;

	function clock(seconds) {
		var s = Math.max(0, Math.round(seconds));
		return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
	}

	function lastBefore(list, time) {
		var found = list[0];
		list.forEach(function (item) { if (item.at <= time + 0.05) found = item; });
		return found;
	}

	// Playing ------------------------------------------------------------ /
	function goTo(seconds) {
		place = Math.min(Math.max(0, seconds), length - 0.5);
		if (audio.readyState) { audio.currentTime = place; place = null; }
		show();
	}

	function play(seconds) {
		started = true;
		following = true;
		closed = false;
		if (seconds !== undefined) goTo(seconds);
		var playing = audio.play();
		if (playing) playing.catch(function () { show(); });
	}

	function toggle() { if (audio.paused) play(); else audio.pause(); }

	// Drawing ------------------------------------------------------------ /
	function show() {
		var time = place === null ? audio.currentTime : place;
		var playing = !audio.paused;
		var part = lastBefore(parts, time);
		var line = started ? lastBefore(lines, time) : null;

		player.style.setProperty('--at', Math.min(1, time / length));
		player.classList.toggle('is-playing', playing);
		one('.listen__play .unseen').textContent = playing ? 'Pause' : 'Play';
		seek.value = time;
		seek.setAttribute('aria-valuetext', clock(time) + ' of ' + clock(length) + ', ' + part.part);

		if (started) {
			one('.listen__part').textContent = part.part;
			one('.listen__time').textContent = clock(time) + ' of ' + clock(length);
		}

		parts.forEach(function (item) {
			var here = started && item === part;
			item.mark.classList.toggle('is-now', here);
			if (!item.button) return;
			item.button.classList.toggle('is-playing', here && playing);
			item.button.querySelector('.unseen').textContent = here && playing ? 'Pause' : 'Listen from ' + item.part;
		});

		if (line === now) return;
		if (now) now.el.classList.remove('is-now');
		if (line) line.el.classList.add('is-now');
		now = line;
		if (line && playing && following) keepInView(line.el);
	}

	function keepInView(el) {
		var box = el.getBoundingClientRect();
		if (box.top > 90 && box.bottom < window.innerHeight - 190) return;
		window.scrollTo({
			top: window.scrollY + box.top - window.innerHeight * 0.36,
			behavior: calm.matches ? 'auto' : 'smooth'
		});
	}

	// Scrolled past the player while it's on? It waits at the bottom of the window.
	function dock() {
		var docked = started && away && !closed;
		if (docked === player.classList.contains('is-docked')) return;
		slot.style.minHeight = docked ? slot.offsetHeight + 'px' : '';
		player.classList.toggle('is-docked', docked);
	}

	// Wiring ------------------------------------------------------------- /
	parts.forEach(function (part) {
		var mark = document.createElement('button');
		mark.type = 'button';
		mark.tabIndex = -1; // the slider and the play buttons cover this for keyboards
		mark.className = 'listen__mark';
		mark.style.setProperty('--at', part.at / length);
		mark.textContent = part.part.split(' ')[0];
		mark.addEventListener('click', function () { play(part.at); });
		one('.listen__parts').append(mark);
		part.mark = mark;

		if (!part.button) return;
		part.button.hidden = false;
		part.button.addEventListener('click', function () {
			if (part.button.classList.contains('is-playing')) audio.pause();
			else if (started && lastBefore(parts, audio.currentTime) === part && audio.currentTime > part.at + 0.1) play();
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
	one('[data-back]').addEventListener('click', function () { goTo(audio.currentTime - 15); });
	one('[data-close]').addEventListener('click', function () { audio.pause(); closed = true; dock(); });
	one('[data-speed]').addEventListener('click', function (event) {
		var next = SPEEDS[(SPEEDS.indexOf(audio.playbackRate) + 1) % SPEEDS.length];
		audio.playbackRate = next;
		event.currentTarget.firstChild.textContent = next + '×';
	});
	seek.addEventListener('input', function () { started = true; closed = false; goTo(Number(seek.value)); });

	audio.addEventListener('loadedmetadata', function () {
		if (place !== null) { audio.currentTime = place; place = null; }
	});
	['play', 'pause', 'timeupdate', 'seeked'].forEach(function (name) { audio.addEventListener(name, show); });
	audio.addEventListener('play', dock);
	audio.addEventListener('ended', function () {
		started = false;
		audio.currentTime = 0;
		show();
		dock();
		one('.listen__part').textContent = 'That’s everything';
		one('.listen__time').textContent = 'Thanks for listening';
	});

	['wheel', 'touchmove'].forEach(function (name) {
		window.addEventListener(name, function () { following = false; }, { passive: true });
	});
	window.addEventListener('keydown', function (event) {
		if (/^(Arrow(Up|Down)|Page|Home|End)/.test(event.key) && event.target === document.body) following = false;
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
