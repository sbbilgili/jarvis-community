(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const names = new Map([
    ['smart-hub', 'Smart Hub'],
    ['shared-hub', 'İki istemcili Smart Hub'],
    ['displays', 'Dört cihaz']
  ]);
  const bundles = byId('bundles');
  if (!bundles) {
    // file:// sandboxes cannot read adjacent scripts. Never grant same-origin to work around it.
    document.querySelector('nav').hidden = true;
    byId('intro').querySelector('p').textContent =
      'Bu dosya bir kaynak şablonudur. Windows paketinde web/device-panel.html dosyasını aç. ' +
      'Kaynak koddan tek dosya üretmek için proje klasöründe node checks/build-pilot.mjs çalıştır.';
    return;
  }
  const pages = JSON.parse(bundles.textContent);
  const choices = [...document.querySelectorAll('[data-open]')];
  const stage = byId('stage');
  const close = byId('cancelTrial');
  let active = null;

  // History identifies only the exercise. Every visit creates a new opaque document.
  function discard() {
    stage.hidden = true;
    stage.replaceChildren();
    active = null;
  }

  function render(id, focus = false) {
    const previous = active;
    discard();
    if (document.hidden || !names.has(id)) id = null;
    document.body.classList.toggle('running', id !== null);
    byId('intro').hidden = !!id;
    byId('safety').hidden = !!id;
    close.hidden = !id;
    for (const button of choices) {
      button.setAttribute('aria-pressed', String(button.dataset.open === id));
    }
    document.title = (names.get(id) || 'Cihaz denemeleri') + ' · Jarvis Community';
    if (!id) {
      if (previous) byId('notice').textContent = 'Deneme kapandı. İzinler ve veriler temizlendi.';
      if (focus) choices.find(button => button.dataset.open === previous)?.focus();
      return;
    }

    const frame = document.createElement('iframe');
    frame.id = 'trial';
    frame.title = names.get(id) + ' · Yapay cihaz denemesi';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('allow', "microphone 'none'; camera 'none'; geolocation 'none'; display-capture 'none'; usb 'none'; serial 'none'; clipboard-read 'none'; clipboard-write 'none'");
    frame.referrerPolicy = 'no-referrer';
    const bytes = Uint8Array.from(atob(pages[id]), ch => ch.charCodeAt(0));
    frame.srcdoc = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    active = id;
    stage.hidden = false;
    stage.append(frame);
    if (focus) close.focus({preventScroll: true});
  }

  function navigate(id) {
    if (active === id) return;
    const route = '#' + (id || 'panel');
    // No form state, permissions, tokens or child snapshots in history.
    try {
      history.pushState(null, '', route);
    } catch {
      // An embedded viewer can restrict history even for local fragments.
      location.hash = route;
    }
    render(id, true);
  }
  function route() {
    const id = location.hash.slice(1);
    const next = names.has(id) ? id : null;
    if (next !== active) render(next);
  }
  function leave() {
    if (!active) return;
    render(null);
    try { history.replaceState(null, '', '#panel'); } catch { /* Re-entry still starts empty. */ }
  }

  for (const button of choices) button.addEventListener('click', event => {
    if (event.isTrusted && !document.hidden) navigate(button.dataset.open);
  });
  close.addEventListener('click', () => navigate(null));
  addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) navigate(null);
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
  });
  addEventListener('message', event => {
    const current = stage.firstElementChild;
    if (event.data === 'jarvis:close-trial' && event.origin === 'null' &&
        current && event.source && event.source === current.contentWindow) navigate(null);
  });
  addEventListener('popstate', route);
  addEventListener('hashchange', route);
  addEventListener('pagehide', leave);
  addEventListener('pageshow', event => { if (event.persisted) leave(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  route();
})();
