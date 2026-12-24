// Živá databáze: Firebase Realtime Database, nebo demo přes localStorage (jen záložky jednoho prohlížeče).
import { firebaseConfig } from './config.js';

const VERZE = '13.5.1';
const params = new URLSearchParams(location.search);
const emulator = location.hostname === 'localhost' && params.get('emu');   // jen pro testy

export const jeDemo = !emulator && (!firebaseConfig || params.has('demo'));

export async function otevriDb(koren) {
  return jeDemo ? demo(koren) : firebase(koren);
}

const cisty = v => v === undefined ? null : JSON.parse(JSON.stringify(v));

async function firebase(koren) {
  const cdn = m => import(`https://www.gstatic.com/firebasejs/${VERZE}/firebase-${m}.js`);
  const [{ initializeApp }, D] = await Promise.all([cdn('app'), cdn('database')]);
  const app = initializeApp(emulator ? { projectId: 'demo-kviz', databaseURL: 'https://demo-kviz-default-rtdb.firebaseio.com' } : firebaseConfig);
  const db = D.getDatabase(app);
  if (emulator) D.connectDatabaseEmulator(db, 'localhost', Number(emulator));
  const r = p => D.ref(db, p ? `${koren}/${p}` : koren);
  let posun = 0;
  D.onValue(D.ref(db, '.info/serverTimeOffset'), s => { posun = s.val() || 0; });
  return {
    now: () => Date.now() + posun,
    set: (p, v) => D.set(r(p), cisty(v)),
    remove: p => D.remove(r(p)),
    get: async p => (await D.get(r(p))).val(),
    on: (p, cb) => D.onValue(r(p), s => cb(s.val())),
    spojeni: cb => D.onValue(D.ref(db, '.info/connected'), s => cb(!!s.val())),
    pritomnost(p) {
      return D.onValue(D.ref(db, '.info/connected'), async s => {
        if (!s.val()) return;
        await D.onDisconnect(r(p)).set(false);
        D.set(r(p), true);
      });
    },
  };
}

function demo(koren) {
  const PRE = 'kviz-demo:';
  const cesta = p => PRE + (p ? `${koren}/${p}` : koren);
  const posluchaci = new Set();
  const klice = zacatek => Object.keys(localStorage).filter(k => k === zacatek || k.startsWith(zacatek + '/'));
  const cti = p => {
    const z = cesta(p); let out = null;
    for (const k of klice(z)) {
      const v = JSON.parse(localStorage.getItem(k));
      if (k === z) return v;
      out ??= {};
      const casti = k.slice(z.length + 1).split('/');
      let o = out;
      casti.forEach((c, i) => { o = i === casti.length - 1 ? (o[c] = v) : (o[c] ??= {}); });
    }
    return out;
  };
  const zapis = (z, v) => {
    if (v === null || v === undefined) return;
    if (typeof v === 'object' && !Array.isArray(v)) return Object.entries(v).forEach(([k, x]) => zapis(`${z}/${k}`, x));
    localStorage.setItem(z, JSON.stringify(v));
  };
  let ceka = false;
  const oznam = () => {
    if (ceka) return; ceka = true;
    setTimeout(() => { ceka = false; for (const l of [...posluchaci]) l(); }, 15);
  };
  addEventListener('storage', oznam);
  const set = async (p, v) => { klice(cesta(p)).forEach(k => localStorage.removeItem(k)); zapis(cesta(p), cisty(v)); oznam(); };
  return {
    now: () => Date.now(), set, remove: p => set(p, null), get: async p => cti(p),
    on(p, cb) {
      let posl;
      const l = () => { const v = cti(p), s = JSON.stringify(v); if (s !== posl) { posl = s; cb(v); } };
      posluchaci.add(l); setTimeout(l);
      return () => posluchaci.delete(l);
    },
    spojeni: cb => { cb(true); return () => {}; },
    pritomnost(p) { set(p, true); addEventListener('pagehide', () => set(p, false)); return () => {}; },
  };
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
