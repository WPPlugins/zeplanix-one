/* Zeplanix One - galerij, lightbox, proefrit en aanbod-filters */
(function () {
	'use strict';
	var T = (window.zeplanixOne && zeplanixOne.t) || {};
	function $(s, r) {
		return (r || document).querySelector(s);
	}
	function $$(s, r) {
		return [].slice.call((r || document).querySelectorAll(s));
	}
	function fmt(s, n) {
		s = String(s || '').replace('%d', n);
		return n === 1
			? s
					.replace(/wagens\b/, 'wagen')
					.replace(/\bcars\b/, 'car')
					.replace(/auto's/, 'auto')
					.replace(/voertuigen\b/, 'voertuig')
					.replace(/\bvehicles\b/, 'vehicle')
					.replace(/véhicules/, 'véhicule')
					.replace(/Fahrzeuge\b/, 'Fahrzeug')
					.replace(/vehículos/, 'vehículo')
					.replace(/motorbikes\b/, 'motorbike')
					.replace(/\bmotoren\b/, 'motor')
			: s;
	}

	/* ---------------- GALERIJ ---------------- */
	function gallery(root) {
		var track = $('.zeplanix-track', root),
			slides = $$('.zeplanix-slide', track),
			n = slides.length;
		var thumbs = $$('.zeplanix-thumb', root),
			cur = 0,
			curEl = $('.zeplanix-cur', root),
			bar = $('.zeplanix-progress i', root);
		var page = root.closest('.zeplanix-car-page') || document;
		var lb = $('[data-zeplanix-lb]', page);
		if (!track || !n) return;

		function idx() {
			return Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
		}
		function go(i, smooth) {
			i = (i + n) % n;
			track.scrollTo({ left: i * track.clientWidth, behavior: smooth === false ? 'auto' : 'smooth' });
			mark(i);
		}
		function mark(i) {
			cur = i;
			if (curEl) curEl.textContent = i + 1;
			if (bar) bar.style.transform = 'scaleX(' + (i + 1) / n + ')';
			thumbs.forEach(function (t, k) {
				t.classList.toggle('on', k === i);
			});
			var th = thumbs[i];
			if (th && th.parentNode) {
				var p = th.parentNode,
					l = th.offsetLeft - p.clientWidth / 2 + th.clientWidth / 2;
				p.scrollTo({ left: l, behavior: 'smooth' });
			}
			/* volgende foto alvast laden */
			[i + 1, i - 1].forEach(function (k) {
				var s = slides[(k + n) % n],
					im = s && $('img', s);
				if (im && im.loading === 'lazy') im.loading = 'eager';
			});
		}
		var st;
		track.addEventListener(
			'scroll',
			function () {
				clearTimeout(st);
				st = setTimeout(function () {
					var i = idx();
					if (i !== cur) mark(i);
				}, 60);
			},
			{ passive: true }
		);
		var pv = $('.zeplanix-prev', root),
			nx = $('.zeplanix-next', root);
		if (pv)
			pv.addEventListener('click', function () {
				go(cur - 1);
			});
		if (nx)
			nx.addEventListener('click', function () {
				go(cur + 1);
			});
		thumbs.forEach(function (t) {
			t.addEventListener('click', function () {
				go(+t.getAttribute('data-i'));
			});
		});
		track.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowLeft') {
				e.preventDefault();
				go(cur - 1);
			}
			if (e.key === 'ArrowRight') {
				e.preventDefault();
				go(cur + 1);
			}
			if (e.key === 'Enter') openLb(cur);
		});
		/* klik op de foto (geen sleep) = groot bekijken */
		var downX = 0;
		track.addEventListener('pointerdown', function (e) {
			downX = e.clientX;
		});
		track.addEventListener('click', function (e) {
			if (
				Math.abs(e.clientX - downX) < 8 &&
				e.target.closest('.zeplanix-slide') &&
				!e.target.closest('.zeplanix-noimg')
			)
				openLb(cur);
		});
		/* slepen met de muis op desktop */
		var drag = null;
		track.addEventListener('mousedown', function (e) {
			drag = { x: e.clientX, l: track.scrollLeft };
			track.style.scrollSnapType = 'none';
			track.style.scrollBehavior = 'auto';
			e.preventDefault();
		});
		window.addEventListener('mousemove', function (e) {
			if (drag) track.scrollLeft = drag.l - (e.clientX - drag.x);
		});
		window.addEventListener('mouseup', function (e) {
			if (!drag) return;
			var dx = e.clientX - drag.x;
			drag = null;
			track.style.scrollSnapType = '';
			track.style.scrollBehavior = '';
			var i = idx();
			if (Math.abs(dx) > 40) i = cur + (dx < 0 ? 1 : -1);
			go(i);
		});
		window.addEventListener('resize', function () {
			go(cur, false);
		});
		mark(0);
		root._zeplanixLb = function (i, m) {
			if (lb) {
				go(i, false);
				openLb(i, m);
			}
		};

		var bf = $('.zeplanix-btn-full', root),
			bg = $('.zeplanix-btn-grid', root),
			bv = $('.zeplanix-btn-video', root);
		if (bf)
			bf.addEventListener('click', function (e) {
				e.stopPropagation();
				openLb(cur);
			});
		if (bg)
			bg.addEventListener('click', function (e) {
				e.stopPropagation();
				openLb(cur, 'grid');
			});
		if (bv)
			bv.addEventListener('click', function (e) {
				e.stopPropagation();
				openLb(cur, 'video', bv.getAttribute('data-yt'));
			});

		/* ---------- lightbox ---------- */
		if (!lb) return;
		var lt = $('.zeplanix-lb-track', lb),
			ls = $$('.zeplanix-lb-slide', lb),
			lcur = $('.zeplanix-lb-cur', lb),
			lth = $$('.zeplanix-lb-thumbs button', lb),
			li = 0,
			last = null;
		function load(i) {
			[i, i + 1, i - 1].forEach(function (k) {
				var s = ls[(k + n) % n],
					im = s && $('img', s);
				if (im && !im.src && im.getAttribute('data-src')) im.src = im.getAttribute('data-src');
			});
		}
		function lmark(i) {
			li = i;
			if (lcur) lcur.textContent = i + 1;
			load(i);
			lth.forEach(function (b, k) {
				b.classList.toggle('on', k === i);
			});
			var b = lth[i];
			if (b)
				b.parentNode.scrollTo({
					left: b.offsetLeft - b.parentNode.clientWidth / 2 + b.clientWidth / 2,
					behavior: 'smooth'
				});
		}
		function lgo(i, smooth) {
			i = (i + n) % n;
			unzoom();
			lt.scrollTo({ left: i * lt.clientWidth, behavior: smooth === false ? 'auto' : 'smooth' });
			lmark(i);
		}
		function openLb(i, mode, yt) {
			last = document.activeElement;
			lb.hidden = false;
			document.documentElement.classList.add('zeplanix-lock');
			requestAnimationFrame(function () {
				lb.classList.add('is-open');
				lgo(i, false);
			});
			lb.classList.toggle('is-grid', mode === 'grid');
			lb.classList.toggle('is-video', mode === 'video');
			var vw = $('.zeplanix-lb-video', lb);
			if (mode === 'video' && yt)
				vw.innerHTML =
					'<iframe src="https://www.youtube-nocookie.com/embed/' +
					encodeURIComponent(yt) +
					'?autoplay=1&rel=0" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Video"></iframe>';
			if (mode === 'grid')
				$$('.zeplanix-lb-gridview img', lb).forEach(function (im) {
					im.loading = 'eager';
				});
			var c = $('.zeplanix-lb-close', lb);
			if (c) c.focus({ preventScroll: true });
		}
		function closeLb() {
			lb.classList.remove('is-open', 'is-grid', 'is-video');
			unzoom();
			$('.zeplanix-lb-video', lb).innerHTML = '';
			setTimeout(function () {
				lb.hidden = true;
			}, 220);
			document.documentElement.classList.remove('zeplanix-lock');
			go(li, false);
			if (last && last.focus) last.focus({ preventScroll: true });
		}
		var lst;
		lt.addEventListener(
			'scroll',
			function () {
				clearTimeout(lst);
				lst = setTimeout(function () {
					var i = Math.round(lt.scrollLeft / Math.max(1, lt.clientWidth));
					if (i !== li) {
						unzoom();
						lmark(i);
					}
				}, 60);
			},
			{ passive: true }
		);
		$('.zeplanix-lb-close', lb).addEventListener('click', closeLb);
		$('.zeplanix-lb-grid', lb).addEventListener('click', function () {
			lb.classList.remove('is-video');
			$('.zeplanix-lb-video', lb).innerHTML = '';
			lb.classList.toggle('is-grid');
			$$('.zeplanix-lb-gridview img', lb).forEach(function (im) {
				im.loading = 'eager';
			});
		});
		$$('.zeplanix-lb-gridview button', lb).forEach(function (b) {
			b.addEventListener('click', function () {
				lb.classList.remove('is-grid');
				lgo(+b.getAttribute('data-i'), false);
			});
		});
		lth.forEach(function (b) {
			b.addEventListener('click', function () {
				lgo(+b.getAttribute('data-i'));
			});
		});
		var lp = $('.zeplanix-prev', lb),
			ln = $('.zeplanix-next', lb);
		if (lp)
			lp.addEventListener('click', function () {
				lgo(li - 1);
			});
		if (ln)
			ln.addEventListener('click', function () {
				lgo(li + 1);
			});
		document.addEventListener('keydown', function (e) {
			if (lb.hidden) return;
			if (e.key === 'Escape') {
				if (lb.classList.contains('is-grid') || lb.classList.contains('is-video')) {
					lb.classList.remove('is-grid', 'is-video');
					$('.zeplanix-lb-video', lb).innerHTML = '';
				} else closeLb();
			}
			if (e.key === 'ArrowLeft') lgo(li - 1);
			if (e.key === 'ArrowRight') lgo(li + 1);
		});
		window.addEventListener('resize', function () {
			if (!lb.hidden) lgo(li, false);
		});

		/* zoom: dubbelklik / dubbeltik, slepen om te verplaatsen */
		var Z = null;
		function unzoom() {
			if (!Z) return;
			Z.s.classList.remove('is-zoom');
			Z.img.style.transform = '';
			lb.classList.remove('is-zoom');
			Z = null;
		}
		function zoomAt(slide, x, y) {
			var img = $('img', slide);
			if (!img) return;
			if (Z) {
				unzoom();
				return;
			}
			var r = img.getBoundingClientRect(),
				k = 2.4;
			var ox = (x - r.left) / r.width,
				oy = (y - r.top) / r.height;
			Z = {
				s: slide,
				img: img,
				k: k,
				tx: (0.5 - ox) * r.width * (k - 1),
				ty: (0.5 - oy) * r.height * (k - 1),
				w: r.width,
				h: r.height
			};
			slide.classList.add('is-zoom');
			lb.classList.add('is-zoom');
			apply();
		}
		function apply() {
			var mx = (Z.w * (Z.k - 1)) / 2,
				my = (Z.h * (Z.k - 1)) / 2;
			Z.tx = Math.max(-mx, Math.min(mx, Z.tx));
			Z.ty = Math.max(-my, Math.min(my, Z.ty));
			Z.img.style.transform = 'translate(' + Z.tx + 'px,' + Z.ty + 'px) scale(' + Z.k + ')';
		}
		var lastTap = 0,
			pan = null;
		ls.forEach(function (s) {
			s.addEventListener('dblclick', function (e) {
				zoomAt(s, e.clientX, e.clientY);
			});
			s.addEventListener('touchend', function (e) {
				if (e.touches.length) return;
				var t = Date.now(),
					p = e.changedTouches[0];
				if (t - lastTap < 300) {
					e.preventDefault();
					zoomAt(s, p.clientX, p.clientY);
					lastTap = 0;
				} else lastTap = t;
			});
			s.addEventListener('pointerdown', function (e) {
				if (!Z || Z.s !== s) return;
				pan = { x: e.clientX, y: e.clientY, tx: Z.tx, ty: Z.ty };
				s.setPointerCapture(e.pointerId);
			});
			s.addEventListener('pointermove', function (e) {
				if (!pan || !Z) return;
				Z.tx = pan.tx + (e.clientX - pan.x);
				Z.ty = pan.ty + (e.clientY - pan.y);
				apply();
			});
			s.addEventListener('pointerup', function () {
				pan = null;
			});
			s.addEventListener('click', function (e) {
				if (!Z && e.target === s && window.innerWidth > 760) closeLb();
			});
		});
	}

	/* ---------------- DELEN ---------------- */
	function share(btn) {
		btn.addEventListener('click', function () {
			var url = btn.getAttribute('data-share'),
				title = btn.getAttribute('data-title');
			if (navigator.share) {
				navigator.share({ title: title, url: url }).catch(function () {});
				return;
			}
			if (navigator.clipboard)
				navigator.clipboard.writeText(url).then(function () {
					var s = $('span', btn),
						o = s ? s.textContent : '';
					if (s) {
						s.textContent = T.copied || 'OK';
						setTimeout(function () {
							s.textContent = o;
						}, 1800);
					}
				});
		});
	}

	/* ---------------- OPTIES & BESCHRIJVING ---------------- */
	function options(sec) {
		var box = $('.zeplanix-opts', sec),
			more = $('[data-zeplanix-optmore]', sec),
			q = $('[data-zeplanix-optsearch]', sec);
		if (!box) return;
		var total = +box.getAttribute('data-total');
		if (more)
			more.addEventListener('click', function () {
				var cut = box.classList.toggle('is-cut');
				more.textContent = cut ? fmt(T.alle, total) : T.minder;
				if (cut) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
			});
		if (q)
			q.addEventListener('input', function () {
				var v = q.value.trim().toLowerCase();
				if (v) {
					box.classList.remove('is-cut');
					if (more) more.hidden = true;
				} else {
					if (more) {
						more.hidden = false;
						more.textContent = fmt(T.alle, total);
						box.classList.add('is-cut');
					}
				}
				$$('span', box).forEach(function (s) {
					s.classList.toggle('is-hide', !!v && s.textContent.toLowerCase().indexOf(v) < 0);
				});
			});
	}
	function desc(sec) {
		var d = $('[data-zeplanix-desc]', sec),
			b = $('[data-zeplanix-descmore]', sec);
		if (!d || !b || d.scrollHeight < 380) return;
		d.classList.add('is-cut');
		b.hidden = false;
		b.addEventListener('click', function () {
			var c = d.classList.toggle('is-cut');
			b.textContent = c ? T.meer : T.lminder;
		});
	}

	/* ---------------- PROEFRIT ---------------- */
	function testdrive(form) {
		var times = $('[data-zeplanix-times]', form),
			msg = $('.zeplanix-msg', form),
			uur = '';
		$('input[name=t]', form).value = Math.floor(Date.now() / 1000);
		function mins(s) {
			var p = s.split(':');
			return +p[0] * 60 + +p[1];
		}
		function pad(m) {
			return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + (m % 60)).slice(-2);
		}
		$$('input[name=dag]', form).forEach(function (r) {
			r.addEventListener('change', function () {
				uur = '';
				times.innerHTML = '';
				for (var m = mins(r.getAttribute('data-f')); m <= mins(r.getAttribute('data-t')) - 30; m += 30) {
					var b = document.createElement('button');
					b.type = 'button';
					b.className = 'zeplanix-time';
					b.textContent = pad(m);
					b.addEventListener('click', function () {
						$$('.zeplanix-time', times).forEach(function (x) {
							x.classList.remove('on');
						});
						this.classList.add('on');
						uur = this.textContent;
					});
					times.appendChild(b);
				}
			});
		});
		form.addEventListener('submit', function (e) {
			e.preventDefault();
			msg.className = 'zeplanix-msg';
			msg.textContent = '';
			var ok = true;
			['naam', 'tel'].forEach(function (k) {
				var f = form.elements[k];
				var bad = !f.value.trim();
				f.classList.toggle('is-err', bad);
				if (bad) ok = false;
			});
			var okc = form.elements.ok; /* 2.2.23: toestemming */
			if (okc && okc.type === 'checkbox') {
				var lab = okc.closest('label');
				if (lab) lab.classList.toggle('is-err', !okc.checked);
				if (!okc.checked) ok = false;
			}
			var dag = $('input[name=dag]:checked', form);
			if (!dag || !uur) {
				ok = false;
				msg.className = 'zeplanix-msg err';
				/* 2.2.6: juiste melding als alleen het tijdstip ontbreekt */
				msg.textContent = (dag ? T.kiesUur : T.kies) || T.kies || '';
			}
			if (!ok) return;
			var fd = new FormData(form);
			fd.set('dag', dag.value);
			fd.set('uur', uur);
			var btn = $('button[type=submit]', form);
			btn.disabled = true;
			/* 2.2.4: met nonce; is de pagina lang in een cache bewaard, dan één keer opnieuw met een verse nonce. */
			var send = function (retry) {
				fd.set('nonce', zeplanixOne.nonce || '');
				return fetch(zeplanixOne.ajax, { method: 'POST', body: fd, credentials: 'same-origin' })
					.then(function (r) {
						return r.json();
					})
					.then(function (r) {
						if (r && !r.success && r.data && r.data.code === 'nonce' && r.data.nonce && !retry) {
							zeplanixOne.nonce = r.data.nonce;
							return send(true);
						}
						return r;
					});
			};
			send(false)
				.then(function (r) {
					if (r && r.success) {
						msg.className = 'zeplanix-msg ok';
						msg.textContent = T.ok;
						form.reset();
						times.innerHTML = '';
						uur = '';
					} else throw 0;
				})
				.catch(function () {
					msg.className = 'zeplanix-msg err';
					msg.textContent = T.fout;
				})
				.then(function () {
					btn.disabled = false;
				});
		});
	}

	/* ---------------- AANBOD ---------------- */
	function inventory(inv) {
		var f = $('[data-zeplanix-filters]', inv),
			grid = $('[data-zeplanix-grid]', inv),
			empty = $('[data-zeplanix-empty]', inv);
		var cards = $$('.zeplanix-card', grid),
			counts_el = $$('[data-zeplanix-count]', inv),
			reset = $('[data-zeplanix-reset]', inv),
			apply = $('[data-zeplanix-fapply]', inv),
			fcs = $$('[data-zeplanix-fcount]', inv);
		if (!f || !grid) return;
		var els = function () {
			return Array.prototype.slice.call(f.elements).filter(function (el) {
				return el.name;
			});
		};
		var params = new URLSearchParams(location.search);
		els().forEach(function (el) {
			if (params.get(el.name)) el.value = params.get(el.name);
		});
		var KEYS = [
			'soort',
			'merk',
			'model',
			'brandstof',
			'transmissie',
			'carrosserie',
			'prijs0',
			'maxprijs',
			'minjaar',
			'maxjaar',
			'maxkm',
			'minpk',
			'kleur',
			'troef',
			'daling'
		];
		var counts = f.hasAttribute('data-zeplanix-counts'),
			modelSel = f.elements.model,
			zx = f.classList.contains('zxf');
		var sold = $('[data-zeplanix-sold]', inv);
		/* oorspronkelijke tekst van elke keuze bewaren (voor de aantallen) */
		$$('select option', f).forEach(function (o) {
			o.setAttribute('data-l', o.textContent);
		});
		function inl(list, x) {
			return list.split(',').indexOf(x) > -1;
		}
		function test(c, k, val) {
			var d = c.dataset;
			if (k === 'soort') return (d.soort || 'auto') === val || (!d.soort && val === '');
			if (k === 'merk') return d.merk === val;
			if (k === 'model') return d.model === val;
			if (k === 'brandstof') return d.brandstof === val;
			if (k === 'transmissie') return d.trans === val;
			if (k === 'carrosserie') return d.carr === val;
			if (k === 'kleur') return d.kleur === val;
			if (k === 'troef') return (' ' + (d.troef || '') + ' ').indexOf(' ' + val + ' ') > -1;
			if (k === 'maxprijs') return +d.prijs && +d.prijs <= +val;
			if (k === 'prijs0') return +d.prijs >= +val;
			if (k === 'minjaar') return +d.jaar >= +val;
			if (k === 'maxjaar') return +d.jaar && +d.jaar <= +val;
			if (k === 'maxkm') return +d.km <= +val;
			if (k === 'minpk') return +d.pk >= +val;
			if (k === 'daling') return +d.oud > +d.prijs && +d.prijs > 0;
			return true;
		}
		function match(c, v, q, skip) {
			var d = c.dataset;
			if (q && d.hay.indexOf(q) < 0) return false;
			for (var i = 0; i < KEYS.length; i++) {
				var k = KEYS[i],
					val = v[k];
				if (!val || k === skip) continue;
				if (k === 'troef') {
					if (
						!val.split(',').every(function (t) {
							return test(c, k, t);
						})
					)
						return false;
					continue;
				}
				if (/^(soort|merk|brandstof|transmissie|carrosserie|kleur)$/.test(k)) {
					if (
						!val.split(',').some(function (x) {
							return test(c, k, x);
						})
					)
						return false;
					continue;
				}
				if (!test(c, k, val)) return false;
			}
			return true;
		}
		/* ---- zijbalk zoals de showroom ---- */
		var rngs = zx
			? $$('[data-zxf-rng]', f).map(function (r) {
					return {
						el: r,
						key: r.getAttribute('data-zxf-rng'),
						lo: r.getAttribute('data-lo'),
						hi: r.getAttribute('data-hi'),
						st: JSON.parse(r.getAttribute('data-steps')),
						a: $('.lo', r),
						b: $('.hi', r),
						out: $('[data-zxf-out="' + r.getAttribute('data-zxf-rng') + '"]', f)
					};
				})
			: [];
		function idxOf(R, val, def) {
			if (!val) return def;
			for (var i = 0; i < R.st.length; i++) if (String(R.st[i][0]) === String(val)) return i;
			return def;
		}
		function paintR(R) {
			var n = R.st.length - 1,
				a = R.a ? +R.a.value : 0,
				b = +R.b.value;
			R.el.style.setProperty('--a', (R.a ? (a / n) * 100 : 0) + '%');
			R.el.style.setProperty('--b', (b / n) * 100 + '%');
			if (R.out) R.out.textContent = R.a ? R.st[a][1] + ' – ' + R.st[b][1] : R.st[b][1];
		}
		function syncUI() {
			if (!zx) return;
			$$('[data-zxf]', f).forEach(function (b) {
				var k = b.getAttribute('data-zxf'),
					v = b.getAttribute('data-v'),
					cur = f.elements[k] ? f.elements[k].value : '';
				var on = k === 'soort' ? cur === v : v && inl(cur, v);
				b.setAttribute('aria-pressed', on ? 'true' : 'false');
			});
			rngs.forEach(function (R) {
				var n = R.st.length - 1;
				if (R.a) R.a.value = idxOf(R, f.elements[R.lo].value, 0);
				R.b.value = idxOf(R, f.elements[R.hi].value, R.hi === 'minpk' ? 0 : n);
				paintR(R);
			});
		}
		function chips(v, q) {
			var box = $('[data-zxf-chips]', f);
			if (!box) return;
			var list = [];
			if (q) list.push(['q', '', '“' + q + '”']);
			$$('[data-zxf]', f).forEach(function (b) {
				if (b.getAttribute('aria-pressed') === 'true' && b.getAttribute('data-v'))
					list.push([
						b.getAttribute('data-zxf'),
						b.getAttribute('data-v'),
						(b.querySelector('b') || b.querySelector('span:not(.zxf-box):not(.zxf-mono)') || b).textContent
							.replace(/\s*\d+\s*$/, '')
							.trim()
					]);
			});
			if (modelSel && modelSel.value) list.push(['model', '', modelSel.value]);
			rngs.forEach(function (R) {
				if ((R.lo && f.elements[R.lo].value) || f.elements[R.hi].value)
					list.push([
						'rng',
						R.key,
						R.el.closest('.zxf-g').querySelector('h5').textContent + ': ' + (R.out ? R.out.textContent : '')
					]);
			});
			box.hidden = !list.length;
			box.innerHTML = list
				.map(function (c) {
					return (
						'<button type="button" data-rm="' +
						c[0] +
						'|' +
						c[1].replace(/"/g, '&quot;') +
						'">' +
						c[2].replace(/</g, '&lt;') +
						' <span>×</span></button>'
					);
				})
				.join('');
			return list.length;
		}
		if (zx) {
			f.addEventListener('click', function (e) {
				var b = e.target.closest('[data-zxf]'),
					rm = e.target.closest('[data-rm]');
				if (b) {
					var k = b.getAttribute('data-zxf'),
						v = b.getAttribute('data-v'),
						h = f.elements[k],
						cur = h.value ? h.value.split(',') : [];
					if (k === 'soort') {
						h.value = v;
						if (f.elements.merk) f.elements.merk.value = '';
						if (modelSel) modelSel.value = '';
					} else if (k === 'daling' || k === 'verberg') h.value = h.value ? '' : '1';
					else {
						var i = cur.indexOf(v);
						if (i > -1) cur.splice(i, 1);
						else cur.push(v);
						h.value = cur.join(',');
						if (k === 'merk' && modelSel) modelSel.value = '';
					}
					syncUI();
					run();
					return;
				}
				if (rm) {
					var p = rm.getAttribute('data-rm').split('|'),
						kk = p[0],
						vv = p.slice(1).join('|');
					if (kk === 'q') f.elements.q.value = '';
					else if (kk === 'model') modelSel.value = '';
					else if (kk === 'rng')
						rngs.forEach(function (R) {
							if (R.key === vv) {
								if (R.lo) f.elements[R.lo].value = '';
								f.elements[R.hi].value = '';
							}
						});
					else if (kk === 'soort' || kk === 'daling' || kk === 'verberg') f.elements[kk].value = '';
					else {
						var c2 = f.elements[kk].value.split(','),
							j = c2.indexOf(vv);
						if (j > -1) c2.splice(j, 1);
						f.elements[kk].value = c2.join(',');
					}
					syncUI();
					run();
				}
			});
			rngs.forEach(function (R) {
				[R.a, R.b].forEach(function (inp) {
					if (!inp) return;
					inp.addEventListener('input', function (e) {
						e.stopPropagation();
						if (R.a && +R.a.value > +R.b.value) {
							if (inp === R.a) R.a.value = R.b.value;
							else R.b.value = R.a.value;
						}
						if (R.a) f.elements[R.lo].value = R.st[+R.a.value][0];
						f.elements[R.hi].value = R.st[+R.b.value][0];
						paintR(R);
						run();
					});
				});
			});
		}
		function run() {
			var q = ((f.elements.q && f.elements.q.value) || '').trim().toLowerCase(),
				v = {},
				active = 0;
			/* model-keuzes beperken tot de gekozen merken */
			if (modelSel) {
				var mk = f.elements.merk ? f.elements.merk.value : '';
				$$('option', modelSel).forEach(function (o) {
					if (!o.value) return;
					var hide = !!mk && !inl(mk, o.getAttribute('data-merk'));
					o.hidden = hide;
					o.disabled = hide;
				});
				if (modelSel.value && modelSel.selectedOptions[0] && modelSel.selectedOptions[0].disabled)
					modelSel.value = '';
			}
			KEYS.forEach(function (k) {
				var el = f.elements[k];
				v[k] = el ? el.value : '';
				if (el && el.classList) el.classList.toggle('is-set', !!el.value);
				if (v[k])
					active += zx && /^(merk|brandstof|transmissie|kleur|troef)$/.test(k) ? v[k].split(',').length : 1;
			});
			if (zx) {
				if (v.prijs0 && v.maxprijs) active--;
				if (v.minjaar && v.maxjaar) active--;
			}
			var hideSold = f.elements.verberg && f.elements.verberg.value;
			if (hideSold) active++;
			if (sold) sold.hidden = !!hideSold;
			var shown = 0;
			cards.forEach(function (c) {
				var ok = match(c, v, q);
				c.classList.toggle('is-hidden', !ok);
				if (ok) shown++;
			});
			/* aantallen per keuze, bv. "BMW (4)" */
			if (counts) {
				KEYS.forEach(function (k) {
					var el = f.elements[k];
					if (!el || el.tagName !== 'SELECT') return;
					var pool = cards.filter(function (c) {
						return match(c, v, q, k);
					});
					$$('option', el).forEach(function (o) {
						if (!o.value) return;
						var n = pool.filter(function (c) {
							return test(c, k, o.value);
						}).length;
						o.textContent = o.getAttribute('data-l') + ' (' + n + ')';
						if (!(modelSel && el === modelSel && o.hidden)) o.disabled = n === 0 && el.value !== o.value;
					});
				});
			}
			if (zx) {
				var pools = {};
				$$('[data-zxf]', f).forEach(function (b) {
					var k = b.getAttribute('data-zxf'),
						val = b.getAttribute('data-v'),
						em = $('[data-zxf-n]', b);
					if (!val || k === 'daling' || k === 'verberg') return;
					var pool =
						pools[k] ||
						(pools[k] = cards.filter(function (c) {
							return match(c, v, q, k);
						}));
					var n = pool.filter(function (c) {
						return test(c, k, val);
					}).length;
					if (em) em.textContent = n;
					b.classList.toggle('is-zero', !n && b.getAttribute('aria-pressed') !== 'true');
				});
				chips(v, q);
			}
			var s = f.elements.sort ? f.elements.sort.value : 'feat';
			var sorted = cards.slice().sort(function (a, b) {
				var A = a.dataset,
					B = b.dataset;
				if (s === 'pl') return (+A.prijs || 9e9) - (+B.prijs || 9e9);
				if (s === 'ph') return (+B.prijs || 0) - (+A.prijs || 0);
				if (s === 'km') return (+A.km || 9e9) - (+B.km || 9e9);
				if (s === 'jaar') return (+B.jaar || 0) - (+A.jaar || 0);
				if (s === 'new' && f.elements.sort && f.elements.sort.querySelector('option[value=feat]'))
					return (+B.date || 0) - (+A.date || 0);
				return cards.indexOf(a) - cards.indexOf(b);
			});
			sorted.forEach(function (c) {
				grid.appendChild(c);
			});
			if (empty) empty.hidden = shown > 0;
			counts_el.forEach(function (c) {
				c.textContent = fmt(c.getAttribute('data-fmt') || T.nwagens, shown);
			});
			if (reset) reset.hidden = !(active || q);
			if (apply) apply.textContent = fmt(T.toon, shown);
			fcs.forEach(function (fc) {
				fc.hidden = !active;
				fc.textContent = active;
			});
			/* filters in de link bewaren (delen / terugknop) */
			var p = new URLSearchParams(location.search);
			els().forEach(function (el) {
				if (
					el.value &&
					!(
						el.name === 'sort' &&
						(el.value === 'feat' || (el.value === 'new' && !el.querySelector('option[value=feat]')))
					)
				)
					p.set(el.name, el.value);
				else p.delete(el.name);
			});
			var qs = p.toString();
			history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
		}
		f.addEventListener('input', run);
		f.addEventListener('change', run);
		var srt = f.elements.sort;
		if (srt && srt.form === f && !f.contains(srt)) srt.addEventListener('change', run);
		if (reset)
			reset.addEventListener('click', function () {
				els().forEach(function (el) {
					if (el.name === 'sort') return;
					if (el.tagName === 'SELECT') el.selectedIndex = 0;
					else el.value = '';
				});
				syncUI();
				run();
			});
		var tg = $('[data-zeplanix-ftoggle]', inv);
		if (tg)
			tg.addEventListener('click', function () {
				inv.classList.add('is-fopen');
				document.documentElement.classList.add('zeplanix-lock');
			});
		function closeF() {
			inv.classList.remove('is-fopen');
			document.documentElement.classList.remove('zeplanix-lock');
		}
		if (apply) apply.addEventListener('click', closeF);
		$$('[data-zeplanix-fclose]', inv).forEach(function (x) {
			x.addEventListener('click', closeF);
		});
		document.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && inv.classList.contains('is-fopen')) closeF();
		});
		inv.addEventListener('click', function (e) {
			if (
				inv.classList.contains('is-fopen') &&
				e.target.classList &&
				e.target.classList.contains('zeplanix-bar')
			)
				closeF();
		});
		syncUI();
		run();
	}

	/* ---------------- KAARTEN: foto's wisselen bij bewegen ---------------- */
	function scrub(m) {
		var imgs = $$('img', m),
			bars = $$('.zeplanix-card-bars i', m),
			cur = 0;
		if (imgs.length < 2) return;
		function show(i) {
			if (i === cur) return;
			cur = i;
			imgs.forEach(function (im, k) {
				if (k === i && im.loading === 'lazy') im.loading = 'eager';
				im.classList.toggle('on', k === i);
			});
			bars.forEach(function (b, k) {
				b.classList.toggle('on', k === i);
			});
		}
		var card = m.closest('.zeplanix-card') || m;
		card.addEventListener('mouseenter', function () {
			imgs.forEach(function (im) {
				im.loading = 'eager';
			});
		});
		card.addEventListener('mousemove', function (e) {
			var r = m.getBoundingClientRect();
			if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
				show(0);
				return;
			}
			show(
				Math.min(imgs.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * imgs.length)))
			);
		});
		card.addEventListener('mouseleave', function () {
			show(0);
		});
	}

	/* ---------------- WEERGAVE lijst / raster ---------------- */
	function views(inv) {
		var grid = $('[data-zeplanix-grid]', inv),
			btns = $$('[data-zeplanix-v]', inv);
		if (!grid || !btns.length) return;
		var cur = grid.classList.contains('is-list') ? 'lijst' : 'raster';
		function set(v, save) {
			cur = v;
			grid.classList.toggle('is-list', v === 'lijst' && !inv.classList.contains('is-smal'));
			btns.forEach(function (b) {
				b.classList.toggle('on', b.getAttribute('data-zeplanix-v') === v);
			});
			if (save)
				try {
					localStorage.setItem('zeplanix_view', v);
				} catch (e) {}
		}
		var saved = null;
		try {
			saved = localStorage.getItem('zeplanix_view');
		} catch (e) {}
		if (saved === 'lijst' || saved === 'raster') set(saved, false);
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				set(b.getAttribute('data-zeplanix-v'), true);
			});
		});
		/* Smalle kolom op een breed scherm (bv. een Elementor- of Divi-kolom): compacte rasterweergave. */
		function fit() {
			var w = inv.clientWidth,
				smal = w > 0 && w < 880 && window.innerWidth > 760 && document.documentElement.clientWidth - w > 40;
			if (smal !== inv.classList.contains('is-smal')) {
				inv.classList.toggle('is-smal', smal);
				set(cur, false);
			}
		}
		if (window.ResizeObserver) {
			new ResizeObserver(fit).observe(inv);
		} else {
			window.addEventListener('resize', fit);
		}
		fit();
	}

	/* ---------------- RECENTE WAGENS (carrousel) ---------------- */
	function recent(r) {
		var tr = $('.zeplanix-rec-track', r),
			bar = $('.zeplanix-rec-progress i', r),
			play = $('.zeplanix-rec-play', r);
		if (!tr) return;
		var speed = +r.getAttribute('data-auto') || 0,
			way = +r.getAttribute('data-way') === -1 ? -1 : 1;
		var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
		var loopW = 0,
			pos = 0,
			setL = -1,
			last = 0,
			hold = 0,
			paused = false,
			hover = false,
			focus = false,
			vis = true,
			raf = 0;
		function now() {
			return window.performance ? performance.now() : Date.now();
		}
		function upd() {
			var m = tr.scrollWidth - tr.clientWidth;
			if (bar) bar.style.transform = 'scaleX(' + (m > 0 ? 0.2 + (tr.scrollLeft / m) * 0.8 : 1) + ')';
			r.classList.toggle('no-scroll', m < 4);
		}
		function auto() {
			return speed > 0 && loopW > 0 && !mq.matches;
		}
		$$('.zeplanix-rec-btn[data-dir]', r).forEach(function (b) {
			b.addEventListener('click', function () {
				var c = $('.zeplanix-card', tr),
					d = +b.getAttribute('data-dir') * ((c ? c.offsetWidth : 300) + 20);
				if (auto()) {
					hold = now() + 5000;
					sub(0);
				}
				tr.scrollBy({ left: d, behavior: mq.matches ? 'auto' : 'smooth' });
			});
		});
		tr.addEventListener(
			'scroll',
			function () {
				if (auto()) {
					var sl = tr.scrollLeft;
					if (sl !== setL) {
						/* de bezoeker scrolt zelf (vegen, touchpad, pijltjes) */
						if (sl >= loopW) {
							sl -= loopW;
							tr.scrollLeft = sl;
						} else if (sl <= 0 && way < 0) {
							sl += loopW;
							tr.scrollLeft = sl;
						}
						pos = sl;
						setL = sl;
						hold = Math.max(hold, now() + 2500);
						sub(0);
					}
				}
				upd();
			},
			{ passive: true }
		);
		window.addEventListener('resize', function () {
			if (loopW) measure();
			upd();
		});
		upd();
		if (!speed) return;
		r.classList.add('is-auto');
		/* sub-pixel: scrollLeft is altijd een geheel getal, de rest schuift via transform (geen schokjes) */
		function sub(f) {
			tr.style.setProperty('--zeplanix-rx', (-f).toFixed(3) + 'px');
		}
		function measure() {
			var c = $('.is-clone', tr),
				f = tr.firstElementChild;
			loopW = c && f ? c.offsetLeft - f.offsetLeft : 0;
		}
		function setup() {
			if (loopW || tr.scrollWidth - tr.clientWidth < 4) return;
			[].slice.call(tr.children).forEach(function (k) {
				var c = k.cloneNode(true);
				c.classList.add('is-clone');
				c.setAttribute('aria-hidden', 'true');
				c.setAttribute('inert', '');
				[c].concat([].slice.call(c.querySelectorAll('[id]'))).forEach(function (x) {
					x.removeAttribute('id');
				});
				[c]
					.concat([].slice.call(c.querySelectorAll('a,button,input,select,textarea,[tabindex]')))
					.forEach(function (x) {
						x.setAttribute('tabindex', '-1');
					});
				tr.appendChild(c);
			});
			measure();
			if (way < 0) {
				pos = loopW;
				setL = Math.floor(pos);
				tr.scrollLeft = setL;
			}
		}
		function state() {
			r.classList.toggle('is-paused', paused);
			if (play) play.setAttribute('aria-label', play.getAttribute(paused ? 'data-l-play' : 'data-l-pause'));
		}
		function tick(t) {
			var dt = Math.min(64, t - (last || t));
			last = t;
			if (auto() && !paused && !hover && !focus && vis && !document.hidden && t > hold) {
				pos += (way * speed * dt) / 1000;
				if (pos >= loopW) pos -= loopW;
				else if (pos < 0) pos += loopW;
				var i = Math.floor(pos);
				if (i !== setL) {
					setL = i;
					tr.scrollLeft = i;
					if (tr.scrollLeft !== i) {
						setL = tr.scrollLeft;
					}
				}
				sub(pos - i);
			}
			raf = requestAnimationFrame(tick);
		}
		if (play)
			play.addEventListener('click', function () {
				paused = !paused;
				hold = 0;
				state();
			});
		tr.addEventListener('pointerenter', function (e) {
			if (e.pointerType === 'mouse') hover = true;
		});
		tr.addEventListener('pointerleave', function () {
			hover = false;
		});
		tr.addEventListener('pointerdown', function (e) {
			if (e.pointerType !== 'mouse') {
				hold = now() + 4000;
				sub(0);
			}
		});
		r.addEventListener('focusin', function () {
			focus = true;
		});
		r.addEventListener('focusout', function (e) {
			if (!r.contains(e.relatedTarget)) focus = false;
		});
		if ('IntersectionObserver' in window)
			new IntersectionObserver(
				function (en) {
					vis = en[0].isIntersecting;
				},
				{ rootMargin: '80px' }
			).observe(r);
		function start() {
			setup();
			r.classList.toggle('is-still', mq.matches);
			state();
			if (!raf) raf = requestAnimationFrame(tick);
		}
		if (mq.addEventListener)
			mq.addEventListener('change', function () {
				sub(0);
				r.classList.toggle('is-still', mq.matches);
			});
		if (document.readyState === 'complete') start();
		else window.addEventListener('load', start);
	}

	/* ---------------- HOMEPAGE HERO ---------------- */
	function hero(h) {
		var sl = $$('.zeplanix-hs', h),
			tabs = $$('.zeplanix-hs-tabs button', h),
			n = sl.length,
			cur = 0,
			t0 = 0,
			raf,
			paused = false,
			prog = 0,
			DUR = 7000;
		tabs.forEach(function (b, i) {
			var sp = $('span', b);
			if (sp) sp.textContent = sl[i].getAttribute('data-label') || '';
		});
		function lazy(i) {
			var im = $('.zeplanix-hs-bg', sl[i]);
			if (im && im.loading === 'lazy') im.loading = 'eager';
		}
		function go(i) {
			i = (i + n) % n;
			sl.forEach(function (x) {
				x.classList.remove('is-first');
			});
			sl[cur].classList.remove('is-on');
			cur = i;
			lazy(i);
			lazy((i + 1) % n);
			/* animatie opnieuw laten starten */
			var bg = $('.zeplanix-hs-bg', sl[i]);
			if (bg) {
				bg.style.transition = 'none';
				bg.style.transform = 'scale(1.07)';
				void bg.offsetWidth;
				bg.style.transition = '';
				bg.style.transform = '';
			}
			sl[i].classList.add('is-on');
			tabs.forEach(function (b, k) {
				b.classList.toggle('on', k === i);
				b.classList.toggle('done', k < i);
				var bar = $('b', b);
				if (bar) bar.style.transform = k < i ? 'none' : 'scaleX(0)';
				b.setAttribute('aria-current', k === i ? 'true' : 'false');
			});
			prog = 0;
			t0 = performance.now();
		}
		if (n < 2) return;
		function tick(now) {
			if (!paused && !document.hidden) {
				var p = Math.min(1, (now - t0) / DUR),
					bar = tabs[cur] && $('b', tabs[cur]);
				prog = p;
				if (bar) bar.style.transform = 'scaleX(' + p + ')';
				if (p >= 1) go(cur + 1);
			} else {
				t0 = now - prog * DUR;
			}
			raf = requestAnimationFrame(tick);
		}
		tabs.forEach(function (b, i) {
			b.addEventListener('click', function () {
				go(i);
			});
		});
		var pv = $('.zeplanix-hs-prev', h),
			nx = $('.zeplanix-hs-next', h);
		if (pv)
			pv.addEventListener('click', function () {
				go(cur - 1);
			});
		if (nx)
			nx.addEventListener('click', function () {
				go(cur + 1);
			});
		var st = $('.zeplanix-hs-stage', h);
		st.addEventListener('mouseenter', function () {
			paused = true;
		});
		st.addEventListener('mouseleave', function () {
			paused = false;
		});
		var x0 = null;
		st.addEventListener(
			'touchstart',
			function (e) {
				x0 = e.touches[0].clientX;
			},
			{ passive: true }
		);
		st.addEventListener('touchend', function (e) {
			if (x0 === null) return;
			var dx = e.changedTouches[0].clientX - x0;
			if (Math.abs(dx) > 45) go(cur + (dx < 0 ? 1 : -1));
			x0 = null;
		});
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) DUR = 10000;
		t0 = performance.now();
		lazy(1);
		raf = requestAnimationFrame(tick);
	}

	/* ---------------- ZOEKBALK ---------------- */
	function sbar(f) {
		var cars = [];
		try {
			cars = JSON.parse(f.getAttribute('data-cars') || '[]');
		} catch (e) {}
		var hid = f.elements.merk,
			sel = f.elements.maxprijs,
			lab = $('[data-zeplanix-sbar-label]', f);
		function upd() {
			var m = hid.value,
				p = +sel.value || 0,
				c = cars.filter(function (x) {
					return (!m || x[0] === m) && (!p || (x[1] && x[1] <= p));
				}).length;
			if (lab) lab.textContent = fmt(T.toon || 'Toon %d wagens', c);
		}
		$$('.zeplanix-sbar-brands button', f).forEach(function (b) {
			b.addEventListener('click', function () {
				$$('.zeplanix-sbar-brands button', f).forEach(function (x) {
					x.classList.toggle('on', x === b);
					x.setAttribute('aria-pressed', x === b ? 'true' : 'false');
				});
				hid.value = b.getAttribute('data-merk');
				upd();
			});
		});
		sel.addEventListener('change', upd);
		f.addEventListener('submit', function () {
			[hid, sel].forEach(function (el) {
				if (!el.value) el.disabled = true;
			});
		});
		window.addEventListener('pageshow', function () {
			[hid, sel].forEach(function (el) {
				el.disabled = false;
			});
		});
	}

	function init() {
		$$('[data-zeplanix-hero]').forEach(hero);
		$$('[data-zeplanix-sbar]').forEach(sbar);
		$$('[data-zeplanix-recent]').forEach(recent);
		$$('[data-zeplanix-scrub]').forEach(scrub);
		$$('[data-zeplanix-inv]').forEach(views);
		$$('[data-zeplanix-gallery]').forEach(gallery);
		$$('[data-share]').forEach(share);
		$$('#opties').forEach(options);
		$$('#beschrijving').forEach(desc);
		$$('[data-zeplanix-form]').forEach(testdrive);
		$$('[data-zeplanix-inv]').forEach(inventory);
		$$('[data-zeplanix-scroll]').forEach(function (a) {
			a.addEventListener('click', function (e) {
				var t = $(a.getAttribute('href'));
				if (t) {
					e.preventDefault();
					t.scrollIntoView({ behavior: 'smooth', block: 'start' });
				}
			});
		});
	}
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
	else init();
})();
/* Zoek-zijbalk: merklogo's als filter */
(function () {
	document.querySelectorAll('[data-zeplanix-brands]').forEach(function (box) {
		var f = box.closest('form'),
			sel = f && f.elements.merk;
		if (!sel) return;
		var btns = box.querySelectorAll('[data-zeplanix-brand]');
		function sync() {
			btns.forEach(function (b) {
				var on = b.getAttribute('data-zeplanix-brand') === sel.value;
				b.classList.toggle('is-on', on);
				b.setAttribute('aria-pressed', on ? 'true' : 'false');
			});
		}
		btns.forEach(function (b) {
			b.addEventListener('click', function () {
				var v = b.getAttribute('data-zeplanix-brand');
				sel.value = sel.value === v ? '' : v;
				sel.dispatchEvent(new Event('change', { bubbles: true }));
				sync();
			});
		});
		sel.addEventListener('change', sync);
		f.addEventListener('click', function (e) {
			if (e.target.closest('[data-zeplanix-reset]')) setTimeout(sync, 0);
		});
		sync();
	});
})();

