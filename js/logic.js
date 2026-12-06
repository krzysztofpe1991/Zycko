// Daty, formatowanie i obliczenia harmonogramów (bez interfejsu).
import { all, get, put } from './db.js';
import { EX, STRETCH_SETS, STRENGTH_SETS, CYCLE, DESK_POOL, WARMUP, COOLDOWN } from './data.js';

// ---------- daty ----------
const pad = n => String(n).padStart(2, '0');
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => ymd(new Date());
export const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return ymd(d); };
export const dow = s => parse(s).getDay(); // 0 = niedziela
export const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 864e5); // b - a
export function addMonths(s, n) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(y, m - 1 + n, 1, 12);
  const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  t.setDate(Math.min(d, last));
  return ymd(t);
}
export const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
export const hm2min = hm => { const [h, m] = (hm || '0:0').split(':').map(Number); return h * 60 + m; };
export const min2hm = m => pad(Math.floor(m / 60) % 24) + ':' + pad(m % 60);
export const slot2hm = s => s.slice(0, 2) + ':' + s.slice(2);
export const monday = s => addDays(s, -((dow(s) + 6) % 7));

export const MONTHS = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
export const MONTHS_N = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień'];
export const MONTHS_S = ['STY', 'LUT', 'MAR', 'KWI', 'MAJ', 'CZE', 'LIP', 'SIE', 'WRZ', 'PAŹ', 'LIS', 'GRU'];
export const DAYS = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
export const DAYS_S = ['nd', 'pn', 'wt', 'śr', 'cz', 'pt', 'sb'];
export const fmtDate = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
export const fmtDateY = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
export const fmtDay = s => `${DAYS[dow(s)]}, ${fmtDate(s)}`;
export function relDays(n) {
  if (n === 0) return 'dziś';
  if (n === 1) return 'jutro';
  if (n === -1) return 'wczoraj';
  if (n < 0) return `${-n} dni po terminie`;
  return `za ${n} dni`;
}
export function plural(n, one, few, many) {
  const a = Math.abs(n);
  if (a === 1) return one;
  const d = a % 10, t = a % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
}

// ---------- pieniądze ----------
export function toGrosze(v) {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
  return isFinite(n) ? Math.round(n * 100) : null;
}
export function zl(g, dec) {
  if (g == null) return '';
  const neg = g < 0; g = Math.abs(g);
  const whole = Math.floor(g / 100), fr = g % 100;
  const w = String(whole).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
  return (neg ? '−' : '') + w + (fr && dec !== false ? ',' + pad(fr) : '') + '\u00a0zł';
}

// ---------- ustawienia ----------
export function settings() {
  let s = get('settings', 'main');
  if (!s) s = put('settings', { id: 'main', members: [{ id: 'me', name: 'Ja' }], levels: {}, votes: {}, autoSync: false, hints: true, splitHalf: false, backupDays: 7 });
  return s;
}
export function saveSettings(patch) { return put('settings', Object.assign(settings(), patch)); }

// ---------- rutyny ----------
export const DEFAULT_ROUTINES = [
  { key: 'stretch', name: 'Rozciąganie', category: 'ruch', start: '07:30', end: '09:00', every: 30, days: [0, 1, 2, 3, 4, 5, 6], duration: 12, icon: 'routine', enabled: true, order: 1 },
  { key: 'strength', name: 'Trening siłowy', category: 'ruch', start: '17:00', end: '20:00', every: 60, days: [0, 1, 2, 3, 4, 5, 6], duration: 18, icon: 'strength', enabled: true, order: 2 },
  { key: 'desk', name: 'Wstań od biurka', category: 'ruch', start: '09:15', end: '16:15', every: 60, days: [1, 2, 3, 4, 5], duration: 2, icon: 'desk', enabled: true, order: 3 },
];
export function ensureDefaults() {
  const have = all('routines');
  for (const r of DEFAULT_ROUTINES) if (!have.some(x => x.key === r.key)) put('routines', { ...r });
  settings();
}
export const routines = () => all('routines').sort((a, b) => (a.order || 99) - (b.order || 99) || a.name.localeCompare(b.name));
export const routineByKey = k => all('routines').find(r => r.key === k);
export const scheduledOn = (r, date) => r.enabled !== false && (r.days || []).includes(dow(date));
export const logId = (rid, date) => `${rid}|${date}`;
export const rlog = (rid, date) => get('routineLogs', logId(rid, date));
export function setLog(rid, date, patch) {
  const cur = rlog(rid, date) || { id: logId(rid, date), routineId: rid, date };
  return put('routineLogs', Object.assign(cur, patch));
}
export function routineStatus(r, date) {
  const l = rlog(r.id, date);
  if (!l && r.createdAt && date < r.createdAt.slice(0, 10)) return 'before';
  if (r.key === 'desk') return l && l.off ? 'off' : (l && (l.doneSlots || []).length ? 'partial' : 'pending');
  if (l && l.status) {
    if (l.status === 'postponed' && date < today()) return 'missed';
    return l.status;
  }
  return date < today() ? 'missed' : 'pending';
}
export const isDone = st => st === 'done' || st === 'swapped';

