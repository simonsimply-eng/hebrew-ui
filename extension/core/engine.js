/*
 * Hebrew UI – DOM engine.
 * Rewrites text nodes and a few attributes IN PLACE. It never adds, removes or wraps
 * elements, so React (and other frameworks) keep working: when the app updates a text
 * node we simply see the change and translate it again.
 */
(function (root) {
  'use strict';

  var ATTRS = ['placeholder', 'title', 'aria-label', 'data-placeholder', 'alt'];
  var ATTR_SELECTOR = ATTRS.map(function (a) { return '[' + a + ']'; }).join(',');
  var BASE_SKIP = 'script,style,noscript,template,pre,code,kbd,samp,textarea,svg,math,' +
    '[contenteditable=""],[contenteditable="true"],[contenteditable="plaintext-only"],' +
    '[translate="no"],.notranslate,[data-hui-skip]';
  // dir=auto ignores text inside children that carry their own dir, so list items and
  // containers are left out on purpose: a list takes its direction from its own items.
  var BLOCKS = 'p,h1,h2,h3,h4,h5,h6,ul,ol,table';
  var LATIN = /[A-Za-z]/;
  var MAX_REWRITES = 6;       // if the app keeps undoing us on one node, leave that node alone
  var REWRITE_WINDOW = 3000;  // ms

  /**
   * config.content : selectors for user content (messages, chat titles) – never translated or logged
   * config.skip    : extra selectors to leave untouched
   */
  function createEngine(opts) {
    var doc = opts.document;
    var matcher = opts.matcher;
    var config = opts.config || {};
    var onMissing = opts.onMissing || function () {};
    var now = opts.now || function () { return Date.now(); };

    var content = (config.content || []).join(',');
    var skipSel = [BASE_SKIP].concat(config.skip || []).concat(content ? [content] : []).join(',');
    var attrSkipSel = ['pre,code'].concat(config.skip || []).concat(content ? [content] : []).join(',');
    var autoDirSel = content ? ':is(' + content + ') :is(' + BLOCKS + ')' : '';

    var textState = new WeakMap(); // text node -> { orig, he, n, t }
    var attrState = new WeakMap(); // element   -> { attr: { orig, he, n, t } }
    var seenMissing = new Set();
    var observer = null;
    var running = false;

    function report(text) {
      if (!matcher.isMissingCandidate(text)) return;
      var key = text.replace(/\s+/g, ' ').trim();
      if (seenMissing.has(key)) return;
      seenMissing.add(key);
      onMissing(key);
    }

    /** true when this node was rewritten too often in a short time (app is fighting us). */
    function throttled(st) {
      var t = now();
      if (!st.t || t - st.t > REWRITE_WINDOW) { st.t = t; st.n = 0; }
      st.n++;
      return st.n > MAX_REWRITES;
    }

    function translateText(node) {
      var val = node.nodeValue;
      if (!val || !LATIN.test(val)) return;
      var st = textState.get(node);
      if (st && st.he === val) return;         // our own write
      if (st && st.blocked) return;
      var he = matcher.translate(val);
      if (he === null) { if (st) textState.delete(node); report(val); return; }
      st = st || {};
      if (throttled(st)) { st.blocked = true; textState.set(node, st); return; }
      st.orig = val; st.he = he;
      textState.set(node, st);
      node.nodeValue = he;
    }

    function translateAttr(el, attr) {
      var val = el.getAttribute(attr);
      if (!val || !LATIN.test(val)) return;
      if (el.closest && el.closest(attrSkipSel)) return;
      var all = attrState.get(el);
      var st = all && all[attr];
      if (st && st.he === val) return;
      if (st && st.blocked) return;
      var he = matcher.translate(val);
      if (he === null) { if (st) delete all[attr]; report(val); return; }
      if (!all) { all = {}; attrState.set(el, all); }
      st = st || {};
      if (throttled(st)) { st.blocked = true; all[attr] = st; return; }
      st.orig = val; st.he = he;
      all[attr] = st;
      el.setAttribute(attr, he);
    }

    function applyAutoDir(el) {
      if (!autoDirSel) return;
      var list = [];
      if (el.matches && el.matches(autoDirSel)) list.push(el);
      if (el.querySelectorAll) Array.prototype.push.apply(list, el.querySelectorAll(autoDirSel));
      for (var i = 0; i < list.length; i++) {
        if (!list[i].hasAttribute('dir')) {
          list[i].setAttribute('dir', 'auto');
          list[i].setAttribute('data-hui-dir', '');
        }
      }
    }

    /** A content element holding plain text (a chat title, a one-line message): its own direction. */
    function leafDir(el) {
      if (!el || el.hasAttribute('dir') || el.querySelector(BLOCKS)) return;
      if (!el.textContent || !el.textContent.trim()) return;
      el.setAttribute('dir', 'auto');
      el.setAttribute('data-hui-dir', 'leaf');
    }

    function applyLeafDir(el) {
      if (!content) return;
      if (el.matches && el.matches(content)) leafDir(el);
      if (el.querySelectorAll) Array.prototype.forEach.call(el.querySelectorAll(content), leafDir);
    }

    function walkText(rootNode) {
      if (rootNode.nodeType === 3) {
        var p = rootNode.parentElement;
        if (p && !p.closest(skipSel)) translateText(rootNode);
        return;
      }
      if (rootNode.nodeType !== 1) return;
      if (rootNode.closest(skipSel)) return;
      var walker = doc.createTreeWalker(rootNode, 5 /* ELEMENT | TEXT */, {
        acceptNode: function (n) {
          if (n.nodeType === 1) return n.matches(skipSel) ? 2 /* REJECT */ : 3 /* SKIP */;
          return 1; /* ACCEPT */
        }
      });
      var nodes = [], n;
      while ((n = walker.nextNode())) nodes.push(n);
      for (var i = 0; i < nodes.length; i++) translateText(nodes[i]);
    }

    function walkAttrs(el) {
      if (el.nodeType !== 1) return;
      var list = el.matches(ATTR_SELECTOR) ? [el] : [];
      Array.prototype.push.apply(list, el.querySelectorAll(ATTR_SELECTOR));
      for (var i = 0; i < list.length; i++)
        for (var a = 0; a < ATTRS.length; a++)
          if (list[i].hasAttribute(ATTRS[a])) translateAttr(list[i], ATTRS[a]);
    }

    function processNode(node) {
      if (node.nodeType === 1) { applyAutoDir(node); applyLeafDir(node); walkAttrs(node); }
      walkText(node);
    }

    function onMutations(muts) {
      for (var i = 0; i < muts.length; i++) {
        var m = muts[i];
        if (m.type === 'childList') {
          if (content && m.target.nodeType === 1) leafDir(m.target.closest(content));
          for (var j = 0; j < m.addedNodes.length; j++) {
            if (m.addedNodes[j].isConnected) processNode(m.addedNodes[j]);
          }
        } else if (m.type === 'characterData') {
          walkText(m.target);
        } else if (m.type === 'attributes') {
          translateAttr(m.target, m.attributeName);
        }
      }
    }

    function start() {
      if (running || !doc.body) return;
      running = true;
      processNode(doc.body);
      var MO = opts.MutationObserver || root.MutationObserver;
      observer = new MO(onMutations);
      observer.observe(doc.body, {
        subtree: true, childList: true, characterData: true,
        attributes: true, attributeFilter: ATTRS
      });
    }

    /** Put every string back exactly as the site wrote it. */
    function stop() {
      if (!running) return;
      running = false;
      if (observer) { observer.disconnect(); observer = null; }
      var walker = doc.createTreeWalker(doc.body, 4 /* TEXT */);
      var n;
      while ((n = walker.nextNode())) {
        var st = textState.get(n);
        if (st && st.he === n.nodeValue) n.nodeValue = st.orig;
        textState.delete(n);
      }
      var els = doc.body.querySelectorAll(ATTR_SELECTOR);
      for (var i = 0; i < els.length; i++) {
        var all = attrState.get(els[i]);
        if (!all) continue;
        for (var attr in all) {
          if (all[attr].he === els[i].getAttribute(attr)) els[i].setAttribute(attr, all[attr].orig);
        }
        attrState.delete(els[i]);
      }
      var dirs = doc.body.querySelectorAll('[data-hui-dir]');
      for (var d = 0; d < dirs.length; d++) {
        dirs[d].removeAttribute('dir');
        dirs[d].removeAttribute('data-hui-dir');
      }
      seenMissing.clear();
    }

    return { start: start, stop: stop, isRunning: function () { return running; } };
  }

  root.HebrewUIEngine = { createEngine: createEngine, ATTRS: ATTRS };
})(typeof self !== 'undefined' ? self : this);
