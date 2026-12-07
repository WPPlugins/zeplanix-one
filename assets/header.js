/* Zeplanix One – kopbalk: glaseffect bij scrollen en voortgangslijn. */
(function () {
	var d = document.documentElement,
		tick = false;
	function run() {
		var y = window.scrollY || 0,
			h = d.scrollHeight - innerHeight;
		d.classList.toggle('avh-scrolled', y > 24);
		d.style.setProperty('--avh-p', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
		tick = false;
	}
	addEventListener(
		'scroll',
		function () {
			if (!tick) {
				tick = true;
				requestAnimationFrame(run);
			}
		},
		{ passive: true }
	);
	requestAnimationFrame(run);
	if (!document.getElementById('main')) {
		var w = document.getElementById('inner-wrap');
		if (w) {
			var m = document.createElement('span');
			m.id = 'main';
			m.tabIndex = -1;
			w.insertBefore(m, w.firstChild);
		}
	}
})();