// cykl: dzień i wersja zestawu na podstawie daty
const EPOCH = '2026-01-05';
export function cycleFor(date) {
  const idx = diffDays(EPOCH, date);
  const i = ((idx % 7) + 7) % 7;
  const week = Math.floor(idx / 7);
  return { day: i + 1, ...CYCLE[i], variant: ((week % 2) + 2) % 2 };
}
export function stretchPlan(date) {
  const c = cycleFor(date);
  const set = STRETCH_SETS[c.s];
  return { id: 'S' + c.s, name: set.name, items: set.items, minutes: Math.round(set.items.reduce((a, [id, s]) => a + s * (EX[id].sides ? 2 : 1) + 5, 0) / 60) };
}
export function strengthPlan(date) {
  const c = cycleFor(date);
  if (c.t === 'walk') return { id: 'walk', name: 'Spacer 30 min (proponowany)', walk: true, minutes: 30 };
  const set = STRENGTH_SETS[c.t];
  return { id: c.t + (c.variant + 1), name: set.name, items: set.v[c.variant], minutes: 20 };
}
export function levelOf(exId) {
  const lv = settings().levels[exId] || 0;
  const max = (EX[exId].levels || ['']).length - 1;
  return Math.min(lv, max);
}
export function exLabel(exId) {
  const e = EX[exId];
  return e.levels ? `${e.name} (${e.levels[levelOf(exId)]})` : e.name;
}
// kroki dla odtwarzacza
export function playerSteps(kind, date, extra) {
  const steps = [];
  if (kind === 'stretch') {
    const p = stretchPlan(date);
    p.items.forEach(([id, sec], i) => {
      steps.push({ ex: id, sec: 5, phase: 'Przygotuj się', prep: true });
      if (EX[id].sides) {
        steps.push({ ex: id, sec, phase: 'Lewa strona' });
        steps.push({ ex: id, sec, phase: 'Prawa strona' });
      } else steps.push({ ex: id, sec, phase: EX[id].reps || 'Rozciągaj' });
    });
    return { title: 'Rozciąganie', sub: p.name, steps, setId: p.id };
  }
  if (kind === 'strength') {
    const p = strengthPlan(date);
    WARMUP.forEach(([id, sec]) => steps.push({ ex: id, sec, phase: 'Rozgrzewka' }));
    for (let r = 1; r <= 3; r++) {
      p.items.forEach((id, i) => {
        steps.push({ ex: id, sec: 40, phase: `Runda ${r} z 3 · praca`, work: true });
        if (!(r === 3 && i === p.items.length - 1)) steps.push({ ex: p.items[(i + 1) % p.items.length], sec: 20, phase: 'Przerwa', rest: true });
      });
    }
    COOLDOWN.forEach(([id, sec]) => steps.push({ ex: id, sec, phase: 'Wyciszenie' }));
    return { title: 'Trening siłowy', sub: p.name, steps, setId: p.id, items: p.items };
  }
  if (kind === 'desk') {
    deskExercises(date, extra).forEach(id => steps.push({ ex: id, sec: 40, phase: EX[id].sides ? 'Po 20 s na stronę' : 'Ruszaj się' }));
    return { title: 'Wstań od biurka', sub: 'Krótka przerwa', steps };
  }
}
// prosta deterministyczna losowość
function rng(seed) { let x = 0; for (const c of seed) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
export function deskExercises(date, slot) {
  const r = rng(date + (slot || ''));
  const pool = [...DESK_POOL];
  const n = r() < 0.5 ? 2 : 3;
  const out = [];
  while (out.length < n) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
  return out;
}

// sloty automatyzacji w Skrótach (stałe godziny)
export const SLOTS = ['0715', '0730', '0800', '0830', '0900', '0915', '1015', '1115', '1215', '1315', '1415', '1515', '1615', '1700', '1800', '1900', '2000', '2100'];
export function routineSlots(r) {
  const a = hm2min(r.start), b = hm2min(r.end || r.start);
  let s = SLOTS.filter(x => x !== '0715' && hm2min(slot2hm(x)) >= a && hm2min(slot2hm(x)) <= b);
  if (r.key === 'desk') s = s.filter(x => x.endsWith('15'));
  if (!s.length) { const f = SLOTS.find(x => x !== '0715' && hm2min(slot2hm(x)) >= a); if (f) s = [f]; }
  return s;
}
export function deskSlots(r) { return routineSlots(r).map(slot2hm); }
export const firstSlotAfter = hm => SLOTS.find(x => x !== '0715' && hm2min(slot2hm(x)) >= hm2min(hm)) || '2100';

// streak (seria) rutyny
export function streak(r) {
  let n = 0, d = today();
  const stToday = routineStatus(r, d);
  if (r.key === 'desk') return deskStreak(r);
  if (isDone(stToday)) n++;
  for (let i = 1; i < 400; i++) {
    d = addDays(today(), -i);
    if (!scheduledOn(r, d)) continue;
    if (r.createdAt && d < r.createdAt.slice(0, 10)) break;
    const st = routineStatus(r, d);
    if (isDone(st)) n++;
    else if (st === 'declined') continue;
    else break;
  }
  return n;
}
function deskStreak(r) {
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const d = addDays(today(), -i);
    if (!scheduledOn(r, d)) continue;
    if (r.createdAt && d < r.createdAt.slice(0, 10)) break;
    const l = rlog(r.id, d);
    if (l && (l.doneSlots || []).length >= Math.ceil(deskSlots(r).length / 2)) n++;
    else if (l && l.off) continue;
    else if (i === 0) continue;
    else break;
  }
  return n;
}

