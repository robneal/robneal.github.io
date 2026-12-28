/*
	Four small things happen here, with no libraries:
	sections move in the first time you reach them, picking a book takes it
	off the shelf, the email links are filled in from one setting, and the
	years of experience count themselves.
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

	function moveIn(root) {
		if (calm.matches || !('IntersectionObserver' in window)) {
			document.documentElement.classList.remove('will-move');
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
			return animation;
		}

		// Things that arrive together are watched together.
		var groups = new Map();
		root.querySelectorAll('[data-in]').forEach(function (el) {
			var group = el.closest('[data-in-group]') || el;
			if (!groups.has(group)) groups.set(group, []);
			groups.get(group).push(el);
		});

		var observer = new IntersectionObserver(function (entries) {
			entries.forEach(function (entry) {
				if (!entry.isIntersecting) return;
				observer.unobserve(entry.target);
				groups.get(entry.target).forEach(play);
			});
		}, { rootMargin: '0px 0px -12% 0px' });

		groups.forEach(function (els, group) { observer.observe(group); });
	}

	function openBooks(root) {
		var shelf = root.querySelector('.books__shelf');
		if (!shelf) return;

		var spines = Array.from(shelf.querySelectorAll('.spine'));
		var object = root.querySelector('.open-book__object');
		var part = function (name) { return root.querySelector('.open-book__' + name); };
		var picked = -1;
		var wait;

		function describe(index) {
			var spine = spines[index];
			part('number').textContent = index + 1;
			part('title').textContent = spine.querySelector('.spine__title').textContent;
			part('author').textContent = spine.dataset.author;
			part('about').textContent = spine.dataset.about;
			// Some only come one way: two have no audiobook, and one is an Audible course.
			['read', 'listen'].forEach(function (way) {
				part(way).hidden = !spine.dataset[way];
				if (spine.dataset[way]) part(way).href = spine.dataset[way];
			});
		}

		// Leave room for the longest description, or the shelf would jump
		// out from under the pointer.
		function steady() {
			var room = 0;
			var panel = root.querySelector('.open-book');
			panel.style.minHeight = '';
			spines.forEach(function (spine, index) {
				describe(index);
				room = Math.max(room, panel.offsetHeight);
			});
			panel.style.minHeight = room + 'px';
			describe(picked);
		}

		function pick(index) {
			if (index === picked) return;
			var first = picked === -1;
			var spine = spines[index];
			var title = spine.querySelector('.spine__title').textContent;
			var paint = getComputedStyle(spine);
			picked = index;
			spines.forEach(function (el, i) { el.setAttribute('aria-pressed', String(i === index)); });

			describe(index);
			object.classList.toggle('open-book__object--square', !spine.dataset.read);
			part('cover').src = spine.dataset.cover;
			part('cover').alt = 'Cover of ' + title;
			part('spine').firstElementChild.textContent = title;
			part('spine').style.background = paint.backgroundColor;
			part('spine').style.color = paint.color;

			// It comes off the shelf spine first, then turns to show you the cover.
			if (!first && !calm.matches) {
				object.animate(
					[{ transform: 'translateY(60px) rotateY(88deg)' }, { transform: 'translateY(0) rotateY(24deg)' }],
					{ duration: 640, easing: LAND }
				);
			}
		}

		spines.forEach(function (spine, index) {
			spine.setAttribute('role', 'button');

			spine.addEventListener('click', function (event) {
				event.preventDefault();
				clearTimeout(wait);
				pick(index);
			});

			spine.addEventListener('keydown', function (event) {
				var step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
				if (event.key === ' ') { event.preventDefault(); pick(index); }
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
		if (document.fonts) document.fonts.ready.then(steady);
		var width = window.innerWidth;
		window.addEventListener('resize', function () {
			if (window.innerWidth === width) return;
			width = window.innerWidth;
			steady();
		});
	}

	// One setting in the page head fills in every email link.
	function fillContact(root) {
		var setting = document.querySelector('meta[name="contact-address"]');
		var address = setting && setting.content.trim();
		if (!address) return;
		root.querySelectorAll('[data-email]').forEach(function (link) {
			link.href = 'mailto:' + address;
			link.hidden = false;
			link.removeAttribute('target');
			var note = link.querySelector('.unseen');
			if (note) note.remove();
			var text = link.querySelector('[data-email-text]');
			if (text) text.textContent = address;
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
	countYears(document);
	fillContact(document);
	openBooks(document);
	moveIn(document);
}());
