// Televize / notebook: vede hru, hlídá čas, vyhodnocuje. Hostitel tu slučuje a uznává odpovědi.
import { otevriDb, esc, jeDemo } from './db.js';
import { KOLA, PORADI, vyhodnot, oboduj, nactiOtazky, vylosuj } from './pravidla.js';
import { fmt } from './text.js';
import { hudba, jeZapnuta, prepniHudbu } from './hudba.js';
import { OTAZKOVE } from './kapela.js';
import { zvuk } from './zvuky.js';
import qrcode from '../lib/qrcode.mjs';

const app = document.getElementById('app');
const REZERVA = 1500;            // ms navíc na doručení odpovědí odeslaných na poslední chvíli
const ROZMYSLENI = 3000;         // ms na změnu odpovědi, když už mají všichni odesláno
const nacti = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } };
const VYCHOZI = { ...Object.fromEntries(PORADI.map(t => [t, { n: 5, cas: KOLA[t].cas }])), osobni: { n: 1, cas: 20 } };

let hra = nacti('kviz-tv', null), db;
let hraci = {}, osobni = {}, odpovedi = {}, zasoba = {}, chyby = [];
let odhlas = null, vybrana = null, zavre = null, zavreV = null, posledniSekunda = null, znelo = null, odbito = false, pripraveno = false;
const hrane = new Set(nacti('kviz-hrane', []));

start().catch(e => {
  console.error(e);
  app.innerHTML = `<div class="stred"><h1>Nejde se připojit k databázi</h1><p>${esc(e.message)}</p><p>Zkontroluj internet, <code>js/config.js</code> a pravidla ve Firebase (README, krok 1).</p></div>`;
});

async function start() {
  if (!hra) hra = nova();
  await Promise.all(PORADI.filter(t => KOLA[t].soubor).map(async t => {
    const r = await fetch(`otazky/${KOLA[t].soubor}`, { cache: 'no-cache' });
    if (!r.ok) throw new Error(`Chybí soubor otazky/${KOLA[t].soubor}`);
    const v = nactiOtazky(t, await r.text());
    zasoba[t] = v.otazky; chyby.push(...v.chyby);
  }));
  db = await otevriDb(`hry/${hra.kod}`);
  await db.set('vytvoreno', db.now());
  // hráče a jejich otázky mít dřív, než jde cokoliv zmáčknout: jinak by se po obnovení stránky osobní kolo přeskočilo jako prázdné
  [hraci, osobni] = (await Promise.all([db.get('hraci'), db.get('osobni')])).map(v => v || {});
  db.on('hraci', v => {
    const bylo = Object.keys(hraci).length;
    hraci = v || {}; kresli();
    if (pripraveno && hra.faze === 'lobby' && Object.keys(hraci).length > bylo) zvuk('pripojen');
  });
  db.on('osobni', v => { osobni = v || {}; if (hra.faze === 'lobby') kresli(); });
  db.spojeni(ok => { clearTimeout(start.t); const o = document.getElementById('offline'); if (ok) o.hidden = true; else start.t = setTimeout(() => { o.hidden = false; }, 3000); });
  if (hra.faze === 'otazka') poslouchej();
  pripraveno = true;
  zmena();
  setInterval(tik, 100);
}

function nova() {
  // čas si TV pamatuje z minula, počet otázek začíná vždycky na pěti
  const minule = nacti('kviz-nastaveni', {}), nastaveni = Object.fromEntries(PORADI.map(t => [t, { ...VYCHOZI[t], cas: minule[t]?.cas || VYCHOZI[t].cas }]));
  const P = 'ABCDEFHJKLMNPRSTUVXYZ';
  return { kod: Array.from({ length: 4 }, () => P[Math.floor(Math.random() * P.length)]).join(''), faze: 'lobby', vyber: null, nastaveni, ki: 0, qi: 0, log: [] };
}

// ---------- stav ----------
const kola = () => PORADI.filter(t => !hra.vyber || hra.vyber.includes(t));      // vyber: null = všechna kola
const zasobaPro = t => hra.nastaveni[t].mala ? zasoba[t].filter(x => x.mala) : zasoba[t];      // „malá parta“ losuje jen otázky s málo možnostmi
const cekaNaOtazky = () => kola().join() === 'osobni' && !Object.entries(osobni).some(([p, o]) => hraci[p] && o.otazka && o.odpoved);
const typ = () => kola()[hra.ki];
const q = () => hra.otazky?.[hra.qi];
const qid = () => `${hra.ki}_${hra.qi}_${q().id}`;
const jmeno = p => hraci[p]?.jmeno || hra.jmena?.[p] || '?';
const soucty = () => { const b = {}; for (const l of hra.log) for (const [p, v] of Object.entries(l.vys)) b[p] = (b[p] || 0) + v.b; for (const [p, o] of Object.entries(hra.opravy || {})) b[p] = (b[p] || 0) + o; return b; };
const loky = () => { const b = {}; for (const l of hra.log) for (const [p, v] of Object.entries(l.vys)) if (v.p) b[p] = (b[p] || 0) + 1; return b; };
const maHrat = () => Object.keys(hraci).sort((a, b) => hraci[a].od - hraci[b].od).filter(p => p !== q()?.autor && (hraci[p].online || odpovedi[p]));