/* 1.31.0 – Volle breedte die bij elk thema klopt.
   De CSS (100vw + calc(50% - 50vw)) gaat ervan uit dat de inhoud in het midden van het scherm staat.
   Bij thema's met een kolom links of rechts (bv. Twenty Seventeen) schoof het blok dan buiten beeld.
   Hier meten we de echte positie en zetten we het blok precies van rand tot rand (zonder schuifbalkbreedte). */
(function () {
	'use strict';
	var els = [];
	function fit() {
		var vw = document.documentElement.clientWidth;
		els.forEach(function (el) {
			el.style.removeProperty('margin-left');
			el.style.removeProperty('width');
			el.style.removeProperty('max-width');
			el.style.removeProperty('margin-right');
			var cs = window.getComputedStyle(el);
			/* alleen als de CSS-breakout actief is (niet in Elementor-kolom, zijbalk, ...) */
			if (Math.abs(parseFloat(cs.width) - window.innerWidth) > 2 && Math.abs(parseFloat(cs.width) - vw) > 2) {
				return;
			}
			if ('rtl' === cs.direction) {
				/* van rechts naar links (Arabisch): spiegelbeeld, de rechtermarge bepaalt de positie */
				el.style.setProperty('margin-right', '0px', 'important');
				el.style.setProperty('margin-left', '0px', 'important');
				var right = vw - el.getBoundingClientRect().right;
				el.style.setProperty('margin-right', -right + 'px', 'important');
			} else {
				el.style.setProperty('margin-left', '0px', 'important');
				var left =
					el.getBoundingClientRect().left +
					(window.pageXOffset || 0) -
					(document.documentElement.getBoundingClientRect().left + (window.pageXOffset || 0));
				el.style.setProperty('margin-left', -left + 'px', 'important');
				el.style.setProperty('margin-right', '0px', 'important');
			}
			el.style.setProperty('width', vw + 'px', 'important');
			el.style.setProperty('max-width', vw + 'px', 'important');
		});
	}
	function init() {
		els = [].slice.call(
			document.querySelectorAll(
				'.zeplanix-inv.is-breed,.zeplanix-inv.is-auto,.zeplanix-hero2.is-breed,.zeplanix-hero2.is-auto,.zeplanix-car-page.is-auto'
			)
		);
		if (!els.length) {
			return;
		}
		fit();
		var t;
		window.addEventListener('resize', function () {
			clearTimeout(t);
			t = setTimeout(fit, 120);
		});
		window.addEventListener('load', fit);
	}
	if (document.readyState === 'loading') {
		document.addEventListener('DOMContentLoaded', init);
	} else {
		init();
	}
})();

