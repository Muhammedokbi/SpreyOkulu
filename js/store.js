// Kalıcı kayıt: çizimler IndexedDB'de, küçük tercihler localStorage'da. İkisi de yoksa site yine çalışır.
const Store = (() => {
  let dbp = null;
  const open = () => dbp ||= new Promise((ok, no) => { try { const r = indexedDB.open('sprey-okulu', 1); r.onupgradeneeded = () => r.result.createObjectStore('is', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
  const tx = (mode, f) => open().then(db => new Promise((ok, no) => { const t = db.transaction('is', mode), q = f(t.objectStore('is')); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }));
  return {
    put: o => tx('readwrite', s => s.put(o)), get: id => tx('readonly', s => s.get(id)), del: id => tx('readwrite', s => s.delete(id)),
    all: () => tx('readonly', s => s.getAll()).then(a => (a || []).sort((x, y) => y.t - x.t)).catch(() => []),
    pref(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem('sprey.' + k)); localStorage.setItem('sprey.' + k, JSON.stringify(v)); } catch { return null; } },
  };
})();
