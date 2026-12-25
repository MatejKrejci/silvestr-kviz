// Hudba na pozadí přes přehrávač YouTube. Hraje v kuse celou hru a jen se plynule zeslabuje a zesiluje. Nic se nestahuje. Když YouTube nejede, hraje se bez ní.
const VIDEO = 'XwHrhTn4n5M';      // Kahoot!: The 20 Second Answer Medley. Jiná písnička: sem patří to, co je v odkazu za „watch?v=“
const HLASITOST = 60;             // 0 až 100
const KONEC = 43;                 // ve které vteřině se plynule vrátit na začátek (tady má skladba předěl); Infinity = hrát až do konce
const KROK = 50, SKOK = 3;        // ms mezi kroky, o kolik se v jednom kroku změní hlasitost (celý přechod trvá asi vteřinu)

const okno = document.getElementById('hudba');
let prehravac = null, uroven = 0, ted = 0, bezi = false, zacalo = false, zapnuta = true, chyby = 0, preskok = 0, zaloha = null;
try { zapnuta = localStorage.getItem('kviz-hudba') !== 'vyp'; } catch { /* anonymní okno */ }

function nacti() {
  if (nacti.uz) return; nacti.uz = true;
  window.onYouTubeIframeAPIReady = () => {
    const p = new YT.Player(okno.firstElementChild, {
      width: '100%', height: '100%', videoId: VIDEO, host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, rel: 0, disablekb: 1 },
      events: {
        onReady() { prehravac = p; p.getIframe().tabIndex = -1; setInterval(krok, KROK); },
        onStateChange(e) {
          if (e.data === YT.PlayerState.PLAYING) { zacalo = true; chyby = 0; okno.classList.remove('ukaz'); if (!bezi) p.pauseVideo(); }
          if (e.data === YT.PlayerState.ENDED && bezi) naZacatek();
        },
        /** Výpadek uprostřed: načte písničku znovu. Když nejde třikrát po sobě ani začít, hraje se bez ní. */
        onError(e) {
          console.warn('Hudba nejde přehrát, YouTube hlásí chybu', e.data);
          if (++chyby >= 3) { prehravac = null; okno.classList.remove('ukaz'); return; }
          setTimeout(() => { nastav(0); if (bezi) p.loadVideoById(VIDEO); else p.cueVideoById(VIDEO); }, 500);
        },
      },
    });
  };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
  document.head.append(s);
}

function nastav(h) { ted = h; prehravac?.setVolume(Math.round(h)); }
function naZacatek() { preskok = Date.now() + 1500; nastav(0); prehravac.seekTo(0, true); prehravac.playVideo(); }

function krok() {
  if (!prehravac) return;
  let cil = zapnuta ? uroven * HLASITOST : 0;
  if (cil > 0 && !bezi) { bezi = true; nastav(0); prehravac.playVideo(); }
  if (!bezi) return;
  if (cil === 0 && ted === 0) { bezi = false; return prehravac.pauseVideo(); }
  if (Date.now() > preskok) {
    const t = prehravac.getCurrentTime();
    if (t >= KONEC) return naZacatek();
    if (t > KONEC - 1) cil = 0;
  }
  if (cil !== ted) nastav(ted + Math.max(-SKOK, Math.min(SKOK, cil - ted)));
}

/** 0 = ztlumit a zastavit, 1 = naplno. */
export function hudba(u) { uroven = u; }
export const jeZapnuta = () => zapnuta;
export function prepniHudbu() {
  zapnuta = !zapnuta;
  try { localStorage.setItem('kviz-hudba', zapnuta ? 'zap' : 'vyp'); } catch { /* nevadí */ }
  if (zapnuta) nacti();
}

// Prohlížeč pustí zvuk až po prvním kliknutí nebo klávese. Safari někdy chce klik přímo do videa, jen tehdy se přehrávač ukáže.
for (const u of ['pointerdown', 'keydown']) addEventListener(u, () => {
  if (zacalo) return;
  if (bezi) prehravac?.playVideo();
  zaloha ??= setTimeout(() => { zaloha = null; if (prehravac && bezi && !zacalo) okno.classList.add('ukaz'); }, 6000);
});
// kliknutí do videa by přehrávači nechalo klávesnici a mezerník by neposouval hru
addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') { document.activeElement.blur(); focus(); } }, 300));

if (zapnuta) nacti();
