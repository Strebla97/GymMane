// Injected by pages.yml: fixes for the iOS home screen app.
(() => {
  // iOS can leave the page scrolled after the keyboard closes, which shifts every tap.
  const typing = () => document.activeElement?.matches('input, textarea, [contenteditable="true"]');
  const unshift = () => { if (!typing() && (scrollX || scrollY)) scrollTo(0, 0); };
  const later = () => { setTimeout(unshift, 120); setTimeout(unshift, 500); };
  for (const name of ['focusout', 'pageshow', 'orientationchange']) addEventListener(name, later);
  visualViewport?.addEventListener('resize', later);

  // Temporary: numbers to locate the tap offset; remove once taps are confirmed on the iPhone.
  if (!navigator.standalone) return;
  const readout = document.createElement('div');
  readout.id = 'standalone-diagnostics';
  readout.style.cssText = 'position:fixed;left:4px;bottom:4px;z-index:99;pointer-events:none;font:10px monospace;color:#fff;background:#000c;padding:4px;white-space:pre';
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
