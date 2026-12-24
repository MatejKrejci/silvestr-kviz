// Mobil hráče.
import { otevriDb, esc, jeDemo } from './db.js';
import { KOLA } from './pravidla.js';
import { norm, cislo, slovy, fmt } from './text.js';

const app = document.getElementById('app');
const casEl = document.getElementById('cas');
const $ = s => app.querySelector(s);
const params = new URLSearchParams(location.search);

let kod = (params.get('h') || '').toUpperCase();
let db, pid, hraci = {}, stav = null, moje = null, mojeOsobni = null;
let obrazovka = '', odhlasOdpoved = null, odhlasOsobni = null, qSledovana = null, posledniVysledek = null, upravujeOsobni = false;

// v demu jsou všichni hráči v jednom prohlížeči, proto si každá záložka pamatuje svého
const uloziste = () => jeDemo ? sessionStorage : localStorage;
const ulozene = () => { try { return uloziste().getItem(`kviz-hrac-${kod}`); } catch { return null; } };
const uloz = v => { try { uloziste().setItem(`kviz-hrac-${kod}`, v); } catch { /* anonymní okno */ } };

if (/^[A-Z]{4}$/.test(kod)) pripoj(); else ptejSeNaKod();

function ptejSeNaKod(chyba = '') {
  app.innerHTML = `<form class="karta"><h1>Silvestrovský kvíz</h1>
    <label for="k">Kód hry z televize</label>
    <input id="k" maxlength="4" autocomplete="off" autocapitalize="characters" class="kod" required>
    ${chyba ? `<p class="chyba">${esc(chyba)}</p>` : ''}<button>Pokračovat</button></form>`;
  $('form').onsubmit = e => {
    e.preventDefault();
    kod = $('#k').value.trim().toUpperCase();
    if (!/^[A-Z]{4}$/.test(kod)) return ptejSeNaKod('Kód má čtyři písmena.');
    params.set('h', kod);
    history.replaceState(null, '', '?' + params);
    pripoj();
  };
}

async function pripoj() {
  try {
    db = await otevriDb(`hry/${kod}`);
    if (!await db.get('vytvoreno')) return ptejSeNaKod(`Hra ${kod} neexistuje. Zkontroluj kód na televizi.`);
    hraci = await db.get('hraci') || {};
  } catch (e) {
    console.error(e);
    app.innerHTML = '<div class="karta"><h1>Nejde se připojit</h1><p>Zkontroluj internet a načti stránku znovu.</p><button onclick="location.reload()">Načíst znovu</button></div>';
    return;
  }
  db.spojeni(ok => { clearTimeout(pripoj.t); const o = document.getElementById('offline'); if (ok) o.hidden = true; else pripoj.t = setTimeout(() => { o.hidden = false; }, 3000); });
  const p = ulozene();
  if (p && hraci[p]) vstup(p); else prihlaseni();
}

function prihlaseni() {
  pid = null; ukazPauzu(); obrazovka = 'prihlaseni'; document.body.dataset.kolo = '';
  app.innerHTML = `<form class="karta"><h1>Silvestrovský kvíz</h1>
    <label for="j">Tvoje jméno</label><input id="j" maxlength="20" autocomplete="off" required>
    <div id="hl"></div><button>Jdu hrát</button></form>${jeDemo ? '<p class="tise">Demo režim</p>' : ''}`;
  $('form').onsubmit = async e => {
    e.preventDefault();
    const jmeno = $('#j').value.trim().slice(0, 20);
    if (!jmeno) return;
    hraci = await db.get('hraci') || {};
    const stejny = Object.entries(hraci).find(([, h]) => norm(h.jmeno) === norm(jmeno));
    if (stejny && !stejny[1].online) return vstup(stejny[0]);
    if (stejny) {
      $('#hl').innerHTML = `<p class="chyba">${esc(jmeno)} už ve hře je. Jestli to nejsi ty, přidej třeba první písmeno příjmení.</p><button type="button" class="druhe">Jsem to já, pusť mě</button>`;
      $('#hl button').onclick = () => vstup(stejny[0]);
      return;
    }
    const novy = 'h' + Math.random().toString(36).slice(2, 10);
    await db.set(`hraci/${novy}`, { jmeno, od: db.now(), online: true });
    vstup(novy);
  };
}

function vstup(p) {
  pid = p; uloz(p); obrazovka = '';
  odhlasOsobni?.(); odhlasOsobni = db.on(`osobni/${pid}`, v => { mojeOsobni = v; kresli(); });
  db.pritomnost(`hraci/${pid}/online`);
  neuspavej();
  if (vstup.bezi) return kresli();
  vstup.bezi = true;
  db.on('hraci', v => { hraci = v || {}; if (pid && !hraci[pid]) return prihlaseni(); if (pid) kresli(); });
  db.on('stav', v => { stav = v; sleduj(); kresli(); });
  setInterval(tik, 200);
}

