/* Zeplanix One 1.40.0 – wagenpagina zoals de showroom: financiering, pakketten met totaal, tabbladen (Modern 2), fotostapel (Luxe 2). */
(function () {
	'use strict';
	var page = document.querySelector('.zxp');
	if (!page) return;
	function $(s, r) {
		return (r || page).querySelector(s);
	}
	function $$(s, r) {
		return [].slice.call((r || page).querySelectorAll(s));
	}

	/* financiering */
	$$('[data-zxp-fin]').forEach(function (box) {
		var map = {};
		try {
			map = JSON.parse(box.getAttribute('data-zxp-fin'));
		} catch (e) {}
		var dp = $('[data-fx-dp]', box),
			terms = $('[data-fx-n]', box),
			out = $('[data-fx-out]', box),
			rep = $('[data-fx-rep]', box),
			dpv = $('[data-fx-dpv]', box);
		function calc() {
			var b = $('[aria-pressed=true]', terms),
				n = b ? b.getAttribute('data-n') : '60',
				k = dp.value + '-' + n,
				r = map[k];
			dpv.textContent = dp.value + '%';
			if (r) {
				out.textContent = r[0];
				rep.textContent = r[1];
				$$('[data-zxp-fromv]').forEach(function (em) {
					em.textContent = r[0];
				});
			}
		}
		dp.addEventListener('input', calc);
		terms.addEventListener('click', function (e) {
			var b = e.target.closest('button');
			if (!b) return;
			$$('button', terms).forEach(function (x) {
				x.removeAttribute('aria-pressed');
			});
			b.setAttribute('aria-pressed', 'true');
			calc();
		});
	});

	/* pakketten en opties: totaalprijs */
	$$('[data-zxp-pk]').forEach(function (box) {
		var base = +box.getAttribute('data-base') || 0,
			fmt = box.getAttribute('data-fmt') || '€ 1.234.567',
			tot = $('[data-fx-tot]', box),
			wa = $('.dx-pkwa', box);
		var sep = (/1(\D)234/.exec(fmt) || [0, '.'])[1];
		function money(v) {
			var s = String(Math.round(v)).replace(/\B(?=(\d{3})+(?!\d))/g, sep);
			return fmt.replace(/1\D?234\D?567/, s);
		}
		function upd() {
			var sum = base,
				names = [];
			$$('input[data-pk]', box).forEach(function (c) {
				if (c.checked) {
					sum += +c.getAttribute('data-p') || 0;
					names.push(c.getAttribute('data-n'));
				}
			});
			tot.textContent = money(sum);
			if (wa)
				wa.href =
					wa.getAttribute('data-wa') +
					encodeURIComponent(names.join(', ') + ' (' + money(sum) + ')\n' + location.href.split('#')[0]);
		}
		box.addEventListener('change', upd);
		upd();
	});

	/* Modern 2: tabbladen */
	$$('.m2-tabs [data-tab]').forEach(function (b) {
		b.addEventListener('click', function () {
			var k = b.getAttribute('data-tab');
			$$('.m2-tabs [data-tab]').forEach(function (x) {
				x.setAttribute('aria-selected', x === b ? 'true' : 'false');
			});
			$$('.m2-pane').forEach(function (p) {
				p.hidden = p.getAttribute('data-pane') !== k;
			});
		});
	});

	/* Luxe 2: foto in de stapel = groot bekijken */
	$$('[data-zxp-shot]').forEach(function (b) {
		b.addEventListener('click', function () {
			var g = $('.zxp-hidden-gal [data-zeplanix-gallery]');
			if (g && g._zeplanixLb) g._zeplanixLb(+b.getAttribute('data-zxp-shot'));
		});
	});

	/* Bewaren: tekst wisselen */
	function favTxt() {
		$$('.dx-tools [data-zeplanix-fav]').forEach(function (b) {
			var s = $('span', b);
			if (s)
				s.textContent =
					b.getAttribute('aria-pressed') === 'true' ? b.getAttribute('data-on') : b.getAttribute('data-off');
		});
	}
	if (window.MutationObserver)
		$$('.dx-tools [data-zeplanix-fav]').forEach(function (b) {
			new MutationObserver(favTxt).observe(b, { attributes: true, attributeFilter: ['aria-pressed'] });
		});
	favTxt();
})();
