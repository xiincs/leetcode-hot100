(function () {
  'use strict';

  var root = document.documentElement;
  var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var leaving = false;

  function replayEnter() {
    var shell = document.querySelector('.app, .site-shell');
    if (!shell) return;
    root.classList.remove('page-restored');
    void shell.offsetWidth;
    root.classList.add('page-restored');
    window.setTimeout(function () {
      root.classList.remove('page-restored');
    }, 600);
  }

  window.addEventListener('pageshow', function (event) {
    leaving = false;
    root.classList.remove('is-leaving');
    if (event.persisted) replayEnter();
  });

  if (reducedMotion) return;

  function isTransitionable(anchor, event) {
    if (!anchor || !anchor.href) return false;
    if (event.defaultPrevented) return false;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
    if (anchor.target && anchor.target !== '_self') return false;
    if (anchor.hasAttribute('download')) return false;

    var target;
    try {
      target = new URL(anchor.href, window.location.href);
    } catch (err) {
      return false;
    }

    if (target.protocol !== 'http:' && target.protocol !== 'https:' && target.protocol !== 'file:') return false;
    if (target.origin !== window.location.origin) return false;
    if (target.href === window.location.href) return false;
    if (target.hash && target.pathname === window.location.pathname && target.search === window.location.search) return false;

    return true;
  }

  document.addEventListener('click', function (event) {
    var anchor = event.target && event.target.closest ? event.target.closest('a') : null;
    if (!isTransitionable(anchor, event)) return;

    event.preventDefault();
    if (leaving) return;
    leaving = true;

    root.classList.add('is-leaving');
    var target = anchor.href;

    window.setTimeout(function () {
      window.location.href = target;
    }, 185);
  });
})();