function zmena() {
  localStorage.setItem('kviz-tv', JSON.stringify(hra));
  const s = { faze: hra.faze, body: soucty() };
  if (hra.faze !== 'lobby' && hra.faze !== 'konec') Object.assign(s, { kolo: typ(), koloI: hra.ki + 1, koloN: kola().length });
  s.osobniZavreno = !!hra.osobniZavreno || hra.faze === 'konec' || !kola().includes('osobni');
  if (['otazka', 'kontrola', 'vysledek'].includes(hra.faze)) {
    s.q = { id: qid(), text: q().text, i: hra.qi + 1, n: hra.otazky.length, vstup: KOLA[typ()].vstup, jednotka: q().jednotka || '', autor: q().autor || '', autorJmeno: q().autor ? jmeno(q().autor) : '' };
    s.konec = hra.konec; s.cas = hra.cas;
  }
  if (hra.pauza) s.pauza = true;
  if (hra.faze === 'vysledek') s.vys = hra.log.at(-1).vys;
  db.set('stav', s);
  kresli();
}

function poslouchej() {
  odhlas?.(); odpovedi = {}; clearTimeout(zavre); zavreV = null;
  odhlas = db.on(`odpovedi/${qid()}`, v => {
    const kolik = () => Object.keys(odpovedi).filter(maHotovo).length, bylo = kolik();
    odpovedi = v || {};
    if (hra.faze !== 'otazka') return;
    if (kolik() > bylo) zvuk('odpoved', kolik());
    kresli(); kdyzMajiVsichni();
  });
}

const maHotovo = p => !!odpovedi[p] && !odpovedi[p].meni;      // meni: hráč si odpověď zrovna přepisuje, do odeslání platí ta původní
/** Každá změna odpovědi odpočet spustí znovu, rozepsaná oprava ho zastaví. */
function kdyzMajiVsichni() {
  const hotovo = () => { const l = hra.faze === 'otazka' && !hra.pauza ? maHrat() : []; return l.length > 0 && l.every(maHotovo); };
  clearTimeout(zavre); zavreV = null;
  if (hotovo()) { zavreV = db.now() + ROZMYSLENI; zavre = setTimeout(() => { if (hotovo()) uzavri(); }, ROZMYSLENI); }
}

function spustOtazku() {
  hra.faze = 'otazka'; hra.r = null; vybrana = null; posledniSekunda = null;
  hra.cas = hra.nastaveni[typ()].cas; hra.konec = db.now() + hra.cas * 1000;
  hrane.add(q().id); localStorage.setItem('kviz-hrane', JSON.stringify([...hrane]));
  poslouchej(); zmena();
}

function uzavri() {
  hra.jmena = { ...hra.jmena, ...Object.fromEntries(Object.entries(hraci).map(([p, h]) => [p, h.jmeno])) };
  hra.r = vyhodnot(typ(), q(), odpovedi, maHrat());
  hra.faze = 'kontrola'; odhlas?.(); odhlas = null;
  zmena();
}

function zacniKolo() {
  if (typ() === 'osobni') {
    hra.osobniZavreno = true;
    hra.otazky = vylosuj(Object.entries(osobni).filter(([p, o]) => hraci[p] && o.otazka && o.odpoved)
      .map(([p, o]) => ({ id: p, text: o.otazka, odpovedi: [[o.odpoved, ...o.odpoved.split(/\s+nebo\s+|\s*\/\s*/)]], autor: p })), 99);
  } else hra.otazky = vylosuj(zasobaPro(typ()), hra.nastaveni[typ()].n, hrane);
  hra.qi = 0;
  if (!hra.otazky.length) return poKole();
  spustOtazku();
}
function poKole() { hra.faze = 'zebricek'; zmena(); }

