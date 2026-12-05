// Injected by pages.yml: fixes for the iOS home screen app.
(() => {
  // iOS leaves the home screen app scrolled by the status bar height, which shifts every tap.
  const typing = () => document.activeElement?.matches('input, textarea, [contenteditable="true"]');
  const shifted = () => scrollY || visualViewport?.offsetTop;
  const unshift = () => {
    if (typing() || !shifted()) return;
    scrollTo(0, 0);
    if (!shifted()) return;
    // WebKit can ignore scrollTo on a page that cannot scroll: make it scrollable for one frame.
    const root = document.documentElement;
    const height = root.style.height;
    root.style.height = 'calc(100% + 1px)';
    scrollTo(0, 1);
    scrollTo(0, 0);
    requestAnimationFrame(() => { root.style.height = height; });
  };
  // The shift appears at no reliable moment, so keep checking.
  setInterval(unshift, 300);
  addEventListener('scroll', unshift, { passive: true });
  visualViewport?.addEventListener('scroll', unshift);

  // Temporary: numbers to locate the tap offset; remove once taps are confirmed on the iPhone.
  if (!navigator.standalone) return;
  const readout = document.createElement('div');
  readout.id = 'standalone-diagnostics';
  readout.style.cssText = 'position:fixed;left:4px;top:40%;z-index:99;pointer-events:none;font:10px monospace;color:#fff;background:#000c;padding:4px;white-space:pre';
  document.body.append(readout);
  setInterval(async () => {
    const view = document.querySelector('flutter-view')?.getBoundingClientRect();
    readout.textContent = [
      'version ' + (await caches.keys()).map((key) => key.slice(8, 15)).join(' '),
      'bar ' + document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.content,
      'screen ' + screen.height + ' inner ' + innerHeight + ' scroll ' + scrollY,
      'visual ' + visualViewport?.offsetTop + ' / ' + visualViewport?.height,
      'view ' + view?.top + ' / ' + view?.height,
    ].join('\n');
  }, 1000);
})();
