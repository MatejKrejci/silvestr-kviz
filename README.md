# Silvestrovský kvíz

Pět kol: 100 Čechů, Krillion, Počítací, Normální kvíz, Osobní otázky. Televize (notebook) vede hru, všichni hrajou z mobilu.

- `tv.html` otevři na notebooku u televize
- `index.html` otevřou hráči z QR kódu

## 1. Firebase (zdarma, plán Spark)

Použij soukromý Google účet, ne firemní.

1. Na https://console.firebase.google.com dej **Create project**. Google Analytics vypni.
2. V menu **Databases & Storage → Realtime Database** dej **Create database**, oblast **Belgium (europe-west1)**, režim **locked**. (Pozor, ne Firestore.)
3. V záložce **Rules** smaž, co tam je, vlož obsah `firebase-pravidla.json` a dej **Publish**.
4. V **Project settings** dole u **Your apps** klikni na ikonu webu `</>`, aplikaci nějak pojmenuj a zkopíruj `firebaseConfig`.
5. Vlož ho do `js/config.js` místo `null`. Musí v něm být řádek `databaseURL`. Když chybí, najdeš adresu nahoře na stránce Realtime Database.

`apiKey` v tomhle configu není heslo a ve veřejném repu být může.

## 2. GitHub Pages

1. Na https://github.com/new založ na soukromém účtu **veřejné** repo, třeba `silvestr-kviz`.
2. Klikni na **uploading an existing file**, otevři složku `silvestr-kviz` ve Finderu, označ všechno uvnitř a přetáhni to do okna. Pak **Commit changes**. `index.html` musí být v repu úplně nahoře, ne v podsložce.
3. **Settings → Pages → Deploy from a branch → main, / (root) → Save**.
4. Do deseti minut to běží na `https://TVOJE-JMENO.github.io/NAZEV-REPA/tv.html`.

## 3. Vlastní otázky

Soubory ve složce `otazky/`, jedna otázka na řádek:

| Soubor | Zápis |
|---|---|
| `sto-cechu.txt` | `Otázka?` nebo `* Otázka?` (hvězdička = málo možností, pro malou partu) |
| `krillion.txt` | `Otázka? = odpověď / jiný zápis \| další odpověď \| další` |
| `pocitaci.txt` | `Otázka? = číslo \| jednotka \| vysvětlení` |
| `kviz.txt` | `Otázka? = odpověď / jiný zápis \| zajímavost` |

Kolem ` = ` a ` / ` musí být mezery. Háčky, velká písmena a drobné překlepy appka odpustí sama. Když řádek napíšeš špatně, TV v lobby ukáže soubor a číslo řádku.

Na GitHubu jde soubor upravit i přímo v prohlížeči: otevři ho, klikni na tužku a dej **Commit changes**.

## 4. Ovládání u televize

- **Co hrajeme?** Na úvodní obrazovce vyber jedno kolo, víc kol, nebo nech všechna. Počet otázek měníš tlačítky − a + (nová hra začíná na 5), čas níž v **Čas na odpověď a zásoba**.
- **Náhodné / malá parta** u 100 Čechů a Krillionu: malá parta losuje jen otázky s málo možnostmi (měsíce, znamení, dny), aby se lidi potkali. V Krillionu to pozná appka sama podle počtu odpovědí (do 14), ve 100 Čechů podle hvězdičky na začátku řádku.
- **Další hra se stejnými lidmi** na konci vrátí všechny do lobby, nikdo nemusí znovu skenovat kód. Body jedou od nuly.
- **Mezerník** posouvá hru dál. Běžící otázku ukončíš jen tlačítkem, ať ji nikdo neutne omylem.
- **Pauza** (tlačítko nebo klávesa P) jde dát kdykoliv. Čas zamrzne a otázka se schová na TV i mobilech. Mezerník pokračuje.
- **Hudba** je vlastní a hraje ji naživo prohlížeč, nic se nestahuje. V lobby přibývají nástroje s hráči, u otázek se střídají tři skladby, které houstnou, jak ubíhá čas a chodí odpovědi, a posledních deset vteřin zrychlují. Při vyhodnocení hraje potichu, v pauze mlčí, vítěz dostane polku. Rozjede se po prvním kliknutí. Vypneš ji tlačítkem nebo klávesou M. Hlasitost nastavíš v `js/hudba.js` nahoře, noty jsou v `js/kapela.js`.
- **Zvuky** (odpočet posledních tří vteřin, odeslaná odpověď, výsledek, pořadí, vítěz) jsou v `js/zvuky.js` a jedou i bez hudby.
- **Ukončit hru** předčasně jde z pauzy. Vyhlásí se vítěz podle dosavadních bodů, rozehraná otázka se nezapočítá.
- **Kontrola odpovědí:** klikni na dvě skupiny a sloučí se, v označené skupině klikni na jméno a oddělí se, tlačítkem uznáš nebo neuznáš.
- **Změna odpovědi:** kdo už odeslal, může dát na mobilu **Změnit odpověď**, dokud běží čas. Když mají odesláno všichni, otázka se zavře za 3 sekundy. Kdo zrovna přepisuje, na toho se počká, nejdýl do konce času.
- **Body autora osobní otázky:** do pěti hráčů 100 za každou správnou odpověď včetně těch, co uznáš ručně. Ve víc lidech míň, aby maximum bylo kolem 300 (v šesti 80, v deseti 40, ve dvanácti 30). Když to ví všichni nebo nikdo, má nulu.
- **Opravit odpovědi** vrátí poslední vyhodnocení, body se přepočítají.
- **Upravit body** (po otázce, po kole i na konci) přepíše komukoliv celkový součet.
- **Jiná otázka** vymění otázku, která se nepovedla.
- Komu spadne mobil, naskenuje QR znovu a zadá stejné jméno. Body mu zůstanou.
- TV jde kdykoliv obnovit, hra pokračuje, kde byla.
- Po hře dej **Smazat data hry z databáze**, zmizí jména i osobní otázky.

## Zkouška bez Firebase

    npm start

a otevři http://localhost:8000/tv.html. Dokud je v `js/config.js` `null`, běží demo: hráče otevírej jako další záložky stejného prohlížeče.

Testy pravidel a otázek: `npm test`
