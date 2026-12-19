/* The page as an app: the offer to install it, its copy for when there is no connection, and the
   new versions, which come by themselves. Nothing is known of a visitor; this browser only
   remembers that the offer was put away. No words here: they are in strings.js. */

export function mountInstall({ t, kept, keep, idle }) {
  const ua = navigator.userAgent;
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const firefox = /Firefox\//.test(ua) && !/Android/.test(ua);
  const macSafari = /Macintosh/.test(ua) && /Version\/[\d.]+.*Safari\//.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
  const step = ios ? 'appIos' : firefox ? 'appFirefox' : macSafari ? 'appMac' : 'appMenu';

  /* ---------- the offer ---------- */
  /* Beside the board: the browser's own offer behind one button, or on an iPhone or iPad, where the
     browser makes none, the two taps. Once used or put away it does not come back there; the manual
     keeps it, with the step of this browser. The installed app shows none of it. */
  const el = id => document.getElementById(id);
  const onBoard = el('installBtn'), inManual = el('appBtn'), taps = el('iosOffer'), box = el('appBox'), how = el('appHow');
  let offer = null;
  function show() {
    const away = installed || !!kept('install');
    onBoard.hidden = away || !offer;
    taps.hidden = away || !ios;
    box.hidden = installed;
    inManual.hidden = !offer;
    how.hidden = !!offer;
    how.dataset.t = step;                       // the page translates it with the rest
    how.textContent = t(step);
  }
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); offer = ev; show(); });
  addEventListener('appinstalled', () => { offer = null; keep('install', 'done'); show(); });
  for (const b of [onBoard, inManual]) b.addEventListener('click', async () => {
    const asked = offer;
    if (!asked) return;
    offer = null;                               // a browser's offer serves once
    try { asked.prompt(); await asked.userChoice; } catch (e) { /* it was closed */ }
    keep('install', 'done');
    show();
  });
  el('iosOfferClose').addEventListener('click', () => { keep('install', 'done'); show(); });
  show();

  /* ---------- the copy and the new versions (sw.js) ---------- */
  /* A new version is looked for at each opening, when the page comes back in sight and every five
     minutes. It takes over unseen: the page shows it at its next opening, or reloads by itself while
     out of sight, but never once a door has been opened, so that nothing built is lost. */
  if (!('serviceWorker' in navigator)) return;
  if (new URL('./', location.href).pathname === '/') return;   // run on one's own computer (README): no copy, every change shows
  const sw = navigator.serviceWorker;
  let controlled = !!sw.controller, fresh = false;
  const turn = () => { if (fresh && document.hidden && idle()) location.reload(); };
  sw.addEventListener('controllerchange', () => { fresh = controlled; controlled = true; turn(); });
  document.addEventListener('visibilitychange', turn);
  const start = async () => {
    try {
      const reg = await sw.register('sw.js');
      const look = () => { if (!document.hidden) reg.update().catch(() => {}); };
      document.addEventListener('visibilitychange', look);
      setInterval(look, 5 * 60 * 1000);
    } catch (e) { /* the page works without it */ }
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
}