// minuty ruchu i statystyki dla zakresu dat [a, b]
export function stats(a, b) {
  const rs = all('routines');
  const byId = Object.fromEntries(rs.map(r => [r.id, r]));
  const out = { move: 0, stretch: 0, strength: 0, walk: 0, planned: 0, done: 0, deskDone: 0, deskPlanned: 0, dev: 0, reasons: {}, perDay: {} };
  for (let d = a; d <= b; d = addDays(d, 1)) {
    out.perDay[d] = 0;
    if (d > today()) continue;
    for (const r of rs) {
      if (!scheduledOn(r, d) || (r.createdAt && d < r.createdAt.slice(0, 10))) continue;
      const l = rlog(r.id, d);
      if (r.key === 'desk') {
        if (l && l.off) continue;
        out.deskPlanned += deskSlots(r).length;
        out.deskDone += l ? (l.doneSlots || []).length : 0;
        out.move += l ? (l.doneSlots || []).length * 2 : 0;
        out.perDay[d] += l ? (l.doneSlots || []).length * 2 : 0;
        continue;
      }
      const st = routineStatus(r, d);
      if (d === today() && st === 'pending') continue;
      out.planned++;
      if (isDone(st)) {
        out.done++;
        const m = (l && l.durationMin) || r.duration || 0;
        if (r.category === 'rozwoj') out.dev += m;
        else {
          out.move += m; out.perDay[d] += m;
          if (st === 'swapped') out.walk++;
          else if (r.key === 'stretch') out.stretch++;
          else out.strength++;
        }
      }
      if (st === 'declined' && l && l.reason) out.reasons[l.reason] = (out.reasons[l.reason] || 0) + 1;
    }
  }
  return out;
}

