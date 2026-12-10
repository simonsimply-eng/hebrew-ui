/* Hebrew UI – content script: wires settings + dictionary + engine for the current site. */
(function () {
  'use strict';
  if (window.top !== window) return;
  var Store = self.HebrewUIStore, Matcher = self.HebrewUIMatcher, Engine = self.HebrewUIEngine;
  var html = document.documentElement;
  var pack = null;       // { site, dict, css, keep }
  var engine = null;
  var styleEl = null;
  var saved = null;      // original <html dir/lang>
  var dirGuard = null;
  var pending = [];
  var flushTimer = null;

  function queueMissing(text) {
    pending.push(text);
    clearTimeout(flushTimer);
    flushTimer = setTimeout(function () {
      var batch = pending; pending = [];
      Store.addMissing(pack.site.id, batch).catch(function () {});
    }, 1500);
  }

  function whenBody(fn) {
    if (document.body) return fn();
    var mo = new MutationObserver(function () {
      if (document.body) { mo.disconnect(); fn(); }
    });
    mo.observe(html, { childList: true });
  }

  function setRtl(mode) {
    html.classList.toggle('hui-rtl-full', mode === 'full');
    html.classList.toggle('hui-rtl-text', mode === 'text');
    if (dirGuard) { dirGuard.disconnect(); dirGuard = null; }
    if (mode === 'full') {
      if (!saved) saved = { dir: html.getAttribute('dir'), lang: html.getAttribute('lang') };
      html.setAttribute('dir', 'rtl');
      html.setAttribute('lang', 'he');
      var resets = 0; // the app may re-render <html>; put dir back, but never loop forever
      dirGuard = new MutationObserver(function () {
        if (html.getAttribute('dir') !== 'rtl' && resets++ < 20) html.setAttribute('dir', 'rtl');
      });
      dirGuard.observe(html, { attributes: true, attributeFilter: ['dir'] });
    } else if (saved) {
      ['dir', 'lang'].forEach(function (a) {
        if (saved[a] === null) html.removeAttribute(a); else html.setAttribute(a, saved[a]);
      });
      saved = null;
    }
  }

  function setFont(on) {
    html.classList.toggle('hui-font', !!on);
    if (!on || !document.body) return;
    // Keep the site's own Latin font; only Hebrew letters come from our stack.
    html.style.removeProperty('--hui-base-font');
    html.classList.remove('hui-font');
    var base = getComputedStyle(document.body).fontFamily;
    html.classList.add('hui-font');
    if (base) html.style.setProperty('--hui-base-font', base);
  }

  function disable() {
    if (engine) { engine.stop(); engine = null; }
    setRtl('off');
    html.classList.remove('hui-on', 'hui-font');
    html.style.removeProperty('--hui-base-font');
    if (styleEl) { styleEl.remove(); styleEl = null; }
  }

  async function apply() {
    var settings = await Store.getSettings();
    disable();
    if (!Store.isSiteOn(settings, pack.site)) return;
    var user = await Store.getMap('user:' + pack.site.id);
    var dict = Object.assign({}, pack.dict, user); // your own translations win
    var matcher = Matcher.createMatcher(dict, { keep: pack.keep.concat(pack.site.keep || []) });

    html.classList.add('hui-on');
    setRtl(settings.rtl);
    if (pack.css) {
      styleEl = document.createElement('style');
      styleEl.setAttribute('data-hui', pack.site.id);
      styleEl.textContent = pack.css;
      (document.head || html).appendChild(styleEl);
    }
    whenBody(function () {
      setFont(settings.font);
      engine = Engine.createEngine({
        document: document, matcher: matcher, config: pack.site,
        onMissing: settings.logMissing ? queueMissing : null
      });
      engine.start();
    });
  }

  chrome.runtime.sendMessage({ type: 'hui:init', host: location.hostname }).then(function (res) {
    if (!res || !res.site) return;
    pack = res;
    apply();
    var timer = null;
    chrome.storage.onChanged.addListener(function (changes, area) {
      if (area !== 'local') return;
      if (!changes.settings && !changes['user:' + pack.site.id]) return;
      clearTimeout(timer);
      timer = setTimeout(apply, 50); // live: no page reload needed
    });
  }).catch(function () {});
})();
