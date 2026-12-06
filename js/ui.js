// Pomocnicze elementy interfejsu: ikony, arkusze, formularze, komunikaty.
import { ICONS } from './data.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const svg = (name, sw = 1.8) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name] || ICONS.star}"/></svg>`;
export const ic = (name, cls = '') => `<span class="ic ${cls}">${svg(name)}</span>`;

export const state = { tab: 'today', panel: null, params: {}, stack: [] };
export const A = {};
let renderFn = () => {};
export const setRender = f => { renderFn = f; };
export const render = () => renderFn();

export function go(panel, params = {}) {
  state.stack.push({ panel: state.panel, params: state.params });
  state.panel = panel; state.params = params;
  render(); window.scrollTo(0, 0);
}
export function back() {
  const p = state.stack.pop() || { panel: null, params: {} };
  state.panel = p.panel; state.params = p.params;
  render(); window.scrollTo(0, 0);
}
export const header = (title, opts = {}) => `<div class="top">
  ${opts.back !== false && state.panel ? `<button class="iconbtn" data-a="back" aria-label="Wróć">${svg('back', 2)}</button>` : ''}
  <h1 class="h1 grow">${esc(title)}</h1>
  ${opts.right || ''}
  ${opts.help ? `<button class="iconbtn q" data-a="help" data-k="${opts.help}" aria-label="Pomoc">?</button>` : ''}
</div>`;

// ---------- arkusz od dołu ----------
let sheetEl = null;
export function sheet(html, onMount) {
  closeSheet();
  sheetEl = document.createElement('div');
  sheetEl.className = 'scrim';
  sheetEl.innerHTML = `<div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  sheetEl.addEventListener('click', e => { if (e.target === sheetEl) closeSheet(); });
  document.body.appendChild(sheetEl);
  document.body.style.overflow = 'hidden';
  if (onMount) onMount(sheetEl.querySelector('.sheet'));
  return sheetEl.querySelector('.sheet');
}
export function closeSheet() {
  if (sheetEl) { sheetEl.remove(); sheetEl = null; }
  if (!document.querySelector('.full-screen')) document.body.style.overflow = '';
}
export const sheetRoot = () => sheetEl && sheetEl.querySelector('.sheet');

export function confirmSheet(text, okLabel, fn, danger = true) {
  sheet(`<div class="h2">${esc(text)}</div>
  <div class="btns"><button class="pill" data-a="closeSheet">Anuluj</button><button class="pill ${danger ? 'danger' : 'p'}" data-a="confirmOk">${esc(okLabel)}</button></div>`);
  A.confirmOk = () => { closeSheet(); fn(); };
}

// ---------- komunikat z cofnięciem ----------
let toastT;
export function toast(msg, undo) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="grow">${esc(msg)}</span>${undo ? '<button>Cofnij</button>' : ''}`;
  if (undo) el.querySelector('button').onclick = () => { el.remove(); undo(); };
  document.body.appendChild(el);
  clearTimeout(toastT);
  toastT = setTimeout(() => el.remove(), undo ? 5000 : 2600);
}

