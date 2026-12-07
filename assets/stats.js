/* Zeplanix One – statistieken zonder cookies: bezoeken en kliks. */
(function () {
	if (navigator.webdriver) return;
	var C = window.zeplanixStatsCfg || {},
		u = C.url,
		car = C.car || 0;
	function s(e, r, src) {
		try {
			var f = new FormData();
			f.append('e', e);
			f.append('r', r || '');
			f.append('s', src || '');
			if (navigator.sendBeacon) {
				navigator.sendBeacon(u, f);
			} else {
				fetch(u, { method: 'POST', body: f, keepalive: true });
			}
		} catch (x) {}
	}
	s('view', location.pathname, document.referrer);
	if (car) s('car', car);
	document.addEventListener(
		'click',
		function (ev) {
			var a = ev.target.closest && ev.target.closest('a,button[type=submit]');
			if (!a) return;
			var h = a.getAttribute('href') || '';
			if (/^https:\/\/(wa\.me|api\.whatsapp\.com)/.test(h)) s('whatsapp', car || location.pathname);
			else if (h.indexOf('tel:') === 0) s('bellen', car || location.pathname);
			else if (h.indexOf('mailto:') === 0) s('mail', location.pathname);
			else if (a.classList.contains('zeplanix-cp')) s('carpass', car || location.pathname);
			else if (/google\.[a-z.]+\/maps|waze\.com|maps\.apple\.com/.test(h)) s('route', location.pathname);
			else if (a.classList.contains('zeplanix-sbar-go')) s('zoek', location.pathname);
		},
		{ capture: true, passive: true }
	);
})();
