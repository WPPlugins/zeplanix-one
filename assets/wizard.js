jQuery(function ($) {
	var T = function (s) {
		var a = arguments,
			i = 1,
			r = window.zeplanixT ? window.zeplanixT(s) : s;
		return r.replace(/\{n\}/g, function () {
			return i < a.length ? a[i++] : '';
		});
	}; // 1.42.0: beheer in elke taal
	var step = 1,
		max = 5,
		optSync = null;
	var $form = $('#zxwiz-form');

	/* ---------- stappen ---------- */
	function go(s) {
		step = Math.max(1, Math.min(max, s));
		$('.zxwiz-step')
			.removeClass('on')
			.filter('[data-s="' + step + '"]')
			.addClass('on');
		$('.zxwiz-steps li').each(function () {
			var n = +$(this).data('s');
			$(this)
				.toggleClass('on', n === step)
				.toggleClass('done', n < step);
		});
		$('#zxwiz-prev').css('visibility', step > 1 ? 'visible' : 'hidden');
		$('#zxwiz-next').toggle(step < max);
		if (step === max) preview();
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}
	$('#zxwiz-next').on('click', function () {
		go(step + 1);
	});
	$('#zxwiz-prev').on('click', function () {
		go(step - 1);
	});
	$('.zxwiz-steps li').on('click', function () {
		go(+$(this).data('s'));
	});
	go(1);

	/* ---------- keuzeknoppen ---------- */
	$('.zxwiz-chips').each(function () {
		var $c = $(this),
			$h = $c.next('input[type=hidden]');
		$c.on('click', '.zxwiz-chip', function () {
			var on = !$(this).hasClass('on');
			$c.find('.zxwiz-chip').removeClass('on');
			$c.find('.zxwiz-other').val('');
			if (on) $(this).addClass('on');
			$h.val(on ? $(this).data('v') : '');
		});
		$c.find('.zxwiz-other').on('input', function () {
			$c.find('.zxwiz-chip').removeClass('on');
			$h.val(this.value);
		});
	});

	/* ---------- modellen van het gekozen merk ---------- */
	var $merkH = $('input[name="zeplanix[merk]"]'),
		$model = $('#zxwiz-model');
	function soort() {
		var c = $form.find('input[name="zeplanix[soort]"]:checked').val();
		return c
			? c
			: $form.data('soort') && !$form.find('input[name="zeplanix[soort]"]').length
				? $form.data('soort')
				: 'auto';
	}
	function models() {
		var all = zeplanixWiz.models || {},
			db = all[soort()] || {},
			m = $.trim($merkH.val() || ''),
			key = null;
		Object.keys(db).forEach(function (k) {
			if (k.toLowerCase() === m.toLowerCase()) key = k;
		});
		var list = key ? db[key] : [];
		$('#zxwiz-models').html(
			list
				.map(function (x) {
					return '<option value="' + $('<i>').text(x).html() + '">';
				})
				.join('')
		);
		$('#zxwiz-mbrand').text(key || '');
		$('#zxwiz-mchips').html(
			list
				.map(function (x) {
					return (
						'<button type="button" class="zxwiz-chip zxwiz-mchip' +
						(x === $model.val() ? ' on' : '') +
						'" data-v="' +
						$('<i>').text(x).html() +
						'">' +
						$('<i>').text(x).html() +
						'</button>'
					);
				})
				.join('')
		);
		$('#zxwiz-mwrap').prop('hidden', !list.length);
		$model.attr(
			'placeholder',
			list.length
				? T('Kies hieronder of typ, bv.') + ' ' + list[Math.min(2, list.length - 1)]
				: T('Typ het model')
		);
	}
	$(document).on('click', '.zxwiz-mchip', function () {
		$model.val($(this).data('v')).trigger('input');
		$('.zxwiz-mchip').removeClass('on');
		$(this).addClass('on');
	});
	$('.zxwiz-chips[data-chips="merk"]')
		.on('click', '.zxwiz-chip', function () {
			setTimeout(models, 0);
		})
		.find('.zxwiz-other')
		.on('input change', function () {
			setTimeout(models, 0);
		});
	/* ---------- 2.0.1: alles volgt de soort voertuig ---------- */
	var orig = {};
	$form.find('[data-k]').each(function () {
		var $l = $(this).children('span').first();
		orig[$(this).data('k')] = {
			t: $l.text(),
			ph: $(this).find('input[type=text],input[type=number]').first().attr('placeholder')
		};
	});
	var origTitlePh = $('#zxwiz-titel').attr('placeholder');
	function hoort(el, s) {
		var d = String($(el).attr('data-s') || '');
		return !d || d === '*' || (' ' + d + ' ').indexOf(' ' + s + ' ') > -1;
	}
	function chipSync($c) {
		var $h = $c.next('input[type=hidden]'),
			v = $.trim($h.val() || ''),
			hit = false;
		$c.find('.zxwiz-chip').each(function () {
			var on = !!v && !this.hidden && String($(this).data('v')).toLowerCase() === v.toLowerCase();
			$(this).toggleClass('on', on);
			if (on) hit = true;
		});
		$c.find('.zxwiz-other').val(hit ? '' : v);
	}
	function applySoort() {
		var s = soort(),
			P = (zeplanixWiz.prof || {})[s] ||
				(zeplanixWiz.prof || {}).auto || { verberg: [], lbl: {}, ph: {}, eenheid: 'km', merken: [] };
		$form.attr('data-soort', s);
		/* knoppen van deze soort */
		$form.find('.zxwiz-chips .zxwiz-chip[data-s]').each(function () {
			this.hidden = !hoort(this, s);
		});
		$form.find('.zxwiz-chips[data-chips]').each(function () {
			chipSync($(this));
		});
		/* opties van deze soort, gekozen opties blijven zichtbaar */
		$('#zxwiz-opts .zxwiz-opt').each(function () {
			this.hidden = !$(this).hasClass('on') && !hoort(this, s);
		});
		/* velden die niet bij deze soort horen */
		$form.find('[data-k]').each(function () {
			var k = $(this).data('k'),
				weg = (P.verberg || []).indexOf(k) > -1;
			if (k === 'merk' || k === 'soort') return;
			this.hidden = weg;
			$(this).find('input,select,textarea').prop('disabled', weg);
			var o = orig[k] || {},
				lb = (P.lbl || {})[k];
			$(this)
				.children('span')
				.first()
				.text(lb || o.t || '');
			var ph = (P.ph || {})[k];
			if (o.ph !== undefined)
				$(this)
					.find('input[type=text],input[type=number]')
					.first()
					.attr('placeholder', ph !== undefined && ph !== '' ? ph : o.ph);
		});
		var tph = (P.ph || {}).titel;
		$('#zxwiz-titel').attr('placeholder', tph ? tph : origTitlePh);
		/* teller: km, draaiuren of geen */
		var e = P.eenheid === undefined ? 'km' : P.eenheid;
		$form
			.find('.zxwiz-km')
			.prop('hidden', e !== 'km')
			.find('input')
			.prop('disabled', e !== 'km');
		$form
			.find('.zxwiz-uren')
			.prop('hidden', e !== 'uren')
			.find('input')
			.prop('disabled', e !== 'uren');
		$form
			.find('.zxwiz-boot')
			.prop('hidden', s !== 'boot')
			.find('input')
			.prop('disabled', s !== 'boot');
		/* merken om te typen + modellen van het merk */
		$('#zxwiz-brands').html(
			(P.merken || [])
				.map(function (x) {
					return '<option value="' + $('<i>').text(x).html() + '">';
				})
				.join('')
		);
		models();
		optSync && optSync();
	}
	$form.on('change', 'input[name="zeplanix[soort]"]', applySoort);

	/* ---------- vermogen in pk ---------- */
	function pk() {
		var kw = parseFloat($('#zxwiz-kw').val());
		$('#zxwiz-pk').text(kw ? '= ' + Math.round(kw * 1.35962) + ' pk' : '');
	}
	$('#zxwiz-kw').on('input', pk);
	pk();

	/* ---------- foto's ---------- */
	var $gal = $('#zxwiz-gal'),
		$ids = $('#zxwiz-gal-ids');
	function sync() {
		$ids.val(
			$gal
				.children('li[data-id]')
				.map(function () {
					return $(this).data('id');
				})
				.get()
				.join(',')
		);
	}
	$gal.sortable({ items: 'li[data-id]', update: sync, tolerance: 'pointer' });
	$gal.on('click', '.zxwiz-x', function () {
		$(this).closest('li').remove();
		sync();
	});
	function upload(files) {
		[].slice.call(files).forEach(function (file) {
			if (!/^image\//.test(file.type)) return;
			var $li = $('<li class="is-up"><span class="zxwiz-bar"><i></i></span></li>').appendTo($gal);
			var r = new FileReader();
			r.onload = function (e) {
				$li.css('background-image', 'url(' + e.target.result + ')');
			};
			r.readAsDataURL(file);
			var fd = new FormData();
			fd.append('action', 'zeplanix_upload');
			fd.append('nonce', zeplanixWiz.nonce);
			fd.append('file', file);
			$.ajax({
				url: zeplanixWiz.ajax,
				type: 'POST',
				data: fd,
				processData: false,
				contentType: false,
				xhr: function () {
					var x = new window.XMLHttpRequest();
					x.upload.addEventListener('progress', function (e) {
						if (e.lengthComputable) $li.find('.zxwiz-bar i').css('width', (e.loaded / e.total) * 100 + '%');
					});
					return x;
				}
			})
				.done(function (r) {
					if (r && r.success) {
						$li
							.removeClass('is-up')
							.attr('data-id', r.data.id)
							.html(
								'<img src="' +
									r.data.url +
									'" alt=""><button type="button" class="zxwiz-x" aria-label="' +
									T('Verwijderen') +
									'">×</button>'
							);
						sync();
					} else {
						$li.addClass('is-err').text('Mislukt');
					}
				})
				.fail(function () {
					$li.addClass('is-err').text('Mislukt');
				});
		});
	}
	var $drop = $('#zxwiz-drop');
	$drop.on('dragover dragenter', function (e) {
		e.preventDefault();
		$drop.addClass('is-over');
	});
	$drop.on('dragleave drop', function (e) {
		e.preventDefault();
		$drop.removeClass('is-over');
	});
	$drop.on('drop', function (e) {
		upload(e.originalEvent.dataTransfer.files);
	});
	$('#zxwiz-file').on('change', function () {
		upload(this.files);
		this.value = '';
	});
	var frame;
	$('#zxwiz-lib').on('click', function () {
		if (!window.wp || !wp.media) return;
		if (!frame) {
			frame = wp.media({
				title: "Foto's kiezen",
				button: { text: 'Toevoegen' },
				multiple: 'add',
				library: { type: 'image' }
			});
			frame.on('select', function () {
				frame
					.state()
					.get('selection')
					.each(function (a) {
						a = a.toJSON();
						if ($gal.children('[data-id="' + a.id + '"]').length) return;
						$gal.append(
							'<li data-id="' +
								a.id +
								'"><img src="' +
								((a.sizes && (a.sizes.medium || a.sizes.thumbnail)) || a).url +
								'" alt=""><button type="button" class="zxwiz-x" aria-label="' +
								T('Verwijderen') +
								'">×</button></li>'
						);
					});
				sync();
			});
		}
		frame.open();
	});

	/* ---------- opties ---------- */
	var $opts = $('#zxwiz-opts'),
		$ta = $('#zxwiz-opties');
	optSync = function () {
		var l = $opts
			.find('.zxwiz-opt.on')
			.map(function () {
				return $(this).data('v');
			})
			.get();
		$ta.val(l.join('\n'));
		$('#zxwiz-optcount').text(l.length ? T('{n} gekozen', l.length) : '');
	};
	$opts.on('click', '.zxwiz-opt', function () {
		$(this).toggleClass('on');
		optSync();
	});
	$('#zxwiz-addopt').on('keydown', function (e) {
		if (e.key !== 'Enter') return;
		e.preventDefault();
		var v = this.value.trim();
		if (!v) return;
		var $ex = $opts.find('.zxwiz-opt').filter(function () {
			return String($(this).data('v')).toLowerCase() === v.toLowerCase();
		});
		if ($ex.length) $ex.addClass('on').prop('hidden', false);
		else
			$('<button type="button" class="zxwiz-opt on" data-s="*"></button>')
				.attr('data-v', v)
				.text(v)
				.appendTo($opts);
		this.value = '';
		optSync();
	});
	optSync();
	applySoort();

	/* ---------- tekst voorstellen ---------- */
	function val(k) {
		return ($form.find('[name="zeplanix[' + k + ']"]').val() || '').trim();
	}
	function nr(n) {
		return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
	}
	/* 1.43.0: voorstel in de hoofdtaal van de website (NL, FR, EN, DE, ES; andere talen in het Engels).
	   Belooft alleen wat de zaak aanzette: dealerfactuur, historiekrapport, garantie, inruil. */
	var TX = window.zeplanixWizTxt || { lang: 'nl', tr: {} };
	var L =
		{
			nl: {
				veh: 'dit voertuig',
				sellv: 'Wij verkopen dit voertuig met %.',
				view: 'Een bezichtiging plant u eenvoudig op afspraak.',
				hrs: ', met % draaiuren',
				car: 'deze wagen',
				from: 'uit %',
				col: 'in %',
				int: 'met interieur in %',
				km: ', met slechts % km',
				intro: 'Deze %',
				tech: 'Techniek: %.',
				opt: 'Uitgerust met onder meer %.',
				and: ' en ',
				inv: 'officiële dealerfactuur',
				rap: '%',
				war: '% garantie',
				sell: 'Wij verkopen deze wagen met %.',
				ruil: 'Inruil is mogelijk.',
				drive: 'Een proefrit plant u eenvoudig op afspraak.',
				hp: 'pk',
				low: true
			},
			fr: {
				veh: 'ce véhicule',
				sellv: 'Nous vendons ce véhicule avec %.',
				view: 'Visite facile sur rendez-vous.',
				hrs: ', avec % heures moteur',
				car: 'ce véhicule',
				from: 'de %',
				col: 'en %',
				int: 'avec intérieur en %',
				km: ', avec seulement % km',
				intro: 'Cette %',
				tech: 'Technique : %.',
				opt: 'Équipé notamment de %.',
				and: ' et ',
				inv: 'facture officielle de concessionnaire',
				rap: '%',
				war: 'garantie %',
				sell: 'Nous vendons ce véhicule avec %.',
				ruil: 'Reprise possible.',
				drive: 'Essai facile sur rendez-vous.',
				hp: 'ch',
				low: true
			},
			en: {
				veh: 'this vehicle',
				sellv: 'We sell this vehicle with %.',
				view: 'Book a viewing by appointment.',
				hrs: ', with % engine hours',
				car: 'this car',
				from: 'from %',
				col: 'in %',
				int: 'with % interior',
				km: ', with only % km',
				intro: 'This %',
				tech: 'Technical: %.',
				opt: 'Equipped with, among others, %.',
				and: ' and ',
				inv: 'official dealer invoice',
				rap: '%',
				war: '% warranty',
				sell: 'We sell this car with %.',
				ruil: 'Trade-in is possible.',
				drive: 'Book a test drive by appointment.',
				hp: 'hp',
				low: true
			},
			de: {
				veh: 'dieses Fahrzeug',
				sellv: 'Wir verkaufen dieses Fahrzeug mit %.',
				view: 'Besichtigung gerne nach Vereinbarung.',
				hrs: ', mit % Betriebsstunden',
				car: 'dieses Fahrzeug',
				from: 'Baujahr %',
				col: 'in %',
				int: 'mit Innenausstattung in %',
				km: ', mit nur % km',
				intro: 'Dieser %',
				tech: 'Technik: %.',
				opt: 'Ausgestattet unter anderem mit %.',
				and: ' und ',
				inv: 'offizieller Händlerrechnung',
				rap: '%',
				war: '% Garantie',
				sell: 'Wir verkaufen dieses Fahrzeug mit %.',
				ruil: 'Inzahlungnahme möglich.',
				drive: 'Probefahrt gerne nach Vereinbarung.',
				hp: 'PS',
				low: false
			},
			es: {
				veh: 'este vehículo',
				sellv: 'Vendemos este vehículo con %.',
				view: 'Visita con cita previa.',
				hrs: ', con % horas de motor',
				car: 'este vehículo',
				from: 'de %',
				col: 'en %',
				int: 'con interior en %',
				km: ', con solo % km',
				intro: 'Este %',
				tech: 'Técnica: %.',
				opt: 'Equipado, entre otros, con %.',
				and: ' y ',
				inv: 'factura oficial de concesionario',
				rap: '%',
				war: 'garantía de %',
				sell: 'Vendemos este vehículo con %.',
				ruil: 'Aceptamos su coche como parte del pago.',
				drive: 'Reserve una prueba de conducción con cita previa.',
				hp: 'CV',
				low: true
			}
		}[TX.lang] || null;
	function f(t, v) {
		return t.replace('%', v);
	}
	function tv(v) {
		return (TX.tr && TX.tr[v]) || v;
	}
	function list(a, and) {
		return a.length > 1 ? a.slice(0, -1).join(', ') + and + a[a.length - 1] : a.join('');
	}
	$('#zxwiz-gen').on('click', function () {
		if (!L) return;
		var s = soort(),
			P = (zeplanixWiz.prof || {})[s] || {},
			isAuto = s === 'auto' || s === 'bestel';
		var D = $.extend({}, L, isAuto ? {} : { car: L.veh, sell: L.sellv });
		if (['boot', 'caravan', 'aanhanger'].indexOf(s) > -1) D.drive = L.view;
		if (P.eenheid === 'uren') D.km = L.hrs;
		var teller = P.eenheid === 'uren' ? val('uren') : P.eenheid === '' ? '' : val('km');
		var naam = [val('merk'), val('model'), val('uitvoering')].filter(Boolean).join(' ') || D.car;
		var bits = [];
		if (val('bouwjaar')) bits.push(f(D.from, val('bouwjaar')));
		if (val('kleur')) bits.push(f(D.col, D.low ? val('kleur').toLowerCase() : val('kleur')));
		if (val('interieur')) bits.push(f(D.int, D.low ? val('interieur').toLowerCase() : val('interieur')));
		var p1 =
			f(D.intro, naam) +
			(bits.length ? ' ' + bits.join(', ') : '') +
			(teller ? f(D.km, nr(teller)) : '') +
			'.';
		var tech = [],
			cs = function (x) {
				x = tv(x);
				return D.low ? x.toLowerCase() : x;
			};
		if (val('brandstof')) tech.push(cs(val('brandstof')));
		if (val('transmissie')) tech.push(cs(val('transmissie')));
		if (val('vermogen'))
			tech.push(val('vermogen') + ' kW (' + Math.round(val('vermogen') * 1.35962) + ' ' + D.hp + ')');
		if (val('aandrijving')) tech.push(cs(val('aandrijving')));
		var p2 = tech.length ? f(D.tech, tech.join(', ')) : '';
		var o = $opts
			.find('.zxwiz-opt.on')
			.map(function () {
				return tv(String($(this).data('v')));
			})
			.get();
		var p3 = o.length ? f(D.opt, list(o.slice(0, 8), D.and)) : '';
		var with_ = [];
		if (TX.factuur) with_.push(D.inv);
		if (TX.rapport) with_.push(TX.rapport);
		var gar = val('garantie') || TX.garantie;
		if (gar) with_.push(/garant/i.test(gar) ? gar : f(D.war, gar));
		var p4 = [with_.length ? f(D.sell, list(with_, D.and)) : '', TX.inruil ? D.ruil : '', D.drive]
			.filter(Boolean)
			.join(' ');
		var t = [p1, p2, p3, p4].filter(Boolean).join('\n\n');
		var $d = $('#zxwiz-desc');
		if (!$d.val().trim() || confirm(T('De huidige tekst vervangen door een voorstel?'))) $d.val(t);
	});

	/* ---------- voorbeeld ---------- */
	function preview() {
		var img = $gal.find('li[data-id] img').first().attr('src');
		var naam =
			$('#zxwiz-titel').val() ||
			[val('merk'), val('model'), val('uitvoering')].filter(Boolean).join(' ') ||
			(TX.naam === 'auto' ? T('Nieuwe wagen') : T('Nieuw voertuig'));
		var prijs = val('prijs') ? '€ ' + nr(Math.round(val('prijs'))) : T('Prijs op aanvraag');
		var chips = [
			val('bouwjaar'),
			soort() && ((zeplanixWiz.prof || {})[soort()] || {}).eenheid === 'uren'
				? val('uren')
					? nr(val('uren')) + ' h'
					: ''
				: val('km')
					? nr(val('km')) + ' km'
					: '',
			val('brandstof'),
			val('transmissie')
		]
			.filter(Boolean)
			.map(function (c) {
				return '<span>' + $('<i>').text(c).html() + '</span>';
			})
			.join('');
		var miss = [];
		if (!$gal.find('li[data-id]').length) miss.push(T("foto's"));
		if (!val('merk')) miss.push(T('merk'));
		if (!val('prijs') && $form.find('[name="zeplanix[status]"]:checked').val() === 'te-koop')
			miss.push(T('prijs'));
		$('#zxwiz-preview').html(
			'<small>' +
				(TX.naam === 'auto'
					? T('Zo verschijnt de wagen in het aanbod')
					: T('Zo verschijnt het voertuig in het aanbod')) +
				'</small><div class="zxwiz-card">' +
				(img ? '<img src="' + img + '" alt="">' : '<div class="zxwiz-noimg">' + T('Geen foto') + '</div>') +
				'<div><b>' +
				$('<i>').text(naam).html() +
				'</b><div class="zxwiz-cchips">' +
				chips +
				'</div><strong>' +
				prijs +
				'</strong></div></div>' +
				(miss.length
					? '<p class="zxwiz-warn">' + T('Nog niet ingevuld:') + ' ' + miss.join(', ') + '</p>'
					: '<p class="zxwiz-good">✓ ' + T('Alles klaar om te publiceren') + '</p>')
		);
	}
});
