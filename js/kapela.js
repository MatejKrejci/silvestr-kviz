// Kapela: vlastní skladby a nástroje pro televizi. Všechno hraje naživo prohlížeč z not níž, žádné soubory se nestahují.
//
// Noty: jeden takt = 16 šestnáctin oddělených mezerou. „C5“ zahraje, „.“ mlčí, „-“ drží předchozí tón. Takty dělí „|“.
// Doprovod: 1 = základní tón akordu, 5 = kvinta, 8 = oktáva, a = celý akord.
// Bicí: x = úder, o = slabší úder, h/l = vysoký/nízký dřívko.
// od: od jakého napětí (0 až 1) se nástroj přidá. Napětí roste, jak ubíhá čas na otázku a jak přibývají odpovědi.

const PULTON = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = n => { const [, t, k, o] = /^([A-G])([#b]?)(\d)$/.exec(n); return 12 * (Number(o) + 1) + PULTON[t] + (k === '#' ? 1 : k === 'b' ? -1 : 0); };
const hz = m => 440 * 2 ** ((m - 69) / 12);
const TYPY = { '': [0, 4, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 9: [0, 4, 10, 14] };
/** Akord posazený kolem středního C, ať doprovod neskáče nahoru a dolů. */
function akord(jmeno) {
  const [, t, typ] = /^([A-G][#b]?)(.*)$/.exec(jmeno), zaklad = midi(`${t}2`);
  return { bas: zaklad, tony: TYPY[typ].map(i => { let m = zaklad + i; while (m < 55) m += 12; while (m > 66) m -= 12; return m; }).sort((a, b) => a - b) };
}

export const SKLADBY = {
  lobby: {      // úvodní obrazovka, představení kola a pořadí
    nazev: 'Předpití', tempo: 112, swing: 0.16, hlas: 1,
    akordy: 'C6 | Am7 | Dm7 | G7 | C6 | A7 | Dm7 G7 | C6 | Fmaj7 | Fm6 | C6 | A7 | Dm7 | G7 | C6 | G7',
    party: [
      { hraje: 'marimba', hlas: 0.5, noty: `
        G4 . . C5 . . E5 . . D5 . C5 . . A4 . | . . C5 . . E5 . . G5 . . E5 . . . . | F5 . . F5 . . E5 . . D5 . A4 . . C5 . | B4 . . D5 . . G4 . . . . . G4 A4 B4 . |
        G4 . . C5 . . E5 . . D5 . C5 . . A4 . | . . C#5 . . E5 . . A5 . . G5 . . E5 . | F5 . E5 . D5 . . A4 . . B4 . . D5 . . | C5 . . G4 . . C5 . . . . . . . . . |
        . | . | . | . | . | . | . | . . G4 . . A4 . . B4 . . D5 . . F5 .` },
      { hraje: 'kazoo', hlas: 0.3, noty: `
        . | . | . | . | . | . | . | . . . . . . . . . . G5 - E5 - G5 - |
        A5 - - - - - G5 - F5 - - - E5 - . . | Ab5 - - - - - G5 - F5 - - - D5 - . . | G5 - - . E5 - . G5 - . C6 - - - . . | A5 - - - - . C#5 . E5 - - - . . . . |
        F5 - . F5 - . F5 - E5 - D5 - . . A4 . | B4 - . D5 - . F5 - - - E5 - D5 - . . | E5 - - . C5 - . G4 - . C5 - - - . . | .` },
      { hraje: 'varhany', hlas: 0.34, doprovod: '. . . . a . . . . . . a . . . .' },
      { hraje: 'basa', hlas: 0.75, doprovod: '1 . . 1 . . 5 . 1 . . 5 . . 8 .' },
      { hraje: 'kopak', hlas: 0.9, rytmus: 'x . . . . . x . x . . . . . . .' },
      { hraje: 'tlesk', hlas: 0.5, rytmus: '. . . . x . . . . . . . x . . o' },
      { hraje: 'chrastitko', hlas: 0.3, rytmus: 'o . x . o . x . o . x . o . x o' },
      { hraje: 'zvonec', hlas: 0.2, od: 0.5, rytmus: 'x . . x . . x . . . x . x . . .' },
      { hraje: 'cinka', hlas: 0.13, od: 0.8, arpeggio: '. . 1 . 2 . 3 . . 4 . 3 . 2 . .' },
    ],
  },
  tikot: {      // otázka: plížení s hodinami
    nazev: 'Tikot', tempo: 126, swing: 0, hlas: 1,
    akordy: 'Am | Am | F | E7 | Am | Am | Dm E7 | Am | Dm | Am | B7 | E7 | F | C | Dm E7 | Am',
    party: [
      { hraje: 'drivko', hlas: 0.55, rytmus: 'h . . . l . . . h . . . l . . .' },
      { hraje: 'basa', hlas: 0.8, doprovod: '1 . . . 5 . . . 1 . . 1 5 . . .' },
      { hraje: 'marimba', hlas: 0.55, noty: `
        A4 . C5 . E5 . . C5 . . D#5 E5 . . . . | A4 . C5 . E5 . . A5 . . G5 . E5 . . . | F5 . . E5 . . C5 . A4 . . C5 . . F5 . | E5 . . D5 . . B4 . G#4 . . . . . . . |
        A4 . C5 . E5 . . C5 . . D#5 E5 . . . . | A5 . . G5 . . E5 . . C5 . D5 . E5 . . | F5 . E5 . D5 . F5 . E5 . D5 . B4 . G#4 . | A4 . . E5 . . A4 . . . . . . . . . |
        D5 . F5 . A5 . . F5 . . A5 . . . . . | C5 . E5 . A5 . . E5 . . C5 . . . . . | B4 . D#5 . F#5 . . A5 . . F#5 . D#5 . . . | E5 . G#5 . B5 . . G#5 . . E5 . . . . . |
        A5 . A5 . . G5 . F5 . . C5 . . . . . | G5 . G5 . . A5 . E5 . . C5 . . . . . | F5 . . D5 . . A4 . G#4 . . B4 . . E5 . | A5 . . . E5 . . . A4 . . . . . . .` },
      { hraje: 'pizz', hlas: 0.32, od: 0.2, doprovod: '. . a . . . a . . . a . . . a a' },
      { hraje: 'kopak', hlas: 0.9, od: 0.35, rytmus: 'x . . . x . . . x . . . x . . .' },
      { hraje: 'hajtka', hlas: 0.3, od: 0.35, rytmus: '. . x . . . x . . . x . . . x .' },
      { hraje: 'tlesk', hlas: 0.45, od: 0.5, rytmus: '. . . . x . . . . . . . x . . .' },
      { hraje: 'cinka', hlas: 0.15, od: 0.65, arpeggio: '1 2 3 2 1 2 3 2 1 2 3 2 1 2 3 2' },
      { hraje: 'virbl', hlas: 0.3, od: 0.85, rytmus: 'o . o o x . o . o . o o x . o o' },
    ],
  },
  zavod: {      // otázka: automatová závodní hra
    nazev: 'Závod k lednici', tempo: 136, swing: 0, hlas: 1,
    akordy: 'C | C | Bb | F | C | C | Ab | G | Am | F | C | G | Am | F | Dm | G',
    party: [
      { hraje: 'basa', hlas: 0.7, doprovod: '1 . 8 . 1 . 8 . 1 . 8 . 1 . 8 .' },
      { hraje: 'kopak', hlas: 0.85, rytmus: 'x . . . x . . . x . . . x . . .' },
      { hraje: 'automat', hlas: 0.22, noty: `
        C5 C5 . C5 . E5 . G5 . . E5 . C5 . . . | C5 C5 . C5 . E5 . G5 . . Bb5 . A5 . G5 . | F5 F5 . F5 . D5 . Bb4 . . D5 . F5 . . . | A5 . . G5 . . F5 . . E5 . F5 . . . . |
        C5 C5 . C5 . E5 . G5 . . E5 . C5 . . . | C5 C5 . C5 . E5 . G5 . . C6 . . Bb5 . . | C6 . . Bb5 . . Ab5 . . G5 . Ab5 . . Eb5 . | D5 . . F5 . . G5 . B4 . D5 . G5 . . . |
        E5 - - - . C5 . E5 - - . A5 - - . . | A5 - - G5 - - F5 - . . C5 . F5 . . . | E5 - - - . C5 . E5 - - . G5 - - . . | G5 - - F5 - - D5 - . . B4 . D5 . . . |
        C6 - - - . A5 . C6 - - . B5 - A5 . . | A5 - - G5 - - F5 - . . A5 . C6 . . . | A5 . F5 . D5 . F5 . A5 . F5 . D5 . F5 . | B5 . G5 . D5 . G5 . B5 . . . G5 . . .` },
      { hraje: 'hajtka', hlas: 0.3, od: 0.2, rytmus: 'o . x . o . x . o . x . o . x .' },
      { hraje: 'tlesk', hlas: 0.5, od: 0.35, rytmus: '. . . . x . . . . . . . x . . .' },
      { hraje: 'varhany', hlas: 0.26, od: 0.45, doprovod: '. . a . . . a . . . a . . . a .' },
      { hraje: 'cinka', hlas: 0.14, od: 0.65, arpeggio: '1 . 2 3 . 2 1 . 3 . 2 3 . 2 3 .' },
      { hraje: 'virbl', hlas: 0.3, od: 0.85, rytmus: 'o o . o x . o o o o . o x o x o' },
    ],
  },
  samba: {      // otázka: karneval v obýváku
    nazev: 'Obýváková samba', tempo: 118, swing: 0.06, hlas: 0.92,
    akordy: 'Gm7 | C9 | Gm7 | C9 | Bb | F | A7 | D7 | Gm7 | C9 | Gm7 | C9 | Bb | F | A7 | D7',
    party: [
      { hraje: 'basa', hlas: 0.8, doprovod: '1 . . 5 . . 8 . 8 . . 5 . . 1 .' },
      { hraje: 'chrastitko', hlas: 0.34, rytmus: 'x o o x x o o x x o o x x o o x' },
      { hraje: 'kopak', hlas: 0.8, rytmus: 'x . . o x . . o x . . o x . . o' },
      { hraje: 'pistala', hlas: 0.3, noty: `
        D5 . . F5 . . G5 - - . F5 G5 - . . . | E5 . . G5 . . Bb5 - - . A5 . G5 . E5 . | D5 . . F5 . . G5 . . Bb5 . . A5 . G5 . | E5 - - - . . C5 . D5 . E5 . G5 - . . |
        F5 . . D5 . . Bb4 . . D5 . F5 . . A5 . | A5 . . G5 . . F5 - - . C5 . . . F5 . | E5 . . G5 . . A5 . C#5 . . E5 - - . . | F#5 . . A5 . . C6 - - . A5 . F#5 . . . |
        G5 G5 . G5 . . F5 . . D5 - - . . . . | G5 G5 . G5 . . E5 . . C5 - - . . . . | G5 G5 . G5 . . Bb5 . . A5 . G5 . . . . | E5 . G5 . . Bb5 . . A5 . . G5 - . . . |
        D5 . . F5 . . Bb5 - - . A5 . F5 . . . | C5 . . F5 . . A5 - - . G5 . F5 . . . | C#5 . E5 . G5 . . E5 . G5 . A5 - . . . | D5 . F#5 . A5 . . F#5 . A5 . C6 - . . .` },
      { hraje: 'varhany', hlas: 0.3, od: 0.2, doprovod: 'a . . a . . a . . . a . a . . .' },
      { hraje: 'zvonec', hlas: 0.22, od: 0.35, rytmus: 'x . x . . x . x . x . . x . x .' },
      { hraje: 'bubinek', hlas: 0.5, od: 0.45, rytmus: '. . h . . . l l . . h . . . l l' },
      { hraje: 'marimba', hlas: 0.3, od: 0.65, arpeggio: '1 . 3 . 2 . 3 1 . 3 . 2 . 3 . 2' },
      { hraje: 'virbl', hlas: 0.28, od: 0.85, rytmus: 'x o o x o o x o o x o o x o x o' },
    ],
  },
  pohoda: {     // kontrola odpovědí a výsledek: detektiv vyšetřuje, kdo pije
    nazev: 'Kdo pije', tempo: 104, swing: 0.3, hlas: 1.25,
    akordy: 'Am | Am | Dm | Am | F7 | E7 | Am | E7',
    party: [
      { hraje: 'basa', hlas: 0.68, noty: `
        A2 . . . C3 . . . D3 . . . D#3 . . E3 | E3 . . . D3 . . . C3 . . . B2 . . A2 | D3 . . . F3 . . . A3 . . . G#3 . . G3 | A2 . . . C3 . . . E3 . . . C3 . . A2 |
        F2 . . . A2 . . . C3 . . . D#3 . . C3 | E2 . . . G#2 . . . B2 . . . D3 . . B2 | A2 . . . E3 . . . G3 . . . F#3 . . F3 | E3 . . . D3 . . . B2 . . . G#2 . . .` },
      { hraje: 'marimba', hlas: 0.5, noty: `
        . . . . E5 . . E5 D#5 . . E5 . . . . | . . . . A5 . . G5 . . E5 . . . . . | . . . . F5 . . F5 E5 . . F5 . . . . | . . . . E5 . . C5 . . A4 . . . . . |
        . . . . A5 . . A5 G5 . . A5 . . . . | . . . . G#5 . . B5 . . E5 . . . . . | A4 . . C5 . . E5 . . G5 . . F#5 . . . | E5 . . . . . . . E5 . G#5 . B5 . . .` },
      { hraje: 'pistala', hlas: 0.2, noty: `
        . | . . . . . . . . . . . . E5 - A5 - | . | . . . . . . . . . . . . C5 - E5 - | . | . . . . . . . . . . . . G#5 - B5 - | . | .` },
      { hraje: 'elpiano', hlas: 0.3, doprovod: '. . . . . . a - . . . . . . a -' },
      { hraje: 'drivko', hlas: 0.45, rytmus: '. . . . h . . . . . . . h . . .' },
      { hraje: 'hajtka', hlas: 0.22, rytmus: 'x . . . x . . x x . . . x . . x' },
      { hraje: 'kopak', hlas: 0.5, rytmus: 'x . . . . . . . x . . . . . . .' },
    ],
  },
  polka: {      // vyhlášení vítěze
    nazev: 'Vítězná polka', tempo: 124, swing: 0, hlas: 0.85,
    akordy: 'C | C | G7 | G7 | C | F | C G7 | C | F | F | C7 | C7 | F | Bb | F C7 | F',
    party: [
      { hraje: 'tuba', hlas: 0.8, doprovod: '1 - . . 5 - . . 1 - . . 5 - . .' },
      { hraje: 'harmonika', hlas: 0.24, doprovod: '. . a . . . a . . . a . . . a .' },
      { hraje: 'kopak', hlas: 0.8, rytmus: 'x . . . x . . . x . . . x . . .' },
      { hraje: 'virbl', hlas: 0.34, rytmus: '. . x . . . x . . . x . . . x o' },
      { hraje: 'kazoo', hlas: 0.32, noty: `
        E5 - G5 - G5 - E5 - C5 - E5 - G5 - . . | A5 - G5 - E5 - G5 - C6 - - - . . G5 - | F5 - A5 - A5 - F5 - D5 - F5 - A5 - . . | B5 - A5 - F5 - D5 - G5 - - - . . G5 - |
        E5 - G5 - G5 - E5 - C5 - E5 - G5 - . . | A5 - C6 - C6 - A5 - F5 - A5 - C6 - . . | G5 - E5 - C5 - E5 - D5 - F5 - B4 - D5 - | C5 - - - E5 - G5 - C6 - - - . . . . |
        . | . | . | . | . | . | . | .` },
      { hraje: 'harmonika', hlas: 0.36, noty: `
        . | . | . | . | . | . | . | . |
        C6 - - - A5 - - - F5 - - - A5 - C6 - | D6 - C6 - A5 - - - . . . . F5 - A5 - | Bb5 - - - G5 - - - E5 - - - G5 - Bb5 - | C6 - Bb5 - G5 - - - . . . . E5 - G5 - |
        A5 - - - F5 - - - C5 - - - F5 - A5 - | D6 - - - Bb5 - - - F5 - - - Bb5 - D6 - | C6 - A5 - F5 - A5 - G5 - Bb5 - E5 - G5 - | F5 - - - A5 - C6 - F5 - - - G5 - G5 -` },
      { hraje: 'tlesk', hlas: 0.3, rytmus: '. . . . x . . . . . . . x . . .' },
    ],
  },
};
export const OTAZKOVE = ['tikot'];      // co hraje při otázkách. Když jich sem dáš víc ('zavod', 'samba'), budou se střídat

// ---------- z not na kroky ----------
const kroky = takt => { const k = takt.trim().split(/\s+/); return k.length === 1 ? Array(16).fill('.') : k; };
function rozeber(s) {
  const akordy = s.akordy.split('|').map(t => t.trim().split(/\s+/).map(akord));
  const party = s.party.map(p => {
    const takty = (p.noty || p.doprovod || p.arpeggio || p.rytmus).split('|').map(kroky);
    if (takty.some(t => t.length !== 16) || (p.noty && takty.length !== akordy.length)) throw new Error(`Skladba ${s.nazev}, ${p.hraje}: špatný počet not nebo taktů`);
    const k = takty.flat();
    return { ...p, delka: k.length, kroky: k.map((z, i) => { if (z === '.' || z === '-') return null; let d = 1; while (k[i + d] === '-') d++; return { z, d }; }) };
  });
  return { ...s, party, kroku: akordy.length * 16, akord: i => { const t = akordy[i >> 4]; return t[Math.floor((i % 16) / 16 * t.length)]; } };
}

// ---------- nástroje ----------
function nastroje(ctx) {
  const sum = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = sum.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  /** Obálka: rychlý náběh, dozvuk do ticha. drzi = jak dlouho zůstane naplno. */
  const obalka = (kam, t, h, dozvuk, nabeh = 0.004, drzi = 0) => {
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(h, t + nabeh);
    if (drzi) g.gain.setValueAtTime(h, t + nabeh + drzi);
    g.gain.exponentialRampToValueAtTime(h / 1000, t + nabeh + drzi + dozvuk); g.connect(kam); return g;
  };
  const kmit = (kam, t, konec, tvar, f, ladit = 0) => { const o = ctx.createOscillator(); o.type = tvar; o.frequency.value = f; o.detune.value = ladit; o.connect(kam); o.start(t); o.stop(konec); return o; };
  const filtr = (kam, typ, f, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = typ; b.frequency.value = f; b.Q.value = q; b.connect(kam); return b; };
  const sumi = (kam, t, delka) => { const s = ctx.createBufferSource(); s.buffer = sum; s.loop = true; s.connect(kam); s.start(t, Math.random() * 0.9); s.stop(t + delka); };
  const vibrato = (o, t, konec, hloubka, rychlost, za = 0.12) => { const l = ctx.createOscillator(), g = ctx.createGain(); l.frequency.value = rychlost; g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + za); g.gain.linearRampToValueAtTime(hloubka, t + za + 0.12); l.connect(g).connect(o.detune); l.start(t); l.stop(konec); };

  return {
    marimba(kam, t, f, h) { kmit(obalka(kam, t, h, 0.42, 0.002), t, t + 0.5, 'sine', f); kmit(obalka(kam, t, h * 0.35, 0.09, 0.001), t, t + 0.12, 'sine', f * 4); kmit(obalka(kam, t, h * 0.12, 0.3, 0.002), t, t + 0.35, 'triangle', f * 2); },
    cinka(kam, t, f, h) { kmit(obalka(kam, t, h, 0.9, 0.002), t, t + 1, 'sine', f * 2); kmit(obalka(kam, t, h * 0.3, 0.25, 0.001), t, t + 0.3, 'sine', f * 5.4); },
    pizz(kam, t, f, h) { const g = obalka(kam, t, h, 0.16, 0.003), b = filtr(g, 'lowpass', 1800); kmit(b, t, t + 0.2, 'sawtooth', f, -5); kmit(b, t, t + 0.2, 'triangle', f, 5); },
    /** Kazoo: bzučivá pila protažená nosem, na začátku tónu trochu podjede. */
    kazoo(kam, t, f, h, d) {
      const g = obalka(kam, t, h, 0.07, 0.02, Math.max(0.05, d - 0.07)), konec = t + d + 0.12, a = filtr(g, 'bandpass', 1150, 1.1), b = filtr(g, 'bandpass', 2700, 2.2);
      for (const [tvar, l] of [['sawtooth', 0], ['square', 9]]) { const o = kmit(a, t, konec, tvar, f, l); o.connect(b); o.frequency.setValueAtTime(f * 0.94, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05); vibrato(o, t, konec, 28, 6); }
    },
    pistala(kam, t, f, h, d) { const g = obalka(kam, t, h, 0.09, 0.015, Math.max(0.04, d - 0.05)), konec = t + d + 0.15; const o = kmit(g, t, konec, 'sine', f * 2); vibrato(o, t, konec, 30, 6.5); kmit(g, t, konec, 'triangle', f); sumi(filtr(obalka(kam, t, h * 0.35, 0.05, 0.004), 'bandpass', f * 2, 3), t, 0.08); },
    automat(kam, t, f, h, d) { const g = obalka(kam, t, h, 0.08, 0.002, Math.max(0.05, d - 0.06)), konec = t + d + 0.12, b = filtr(g, 'lowpass', 4200); kmit(b, t, konec, 'square', f, -4); kmit(b, t, konec, 'square', f, 6); },
    varhany(kam, t, f, h) { const g = obalka(kam, t, h, 0.09, 0.004, 0.05), b = filtr(g, 'lowpass', 2600); kmit(b, t, t + 0.16, 'sawtooth', f, -7); kmit(b, t, t + 0.16, 'square', f, 7); },
    elpiano(kam, t, f, h, d) { kmit(obalka(kam, t, h, Math.max(0.5, d * 1.4), 0.006), t, t + Math.max(0.6, d * 1.5), 'sine', f); kmit(obalka(kam, t, h * 0.25, 0.3, 0.002), t, t + 0.35, 'sine', f * 3); },
    harmonika(kam, t, f, h, d) { const g = obalka(kam, t, h, 0.06, 0.015, Math.max(0.05, d - 0.06)), konec = t + d + 0.1, b = filtr(g, 'lowpass', 3000); for (const l of [-14, 0, 13]) kmit(b, t, konec, 'sawtooth', f, l); },
    basa(kam, t, f, h, d) { const g = obalka(kam, t, h, 0.16, 0.004, Math.max(0.06, d * 0.5)), b = filtr(g, 'lowpass', 900, 3), konec = t + d + 0.3; b.frequency.setValueAtTime(1500, t); b.frequency.exponentialRampToValueAtTime(320, t + 0.14); kmit(b, t, konec, 'sawtooth', f); kmit(g, t, konec, 'sine', f); },
    tuba(kam, t, f, h, d) { const g = obalka(kam, t, h, 0.1, 0.02, d * 0.8), konec = t + d + 0.2; kmit(filtr(g, 'lowpass', 480, 1.5), t, konec, 'sawtooth', f); kmit(g, t, konec, 'triangle', f); },
    kopak(kam, t, f, h) { const o = kmit(obalka(kam, t, h, 0.24, 0.002), t, t + 0.3, 'sine', 150); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.09); sumi(filtr(obalka(kam, t, h * 0.25, 0.015, 0.001), 'highpass', 1500), t, 0.03); },
    virbl(kam, t, f, h) { sumi(filtr(obalka(kam, t, h, 0.12, 0.001), 'highpass', 1700), t, 0.16); kmit(obalka(kam, t, h * 0.7, 0.07, 0.001), t, t + 0.1, 'triangle', 190); },
    tlesk(kam, t, f, h) { const b = filtr(kam, 'bandpass', 1500, 0.9); for (const za of [0, 0.011, 0.023]) sumi(obalka(b, t + za, h * 1.6, za ? 0.12 : 0.012, 0.001), t + za, 0.16); },
    hajtka(kam, t, f, h) { sumi(filtr(obalka(kam, t, h, 0.045, 0.001), 'highpass', 7500), t, 0.07); },
    chrastitko(kam, t, f, h) { sumi(filtr(obalka(kam, t, h, 0.05, 0.014), 'bandpass', 6200, 1.1), t, 0.09); },
    drivko(kam, t, f, h, d, z) { const v = z === 'h' ? 1250 : 880; kmit(obalka(kam, t, h, 0.05, 0.001), t, t + 0.08, 'sine', v); kmit(obalka(kam, t, h * 0.4, 0.02, 0.001), t, t + 0.04, 'triangle', v * 2.7); },
    bubinek(kam, t, f, h, d, z) { const v = z === 'h' ? 330 : 215, o = kmit(obalka(kam, t, h, 0.16, 0.002), t, t + 0.2, 'sine', v); o.frequency.setValueAtTime(v * 1.3, t); o.frequency.exponentialRampToValueAtTime(v, t + 0.03); },
    zvonec(kam, t, f, h) { const b = filtr(obalka(kam, t, h, 0.13, 0.001), 'bandpass', 900, 1.2); kmit(b, t, t + 0.18, 'square', 562); kmit(b, t, t + 0.18, 'square', 845); },
  };
}
const STRANA = { marimba: -0.2, pistala: 0.1, cinka: 0.4, varhany: 0.3, pizz: 0.3, harmonika: 0.2, hajtka: 0.25, chrastitko: -0.35, zvonec: -0.4, bubinek: 0.35, drivko: 0.15 };
const SILA = { basa: 0.42, tuba: 0.38, marimba: 1.35, kazoo: 1.15, pistala: 1.1, cinka: 1.4, pizz: 1.9, varhany: 0.75, harmonika: 0.95, elpiano: 1.3, hajtka: 2.6, chrastitko: 2.4, tlesk: 1.7, virbl: 1.5, drivko: 1.7, zvonec: 1.5, bubinek: 1.2 };      // srovnání hlasitosti nástrojů mezi sebou
const DOZVUK = { marimba: 0.25, cinka: 0.45, pistala: 0.3, kazoo: 0.14, automat: 0.16, tlesk: 0.2, drivko: 0.35, elpiano: 0.2, pizz: 0.2, harmonika: 0.15, virbl: 0.1 };

/** Kapela hraje do uzlu „vystup“. planuj(t) zahraje všechno do času t, volá se pořád dokola s malým předstihem. */
export function postavKapelu(ctx, vystup) {
  const hraje = nastroje(ctx), rozebrane = {};
  const sal = ctx.createConvolver(), ozvena = ctx.createBuffer(2, ctx.sampleRate * 1.1, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ozvena.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5; }
  sal.buffer = ozvena; sal.connect(vystup);
  let s = null, krok = 0, dalsi = 0, podium = null;

  function postavPodium() {
    const suchy = ctx.createGain(), mokry = ctx.createGain(), kanaly = {};
    suchy.connect(vystup); mokry.connect(sal);
    return {
      kanal: n => kanaly[n] ??= (() => { const g = ctx.createGain(), p = ctx.createStereoPanner(); g.gain.value = SILA[n] || 1; p.pan.value = STRANA[n] || 0; g.connect(p).connect(suchy); if (DOZVUK[n]) { const m = ctx.createGain(); m.gain.value = DOZVUK[n]; p.connect(m).connect(mokry); } return g; })(),
      sklid(t, za) { for (const g of [suchy, mokry]) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + za); } setTimeout(() => { suchy.disconnect(); mokry.disconnect(); }, (za + 0.3) * 1000); },
    };
  }
  function zahraj(i, t, delka, napeti) {
    for (const p of s.party) {
      const k = napeti >= (p.od || 0) && p.kroky[i % p.delka]; if (!k) continue;
      const kam = podium.kanal(p.hraje), d = k.d * delka, h = p.hlas * s.hlas * (k.z === 'o' ? 0.45 : 1), a = s.akord(i), ton = (m, x = h) => hraje[p.hraje](kam, t, hz(m), x, d, k.z);
      if (p.rytmus) ton(60);
      else if (p.noty) ton(midi(k.z));
      else if (p.arpeggio) ton(a.tony[(k.z - 1) % a.tony.length] + 12);
      else if (k.z === 'a') for (const m of a.tony) ton(m, h * 0.6);
      else ton(a.bas + { 1: 0, 5: 7, 8: 12 }[k.z]);
    }
  }
  return {
    get skladba() { return s?.id || null; },
    /** Spustí skladbu od začátku v čase t. */
    hraj(id, t) { this.ticho(); s = { ...(rozebrane[id] ??= rozeber(SKLADBY[id])), id }; krok = 0; dalsi = t; podium = postavPodium(); },
    ticho(za = 0.08) { podium?.sklid(ctx.currentTime, za); podium = s = null; },
    planuj(doKdy, napeti = 0, rychlost = 1) {
      if (s && dalsi < ctx.currentTime - 0.2) dalsi = ctx.currentTime + 0.03;      // notebook se zasekl: nedohánět, co mělo zaznít
      while (s && dalsi < doKdy) {
        const delka = 60 / (s.tempo * rychlost) / 4;
        zahraj(krok, dalsi + (krok % 2 ? delka * s.swing : 0), delka, napeti);
        dalsi += delka; krok = (krok + 1) % s.kroku;
      }
    },
  };
}
