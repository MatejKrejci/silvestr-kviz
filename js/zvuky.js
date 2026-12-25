// Zvuky hry. Vyrábí je prohlížeč, žádné soubory se nestahují.
let ctx = null, vystup = null;

// zvuk jde pustit až po prvním kliknutí nebo klávese
for (const u of ['pointerdown', 'keydown']) addEventListener(u, () => {
  if (ctx) return ctx.state === 'suspended' && ctx.resume();
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const omezovac = ctx.createDynamicsCompressor(), ozvena = ctx.createDelay(), zpet = ctx.createGain();
  vystup = ctx.createGain(); ozvena.delayTime.value = 0.16; zpet.gain.value = 0.22;
  vystup.connect(omezovac); vystup.connect(ozvena); ozvena.connect(zpet); zpet.connect(ozvena); zpet.connect(omezovac); omezovac.connect(ctx.destination);
}, true);

/** Tón f Hz za „za“ vteřin, dlouhý d. Měkký náběh i konec, aby nelupal. */
function ton(f, za, d, hlas = 0.2, tvar = 'triangle') {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + 0.01 + za;
  o.type = tvar; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(hlas, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(vystup); o.start(t); o.stop(t + d + 0.05);
}
const beh = (tony, krok, d, hlas) => tony.forEach((f, i) => ton(f, i * krok, i === tony.length - 1 ? d * 3 : d, hlas));
const [C4, G4, C5, D5, E5, F5, G5, A5, C6, E6, G6] = [261.6, 392, 523.3, 587.3, 659.3, 698.5, 784, 880, 1046.5, 1318.5, 1568];
const STUPNICE = [C5, D5, E5, G5, A5, C6];

const ZVUKY = {
  pripojen() { ton(E5, 0, 0.14); ton(A5, 0.08, 0.28); },
  kolo() { beh([G4, C5, E5, G5], 0.1, 0.25, 0.2); },
  otazka() { ton(G5, 0, 0.2); ton(C6, 0.13, 0.5); },
  odpoved(kolikata) { ton(STUPNICE[(kolikata - 1) % STUPNICE.length], 0, 0.22, 0.16, 'sine'); },
  tik(zbyva) { const f = { 3: C5, 2: E5, 1: G5 }[zbyva]; ton(f, 0, 0.3, 0.34); ton(f * 2, 0, 0.18, 0.12, 'sine'); },
  gong() { ton(C4 / 2, 0, 1.8, 0.34); ton(G4 / 2, 0, 1.5, 0.24); ton(C4, 0, 1.2, 0.2); ton(E5, 0, 0.6, 0.06, 'sine'); },
  vysledek() { beh([C5, E5, G5], 0.09, 0.22, 0.2); for (const f of [C5, E5, G5, C6]) ton(f, 0.3, 1.1, 0.12); },
  pije() { for (const [za, k] of [[0.75, 1], [0.95, 1.06]]) for (const [f, h] of [[2093, 0.12], [3322, 0.08], [5274, 0.04]]) ton(f * k, za, 0.9, h, 'sine'); },      // ťuknutí skleničkami
  poradi() { beh([C5, D5, E5, G5, A5, C6], 0.075, 0.2, 0.18); },
  vyhra() { for (const [f, za, d] of [[G4, 0, 0.18], [C5, 0.17, 0.18], [E5, 0.34, 0.18], [G5, 0.51, 0.4], [E5, 0.85, 0.18], [G5, 1.02, 0.3]]) { ton(f, za, d, 0.24); ton(f / 2, za, d, 0.14); } for (const f of [C5, E5, G5, C6, E6, G6]) ton(f, 1.36, 2.4, 0.11); },
};
export function zvuk(jmeno, ...a) { if (ctx) ZVUKY[jmeno](...a); }
