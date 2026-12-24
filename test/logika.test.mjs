// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { norm, preklepy, najdi, seskup, cislo, slovy, fmt } from '../js/text.js';
import { KOLA, vyhodnot, oboduj, nactiOtazky, vylosuj } from '../js/pravidla.js';

const od = o => Object.fromEntries(Object.entries(o).map(([p, v]) => [p, { v }]));
const nacti = t => nactiOtazky(t, readFileSync(new URL(`../otazky/${KOLA[t].soubor}`, import.meta.url), 'utf8'));

test('totéž slovo jinak napsané', () => {
  for (const [a, b] of [['pivo', 'Pívo'], ['pivo', 'Pivko'], ['Coca-Cola', 'cocacola'], ['Leonardo DiCaprio', 'leonardo di caprio'], ['Kilimandžáro', 'kilimandzaro'], ['tři', '3'], ['1 000', '1000'], ['Hřebejk', 'Hrebjek']])
    assert.ok(preklepy(a, b) < Infinity, `${a} ~ ${b}`);
});
test('co totéž není', () => {
  for (const [a, b] of [['1988', '1989'], ['pivo', 'víno'], ['pes', 'les'], ['Rakousko', 'Rusko'], ['', 'x'], ['?', '!'], ['Uran', 'Neptun']])
    assert.equal(preklepy(a, b), Infinity, `${a} x ${b}`);
});
test('přesná shoda má přednost před překlepem', () => {
  const s = [['Írán'], ['Irák'], ['Slovinsko'], ['Slovensko']];
  assert.equal(najdi('irak', s), 1); assert.equal(najdi('iran', s), 0); assert.equal(najdi('slovensko', s), 3);
  assert.equal(najdi('irax', s), -1);
});
test('čísla', () => {
  assert.equal(cislo('1 500 000'), 1500000); assert.equal(cislo('3,5'), 3.5); assert.equal(cislo('1.500'), 1500);
  assert.equal(cislo('abc'), null); assert.equal(cislo(''), null); assert.equal(cislo('-5'), null);
  assert.equal(slovy(1234567), '1,234567 milionu'); assert.equal(fmt(3486938).replace(/\s/g, ' '), '3 486 938'); assert.equal(fmt(22.5 - 22.4), '0,1');
  assert.equal(slovy(1500000), '1,5 milionu'); assert.equal(slovy(2000), '2 tisíce'); assert.equal(slovy(5e9), '5 miliard');
});
test('100 Čechů: největší skupina 100, menší míň, sólo pije', () => {
  const r = vyhodnot('sto', {}, od({ a: 'Pivo', b: 'pivko', c: 'pívo', d: 'rum', e: 'Rum', f: 'gin' }), [...'abcdefg']);
  const v = oboduj('sto', r);
  assert.deepEqual([v.a.b, v.b.b, v.d.b, v.f.b], [100, 100, 40, 0]);
  assert.deepEqual([v.a.p, v.d.p, v.f.p, v.g.p], [false, false, true, true]);
});
test('100 Čechů: když se neshodne nikdo, pijou všichni', () => {
  const v = oboduj('sto', vyhodnot('sto', {}, od({ a: 'x1', b: 'kolo', c: 'dům' }), [...'abc']));
  assert.ok(Object.values(v).every(x => x.b === 0 && x.p));
});
test('Krillion: unikát bere nejvíc, chyba a dav pijou', () => {
  const q = { odpovedi: [['Merkur'], ['Venuše'], ['Mars']] };
  const v = oboduj('krillion', vyhodnot('krillion', q, od({ a: 'mars', b: 'Mars', c: 'mars', d: 'Venuse', e: 'Pluto' }), [...'abcdef']));
  assert.deepEqual([v.a.b, v.a.p, v.d.b, v.d.p, v.e.b, v.e.p, v.f.p], [50, true, 100, false, 0, true, true]);
});
test('Počítací: pořadí, remíza, přesný zásah, poslední pije', () => {
  const v = oboduj('pocitaci', vyhodnot('pocitaci', { cislo: 100 }, od({ a: '100', b: '90', c: '110', d: '150', e: '9 000' }), [...'abcdef']));
  assert.deepEqual([v.a.b, v.b.b, v.c.b, v.d.b, v.e.b], [150, 60, 60, 0, 0]);
  assert.deepEqual([v.a.p, v.d.p, v.e.p, v.f.p], [false, false, true, true]);
  const s = oboduj('pocitaci', vyhodnot('pocitaci', { cislo: 5 }, od({ a: '4', b: '6' }), ['a', 'b']));
  assert.ok(!s.a.p && !s.b.p && s.a.b === 100 && s.b.b === 100);
});
test('Kvíz: pije se, jen když to aspoň polovina věděla', () => {
  const q = { odpovedi: [['Karel Čapek', 'Čapek']] };
  const tezke = oboduj('kviz', vyhodnot('kviz', q, od({ a: 'capek', b: 'Hašek', c: 'nevím' }), [...'abc']));
  assert.deepEqual([tezke.a.b, tezke.b.p], [100, false]);
  const lehke = oboduj('kviz', vyhodnot('kviz', q, od({ a: 'capek', b: 'Karel Capek', c: 'nevím' }), [...'abc']));
  assert.deepEqual([lehke.c.b, lehke.c.p], [0, true]);
});
test('Osobní: autor bere podle toho, kolik lidí to ví, ale ne všichni a ne nikdo', () => {
  const q = { odpovedi: [['Brno']] }, h = [...'abcde'];
  const kolo = o => oboduj('osobni', vyhodnot('osobni', q, od(o), h), 'x');
  const vetsina = kolo({ a: 'brno', b: 'Brno', c: 'brno', d: 'brno', e: 'Praha' });
  assert.deepEqual([vetsina.x.b, vetsina.x.p, vetsina.a.b, vetsina.e.p], [100, false, 100, true]);
  assert.equal(kolo({ a: 'brno', b: 'x', c: 'y', d: 'z', e: 'Praha' }).x.b, 30);
  const vsichni = kolo({ a: 'brno', b: 'brno', c: 'brno', d: 'brno', e: 'brno' });
  assert.deepEqual([vsichni.x.b, vsichni.x.p], [0, false]);
  // hostitel uzná poslední špatnou odpověď: hráč dostane 100 a autor o body nesmí přijít
  const r = vyhodnot('osobni', q, od({ a: 'brno', b: 'brno', c: 'brno', d: 'brno', e: 'v Brně na Lesné' }), h);
  assert.equal(oboduj('osobni', r, 'x').x.b, 100); r.skupiny.find(g => !g.ok).ok = true;
  const uznano = oboduj('osobni', r, 'x'); assert.deepEqual([uznano.e.b, uznano.x.b, uznano.x.p], [100, 100, false]);
  for (let n = 1; n <= 5; n++) for (let dobre = 0; dobre < n; dobre++) {      // uznání autorovi nikdy neubere, ať hraje kolik chce lidí
    const l = h.slice(0, n), s = vyhodnot('osobni', q, od(Object.fromEntries(l.map((p, i) => [p, i < dobre ? 'Brno' : `mimo ${'xyzuv'[i].repeat(6)}`]))), l);
    for (let pred = oboduj('osobni', s, 'x').x.b, g; g = s.skupiny.find(y => !y.ok);) { g.ok = true; const po = oboduj('osobni', s, 'x').x.b; assert.ok(po >= pred && po <= 100, `${n} lidí, ${dobre} dobře: ${pred} -> ${po}`); pred = po; }
  }
  const nikdo = kolo({ a: 'Praha' });
  assert.deepEqual([nikdo.x.b, nikdo.x.p, nikdo.a.p], [0, true, false]);
});
test('soubory s otázkami jsou v pořádku', () => {
  for (const t of ['sto', 'krillion', 'pocitaci', 'kviz']) {
    const { otazky, chyby } = nacti(t);
    assert.deepEqual(chyby, []);
    assert.ok(otazky.length >= 50, `${t}: ${otazky.length}`);
    assert.equal(new Set(otazky.map(q => q.id)).size, otazky.length, `${t}: duplicitní otázka`);
    console.log(t, otazky.length);
    for (const q of otazky) {
      if (t === 'krillion') assert.ok(q.odpovedi.length >= 5, q.text);
      const videno = new Map();
      (q.odpovedi || []).forEach((alts, i) => alts.forEach(a => {
        const k = a.toLowerCase();
        assert.ok(norm(a), `${q.text}: prázdná odpověď ${a}`);
        assert.ok(!videno.has(k) || videno.get(k) === i, `${q.text}: „${a}“ je tam dvakrát`);
        videno.set(k, i);
        assert.equal(najdi(a, q.odpovedi), i, `${q.text}: „${a}“ se nenajde`);
      }));
    }
  }
});
test('otázky pro malou partu', () => {
  for (const t of ['sto', 'krillion']) {
    const { otazky } = nacti(t), mala = otazky.filter(q => q.mala);
    assert.ok(mala.length >= 40 && mala.length < otazky.length, `${t}: ${mala.length} z ${otazky.length}`);
    assert.ok(otazky.every(q => !q.text.startsWith('*')), 'hvězdička nepatří do textu');
    assert.ok(mala.some(q => /měsíc v roce/.test(q.text)) && mala.some(q => /znamení zvěrokruhu/.test(q.text)));
  }
  assert.equal(nactiOtazky('sto', '* A?').otazky[0].id, nactiOtazky('sto', 'A?').otazky[0].id);
});
test('losování neopakuje, dokud je z čeho brát', () => {
  const o = Array.from({ length: 10 }, (_, i) => ({ id: String(i) }));
  const v = vylosuj(o, 5, new Set(['0', '1', '2', '3', '4']));
  assert.deepEqual(v.map(x => x.id).sort(), ['5', '6', '7', '8', '9']);
});