// ---------- formularze ----------
// pola: {k, label, type, opts:[[v,l]], ph, step}
export function form(fields, v = {}) {
  return fields.map(f => {
    const val = v[f.k];
    const lab = f.label ? `<span>${esc(f.label)}</span>` : '';
    switch (f.type) {
      case 'textarea': return `<label class="field">${lab}<textarea class="in" data-f="${f.k}" placeholder="${esc(f.ph || '')}">${esc(val || '')}</textarea></label>`;
      case 'chips': return `<div class="field">${lab}<div class="opts" data-f="${f.k}" data-type="chips">${f.opts.map(([ov, ol]) => `<button type="button" class="opt ${String(ov) === String(val ?? f.def ?? '') ? 'on' : ''}" data-a="opt" data-v="${esc(ov)}">${esc(ol)}</button>`).join('')}</div></div>`;
      case 'multi': case 'days': {
        const opts = f.type === 'days' ? [[1, 'pn'], [2, 'wt'], [3, 'śr'], [4, 'cz'], [5, 'pt'], [6, 'sb'], [0, 'nd']] : f.opts;
        const set = new Set((val || f.def || []).map(String));
        return `<div class="field">${lab}<div class="opts" data-f="${f.k}" data-type="${f.type}">${opts.map(([ov, ol]) => `<button type="button" class="opt ${set.has(String(ov)) ? 'on' : ''}" data-a="optm" data-v="${esc(ov)}">${esc(ol)}</button>`).join('')}</div></div>`;
      }
      case 'switch': return `<div class="row" style="min-height:48px"><span class="grow t" style="font-size:15px">${esc(f.label)}${f.hint ? `<div class="small" style="font-weight:500">${esc(f.hint)}</div>` : ''}</span><button type="button" class="switch ${val ? 'on' : ''}" data-a="sw" data-f="${f.k}" data-type="switch" aria-label="${esc(f.label)}"></button></div>`;
      case 'money': return `<label class="field">${lab}<input class="in" data-f="${f.k}" data-type="money" inputmode="decimal" placeholder="${esc(f.ph || '0,00 zł')}" value="${val != null && val !== '' ? (val / 100).toFixed(2).replace('.', ',').replace(',00', '') : ''}"></label>`;
      case 'number': return `<label class="field">${lab}<input class="in" data-f="${f.k}" data-type="number" type="text" inputmode="decimal" placeholder="${esc(f.ph || '')}" value="${val ?? ''}"></label>`;
      case 'date': case 'time': return `<label class="field">${lab}<input class="in" type="${f.type}" data-f="${f.k}" value="${esc(val || '')}"></label>`;
      case 'times': return `<label class="field">${lab}<input class="in" data-f="${f.k}" data-type="times" placeholder="np. 08:00, 21:00" value="${esc((val || []).join(', '))}"></label>`;
      case 'html': return f.html;
      default: return `<label class="field">${lab}<input class="in" data-f="${f.k}" type="text" placeholder="${esc(f.ph || '')}" value="${esc(val || '')}" ${f.auto ? 'autocapitalize="sentences"' : ''}></label>`;
    }
  }).join('');
}
export function readForm(root) {
  const out = {};
  root.querySelectorAll('[data-f]').forEach(el => {
    const k = el.dataset.f, t = el.dataset.type;
    if (t === 'chips') { const on = el.querySelector('.opt.on'); out[k] = on ? on.dataset.v : null; }
    else if (t === 'multi' || t === 'days') { out[k] = [...el.querySelectorAll('.opt.on')].map(b => t === 'days' ? Number(b.dataset.v) : b.dataset.v); }
    else if (t === 'switch') out[k] = el.classList.contains('on');
    else if (t === 'money') { const s = el.value.trim(); out[k] = s === '' ? null : Math.round(Number(s.replace(/\s|zł/g, '').replace(',', '.')) * 100); if (Number.isNaN(out[k])) out[k] = null; }
    else if (t === 'number') { const s = el.value.trim().replace(',', '.'); out[k] = s === '' ? null : Number(s); if (Number.isNaN(out[k])) out[k] = null; }
    else if (t === 'times') out[k] = el.value.split(/[,;\s]+/).map(x => x.trim()).filter(x => /^\d{1,2}[:.]\d{2}$/.test(x)).map(x => x.replace('.', ':').padStart(5, '0')).sort();
    else out[k] = el.value.trim();
  });
  return out;
}
A.opt = (d, el) => { el.parentElement.querySelectorAll('.opt').forEach(b => b.classList.remove('on')); el.classList.add('on'); el.parentElement.dispatchEvent(new Event('change', { bubbles: true })); };
A.optm = (d, el) => { el.classList.toggle('on'); };
A.sw = (d, el) => { el.classList.toggle('on'); };
A.closeSheet = () => closeSheet();
A.back = () => back();

// zapis pliku: okno Udostępnij iOS, a w razie braku zwykłe pobranie
export async function saveFile(name, content, mime) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  try {
    const file = new File([blob], name, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return true; }
  } catch (e) { if (e && e.name === 'AbortError') return false; }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  return true;
}
export function pickFile(accept) {
  return new Promise(ok => {
    const i = document.createElement('input');
    i.type = 'file'; i.accept = accept || '';
    i.onchange = () => ok(i.files[0] || null);
    i.click();
  });
}

// prosty wykres słupkowy (bieżący vs poprzedni)
export function barChart(cur, prev, labels, opts = {}) {
  const max = Math.max(1, ...cur, ...(prev || []));
  return `<div class="chart" style="height:${opts.h || 130}px">${cur.map((v, i) => `<div class="c">${prev ? `<div class="p" style="height:${(prev[i] / max) * 100}%"></div>` : ''}<div class="v ${opts.blue ? 'blue' : ''}" style="height:${(v / max) * 100}%;${opts.w ? 'width:' + opts.w + 'px' : ''}"></div></div>`).join('')}</div>
  <div class="axis">${labels.map(l => `<span>${esc(l)}</span>`).join('')}</div>`;
}
export function donut(parts, centerTop, centerVal) {
  const total = parts.reduce((a, p) => a + p.v, 0) || 1;
  const C = 2 * Math.PI * 46;
  let off = 0;
  const arcs = parts.filter(p => p.v > 0).map(p => { const len = (p.v / total) * C; const s = `<circle cx="60" cy="60" r="46" fill="none" stroke-width="16" stroke="${p.color}" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`; off += len; return s; }).join('');
  return `<svg width="120" height="120" viewBox="0 0 120 120" role="img" aria-label="Wykres podziału" style="flex:none"><circle cx="60" cy="60" r="46" fill="none" stroke="#20242D" stroke-width="16"/>${arcs}<text x="60" y="56" text-anchor="middle" font-size="11" fill="#A3AAB8" font-family="Manrope">${esc(centerTop)}</text><text x="60" y="74" text-anchor="middle" font-size="15" font-weight="800" fill="#F2F4F7" font-family="Manrope">${esc(centerVal)}</text></svg>`;
}
export function lineChart(points, opts = {}) {
  if (points.length < 2) return '<div class="empty">Za mało danych na wykres.</div>';
  const W = 340, H = opts.h || 110, ys = points.map(p => p.y);
  const min = Math.min(...ys), max = Math.max(...ys), span = max - min || 1;
  const xy = points.map((p, i) => [8 + (i / (points.length - 1)) * (W - 16), H - 10 - ((p.y - min) / span) * (H - 24)]);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" role="img" aria-label="Wykres w czasie"><polyline fill="none" stroke="${opts.color || '#D6B06B'}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${xy.map(p => p.join(',')).join(' ')}"/>${xy.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="${opts.color || '#D6B06B'}"/>`).join('')}</svg>`;
}
