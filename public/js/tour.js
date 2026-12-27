// The whole tutorial: catch three coins, flick one ball, then on to the site. About ten seconds.
import { $, $$ } from './ui.js'; import { coin } from './sol.js'; import { sfx } from './sfx.js'; import { mascot } from './art.js';
export const seenTour = () => { try { return !!localStorage.getItem('dp-tour'); } catch { return true; } };
export function tour() {
  $('#tour')?.remove(); const d = document.createElement('div'); d.id = 'tour'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Quick tutorial'); document.body.append(d);
  const end = () => { try { localStorage.setItem('dp-tour', '1'); } catch {} removeEventListener('keydown', esc); d.remove(); }, esc = (e) => { if (e.key === 'Escape') end(); }; addEventListener('keydown', esc);
  const show = (n, title, html) => { d.innerHTML = `<div class="tcard"><div class="tdots" aria-label="Step ${n} of 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}"></i>`).join('')}</div><h2>${title}</h2>${html}${n < 3 ? '<button class="link" id="tskip">Skip</button>' : ''}</div>`; if (n < 3) $('#tskip').onclick = end; };
  function one() { show(1, 'Catch your demo SOL', `<div class="tfield">${[[12, 55], [42, 12], [70, 50]].map(([x, y], i) => `<button class="tcoin" style="left:${x}%;top:${y}%;animation-delay:${-i * 0.5}s" aria-label="Catch coin ${i + 1}">${coin()}</button>`).join('')}</div>`); let left = 3; $$('.tcoin', d).forEach((b) => { b.onclick = () => { if (b.classList.contains('got')) return; b.classList.add('got'); b.disabled = true; sfx.play('good'); if (!--left) { sfx.play('big'); setTimeout(two, 420); } }; }); $('.tcoin', d).focus(); }
  function two() {
    if (!d.isConnected) return; show(2, 'Flick the ball up', '<div class="tfield flick"><div class="tcup"><b>SOL</b></div><button class="tball" aria-label="Throw the ball"></button></div>'); const b = $('.tball', d), f = $('.tfield', d); let y0 = null, done = false; const go = () => { if (done) return; done = true; b.classList.add('fly'); sfx.play('whoosh'); setTimeout(() => { sfx.play('s'); $('.tcup', d)?.classList.add('hit'); }, 480); setTimeout(three, 900); };
    f.onpointerdown = (e) => { y0 = e.clientY; try { f.setPointerCapture(e.pointerId); } catch {} }; f.onpointermove = (e) => { if (y0 !== null && y0 - e.clientY > 45) go(); }; f.onpointerup = () => { y0 = null; }; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowUp') go(); }; b.focus();
  }
  function three() { if (!d.isConnected) return; show(3, 'Beat them, take the pot', `<div class="tpot">${mascot()}<p>You both put a wager in the pot. Winner keeps it all.</p></div><button class="btn go" id="tgo">Enter Duel Park</button>`); $('#tgo').onclick = () => { sfx.play('good'); end(); }; $('#tgo').focus(); }
  one();
}
