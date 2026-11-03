/* Before the page is drawn: the skin and the language of the link (?skin=paper&lang=fr), or
   those kept from the last visit in this browser, or the browser's language. */
(function () {
  var d = document.documentElement, skin = null, lang = null;
  try { skin = localStorage.getItem('eightcubes.skin'); lang = localStorage.getItem('eightcubes.lang'); } catch (e) {}
  var q = /[?&]skin=(night|paper)/.exec(location.search), l = /[?&]lang=(en|fr)/.exec(location.search);
  if (q) skin = q[1];
  if (l) lang = l[1];
  if (skin !== 'paper' && skin !== 'night') skin = 'night';
  if (lang !== 'en' && lang !== 'fr') lang = /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en';
  d.dataset.skin = skin;
  d.lang = lang;
})();