// ---------- nawyki ----------
export function habitInfo(h) {
  const logs = all('habitLogs').filter(l => l.habitId === h.id).sort((a, b) => a.date.localeCompare(b.date));
  if (h.kind === 'quit') {
    const rel = logs.filter(l => l.type === 'relapse');
    const last = rel.length ? rel[rel.length - 1].date : h.startDate;
    const days = Math.max(0, diffDays(last, today()));
    let best = days, prev = h.startDate;
    for (const l of rel) { best = Math.max(best, diffDays(prev, l.date)); prev = l.date; }
    return { days, best, saved: (h.costPerDay || 0) * days, savedAll: (h.costPerDay || 0) * (diffDays(h.startDate, today()) - rel.length) };
  }
  const set = new Set(logs.map(l => l.date));
  let s = set.has(today()) ? 1 : 0;
  for (let i = 1; i < 1000 && set.has(addDays(today(), -i)); i++) s++;
  return { doneToday: set.has(today()), streak: s, total: set.size };
}

// ---------- zadania ----------
export function occursOn(t, date) {
  if (t.enabled === false) return false;
  if (t.kind === 'once') return t.due === date;
  if (t.startDate && date < t.startDate) return false;
  if (t.kind === 'weekly') return (t.weekdays || []).includes(dow(date));
  if (t.kind === 'everyN') { const n = diffDays(t.startDate || date, date); return n >= 0 && n % (t.everyN || 1) === 0; }
  return false;
}
export const tlog = (tid, date) => get('taskLogs', `${tid}|${date}`);
export function setTlog(tid, date, patch) {
  const cur = tlog(tid, date) || { id: `${tid}|${date}`, taskId: tid, date };
  return put('taskLogs', Object.assign(cur, patch));
}
export function tasksOn(date) {
  const ts = all('tasks');
  const out = [];
  for (const t of ts) {
    if (occursOn(t, date)) {
      const l = tlog(t.id, date);
      if (l && l.status === 'moved') continue;
      out.push({ t, date, done: !!(l && l.status === 'done') });
    }
  }
  for (const l of all('taskLogs')) {
    if (l.status === 'moved' && l.movedTo === date) {
      const t = get('tasks', l.taskId);
      if (!t || out.some(o => o.t.id === t.id)) continue;
      const l2 = tlog(t.id, date);
      out.push({ t, date, done: !!(l2 && l2.status === 'done'), moved: true });
    }
  }
  return out.sort((a, b) => (a.t.optional ? 1 : 0) - (b.t.optional ? 1 : 0) || (a.t.time || '99').localeCompare(b.t.time || '99'));
}
export function overdueTasks() {
  const td = today();
  const out = [];
  for (const t of all('tasks')) {
    if (t.kind === 'once' && t.due && t.due < td && t.enabled !== false) {
      const l = tlog(t.id, t.due);
      if (!l) out.push({ t, date: t.due, done: false });
    }
  }
  for (const l of all('taskLogs')) {
    if (l.status === 'moved' && l.movedTo && l.movedTo < td) {
      const t = get('tasks', l.taskId);
      const l2 = t && tlog(t.id, l.movedTo);
      if (t && !(l2 && l2.status === 'done')) out.push({ t, date: l.movedTo, done: false });
    }
  }
  return out;
}
export function taskRule(t) {
  if (t.kind === 'once') return t.due ? fmtDate(t.due) : 'jednorazowe';
  if (t.kind === 'weekly') { const w = t.weekdays || []; return w.length === 7 ? 'codziennie' : [1, 2, 3, 4, 5, 6, 0].filter(d => w.includes(d)).map(d => DAYS_S[d]).join(', '); }
  if (t.kind === 'everyN') return t.everyN === 1 ? 'codziennie' : `co ${t.everyN} dni`;
  return '';
}

