/* 1.44.0 – Vormgeving (2.1.1: tablet en zoom): live voorbeeld, markeren van onderdelen, klikken in het voorbeeld, kant-en-klare ontwerpen. */
(function () {
	var C = window.zeplanixVG || {},
		root = document.querySelector('[data-vg]');
	if (!root) return;
	var form = root.querySelector('[data-vg-form]'),
		frame = root.querySelector('[data-vg-frame]'),
		stage = root.querySelector('.vg-frame');
	var page = 'car',
		dirty = false,
		hlTimer;

	/* ---------- huidige waarden ---------- */
	function d() {
		var o = {};
		form.querySelectorAll('[data-d]').forEach(function (i) {
			if (i.type === 'radio') {
				if (i.checked) o[i.dataset.d] = i.value;
			} else o[i.dataset.d] = i.value;
		});
		return o;
	}
	function s() {
		var o = {};
		form.querySelectorAll('[data-s]').forEach(function (i) {
			if (i.type === 'radio') {
				if (i.checked) o[i.dataset.s] = i.value;
			} else o[i.dataset.s] = i.value;
		});
		return o;
	}

	/* ---------- CSS maken (zelfde regels als zeplanix_design_css in PHP) ---------- */
	function css(v) {
		if (!C.pro) return '';
		var out = '';
		Object.keys(C.rules).forEach(function (k) {
			if (!v[k]) return;
			var ok = true,
				r = C.rules[k].css.split('{v}').join(v[k]);
			r = r.replace(/\{([a-z0-9_]+)\}/g, function (m, key) {
				if (!v[key]) {
					ok = false;
					return '';
				}
				return v[key];
			});
			if (ok) out += r + '\n';
		});
		return out;
	}
	function doc() {
		try {
			return frame.contentDocument;
		} catch (e) {
			return null;
		}
	}
	function inject() {
		var D = doc();
		if (!D || !D.head) return;
		var st = D.getElementById('zeplanix-design') || D.getElementById('zeplanix-design-inline-css'); // Pro 2.2.1: via wp_add_inline_style
		if (!st) {
			st = D.createElement('style');
			st.id = 'zeplanix-design';
			D.head.appendChild(st);
		}
		st.textContent = css(d());
	}

	/* ---------- voorbeeld laden ---------- */
	function url() {
		var u = new URL(page === 'inv' ? C.urls.inv : C.urls.car, location.href),
			v = s();
		u.searchParams.set('zeplanix_pv', C.pv || ''); // 2.2.6: nonce van het scherm Vormgeving
		Object.keys(v).forEach(function (k) {
			u.searchParams.set('pv_' + k, v[k]);
		});
		return u.toString();
	}
	function load() {
		stage.classList.add('is-loading');
		frame.src = url();
	}
	frame.addEventListener('load', function () {
		stage.classList.remove('is-loading');
		inject();
		var D = doc();
		if (!D) return;
		var st = D.createElement('style');
		st.id = 'vg-hl';
		D.head.appendChild(st);
		var tip = D.createElement('style');
		tip.textContent = 'html{scroll-behavior:smooth}a,button{cursor:pointer}';
		D.head.appendChild(tip);
		/* klik in het voorbeeld = de keuze voor dat onderdeel openen (geen links volgen) */
		D.addEventListener(
			'click',
			function (e) {
				/* de keuze waarvan het onderdeel het dichtst bij de klik ligt */
				var best = null,
					bestD = 1e9;
				form.querySelectorAll('.vg-row[data-hl]').forEach(function (row) {
					if (row.dataset.page && row.dataset.page !== page) return;
					var el = null;
					try {
						el = e.target.closest(row.dataset.hl);
					} catch (x) {}
					if (!el) return;
					var dd = 0,
						n = e.target;
					while (n && n !== el) {
						dd++;
						n = n.parentNode;
					}
					if (row.dataset.k) dd -= 0.5; /* bij gelijkstand: een gewone keuze boven de opmaak */
					if (dd < bestD) {
						bestD = dd;
						best = row;
					}
				});
				var a = e.target.closest('a,button,input,select,textarea,label');
				if (a || best) {
					e.preventDefault();
					e.stopPropagation();
				}
				if (best) focusRow(best);
			},
			true
		);
		D.addEventListener(
			'submit',
			function (e) {
				e.preventDefault();
			},
			true
		);
	});
	function focusRow(row) {
		var g = row.closest('details');
		if (g) g.open = true;
		row.scrollIntoView({ behavior: 'smooth', block: 'center' });
		row.classList.remove('is-flash');
		void row.offsetWidth;
		row.classList.add('is-flash');
		mark(row.dataset.hl);
	}

	/* ---------- onderdeel markeren ---------- */
	function mark(sel) {
		var D = doc();
		if (!D) return;
		var st = D.getElementById('vg-hl');
		if (!st) return;
		clearTimeout(hlTimer);
		if (!sel) {
			st.textContent = '';
			return;
		}
		st.textContent = sel
			.split(',')
			.map(function (x) {
				return x.trim();
			})
			.filter(Boolean)
			.map(function (x) {
				return (
					x +
					'{outline:3px solid #1E3BE8!important;outline-offset:3px!important;transition:outline-color .2s}'
				);
			})
			.join('\n');
		try {
			var el = D.querySelector(sel);
			if (el) {
				var r = el.getBoundingClientRect(),
					h = D.defaultView.innerHeight;
				if (r.bottom < 0 || r.top > h) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			}
		} catch (x) {}
	}
	form.addEventListener('mouseover', function (e) {
		var r = e.target.closest('.vg-row[data-hl]');
		if (r) {
			if (r.dataset.page && r.dataset.page !== page) return;
			mark(r.dataset.hl);
		}
	});
	form.addEventListener('focusin', function (e) {
		var r = e.target.closest('.vg-row[data-hl]');
		if (r && (!r.dataset.page || r.dataset.page === page)) mark(r.dataset.hl);
	});
	form.addEventListener('mouseleave', function () {
		hlTimer = setTimeout(function () {
			mark('');
		}, 400);
	});
	/* een groep over het aanbod opent meteen het aanbod in het voorbeeld */
	form.querySelectorAll('details.vg-g').forEach(function (g) {
		g.addEventListener('toggle', function () {
			if (!g.open) return;
			var want =
				g.dataset.g === 'aanbodkleur' || g.dataset.g === 'aanbod'
					? 'inv'
					: g.dataset.g === 'ontwerp' || g.dataset.g === 'opmaak'
						? null
						: 'car';
			if (want && want !== page) setPage(want);
		});
	});

	/* ---------- wijzigingen ---------- */
	function changed() {
		dirty = true;
		root.classList.add('is-dirty');
	}
	form.addEventListener('input', function (e) {
		var t = e.target;
		if (t.type === 'color' && t.closest('.vg-color') && !t.dataset.s) {
			var box = t.closest('.vg-color'),
				h = box.querySelector('[data-d]');
			h.value = t.value.toUpperCase();
			box.classList.remove('is-empty');
			box.querySelector('code').textContent = h.value;
			box.querySelector('.vg-reset').hidden = false;
			inject();
			changed();
			return;
		}
		if (t.dataset.s === 'accent') {
			t.parentNode.querySelector('code').textContent = t.value.toUpperCase();
		}
	});
	form.addEventListener('change', function (e) {
		var t = e.target;
		if (t.dataset.s) {
			if (t.dataset.s === 'pagina_stijl') {
				form.querySelectorAll('.vg-style').forEach(function (l) {
					l.classList.toggle('on', l.querySelector('input').checked);
				});
				form.querySelectorAll('[data-only]').forEach(function (r) {
					r.hidden = r.dataset.only !== t.value;
				});
			}
			if (t.dataset.s === 'weergave' && page !== 'inv') {
				page = 'inv';
				syncPageBtns();
			}
			changed();
			load();
			return;
		}
		if (t.dataset.d) {
			inject();
			changed();
		}
	});
	form.addEventListener('click', function (e) {
		var b = e.target.closest('.vg-reset');
		if (b) {
			var box = b.closest('.vg-color');
			box.querySelector('[data-d]').value = '';
			box.classList.add('is-empty');
			box.querySelector('code').textContent = 'Standaard';
			b.hidden = true;
			inject();
			changed();
			return;
		}
		var p = e.target.closest('[data-preset]');
		if (p) {
			preset(C.presets[p.dataset.preset] || {});
			form.querySelectorAll('[data-preset]').forEach(function (x) {
				x.classList.toggle('on', x === p);
			});
			return;
		}
		if (e.target.closest('[data-vg-resetall]')) {
			if (
				!confirm(
					window.zeplanixT
						? window.zeplanixT('Alle kleuren, groottes en vormen terug naar de standaard van je opmaak?')
						: 'Alle kleuren, groottes en vormen terug naar de standaard van je opmaak?'
				)
			)
				return;
			preset({}, true);
			return;
		}
	});
	/* een ontwerp zet alleen kleuren; groottes en vormen blijven staan (behalve bij "Alles standaard") */
	function preset(p, all) {
		form.querySelectorAll('.vg-row[data-k]').forEach(function (row) {
			var k = row.dataset.k,
				box = row.querySelector('.vg-color');
			if (box) {
				var v = p[k] || '',
					h = box.querySelector('[data-d]');
				h.value = v;
				box.classList.toggle('is-empty', !v);
				box.querySelector('code').textContent = v || 'Standaard';
				box.querySelector('.vg-reset').hidden = !v;
				if (v) box.querySelector('input[type=color]').value = v.toLowerCase();
			} else if (all) {
				row.querySelectorAll('input[type=radio]').forEach(function (r) {
					r.checked = r.value === '';
				});
			}
		});
		inject();
		changed();
	}

	/* ---------- voertuigpagina / aanbod, computer / gsm ---------- */
	function syncPageBtns() {
		root.querySelectorAll('input[name=vg_page]').forEach(function (r) {
			r.checked = r.value === page;
		});
	}
	function setPage(p) {
		page = p;
		syncPageBtns();
		load();
	}
	root.querySelectorAll('input[name=vg_page]').forEach(function (r) {
		r.addEventListener('change', function () {
			setPage(r.value);
		});
	});
	/* ---------- computer / tablet / gsm en zoom ----------
	   De pagina staat altijd op de echte breedte van het toestel en wordt verkleind of vergroot.
	   Passend = zo groot als in het venster past (max. 100 %). Een andere stand zet de zoom terug op Passend. */
	var DEV = { desk: 1440, tab: 834, gsm: 390 },
		STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5],
		dev = 'desk',
		zoom = 0,
		cur = 1;
	var pct = root.querySelector('[data-vg-pct]'),
		zb = root.querySelectorAll('[data-vg-zoom]'),
		box = root.querySelector('.vg-stage');
	root.querySelectorAll('input[name=vg_dev]').forEach(function (r) {
		r.addEventListener('change', function () {
			if (!r.checked) return;
			dev = r.value;
			zoom = 0;
			root.classList.toggle('is-gsm', dev === 'gsm');
			root.classList.toggle('is-tab', dev === 'tab');
			fit();
		});
	});
	zb.forEach(function (b) {
		b.addEventListener('click', function () {
			var dir = +b.dataset.vgZoom,
				i;
			if (!dir) {
				zoom = 0;
				fit();
				return;
			}
			if (dir > 0) {
				for (i = 0; i < STEPS.length && STEPS[i] <= cur + 0.001; i++);
				zoom = STEPS[Math.min(i, STEPS.length - 1)];
			} else {
				for (i = STEPS.length - 1; i >= 0 && STEPS[i] >= cur - 0.001; i--);
				zoom = STEPS[Math.max(i, 0)];
			}
			fit();
		});
	});
	function fit() {
		var w = DEV[dev],
			bz = dev === 'desk' ? 0 : 8,
			sw = box.clientWidth - 28,
			sh = box.clientHeight - 28;
		var sc = zoom || Math.min(1, (sw - 2 * bz) / w);
		cur = sc;
		var fw = Math.round(w * sc) + 2 * bz,
			ih = sh - 2 * bz;
		stage.style.width = fw + 'px';
		stage.style.left = Math.max(14, Math.round((box.clientWidth - fw) / 2)) + 'px';
		box.classList.toggle('is-scroll', fw > sw + 1);
		frame.style.width = w + 'px';
		frame.style.height = ih / sc + 'px';
		frame.style.transform = 'scale(' + sc + ')';
		if (pct) pct.textContent = Math.round(sc * 100) + ' %';
		zb.forEach(function (b) {
			var dir = +b.dataset.vgZoom;
			if (!dir) b.classList.toggle('on', !zoom);
			else b.disabled = dir < 0 ? sc <= STEPS[0] + 0.001 : sc >= STEPS[STEPS.length - 1] - 0.001;
		});
	}
	window.addEventListener('resize', fit);

	/* ---------- bewaren ---------- */
	form.addEventListener('submit', function () {
		dirty = false;
	});
	window.addEventListener('beforeunload', function (e) {
		if (dirty) {
			e.preventDefault();
			e.returnValue = '';
		}
	});

	fit();
	load();
})();
