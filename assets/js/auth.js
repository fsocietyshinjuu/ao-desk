/* AO Desk — local DepEd account gate (@deped.gov.ph sign-up / sign-in) */
(function () {
  const AO = window.AO;
  const U = AO.Utils;

  const ACCOUNT_KEY = 'aodesk.account.v1';
  const SESSION_KEY = 'aodesk.session.v1';
  const EMAIL_RE = /^[A-Za-z0-9._%+-]+@deped\.gov\.ph$/i;
  const MIN_PASSWORD = 8;

  let opts = {};
  let mode = 'signup';
  let busy = false;
  let formState = { name: '', email: '', error: '', invalid: '' };

  function esc(v) { return U.esc(v); }

  function readJSON(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch (err) { return null; }
  }

  function writeJSON(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); return true; } catch (err) { return false; }
  }

  function removeKey(key) {
    try { window.localStorage.removeItem(key); } catch (err) { /* ignore */ }
  }

  function account() {
    const a = readJSON(ACCOUNT_KEY);
    return a && a.email ? a : null;
  }

  function session() {
    const s = readJSON(SESSION_KEY);
    const a = account();
    if (!s || !a) return null;
    if (String(s.email || '').toLowerCase() !== String(a.email || '').toLowerCase()) return null;
    return s;
  }

  function isSignedIn() { return !!session(); }

  function randomSalt() {
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
    else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    return Array.from(bytes).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function fallbackHash(text) {
    /* FNV-style mix, used only when SubtleCrypto is unavailable (e.g. some file:// contexts) */
    let h1 = 0x811c9dc5, h2 = 0x01000193, h3 = 0x9e3779b9, h4 = 0x85ebca6b;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 ^ c, 2246822519) >>> 0;
      h3 = Math.imul(h3 ^ c, 3266489917) >>> 0;
      h4 = Math.imul(h4 ^ c, 668265263) >>> 0;
    }
    return [h1, h2, h3, h4].map(function (h) { return ('00000000' + h.toString(16)).slice(-8); }).join('');
  }

  async function hashPassword(password, salt) {
    const text = salt + ':' + password;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        const data = new TextEncoder().encode(text);
        const digest = await window.crypto.subtle.digest('SHA-256', data);
        return 'sha256:' + Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      } catch (err) { /* fall through to the local hash */ }
    }
    return 'local:' + fallbackHash(text);
  }

  function validEmail(email) {
    return EMAIL_RE.test(String(email || '').trim());
  }

  function field(opts2) {
    const o = opts2;
    const invalid = formState.invalid === o.name;
    return '<div class="field auth-field' + (invalid ? ' is-invalid' : '') + '">' +
      '<label class="field-label" for="auth-' + esc(o.name) + '">' + esc(o.label) + ' <em>*</em></label>' +
      '<div class="auth-input-wrap">' +
        '<input class="input" id="auth-' + esc(o.name) + '" name="' + esc(o.name) + '" type="' + esc(o.type || 'text') + '"' +
          ' value="' + esc(o.value || '') + '" placeholder="' + esc(o.placeholder || '') + '"' +
          ' autocomplete="' + esc(o.autocomplete || 'off') + '"' + (o.required ? ' required' : '') + '>' +
        (o.toggle ? '<button type="button" class="auth-pw-toggle" data-action="auth-pw-toggle" data-target="auth-' + esc(o.name) + '" aria-pressed="false">Show</button>' : '') +
      '</div>' +
      (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') +
    '</div>';
  }

  function brandHTML() {
    return '<aside class="auth-brand">' +
      '<div class="auth-brand-top">' +
        '<img src="assets/icons/icon.svg" alt="" width="46" height="46">' +
        '<div><strong>AO Desk</strong><span>Administrative Officer Workspace</span></div>' +
      '</div>' +
      '<div class="auth-brand-body">' +
        '<p class="auth-kicker">For DepEd Administrative Officers</p>' +
        '<h1>One calm desk for personnel, property, and finance.</h1>' +
        '<p class="auth-lead">201 files, DTRs, leave, benefits, procurement, inventory, MOOE, liquidation, and SDO reports — organized in one local-first workspace.</p>' +
        '<ul class="auth-points">' +
          '<li>' + AO.icon('lock', 17) + '<span><strong>Private by design.</strong> Records stay in this browser or on this device.</span></li>' +
          '<li>' + AO.icon('install', 17) + '<span><strong>Works offline.</strong> Install it as an app and keep working without the internet.</span></li>' +
          '<li>' + AO.icon('users', 17) + '<span><strong>Built for the AO workload.</strong> Personnel, property &amp; supply, and school finance side by side.</span></li>' +
        '</ul>' +
      '</div>' +
      '<p class="auth-brand-foot">Local-first · No server · No tracking</p>' +
    '</aside>';
  }

  function formHTML() {
    const a = account();
    const signup = mode === 'signup';
    const fields = signup
      ? field({ name: 'name', label: 'Full name', value: formState.name, placeholder: 'e.g. Ana Marie R. Dela Cruz', autocomplete: 'name', required: true }) +
        field({ name: 'email', label: 'DepEd email', type: 'email', value: formState.email, placeholder: 'name@deped.gov.ph', autocomplete: 'email', required: true, hint: 'Only @deped.gov.ph email addresses can sign up.' }) +
        field({ name: 'password', label: 'Password', type: 'password', autocomplete: 'new-password', required: true, toggle: true, hint: 'At least ' + MIN_PASSWORD + ' characters. Stored only on this device.' }) +
        field({ name: 'confirm', label: 'Confirm password', type: 'password', autocomplete: 'new-password', required: true })
      : field({ name: 'email', label: 'DepEd email', type: 'email', value: formState.email, placeholder: 'name@deped.gov.ph', autocomplete: 'username', required: true }) +
        field({ name: 'password', label: 'Password', type: 'password', autocomplete: 'current-password', required: true, toggle: true });

    return '<div class="auth-card">' +
      '<header class="auth-card-head">' +
        '<span class="auth-badge">' + AO.icon(signup ? 'shield' : 'lock', 14) + (signup ? 'DepEd account' : 'Welcome back') + '</span>' +
        '<h2>' + (signup ? 'Create your account' : 'Sign in to AO Desk') + '</h2>' +
        '<p>' + (signup
          ? 'Sign up with your <strong>@deped.gov.ph</strong> email address to open AO Desk.'
          : 'Use the DepEd account you created on this device.') + '</p>' +
      '</header>' +
      (a && !signup
        ? '<div class="auth-account-chip">' + AO.icon('users', 16) + '<span><strong>' + esc(a.name || 'AO Desk user') + '</strong><small>' + esc(a.email) + '</small></span></div>'
        : '') +
      (formState.error ? '<div class="auth-error" role="alert">' + AO.icon('alertCircle', 16) + '<span>' + esc(formState.error) + '</span></div>' : '') +
      '<form id="auth-form" class="auth-form" novalidate>' + fields +
        '<button type="submit" class="btn btn-primary btn-block auth-submit" data-action="auth-submit"' + (busy ? ' disabled' : '') + '>' +
          (busy ? (signup ? 'Creating account…' : 'Signing in…') : (signup ? 'Create account' : 'Sign in')) + AO.icon('arrowRight', 16) +
        '</button>' +
      '</form>' +
      '<div class="auth-alt">' +
        (signup
          ? 'Already have an account? <button type="button" class="link-btn" data-action="auth-mode" data-mode="signin">Sign in</button>'
          : (a ? 'Trouble signing in? <button type="button" class="link-btn" data-action="auth-reset">Reset local account</button>'
              : 'New here? <button type="button" class="link-btn" data-action="auth-mode" data-mode="signup">Create an account</button>')) +
      '</div>' +
      '<p class="auth-note">' + AO.icon('info', 14) + '<span>This account is stored only in this browser. No email is sent and nothing leaves this device.</span></p>' +
    '</div>';
  }

  function render() {
    let root = document.getElementById('auth-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'auth-root';
      document.body.appendChild(root);
    }
    document.documentElement.classList.add('auth-active');
    root.innerHTML = '<div class="auth-shell">' + brandHTML() + '<section class="auth-panel">' + formHTML() + '</section></div>';
    const form = document.getElementById('auth-form');
    if (form) {
      form.addEventListener('submit', function (e) { e.preventDefault(); submitAuth(); });
    }
    const focusEl = document.getElementById(formState.invalid ? 'auth-' + formState.invalid : (mode === 'signup' ? 'auth-name' : 'auth-email'));
    if (focusEl) { try { focusEl.focus({ preventScroll: false }); } catch (err) { focusEl.focus(); } }
  }

  function capture() {
    const form = document.getElementById('auth-form');
    if (!form) return;
    if (form.elements.name) formState.name = form.elements.name.value;
    if (form.elements.email) formState.email = form.elements.email.value;
  }

  async function submitAuth() {
    if (busy) return;
    const form = document.getElementById('auth-form');
    if (!form) return;
    const name = form.elements.name ? String(form.elements.name.value || '').trim() : '';
    const email = String(form.elements.email.value || '').trim().toLowerCase();
    const password = String(form.elements.password.value || '');
    const confirm = form.elements.confirm ? String(form.elements.confirm.value || '') : '';
    formState = { name: name, email: email, error: '', invalid: '' };

    function fail(fieldName, message) {
      formState.invalid = fieldName;
      formState.error = message;
      render();
    }

    if (mode === 'signup') {
      if (!name) return fail('name', 'Please enter your full name.');
      if (!email) return fail('email', 'Please enter your DepEd email address.');
      if (!validEmail(email)) return fail('email', 'Use your DepEd email address ending in @deped.gov.ph.');
      if (password.length < MIN_PASSWORD) return fail('password', 'Use at least ' + MIN_PASSWORD + ' characters for your password.');
      if (password !== confirm) return fail('confirm', 'The two passwords do not match.');
    } else {
      if (!email) return fail('email', 'Please enter your DepEd email address.');
      if (!validEmail(email)) return fail('email', 'Use your DepEd email address ending in @deped.gov.ph.');
      if (!password) return fail('password', 'Please enter your password.');
    }

    busy = true;
    const btn = document.querySelector('.auth-submit');
    if (btn) { btn.disabled = true; btn.textContent = mode === 'signup' ? 'Creating account…' : 'Signing in…'; }

    try {
      if (mode === 'signup') {
        const existing = account();
        if (existing && String(existing.email).toLowerCase() !== email) {
          throw new Error('Another DepEd account already exists on this device. Sign in with ' + existing.email + ' or reset it first.');
        }
        const salt = randomSalt();
        const hash = await hashPassword(password, salt);
        const acct = { version: 1, name: name, email: email, salt: salt, hash: hash, createdAt: new Date().toISOString() };
        if (!writeJSON(ACCOUNT_KEY, acct)) throw new Error('This browser could not save your account. Check that local storage is enabled.');
        writeJSON(SESSION_KEY, { email: email, at: new Date().toISOString() });
      } else {
        const acct = account();
        if (!acct) { mode = 'signup'; throw new Error('No account is stored on this device yet. Create one with your DepEd email.'); }
        const hash = await hashPassword(password, acct.salt || '');
        if (String(acct.email).toLowerCase() !== email || hash !== acct.hash) {
          throw new Error('Email or password is incorrect. Use the DepEd email and password you signed up with.');
        }
        writeJSON(SESSION_KEY, { email: acct.email, at: new Date().toISOString() });
      }
      busy = false;
      finish();
    } catch (err) {
      busy = false;
      formState.error = String(err && err.message ? err.message : err);
      render();
    }
  }

  function finish() {
    const root = document.getElementById('auth-root');
    if (root) root.remove();
    document.documentElement.classList.remove('auth-active');
    const acct = account();
    if (typeof opts.onAuthed === 'function') opts.onAuthed(acct);
  }

  function begin(o) {
    opts = o || {};
    mode = account() ? 'signin' : 'signup';
    if (isSignedIn()) { if (typeof opts.onAuthed === 'function') opts.onAuthed(account()); return; }
    render();
  }

  AO.Auth = {
    begin: begin,
    account: account,
    isSignedIn: isSignedIn,
    validEmail: validEmail,
    ACCOUNT_KEY: ACCOUNT_KEY,
    SESSION_KEY: SESSION_KEY
  };

  AO.actions['auth-mode'] = function (el) {
    capture();
    mode = el.dataset.mode === 'signin' ? 'signin' : 'signup';
    formState.error = '';
    formState.invalid = '';
    render();
  };

  AO.actions['auth-submit'] = function () { submitAuth(); };

  AO.actions['auth-pw-toggle'] = function (el) {
    const input = document.getElementById(el.dataset.target);
    if (!input) return;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    el.textContent = show ? 'Hide' : 'Show';
    el.setAttribute('aria-pressed', String(show));
    try { input.focus(); } catch (err) { /* ignore */ }
  };

  AO.actions['auth-reset'] = function () {
    AO.app.confirm({
      title: 'Reset local sign-in?', icon: 'refresh', tone: 'danger', confirmLabel: 'Reset account',
      message: 'This removes the AO Desk account stored in this browser so you can sign up again. Your workspace records are kept. Only do this if you cannot sign in.',
      onConfirm: function () {
        removeKey(ACCOUNT_KEY);
        removeKey(SESSION_KEY);
        mode = 'signup';
        formState = { name: '', email: formState.email, error: '', invalid: '' };
        render();
        AO.app.toast('Local account reset. Sign up again with your DepEd email.', 'info');
      }
    });
  };

  AO.actions['account-sign-out'] = function () {
    AO.app.confirm({
      title: 'Sign out of AO Desk?', icon: 'lock', tone: 'primary', confirmLabel: 'Sign out',
      message: 'Your workspace records stay on this device. Sign in again with your DepEd email and password to reopen them.',
      onConfirm: function () {
        removeKey(SESSION_KEY);
        window.location.reload();
      }
    });
  };
})();