function dal() {
  if (hra.pauza) return akce.pauza();
  if (hra.faze === 'lobby') {
    if (!Object.keys(hraci).length || cekaNaOtazky()) return;
    localStorage.setItem('kviz-nastaveni', JSON.stringify(hra.nastaveni));
    hra.ki = 0; hra.log = []; hra.opravy = {}; hra.faze = 'kolo';
  } else if (hra.faze === 'kolo') return zacniKolo();
  else if (hra.faze === 'otazka') return uzavri();
  else if (hra.faze === 'kontrola') { hra.log.push({ typ: typ(), vys: oboduj(typ(), hra.r, q().autor) }); hra.faze = 'vysledek'; }
  else if (hra.faze === 'vysledek') { if (hra.qi + 1 >= hra.otazky.length) return poKole(); hra.qi++; return spustOtazku(); }
  else if (hra.faze === 'zebricek') { if (hra.ki + 1 >= kola().length) hra.faze = 'konec'; else { hra.ki++; hra.faze = 'kolo'; } }
  else return;
  zmena();
}

const akce = {
  dal,
  /** Klik na kolo ve „Všechny“ vybere jen to jedno, další kliky přidávají a ubírají. */
  vyber(t) {
    if (hra.faze !== 'lobby') return;
    const v = !hra.vyber ? [t] : hra.vyber.includes(t) ? hra.vyber.filter(x => x !== t) : [...hra.vyber, t];
    hra.vyber = t === 'vse' || !v.length || v.length === PORADI.length ? null : v;
    zmena();
  },
  /** Nová hra se stejným kódem a hráči. Odehrané osobní otázky se smažou, ať každý napíše novou. */
  async znovu() {
    if (hra.faze !== 'konec') return;
    await Promise.all([db.remove('odpovedi'), hra.log.some(l => l.typ === 'osobni') && db.remove('osobni')]);
    Object.assign(hra, { faze: 'lobby', ki: 0, qi: 0, log: [], opravy: {}, otazky: null, r: null, osobniZavreno: false });
    zmena();
  },
  pocet(t, smer) {
    if (hra.faze !== 'lobby') return;
    const N = hra.nastaveni[t]; N.n = Math.min(zasobaPro(t).length, 50, Math.max(1, N.n + (smer === 'vic' ? 1 : -1)));
    zmena();
  },
  parta(t, mala) {
    if (hra.faze !== 'lobby') return;
    const N = hra.nastaveni[t]; N.mala = !!mala; N.n = Math.min(N.n, zasobaPro(t).length);
    zmena();
  },
  /** Ruční oprava bodů. Okno je mimo #app, takže ho nesmaže překreslení, když se zrovna někdo připojí. */
  body() {
    const b = soucty(), lidi = Object.keys({ ...hraci, ...b }).sort((x, y) => (b[y] || 0) - (b[x] || 0));
    const d = document.createElement('dialog'); d.className = 'opravy';
    d.innerHTML = `<form method="dialog"><h2>Upravit body</h2><p>Přepiš celkový součet a dej Uložit.</p>
      <div>${lidi.map(p => `<label><span>${esc(jmeno(p))}</span><input type="number" step="any" data-p="${esc(p)}" value="${b[p] || 0}"></label>`).join('')}</div>
      <div class="ovladani"><button value="ulozit">Uložit</button><button class="druhe" value="" formnovalidate>Zrušit</button></div></form>`;
    d.addEventListener('close', () => {
      if (d.returnValue === 'ulozit') {
        hra.opravy ??= {};
        for (const i of d.querySelectorAll('input')) {
          const n = Math.round(Number(i.value)), p = i.dataset.p;
          if (i.value !== '' && n !== (b[p] || 0)) hra.opravy[p] = (hra.opravy[p] || 0) + n - (b[p] || 0);
        }
        zmena();
      }
      d.remove();
    });
    document.body.append(d); d.showModal();
  },
  pauza() {
    if (['lobby', 'konec'].includes(hra.faze)) return;
    if (hra.pauza) {
      if (hra.faze === 'otazka') hra.konec = db.now() + hra.pauza.zbyva;
      hra.pauza = null; zmena();
      if (hra.faze === 'otazka') kdyzMajiVsichni();
    } else { hra.pauza = { zbyva: Math.max(0, hra.konec - db.now()) || 0 }; zmena(); kdyzMajiVsichni(); }
  },
  ukonci() {
    const rozehrana = ['otazka', 'kontrola'].includes(hra.faze);
    if (!hra.pauza || !confirm(`Ukončit hru a vyhlásit vítěze?${rozehrana ? ' Rozehraná otázka se nezapočítá.' : ''}`)) return;
    odhlas?.(); odhlas = null;
    hra.pauza = null; hra.faze = 'konec'; zmena();
  },
  pridej() { hra.konec = Math.max(hra.konec, db.now()) + 15000; hra.cas += 15; zmena(); },
  vymen() {
    if (typ() === 'osobni') { if (hra.qi + 1 >= hra.otazky.length) { hra.otazky.splice(hra.qi, 1); return poKole(); } hra.otazky.splice(hra.qi, 1); return spustOtazku(); }
    const pouzite = new Set(hra.otazky.map(x => x.id));
    const [jina] = vylosuj(zasobaPro(typ()).filter(x => !pouzite.has(x.id)), 1, hrane);
    if (jina) { hra.otazky[hra.qi] = jina; spustOtazku(); }
  },
  zpet() { hra.log.pop(); hra.faze = 'kontrola'; zmena(); },
  uznat(i) { hra.r.skupiny[i].ok = !hra.r.skupiny[i].ok; vybrana = null; zmena(); },
  skupina(i) {
    if (vybrana === null) vybrana = i;
    else if (vybrana === i) vybrana = null;
    else {
      const s = hra.r.skupiny, [a, b] = [s[vybrana], s[i]];
      b.members.push(...a.members); b.ok = a.ok || b.ok;
      if (a.members.length > b.members.length - a.members.length) b.label = a.label;
      s.splice(vybrana, 1); vybrana = null;
      s.sort((x, y) => y.ok - x.ok || y.members.length - x.members.length);
      return zmena();
    }
    kresli();
  },
  oddel(i, j) {
    const g = hra.r.skupiny[i]; if (vybrana !== i || g.members.length < 2) return akce.skupina(i);      // oddělit jde jen z označené skupiny, jinak by klik na jméno kazil slučování
    const [m] = g.members.splice(j, 1);
    hra.r.skupiny.push({ label: m.v, ok: g.ok, members: [m] }); vybrana = null; zmena();
  },
  vyhod(p) { if (confirm(`Vyhodit hráče ${jmeno(p)}?`)) { db.remove(`hraci/${p}`); db.remove(`osobni/${p}`); } },
  async novaHra() { if (hra.faze !== 'lobby' && hra.faze !== 'konec' && !confirm('Ukončit rozehranou hru a založit novou?')) return; localStorage.removeItem('kviz-tv'); location.reload(); },
  async smaz() { if (!confirm('Smazat z databáze jména, osobní otázky a odpovědi z téhle hry?')) return; await db.remove(''); localStorage.removeItem('kviz-tv'); app.innerHTML = '<div class="stred"><h1>Smazáno</h1><button onclick="location.reload()">Nová hra</button></div>'; },
  hudba() { prepniHudbu(); kresli(); },
  cela() { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); },
};

