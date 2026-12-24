// Pravidla kol a bodování. Chceš-li něco změnit (body, kdo pije), je to tady.
import { seskup, najdi, cislo } from './text.js';

export const KOLA = {
  sto: {
    nazev: '100 Čechů', soubor: 'sto-cechu.txt', cas: 20, vstup: 'text',
    pravidla: ['Napiš to, co podle tebe napíše nejvíc lidí tady.', 'Nejčastější odpověď bere 100 bodů, menší shoda míň.'],
    pijes: 'Neshodneš se s nikým? Piješ.',
  },
  krillion: {
    nazev: 'Krillion', soubor: 'krillion.txt', cas: 20, vstup: 'text',
    pravidla: ['Musí to být správně, ale co nejmíň časté.', 'Unikátní správná odpověď bere 100 bodů, s každou shodou míň.'],
    pijes: 'Máš to špatně, nebo jsi v nejčastější skupině (3 a víc lidí)? Piješ.',
  },
  pocitaci: {
    nazev: 'Počítací', soubor: 'pocitaci.txt', cas: 90, vstup: 'cislo',
    pravidla: ['Odhady jako na pohovoru. Bez googlu a bez kalkulačky.', 'Nejbližší tip bere 100, druhý 60, třetí 30. Přesný zásah +50.'],
    pijes: 'Jsi ze všech nejdál? Piješ.',
  },
  kviz: {
    nazev: 'Normální kvíz', soubor: 'kviz.txt', cas: 20, vstup: 'text',
    pravidla: ['Čistá fakta. Buď to víš, nebo ne.', 'Správná odpověď bere 100 bodů.'],
    pijes: 'Nevíš to a aspoň polovina lidí jo? Piješ.',
  },
  osobni: {
    nazev: 'Osobní otázky', soubor: null, cas: 20, vstup: 'text',
    pravidla: ['Otázky jste napsali vy. Autor té svojí neodpovídá.', 'Uhodneš? 100 bodů. Autor bere body za každého, kdo to ví, dohromady nejvýš asi 300. Když to ví všichni nebo nikdo, má nulu.'],
    pijes: 'Netrefíš se? Piješ. Neví to nikdo? Pije jen autor.',
  },
};
export const PORADI = ['sto', 'krillion', 'pocitaci', 'kviz', 'osobni'];

/** Krillion s nejvýš tolika možnostmi je „pro malou partu“: je velká šance, že se lidi potkají. */
const MALO_MOZNOSTI = 14;

const uznane = q => (q.odpovedi || []);

/**
 * Připraví automatické vyhodnocení, do kterého pak může hostitel sáhnout.
 * odpovedi: { pid: {v} }, hraci: [pid] kdo měl odpovídat (bez autora osobní otázky)
 */
export function vyhodnot(typ, q, odpovedi, hraci) {
  const plne = hraci.filter(p => String(odpovedi?.[p]?.v ?? '').trim() !== '').map(pid => ({ pid, v: String(odpovedi[pid].v).trim() }));
  const bez = hraci.filter(p => !plne.some(o => o.pid === p));

  if (typ === 'pocitaci') {
    const tipy = plne.map(o => ({ ...o, n: cislo(o.v) }));
    return {
      tipy: tipy.filter(t => t.n !== null).map(t => ({ ...t, rozdil: Math.abs(t.n - q.cislo) })).sort((a, b) => a.rozdil - b.rozdil),
      bez: [...bez, ...tipy.filter(t => t.n === null).map(t => t.pid)],
    };
  }
  if (typ === 'sto') return { skupiny: seskup(plne).map(g => ({ ...g, ok: true })), bez };

  // krillion, kvíz, osobní: nejdřív co sedí na uznané odpovědi, zbytek seskupit jako neuznané
  const podle = new Map(), zbytek = [];
  for (const o of plne) {
    const i = najdi(o.v, uznane(q));
    if (i < 0) { zbytek.push(o); continue; }
    if (!podle.has(i)) podle.set(i, { label: uznane(q)[i][0], ok: true, members: [] });
    podle.get(i).members.push(o);
  }
  const dobre = [...podle.values()].sort((a, b) => b.members.length - a.members.length);
  return { skupiny: [...dobre, ...seskup(zbytek).map(g => ({ ...g, ok: false }))], bez };
}

const KRILLION_BODY = [0, 100, 70, 50, 30];

/** Kolik bere autor osobní otázky za jednu správnou odpověď: 100, ve víc lidech míň, aby nejvíc šlo dostat zhruba 300 (nejvýš to může vědět o jednoho míň, než kolik lidí hádá). */
export const zaTrefu = hada => Math.min(100, Math.max(10, Math.round(300 / Math.max(1, hada - 1) / 10) * 10));

