/* EPHPHATHA prototypes: shared behaviour. Plain ES5, no dependency, driven by data-attributes so that each
   visual skin only provides markup + CSS. Forms post to CFG.apiUrl when configured, else stay simulated. */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;
  var CFG = window.EPH_CONFIG || {};
  var reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function on(el, ev, fn, opts) { if (el) el.addEventListener(ev, fn, opts); }

  var FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type="hidden"]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  function focusables(container) {
    return $$(FOCUSABLE, container).filter(function (el) { return !el.closest('[hidden]') && el.getClientRects().length > 0; });
  }

  /* What the visitor picked so far (shared by the language chips, the service sheet and the forms). */
  // `subject` belongs to the trial dialog; `cbSubject` to the inline callback form, so closing one never changes the other.
  var state = { langs: [], service: '', subject: '', cbSubject: '' };

  /* Product analytics (PostHog). No-op until analytics.mjs injects window.posthog; never throws, never sends form data. */
  function track(name, props) {
    try { if (window.posthog && window.posthog.capture) window.posthog.capture(name, props || {}); } catch (e) { /* analytics must never break the page */ }
  }

  /* ================================================================== layers: mobile menu + sheets */
  var stack = [];   // open layers, last = top: { el, opener }

  function setLocked(locked) { root.classList.toggle('is-locked', locked); }

  function openLayer(el, opener) {
    if (!el || el.classList.contains('is-open')) return;
    stack.push({ el: el, opener: opener || doc.activeElement });
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    setLocked(true);
    if (el.id === 'menu') $$('[data-menu-toggle]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
    focusInto(el, $('[data-autofocus]', el) || $('[tabindex="-1"]', el) || focusables(el)[0], 12);
    track('layer_open', { layer: el.id });
  }

  /* Focus only lands on a visible element and a layer may need a frame or two to become visible, so retry briefly.
     Stops as soon as it took, the layer closed, or the visitor already moved focus inside it. */
  function focusInto(layerEl, target, tries) {
    window.setTimeout(function () {
      if (!target || !layerEl.classList.contains('is-open')) return;
      target.focus({ preventScroll: true });
      if (doc.activeElement !== target && !layerEl.contains(doc.activeElement) && tries > 0) focusInto(layerEl, target, tries - 1);
    }, 40);
  }

  function closeLayer(el) {
    var idx = -1, i;
    for (i = stack.length - 1; i >= 0; i--) if (!el || stack[i].el === el) { idx = i; break; }
    if (idx < 0) return null;
    var layer = stack.splice(idx, 1)[0];
    layer.el.classList.remove('is-open');
    layer.el.setAttribute('aria-hidden', 'true');
    if (!stack.length) setLocked(false);
    if (layer.el.id === 'menu') $$('[data-menu-toggle]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
    if (layer.el.id === 'service-sheet') state.service = '';
    if (layer.el.id === 'trial') state.subject = '';
    if (layer.opener && layer.opener.focus && doc.contains(layer.opener) && layer.opener.getClientRects().length) layer.opener.focus({ preventScroll: true });
    return layer;
  }

  function isOpen(id) { var el = doc.getElementById(id); return !!(el && el.classList.contains('is-open')); }

  on(doc, 'keydown', function (e) {
    var top = stack[stack.length - 1];
    if (!top) {
      if (e.key === 'Escape') { var d = $('.proto details[open]'); if (d) d.removeAttribute('open'); }
      return;
    }
    if (e.key === 'Escape') { e.preventDefault(); closeLayer(top.el); return; }
    if (e.key === 'Tab') {
      var f = focusables(top.el);
      if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1], inside = top.el.contains(doc.activeElement);
      if (e.shiftKey && (doc.activeElement === first || !inside)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (doc.activeElement === last || !inside)) { e.preventDefault(); first.focus(); }
    }
  });

  /* ================================================================== service sheet (content cloned from <template>) */
  function openService(id, opener) {
    var sheet = $('#service-sheet'), tpl = $('#svc-' + id);
    if (!sheet || !tpl) return;
    var body = $('[data-sheet-body]', sheet);
    body.innerHTML = '';
    body.appendChild(tpl.content.cloneNode(true));
    state.service = tpl.getAttribute('data-title') || '';
    var scroller = $('[data-sheet-scroll]', sheet);
    if (scroller) scroller.scrollTop = 0;
    openLayer(sheet, opener);
  }

  /* ================================================================== forms (trial dialog + inline callback) */
  var PHONE_RE = /^\+?\d{8,15}$/;
  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  function isPhone(v) { return PHONE_RE.test(String(v || '').replace(/[\s().\-]/g, '').replace(/^00/, '+')); }
  function isEmail(v) { return EMAIL_RE.test(String(v || '').trim()); }

  var RULES = {
    name: function (v) { return v.trim().length >= 2 ? '' : 'Indiquez votre nom (2 caractères minimum).'; },
    phone: function (v) { return isPhone(v) ? '' : 'Indiquez un numéro valide, par exemple +243 8xx xxx xxx.'; },
    contact: function (v) {
      if (!v.trim()) return 'Indiquez un téléphone ou une adresse e-mail.';
      return isPhone(v) || isEmail(v) ? '' : 'Ce n’est ni un numéro ni une adresse e-mail valide.';
    },
    email: function (v) { return !v.trim() || isEmail(v) ? '' : 'Cette adresse e-mail ne semble pas valide.'; },
  };

  // "Intérêt : Mentorship & Coaching" is stored with its label; the summary row already says "Intérêt".
  function interest(form) {
    var subject = form && form.getAttribute('data-form') === 'callback' ? state.cbSubject : state.subject;
    return String(subject || '').replace(/^Intérêt\s*:\s*/, '');
  }

  // Modes of the trial dialog: 'trial' (2 steps), 'notify' (launch alert) and 'quote' (proposal request) are single-step.
  function singleStep(mode) { return mode === 'notify' || mode === 'quote'; }

  function checkedValues(form, name) { return $$('[name="' + name + '"]:checked', form).map(function (i) { return i.value; }); }

  function setError(form, name, msg) {
    var out = $('[data-err="' + name + '"]', form);
    var inputs = $$('[name="' + name + '"]', form);
    inputs.forEach(function (i) {
      if (msg) { i.setAttribute('aria-invalid', 'true'); if (out && out.id) i.setAttribute('aria-describedby', out.id); }
      else i.removeAttribute('aria-invalid');
    });
    if (out) { out.textContent = msg || ''; out.hidden = !msg; }
    var box = inputs[0] && inputs[0].closest('[data-field]');
    if (box) box.classList.toggle('has-error', !!msg);
  }

  // Validates the visible fields of `scope`; focuses and returns false at the first problem.
  function validate(form, scope) {
    var firstBad = null;
    $$('[data-validate]', scope).forEach(function (input) {
      if (input.closest('[hidden]')) return;
      var msg = RULES[input.getAttribute('data-validate')](input.value);
      setError(form, input.name, msg);
      if (msg && !firstBad) firstBad = input;
    });
    $$('[data-group-required]', scope).forEach(function (grp) {
      if (grp.closest('[hidden]')) return;
      var name = grp.getAttribute('data-group-required');
      var ok = checkedValues(form, name).length > 0;
      setError(form, name, ok ? '' : (grp.getAttribute('data-group-msg') || 'Faites un choix.'));
      if (!ok && !firstBad) firstBad = $('[name="' + name + '"]', grp);
    });
    if (firstBad) firstBad.focus();
    return !firstBad;
  }

  function summaryRows(form, mode) {
    var rows = [];
    // `raw` rows hold what the visitor typed: the language layer must never translate them
    function add(label, value, raw) { if (value) rows.push([label, value, !!raw]); }
    var kind = form.getAttribute('data-form');
    if (mode === 'notify') add('Sujet', state.subject);
    else if (kind === 'callback') {
      add('Intérêt', interest(form));
      add('Langue(s)', state.langs.join(', '));
    } else {
      add('Intérêt', interest(form));
      if (mode !== 'quote') {   // a proposal request never shows the questions of step 1, whatever was pre-ticked there
        add('Langue(s)', checkedValues(form, 'langs').join(', '));
        add('Objectif', checkedValues(form, 'goal').join(', '));
        add('Niveau', checkedValues(form, 'level').join(', '));
        add('Disponibilités', checkedValues(form, 'slots').join(', '));
      }
    }
    var n = $('[name="name"]', form), p = $('[name="phone"]', form) || $('[name="contact"]', form), m = $('[name="email"]', form);
    add('Nom', n && n.value.trim(), true);
    add(p && p.name === 'contact' ? 'Contact' : 'Téléphone', p && p.value.trim(), true);
    add('E-mail', m && m.value.trim(), true);
    return rows;
  }

  function whatsappText(form, mode) {
    var kind = form.getAttribute('data-form');
    var head = mode === 'notify'
      ? 'Bonjour EPHPHATHA, je souhaite être informé(e) du lancement (' + (state.subject || 'vos nouveaux programmes') + ').'
      : mode === 'quote' ? 'Bonjour EPHPHATHA, je souhaite recevoir une proposition de formation.'
      : kind === 'callback' ? 'Bonjour EPHPHATHA, je souhaite être rappelé(e).' : 'Bonjour EPHPHATHA, je souhaite réserver un essai gratuit.';
    return head + '\n' + summaryRows(form, mode).map(function (r) { return r[0] + ' : ' + r[1]; }).join('\n');
  }

  function renderSuccess(form, mode) {
    track('form_success', { form: form.getAttribute('data-form'), mode: mode });
    var box = $('[data-success]', form);
    if (!box) return;
    var dl = $('[data-summary]', box);
    if (dl) {
      dl.innerHTML = '';
      summaryRows(form, mode).forEach(function (r) {
        var dt = doc.createElement('dt'), dd = doc.createElement('dd');
        dt.textContent = r[0]; dd.textContent = r[1];
        if (r[2]) dd.setAttribute('data-eph-skip', '');
        dl.appendChild(dt); dl.appendChild(dd);
      });
    }
    var nameInput = $('[name="name"]', form), first = $('[data-first-name]', box);
    if (first) first.textContent = nameInput ? nameInput.value.trim().split(/\s+/)[0] : '';
    var wa = $('[data-wa]', box);
    if (wa) wa.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(whatsappText(form, mode));
    // la phrase de confirmation dépend du mode : enregistrement réel (API) ou maquette simulée
    var real = !!CFG.apiUrl;
    var sim = $('[data-sim-text]', box), done = $('[data-real-text]', box);
    if (sim) sim.hidden = real;
    if (done) done.hidden = !real;
    $$('[data-success-hide]', form).forEach(function (el) { el.hidden = true; });
    box.hidden = false;
    var h = $('[data-success-title]', box);
    if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
  }

  function formMode(form) { return form.getAttribute('data-mode') || 'trial'; }

  /* Payload envoyé à l'API (POST /api/requests). `website` est le honeypot anti-spam. */
  function requestPayload(form, mode) {
    var kind = form.getAttribute('data-form');
    var val = function (n) { var i = $('[name="' + n + '"]', form); return i ? i.value.trim() : ''; };
    var subj = kind === 'callback' ? state.cbSubject : state.subject;
    return {
      type: kind === 'callback' ? 'callback' : mode,
      subject: subj || '',
      name: val('name'),
      phone: val('phone') || val('contact'),
      email: val('email'),
      languages: checkedValues(form, 'langs'),
      goal: checkedValues(form, 'goal')[0] || '',
      level: checkedValues(form, 'level')[0] || '',
      slots: checkedValues(form, 'slots'),
      website: val('website'),
    };
  }

  function submitRequest(payload) {
    return fetch(CFG.apiUrl.replace(/\/+$/, '') + '/requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(payload),
    }).then(function (r) {
      if (!r.ok) throw new Error('http ' + r.status);
      return r.json();
    });
  }

  function setMode(form, mode) {
    form.setAttribute('data-mode', mode);
    $$('[data-for]', form).forEach(function (el) { el.hidden = el.getAttribute('data-for').split(' ').indexOf(mode) < 0; });
    $$('[data-mode-text]', form).forEach(function (el) {
      var v = el.getAttribute('data-' + mode);
      if (v != null) el.textContent = v.replace('{subject}', state.subject);
    });
  }

  function showStep(form, n) {
    $$('[data-step]', form).forEach(function (s) { s.hidden = String(s.getAttribute('data-step')) !== String(n); });
    var total = singleStep(formMode(form)) ? 1 : 2;
    var bar = $('[data-progress-bar]', form);
    if (bar) bar.style.setProperty('--p', (n / total * 100) + '%');
    var label = $('[data-progress-label]', form);
    if (label) label.textContent = 'Étape ' + n + ' sur ' + total;
    var prog = $('[data-progress]', form);
    if (prog) prog.hidden = total === 1;
  }

  function resetForm(form) {
    form.reset();
    $$('[aria-invalid]', form).forEach(function (i) { i.removeAttribute('aria-invalid'); });
    $$('[data-err]', form).forEach(function (o) { o.hidden = true; o.textContent = ''; });
    $$('.has-error', form).forEach(function (o) { o.classList.remove('has-error'); });
    $$('[data-success-hide]', form).forEach(function (el) { el.hidden = false; });
    var s = $('[data-success]', form); if (s) s.hidden = true;
    var btn = $('[data-submit]', form);
    if (btn) { btn.disabled = false; btn.classList.remove('is-busy'); }
  }

  // Context line ("Intérêt : …") shown at the top of the form when the visitor came from a service or a language.
  function setContext(form, subject, mode) {
    var note = $('[data-context]', form);
    if (!note) return;
    note.textContent = subject || '';
    note.hidden = !subject;
  }

  function prepareTrial(form, opts) {
    var mode = opts.mode || 'trial';
    state.subject = opts.subject || '';
    resetForm(form);
    setMode(form, mode);
    showStep(form, singleStep(mode) ? 2 : 1);
    (opts.langs || []).forEach(function (l) { var i = $('input[name="langs"][value="' + l + '"]', form); if (i) i.checked = true; });
    setContext(form, state.subject, mode);
  }

  function initForm(form) {
    form.noValidate = true;
    var kind = form.getAttribute('data-form');
    if (kind === 'trial') { setMode(form, 'trial'); showStep(form, 1); }

    $$('[data-next]', form).forEach(function (b) {
      on(b, 'click', function () {
        if (!validate(form, b.closest('[data-step]'))) return;
        showStep(form, 2);
        var t = $('[data-step="2"] [data-step-title]', form);
        if (t) { t.setAttribute('tabindex', '-1'); t.focus(); }
      });
    });
    $$('[data-prev]', form).forEach(function (b) {
      on(b, 'click', function () {
        showStep(form, 1);
        var t = $('[data-step="1"] [data-step-title]', form);
        if (t) { t.setAttribute('tabindex', '-1'); t.focus(); }
      });
    });
    $$('[data-reset]', form).forEach(function (b) {
      on(b, 'click', function () {
        if (kind === 'trial') prepareTrial(form, { mode: formMode(form), subject: state.subject, langs: state.langs });
        else { resetForm(form); setContext(form, state.cbSubject, formMode(form)); }
        var t = $('[data-autofocus]', form) || $('[name="name"]', form);
        if (t) t.focus();
      });
    });

    // an error disappears as soon as the visitor fixes the field
    on(form, 'input', function (e) {
      var input = e.target, rule = input.getAttribute && input.getAttribute('data-validate');
      if (rule && input.name && RULES[rule](input.value) === '') setError(form, input.name, '');
    });
    on(form, 'change', function (e) {
      var n = e.target.name, out = n && $('[data-err="' + n + '"]', form);
      if (out && !out.hidden && checkedValues(form, n).length) setError(form, n, '');
    });

    on(form, 'submit', function (e) {
      e.preventDefault();
      var mode = formMode(form);
      if (kind === 'trial' && !validate(form, $('[data-step="1"]', form))) { showStep(form, 1); return; }
      if (!validate(form, kind === 'trial' ? $('[data-step="2"]', form) : form)) return;
      var btn = $('[data-submit]', form), label = btn.querySelector('[data-label]'), old = label ? label.textContent : '';
      var errOut = $('[data-submit-err]', form);
      if (errOut) { errOut.hidden = true; errOut.textContent = ''; }
      btn.disabled = true; btn.classList.add('is-busy');
      if (label) label.textContent = 'Envoi…';

      function done(ok) {
        if (label) label.textContent = old;
        btn.classList.remove('is-busy'); btn.disabled = false;
        if (ok) { renderSuccess(form, mode); return; }
        track('form_error', { form: kind, mode: mode });
        if (errOut) { errOut.textContent = 'L’envoi a échoué. Réessayez ou écrivez-nous sur WhatsApp.'; errOut.hidden = false; }
      }

      if (!CFG.apiUrl) {                       // API non configurée : maquette simulée
        window.setTimeout(function () { done(true); }, reduceMotion ? 50 : 850);
        return;
      }
      submitRequest(requestPayload(form, mode)).then(function () { done(true); }, function () { done(false); });
    });
  }

  /* ================================================================== accordions (FAQ, steps) */
  function initAccordions() {
    $$('[data-acc]').forEach(function (acc) {
      var single = acc.hasAttribute('data-single');
      var items = $$('[data-acc-item]', acc);
      function setOpen(item, open) {
        item.classList.toggle('is-open', open);
        var btn = $('[data-acc-btn]', item), panel = $('[data-acc-panel]', item);
        if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (panel) panel.setAttribute('aria-hidden', open ? 'false' : 'true');
      }
      items.forEach(function (item) {
        setOpen(item, item.classList.contains('is-open'));
        on($('[data-acc-btn]', item), 'click', function () {
          var open = !item.classList.contains('is-open');
          if (single && !open && acc.hasAttribute('data-keep-one')) return;
          if (single && open) items.forEach(function (o) { if (o !== item) setOpen(o, false); });
          setOpen(item, open);
        });
      });
    });
  }

  /* ================================================================== language chips */
  function initLanguages() {
    $$('[data-lang-group]').forEach(function (group) {
      var info = $(group.getAttribute('data-info'));
      var buttons = $$('[data-lang]', group);
      // A skin whose info link scrolls to an inline form (data-scroll-focus) still needs the notify dialog for a
      // language that is not open yet: the inline form is a callback request, not a launch alert.
      var firstAct = info && $('[data-info-action]', info);
      var focusSel = firstAct ? firstAct.getAttribute('data-scroll-focus') : null;

      function describe(btn) {
        if (!info) return;
        var soon = btn.hasAttribute('data-soon'), lang = btn.getAttribute('data-lang'), native = btn.getAttribute('data-native');
        var title = $('[data-info-title]', info), line = $('[data-info-line]', info), act = $('[data-info-action]', info);
        if (title) title.textContent = native && native !== lang ? lang + ' · ' + native : lang;
        if (line) line.textContent = btn.getAttribute('data-line') + (soon ? ' Bientôt disponible : laissez-nous votre contact pour être informé de l’ouverture.' : '');
        if (act) {
          act.setAttribute('data-mode', soon ? 'notify' : 'trial');
          act.setAttribute('data-subject', soon ? 'Langue : ' + lang : '');
          act.setAttribute('data-lang-pick', soon ? '' : lang);
          if (focusSel) {
            if (soon) { act.removeAttribute('data-scroll-focus'); act.setAttribute('data-open', 'trial'); act.setAttribute('aria-haspopup', 'dialog'); }
            else { act.setAttribute('data-scroll-focus', focusSel); act.removeAttribute('data-open'); act.removeAttribute('aria-haspopup'); }
          }
          var lab = $('[data-info-action-label]', act) || act;
          lab.textContent = soon ? 'Être informé(e) du lancement' : 'Réserver un essai en ' + lang.toLowerCase();
        }
        info.classList.add('has-pick');
      }

      buttons.forEach(function (btn) {
        on(btn, 'click', function () {
          var soon = btn.hasAttribute('data-soon');
          var multi = group.hasAttribute('data-multi');
          if (soon) {
            buttons.forEach(function (o) { if (o.hasAttribute('data-soon')) o.setAttribute('aria-pressed', o === btn ? 'true' : 'false'); });
          } else {
            var wasOn = btn.getAttribute('aria-pressed') === 'true';
            if (!multi) buttons.forEach(function (o) { if (!o.hasAttribute('data-soon')) o.setAttribute('aria-pressed', 'false'); });
            btn.setAttribute('aria-pressed', multi && wasOn ? 'false' : 'true');
            // a language pick replaces any "soon" pick
            buttons.forEach(function (o) { if (o.hasAttribute('data-soon')) o.setAttribute('aria-pressed', 'false'); });
          }
          state.langs = buttons.filter(function (o) { return !o.hasAttribute('data-soon') && o.getAttribute('aria-pressed') === 'true'; })
            .map(function (o) { return o.getAttribute('data-lang'); });
          describe(btn);
          doc.dispatchEvent(new CustomEvent('eph-langs'));
        });
      });
    });

    doc.addEventListener('eph-langs', function () {
      $$('[data-langs-mirror]').forEach(function (el) {
        el.textContent = state.langs.length ? state.langs.join(', ') : 'à préciser';
        var wrap = el.closest('[data-langs-wrap]');
        if (wrap) wrap.classList.toggle('has-langs', state.langs.length > 0);
      });
    });
  }

  /* ================================================================== "show all" toggle on a list (data-toggle-list) */
  function initListToggles() {
    $$('[data-toggle-list]').forEach(function (btn) {
      var list = $(btn.getAttribute('data-toggle-list'));
      if (!list) return;
      var label = $('[data-label]', btn);
      on(btn, 'click', function () {
        var open = !list.classList.contains('is-expanded');
        list.classList.toggle('is-expanded', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (label) label.textContent = btn.getAttribute(open ? 'data-less' : 'data-more') || label.textContent;
      });
    });
  }

  /* ================================================================== header, scrollspy, reveal */
  function initHeader() {
    var hdr = $('[data-header]');
    if (hdr) {
      var ticking = false;
      var update = function () { hdr.classList.toggle('is-stuck', window.scrollY > 8); ticking = false; };
      on(window, 'scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }, { passive: true });
      update();
    }
    var links = $$('[data-spy]');
    if (links.length && 'IntersectionObserver' in window) {
      var map = {}, current = null;
      links.forEach(function (a) { var id = a.getAttribute('href').slice(1); if (id) map[id] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) current = en.target.id; });
        links.forEach(function (a) { if (map[current] === a) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
      Object.keys(map).forEach(function (id) { var s = doc.getElementById(id); if (s) io.observe(s); });
    }
  }

  function initReveal() {
    var els = $$('[data-reveal]');
    if (!els.length || !('IntersectionObserver' in window) || reduceMotion) return;
    root.classList.add('js-reveal');
    var reported = false;
    var io = new IntersectionObserver(function (entries) {
      reported = true;
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    els.forEach(function (el) {
      var d = el.getAttribute('data-reveal');
      if (d) el.style.setProperty('--d', d + 'ms');
      io.observe(el);
    });
    // never leave content hidden if the observer never reports (it normally reports once, straight away): only then
    // reveal everything, so a slow reader still gets the animation on the blocks further down
    window.setTimeout(function () { if (!reported) els.forEach(function (el) { el.classList.add('is-in'); }); }, 3000);
  }

  /* ================================================================== click delegation */
  function closeMenuIfOpen() { return isOpen('menu') ? closeLayer($('#menu')) : null; }

  on(doc, 'click', function (e) {
    var t = e.target;

    var wa = t.closest('a[href*="wa.me/"]');
    if (wa) track('whatsapp_click', { area: wa.closest('#menu') ? 'menu' : wa.closest('#service-sheet') ? 'sheet' : wa.closest('#trial') ? 'trial' : 'page' });

    if (t.closest('[data-menu-toggle]')) {
      var toggle = t.closest('[data-menu-toggle]'), menu = $('#menu');
      if (menu.classList.contains('is-open')) closeLayer(menu); else openLayer(menu, toggle);
      return;
    }

    var svc = t.closest('[data-service-open]');
    if (svc) { e.preventDefault(); openService(svc.getAttribute('data-service-open'), svc); return; }

    var trig = t.closest('[data-open="trial"]');
    if (trig) {
      e.preventDefault();
      var sheet = $('#trial'), form = $('form[data-form="trial"]', sheet);
      var mode = trig.getAttribute('data-mode') || 'trial';
      var pick = trig.getAttribute('data-lang-pick');
      var subject = trig.getAttribute('data-subject') || '';
      var returnTo = trig;
      if (isOpen('service-sheet')) {                       // came from a service sheet
        if (!subject && mode === 'trial' && state.service) subject = 'Intérêt : ' + state.service;
        var l = closeLayer($('#service-sheet')); if (l) returnTo = l.opener;
      }
      if (trig.closest('#menu')) { closeMenuIfOpen(); returnTo = $('[data-menu-toggle]'); }
      prepareTrial(form, { mode: mode, subject: subject, langs: pick ? [pick] : state.langs });
      openLayer(sheet, returnTo);
      return;
    }

    var go = t.closest('[data-scroll-focus]');
    if (go) {
      var target = $(go.getAttribute('data-scroll-focus'));
      if (!target) return;
      e.preventDefault();
      var wasMenu = !!closeMenuIfOpen();
      var subj = go.getAttribute('data-subject') || '';
      if (isOpen('service-sheet')) {
        if (!subj && state.service) subj = 'Intérêt : ' + state.service;
        closeLayer($('#service-sheet'));
      }
      var cb = $('form[data-form="callback"]');
      if (cb) {
        state.cbSubject = subj;
        var hadSuccess = $('[data-success]', cb) && !$('[data-success]', cb).hidden;
        if (hadSuccess) resetForm(cb);
        setContext(cb, subj, formMode(cb));
      }
      var delay = wasMenu ? 60 : 0;
      window.setTimeout(function () {
        target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
        window.setTimeout(function () { var i = $('input:not([type=hidden])', target) || $('button, a[href]', target); if (i) i.focus({ preventScroll: true }); }, reduceMotion ? 0 : 600);
      }, delay);
      return;
    }

    var a = t.closest('a[href^="#"]');
    if (a && a.closest('#menu')) closeMenuIfOpen();

    var close = t.closest('[data-close]');
    if (close) closeLayer(close.closest('[data-layer]'));
  });

  /* ================================================================== init */
  function init() {
    $$('[data-layer]').forEach(function (l) { l.setAttribute('aria-hidden', 'true'); });
    $$('form[data-form]').forEach(initForm);
    initAccordions();
    initLanguages();
    initListToggles();
    initHeader();
    initReveal();
    if (window.matchMedia) {          // leave the mobile menu when the layout switches to desktop
      var mq = window.matchMedia('(min-width: 960px)');
      var fn = function (ev) { if (ev.matches) closeMenuIfOpen(); };
      if (mq.addEventListener) mq.addEventListener('change', fn); else if (mq.addListener) mq.addListener(fn);
    }
    window.EPH = { state: state, stack: stack };
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init); else init();
})();