app.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  e.stopPropagation(); el.blur();
  const [a, ...args] = el.dataset.a.split(':');
  akce[a](...args.map(x => /^\d+$/.test(x) ? Number(x) : x));
});
app.addEventListener('change', e => {
  const [t, k] = (e.target.dataset.n || '').split(':'); if (!t) return;
  hra.nastaveni[t][k] = Math.min(600, Math.max(5, Math.round(Number(e.target.value)) || 5));
  zmena();
});
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA/.test(e.target.tagName) || e.repeat || e.metaKey || e.ctrlKey) return;
  if (!pripraveno || document.querySelector('dialog[open]')) return;
  if (e.key.toLowerCase() === 'p') return akce.pauza();
  if (e.key.toLowerCase() === 'm') return akce.hudba();
  if ([' ', 'Enter', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); if (hra.pauza || !['lobby', 'otazka'].includes(hra.faze)) dal(); }   // běžící otázku jde ukončit jen tlačítkem
});

// ---------- čas a zvuk ----------
// co hraje na které obrazovce, jak nahlas a kolik vteřin nechat napřed zaznít zvuk přechodu
const HRAJE = { lobby: ['lobby', 0.8, 0], kolo: ['lobby', 0.8, 0], kontrola: ['pohoda', 0.5, 1.2], vysledek: ['pohoda', 0.5, 0], zebricek: ['lobby', 0.8, 0.8], konec: ['polka', 0.9, 3.4] };
function pustHudbu(s, ms) {
  if (hra.pauza) return hudba(null, 0);
  if (hra.faze !== 'otazka') {
    const [co, uroven, za] = HRAJE[hra.faze];
    return hudba(co, uroven, { za, napeti: hra.faze === 'lobby' ? Object.keys(hraci).length / 8 : 1 });      // v lobby přibývají nástroje s hráči
  }
  const lidi = maHrat(), hotovo = lidi.filter(maHotovo).length / (lidi.length || 1);
  // otázky střídají tři skladby. Na nule hudba utne a zazní gong
  hudba(s ? OTAZKOVE[(hra.ki + hra.qi) % OTAZKOVE.length] : null, s ? s <= 3 ? 0.75 : 1 : 0, { za: 0.35, zbyva: s, napeti: Math.max(1 - ms / (hra.cas * 1000), hotovo * 0.8, s <= 5 ? 1 : 0) });
}
/** Zvuk při přechodu na další obrazovku. */
function prechod() {
  const ted = hra.faze === 'otazka' ? qid() : hra.faze, drive = znelo;
  if (hra.pauza || ted === drive) return;
  znelo = ted;
  if (drive === null) return;      // obnovená stránka
  if (hra.faze === 'kontrola') { if (drive !== 'vysledek' && !odbito) zvuk('gong'); }
  else if (hra.faze === 'vysledek') { zvuk('vysledek'); if (Object.values(hra.log.at(-1).vys).some(v => v.p)) zvuk('pije'); }
  else zvuk({ kolo: 'kolo', otazka: 'otazka', zebricek: 'poradi', konec: 'vyhra' }[hra.faze] || 'pripojen');
}

