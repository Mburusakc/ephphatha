/* EPHPHATHA prototypes: language layer (FR | EN | PT). Plain ES5, no dependency, no network.

   The page is written in French. This script swaps every DISPLAYED French text for its English or Portuguese version,
   looked up in window.EPH_DICTIONARY (built from content/i18n.mjs):
     - every visit starts in the language of the visitor's phone / browser (fr, en or pt; any other language -> English);
     - there is no switch on the page: the language is the device's, nothing to tap;
     - a link ending in ?lang=en (or fr / pt) forces a language, for testing and sharing (kept for the current tab).
   A French text that is not in the dictionary stays in French; text typed by the visitor is never touched.
   Texts the page assembles itself ("Étape 1 sur 2", "Intérêt : …", "Français, Anglais") are handled by PATTERNS. */
(function () {
  'use strict';

  var LANGS = ['fr', 'en', 'pt'];
  var STORE_KEY = 'eph-lang';
  var ATTRS = ['placeholder', 'aria-label', 'alt', 'title'];       // + href of wa.me links (see processAttr)
  var SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, TITLE: 1 };
  var META_SELECTORS = ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]'];
  var dict = window.EPH_DICTIONARY || {};
  var lang = 'fr';

  /* ---------------------------------------------------------------- choice of the language */
  function storeGet() { try { return window.sessionStorage.getItem(STORE_KEY); } catch (e) { return null; } }
  function storeSet(v) { try { window.sessionStorage.setItem(STORE_KEY, v); } catch (e) { /* private mode */ } }
  function fromTag(tag) {
    var base = String(tag || '').toLowerCase().split(/[-_]/)[0];
    return LANGS.indexOf(base) >= 0 ? base : null;
  }
  function detect() {
    var q = /[?&]lang=([A-Za-z_-]+)/.exec(window.location.search);
    var fromQuery = q && fromTag(q[1]);
    if (fromQuery) { storeSet(fromQuery); return fromQuery; }
    var saved = fromTag(storeGet());
    if (saved) return saved;
    var list = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language];
    for (var i = 0; i < list.length; i++) { var l = fromTag(list[i]); if (l) return l; }
    return 'en';
  }

  /* ---------------------------------------------------------------- lookup */
  // same normalisation as content/i18n.mjs: spaces collapsed (narrow no-break space included), curly apostrophe flattened
  function key(s) { return String(s).replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/[’‘]/g, "'").trim(); }

  var FR_KEYS = {};      // every French text of the dictionary
  var REV = {};          // translated text -> French text: lets us recover the French of a text that code wrote back
  Object.keys(dict).forEach(function (code) {
    Object.keys(dict[code]).forEach(function (k) {
      FR_KEYS[k] = 1;
      var v = key(dict[code][k]);
      if (v !== k && REV[v] === undefined) REV[v] = k;
    });
  });

  function has(core, to) { return !!(dict[to] && dict[to][core] !== undefined); }
  function fill(template, args) { return template.replace(/\{(\d)\}/g, function (_, i) { return args[i - 1]; }); }
  function tpl(k, to, args) { var t = dict[to] && dict[to][k]; return t === undefined ? undefined : fill(t, args); }

  var LABELS = 'Intérêt|Programme|Langue\\(s\\)|Langue|Objectif|Niveau|Disponibilités|Nom|Contact|Téléphone|E-mail|Sujet';
  var TYPED_LABELS = { 'Nom': 1, 'Contact': 1, 'Téléphone': 1, 'E-mail': 1 };   // their value is what the visitor typed
  var PATTERNS = [
    [/^Étape (\d+) sur (\d+)$/, function (m, to) { return tpl('Étape {1} sur {2}', to, [m[1], m[2]]); }],
    // "Intérêt : Mentorship & Coaching", "Langue(s) : Français, Anglais" (summary rows, context line, WhatsApp lines);
    // the label is translated, a typed value ("Nom : Soir") is left exactly as written
    [new RegExp('^(' + LABELS + ') : ([\\s\\S]+)$'), function (m, to) {
      return has(m[1], to) ? tr(m[1], to) + ': ' + (TYPED_LABELS[m[1]] ? m[2] : tr(m[2], to)) : undefined;
    }],
    [/^Réserver un essai en (.+)$/, function (m, to) { return tpl('Réserver un essai en {1}', to, [tr(m[1], to)]); }],
    // "Anglais · English": the same word twice is shown once
    [/^(.+?) · (.+)$/, function (m, to) {
      var a = tr(m[1], to), b = tr(m[2], to);
      if (a === m[1] && b === m[2]) return undefined;
      return a === b ? a : a + ' · ' + b;
    }],
    // description of a language that is not open yet: its line + the fixed sentence
    [/^(.+?\.) (Bientôt disponible : laissez-nous votre contact pour être informé de l'ouverture\.)$/, function (m, to) {
      return tr(m[1], to) + ' ' + tr(m[2], to);
    }],
    [/^Bonjour EPHPHATHA, je souhaite en savoir plus sur : (.+)\.$/, function (m, to) { return tpl('Bonjour EPHPHATHA, je souhaite en savoir plus sur : {1}.', to, [tr(m[1], to)]); }],
    [/^Bonjour EPHPHATHA, je souhaite être informé\(e\) du lancement \((.+)\)\.$/, function (m, to) {
      return tpl('Bonjour EPHPHATHA, je souhaite être informé(e) du lancement ({1}).', to, [tr(m[1], to)]);
    }],
    // "Français, Anglais": only when every item is a known text
    [/^[^,]+(?:, [^,]+)+$/, function (m, to) {
      var parts = m[0].split(', '), out = [];
      for (var i = 0; i < parts.length; i++) { if (!has(key(parts[i]), to)) return undefined; out.push(dict[to][key(parts[i])]); }
      return out.join(', ');
    }],
  ];

  function tr(text, to) {
    if (to === 'fr' || !dict[to]) return text;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    if (!m[2]) return text;
    var core = key(m[2]), v = dict[to][core];
    if (v === undefined) {
      for (var i = 0; i < PATTERNS.length; i++) {
        var pm = PATTERNS[i][0].exec(core);
        if (pm) { v = PATTERNS[i][1](pm, to); if (v !== undefined) break; }
      }
    }
    return v === undefined ? text : m[1] + v + m[3];
  }
  function trPrefixed(text, to) {            // keeps a leading "[PROTOTYPE] " tag of the title if there is one
    var m = /^(\[PROTOTYPE\]\s*)?([\s\S]*)$/.exec(text);
    return (m[1] || '') + tr(m[2], to);
  }

  // French text behind a displayed text: itself when it is French (or unknown), else the French it was translated from
  function french(text) {
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(text);
    if (!m[2]) return text;
    var core = key(m[2]);
    if (FR_KEYS[core] || REV[core] === undefined) return text;
    return m[1] + REV[core] + m[3];
  }

  // wa.me links carry a prefilled message: translate it line by line
  function trWhatsApp(href, to) {
    var i = href.indexOf('?text=');
    if (i < 0) return href;
    var text;
    try { text = decodeURIComponent(href.slice(i + 6)); } catch (e) { return href; }
    var out = text.split('\n').map(function (line) { return tr(line, to); }).join('\n');
    return href.slice(0, i + 6) + encodeURIComponent(out);
  }

  /* ---------------------------------------------------------------- walking the page */
  var textState = new WeakMap();    // text node -> { orig: French text, out: text we wrote (or null) }
  var attrState = new WeakMap();    // element -> { attr: { orig, out } }
  var blockState = new WeakMap();   // [data-i18n-block] element -> { orig: French innerHTML, out }

  // [data-eph-skip]: left alone with everything inside; [data-i18n-block]: translated as ONE unit (its innerHTML),
  // so its children are skipped. attrsOnly: the element's own attributes are still handled.
  function skipped(el, attrsOnly) {
    for (var own = true; el && el.nodeType === 1; el = el.parentNode, own = false) {
      if (el.hasAttribute('data-eph-skip')) return true;
      if (el.hasAttribute('data-i18n-block') && !(own && attrsOnly)) return true;
      if (SKIP_TAGS[el.tagName] && !(own && attrsOnly && el.tagName === 'TEXTAREA')) return true;
    }
    return false;
  }

  function processText(n) {
    var cur = n.nodeValue;
    if (!cur || !cur.trim()) return;
    var st = textState.get(n);
    var orig = (st && st.out === cur) ? st.orig : french(cur);
    var t = tr(orig, lang);
    textState.set(n, { orig: orig, out: t === orig ? null : t });
    if (t !== cur) n.nodeValue = t;
  }

  function processAttr(el, a) {
    var cur = el.getAttribute(a);
    if (cur === null || !cur.trim()) return;
    var wa = a === 'href';
    if (wa && cur.indexOf('https://wa.me/') !== 0) return;
    var all = attrState.get(el);
    if (!all) { all = {}; attrState.set(el, all); }
    var st = all[a];
    var orig = (st && st.out === cur) ? st.orig : (wa ? cur : french(cur));
    var t = wa ? trWhatsApp(orig, lang) : tr(orig, lang);
    all[a] = { orig: orig, out: t === orig ? null : t };
    if (t !== cur) el.setAttribute(a, t);
  }

  function processBlock(el) {
    var cur = el.innerHTML;
    var st = blockState.get(el);
    var orig = (st && st.out === cur) ? st.orig : cur;
    var t = (lang !== 'fr' && has(key(orig), lang)) ? dict[lang][key(orig)] : orig;
    if (t !== cur) el.innerHTML = t;
    // remember what the browser actually serialised, not what we wrote (it may differ slightly)
    blockState.set(el, { orig: orig, out: t === orig ? null : el.innerHTML });
  }

  function walk(node) {
    if (node.nodeType === 3) { if (!skipped(node.parentNode)) processText(node); return; }
    if (node.nodeType !== 1 || skipped(node, true)) return;
    for (var i = 0; i < ATTRS.length; i++) processAttr(node, ATTRS[i]);
    if (node.tagName === 'A') processAttr(node, 'href');
    if (SKIP_TAGS[node.tagName]) return;
    if (node.hasAttribute('data-i18n-block')) { processBlock(node); return; }
    for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
  }

  var observer = new MutationObserver(function (records) {
    for (var i = 0; i < records.length; i++) {
      var r = records[i];
      if (r.type === 'childList') {
        for (var j = 0; j < r.addedNodes.length; j++) walk(r.addedNodes[j]);
      } else if (r.type === 'characterData') {
        if (!skipped(r.target.parentNode)) processText(r.target);
      } else if (r.type === 'attributes' && !skipped(r.target, true)) {
        processAttr(r.target, r.attributeName);
      }
    }
  });

  /* ---------------------------------------------------------------- title, description, switch buttons */
  var titleOrig = null, metaOrig = [];
  function applyMeta() {
    document.documentElement.setAttribute('lang', lang);
    if (titleOrig === null) titleOrig = document.title;
    document.title = trPrefixed(titleOrig, lang);
    if (!metaOrig.length) {
      META_SELECTORS.forEach(function (sel) {
        var el = document.querySelector(sel);
        if (el) metaOrig.push({ el: el, orig: el.getAttribute('content') || '' });
      });
    }
    metaOrig.forEach(function (m) { m.el.setAttribute('content', trPrefixed(m.orig, lang)); });
  }
  function setLang(code, remember) {
    if (LANGS.indexOf(code) < 0) return;
    lang = code;
    if (remember) {
      storeSet(code);
      try {
        var u = new URL(window.location.href);
        if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); window.history.replaceState(null, '', u.toString()); }
      } catch (e) { /* old browser */ }
    }
    applyMeta();
    if (document.body) walk(document.body);
  }

  window.EphI18n = {
    get lang() { return lang; },
    set: function (code) { setLang(code, true); },
    tr: function (text) { return tr(text, lang); },
    languages: LANGS.slice(),
  };

  /* ---------------------------------------------------------------- start (the script sits at the end of <body>) */
  lang = detect();
  observer.observe(document.documentElement, {
    childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['href']),
  });
  setLang(lang, false);
})();
