export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
let tt; export function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2800); }
const I = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${d}</svg>`;
export const ICON = { on: I('<path d="M4 9v6h4l5 4V5L8 9zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>'), off: I('<path d="M4 9v6h4l5 4V5L8 9zM17 9.500l5 5M22 9.500l-5 5"/>'), talk: I('<path d="M4 5h16v11h-9l-5 4v-4H4z"/>'), flag: I('<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>'), help: I('<path d="M9 9.500a3 3 0 1 1 4 2.800c-.8.300-1 .9-1 1.700M12 17.500v.1"/><circle cx="12" cy="12" r="9.500"/>') };
export function ago(t, now) { const s = (now - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} hr ago` : `${Math.floor(s / 86400)} d ago`; }
export const until = (t, now) => { const h = Math.max(0, Math.ceil((t - now) / 36e5)); return h > 48 ? `${Math.ceil(h / 24)} days` : `${h} hours`; };
export const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