function tik() {
  const bezi = hra.faze === 'otazka' && !hra.pauza;
  const ms = hra.konec - db.now(), s = bezi ? Math.max(0, Math.ceil(Math.min(ms, zavreV ? zavreV - db.now() : Infinity) / 1000)) : null;      // odpočítává se i zavírání, když mají všichni odesláno
  pustHudbu(s, ms);
  if (!bezi) return;
  const p = document.getElementById('pivo'), n = document.getElementById('sekundy');
  if (p) p.style.height = `${Math.max(0, Math.min(1, ms / (hra.cas * 1000))) * 100}%`;
  if (n && n.textContent !== String(s)) n.textContent = s;
  if (s !== posledniSekunda) { if (s <= 3) s ? zvuk('tik', s) : zvuk('gong'); odbito = s === 0; posledniSekunda = s; }      // gong přesně na nule, ne až po rezervě na doručení
  if (ms < -REZERVA) uzavri();
}

// ---------- obrazovky ----------
const adresa = () => { const u = new URL('index.html', location.href); u.search = ''; u.hash = ''; u.searchParams.set('h', hra.kod); const emu = new URLSearchParams(location.search).get('emu'); if (emu) u.searchParams.set('emu', emu); return u.href.replace('index.html', ''); };
function qr() { const c = qrcode(0, 'M'); c.addData(adresa()); c.make(); return c.createSvgTag({ scalable: true, margin: 2 }); }
const klavesa = '<kbd>mezerník</kbd>';

function kresli() {
  if (!pripraveno) return;
  document.body.dataset.kolo = ['lobby', 'konec'].includes(hra.faze) ? '' : typ();
  document.body.dataset.faze = hra.faze;
  prechod();
  app.innerHTML = hra.pauza ? pauza() : ({ lobby, kolo, otazka, kontrola, vysledek, zebricek, konec })[hra.faze]();
  tik(); vejdiSe();
}

/** Hodně hráčů nebo dlouhá otázka: zmenší písmo tak, aby se na televizi nemuselo posouvat. */
function vejdiSe() {
  const s = app.querySelector('section');
  if (!s || hra.faze === 'lobby') return;
  s.style.fontSize = '';
  for (let m = 0.95; m > 0.5 && document.documentElement.scrollHeight > innerHeight + 1; m -= 0.05) s.style.fontSize = `${m}em`;
}
addEventListener('resize', vejdiSe);
document.fonts?.ready.then(vejdiSe);

/** Kartička kola v lobby: klik na název vybírá kolo, − a + mění počet otázek. */
function volba(t) {
  const je = !!hra.vyber?.includes(t), { n, mala } = hra.nastaveni[t], K = KOLA[t].nazev;
  return `<div class="volba ${je ? 'ano' : hra.vyber ? 'ne' : ''}"><button aria-pressed="${je}" data-a="vyber:${t}">${K}</button>${t === 'osobni' ? '<p>od každého jedna</p>'
    : `<p><button data-a="pocet:${t}:min" aria-label="${K}: míň otázek" ${n <= 1 ? 'disabled' : ''}>−</button><span><b>${n}</b> ${n === 1 ? 'otázka' : n < 5 ? 'otázky' : 'otázek'}</span><button data-a="pocet:${t}:vic" aria-label="${K}: víc otázek" ${n >= Math.min(50, zasobaPro(t).length) ? 'disabled' : ''}>+</button></p>`}${zasoba[t]?.some(x => x.mala)
    ? `<p class="parta">${['náhodné', 'malá parta'].map((x, i) => `<button aria-pressed="${!!mala === !!i}" aria-label="${K}: ${x}" data-a="parta:${t}:${i}">${x}</button>`).join('')}</p>` : ''}</div>`;
}

