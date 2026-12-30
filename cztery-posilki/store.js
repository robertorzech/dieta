/* Zapis: każdy dokument {t: czas zmiany, v: dane} zawsze trafia do localStorage,
   a w artefakcie Claude także do bazy "db", więc jest wspólny dla telefonu i komputera.
   Przy różnicy wygrywa nowsza zmiana. */
const Store = (() => {
  const KEY = 'cztery-posilki:v1', COL = 'stan';
  let docs = {}, db = null, ready = false, onChange = () => {}, status = 'local';
  const busy = {}, timers = {};
  try { docs = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const local = () => { try { localStorage.setItem(KEY, JSON.stringify(docs)); } catch {} };
  const setStatus = s => { if (s !== status) { status = s; onChange(true); } };

  async function push(k) {
    if (!db || !ready) return;
    if (busy[k]) { busy[k] = 2; return; }
    busy[k] = 1;
    const sent = docs[k];
    try { await db.collection(COL).doc(k).set(JSON.parse(JSON.stringify(sent))); setStatus('sync'); }
    catch (e) { setStatus('error'); if (e?.code === 'unavailable') { clearTimeout(timers[k]); timers[k] = setTimeout(() => push(k), 8000 + Math.random() * 4000); } }
    const again = busy[k] === 2 || docs[k].t !== sent.t;
    busy[k] = 0;
    if (again) push(k);
  }
  function merge(incoming) {
    let ch = false;
    for (const [k, d] of Object.entries(incoming)) {
      if (!d || typeof d.t !== 'number' || !d.v || typeof d.v !== 'object') continue;
      if (!docs[k] || d.t > docs[k].t) { docs[k] = JSON.parse(JSON.stringify(d)); ch = true; }
    }
    if (ch) local();
    return ch;
  }
  async function connect() {
    if (!window.claude?.use) return;
    try { db = await window.claude.use('db'); } catch {}
    if (!db) return;
    db.collection(COL).onSnapshot(s => {
      const remote = {};
      s.docs.forEach(d => { remote[d.id] = d.data(); });
      const ch = merge(remote);
      if (!s.metadata.fromCache && !ready) {
        ready = true; setStatus('sync');
        for (const k in docs) if (!remote[k] || docs[k].t > remote[k].t) push(k);
      }
      if (ch) onChange(true);
    }, () => { ready = false; setStatus('error'); });
  }
  return {
    get: (k, def = {}) => docs[k]?.v ?? def,
    set(k, v) { docs[k] = { t: Date.now(), v }; local(); clearTimeout(timers[k]); timers[k] = setTimeout(() => push(k), 500); },
    keys: () => Object.keys(docs),
    export: () => JSON.stringify(docs),
    import(text) {
      const o = JSON.parse(text);
      if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0;
      const n = Object.values(o).filter(d => d && typeof d.t === 'number' && d.v).length;
      if (!n) throw 0;
      merge(o); Object.keys(o).forEach(k => docs[k] && push(k));
      return n;
    },
    connect, status: () => status, listen: f => { onChange = f; },
  };
})();
