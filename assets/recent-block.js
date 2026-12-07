/* 1.46.0 – Blok "Recente voertuigen": instellingen in de zijbalk, voorbeeld via de server (zelfde HTML als op de website). */
(function (wp, cfg) {
	'use strict';
	if (!wp || !wp.blocks || !cfg) return;
	var el = wp.element.createElement,
		be = wp.blockEditor,
		C = wp.components,
		SSR = wp.serverSideRender;
	function T(s) {
		return (cfg.t && cfg.t[s]) || s;
	}
	function sel(props, key, label) {
		return el(C.SelectControl, {
			label: T(label),
			value: String(props.attributes[key]),
			options: cfg.o[key] || [],
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
			onChange: function (v) {
				var o = {};
				o[key] = v;
				props.setAttributes(o);
			}
		});
	}
	function num(props, key, label) {
		return el(C.RangeControl, {
			label: T(label),
			value: Number(props.attributes[key]),
			min: 1,
			max: 24,
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
			onChange: function (v) {
				var o = {};
				o[key] = v || 1;
				props.setAttributes(o);
			}
		});
	}
	function txt(props, key, label) {
		return el(C.TextControl, {
			label: T(label),
			value: props.attributes[key] || '',
			__nextHasNoMarginBottom: true,
			__next40pxDefaultSize: true,
			onChange: function (v) {
				var o = {};
				o[key] = v;
				props.setAttributes(o);
			}
		});
	}
	var stack = { spacing: 4 };
	wp.blocks.registerBlockType('zeplanix/recent-vehicles', {
		title: T('Recente voertuigen'),
		description: T(
			'Je nieuwste voertuigen met automatische scroll, optioneel met de laatst verkochte eronder.'
		),
		category: 'widgets',
		icon: 'car',
		keywords: ['zeplanix', 'auto', 'car', 'recent', 'voertuig'],
		edit: function (props) {
			var a = props.attributes,
				sold = a.verkocht === 'ja';
			var V =
				C.__experimentalVStack ||
				function (p) {
					return el('div', { style: { display: 'grid', gap: '16px' } }, p.children);
				};
			return el(
				'div',
				be.useBlockProps(),
				el(
					be.InspectorControls,
					null,
					el(
						C.PanelBody,
						{ title: T('Inhoud'), initialOpen: true },
						el(
							V,
							stack,
							txt(props, 'titel', 'Titel (leeg = "Recent binnengekomen")'),
							num(props, 'aantal', 'Aantal voertuigen'),
							sel(props, 'soort', 'Soort voertuig'),
							sel(props, 'knop', 'Tegel "Volledig aanbod" tonen')
						)
					),
					el(
						C.PanelBody,
						{ title: T('Beweging en stijl'), initialOpen: true },
						el(
							V,
							stack,
							sel(props, 'scroll', 'Scrollen'),
							a.scroll === 'auto' ? sel(props, 'snelheid', 'Snelheid') : null,
							sel(props, 'stijl', 'Stijl')
						)
					),
					el(
						C.PanelBody,
						{ title: T('Verkochte voertuigen'), initialOpen: true },
						el(
							V,
							stack,
							sel(props, 'verkocht', 'Verkochte voertuigen'),
							sold ? num(props, 'verkocht_aantal', 'Aantal verkochte voertuigen') : null,
							sold ? txt(props, 'verkocht_titel', 'Titel verkochte rij (leeg = "Onlangs verkocht")') : null
						)
					)
				),
				el(
					'div',
					{ style: { pointerEvents: 'none' } },
					el(SSR, {
						block: 'zeplanix/recent-vehicles',
						attributes: a,
						EmptyResponsePlaceholder: function () {
							return el(C.Placeholder, {
								icon: 'car',
								label: T('Recente voertuigen'),
								instructions: T('Nog geen voertuigen om te tonen. Voeg eerst een voertuig toe.')
							});
						}
					})
				)
			);
		},
		save: function () {
			return null;
		}
	});
})(window.wp, window.zeplanixRecentBlock);