function lobby() {
  const l = Object.entries(hraci).sort((a, b) => a[1].od - b[1].od), N = hra.nastaveni;
  return `<section class="lobby"><div class="vstup"><div class="qr">${qr()}</div><p class="adresa">${esc(adresa().replace(/^https?:\/\//, '').replace(/\?.*/, ''))}</p><p>Kód hry</p><p class="kodhry">${hra.kod}</p></div>
  <div class="hlavni"><h1>Silvestrovský kvíz</h1>
    <div class="menu"><div class="nadpis"><h2>Co hrajeme?</h2><button class="${hra.vyber ? 'druhe' : ''}" aria-pressed="${!hra.vyber}" data-a="vyber:vse">Všechna kola</button></div>
      <div class="kola">${PORADI.map(volba).join('')}</div>
      <p class="napoveda">${cekaNaOtazky() ? 'Nejdřív musí aspoň jeden hráč napsat na mobilu svoji otázku.' : hra.vyber ? 'Kliknutím na název přidáš další kolo nebo ho zase zrušíš.' : 'Chcete jen některé kolo? Klikni na jeho název.'} ${kola().some(t => hra.nastaveni[t].mala) ? 'Malá parta losuje otázky s málo možnostmi, ať se spíš potkáte.' : ''}</p></div>
    ${jeDemo ? '<p class="varovani">Demo režim: funguje jen mezi záložkami tohohle prohlížeče. Pro mobily doplň Firebase do js/config.js.</p>' : ''}
    <h2>${l.length ? `Ve hře: ${l.length}` : 'Naskenuj kód a zadej jméno'}</h2>
    <ul class="lidi">${l.map(([p, h]) => `<li class="${h.online ? '' : 'pryc'}">${esc(h.jmeno)}${kola().includes('osobni') ? `<small>${osobni[p]?.otazka ? 'otázka ✓' : 'chybí otázka'}</small>` : ''}<button class="x" data-a="vyhod:${p}" aria-label="Vyhodit ${esc(h.jmeno)}">×</button></li>`).join('')}</ul>
    <details ${hra.otevreno ? 'open' : ''}><summary>Čas na odpověď a zásoba</summary><table class="nast"><tr><th>Kolo</th><th>Sekund</th><th>V zásobě</th></tr>
      ${PORADI.map(t => `<tr><td>${KOLA[t].nazev}</td><td><input type="number" min="5" max="600" data-n="${t}:cas" value="${N[t].cas}"></td><td>${zasoba[t] ? `${zasoba[t].length} (${zasoba[t].filter(x => !hrane.has(x.id)).length} nehraných)${zasoba[t].some(x => x.mala) ? `, pro malou partu ${zasoba[t].filter(x => x.mala).length}` : ''}` : 'od hráčů'}</td></tr>`).join('')}</table></details>
    ${chyby.length ? `<div class="varovani"><b>Chyby v souborech s otázkami (tyhle řádky se přeskočí):</b><br>${chyby.map(esc).join('<br>')}</div>` : ''}
    <div class="ovladani"><button data-a="dal" ${l.length && !cekaNaOtazky() ? '' : 'disabled'}>Začít hru</button><button class="druhe" data-a="cela">Celá obrazovka</button>${tlHudba()}<button class="druhe" data-a="novaHra">Nový kód</button></div>
  </div></section>`;
}
app.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') hra.otevreno = e.target.open; }, true);

const tlBody = '<button class="druhe" data-a="body">Upravit body</button>';
const tlPauza = '<button class="druhe" data-a="pauza">Pauza</button>';
const tlHudba = () => `<button class="druhe" data-a="hudba">${jeZapnuta() ? 'Vypnout' : 'Zapnout'} hudbu</button>`;
function pauza() {
  return `<section class="stred"><p class="nad">${KOLA[typ()].nazev}</p><h1 class="obri">Pauza</h1>
    <p class="pravidlo">${hra.faze === 'otazka' ? `Otázka počká. Zbývá na ni ${Math.ceil(hra.pauza.zbyva / 1000)} s.` : 'Dolejte si, hned pokračujeme.'}</p>
    <p class="info">Chceš se přidat? ${esc(adresa().replace(/^https?:\/\//, '').replace(/\?.*/, ''))}, kód ${hra.kod}</p>
    <div class="ovladani"><button data-a="pauza">Pokračovat</button>${klavesa}<button class="druhe" data-a="ukonci">Ukončit hru</button></div></section>`;
}

