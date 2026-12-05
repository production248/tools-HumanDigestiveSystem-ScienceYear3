// A file URL is a local developer preview, never a production authorization
// result. HTTP(S) production always executes the official auth bootstrap.
(() => {
  const entry = document.currentScript.dataset.entry;
  if (location.protocol !== 'file:') {
    document.querySelector('link[rel="manifest"]').href = 'manifest.webmanifest';
    void import('./auth-localization.js');
    void import('./' + entry);
    return;
  }
  window.EdCloudOperationGuideReady = Promise.resolve(null);
  window.EdCloudCorrectCelebrationReady = Promise.resolve(null);
  window.EdCloudSharedComponentsReady = Promise.resolve(null);
  document.querySelector('#authGate')?.setAttribute('hidden', '');
  document.querySelector('.page-shell').hidden = false;
  const script = document.createElement('script');
  script.src = 'offline-preview.js';
  document.body.append(script);
})();
