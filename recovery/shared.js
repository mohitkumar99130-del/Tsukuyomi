"use strict";
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
const install = document.querySelector('#install-app');
if (install) {
  let offer;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    offer = event;
    install.hidden = false;
  });
  install.addEventListener('click', async () => {
    if (!offer) return;
    const current = offer;
    offer = null;
    install.hidden = true;
    try { await current.prompt(); } catch { /* Chrome menu remains available. */ }
  });
  window.addEventListener('appinstalled', () => { install.hidden = true; offer = null; });
}