const hlavicka = () => `<header><b>${KOLA[typ()].nazev}</b><span>Otázka ${hra.qi + 1} z ${hra.otazky.length}</span><span class="pripoj">Kód ${hra.kod}</span></header>`;

function kolo() {
  const K = KOLA[typ()];
  return `<section class="stred">${kola().length > 1 ? `<p class="nad">Kolo ${hra.ki + 1} z ${kola().length}</p>` : ''}<h1 class="obri">${K.nazev}</h1>
    ${K.pravidla.map(r => `<p class="pravidlo">${r}</p>`).join('')}<p class="pravidlo pivko">${K.pijes}</p>
    <div class="ovladani"><button data-a="dal">Jdeme na to</button>${klavesa}${tlPauza}</div></section>`;
}

function otazka() {
  const x = q(), lidi = maHrat();
  return `${hlavicka()}<section class="otazka"><div><p class="nad">${x.autor ? `Ptá se ${esc(jmeno(x.autor))}` : x.jednotka ? `Odpověz číslem (${esc(x.jednotka)})` : '&nbsp;'}</p><h1>${esc(x.text)}</h1></div>
    <div class="sklenice" role="timer"><i id="pivo"></i><b id="sekundy"></b></div></section>
    <ul class="odpovedeli">${lidi.map(p => `<li class="${maHotovo(p) ? 'ma' : ''}">${esc(jmeno(p))}</li>`).join('')}</ul>
    <div class="ovladani"><button class="druhe" data-a="pridej">+15 sekund</button><button class="druhe" data-a="vymen">${x.autor ? 'Přeskočit otázku' : 'Jiná otázka'}</button><button class="druhe" data-a="dal">Ukončit hned</button>${tlPauza}${tlHudba()}</div>`;
}

const spravne = () => {
  const x = q(), t = typ();
  if (t === 'pocitaci') return `<p class="spravne">${fmt(x.cislo)} ${esc(x.jednotka)}</p>${x.info ? `<p class="info">${esc(x.info)}</p>` : ''}`;
  if (t === 'kviz' || t === 'osobni') return `<p class="spravne">${esc(x.odpovedi[0][0])}</p>${x.info ? `<p class="info">${esc(x.info)}</p>` : ''}`;
  if (t === 'krillion' && hra.faze === 'vysledek') {
    const pouzite = new Set(hra.r.skupiny.map(g => g.label)), z = x.odpovedi.map(a => a[0]).filter(a => !pouzite.has(a));
    const krok = Math.max(1, Math.floor(z.length / 6));
    return z.length ? `<p class="info">Šlo napsat i: ${z.filter((_, i) => i % krok === 0).slice(0, 6).map(esc).join(', ')}</p>` : '';
  }
  return '';
};

function skupiny(upravy) {
  const t = typ(), v = oboduj(t, hra.r, q().autor);
  if (t === 'pocitaci') return hra.r.tipy.length ? `<ol class="tipy">${hra.r.tipy.map(m => `<li class="${v[m.pid].p ? 'pije' : ''}"><b>${esc(jmeno(m.pid))}</b><span>${fmt(m.n)}</span><small>${m.rozdil ? `vedle o ${fmt(m.rozdil)}` : 'přesně'}</small><em>${v[m.pid].b ? `+${v[m.pid].b}` : ''}</em></li>`).join('')}</ol>` : '<p>Nikdo netipoval.</p>';
  if (!hra.r.skupiny.length) return '<p>Nikdo nic nenapsal.</p>';
  return `<div class="skupiny">${hra.r.skupiny.map((g, i) => `<div class="skupina ${g.ok ? '' : 'spatne'} ${upravy && vybrana === i ? 'vybrana' : ''}" ${upravy ? `data-a="skupina:${i}"` : ''}>
    <div class="sk-hlava"><b>${esc(g.label)}</b><span>${g.members.length}×</span>${t !== 'sto' && upravy ? `<button class="uznat" data-a="uznat:${i}">${g.ok ? 'Uznáno ✓' : 'Neuznáno ✗'}</button>` : ''}</div>
    <div class="kdo">${g.members.map((m, j) => `<span ${upravy ? `data-a="oddel:${i}:${j}"` : ''}>${esc(jmeno(m.pid))}${m.v !== g.label ? `<small>${esc(m.v)}</small>` : ''}</span>`).join('')}</div>
    <em>${v[g.members[0].pid].b ? `+${v[g.members[0].pid].b}` : v[g.members[0].pid].p ? 'pije' : '0'}</em></div>`).join('')}</div>`;
}

