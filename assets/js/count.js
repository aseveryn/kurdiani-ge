/* What visitors do, for Google Analytics: who gets in touch, who starts a film, who opens a 3D view.
   Whether a visit counts at all is decided in the head, by ga_snippet() in build.py. */
(() => {
  const send = (name, more) => { if (window.gtag) gtag('event', name, more); };

  const contacts = [
    [/^tel:/, 'contact_phone'], [/^mailto:/, 'contact_email'],
    [/^https:\/\/(wa\.me|api\.whatsapp\.com)\//, 'contact_whatsapp'], [/^https:\/\/m\.me\//, 'contact_messenger'],
  ];
  addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href], button[data-flight], button[data-src]');
    if (!a) return;
    const to = a.dataset.flight || a.dataset.src || a.href;
    const hit = contacts.find(c => c[0].test(to));
    if (hit) send(hit[1]);
    else if (/(^|\/)(view|walk)\//.test(to)) send('open_3d');
  }, true);

  /* only films somebody started: the silent ones that play by themselves are muted. Once each, however often it is paused */
  const seen = new Set();
  const film = name => e => {
    const v = e.target;
    if (v.tagName !== 'VIDEO' || v.muted || seen.has(name + v.currentSrc)) return;
    seen.add(name + v.currentSrc);
    send(name, { film: v.currentSrc.split('/').pop().split('?')[0] });
  };
  document.addEventListener('play', film('film_start'), true);
  document.addEventListener('ended', film('film_end'), true);

  /* ?count=off leaves this browser out of the statistics, ?count=on brings it back; the head has stored it, here it is said */
  const u = new URL(location), q = u.searchParams.get('count');
  if (q !== 'off' && q !== 'on') return;
  const words = {
    off: { ka: 'ეს ბრაუზერი სტატისტიკაში აღარ ითვლება', ru: 'Этот браузер больше не попадает в статистику', en: 'This browser is no longer counted in the statistics' },
    on: { ka: 'ეს ბრაუზერი სტატისტიკაში ისევ ითვლება', ru: 'Этот браузер снова попадает в статистику', en: 'This browser is counted in the statistics again' },
  };
  const note = document.createElement('p');
  note.setAttribute('role', 'status');
  note.textContent = words[q][document.documentElement.lang] || words[q].en;
  note.style.cssText = 'position:fixed;z-index:9999;left:50%;bottom:24px;translate:-50% 0;margin:0;padding:14px 22px;max-width:calc(100vw - 40px);box-sizing:border-box;border-radius:14px;background:#2a2226;color:#f6f0ea;font:16px/1.4 Jost,"Noto Sans Georgian",sans-serif;text-align:center';
  document.body.append(note);
  setTimeout(() => note.remove(), 6000);
  u.searchParams.delete('count');
  history.replaceState(history.state, '', u);
})();