/* 2.1.1 – Kaart bij de proefrit: Google Maps pas laden na een klik (vooraf gaat er niets naar Google). */
(function () {
	'use strict';
	document.addEventListener('click', function (e) {
		var b = e.target.closest && e.target.closest('[data-zeplanix-map-load]');
		if (!b) {
			return;
		}
		var box = b.closest('[data-zeplanix-map]');
		if (!box || box.classList.contains('is-on')) {
			return;
		}
		var f = document.createElement('iframe');
		f.src = box.getAttribute('data-src');
		f.title = box.getAttribute('data-title') || 'Google Maps';
		f.loading = 'lazy';
		f.referrerPolicy = 'no-referrer-when-downgrade';
		f.setAttribute('allowfullscreen', '');
		box.appendChild(f);
		box.classList.add('is-on');
	});

	/* 2.2.4: geen inline-handlers meer in de HTML: taalkeuze en filterformulieren via luisteraars. */
	document.addEventListener('change', function (e) {
		var s = e.target && e.target.closest ? e.target.closest('select[data-zeplanix-golink]') : null;
		if (s && s.value) location.href = s.value;
	});
	document.addEventListener(
		'submit',
		function (e) {
			if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-zeplanix-nosubmit'))
				e.preventDefault();
		},
		true
	);
})();