// ---------- wywóz śmieci ----------
export function wasteOn(date) {
  return all('wasteFractions').filter(f => {
    if ((f.dates || []).includes(date)) return true;
    if (f.weekday != null && f.everyWeeks && f.ruleStart) {
      if (dow(date) !== f.weekday || date < f.ruleStart) return false;
      return Math.floor(diffDays(f.ruleStart, date) / 7) % f.everyWeeks === 0;
    }
    return false;
  });
}
export function parseDates(text, refYear) {
  const out = [];
  const y0 = refYear || new Date().getFullYear();
  for (const part of String(text || '').split(/[,;\s]+/)) {
    const m = part.match(/^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?$/);
    if (!m) continue;
    let y = m[3] ? Number(m[3]) : y0; if (y < 100) y += 2000;
    out.push(`${y}-${pad(m[2])}-${pad(m[1])}`);
  }
  return [...new Set(out)].sort();
}
export function lastWasteDate() {
  let last = '';
  for (const f of all('wasteFractions')) for (const d of f.dates || []) if (d > last) last = d;
  return last;
}

// ---------- urodziny ----------
export function nextBirthday(p, from) {
  from = from || today();
  const [, m, d] = p.birthDate.split('-').map(Number);
  let y = parse(from).getFullYear();
  let s = `${y}-${pad(m)}-${pad(d)}`;
  if (m === 2 && d === 29 && new Date(y, 1, 29).getMonth() !== 1) s = `${y}-02-28`;
  if (s < from) { y++; s = `${y}-${pad(m)}-${pad(d)}`; }
  const age = p.yearKnown ? y - Number(p.birthDate.slice(0, 4)) : null;
  return { date: s, days: diffDays(from, s), age };
}

// ---------- opłaty i terminy ----------
export function obligationState(o, ref) {
  ref = ref || today();
  if (!o.nextDue) return { days: null, tone: '' };
  const days = diffDays(ref, o.nextDue);
  const tone = days < 0 ? 'bad' : days <= Math.max(o.leadDays || 0, 0) ? 'warn' : days <= 30 ? 'warn' : 'ok';
  return { days, tone, due: days <= (o.leadDays || 0) };
}
export const activeObligations = () => all('obligations').filter(o => o.enabled !== false && !o.finished);
export function monthlyAvg(o) { return o.amount && o.interval > 0 ? o.amount / o.interval : 0; }
// daty wystąpień opłaty w danym roku (projekcja od nextDue)
export function dueDatesInYear(o, year) {
  if (!o.nextDue) return [];
  if (!(o.interval > 0)) return o.nextDue.startsWith(year + '') ? [o.nextDue] : [];
  const out = [];
  let d = o.nextDue;
  while (Number(d.slice(0, 4)) >= year) d = addMonths(d, -o.interval);
  for (let i = 0; i < 400; i++) { d = addMonths(d, o.interval); const y = Number(d.slice(0, 4)); if (y > year) break; if (y === year) out.push(d); }
  return out;
}
export function markObligationDone(o, paidBy, amount) {
  put('obligationRecords', { obligationId: o.id, dueDate: o.nextDue, paidAt: today(), amount: amount != null ? amount : o.amount, paidBy: paidBy || null, name: o.name, group: o.group });
  if (o.interval > 0) o.nextDue = addMonths(o.nextDue, o.interval);
  else o.finished = true;
  put('obligations', o);
}

// ---------- leki ----------
export function medsOn(date) {
  const out = [];
  for (const m of all('medications')) {
    if (m.enabled === false) continue;
    if (m.startDate && date < m.startDate) continue;
    if (m.endDate && date > m.endDate) continue;
    if (m.weekdays && m.weekdays.length && !m.weekdays.includes(dow(date))) continue;
    for (const time of m.times || []) {
      const l = get('medLogs', `${m.id}|${date}|${time}`);
      out.push({ m, time, status: l ? l.status : null });
    }
  }
  return out.sort((a, b) => a.time.localeCompare(b.time));
}
export function medDaysLeft(m) {
  const perDay = (m.perDose || 1) * Math.max(1, (m.times || []).length);
  return m.stock == null || m.stock === '' ? null : Math.floor(m.stock / perDay);
}

