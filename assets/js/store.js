/* AO Desk — local-first state store (browser localStorage) */
(function () {
  const AO = window.AO;
  const U = AO.Utils;

  const COLLECTIONS = ['employees', 'dtr', 'leaves', 'benefitCases', 'agencyRequests', 'procurements', 'inventory', 'issuances', 'budgets', 'disbursements', 'submissions', 'tasks'];
  const META_DEFAULTS = {
    version: 1,
    onboarded: false,
    isSample: false,
    createdAt: '',
    updatedAt: '',
    schoolName: '',
    schoolId: '',
    division: '',
    district: '',
    aoName: '',
    aoTitle: 'Administrative Officer',
    schoolYear: '',
    liquidationDays: 30
  };

  function blankMeta(overrides) {
    const now = U.nowISO();
    return Object.assign({}, META_DEFAULTS, { createdAt: now, updatedAt: now }, overrides || {});
  }

  function blankState(overrides) {
    const state = { meta: blankMeta(overrides) };
    COLLECTIONS.forEach(function (name) { state[name] = []; });
    return state;
  }

  function normalize(raw) {
    const state = blankState();
    if (!raw || typeof raw !== 'object') return state;
    const meta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
    state.meta = Object.assign({}, META_DEFAULTS, meta);
    state.meta.liquidationDays = Math.max(1, U.int(state.meta.liquidationDays, 30));
    state.meta.version = 1;
    COLLECTIONS.forEach(function (name) {
      state[name] = Array.isArray(raw[name]) ? raw[name].filter(function (x) { return x && typeof x === 'object'; }) : [];
    });
    return state;
  }

  const Store = {
    state: null,
    collections: COLLECTIONS,
    blankMeta: blankMeta,
    blankState: blankState,
    normalize: normalize,

    load: function () {
      let raw = null;
      try {
        const stored = window.localStorage.getItem(AO.storageKey);
        if (stored) raw = JSON.parse(stored);
      } catch (err) {
        console.warn('AO Desk: could not read local data.', err);
      }
      this.state = raw ? normalize(raw) : blankState();
      return this.state;
    },

    save: function () {
      if (!this.state) return false;
      this.state.meta.updatedAt = U.nowISO();
      try {
        window.localStorage.setItem(AO.storageKey, JSON.stringify(this.state));
        return true;
      } catch (err) {
        console.warn('AO Desk: could not save local data.', err);
        if (typeof AO.onStorageError === 'function') AO.onStorageError(err);
        return false;
      }
    },

    sample: function (overrides) {
      this.state = normalize(AO.buildSampleState(overrides || {}));
      return this.state;
    },

    replace: function (raw) {
      this.state = normalize(raw);
      return this.state;
    },

    blank: function (overrides) {
      this.state = blankState(overrides);
      return this.state;
    },

    erase: function () {
      try { window.localStorage.removeItem(AO.storageKey); } catch (err) { /* ignore */ }
      this.state = blankState();
      return this.state;
    },

    exportText: function () {
      return JSON.stringify({
        app: 'AO Desk',
        version: AO.version,
        exportedAt: U.nowISO(),
        data: this.state
      }, null, 2);
    },

    parseImported: function (text) {
      let parsed;
      try { parsed = JSON.parse(text); } catch (err) { return { ok: false, error: 'That file is not valid JSON.' }; }
      const data = parsed && parsed.data && typeof parsed.data === 'object' ? parsed.data : parsed;
      if (!data || typeof data !== 'object' || !data.meta || typeof data.meta !== 'object') {
        return { ok: false, error: 'This does not look like an AO Desk backup file.' };
      }
      const hasCollection = COLLECTIONS.some(function (name) { return Array.isArray(data[name]); });
      if (!hasCollection) return { ok: false, error: 'The backup has no recognizable AO Desk records.' };
      return { ok: true, data: normalize(data) };
    }
  };

  AO.Store = Store;
})();
