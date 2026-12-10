/* Hebrew UI – settings shared by the content script, popup and settings page.
 * Everything lives in chrome.storage.local: on this computer only, never synced. */
(function (root) {
  'use strict';
  var DEFAULTS = {
    sites: {},          // { "claude.ai": true/false } – missing key = the site's default
    rtl: 'full',        // 'full' = mirror the layout | 'text' = right-align text only | 'off'
    font: true,         // Hebrew-readable font stack
    logMissing: true    // collect untranslated strings (kept locally)
  };
  var MAX_MISSING = 800;

  function getSettings() {
    return chrome.storage.local.get('settings').then(function (r) {
      var s = Object.assign({}, DEFAULTS, r.settings || {});
      s.sites = Object.assign({}, s.sites);
      return s;
    });
  }
  function saveSettings(patch) {
    return getSettings().then(function (s) {
      var next = Object.assign(s, patch);
      return chrome.storage.local.set({ settings: next }).then(function () { return next; });
    });
  }
  function isSiteOn(settings, site) {
    var v = settings.sites[site.id];
    return v === undefined ? site.defaultEnabled !== false : !!v;
  }
  function setSite(id, on) {
    return getSettings().then(function (s) {
      s.sites[id] = !!on;
      return chrome.storage.local.set({ settings: s });
    });
  }
  function getMap(key) {
    return chrome.storage.local.get(key).then(function (r) { return r[key] || {}; });
  }
  function addMissing(siteId, texts) {
    var key = 'missing:' + siteId;
    return getMap(key).then(function (map) {
      var size = Object.keys(map).length;
      texts.forEach(function (t) {
        if (map[t]) map[t]++;
        else if (size < MAX_MISSING) { map[t] = 1; size++; }
      });
      var o = {}; o[key] = map;
      return chrome.storage.local.set(o);
    });
  }
  function getSites() {
    return fetch(chrome.runtime.getURL('sites/sites.json')).then(function (r) { return r.json(); })
      .then(function (j) { return j.sites; });
  }

  root.HebrewUIStore = {
    DEFAULTS: DEFAULTS, getSettings: getSettings, saveSettings: saveSettings,
    isSiteOn: isSiteOn, setSite: setSite, getMap: getMap, addMissing: addMissing, getSites: getSites
  };
})(typeof self !== 'undefined' ? self : this);
