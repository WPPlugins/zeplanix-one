/* Zeplanix One – Google Consent Mode: standaard geweigerd, daarna de eerder gegeven keuze. */
window.dataLayer = window.dataLayer || [];
function gtag() {
	dataLayer.push(arguments);
}
gtag('consent', 'default', {
	ad_storage: 'denied',
	ad_user_data: 'denied',
	ad_personalization: 'denied',
	analytics_storage: 'denied',
	functionality_storage: 'granted',
	security_storage: 'granted',
	personalization_storage: 'denied',
	wait_for_update: 500
});
gtag('set', 'ads_data_redaction', true);
gtag('set', 'url_passthrough', false);
(function () {
	var m = document.cookie.match(/(?:^|; )zeplanix_consent=([^;]+)/);
	if (!m) return;
	var p = decodeURIComponent(m[1]).split('.');
	window.zeplanixConsent = { s: p[1] === 's1', m: p[2] === 'm1' };
	gtag('consent', 'update', {
		analytics_storage: window.zeplanixConsent.s ? 'granted' : 'denied',
		ad_storage: window.zeplanixConsent.m ? 'granted' : 'denied',
		ad_user_data: window.zeplanixConsent.m ? 'granted' : 'denied',
		ad_personalization: window.zeplanixConsent.m ? 'granted' : 'denied'
	});
})();
