/* Zeplanix One: favorieten op de voertuigkaarten (zoals de showroom op zeplanix.com). Vergelijken zit in Zeplanix One Pro. */
(function () {
	var T = (window.zeplanixOne && zeplanixOne.t) || {};
	function lsGet(k, d) {
		try {
			return JSON.parse(localStorage.getItem(k) || d);
		} catch (e) {
			return JSON.parse(d);
		}
	}
	function lsSet(k, v) {
		try {
			localStorage.setItem(k, JSON.stringify(v));
		} catch (e) {}
	}
	var FAV = lsGet('zx-fav', '{}');
	var cards = function () {
		return [].slice.call(document.querySelectorAll('.zeplanix-card[data-id],[data-zx-tools][data-id]'));
	};
	function byId(id) {
		return document.querySelector('.zeplanix-card[data-id="' + id + '"]');
	}

	function paint() {
		cards().forEach(function (c) {
			var id = c.dataset.id,
				f = c.querySelector('[data-zeplanix-fav]');
			c.classList.toggle('is-fav', !!FAV[id]);
			if (f) f.setAttribute('aria-pressed', FAV[id] ? 'true' : 'false');
		});
		var n = Object.keys(FAV).filter(function (id) {
			return byId(id);
		}).length;
		document.querySelectorAll('[data-zeplanix-favbar]').forEach(function (b) {
			b.hidden = !n;
			b.querySelector('em').textContent = n;
		});
		document.dispatchEvent(new CustomEvent('zeplanix:paint'));
	}
	window.zeplanixTools = {
		byId: byId,
		lsGet: lsGet,
		lsSet: lsSet,
		paint: function () {
			paint();
		}
	};

	/* knop "Mijn favorieten" boven elk raster */
	document.querySelectorAll('[data-zeplanix-grid]').forEach(function (g) {
		if (!g.querySelector('[data-zeplanix-fav]')) return;
		var b = document.createElement('button');
		b.type = 'button';
		b.className = 'zeplanix-favbar';
		b.setAttribute('data-zeplanix-favbar', '');
		b.hidden = true;
		b.setAttribute('aria-pressed', 'false');
		b.innerHTML =
			'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/></svg>' +
			(T.favs || 'Mijn favorieten') +
			' <em>0</em>';
		b.addEventListener('click', function () {
			var on = !g.classList.contains('only-fav');
			g.classList.toggle('only-fav', on);
			b.setAttribute('aria-pressed', on ? 'true' : 'false');
		});
		g.parentNode.insertBefore(b, g);
	});

	document.addEventListener(
		'click',
		function (e) {
			var b = e.target.closest('[data-zeplanix-fav]');
			if (!b) return;
			e.preventDefault();
			e.stopPropagation();
			var id = b.closest('[data-id]').dataset.id;
			if (FAV[id]) delete FAV[id];
			else FAV[id] = 1;
			lsSet('zx-fav', FAV);
			paint();
		},
		true
	);
	paint();
})();
