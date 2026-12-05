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
})();
