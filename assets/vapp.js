(function () {
	var root = document.querySelector('.vapp');
	if (!root) return;
	var q = root.querySelector('.vapp-search input'),
		secs = [].slice.call(root.querySelectorAll('.vapp-sec')),
		nav = [].slice.call(root.querySelectorAll('.vapp-nav a')),
		empty = root.querySelector('.vapp-empty');
	/* zoeken */
	if (q) {
		q.addEventListener('input', function () {
			var t = q.value.trim().toLowerCase(),
				any = false;
			secs.forEach(function (s) {
				var items = [].slice.call(s.querySelectorAll('[data-vs]')),
					hit = 0;
				if (!items.length) {
					var m = !t || s.textContent.toLowerCase().indexOf(t) > -1;
					s.classList.toggle('vapp-hide', !m);
					if (m) any = true;
					return;
				}
				var head = (s.querySelector('h2') || {}).textContent || '';
				var all = t && head.toLowerCase().indexOf(t) > -1;
				items.forEach(function (i) {
					var m = !t || all || i.textContent.toLowerCase().indexOf(t) > -1;
					i.classList.toggle('vapp-hide', !m);
					if (m) hit++;
				});
				s.classList.toggle('vapp-hide', !hit);
				if (hit) any = true;
			});
			nav.forEach(function (a) {
				var s = document.getElementById(a.getAttribute('href').slice(1));
				a.classList.toggle('vapp-hide', !!(s && s.classList.contains('vapp-hide')));
			});
			if (empty) empty.style.display = any ? 'none' : 'block';
		});
		document.addEventListener('keydown', function (e) {
			if (
				e.key === '/' &&
				document.activeElement.tagName !== 'INPUT' &&
				document.activeElement.tagName !== 'TEXTAREA'
			) {
				e.preventDefault();
				q.focus();
			}
		});
	}
	/* actieve sectie in de zijbalk */
	function act() {
		var y = window.scrollY + 120,
			cur = secs[0];
		secs.forEach(function (s) {
			if (!s.classList.contains('vapp-hide') && s.getBoundingClientRect().top + window.scrollY <= y) cur = s;
		});
		nav.forEach(function (a) {
			a.classList.toggle('is-on', cur && a.getAttribute('href') === '#' + cur.id);
		});
	}
	window.addEventListener('scroll', act, { passive: true });
	act();
	nav.forEach(function (a) {
		a.addEventListener('click', function (e) {
			var s = document.getElementById(a.getAttribute('href').slice(1));
			if (s) {
				e.preventDefault();
				window.scrollTo({ top: s.getBoundingClientRect().top + window.scrollY - 50, behavior: 'smooth' });
			}
		});
	});
	/* tellers "aan" per sectie */
	function cnt() {
		nav.forEach(function (a) {
			var s = document.getElementById(a.getAttribute('href').slice(1)),
				em = a.querySelector('em');
			if (!s || !em || !em.hasAttribute('data-c')) return;
			var b = s.querySelectorAll('.sw input:not(:disabled),.vapp-sw input');
			var on = 0;
			b.forEach(function (i) {
				if (i.checked) on++;
			});
			em.textContent = on + '/' + b.length;
		});
	}
	root.addEventListener('change', cnt);
	cnt();
	/* niet-opgeslagen wijzigingen */
	var st = root.querySelector('.vapp-save span'),
		dirty = false;
	function mark() {
		if (dirty) return;
		dirty = true;
		if (st) {
			st.textContent = st.getAttribute('data-dirty') || 'Niet-opgeslagen wijzigingen';
			st.classList.add('is-dirty');
		}
	}
	root.addEventListener('input', function (e) {
		if (!e.target.closest('.vapp-search')) mark();
	});
	root.addEventListener('change', function (e) {
		if (!e.target.closest('.vapp-search')) mark();
	});
	root.querySelectorAll('form').forEach(function (f) {
		f.addEventListener('submit', function () {
			dirty = false;
		});
	});
	window.addEventListener('beforeunload', function (e) {
		if (dirty) {
			e.preventDefault();
			e.returnValue = '';
		}
	});
})();

/* 2.2.4: voorbeeld van een functie openen en foutmeldingen selecteren, zonder inline-handlers. */
document.addEventListener(
	'click',
	function (e) {
		var b = e.target && e.target.closest ? e.target.closest('[data-zeplanix-pv]') : null;
		if (b) {
			e.preventDefault();
			e.stopPropagation();
			var m = b.closest('.m');
			if (m) m.classList.toggle('pv-open');
			return;
		}
		var x = e.target && e.target.closest ? e.target.closest('[data-zeplanix-select]') : null;
		if (x && x.select) x.select();
	},
	true
);
