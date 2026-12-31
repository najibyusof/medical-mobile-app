// Set the boot language before the module loads, so the loading text uses the saved language.
(function () {
  var lang = 'en';
  try { lang = localStorage.getItem('mfh_m_lang') === 'ms' ? 'ms' : 'en'; } catch (e) { /* storage unavailable */ }
  if (lang === 'ms') {
    document.documentElement.lang = 'ms';
    var boot = document.querySelector('.boot');
    if (boot) boot.textContent = 'Memuatkan MyFamily Health\u2026';
  }
})();