// ---------- liczniki, auta ----------
export function meterReadings(id) { return all('meterReadings').filter(r => r.meterId === id).sort((a, b) => a.date.localeCompare(b.date)); }
export function metersDue() {
  const ms = all('meters').filter(m => m.active !== false);
  if (!ms.length) return [];
  const mon = today().slice(0, 7);
  return ms.filter(m => !meterReadings(m.id).some(r => r.date.startsWith(mon)));
}
export function mileageOf(carId) { return all('mileage').filter(r => r.carId === carId).sort((a, b) => a.date.localeCompare(b.date)); }

// ---------- wydarzenia ----------
export function eventsOn(date) {
  return all('events').filter(e => e.date === date || (e.endDate && e.date <= date && e.endDate >= date)).sort((a, b) => (a.allDay ? '' : a.time || '').localeCompare(b.allDay ? '' : b.time || ''));
}

// ---------- plan dnia (do porannej informacji i ekranu Dziś) ----------
export function morningText(date) {
  const parts = [];
  const bd = all('people').map(p => ({ p, n: nextBirthday(p, date) }));
  const bToday = bd.filter(x => x.n.days === 0).map(x => x.p.name + (x.n.age ? ` (${x.n.age})` : ''));
  if (bToday.length) parts.push('Urodziny: ' + bToday.join(', '));
  for (const x of bd) {
    const lead = x.p.giftLead || 14;
    if (x.p.gift && x.n.days > 0 && (x.n.days === lead || x.n.days === 3)) parts.push(`Za ${x.n.days} dni urodziny: ${x.p.name}, kup prezent`);
  }
  const evs = eventsOn(date);
  if (evs.length) parts.push('Kalendarz: ' + evs.map(e => (e.allDay || !e.time ? '' : e.time + ' ') + e.title).join(', '));
  const obs = activeObligations().filter(o => { const st = obligationState(o, date); return st.days != null && st.days <= (o.leadDays || 0); });
  for (const o of obs) {
    const d = diffDays(date, o.nextDue);
    const car = o.carId && get('cars', o.carId);
    parts.push(`${o.name}${car ? ': ' + car.name : ''} ${d < 0 ? 'po terminie' : d === 0 ? 'dziś' : 'za ' + d + ' dni'}${o.amount ? ', ' + zl(o.amount) : ''}`);
  }
  const ts = tasksOn(date).filter(x => !x.done && !x.t.optional).map(x => x.t.title);
  if (ts.length) parts.push('Zadania: ' + ts.join(', '));
  const w = wasteOn(date);
  if (w.length) parts.push('Wywóz dziś: ' + w.map(f => f.name).join(', '));
  if (date.endsWith('-01') && all('meters').length) parts.push('Spisz liczniki');
  const meds = all('medications').filter(m => m.enabled !== false).filter(m => { const d = medDaysLeft(m); return d != null && d <= (m.refillLead || 7); });
  if (meds.length) parts.push('Kup: ' + meds.map(m => m.name).join(', '));
  if (date.endsWith('-01')) {
    const pm = addMonths(date, -1);
    const s = stats(pm, addDays(date, -1));
    if (s.move) parts.push(`Poprzedni miesiąc: ${s.move} min ruchu`);
  }
  return parts.length ? 'Dziś: ' + parts.join('. ') + '.' : '';
}