/** Vrátí { pid: {b: body, p: pije, proc: text} } */
export function oboduj(typ, r, autor) {
  const out = {};
  const dej = (pid, b, p, proc) => { out[pid] = { b, p: !!p, proc }; };
  for (const p of r.bez) dej(p, 0, true, 'Bez odpovědi');

  if (typ === 'pocitaci') {
    const max = r.tipy.at(-1)?.rozdil;
    r.tipy.forEach(t => {
      const poradi = r.tipy.filter(x => x.rozdil < t.rozdil).length;
      const presne = t.rozdil === 0;
      const posledni = r.tipy.length > 1 && t.rozdil === max && poradi > 0;
      dej(t.pid, ([100, 60, 30][poradi] ?? 0) + (presne ? 50 : 0), posledni,
        presne ? 'Přesný zásah!' : posledni ? 'Nejhorší tip' : `${poradi + 1}. nejbližší tip`);
    });
    return out;
  }

  const vel = r.skupiny.map(g => g.members.length);
  if (typ === 'sto') {
    const max = Math.max(0, ...vel);
    for (const g of r.skupiny) for (const m of g.members) {
      const n = g.members.length;
      if (n < 2) dej(m.pid, 0, true, 'Nikdo jiný to nenapsal');
      else if (n === max) dej(m.pid, 100, false, `Nejčastější odpověď (${n}×)`);
      else dej(m.pid, Math.round(60 * n / max / 10) * 10, false, `Shoda ${n} lidí`);
    }
    return out;
  }

  const spravne = r.skupiny.filter(g => g.ok), spatne = r.skupiny.filter(g => !g.ok);
  const nOk = spravne.reduce((s, g) => s + g.members.length, 0);
  const nVse = nOk + spatne.reduce((s, g) => s + g.members.length, 0) + r.bez.length;

  if (typ === 'krillion') {
    const max = Math.max(0, ...spravne.map(g => g.members.length));
    for (const g of spravne) for (const m of g.members) {
      const n = g.members.length;
      dej(m.pid, KRILLION_BODY[n] ?? 10, n >= 3 && n === max, n === 1 ? 'Unikát!' : `Napsalo to ${n} lidí`);
    }
    for (const g of spatne) for (const m of g.members) dej(m.pid, 0, true, 'Tohle neplatí');
    return out;
  }

  if (typ === 'kviz') {
    const pijou = nOk > 0 && nOk >= nVse / 2;
    for (const g of spravne) for (const m of g.members) dej(m.pid, 100, false, 'Správně');
    for (const g of spatne) for (const m of g.members) dej(m.pid, 0, pijou, 'Špatně');
    for (const p of r.bez) dej(p, 0, pijou, 'Bez odpovědi');
    return out;
  }

  if (typ === 'osobni') {
    for (const g of spravne) for (const m of g.members) dej(m.pid, 100, false, 'Trefa');
    for (const g of spatne) for (const m of g.members) dej(m.pid, 0, nOk > 0, 'Vedle');
    for (const p of r.bez) dej(p, 0, nOk > 0, 'Bez odpovědi');
    if (autor) {
      if (nOk === 0) dej(autor, 0, true, 'Nikdo to nevěděl');
      else if (nOk === nVse) dej(autor, 0, false, 'Věděli to všichni, moc lehké');
      else dej(autor, zaTrefu(nVse) * nOk, false, `Vědělo to ${nOk} z ${nVse}, za každého ${zaTrefu(nVse)}`);
    }
    return out;
  }
  return out;
}

/**
 * Soubor s otázkami: jedna otázka na řádek, # je komentář.
 *   sto-cechu:  Otázka?          (* na začátku = málo možností, hodí se pro malou partu)
 *   krillion:   Otázka? = odpověď / jiný zápis | odpověď | …
 *   pocitaci:   Otázka? = číslo | jednotka | vysvětlení
 *   kviz:       Otázka? = odpověď / jiný zápis | zajímavost
 */
export function nactiOtazky(typ, text) {
  const otazky = [], chyby = [];
  text.split(/\r?\n/).forEach((radek, i) => {
    const l = radek.trim();
    if (!l || l.startsWith('#')) return;
    const chyba = c => chyby.push(`${KOLA[typ].soubor}, řádek ${i + 1}: ${c}`);
    if (typ === 'sto') { const text = l.replace(/^\*\s*/, ''); return otazky.push({ id: norm32(text), text, mala: text !== l }); }
    const j = l.indexOf(' = ');
    if (j < 0) return chyba('chybí „ = “ mezi otázkou a odpovědí');
    const q = { id: norm32(l.slice(0, j)), text: l.slice(0, j).trim() };
    const casti = l.slice(j + 3).split('|').map(s => s.trim());
    const alts = s => s.split(' / ').map(x => x.trim()).filter(Boolean);
    if (typ === 'krillion') { q.odpovedi = casti.map(alts).filter(a => a.length); q.mala = q.odpovedi.length <= MALO_MOZNOSTI; }
    if (typ === 'kviz') { q.odpovedi = [alts(casti[0])]; q.info = casti[1] || ''; }
    if (typ === 'pocitaci') {
      q.cislo = cislo(casti[0]); q.jednotka = casti[1] || ''; q.info = casti[2] || '';
      if (q.cislo === null) return chyba(`„${casti[0]}“ není číslo`);
    }
    if (q.odpovedi && !q.odpovedi[0]?.length) return chyba('chybí odpověď');
    otazky.push(q);
  });
  return { otazky, chyby };
}

function norm32(s) { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); }

/** Náhodný výběr; přednost mají otázky, které se na tomhle počítači ještě nehrály. */
export function vylosuj(otazky, n, hrane = new Set()) {
  const mich = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return [...mich(otazky.filter(q => !hrane.has(q.id))), ...mich(otazky.filter(q => hrane.has(q.id)))].slice(0, n);
}