function sleduj() {
  const id = stav?.q?.id || null;
  if (id === qSledovana) return;
  odhlasOdpoved?.(); odhlasOdpoved = null; qSledovana = id; moje = null;
  if (id) odhlasOdpoved = db.on(`odpovedi/${id}/${pid}`, v => { moje = v; kresli(); });
}

async function neuspavej() {
  try { await navigator.wakeLock?.request('screen'); } catch { /* nevadí */ }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && pid) neuspavej(); });

let koncept = null;       // rozepsaná osobní otázka přežije překreslení, třeba když hostitel mění výběr kol
const formularOsobni = () => `<form class="karta" id="osobni"><h2>Tvoje osobní otázka</h2>
  <p>Něco o tobě, co ví co nejvíc lidí tady, <b>ale ne všichni</b>. Čím víc lidí to ví, tím víc bodů máš. Když to neví nikdo nebo to ví každý, máš nulu.</p>
  <label for="oq">Otázka</label><textarea id="oq" maxlength="160" rows="3" required placeholder="Kde jsem loni ztratil/a občanku?">${esc((koncept || mojeOsobni)?.otazka)}</textarea>
  <label for="oa">Správná odpověď, krátce</label><input id="oa" maxlength="80" required autocomplete="off" value="${esc((koncept || mojeOsobni)?.odpoved)}">
  <button>Uložit otázku</button></form>`;

function osobniBlok() {
  if (stav?.osobniZavreno) return '';
  if (mojeOsobni && !upravujeOsobni) return `<div class="karta"><h2>Tvoje otázka je uložená</h2><p>${esc(mojeOsobni.otazka)}</p><p class="tise">Odpověď: ${esc(mojeOsobni.odpoved)}</p><button type="button" class="druhe" id="uprav">Upravit</button></div>`;
  return formularOsobni();
}
function osobniUdalosti() {
  const f = $('#osobni');
  if (f) f.oninput = () => { koncept = { otazka: $('#oq').value, odpoved: $('#oa').value }; };
  if (f) f.onsubmit = async e => {
    e.preventDefault();
    const otazka = $('#oq').value.trim(), odpoved = $('#oa').value.trim();
    if (!otazka || !odpoved) return;
    upravujeOsobni = false; koncept = null;
    await db.set(`osobni/${pid}`, { otazka, odpoved });
    obrazovka = ''; kresli();
  };
  const u = $('#uprav');
  if (u) u.onclick = () => { upravujeOsobni = true; obrazovka = ''; kresli(); };
}

const poradi = () => {
  const b = stav?.body || {}, ja = b[pid] || 0;
  return { ja, misto: 1 + Object.keys(hraci).filter(p => (b[p] || 0) > ja).length };
};

/** Běžící otázku pauza celou zakryje, jinde je to jen proužek, aby šla dopsat osobní otázka. */
function ukazPauzu() {
  const el = document.getElementById('pauza');
  el.hidden = !(pid && stav?.pauza);
  el.className = stav?.faze === 'otazka' ? 'plna' : '';
  app.inert = !el.hidden && el.className === 'plna';
}

