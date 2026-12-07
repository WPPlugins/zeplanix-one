/**
 * Zeplanix One – beheer in alle talen (2.2.4).
 * Vertaalt de schermen van de plugin in de browser: tekst tussen tags en een paar attributen, op exacte overeenkomst
 * met het woordenboek (sleutel = Nederlandse tekst). Getallen blijven bewaard. Scripts, stijlen, tekstvakken en code
 * worden nooit aangeraakt. Daarna volgen € en km de munt en afstand van de website.
 * Gegevens: window.zeplanixI18n = { lang, dict, sym, mi, collect, ajax, nonce, root }.
 */
(function () {
	'use strict';
	var C = window.zeplanixI18n || {};
	var D = C.dict || {};
	var html = document.documentElement;

	window.zeplanixLang = C.tag || C.lang || '';
	window.zeplanixTD = D;

	var hasLetter = /\p{L}/u;
	var missing = {};
	var inPart = false;
	var tpls = null;

	/* Vervangen zonder speciale tekens ($&, $1) in de vertaling te interpreteren. */
	function rep(s, find, by) {
		var i = s.indexOf(find);
		return i === -1 ? s : s.slice(0, i) + by + s.slice(i + find.length);
	}

	function esc(s) {
		return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
	}

	/* Sleutels met {s} (vrije tekst) en {n} (getal) als patroon; langste eerst. */
	function templates() {
		if (tpls) return tpls;
		tpls = [];
		Object.keys(D).forEach(function (k) {
			if (k.indexOf('{s}') === -1) return;
			var parts = k.split(/(\{s\}|\{n\})/),
				re = '',
				lead = '';
			parts.forEach(function (p) {
				if (p === '{s}') re += '(.+?)';
				else if (p === '{n}') re += '(\\d[\\d.,:]*)';
				else {
					re += esc(p);
					if (!lead && p.trim()) lead = p.trim();
				}
			});
			try {
				tpls.push([new RegExp('^' + re + '$'), lead, String(D[k]), re.length]);
			} catch (e) {}
		});
		tpls.sort(function (a, b) {
			return b[3] - a[3];
		});
		return tpls;
	}

	var depth = 0;
	function tpl(norm) {
		if (depth > 1 || norm.length > 600) return null;
		var list = templates();
		for (var i = 0; i < list.length; i++) {
			var t = list[i];
			if (t[1] && norm.indexOf(t[1]) === -1) continue;
			var m = norm.match(t[0]);
			if (!m) continue;
			var vals = m.slice(1),
				j = 0;
			depth++;
			var out = t[2].replace(/\{s\}|\{n\}/g, function (x) {
				var v = vals[j++] || '';
				if (x === '{n}') return v;
				var r = tr(v);
				if (r === v && /^\p{Ll}/u.test(v)) {
					var u = tr(v.charAt(0).toUpperCase() + v.slice(1));
					r = u === v.charAt(0).toUpperCase() + v.slice(1) ? v : u.charAt(0).toLowerCase() + u.slice(1);
				}
				return r;
			});
			depth--;
			return out;
		}
		return null;
	}

	/* Eén tekst vertalen (zelfde regels als zeplanix_admin_tr() in PHP). */
	function tr(s) {
		s = String(s);
		var t = s.trim();
		if (!t || !hasLetter.test(t)) return s;
		var norm = t.replace(/\s+/g, ' ');
		if (Object.prototype.hasOwnProperty.call(D, norm)) return rep(s, t, String(D[norm]));
		var nums = [];
		var tp = norm.replace(/\d[\d.,:]*/g, function (m) {
			nums.push(m);
			return '{n}';
		});
		if (nums.length && Object.prototype.hasOwnProperty.call(D, tp)) {
			var i = 0;
			return rep(
				s,
				t,
				String(D[tp]).replace(/\{n\}/g, function () {
					return nums[i++] || '';
				})
			);
		}
		var hit = tpl(norm);
		if (hit !== null) return rep(s, t, hit);
		if (!inPart && (norm.indexOf(' · ') !== -1 || norm.indexOf('+ ') === 0)) {
			inPart = true;
			var pre = norm.indexOf('+ ') === 0 ? '+ ' : '';
			var joined = pre + (pre ? norm.slice(2) : norm).split(' · ').map(tr).join(' · ');
			inPart = false;
			return joined !== norm ? rep(s, t, joined) : s;
		}
		if (C.collect) missing[nums.length ? tp : norm] = 1;
		return s;
	}
	window.zeplanixT = function (s) {
		return C.lang === 'nl' && !C.collect ? s : tr(s);
	};

	/* € en km volgen de website (alleen tekst). */
	function units(s) {
		if (C.sym && C.sym !== '€') s = s.split('€').join(C.sym);
		if (C.mi) s = s.replace(/(^|[^\p{L}-])km(?![\p{L}-])/gu, '$1mi');
		return s;
	}

	var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, PRE: 1, CODE: 1, NOSCRIPT: 1 };
	function skipped(node) {
		for (var n = node.parentNode; n && n.nodeType === 1; n = n.parentNode) {
			if (SKIP[n.nodeName] || n.hasAttribute('data-zeplanix-notr')) return true;
		}
		return false;
	}

	var ATTRS = ['placeholder', 'title', 'aria-label', 'alt', 'data-avr-confirm', 'data-confirm'];
	var CONFIRM = /confirm\(\s*'((?:[^'\\]|\\.)*)'\s*\)/g;

	function doElement(el) {
		if (SKIP[el.nodeName] || skipped(el)) return;
		ATTRS.forEach(function (a) {
			if (!el.hasAttribute(a)) return;
			var v = el.getAttribute(a),
				t = tr(v);
			if (t !== v) el.setAttribute(a, t);
		});
		if (el.nodeName === 'INPUT' && /^(submit|button)$/i.test(el.type) && el.hasAttribute('value')) {
			var v = el.getAttribute('value'),
				t = tr(v);
			if (t !== v) el.setAttribute('value', t);
		}
		['onclick', 'onsubmit'].forEach(function (a) {
			var js = el.getAttribute(a);
			if (!js || js.indexOf('confirm(') === -1) return;
			var nw = js.replace(CONFIRM, function (m, c) {
				var v = c.replace(/\\(.)/g, '$1'),
					t = tr(v);
				return t === v ? m : 'confirm(' + JSON.stringify(t) + ')';
			});
			if (nw !== js) el.setAttribute(a, nw);
		});
	}

	function doTree(root) {
		if (!root) return;
		if (root.nodeType === 3) {
			if (!skipped(root)) {
				var v = root.nodeValue,
					t = units(C.lang === 'nl' ? v : tr(v));
				if (t !== v) root.nodeValue = t;
			}
			return;
		}
		if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
		if (C.lang !== 'nl') {
			doElement(root);
			var els = root.querySelectorAll(
				'[placeholder],[title],[aria-label],[alt],[data-avr-confirm],[data-confirm],input[type=submit],input[type=button],[onclick],[onsubmit]'
			);
			for (var i = 0; i < els.length; i++) doElement(els[i]);
		}
		var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null),
			list = [],
			n;
		while ((n = w.nextNode())) list.push(n);
		list.forEach(doTree);
	}

	function roots() {
		var sel = C.root || '#wpbody';
		return Array.prototype.slice.call(document.querySelectorAll(sel + ',[data-zeplanix-i18n]'));
	}

	function sendMissing() {
		var keys = Object.keys(missing);
		if (!C.collect || !keys.length || !C.ajax) return;
		missing = {};
		var body = new FormData();
		body.append('action', 'zeplanix_admin_i18n_missing');
		body.append('_ajax_nonce', C.nonce || '');
		body.append('keys', JSON.stringify(keys.slice(0, 500)));
		fetch(C.ajax, { method: 'POST', credentials: 'same-origin', body: body }).catch(function () {});
	}

	function run() {
		roots().forEach(doTree);
		html.classList.remove('zx-i18n-wait');
		sendMissing();
		if (!window.MutationObserver) return;
		var queue = [],
			busy = false;
		var mo = new MutationObserver(function (recs) {
			recs.forEach(function (r) {
				for (var i = 0; i < r.addedNodes.length; i++) queue.push(r.addedNodes[i]);
			});
			if (busy) return;
			busy = true;
			(window.requestAnimationFrame || setTimeout)(function () {
				var q = queue;
				queue = [];
				mo.disconnect();
				q.forEach(doTree);
				roots().forEach(function (r) {
					mo.observe(r, { childList: true, subtree: true });
				});
				busy = false;
				sendMissing();
			});
		});
		roots().forEach(function (r) {
			mo.observe(r, { childList: true, subtree: true });
		});
	}

	if (C.active) {
		if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
		else run();
	} else {
		html.classList.remove('zx-i18n-wait');
	}

	/* Taalkeuze van het beheer: meteen opslaan bij wijzigen. */
	document.addEventListener('change', function (e) {
		if (e.target && e.target.classList && e.target.classList.contains('zeplanix-alang-sel'))
			e.target.form.submit();
	});
})();
