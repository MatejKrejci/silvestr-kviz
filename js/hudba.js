// Hudba k otázkám přes oficiální přehrávač YouTube. Nic se nestahuje. Když YouTube nejede, hraje se prostě bez hudby.
const VIDEO = 'XwHrhTn4n5M';      // Kahoot!: The 20 Second Answer Medley. Jiná písnička: sem patří to, co je v odkazu za „watch?v=“
const HLASITOST = 60;             // 0 až 100

const okno = document.getElementById('hudba');
let prehravac = null, chce = false, zacalo = false, zapnuta = true, chyby = 0;
try { zapnuta = localStorage.getItem('kviz-hudba') !== 'vyp'; } catch { /* anonymní okno */ }

function nacti() {
  if (nacti.uz) return; nacti.uz = true;
  window.onYouTubeIframeAPIReady = () => {
    const p = new YT.Player(okno.firstElementChild, {
      width: '100%', height: '100%', videoId: VIDEO, host: 'https://www.youtube-nocookie.com',
      playerVars: { playsinline: 1, rel: 0, disablekb: 1 },
      events: {
        onReady() { prehravac = p; p.setVolume(HLASITOST); uplatni(); },
        onStateChange(e) {
          if (e.data === YT.PlayerState.PLAYING) { zacalo = true; chyby = 0; if (!chce) p.pauseVideo(); }
          if (e.data === YT.PlayerState.ENDED) { p.seekTo(0); if (chce) p.playVideo(); }
        },
        /** Výpadek uprostřed: načte písničku znovu. Když nejde třikrát po sobě ani začít, hraje se bez ní. */
        onError(e) {
          console.warn('Hudba nejde přehrát, YouTube hlásí chybu', e.data);
          if (++chyby >= 3) { prehravac = null; return uplatni(); }
          setTimeout(() => { if (chce) p.loadVideoById(VIDEO); else p.cueVideoById(VIDEO); }, 500);
        },
      },
    });
  };
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true;
  document.head.append(s);
}

function uplatni() {
  document.body.classList.toggle('hraje', chce && !!prehravac);
  if (prehravac) chce ? prehravac.playVideo() : prehravac.pauseVideo();
}

let bezi = false;      // jestli je zrovna otázka
/** Volá se při každém překreslení TV. */
export function hudba(maHrat) {
  bezi = maHrat;
  const ted = bezi && zapnuta;
  if (ted !== chce) { chce = ted; uplatni(); }
}
export const jeZapnuta = () => zapnuta;
export function prepniHudbu() {
  zapnuta = !zapnuta;
  try { localStorage.setItem('kviz-hudba', zapnuta ? 'zap' : 'vyp'); } catch { /* nevadí */ }
  if (zapnuta) nacti();
  hudba(bezi);
}

// po obnovení stránky prohlížeč pustí zvuk až po prvním kliknutí nebo klávese
for (const u of ['pointerdown', 'keydown']) addEventListener(u, () => { if (chce && !zacalo) prehravac?.playVideo(); });
// kliknutí do videa by přehrávači nechalo klávesnici a mezerník by neposouval hru
addEventListener('blur', () => setTimeout(() => { if (document.activeElement?.tagName === 'IFRAME') { document.activeElement.blur(); focus(); } }, 300));

if (zapnuta) nacti();
