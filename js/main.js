/*
	Four small things happen here, with no libraries:
	sections move in the first time you reach them, the header shows where you
	are, picking a book takes it off the shelf, and the years of experience count
	themselves. The page has all its words and links without any of it.
*/
(function () {
	'use strict';

	var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
	var GLIDE = 'cubic-bezier(.2,.8,.2,1)';
	var LAND = 'cubic-bezier(.3,1.35,.5,1)';

	// name: [keyframes, duration, easing, wait between neighbours]
	var MOVES = {
		rise: [[{ opacity: 0, transform: 'translateY(56px)' }, { opacity: 1, transform: 'none' }], 480, GLIDE, 80],
		sit: [[{ opacity: 0, transform: 'translateY(-44px)' }, { opacity: 1, transform: 'none' }], 640, LAND, 120],
		shelf: [[{ opacity: 1, transform: 'translateY(105%)' }, { opacity: 1, transform: 'none' }], 640, LAND, 45],
		wipe: [[{ opacity: 1, clipPath: 'inset(100% 0 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], 560, GLIDE, 110],
		sign: [[{ opacity: 1, clipPath: 'inset(0 100% 0 0)' }, { opacity: 1, clipPath: 'inset(0 0 0 0)' }], 900, 'cubic-bezier(.5,0,.2,1)', 120]
	};

	// The opening moves in as the page loads. Everything after it stays in plain
	// sight until somebody scrolls, so reader views, crawlers, printers and anything
	// that takes one picture of the page get all of it. Once you're scrolling, a
	// thing is hidden just before it comes up, then moves in.
	function moveIn(root) {
		var doc = document.documentElement;
		if (calm.matches || !('IntersectionObserver' in window)) {
			doc.classList.remove('will-move');
			return;
		}

		function play(el) {
			var move = MOVES[el.dataset.in];
			var animation = el.animate(move[0], {
				duration: move[1],
				easing: move[2],
				delay: Number(el.dataset.d || 0) * move[3],
				fill: 'backwards'
			});
			el.removeAttribute('data-in');
			el.classList.remove('is-waiting');
			return animation;
		}

		// Things that arrive together are watched together.
		var groups = new Map();
		root.querySelectorAll('[data-in]').forEach(function (el) {
			var group = el.closest('[data-in-group]') || el;
			if (!groups.has(group)) groups.set(group, []);
			groups.get(group).push(el);
		});

		function inView(group) { return group.getBoundingClientRect().top < window.innerHeight; }

		// Calls back once, when a group comes within reach of the bottom of the window.
		function when(margin, then) {
			var observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (!entry.isIntersecting) return;
					observer.unobserve(entry.target);
					then(groups.get(entry.target));
				});
			}, { rootMargin: '0px 0px ' + margin + ' 0px' });
			return observer;
		}

		groups.forEach(function (els, group) {
			if (!inView(group)) return;
			if (group.closest('.hero')) els.forEach(play);
			groups.delete(group);
		});
		doc.classList.remove('will-move');

		window.addEventListener('scroll', function () {
			var near = when('60%', function (els) {
				els.forEach(function (el) { if (el.dataset.in) el.classList.add('is-waiting'); });
			});
			var here = when('-12%', function (els) { els.forEach(play); });
			// The last thing on the page can't get that far up the window.
			var last = when('0px', function (els) { els.forEach(play); });
			groups.forEach(function (els, group) {
				if (inView(group)) return;
				near.observe(group);
				(group.closest('.site-footer') ? last : here).observe(group);
			});
		}, { once: true, passive: true });
	}

	// The header stays at the top. It underlines the part you're in, and its resume
	// link turns into the button once the big one has scrolled away.
	function markPlace(root) {
		var header = root.querySelector('.site-header');
		var button = root.querySelector('.hero .btn');
		if (!header || !button || !('IntersectionObserver' in window)) return;

		new IntersectionObserver(function (entries) {
			var last = entries[entries.length - 1];
			header.classList.toggle('is-past', !last.isIntersecting && last.boundingClientRect.top < 0);
		}, { rootMargin: '-' + header.offsetHeight + 'px 0px 0px 0px' }).observe(button);

		var links = Array.from(header.querySelectorAll('.site-nav a[href^="#"]'));
		var parts = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				links.forEach(function (link) {
					if (link.hash !== '#' + entry.target.id) return;
					if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
					else link.removeAttribute('aria-current');
				});
			});
		}, { rootMargin: '-45% 0px -55% 0px' });
		links.forEach(function (link) { parts.observe(root.querySelector(link.hash)); });
	}

	function openBooks(root) {
		var shelf = root.querySelector('.books__shelf');
		if (!shelf) return;

		var panel = root.querySelector('.open-book');
		var spines = Array.from(shelf.querySelectorAll('.spine'));
		var object = panel.querySelector('.open-book__object');
		var part = function (name) { return panel.querySelector('.open-book__' + name); };
		var picked = -1;
		var wait;

		// Everything about a book is written next to its spine, for anyone who can't
		// see the shelf. The panel gets its words from there.
		var facts = spines.map(function (spine) {
			var here = spine.parentNode;
			var link = function (way) {
				var a = here.querySelector('[data-way="' + way + '"]');
				if (!a) return '';
				a.tabIndex = -1; // the panel has the same links, where you can see them
				return a.href;
			};
			var paint = getComputedStyle(spine);
			return {
				paper: [paint.backgroundColor, paint.color],
				title: spine.querySelector('.spine__title').textContent,
				author: here.querySelector('.book-facts__author').textContent,
				about: here.querySelector('.book-facts__about').textContent,
				read: link('read'),
				listen: link('listen')
			};
		});

		function describe(index, inside) {
			var book = facts[index];
			var one = function (name) { return inside.querySelector('.open-book__' + name); };
			one('number').textContent = index + 1;
			one('title').textContent = book.title;
			one('author').textContent = book.author;
			one('about').textContent = book.about;
			// Some only come one way: two have no audiobook, and two are Audible courses.
			['read', 'listen'].forEach(function (way) {
				one(way).hidden = !book[way];
				if (book[way]) one(way).href = book[way];
			});
		}

		// Leave room for the longest description, or the shelf would jump
		// out from under the pointer. A copy is measured, so a screen reader
		// doesn't hear every book go by.
		function steady() {
			var room = 0;
			var copy = panel.cloneNode(true);
			copy.style.cssText = 'position: absolute; visibility: hidden; min-height: 0; width: ' + panel.offsetWidth + 'px';
			copy.setAttribute('aria-hidden', 'true');
			copy.classList.remove('is-waiting');
			panel.parentNode.append(copy);
			facts.forEach(function (book, index) {
				describe(index, copy);
				room = Math.max(room, copy.offsetHeight);
			});
			copy.remove();
			panel.style.minHeight = room + 'px';
		}

		function pick(index) {
			if (index === picked) return;
			var first = picked === -1;
			var spine = spines[index];
			var title = facts[index].title;
			var paper = facts[index].paper;
			picked = index;
			spines.forEach(function (el, i) { el.setAttribute('aria-pressed', String(i === index)); });

			describe(index, panel);
			object.classList.toggle('open-book__object--square', !facts[index].read);
			part('cover').src = spine.dataset.cover;
			part('cover').alt = 'Cover of ' + title;
			part('spine').firstElementChild.textContent = title;
			part('spine').style.background = paper[0];
			part('spine').style.color = paper[1];

			// It comes off the shelf spine first, then turns to show you the cover.
			if (!first && !calm.matches) {
				object.animate(
					[{ transform: 'translateY(60px) rotateY(88deg)' }, { transform: 'translateY(0) rotateY(24deg)' }],
					{ duration: 640, easing: LAND }
				);
			}
		}

		spines.forEach(function (spine, index) {
			spine.addEventListener('click', function () {
				clearTimeout(wait);
				pick(index);
			});

			spine.addEventListener('keydown', function (event) {
				var step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
				if (step && spines[index + step]) { event.preventDefault(); spines[index + step].focus(); pick(index + step); }
			});

			// Resting on a book picks it too. Passing over one on the way somewhere else does not.
			spine.addEventListener('pointerenter', function (event) {
				if (event.pointerType !== 'mouse') return;
				clearTimeout(wait);
				wait = setTimeout(function () { pick(index); }, 220);
			});
			spine.addEventListener('pointerleave', function () { clearTimeout(wait); });
		});

		pick(0);
		steady();
		// From here on, a screen reader hears about the book you pick.
		part('words').setAttribute('aria-live', 'polite');
		if (document.fonts) document.fonts.ready.then(steady);
		var width = window.innerWidth;
		window.addEventListener('resize', function () {
			if (window.innerWidth === width) return;
			width = window.innerWidth;
			steady();
		});
	}

	// <span data-years-since="2017-02">9+</span> becomes 10+ in February 2027, and so on.
	function countYears(root) {
		var today = new Date();
		root.querySelectorAll('[data-years-since]').forEach(function (el) {
			var start = el.dataset.yearsSince.split('-').map(Number);
			var years = today.getFullYear() - start[0];
			if (today.getMonth() + 1 < start[1]) years -= 1;
			el.textContent = years + '+';
		});
	}

	window.siteReady = true;
	markPlace(document);
	countYears(document);
	openBooks(document);
	moveIn(document);
}());
