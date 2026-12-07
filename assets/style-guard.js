/* Zeplanix One – vangnet: zet stijlbestanden van de plugin terug als een cache-plugin ze weghaalde. */
(function () {
	var F = window.zeplanixStyleGuard || {};
	function go() {
		var ls = [].slice.call(
			document.querySelectorAll('link[rel="stylesheet"],link[as="style"],link[data-href]')
		);
		Object.keys(F).forEach(function (n) {
			var has = ls.some(function (l) {
				return (
					(l.href || l.getAttribute('data-href') || '').indexOf(
						F[n].split('?')[0].replace(/^https?:\/\/[^\/]+/, '')
					) > -1
				);
			});
			if (has) return;
			var l = document.createElement('link');
			l.rel = 'stylesheet';
			l.href = F[n];
			l.setAttribute('data-zeplanix-terug', '1');
			document.head.appendChild(l);
		});
	}
	go();
})();