function kresli() {
  ukazPauzu();
  if (!pid || !hraci[pid]) return;
  const f = stav?.faze || 'lobby', K = KOLA[stav?.kolo];
  document.body.dataset.kolo = f === 'lobby' || f === 'konec' ? '' : stav?.kolo || '';
  // překreslovat jen při změně, jinak by se mazal rozepsaný text
  const klic = [f, stav?.kolo, stav?.q?.id, moje ? (moje.meni ? 'meni' : `ma ${moje.v}`) : '', f === 'vysledek' ? JSON.stringify(stav?.vys?.[pid] || 0) : '', ['vysledek', 'zebricek', 'konec'].includes(f) ? JSON.stringify(stav?.body || 0) : '',
    ['lobby', 'kolo', 'zebricek'].includes(f) ? `${!!mojeOsobni}${upravujeOsobni}${!!stav?.osobniZavreno}` : ''].join('|');
  if (klic === obrazovka) return;
  obrazovka = klic;
  document.body.classList.remove('pije');
  const jmeno = esc(hraci[pid].jmeno);

  if (f === 'lobby') {
    app.innerHTML = `<h1>Čau, ${jmeno}!</h1><p>Jsi ve hře. Začneme, až budou všichni.</p>${osobniBlok()}`;
    return osobniUdalosti();
  }
  if (f === 'kolo') {
    app.innerHTML = `${stav.koloN > 1 ? `<p class="nad">Kolo ${stav.koloI} z ${stav.koloN}</p>` : ''}<h1 class="velke">${K.nazev}</h1>
      ${K.pravidla.map(r => `<p>${r}</p>`).join('')}<p class="pivko">${K.pijes}</p>${mojeOsobni ? '' : osobniBlok()}`;
    return osobniUdalosti();
  }
  if (f === 'otazka') {
    const q = stav.q;
    if (q.autor === pid) { app.innerHTML = `<p class="nad">Otázka ${q.i} z ${q.n}</p><h1>Tohle je tvoje otázka</h1><p>${esc(q.text)}</p><p>Teď jen sleduj, kdo tě zná.</p>`; return; }
    if (moje && !moje.meni) {
      app.innerHTML = `<p class="nad">Otázka ${q.i} z ${q.n}</p><h1>Odesláno</h1><p class="moje">${esc(q.vstup === 'cislo' ? fmt(cislo(moje.v)) : moje.v)}</p><p>Čeká se na ostatní.</p><button type="button" class="druhe" id="zmen">Změnit odpověď</button>`;
      $('#zmen').onclick = () => {
        if (stav.pauza || stav.faze !== 'otazka' || stav.konec <= db.now()) return;
        moje = { ...moje, meni: true };      // původní odpověď platí, dokud neodešle novou
        db.set(`odpovedi/${stav.q.id}/${pid}`, moje);
        kresli();
      };
      return;
    }
    const cis = q.vstup === 'cislo';
    app.innerHTML = `<form class="otazka"><p class="nad">Otázka ${q.i} z ${q.n}${q.autorJmeno ? `, ptá se ${esc(q.autorJmeno)}` : ''}</p>
      <h1>${esc(q.text)}</h1>
      <label for="o">${cis ? `Tvůj tip${q.jednotka ? ` (${esc(q.jednotka)})` : ''}` : 'Tvoje odpověď'}</label>
      <input id="o" maxlength="${cis ? 22 : 80}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" ${cis ? 'inputmode="decimal" placeholder="Jen číslo"' : ''} value="${esc(moje?.v)}">
      <p id="nahled" aria-live="polite">&nbsp;</p><button>${moje ? 'Odeslat změnu' : 'Odeslat'}</button></form>`;
    const i = $('#o');
    i.focus({ preventScroll: true });
    if (moje) i.select();
    if (cis) i.oninput = () => {
      const [cela, ...des] = i.value.replace(/\./g, ',').replace(/[^\d,]/g, '').split(',');
      i.value = cela.replace(/\B(?=(\d{3})+$)/g, ' ') + (des.length ? ',' + des.join('') : '');
      const n = cislo(i.value);
      $('#nahled').textContent = n >= 1000 ? slovy(n) : '\u00a0';
    };
    if (cis && moje) i.oninput();
    $('form').onsubmit = e => { e.preventDefault(); if (!odesli()) i.focus(); };
    return;
  }
  if (f === 'kontrola') { app.innerHTML = '<h1>Odpovědi jsou zavřené</h1><p>Koukej na televizi, vyhodnocuje se.</p>'; return; }
  if (f === 'vysledek') {
    const v = stav.vys?.[pid], { ja, misto } = poradi();
    const pata = `<p class="pata">${ja} b. celkem, ${misto}. místo</p>`;
    if (!v) { app.innerHTML = `<h1>Tuhle otázku jsi vynechal/a</h1>${pata}`; return; }
    if (v.p) {
      document.body.classList.add('pije');
      app.innerHTML = `<h1 class="obri">Piješ!</h1><p class="duvod">${esc(v.proc)}</p>${v.b ? `<p>Ale bereš +${v.b} b.</p>` : ''}${pata}`;
    } else app.innerHTML = `<h1 class="obri">+${v.b}</h1><p class="duvod">${esc(v.proc)}</p>${pata}`;
    const zn = stav.q.id;
    if (v.p && posledniVysledek !== zn) navigator.vibrate?.([200, 80, 200, 80, 400]);
    posledniVysledek = zn;
    return;
  }
  if (f === 'zebricek' || f === 'konec') {
    const { ja, misto } = poradi();
    app.innerHTML = `<p class="nad">${f === 'konec' ? 'Konec hry' : 'Průběžné pořadí'}</p><h1 class="obri">${misto}. místo</h1><p class="duvod">${ja} bodů</p>
      ${f === 'konec' ? `<p>${misto === 1 ? 'Vítězství! Teď rozdáváš panáky ty.' : 'Šťastný nový rok!'}</p>` : mojeOsobni ? '' : osobniBlok()}`;
    return osobniUdalosti();
  }
}

function odesli() {
  const i = $('#o'); if (!i || (moje && !moje.meni) || stav.pauza) return false;
  const v = i.value.trim();
  if (!v || (stav.q.vstup === 'cislo' && cislo(v) === null)) return false;
  moje = { v, t: db.now() };
  db.set(`odpovedi/${stav.q.id}/${pid}`, moje);
  kresli();
  return true;
}

function tik() {
  const bezi = stav?.faze === 'otazka' && pid && !stav.pauza;
  casEl.hidden = !bezi;
  if (!bezi) return;
  const zbyva = stav.konec - db.now();
  casEl.firstElementChild.style.width = `${Math.max(0, Math.min(1, zbyva / (stav.cas * 1000))) * 100}%`;
  if (zbyva <= 0) odesli();      // co je napsané, to se počítá, i když jsi nestihl/a kliknout
}
