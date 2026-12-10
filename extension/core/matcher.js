/*
 * Hebrew UI – matching logic (pure, no DOM, no browser APIs).
 * Loaded as a content script in the browser and required directly by the tests in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.HebrewUIMatcher = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /** Make two strings that look the same compare the same. */
  function normalize(s) {
    return String(s == null ? '' : s)
      .replace(/[​-‏‪-‮⁠-⁩﻿]/g, '') // zero-width + bidi marks
      .replace(/[  -  　]/g, ' ')               // exotic spaces
      .replace(/[‘’‚′]/g, "'")                      // curly single quotes
      .replace(/[“”„″]/g, '"')                      // curly double quotes
      .replace(/…/g, '...')                                        // ellipsis character
      .replace(/[–—]/g, '-')                                  // en/em dash
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  var PLACEHOLDER = /\{(\w+)\}/g;
  var TRAILING = /^(.*?)(\s*(?:\.\.\.|[:.!?]))$/;
  var HEBREW = /[֐-׿]/;

  /**
   * dict: { "English": "עברית", "{n} files": "{n} קבצים", "_anything": ignored }
   * options.keep: array of regex sources – strings that must stay in English (model names etc.)
   */
  function createMatcher(dict, options) {
    options = options || {};
    var exact = new Map();
    var lower = new Map();
    var patterns = [];

    Object.keys(dict || {}).forEach(function (key) {
      var he = dict[key];
      if (key.charAt(0) === '_' || typeof he !== 'string' || !he.trim()) return;
      var n = normalize(key);
      if (!n) return;
      if (PLACEHOLDER.test(n)) {
        PLACEHOLDER.lastIndex = 0;
        var names = [];
        var src = '^' + n.split(PLACEHOLDER).map(function (part, i) {
          if (i % 2) { names.push(part); return '(.+?)'; }
          return escapeRe(part);
        }).join('') + '$';
        patterns.push({ re: new RegExp(src, 'i'), names: names, he: he, weight: n.replace(PLACEHOLDER, '').length });
      } else {
        exact.set(n, he);
        lower.set(n.toLowerCase(), he);
      }
    });
    patterns.sort(function (a, b) { return b.weight - a.weight; }); // most specific first

    var keep = (options.keep || []).map(function (src) { return new RegExp(src, 'i'); });

    function lookup(n) {
      var hit = exact.get(n);
      if (hit !== undefined) return hit;
      return lower.get(n.toLowerCase());
    }

    function lookupLoose(n) {
      var hit = lookup(n);
      if (hit !== undefined) return hit;
      // "Save:" / "Loading..." when the dictionary only has "Save" / "Loading"
      var m = TRAILING.exec(n);
      if (m && m[1]) {
        hit = lookup(m[1]);
        if (hit !== undefined) return hit.replace(/\s*(?:\.\.\.|[:.!?])$/, '') + m[2];
      }
      // "Loading" when the dictionary only has "Loading..."
      var tails = ['...', '.', ':'];
      for (var i = 0; i < tails.length; i++) {
        hit = lookup(n + tails[i]);
        if (hit !== undefined) return hit.replace(/\s*(?:\.\.\.|[:.])$/, '');
      }
      return undefined;
    }

    function matchPattern(n) {
      for (var i = 0; i < patterns.length; i++) {
        var p = patterns[i];
        var m = p.re.exec(n);
        if (!m) continue;
        var values = {};
        for (var j = 0; j < p.names.length; j++) {
          var v = m[j + 1];
          var inner = lookup(v);            // a captured value may itself be translatable
          values[p.names[j]] = inner !== undefined ? inner : v;
        }
        return p.he.replace(PLACEHOLDER, function (all, name) {
          return Object.prototype.hasOwnProperty.call(values, name) ? values[name] : all;
        });
      }
      return undefined;
    }

    function isKept(n) {
      for (var i = 0; i < keep.length; i++) if (keep[i].test(n)) return true;
      return false;
    }

    /** Returns the Hebrew string (outer whitespace preserved) or null when unknown. */
    function translate(text) {
      if (typeof text !== 'string') return null;
      var n = normalize(text);
      if (!n || HEBREW.test(n) || isKept(n)) return null;
      var he = lookupLoose(n);
      if (he === undefined) he = matchPattern(n);
      if (he === undefined) return null;
      var lead = /^\s*/.exec(text)[0];
      var trail = /\s*$/.exec(text)[0];
      return lead + he + (lead.length === text.length ? '' : trail);
    }

    /**
     * Should an untranslated string go to the "missing translations" list?
     * Only short, human-looking English UI text – never code, paths, URLs or long prose.
     */
    function isMissingCandidate(text) {
      var n = normalize(text);
      if (n.length < 2 || n.length > 90) return false;
      if (HEBREW.test(n)) return false;
      if (!/[A-Za-z]{2}/.test(n)) return false;
      if (isKept(n)) return false;
      if (n.split(' ').length > 12) return false;
      if (/https?:|www\.|@[\w-]+\.|[\\{}<>=|`$#~^]|\(\)|::|\w\/\w|\w_\w|\.\w{2,4}$/.test(n)) return false; // technical
      if (!/\s/.test(n) && (/[a-z][A-Z]/.test(n) || /\d/.test(n) || /^[A-Z0-9-]{2,6}$/.test(n))) return false; // camelCase, v1.2, API
      if (translate(text) !== null) return false;
      return true;
    }

    return {
      translate: translate,
      isMissingCandidate: isMissingCandidate,
      size: exact.size + patterns.length
    };
  }

  return { normalize: normalize, createMatcher: createMatcher };
});
