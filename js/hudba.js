// Hudba na televizi: rozhoduje, co, jak nahlas a jak napínavě kapela hraje. Samotné skladby jsou v kapela.js.
import { postavKapelu } from './kapela.js';

const HLASITOST = 0.5;                      // 0 až 1, celková hlasitost hudby. Zvuky hry to neovlivní
const PREDSTIH = 0.15, SPI = 1.6;           // o kolik vteřin dopředu se plánují noty; když je okno schované, prohlížeč budí stránku jen jednou za vteřinu
const FINIS = 10, ZRYCHLENI = 0.14;         // posledních deset vteřin otázky hudba postupně zrychluje, nakonec o 14 %

let ctx = null, kapela = null, hlasitost = null, chci = null, spustit = 0, zapnuta = true;
try { zapnuta = localStorage.getItem('kviz-hudba') !== 'vyp'; } catch { /* anonymní okno */ }

// prohlížeč pustí zvuk až po prvním kliknutí nebo klávese
for (const u of ['pointerdown', 'keydown']) addEventListener(u, () => {
  if (ctx) return ctx.state === 'suspended' && ctx.resume();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  hlasitost = ctx.createGain(); hlasitost.gain.value = 0;
  const omezovac = ctx.createDynamicsCompressor(); omezovac.threshold.value = -10; omezovac.ratio.value = 6; omezovac.attack.value = 0.004; omezovac.release.value = 0.16;
  hlasitost.connect(omezovac).connect(ctx.destination);
  kapela = postavKapelu(ctx, hlasitost);
  setInterval(krok, 40);
}, true);

function krok() {
  const ted = ctx.currentTime, co = zapnuta && chci?.uroven > 0 ? chci.skladba : null;
  if (co !== kapela.skladba) {
    if (kapela.skladba) { kapela.ticho(chci?.uroven > 0 ? 0.08 : 0.4); spustit = 0; }
    if (!co) return;
    spustit ||= ted + chci.za;
    if (ted < spustit) return;
    spustit = 0; hlasitost.gain.cancelScheduledValues(ted); hlasitost.gain.setValueAtTime(chci.uroven * HLASITOST, ted);
    kapela.hraj(co, ted + 0.05);
  }
  if (!co) return;
  hlasitost.gain.setTargetAtTime(chci.uroven * HLASITOST, ted, 0.12);
  const finis = Math.max(0, 1 - chci.zbyva / FINIS);
  kapela.planuj(ted + (document.hidden ? SPI : PREDSTIH), chci.napeti, 1 + ZRYCHLENI * finis);
}

/** Co má hrát: skladba z kapela.js, uroven 0 až 1 (0 = ticho), napeti 0 až 1 přidává nástroje, zbyva = vteřiny do konce otázky, za = kolik vteřin počkat, než spustí. */
export function hudba(skladba, uroven, { napeti = 0, zbyva = Infinity, za = 0 } = {}) { chci = { skladba, uroven, napeti, zbyva, za }; }
export const jeZapnuta = () => zapnuta;
export function prepniHudbu() {
  zapnuta = !zapnuta;
  try { localStorage.setItem('kviz-hudba', zapnuta ? 'zap' : 'vyp'); } catch { /* nevadí */ }
}