// pełny plan dla Skrótów: { 'YYYY-MM-DD': { '0730': 'tekst', ... } }
export const PLAN_DAYS = 28;
export function buildPlan(opts = {}) {
  const plan = {};
  const td = today();
  const nowM = hm2min(nowHM());
  const rs = routines().filter(r => r.enabled !== false);
  for (let i = 0; i < PLAN_DAYS; i++) {
    const date = addDays(td, i);
    const day = {};
    const add = (slot, msg) => { if (!msg) return; day[slot] = day[slot] ? day[slot] + '\n' + msg : msg; };
    add('0715', morningText(date));
    for (const r of rs) {
      if (!scheduledOn(r, date)) continue;
      const l = rlog(r.id, date);
      if (r.key === 'desk') {
        if (l && l.off) continue;
        for (const s of routineSlots(r)) {
          const hm = slot2hm(s);
          if (l && ((l.doneSlots || []).includes(hm) || (l.skipSlots || []).includes(hm))) continue;
          add(s, 'Wstań od biurka: ' + deskExercises(date, hm).map(id => EX[id].name.toLowerCase()).join(', '));
        }
        continue;
      }
      const st = l && l.status;
      if (st === 'done' || st === 'swapped' || st === 'declined') continue;
      let slots = routineSlots(r);
      if (st === 'postponed' && l.postponedTo) {
        const pm = hm2min(l.postponedTo);
        slots = SLOTS.filter(x => x !== '0715' && hm2min(slot2hm(x)) >= pm);
      }
      let what = r.name;
      if (r.key === 'stretch') { const p = stretchPlan(date); what = `Rozciąganie: ${p.name}, ${p.minutes} min`; }
      else if (r.key === 'strength') { const p = strengthPlan(date); what = p.walk ? 'Ruch: dziś proponowany spacer 30 min' : `Trening: ${p.name}, ok. 20 min (lub spacer)`; }
      else what = `${r.name}: ${r.duration || 10} min`;
      slots.forEach((s, k) => add(s, k === slots.length - 1 && slots.length > 1 ? what + '. Ostatnia szansa dziś' : what));
    }
    for (const x of medsOn(date)) if (!x.status) add(firstSlotAfter(x.time), `Leki: ${x.m.name}${x.m.dose ? ' ' + x.m.dose : ''}`);
    for (const x of tasksOn(date)) if (!x.done && x.t.time && !x.t.optional) add(firstSlotAfter(x.t.time), 'Zadanie: ' + x.t.title);
    const tw = wasteOn(addDays(date, 1)).filter(f => !get('taskLogs', `waste|${f.id}|${addDays(date, 1)}`));
    if (tw.length) add('1900', 'Jutro wywóz: ' + tw.map(f => f.name.toLowerCase()).join(', ') + '. Wystaw pojemnik');
    if (dow(date) === 0 && date < addDays(td, 1)) {
      const s = stats(addDays(date, -6), date), p = stats(addDays(date, -13), addDays(date, -7));
      add('2000', `Tydzień: ${s.move} min ruchu (${s.move - p.move >= 0 ? '+' : ''}${s.move - p.move} min wobec poprzedniego)`);
    }
    // dzisiejsze sloty, które już minęły, nie mają znaczenia
    if (i === 0 && !opts.full) for (const k of Object.keys(day)) if (hm2min(slot2hm(k)) < nowM - 1 && k !== '0715') delete day[k];
    plan[date] = day;
  }
  return plan;
}
export function planHash(plan) {
  const s = JSON.stringify(plan);
  let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return String(h);
}

// ---------- .ics ----------
const icsEsc = s => String(s || '').replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const icsDate = s => s.replace(/-/g, '');
export function icsFile(items) {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zycko//PL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  for (const it of items) {
    lines.push('BEGIN:VEVENT', 'UID:' + it.uid + '@zycko', 'DTSTAMP:' + stamp, 'SUMMARY:' + icsEsc(it.title));
    if (it.time) {
      lines.push('DTSTART:' + icsDate(it.date) + 'T' + it.time.replace(':', '') + '00');
      const end = it.endTime ? (it.endDate || it.date) + 'T' + it.endTime : null;
      if (end) lines.push('DTEND:' + icsDate(end.split('T')[0]) + 'T' + end.split('T')[1].replace(':', '') + '00');
      else lines.push('DURATION:PT1H');
    } else {
      lines.push('DTSTART;VALUE=DATE:' + icsDate(it.date));
      lines.push('DTEND;VALUE=DATE:' + icsDate(addDays(it.endDate || it.date, 1)));
    }
    if (it.rrule) lines.push('RRULE:' + it.rrule);
    if (it.location) lines.push('LOCATION:' + icsEsc(it.location));
    if (it.note) lines.push('DESCRIPTION:' + icsEsc(it.note));
    if (it.alarm != null) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(it.title), 'TRIGGER:' + it.alarm, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

// eksport CSV
export function csv(rows) {
  return rows.map(r => r.map(c => { const s = String(c ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\n');
}
