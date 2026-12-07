/* Zeplanix One – Migration Studio: importeren in porties. */
(function () {
	var C = window.zeplanixMigRun || {};
	var b = document.getElementById('zst-go'),
		box = document.getElementById('zst-run'),
		bar = box.querySelector('i'),
		pb = box.querySelector('[role=progressbar]'),
		t = document.getElementById('zst-run-t'),
		busy = false,
		fails = 0;
	function step() {
		var fd = new FormData();
		fd.append('action', 'zeplanix_mig_batch');
		fd.append('job', C.v0);
		fd.append('_ajax_nonce', C.v1);
		fetch(ajaxurl, { method: 'POST', body: fd, credentials: 'same-origin' })
			.then(function (r) {
				return r.json();
			})
			.then(function (r) {
				if (!r || !r.success) {
					t.textContent = (r && r.data && r.data.msg) || C.v2;
					b.disabled = false;
					busy = false;
					return;
				}
				var d = r.data;
				if (d.wait) {
					setTimeout(step, 1500);
					return;
				}
				fails = 0;
				var pct = Math.round((d.offset / d.total) * 100);
				bar.style.width = pct + '%';
				pb.setAttribute('aria-valuenow', pct);
				var nn = [d.offset, d.total, d.counts.created, d.counts.updated, d.counts.photos],
					ni = 0;
				t.textContent = C.v3.replace(/\{n\}/g, function () {
					return nn[ni++];
				});
				if (d.done) {
					window.onbeforeunload = null;
					location.href = d.report;
				} else {
					step();
				}
			})
			.catch(function () {
				if (++fails < 4) {
					setTimeout(step, 2500);
				} else {
					t.textContent = C.v4;
					b.disabled = false;
					busy = false;
				}
			});
	}
	b &&
		b.addEventListener('click', function () {
			if (busy) return;
			busy = true;
			b.disabled = true;
			box.hidden = false;
			window.onbeforeunload = function () {
				return C.v5;
			};
			step();
		});
})();
