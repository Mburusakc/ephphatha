/* Dashboard admin EPHPHATHA — vanilla JS, session par cookie HttpOnly. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var TYPES = { trial: 'Essai gratuit', notify: 'Notification', quote: 'Proposition', callback: 'Rappel' };
  var STATUSES = { new: 'Nouvelles', contacted: 'Contactées', closed: 'Clôturées' };
  var BAD_CREDS = 'Identifiant ou mot de passe incorrect.';
  var me = null;   // username connecté (via /api/admin/me)
  // Base de l'API : '/api' en same-origin, ou 'https://api.domaine.com/api' si le dashboard
  // est servi depuis un autre sous-domaine (voir window.EPH_API_BASE dans index.html).
  var API_BASE = String(window.EPH_API_BASE || '/api').replace(/\/+$/, '');

  function api(path, opts) {
    opts = opts || {};
    var noRedir = !!opts.noAuthRedirect;      // le login ne doit pas rediriger sur lui-même en cas de 401
    delete opts.noAuthRedirect;
    opts.credentials = 'include';             // 'include' : le cookie doit passer même en cross-sous-domaine
    opts.headers = Object.assign({ 'Accept': 'application/json' }, opts.headers || {});
    if (opts.body && typeof opts.body === 'string') opts.headers['Content-Type'] = 'application/json';
    return fetch(API_BASE + path, opts).then(function (r) {
      // réponse vide (204) ou non-JSON (erreur PHP en HTML) → ne pas planter sur r.json()
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          if (r.status === 401 && !noRedir) {
            // session perdue pendant qu'on est dans le dashboard → message explicite
            if (!$('#view-dash').hidden) showLogin('Session expirée, reconnectez-vous.'); else showLogin();
            throw new Error('unauthorized');
          }
          var e = new Error(j.error || 'http ' + r.status);
          e.status = r.status;
          throw e;
        }
        return j;
      });
    });
  }

  function showLogin(msg) {
    $('#view-login').hidden = false;
    $('#view-dash').hidden = true;
    var err = $('#login-err');
    if (typeof msg === 'string' && msg) { err.textContent = msg; err.hidden = false; }
    else { err.hidden = true; }
  }
  function showLoginError(msg) {
    var err = $('#login-err');
    err.textContent = msg;
    err.hidden = false;
  }
  function showDash() {
    $('#login-err').hidden = true;
    $('#view-login').hidden = true;
    $('#view-dash').hidden = false;
    load();
    if ($('#panel-users') && !$('#panel-users').hidden) loadUsers();
  }

  /* ================= onglets ================= */
  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (tab) {
    tab.addEventListener('click', function () {
      var name = tab.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
        var on = t === tab;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      $('#panel-requests').hidden = name !== 'requests';
      $('#panel-users').hidden = name !== 'users';
      if (name === 'users') loadUsers();
    });
  });

  /* ================= demandes ================= */
  function jparse(v) {
    if (!v) return '';
    try { var a = JSON.parse(v); return Array.isArray(a) ? a.join(', ') : String(a); } catch (e) { return String(v); }
  }
  function fmtDate(iso) {
    var d = new Date(iso);
    return isNaN(d) ? iso : d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function load() {
    var qs = new URLSearchParams();
    if ($('#f-type').value) qs.set('type', $('#f-type').value);
    if ($('#f-status').value) qs.set('status', $('#f-status').value);
    qs.set('limit', '200');
    api('/requests?' + qs).then(function (d) {
      $('#dash-count').textContent = (d.total || 0) + ' demande' + ((d.total || 0) > 1 ? 's' : '');
      var tb = $('#rows');
      if (!d.rows || !d.rows.length) { tb.innerHTML = '<tr><td colspan="7" class="empty">Aucune demande.</td></tr>'; return; }
      tb.innerHTML = d.rows.map(function (r) {
        var subj = [r.subject, jparse(r.languages), jparse(r.slots)].filter(Boolean).join(' · ');
        var opts = Object.keys(STATUSES).map(function (s) {
          return '<option value="' + s + '"' + (s === r.status ? ' selected' : '') + '>' + STATUSES[s] + '</option>';
        }).join('');
        return '<tr>' +
          '<td class="muted">' + esc(fmtDate(r.created_at)) + '</td>' +
          '<td>' + esc(TYPES[r.type] || r.type) + '</td>' +
          '<td>' + esc(r.name) + '</td>' +
          '<td>' + esc(r.phone) + (r.email ? '<br><span class="muted">' + esc(r.email) + '</span>' : '') + '</td>' +
          '<td>' + esc(subj || '—') + '</td>' +
          '<td><select class="st st--' + esc(r.status) + '" data-id="' + esc(r.id) + '">' + opts + '</select></td>' +
          '<td><button class="del" data-del="' + esc(r.id) + '" title="Supprimer">✕</button></td>' +
          '</tr>';
      }).join('');
    }).catch(function (e) {
      if (e && e.message === 'unauthorized') return;   // showLogin() a déjà été appelé
      $('#rows').innerHTML = '<tr><td colspan="7" class="empty">Erreur de chargement' + (e && e.message ? ' : ' + esc(e.message) : '') + '</td></tr>';
    });
  }

  /* ================= administrateurs ================= */
  function loadUsers() {
    api('/admin/users').then(function (d) {
      var tb = $('#user-rows');
      if (!d.rows || !d.rows.length) { tb.innerHTML = '<tr><td colspan="4" class="empty">Aucun administrateur.</td></tr>'; return; }
      tb.innerHTML = d.rows.map(function (u) {
        var self = me && u.username === me;
        return '<tr>' +
          '<td><strong>' + esc(u.username) + '</strong></td>' +
          '<td class="muted">' + esc(fmtDate(u.created_at)) + '</td>' +
          '<td>' + (self ? '<span class="badge badge--contacted">vous</span>' : '') + '</td>' +
          '<td>' + (self ? '' : '<button class="del" data-user-del="' + esc(u.id) + '" title="Supprimer">✕</button>') + '</td>' +
          '</tr>';
      }).join('');
    }).catch(function (e) {
      if (e && e.message === 'unauthorized') return;
      $('#user-rows').innerHTML = '<tr><td colspan="4" class="empty">Erreur de chargement' + (e && e.message ? ' : ' + esc(e.message) : '') + '</td></tr>';
    });
  }

  /* ---------- événements ---------- */
  $('#login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('#login-btn'), pw = $('#login-password').value, un = $('#login-username').value;
    btn.disabled = true;
    api('/admin/login', { method: 'POST', noAuthRedirect: true, body: JSON.stringify({ username: un, password: pw }) })
      .then(function (j) { me = j.username || un; showDash(); })
      .catch(function (err) {
        if (err.message === 'unauthorized') return;
        if (err.status === 401 || err.status === 403) showLoginError(BAD_CREDS);
        else if (err.status === 429 || err.message === 'too_many_requests') showLoginError('Trop de tentatives. Réessayez dans quelques minutes.');
        else showLoginError('Erreur : ' + (err.message || 'service indisponible'));
      })
      .then(function () { btn.disabled = false; $('#login-password').value = ''; });
  });

  $('#f-type').addEventListener('change', load);
  $('#f-status').addEventListener('change', load);
  $('#btn-refresh').addEventListener('click', function () {
    load();
    if (!$('#panel-users').hidden) loadUsers();
  });
  $('#btn-logout').addEventListener('click', function () {
    api('/admin/logout', { method: 'POST' })
      .catch(function () {})
      .then(function () { me = null; $('#rows').innerHTML = ''; $('#user-rows').innerHTML = ''; showLogin(); });
  });

  $('#rows').addEventListener('change', function (e) {
    var sel = e.target.closest('select[data-id]');
    if (!sel) return;
    api('/requests/' + sel.dataset.id, { method: 'PATCH', body: JSON.stringify({ status: sel.value }) })
      .catch(function () { load(); });
  });

  $('#rows').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-del]');
    if (!btn || !confirm('Supprimer définitivement cette demande ?')) return;
    api('/requests/' + btn.dataset.del, { method: 'DELETE' }).then(load).catch(load);
  });

  $('#user-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('#user-btn'), err = $('#user-err');
    err.hidden = true;
    btn.disabled = true;
    api('/admin/users', {
      method: 'POST',
      body: JSON.stringify({ username: $('#user-username').value.trim(), password: $('#user-password').value }),
    }).then(function () {
      $('#user-form').reset();
      loadUsers();
    }).catch(function (er) {
      err.textContent = er.status === 409 ? 'Cet identifiant est déjà pris.'
        : er.status === 400 ? (er.message || 'Données invalides.')
        : 'Erreur : ' + (er.message || 'service indisponible');
      err.hidden = false;
    }).then(function () { btn.disabled = false; });
  });

  $('#user-rows').addEventListener('click', function (e) {
    var btn = e.target.closest('[data-user-del]');
    if (!btn || !confirm('Supprimer ce compte administrateur ?')) return;
    api('/admin/users/' + btn.dataset.userDel, { method: 'DELETE' }).then(loadUsers).catch(loadUsers);
  });

  /* ---------- init : session déjà active ? ---------- */
  api('/admin/me')
    .then(function (j) {
      if (j && j.username) me = j.username;
      return api('/requests?limit=1');
    })
    .then(showDash)
    .catch(function (e) { showLogin(e && e.message === 'unauthorized' ? '' : 'Service indisponible, réessayez.'); });
})();
