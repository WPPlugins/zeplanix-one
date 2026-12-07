jQuery(function ($) {
	var T = function (s) {
		var a = arguments,
			i = 1,
			r = window.zeplanixT ? window.zeplanixT(s) : s;
		return r.replace(/\{n\}/g, function () {
			return i < a.length ? a[i++] : '';
		});
	}; // 1.42.0: beheer in elke taal
	/* tabbladen */
	$('.zeplanix-tab').on('click', function () {
		var g = $(this).data('g');
		$('.zeplanix-tab').removeClass('on');
		$(this).addClass('on');
		$('.zeplanix-pane')
			.removeClass('on')
			.filter('[data-g="' + g + '"]')
			.addClass('on');
	});

	/* foto's */
	var $gal = $('#zeplanix-gal'),
		$ids = $('#zeplanix-gal-ids'),
		frame;
	function sync() {
		$ids.val(
			$gal
				.children('li')
				.map(function () {
					return $(this).data('id');
				})
				.get()
				.join(',')
		);
	}
	if ($gal.length && $gal.sortable) $gal.sortable({ update: sync, tolerance: 'pointer' });
	$gal.on('click', '.zeplanix-x', function () {
		$(this).closest('li').remove();
		sync();
	});
	$('#zeplanix-gal-add').on('click', function (e) {
		e.preventDefault();
		if (frame) {
			frame.open();
			return;
		}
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
					var src = ((a.sizes && (a.sizes.thumbnail || a.sizes.medium)) || a).url;
					$gal.append(
						'<li data-id="' +
							a.id +
							'"><img src="' +
							src +
							'" alt=""><button type="button" class="zeplanix-x" aria-label="' +
							T('Verwijderen') +
							'">×</button></li>'
					);
				});
			sync();
		});
		frame.open();
	});

	/* merklogo's kiezen */
	$('.zeplanix-logo-pick').on('click', function () {
		var $it = $(this).closest('.zeplanix-logo-item'),
			f = wp.media({ title: T('Logo kiezen'), multiple: false, library: { type: 'image' } });
		f.on('select', function () {
			var a = f.state().get('selection').first().toJSON();
			$it.find('input').val(a.id);
			$it
				.find('.zeplanix-logo-prev')
				.html('<img src="' + ((a.sizes && a.sizes.thumbnail) || a).url + '" alt="">');
		});
		f.open();
	});
	/* 2.2.10: afbeelding kiezen of uploaden bij Instellingen (Car-Pass-logo, grote foto) */
	$('.zeplanix-img-pick').on('click', function () {
		var $f = $(this).closest('.zeplanix-img-field'),
			m = wp.media({ title: T('Afbeelding kiezen'), multiple: false, library: { type: 'image' } });
		m.on('select', function () {
			var a = m.state().get('selection').first().toJSON();
			$f.find('input').val(a.url).trigger('change');
			$f.find('.zeplanix-img-prev').html('<img src="' + ((a.sizes && a.sizes.medium) || a).url + '" alt="">');
		});
		m.open();
	});
	$('.zeplanix-img-del').on('click', function () {
		var $f = $(this).closest('.zeplanix-img-field');
		$f.find('input').val('').trigger('change');
		$f.find('.zeplanix-img-prev').empty();
	});
	$('.zeplanix-logo-del').on('click', function () {
		var $it = $(this).closest('.zeplanix-logo-item');
		$it.find('input').val('');
		$it.find('.zeplanix-logo-prev').empty();
	});

	/* opties snel toevoegen */
	$('.zeplanix-chip').on('click', function () {
		var $t = $('#zeplanix-opties'),
			v = $(this).data('v'),
			cur = $t
				.val()
				.split(/\n/)
				.map(function (s) {
					return s.trim();
				})
				.filter(Boolean);
		if (cur.indexOf(v) < 0) {
			cur.push(v);
			$t.val(cur.join('\n'));
		}
		$(this).addClass('done');
	});
});
