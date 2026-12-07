/* Zeplanix One – cookiebanner */
(function () {
	var box = document.getElementById('zeplanix-consent'),
		fab = document.getElementById('zeplanix-consent-fab'),
		ajax = (window.zeplanixConsentCfg || {}).url;
	if (!box) return;
	function get() {
		var m = document.cookie.match(/(?:^|; )zeplanix_consent=([^;]+)/);
		if (!m) return null;
		var p = decodeURIComponent(m[1]).split('.');
		return { cid: p[3] || '', s: p[1] === 's1', m: p[2] === 'm1' };
	}
	function open(pref) {
		box.hidden = false;
		box.classList.toggle('is-pref', !!pref);
		var c = get() || { s: false, m: false };
		box.querySelectorAll('input[data-avc]').forEach(function (i) {
			if (!i.disabled) i.checked = !!c[i.getAttribute('data-avc')];
		});
		requestAnimationFrame(function () {
			box.classList.add('is-open');
		});
		fab.classList.remove('is-on');
	}
	function close() {
		box.classList.remove('is-open');
		setTimeout(function () {
			box.hidden = true;
		}, 400);
		fab.classList.add('is-on');
	}
	function apply(s, m) {
		if (window.gtag)
			gtag('consent', 'update', {
				analytics_storage: s ? 'granted' : 'denied',
				ad_storage: m ? 'granted' : 'denied',
				ad_user_data: m ? 'granted' : 'denied',
				ad_personalization: m ? 'granted' : 'denied'
			});
		if (typeof window.wp_set_consent === 'function') {
			wp_set_consent('statistics', s ? 'allow' : 'deny');
			wp_set_consent('statistics-anonymous', 'allow');
			wp_set_consent('marketing', m ? 'allow' : 'deny');
		}
		window.zeplanixConsent = { s: s, m: m };
		try {
			document.dispatchEvent(
				new CustomEvent('zeplanix:consent', { detail: { statistics: s, marketing: m } })
			);
		} catch (e) {}
	}
	function save(s, m) {
		var old = get(),
			cid = (old && old.cid) || Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
		document.cookie =
			'zeplanix_consent=' +
			encodeURIComponent('v1.' + (s ? 's1' : 's0') + '.' + (m ? 'm1' : 'm0') + '.' + cid) +
			';path=/;max-age=' +
			180 * 86400 +
			';SameSite=Lax' +
			(location.protocol === 'https:' ? ';Secure' : '');
		apply(s, m);
		try {
			var f = new FormData();
			f.append('cid', cid);
			f.append('s', s ? 1 : 0);
			f.append('m', m ? 1 : 0);
			navigator.sendBeacon
				? navigator.sendBeacon(ajax, f)
				: fetch(ajax, { method: 'POST', body: f, keepalive: true });
		} catch (e) {}
		close();
	}
	box.querySelector('.avc-all').addEventListener('click', function () {
		save(true, true);
	});
	box.querySelector('.avc-none').addEventListener('click', function () {
		save(false, false);
	});
	box.querySelector('.avc-pref').addEventListener('click', function () {
		box.classList.add('is-pref');
	});
	box.querySelector('.avc-save').addEventListener('click', function () {
		var v = {};
		box.querySelectorAll('input[data-avc]').forEach(function (i) {
			v[i.getAttribute('data-avc')] = i.checked;
		});
		save(!!v.s, !!v.m);
	});
	fab.addEventListener('click', function () {
		open(true);
	});
	document.addEventListener('click', function (e) {
		var a =
			e.target.closest &&
			e.target.closest(
				'a[href$="#cookie-instellingen"],a[href$="#cookie-settings"],.zeplanix-cookie-settings'
			);
		if (a) {
			e.preventDefault();
			open(true);
		}
	});
	var c = get();
	if (c) {
		apply(c.s, c.m);
		fab.classList.add('is-on');
	} else {
		open(false);
	}
})();