function kontrola() {
  const n = typ() === 'pocitaci';
  return `${hlavicka()}<section class="kontrola"><h2>${esc(q().text)}</h2>${spravne()}${skupiny(true)}
    ${hra.r.bez.length ? `<p class="info">Bez odpovědi: ${hra.r.bez.map(p => esc(jmeno(p))).join(', ')}</p>` : ''}</section>
    <div class="ovladani"><button data-a="dal">Rozdat body</button>${klavesa}${tlPauza}${n ? '' : `<span class="napoveda">Klikni na dvě skupiny a sloučí se. V označené skupině klikni na jméno a oddělí se.${typ() === 'sto' ? '' : ' Tlačítkem uznáš nebo neuznáš.'}</span>`}</div>`;
}

function tabulka(vys) {
  const b = soucty(), l = Object.keys({ ...hraci, ...b }).filter(p => hraci[p] || b[p]).sort((x, y) => (b[y] || 0) - (b[x] || 0));
  return `<ol class="tabulka">${l.map(p => `<li class="${vys?.[p]?.p ? 'pije' : ''}"><i>${1 + l.filter(x => (b[x] || 0) > (b[p] || 0)).length}.</i><b>${esc(jmeno(p))}</b>${vys ? `<small>${vys[p]?.b ? `+${vys[p].b}` : ''}</small>` : ''}<em>${b[p] || 0}</em></li>`).join('')}</ol>`;
}

function vysledek() {
  const vys = hra.log.at(-1).vys, pijou = Object.keys(vys).filter(p => vys[p].p), a = q().autor;
  return `${hlavicka()}<section class="vysledek"><div><h2>${esc(q().text)}</h2>${spravne()}
    ${a ? `<p class="info">${esc(jmeno(a))}: ${esc(vys[a]?.proc)} (+${vys[a]?.b || 0})</p>` : ''}
    <div class="pijou ${pijou.length ? '' : 'nikdo'}"><p>${pijou.length ? (pijou.length === 1 ? 'Pije' : 'Pijou') : 'Tentokrát nikdo nepije'}</p><h1>${pijou.map(p => esc(jmeno(p))).join(', ')}</h1></div></div>${tabulka(vys)}</section>
    <div class="ovladani"><button data-a="dal">${hra.qi + 1 < hra.otazky.length ? 'Další otázka' : 'Konec kola'}</button>${klavesa}${typ() === 'pocitaci' ? '' : '<button class="druhe" data-a="zpet">Opravit odpovědi</button>'}${tlBody}${tlPauza}</div>`;
}

function zebricek() {
  const l = loky(), max = Math.max(0, ...Object.values(l)), kdo = Object.keys(l).filter(p => l[p] === max);
  return `<header><b>Pořadí po kole ${KOLA[typ()].nazev}</b><span class="pripoj">Kód ${hra.kod}</span></header><section class="poradi">${tabulka()}
    ${max ? `<p class="info">Nejvíc zatím pije: ${kdo.map(p => esc(jmeno(p))).join(', ')} (${max}×)</p>` : ''}</section>
    <div class="ovladani"><button data-a="dal">${hra.ki + 1 < kola().length ? `Další kolo: ${KOLA[kola()[hra.ki + 1]].nazev}` : 'Vyhlásit vítěze'}</button>${klavesa}${tlBody}${tlPauza}</div>`;
}

function konec() {
  const b = soucty(), l = loky(), max = Math.max(0, ...Object.values(b)), maxL = Math.max(0, ...Object.values(l));
  const vit = Object.keys(b).filter(p => b[p] === max), pijan = Object.keys(l).filter(p => l[p] === maxL);
  return `<section class="finale"><div>${max ? `<p class="nad">Vyhrává</p><h1 class="obri">${vit.map(p => esc(jmeno(p))).join(' a ')}</h1><p class="spravne">${max} bodů</p>` : '<h1 class="obri">Konec hry</h1><p class="pravidlo">Nikdo nemá ani bod.</p>'}
    ${maxL ? `<div class="pijou"><p>Nejvíc loků (${maxL}×)</p><h1>${pijan.map(p => esc(jmeno(p))).join(', ')}</h1></div>` : ''}</div>${tabulka()}</section>
    <div class="ovladani"><button data-a="znovu">Další hra se stejnými lidmi</button><button class="druhe" data-a="novaHra">Nová hra s novým kódem</button>${tlBody}<button class="druhe" data-a="smaz">Smazat data hry z databáze</button></div>`;
}
