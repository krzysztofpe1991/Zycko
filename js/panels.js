// Panele: Kalendarz, Zadania, Więcej, Urodziny, Opłaty, Rozwój, Leki, Liczniki, Auto, Nawyki, Wywóz.
import { all, get, put, del } from './db.js';
import * as L from './logic.js';
import { TEMPLATES, GROUPS, GROUP_COLORS, TASK_CATS, WASTE_DEFAULT } from './data.js';
import { esc, svg, ic, state, A, render, go, header, sheet, closeSheet, sheetRoot, confirmSheet, toast, form, readForm, barChart, donut, lineChart, saveFile } from './ui.js';
import { afterChange } from './app.js';

export const PANELS = [
  ['birthdays', 'Urodziny', 'cake'], ['obligations', 'Opłaty i terminy', 'money'], ['dev', 'Rozwój', 'book'],
  ['habits', 'Nawyki', 'nosmoke'], ['meds', 'Leki', 'pill'], ['meters', 'Liczniki', 'meter'],
  ['cars', 'Auto', 'car'], ['waste', 'Wywóz śmieci', 'waste'], ['settings', 'Ustawienia', 'settings'],
];

export function renderPanel(name, p) {
  switch (name) {
    case 'calendar': return viewCalendar();
    case 'tasks': return viewTasks();
    case 'more': return viewMore();
    case 'birthdays': return viewBirthdays();
    case 'obligations': return viewObligations();
    case 'dev': return viewDev();
    case 'habits': return viewHabits();
    case 'meds': return viewMeds();
    case 'meters': return viewMeters();
    case 'cars': return viewCars(p);
    case 'waste': return viewWaste();
  }
  return undefined;
}

// helper: usuwanie z cofnięciem
function removeWithUndo(store, id, related = []) {
  const obj = get(store, id);
  const rel = related.map(([s, f]) => [s, all(s).filter(f)]);
  confirmSheet('Usunąć? Możesz cofnąć przez 5 sekund.', 'Usuń', () => {
    del(store, id);
    rel.forEach(([s, rows]) => rows.forEach(r => del(s, r.id)));
    closeSheet();
    afterChange('Usunięto', () => { put(store, obj); rel.forEach(([s, rows]) => rows.forEach(r => put(s, r))); render(); });
  });
}
const addBtn = (a, label) => `<button class="pill full" data-a="${a}">${svg('plus', 2)} ${esc(label)}</button>`;

// ================= WIĘCEJ =================
function viewMore() {
  return header('Wszystko', { help: 'more' }) + `<div class="grid3">${PANELS.map(([k, n, i]) => `<button class="card" style="height:108px;align-items:center;justify-content:center;gap:10px;padding:6px" data-a="open" data-k="${k}">${ic(i)}<span style="font-size:13px;font-weight:700;text-align:center">${n}</span></button>`).join('')}</div>
  <div class="small">Każdy panel ma przycisk „Dodaj” na dole. Dotknięcie pozycji otwiera edycję, tam też jest „Usuń”.</div>`;
}

// ================= KALENDARZ =================
function viewCalendar() {
  const td = L.today();
  const sel = state.params.sel || td;
  const ym = state.params.ym || sel.slice(0, 7);
  const first = ym + '-01';
  const start = L.monday(first);
  const days = [];
  for (let i = 0; i < 42; i++) {
    const d = L.addDays(start, i);
    if (i >= 35 && d.slice(0, 7) !== ym) break;
    const dots = [];
    if (L.eventsOn(d).length) dots.push('#D6B06B');
    if (all('people').some(p => L.nextBirthday(p, d).days === 0)) dots.push('#E07A5F');
    if (L.activeObligations().some(o => o.nextDue === d)) dots.push('#6E8BFF');
    if (L.wasteOn(d).length) dots.push('#7FB7A4');
    days.push(`<button class="${d.slice(0, 7) !== ym ? 'out' : ''} ${d === td ? 'today' : ''} ${d === sel ? 'sel' : ''}" data-a="calSel" data-v="${d}" aria-label="${L.fmtDate(d)}"><span class="n">${Number(d.slice(8))}</span><span class="dd">${dots.slice(0, 3).map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`);
  }
  const [y, m] = ym.split('-').map(Number);
  const items = [];
  for (const e of L.eventsOn(sel)) items.push(`<button class="li" data-a="editEvent" data-id="${e.id}"><span style="width:4px;align-self:stretch;border-radius:2px;background:var(--gold)"></span><div class="grow"><div class="t">${esc(e.title)}</div><div class="small">${e.allDay || !e.time ? 'cały dzień' : esc(e.time) + (e.endTime ? '–' + esc(e.endTime) : '')}${e.endDate && e.endDate !== e.date ? ' · do ' + L.fmtDate(e.endDate) : ''}${e.place ? ' · ' + esc(e.place) : ''}${e.exportedAt && e.updatedAt > e.exportedAt ? ' · zmienione po wysłaniu' : ''}</div></div></button>`);
  for (const p of all('people')) { const n = L.nextBirthday(p, sel); if (n.days === 0) items.push(`<button class="li" data-a="open" data-k="birthdays"><span style="width:4px;align-self:stretch;border-radius:2px;background:#E07A5F"></span><div class="grow"><div class="t">Urodziny: ${esc(p.name)}</div><div class="small">${n.age ? n.age + ' lat' : ''}</div></div></button>`); }
  for (const o of L.activeObligations().filter(o => o.nextDue === sel)) items.push(`<button class="li" data-a="open" data-k="obligations"><span style="width:4px;align-self:stretch;border-radius:2px;background:#6E8BFF"></span><div class="grow"><div class="t">${esc(o.name)}</div><div class="small">${o.amount ? L.zl(o.amount) : 'termin'}</div></div></button>`);
  for (const f of L.wasteOn(sel)) items.push(`<div class="li"><span style="width:4px;align-self:stretch;border-radius:2px;background:#7FB7A4"></span><div class="grow"><div class="t">Wywóz: ${esc(f.name)}</div></div></div>`);
  for (const x of L.tasksOn(sel)) items.push(`<div class="li"><span style="width:4px;align-self:stretch;border-radius:2px;background:#5A6273"></span><div class="grow"><div class="t ${x.done ? 'done-t' : ''}" style="font-weight:600">${esc(x.t.title)}</div><div class="small">zadanie</div></div></div>`);
  return `${header(L.MONTHS_N[m - 1] + ' ' + y, { help: 'calendar', right: `<button class="iconbtn" data-a="calMove" data-v="-1" aria-label="Poprzedni miesiąc">${svg('back', 2)}</button><button class="iconbtn" data-a="calMove" data-v="1" aria-label="Następny miesiąc" style="transform:scaleX(-1)">${svg('back', 2)}</button>` })}
  <div class="card"><div class="cal">${['PN', 'WT', 'ŚR', 'CZ', 'PT', 'SO', 'ND'].map(x => `<span class="wd">${x}</span>`).join('')}${days.join('')}</div>
  <div class="legend" style="flex-wrap:wrap"><span><i style="background:#D6B06B"></i>wydarzenia</span><span><i style="background:#E07A5F"></i>urodziny</span><span><i style="background:#6E8BFF"></i>opłaty</span><span><i style="background:#7FB7A4"></i>wywóz</span></div></div>
  <p class="lbl">${esc(L.fmtDay(sel))}</p>
  <div class="card tight">${items.join('') || '<div class="empty">Nic zaplanowanego.</div>'}</div>
  ${addBtn('addEvent', 'Dodaj wydarzenie')}
  <button class="pill full" data-a="exportIcs">${svg('calendar')} Wyślij wpisy do Kalendarza iPhone'a</button>`;
}
A.calSel = d => { state.params = { ...state.params, sel: d.v, ym: d.v.slice(0, 7) }; render(); };
A.calMove = d => { const ym = state.params.ym || (state.params.sel || L.today()).slice(0, 7); const n = L.addMonths(ym + '-01', Number(d.v)).slice(0, 7); state.params = { ...state.params, ym: n }; render(); };

const eventFields = [
  { k: 'title', label: 'Tytuł', ph: 'np. Spotkanie z Anią' },
  { k: 'date', label: 'Data', type: 'date' },
  { k: 'allDay', label: 'Cały dzień', type: 'switch' },
  { k: 'time', label: 'Godzina', type: 'time' }, { k: 'endTime', label: 'Do godziny (opcjonalnie)', type: 'time' },
  { k: 'endDate', label: 'Do dnia (wyjazd, opcjonalnie)', type: 'date' },
  { k: 'place', label: 'Miejsce', ph: 'opcjonalnie' }, { k: 'note', label: 'Notatka', type: 'textarea' },
  { k: 'kind', label: 'Rodzaj', type: 'chips', opts: [['spotkanie', 'Spotkanie'], ['wyjazd', 'Wyjazd'], ['sprawa', 'Sprawa'], ['inne', 'Inne']] },
];
A.addEvent = () => A.editEvent({});
A.editEvent = d => {
  const e = d.id ? get('events', d.id) : { date: state.params.sel || L.today(), kind: 'spotkanie' };
  sheet(`<div class="h2">${d.id ? 'Wydarzenie' : 'Nowe wydarzenie'}</div>${form(eventFields, e)}
  <button class="pill p full" data-a="saveEvent" data-id="${d.id || ''}">Zapisz</button>
  ${d.id ? `<button class="pill full" data-a="icsOne" data-id="${d.id}">${svg('calendar')} Dodaj do Kalendarza (Google)</button><button class="pill danger full" data-a="delEvent" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.saveEvent = d => {
  const v = readForm(sheetRoot());
  if (!v.title || !v.date) return toast('Podaj tytuł i datę');
  if (v.endDate && v.endDate < v.date) v.endDate = '';
  const e = d.id ? get('events', d.id) : {};
  put('events', Object.assign(e, v));
  closeSheet(); afterChange('Zapisane');
};
A.delEvent = d => removeWithUndo('events', d.id);
const evIcs = e => ({ uid: e.id, title: e.title, date: e.date, endDate: e.endDate, time: e.allDay ? null : e.time, endTime: e.allDay ? null : e.endTime, location: e.place, note: e.note, alarm: e.allDay || !e.time ? null : '-PT30M' });
A.icsOne = d => { const e = get('events', d.id); saveFile('zycko-wydarzenie.ics', L.icsFile([evIcs(e)]), 'text/calendar'); e.exportedAt = new Date(Date.now() + 1000).toISOString(); put('events', e); closeSheet(); };
A.exportIcs = () => {
  const s = L.settings(), cats = s.icsCats || { events: true, birthdays: true, payments: true };
  sheet(`<div class="h2">Wyślij do Kalendarza</div><div class="sub">Powstanie plik .ics. iPhone pokaże okno „Dodaj”, w którym wybierzesz kalendarz Google. Żyćko nie łączy się z Google.</div>
  ${form([{ k: 'events', label: 'Wydarzenia (przyszłe)', type: 'switch' }, { k: 'birthdays', label: 'Urodziny (co rok)', type: 'switch' }, { k: 'payments', label: 'Opłaty i terminy', type: 'switch' }, { k: 'tasks', label: 'Zadania jednorazowe', type: 'switch' }], cats)}
  <div class="small">Ćwiczenia i rozwój nie są wysyłane. Zmiana wpisu w Żyćku nie zmieni go w Google: trzeba wysłać ponownie albo poprawić w Kalendarzu.</div>
  <button class="pill p full" data-a="exportIcsGo">Utwórz plik</button>`);
};
A.exportIcsGo = () => {
  const v = readForm(sheetRoot());
  L.saveSettings({ icsCats: v });
  const items = [], td = L.today();
  if (v.events) for (const e of all('events')) if ((e.endDate || e.date) >= td) { items.push(evIcs(e)); e.exportedAt = new Date(Date.now() + 1000).toISOString(); put('events', e); }
  if (v.birthdays) for (const p of all('people')) { const n = L.nextBirthday(p); items.push({ uid: 'b-' + p.id, title: 'Urodziny: ' + p.name, date: n.date, rrule: 'FREQ=YEARLY', alarm: 'PT9H' }); }
  if (v.payments) for (const o of L.activeObligations()) if (o.nextDue) items.push({ uid: 'o-' + o.id + '-' + o.nextDue, title: o.name + (o.amount ? ' ' + L.zl(o.amount) : ''), date: o.nextDue, rrule: o.interval > 0 ? `FREQ=MONTHLY;INTERVAL=${o.interval}` : null, alarm: `-P${o.leadDays || 0}DT-9H`.replace('DT-9H', 'D') });
  if (v.tasks) for (const t of all('tasks')) if (t.kind === 'once' && t.due >= td) items.push({ uid: 't-' + t.id, title: t.title, date: t.due, time: t.time || null, alarm: t.time ? 'PT0M' : null });
  closeSheet();
  if (!items.length) return toast('Brak wpisów do wysłania');
  saveFile('zycko-kalendarz.ics', L.icsFile(items), 'text/calendar');
};

// ================= ZADANIA =================
function viewTasks() {
  const mode = state.params.mode || 'today';
  const td = L.today();
  const out = [header('Zadania', { help: 'tasks', right: `<button class="iconbtn" data-a="open" data-k="waste" aria-label="Wywóz śmieci">${svg('waste')}</button>` })];
  out.push(`<div class="seg">${[['today', 'Dziś'], ['week', 'Tydzień'], ['all', 'Wszystkie']].map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-a="tMode" data-v="${k}">${l}</button>`).join('')}</div>`);
  const row = (x, extra = '') => `<div class="li ${x.t.optional ? 'muted' : ''}"><button class="chk ${x.done ? 'on' : ''}" data-a="taskToggle" data-id="${x.t.id}" data-d="${x.date}" aria-label="Odhacz">${x.done ? svg('check', 3) : ''}</button><button class="grow" style="text-align:left" data-a="taskMenu" data-id="${x.t.id}" data-d="${x.date}"><div class="${x.done ? 'done-t' : ''}" style="font-size:16px;font-weight:600">${esc(x.t.title)}</div><div class="small">${extra}${x.t.time ? ' ' + x.t.time : ''}</div></button><span class="small">${esc(x.t.category || '')}</span></div>`;
  if (mode === 'today') {
    const over = L.overdueTasks();
    const ts = L.tasksOn(td);
    if (over.length) out.push('<p class="lbl">Zaległe</p><div class="card tight">' + over.map(x => row(x, 'z ' + L.fmtDate(x.date))).join('') + '</div>');
    const main = ts.filter(x => !x.t.optional), opt = ts.filter(x => x.t.optional);
    out.push('<p class="lbl">Dziś</p><div class="card tight">' + (main.map(x => row(x)).join('') || '<div class="empty">Brak zadań na dziś.</div>') + '</div>');
    if (opt.length) out.push('<p class="lbl">Jeśli zdążysz</p><div class="card tight">' + opt.map(x => row(x)).join('') + '</div>');
  } else if (mode === 'week') {
    for (let i = 0; i < 7; i++) {
      const d = L.addDays(td, i), ts = L.tasksOn(d);
      if (!ts.length) continue;
      out.push(`<p class="lbl">${i === 0 ? 'Dziś' : i === 1 ? 'Jutro' : esc(L.fmtDay(d))}</p><div class="card tight">${ts.map(x => row(x)).join('')}</div>`);
    }
  } else {
    const ts = all('tasks').sort((a, b) => a.title.localeCompare(b.title));
    const rec = ts.filter(t => t.kind !== 'once'), once = ts.filter(t => t.kind === 'once');
    const r2 = t => `<button class="li ${t.enabled === false ? 'muted' : ''}" data-a="editTask" data-id="${t.id}"><div class="grow"><div style="font-weight:700">${esc(t.title)}</div><div class="small">${esc(L.taskRule(t))}${t.time ? ' · ' + t.time : ''}${t.optional ? ' · opcjonalne' : ''}${t.enabled === false ? ' · wyłączone' : ''}</div></div><span class="small">${esc(t.category || '')}</span></button>`;
    out.push('<p class="lbl">Cykliczne</p><div class="card tight">' + (rec.map(r2).join('') || '<div class="empty">Brak</div>') + '</div>');
    out.push('<p class="lbl">Jednorazowe</p><div class="card tight">' + (once.map(r2).join('') || '<div class="empty">Brak</div>') + '</div>');
  }
  out.push(addBtn('addTask', 'Dodaj zadanie'));
  return out.join('');
}
A.tMode = d => { state.params = { mode: d.v }; render(); };
const taskFields = [
  { k: 'title', label: 'Nazwa', ph: 'np. Nakarm rybki' },
  { k: 'kind', label: 'Jak często', type: 'chips', opts: [['once', 'Raz'], ['weekly', 'W wybrane dni'], ['everyN', 'Co X dni']] },
  { k: 'due', label: 'Dzień (dla „Raz”)', type: 'date' },
  { k: 'weekdays', label: 'Dni tygodnia (dla „W wybrane dni”)', type: 'days' },
  { k: 'everyN', label: 'Co ile dni (dla „Co X dni”)', type: 'number', ph: 'np. 14' },
  { k: 'startDate', label: 'Od kiedy', type: 'date' },
  { k: 'time', label: 'Godzina (opcjonalnie, przypomni w Skrótach)', type: 'time' },
  { k: 'category', label: 'Kategoria', type: 'chips', opts: TASK_CATS.map(c => [c, c]) },
  { k: 'optional', label: 'Opcjonalne („jeśli zdążysz”)', type: 'switch', hint: 'Nie przypomina się i nie psuje statystyk' },
  { k: 'enabled', label: 'Włączone', type: 'switch' },
];
A.addTask = () => A.editTask({});
A.editTask = d => {
  closeSheet();
  const t = d.id ? get('tasks', d.id) : { kind: 'once', due: L.today(), startDate: L.today(), category: 'Dom', enabled: true, weekdays: [] };
  sheet(`<div class="h2">${d.id ? 'Zadanie' : 'Nowe zadanie'}</div>${form(taskFields, t)}
  <button class="pill p full" data-a="saveTask" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delTask" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.saveTask = d => {
  const v = readForm(sheetRoot());
  if (!v.title) return toast('Podaj nazwę');
  if (v.kind === 'weekly' && !v.weekdays.length) return toast('Wybierz dni tygodnia');
  if (v.kind === 'everyN' && !(v.everyN > 0)) return toast('Podaj co ile dni');
  if (v.kind === 'once' && !v.due) v.due = L.today();
  if (!v.startDate) v.startDate = L.today();
  put('tasks', Object.assign(d.id ? get('tasks', d.id) : {}, v));
  closeSheet(); afterChange('Zapisane');
};
A.delTask = d => removeWithUndo('tasks', d.id, [['taskLogs', l => l.taskId === d.id]]);

// ================= WYWÓZ ŚMIECI =================
function viewWaste() {
  const fr = all('wasteFractions').sort((a, b) => a.name.localeCompare(b.name));
  const td = L.today();
  const up = [];
  for (let i = 0; i < 21 && up.length < 8; i++) { const d = L.addDays(td, i); const w = L.wasteOn(d); if (w.length) up.push(`<div class="li"><span class="small" style="width:70px;flex:none">${i === 0 ? 'dziś' : i === 1 ? 'jutro' : L.DAYS_S[L.dow(d)] + ' ' + Number(d.slice(8)) + '.' + d.slice(5, 7)}</span><div class="opts grow" style="gap:6px">${w.map(f => `<span class="chip" style="background:${f.color}33;color:${f.color}">${esc(f.name)}</span>`).join('')}</div></div>`); }
  return `${header('Wywóz śmieci', { help: 'waste' })}
  <p class="lbl">Najbliższe</p><div class="card tight">${up.join('') || '<div class="empty">Brak terminów. Dodaj frakcje i daty.</div>'}</div>
  <p class="lbl">Frakcje</p><div class="card tight">${fr.map(f => `<button class="li" data-a="editWaste" data-id="${f.id}"><span style="width:12px;height:12px;border-radius:4px;background:${f.color};flex:none"></span><div class="grow"><div style="font-weight:700">${esc(f.name)}</div><div class="small">${f.weekday != null && f.everyWeeks ? `${L.DAYS[f.weekday].toLowerCase()}, co ${f.everyWeeks} tyg.` : `${(f.dates || []).filter(x => x >= td).length} terminów przed nami`}</div></div></button>`).join('') || '<div class="empty">Brak</div>'}</div>
  ${fr.length ? '' : `<button class="pill full" data-a="wasteDefaults">Dodaj typowe frakcje</button>`}
  ${addBtn('addWaste', 'Dodaj frakcję')}
  <div class="small">Wieczorem przed wywozem (19:00) przyjdzie przypomnienie w Skrótach, a rano pozycja na ekranie Dziś.</div>`;
}
A.wasteDefaults = () => { WASTE_DEFAULT.forEach(w => put('wasteFractions', { ...w, dates: [] })); afterChange('Dodano frakcje. Dotknij każdej, aby wpisać daty.'); };
A.addWaste = () => A.editWaste({});
A.editWaste = d => {
  const f = d.id ? get('wasteFractions', d.id) : { name: '', color: '#8C94A4', dates: [] };
  const datesTxt = (f.dates || []).map(x => `${Number(x.slice(8))}.${x.slice(5, 7)}${x.slice(0, 4) !== String(new Date().getFullYear()) ? '.' + x.slice(0, 4) : ''}`).join(', ');
  sheet(`<div class="h2">${d.id ? esc(f.name) : 'Nowa frakcja'}</div>
  ${form([{ k: 'name', label: 'Nazwa', ph: 'np. Papier' }, { k: 'color', label: 'Kolor', type: 'chips', opts: WASTE_DEFAULT.map(w => [w.color, w.name]) }], f)}
  <label class="field"><span>Daty z harmonogramu gminy (wklej, np. 7.01, 21.01, 4.02)</span><textarea class="in" id="wDates">${esc(datesTxt)}</textarea></label>
  <div class="sub">albo reguła:</div>
  ${form([{ k: 'weekday', label: 'Dzień tygodnia', type: 'chips', opts: [[1, 'pn'], [2, 'wt'], [3, 'śr'], [4, 'cz'], [5, 'pt'], [6, 'sb'], ['', 'brak reguły']] }, { k: 'everyWeeks', label: 'Co ile tygodni', type: 'number', ph: 'np. 2' }, { k: 'ruleStart', label: 'Pierwszy wywóz wg reguły', type: 'date' }], { ...f, weekday: f.weekday ?? '' })}
  <button class="pill p full" data-a="saveWaste" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delWaste" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.saveWaste = d => {
  const v = readForm(sheetRoot());
  if (!v.name) return toast('Podaj nazwę');
  const dates = L.parseDates(document.getElementById('wDates').value);
  const f = d.id ? get('wasteFractions', d.id) : {};
  Object.assign(f, { name: v.name, color: v.color || '#8C94A4', dates, weekday: v.weekday === '' || v.weekday == null ? null : Number(v.weekday), everyWeeks: v.everyWeeks || null, ruleStart: v.ruleStart || null });
  if (f.weekday != null && f.everyWeeks && !f.ruleStart) { let s = L.today(); while (L.dow(s) !== f.weekday) s = L.addDays(s, 1); f.ruleStart = s; }
  put('wasteFractions', f);
  closeSheet(); afterChange(`Zapisane (${dates.length} dat)`);
};
A.delWaste = d => removeWithUndo('wasteFractions', d.id);

// ================= URODZINY =================
function viewBirthdays() {
  const ps = all('people').map(p => ({ p, n: L.nextBirthday(p) })).sort((a, b) => a.n.days - b.n.days);
  return `${header('Urodziny', { help: 'birthdays' })}
  <div class="card tight">${ps.map(({ p, n }) => `<button class="li" data-a="editPerson" data-id="${p.id}">${ic('cake', 'sm')}<div class="grow"><div style="font-weight:700">${esc(p.name)}</div><div class="small">${L.fmtDate(n.date)} · ${L.relDays(n.days)}${n.age ? ' · kończy ' + n.age : ''}${p.gift ? ' · prezent' : ''}</div></div>${n.days <= 14 ? `<span class="badge ${n.days === 0 ? 'gold' : 'warn'}">${n.days === 0 ? 'dziś' : n.days + ' dni'}</span>` : ''}</button>`).join('') || '<div class="empty">Brak osób.</div>'}</div>
  ${addBtn('addPerson', 'Dodaj osobę')}`;
}
A.addPerson = () => A.editPerson({});
A.editPerson = d => {
  const p = d.id ? get('people', d.id) : { gift: false, giftLead: 14, yearKnown: true };
  const v = { ...p, bd: p.birthDate ? (p.yearKnown ? p.birthDate : '') : '', dm: p.birthDate && !p.yearKnown ? `${Number(p.birthDate.slice(8))}.${p.birthDate.slice(5, 7)}` : '' };
  sheet(`<div class="h2">${d.id ? esc(p.name) : 'Nowa osoba'}</div>
  ${form([{ k: 'name', label: 'Imię', ph: 'np. Ania' }, { k: 'bd', label: 'Data urodzenia (z rokiem)', type: 'date' }, { k: 'dm', label: 'albo bez roku: dzień.miesiąc', ph: 'np. 14.03' }, { k: 'gift', label: 'Przypomnij o prezencie', type: 'switch' }, { k: 'giftLead', label: 'Ile dni wcześniej', type: 'number' }, { k: 'ideas', label: 'Pomysły na prezent', type: 'textarea' }], v)}
  <button class="pill p full" data-a="savePerson" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delPerson" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.savePerson = d => {
  const v = readForm(sheetRoot());
  if (!v.name) return toast('Podaj imię');
  let birthDate, yearKnown = true;
  if (v.bd) birthDate = v.bd;
  else { const m = (v.dm || '').match(/^(\d{1,2})[.\-/](\d{1,2})$/); if (!m) return toast('Podaj datę'); birthDate = `2000-${String(m[2]).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`; yearKnown = false; }
  put('people', Object.assign(d.id ? get('people', d.id) : {}, { name: v.name, birthDate, yearKnown, gift: v.gift, giftLead: v.giftLead || 14, ideas: v.ideas }));
  closeSheet(); afterChange('Zapisane');
};
A.delPerson = d => removeWithUndo('people', d.id);

// ================= OPŁATY I TERMINY =================
function viewObligations() {
  const mode = state.params.mode || 'list';
  const out = [header('Opłaty i terminy', { help: 'obligations' })];
  out.push(`<div class="seg">${[['list', 'Lista'], ['sum', 'Suma'], ['subs', 'Subskrypcje'], ['tpl', 'Szablony']].map(([k, l]) => `<button class="${mode === k ? 'on' : ''}" data-a="oMode" data-v="${k}">${l}</button>`).join('')}</div>`);
  const obs = L.activeObligations().sort((a, b) => (a.nextDue || '9').localeCompare(b.nextDue || '9'));
  const row = o => { const st = L.obligationState(o); const car = o.carId && get('cars', o.carId); return `<div class="li"><button class="grow row" style="text-align:left" data-a="editOb" data-id="${o.id}">${ic(o.carId ? 'car' : o.kind === 'oplata' ? 'money' : 'doc', 'sm')}<div class="grow"><div style="font-weight:700">${esc(o.name)}${car ? ': ' + esc(car.name) : ''}</div><div class="small">${o.nextDue ? L.fmtDate(o.nextDue) + ' · ' + L.relDays(st.days) : 'bez terminu'}${o.interval > 0 ? ` · co ${o.interval === 1 ? 'miesiąc' : o.interval === 12 ? 'rok' : o.interval + ' mies.'}` : ''}</div></div></button><div style="text-align:right">${o.amount ? `<div style="font-weight:800" class="amount">${L.zl(o.amount)}</div>` : ''}${st.due ? `<button class="badge ${st.days < 0 ? 'bad' : 'warn'}" data-a="obligationDone" data-id="${o.id}">${o.kind === 'oplata' ? 'Zapłać' : 'Zrobione'}</button>` : ''}</div></div>`; };
  if (mode === 'list') {
    const monthly = obs.filter(o => o.interval === 1), rare = obs.filter(o => o.interval !== 1);
    out.push('<p class="lbl">Miesięczne</p><div class="card tight">' + (monthly.map(row).join('') || '<div class="empty">Brak</div>') + '</div>');
    out.push('<p class="lbl">Roczne, rzadsze i terminy</p><div class="card tight">' + (rare.map(row).join('') || '<div class="empty">Brak</div>') + '</div>');
    out.push(addBtn('addObligation', 'Dodaj opłatę lub termin'));
    const hist = all('obligationRecords').sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 15);
    if (hist.length) out.push('<p class="lbl">Ostatnio zapłacone / zrobione</p><div class="card tight">' + hist.map(r => `<div class="li"><div class="grow"><div style="font-weight:600">${esc(r.name)}</div><div class="small">${L.fmtDate(r.paidAt)}${r.paidBy ? ' · ' + esc(memberName(r.paidBy)) : ''}</div></div><span class="amount">${r.amount ? L.zl(r.amount) : ''}</span><button class="iconbtn" style="width:36px;height:36px" data-a="undoRecord" data-id="${r.id}" aria-label="Cofnij">${svg('repeat')}</button></div>`).join('') + '</div>');
  } else if (mode === 'sum') out.push(viewObSummary(obs));
  else if (mode === 'subs') {
    const subs = obs.filter(o => o.subscription);
    const m = subs.reduce((a, o) => a + L.monthlyAvg(o), 0);
    out.push(`<div class="card"><div class="sub" style="font-size:13px">Subskrypcje miesięcznie</div><div style="font-size:30px;font-weight:800" class="amount">${L.zl(Math.round(m))}</div><div class="sub">${L.zl(Math.round(m * 12))} rocznie · ${subs.length} ${L.plural(subs.length, 'pozycja', 'pozycje', 'pozycji')}</div></div>`);
    out.push('<div class="card tight">' + (subs.map(o => `<button class="li" data-a="editOb" data-id="${o.id}"><div class="grow"><div style="font-weight:700">${esc(o.name)}</div><div class="small">${esc(o.note || '')}${o.method ? ' · ' + esc(o.method) : ''} · następne ${o.nextDue ? L.fmtDate(o.nextDue) : '?'}</div></div><span class="amount" style="font-weight:800">${L.zl(o.amount)}</span></button>`).join('') || '<div class="empty">Brak subskrypcji.</div>') + '</div>');
    out.push(`<button class="pill full" data-a="addSub">${svg('plus', 2)} Dodaj subskrypcję</button>`);
  } else out.push(viewTemplates());
  return out.join('');
}
const memberName = id => ((L.settings().members || []).find(m => m.id === id) || { name: '?' }).name;
A.oMode = d => { state.params = { mode: d.v }; render(); };
A.undoRecord = d => {
  const r = get('obligationRecords', d.id); const o = get('obligations', r.obligationId);
  confirmSheet(`Cofnąć „${r.name}” z ${L.fmtDate(r.paidAt)}?`, 'Cofnij', () => { if (o) { o.nextDue = r.dueDate; o.finished = false; put('obligations', o); } del('obligationRecords', r.id); afterChange('Cofnięte'); }, false);
};
function viewObSummary(obs) {
  const td = L.today(), ym = td.slice(0, 7), year = Number(td.slice(0, 4));
  const avg = obs.reduce((a, o) => a + L.monthlyAvg(o), 0);
  const recs = all('obligationRecords');
  const paidThis = recs.filter(r => r.paidAt.startsWith(ym)).reduce((a, r) => a + (r.amount || 0), 0);
  const dueThis = obs.filter(o => o.amount && o.nextDue && o.nextDue.startsWith(ym)).reduce((a, o) => a + o.amount, 0);
  const groups = GROUPS.map(g => ({ name: g, v: obs.filter(o => (o.group || 'Inne') === g).reduce((a, o) => a + L.monthlyAvg(o), 0), color: GROUP_COLORS[g] }));
  const months = Array(12).fill(0);
  for (const o of obs) if (o.amount) for (const d of L.dueDatesInYear(o, year)) months[Number(d.slice(5, 7)) - 1] += o.amount;
  for (const r of recs) if (r.paidAt.startsWith(String(year)) && r.amount) { const due = r.dueDate || r.paidAt; if (due.startsWith(String(year))) months[Number(due.slice(5, 7)) - 1] += r.amount; }
  const members = L.settings().members || [];
  const byWho = members.map(m => ({ m, v: recs.filter(r => r.paidAt.startsWith(ym) && r.paidBy === m.id).reduce((a, r) => a + (r.amount || 0), 0) }));
  let split = '';
  if (L.settings().splitHalf && members.length === 2) {
    const tot = byWho[0].v + byWho[1].v, half = tot / 2;
    const diff = Math.round(byWho[0].v - half);
    split = diff === 0 ? 'Po połowie: rozliczone.' : diff > 0 ? `Po połowie: ${esc(members[1].name)} oddaje ${esc(members[0].name)} ${L.zl(diff)}.` : `Po połowie: ${esc(members[0].name)} oddaje ${esc(members[1].name)} ${L.zl(-diff)}.`;
  }
  const subOf = {};
  for (const o of obs.filter(o => o.group === 'Dom')) { const k = o.subgroup || 'inne'; subOf[k] = (subOf[k] || 0) + L.monthlyAvg(o); }
  return `<div class="card"><div class="sub" style="font-size:13px">Średnio miesięcznie</div><div style="font-size:34px;font-weight:800;letter-spacing:-.02em" class="amount">${L.zl(Math.round(avg), false)}</div><div class="sub" style="font-size:13px">${L.zl(Math.round(avg * 12), false)} rocznie · ${obs.filter(o => o.amount && o.interval > 0).length} opłat stałych</div>
  <div style="height:1px;background:var(--line)"></div>
  <div class="row"><div class="grow"><div class="sub" style="font-size:13px">W tym miesiącu jeszcze do zapłaty</div><div style="font-size:20px;font-weight:800" class="amount">${L.zl(dueThis, false)}</div></div><div style="text-align:right"><div class="sub" style="font-size:13px">Zapłacone</div><div style="font-size:20px;font-weight:800;color:var(--ok)" class="amount">${L.zl(paidThis, false)}</div></div></div>
  <div class="bar"><div style="width:${dueThis + paidThis ? (paidThis / (dueThis + paidThis)) * 100 : 0}%;background:var(--ok)"></div></div></div>
  <p class="lbl">Na co idzie (średnio / mies.)</p>
  <div class="card"><div class="row" style="gap:18px">${donut(groups, 'razem', L.zl(Math.round(avg), false))}<div class="grow col" style="gap:10px">${groups.map(g => `<div class="row" style="gap:8px"><span style="width:10px;height:10px;border-radius:3px;flex:none;background:${g.color}"></span><span class="grow" style="font-size:14px;font-weight:600">${g.name}</span><span style="font-size:14px;font-weight:800" class="amount">${L.zl(Math.round(g.v), false)}</span><span class="small" style="width:34px;text-align:right">${avg ? Math.round((g.v / avg) * 100) : 0}%</span></div>`).join('')}</div></div></div>
  ${Object.keys(subOf).length ? `<p class="lbl">Dom: podgrupy</p><div class="card tight">${Object.entries(subOf).map(([k, v]) => `<div class="li"><span class="grow" style="font-weight:600">${esc(k)}</span><span class="amount">${L.zl(Math.round(v), false)} / mies. · ${L.zl(Math.round(v * 12), false)} / rok</span></div>`).join('')}</div>` : ''}
  <p class="lbl">Rok ${year}, miesiąc po miesiącu</p><div class="card">${barChart(months.map(v => v / 100), null, L.MONTHS_S.map(m => m.slice(0, 3)), { h: 120, w: 14 })}<div class="small">Wyższe słupki to miesiące z większymi opłatami. Warto się na nie przygotować.</div></div>
  ${members.length > 1 ? `<p class="lbl">Kto płacił w tym miesiącu</p><div class="card">${byWho.map(x => `<div class="row"><span class="grow" style="font-weight:600">${esc(x.m.name)}</span><b class="amount">${L.zl(x.v, false)}</b></div>`).join('')}${split ? `<div class="sub" style="font-size:13px">${split}</div>` : ''}</div>` : ''}
  <button class="pill full" data-a="exportObCsv">Eksport historii zapłat (CSV)</button>`;
}
A.exportObCsv = () => {
  const rows = [['Nazwa', 'Grupa', 'Termin', 'Zapłacono', 'Kwota zł', 'Kto']].concat(all('obligationRecords').sort((a, b) => a.paidAt.localeCompare(b.paidAt)).map(r => [r.name, r.group, r.dueDate, r.paidAt, r.amount != null ? (r.amount / 100).toFixed(2).replace('.', ',') : '', r.paidBy ? memberName(r.paidBy) : '']));
  saveFile('zycko-oplaty.csv', '﻿' + L.csv(rows), 'text/csv');
};
function obFields(o) {
  const cars = all('cars');
  const members = L.settings().members || [];
  return [
    { k: 'name', label: 'Nazwa', ph: 'np. Czynsz, OC, Przegląd pieca' },
    { k: 'kind', label: 'Rodzaj', type: 'chips', opts: [['oplata', 'Opłata (z kwotą)'], ['termin', 'Termin (bez kwoty)']] },
    { k: 'amount', label: 'Kwota', type: 'money' },
    { k: 'nextDue', label: 'Najbliższy termin', type: 'date' },
    { k: 'interval', label: 'Powtarzanie', type: 'chips', opts: [[1, 'co miesiąc'], [3, 'co kwartał'], [6, 'co pół roku'], [12, 'co rok'], [24, 'co 2 lata'], [0, 'jednorazowo']] },
    { k: 'leadDays', label: 'Przypomnij ile dni wcześniej', type: 'number', ph: 'np. 7' },
    { k: 'group', label: 'Grupa', type: 'chips', opts: GROUPS.map(g => [g, g]) },
    { k: 'subgroup', label: 'Podgrupa (np. czynsz, media, internet)', ph: 'opcjonalnie' },
    ...(cars.length ? [{ k: 'carId', label: 'Auto', type: 'chips', opts: [['', 'brak'], ...cars.map(c => [c.id, c.name])] }] : []),
    { k: 'subscription', label: 'Subskrypcja', type: 'switch' },
    { k: 'method', label: 'Czym płacisz (opcjonalnie)', ph: 'np. karta, PayPal' },
    ...(members.length > 1 ? [{ k: 'defaultPayer', label: 'Kto zwykle płaci', type: 'chips', opts: members.map(m => [m.id, m.name]) }] : []),
    { k: 'note', label: 'Notatka', type: 'textarea' },
  ];
}
A.addObligation = () => A.editOb({});
A.addSub = () => A.editOb({ sub: '1' });
A.editOb = d => {
  const o = d.id ? get('obligations', d.id) : { kind: 'oplata', interval: 1, leadDays: d.sub ? 3 : 5, group: 'Inne', subscription: !!d.sub, nextDue: L.today(), carId: d.car || '' };
  sheet(`<div class="h2">${d.id ? esc(o.name) : 'Nowa pozycja'}</div>${form(obFields(o), o)}
  <button class="pill p full" data-a="saveOb" data-id="${d.id || ''}">Zapisz</button>
  ${d.id ? `<button class="pill full" data-a="obligationDoneS" data-id="${d.id}">${o.kind === 'oplata' ? 'Oznacz jako zapłacone' : 'Oznacz jako zrobione'}</button><button class="pill danger full" data-a="delOb" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.obligationDoneS = d => { closeSheet(); A.obligationDone(d); };
A.saveOb = d => {
  const v = readForm(sheetRoot());
  if (!v.name) return toast('Podaj nazwę');
  v.interval = Number(v.interval || 0); v.leadDays = v.leadDays ?? 7;
  if (v.kind === 'termin' && v.amount == null) v.amount = null;
  put('obligations', Object.assign(d.id ? get('obligations', d.id) : { enabled: true }, v));
  closeSheet(); afterChange('Zapisane');
};
A.delOb = d => removeWithUndo('obligations', d.id);

function viewTemplates() {
  const secs = [...new Set(TEMPLATES.map(t => t.sec))];
  const on = id => all('obligations').some(o => o.templateId === id && o.enabled !== false && !o.finished) || all('tasks').some(t => t.templateId === id && t.enabled !== false);
  return `<div class="sub">Włącz, co chcesz pilnować. Zapytam tylko o najbliższy termin. Wyłączone znikają z ekranu Dziś, ale zostaje historia.</div>` + secs.map(s => `<p class="lbl">${s}</p><div class="card tight">${TEMPLATES.filter(t => t.sec === s).map(t => `<div class="li"><span class="grow" style="font-weight:600">${esc(t.name)}</span><button class="switch ${on(t.id) ? 'on' : ''}" data-a="tplToggle" data-id="${t.id}" aria-label="${esc(t.name)}"></button></div>`).join('')}</div>`).join('');
}
A.tplToggle = d => {
  const t = TEMPLATES.find(x => x.id === d.id);
  const ob = all('obligations').find(o => o.templateId === t.id && !o.finished);
  const tk = all('tasks').find(x => x.templateId === t.id);
  const existing = ob || tk;
  if (existing && existing.enabled !== false) { existing.enabled = false; put(ob ? 'obligations' : 'tasks', existing); return afterChange('Wyłączone'); }
  if (existing) { existing.enabled = true; put(ob ? 'obligations' : 'tasks', existing); return afterChange('Włączone'); }
  if (t.task) { put('tasks', { title: t.name, ...t.task, startDate: L.today(), enabled: true, templateId: t.id }); return afterChange('Dodano zadanie'); }
  const cars = all('cars');
  const o = { name: t.name, kind: t.kind, interval: t.interval, leadDays: t.lead, group: t.group, subscription: !!t.sub, templateId: t.id, enabled: true, nextDue: L.today(), carId: t.car && cars.length === 1 ? cars[0].id : '' };
  sheet(`<div class="h2">${esc(t.name)}</div><div class="sub">Kiedy najbliższy termin?</div>${form(obFields(o), o)}<button class="pill p full" data-a="saveOb" data-id="">Zapisz</button>`, root => { root.dataset.tpl = t.id; });
  A.saveOb = dd => {
    const v = readForm(sheetRoot());
    if (!v.name) return toast('Podaj nazwę');
    v.interval = Number(v.interval || 0);
    put('obligations', Object.assign(dd.id ? get('obligations', dd.id) : { enabled: true, templateId: sheetRoot().dataset.tpl || undefined }, v));
    closeSheet(); afterChange('Zapisane');
  };
};

// ================= ROZWÓJ =================
function viewDev() {
  const rs = L.routines().filter(r => r.category === 'rozwoj');
  const td = L.today();
  const mon = L.monday(td);
  const minsFor = (r, a, b) => all('routineLogs').filter(l => l.routineId === r.id && l.date >= a && l.date <= b && (l.status === 'done' || l.status === 'swapped')).reduce((x, l) => x + (l.durationMin || 0), 0);
  return `${header('Rozwój', { help: 'dev' })}
  ${rs.map(r => { const w = minsFor(r, mon, td), p = minsFor(r, L.addDays(mon, -7), L.addDays(mon, -1)); const st = L.routineStatus(r, td); return `<div class="card"><div class="row">${ic(r.icon || 'book')}<button class="grow" style="text-align:left" data-a="editRoutine" data-id="${r.id}"><div class="t">${esc(r.name)}</div><div class="small">${r.start}–${r.end} · ${r.duration} min · seria ${L.streak(r)}</div></button>${L.scheduledOn(r, td) && (st === 'pending' || st === 'postponed') ? `<button class="pill sm p" data-a="startTimer" data-id="${r.id}">Start</button>` : L.isDone(st) ? '<span class="badge ok">Dziś zrobione</span>' : ''}</div>
  <div class="row small"><span class="grow">Ten tydzień: <b style="color:var(--tx)">${w} min</b></span><span>poprzedni: ${p} min</span></div></div>`; }).join('') || '<div class="empty">Dodaj własne aktywności, np. krzyżówki, psychologia, czytanie po 10 minut.</div>'}
  ${addBtn('addDev', 'Dodaj aktywność')}
  <div class="small">Aktywności rozwoju działają jak rutyny: pojawiają się na ekranie Dziś, można je przesunąć lub odrzucić, a Skróty przypominają w ich oknie czasowym.</div>`;
}

// ================= NAWYKI =================
function viewHabits() {
  const hs = all('habits').filter(h => !h.archived);
  return `${header('Nawyki', { help: 'habits' })}
  ${hs.map(h => { const i = L.habitInfo(h); return h.kind === 'quit' ? `<div class="card"><div class="row">${ic('nosmoke')}<button class="grow" style="text-align:left" data-a="editHabit" data-id="${h.id}"><div class="t">Bez: ${esc(h.name)}</div><div class="small">od ${L.fmtDateY(h.startDate)} · najdłużej ${i.best} dni</div></button></div>
    <div class="row"><div class="grow"><div style="font-size:34px;font-weight:800">${i.days} ${L.plural(i.days, 'dzień', 'dni', 'dni')}</div>${h.costPerDay ? `<div class="sub">zaoszczędzone ${L.zl(i.saved, false)} w tej serii</div>` : ''}</div></div>
    <button class="pill full" data-a="relapse" data-id="${h.id}">Wpadka (zaczynam od nowa)</button></div>`
    : `<div class="card"><div class="row"><button class="chk ${i.doneToday ? 'on' : ''}" data-a="habitToggle" data-id="${h.id}" aria-label="Odhacz">${i.doneToday ? svg('check', 3) : ''}</button><button class="grow" style="text-align:left" data-a="editHabit" data-id="${h.id}"><div class="t">${esc(h.name)}</div><div class="small">seria ${i.streak} · razem ${i.total} dni</div></button></div></div>`; }).join('') || '<div class="empty">Brak nawyków. Dodaj np. „papierosy” jako nawyk do rzucenia.</div>'}
  ${addBtn('addHabit', 'Dodaj nawyk')}`;
}
A.addHabit = () => A.editHabit({});
A.editHabit = d => {
  const h = d.id ? get('habits', d.id) : { kind: 'quit', startDate: L.today() };
  sheet(`<div class="h2">${d.id ? esc(h.name) : 'Nowy nawyk'}</div>${form([{ k: 'name', label: 'Nazwa', ph: 'np. papierosy' }, { k: 'kind', label: 'Rodzaj', type: 'chips', opts: [['quit', 'Rzucam (licznik dni bez)'], ['build', 'Buduję (odhaczam codziennie)']] }, { k: 'startDate', label: 'Od kiedy', type: 'date' }, { k: 'costPerDay', label: 'Ile dziennie kosztowało (opcjonalnie)', type: 'money' }], h)}
  <button class="pill p full" data-a="saveHabit" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delHabit" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.saveHabit = d => { const v = readForm(sheetRoot()); if (!v.name) return toast('Podaj nazwę'); if (!v.startDate) v.startDate = L.today(); put('habits', Object.assign(d.id ? get('habits', d.id) : {}, v)); closeSheet(); afterChange('Zapisane'); };
A.delHabit = d => removeWithUndo('habits', d.id, [['habitLogs', l => l.habitId === d.id]]);
A.relapse = d => confirmSheet('Zapisać wpadkę? Licznik zacznie się od dziś, najdłuższa seria zostaje w historii.', 'Zapisz wpadkę', () => { put('habitLogs', { habitId: d.id, date: L.today(), type: 'relapse' }); afterChange('Zapisane. Jutro dzień 1. Dasz radę.'); }, false);

// ================= LEKI =================
function viewMeds() {
  const ms = all('medications');
  return `${header('Leki i suplementy', { help: 'meds' })}
  <div class="card tight">${ms.map(m => { const d = L.medDaysLeft(m); return `<button class="li ${m.enabled === false ? 'muted' : ''}" data-a="editMed" data-id="${m.id}">${ic('pill', 'sm')}<div class="grow"><div style="font-weight:700">${esc(m.name)}${m.dose ? ' · ' + esc(m.dose) : ''}</div><div class="small">${(m.times || []).join(', ')}${m.weekdays && m.weekdays.length && m.weekdays.length < 7 ? ' · ' + m.weekdays.map(x => L.DAYS_S[x]).join(', ') : ''}${m.endDate ? ' · do ' + L.fmtDate(m.endDate) : ''}</div></div>${d != null ? `<span class="badge ${d <= (m.refillLead || 7) ? 'warn' : ''}">zapas ${d} dni</span>` : ''}</button>`; }).join('') || '<div class="empty">Brak pozycji.</div>'}</div>
  ${addBtn('addMed', 'Dodaj lek lub suplement')}
  <div class="small">Aplikacja niczego nie doradza ani nie sprawdza interakcji. Pilnuje tylko tego, co wpiszesz. Przypomnienie przyjdzie w Skrótach o najbliższej godzinie z listy automatyzacji.</div>`;
}
A.addMed = () => A.editMed({});
A.editMed = d => {
  const m = d.id ? get('medications', d.id) : { times: ['08:00'], weekdays: [0, 1, 2, 3, 4, 5, 6], perDose: 1, refillLead: 7, enabled: true, startDate: L.today() };
  sheet(`<div class="h2">${d.id ? esc(m.name) : 'Nowy lek / suplement'}</div>${form([{ k: 'name', label: 'Nazwa', ph: 'np. Witamina D' }, { k: 'dose', label: 'Dawka', ph: 'np. 1 tabletka, 2000 j.' }, { k: 'times', label: 'Godziny przyjęcia', type: 'times' }, { k: 'weekdays', label: 'Dni', type: 'days' }, { k: 'startDate', label: 'Od', type: 'date' }, { k: 'endDate', label: 'Do (kuracja, opcjonalnie)', type: 'date' }, { k: 'stock', label: 'Zapas (sztuk)', type: 'number', ph: 'opcjonalnie' }, { k: 'perDose', label: 'Sztuk na dawkę', type: 'number' }, { k: 'refillLead', label: 'Przypomnij o zakupie, gdy zapas na tyle dni', type: 'number' }, { k: 'note', label: 'Notatka', type: 'textarea' }, { k: 'enabled', label: 'Aktywne', type: 'switch' }], m)}
  <button class="pill p full" data-a="saveMed" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delMed" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.saveMed = d => { const v = readForm(sheetRoot()); if (!v.name) return toast('Podaj nazwę'); if (!v.times.length) return toast('Podaj godzinę, np. 08:00'); v.perDose = v.perDose || 1; put('medications', Object.assign(d.id ? get('medications', d.id) : {}, v)); closeSheet(); afterChange('Zapisane'); };
A.delMed = d => removeWithUndo('medications', d.id, [['medLogs', l => l.medicationId === d.id]]);

// ================= LICZNIKI =================
function viewMeters() {
  const ms = all('meters');
  const out = [header('Liczniki', { help: 'meters' })];
  for (const m of ms) {
    const rs = L.meterReadings(m.id);
    const use = []; for (let i = 1; i < rs.length; i++) use.push({ d: rs[i].date, v: Math.round((rs[i].value - rs[i - 1].value) * 1000) / 1000 });
    const last12 = use.slice(-12);
    const avg = last12.length ? last12.reduce((a, x) => a + x.v, 0) / last12.length : 0;
    const lastU = use[use.length - 1], prevU = use[use.length - 2];
    const yoy = lastU && use.find(x => x.d.slice(0, 7) === L.addMonths(lastU.d, -12).slice(0, 7));
    out.push(`<div class="card"><div class="row">${ic('meter')}<button class="grow" style="text-align:left" data-a="editMeter" data-id="${m.id}"><div class="t">${esc(m.name)}</div><div class="small">${rs.length ? `ostatni stan ${rs[rs.length - 1].value} ${esc(m.unit)} (${L.fmtDate(rs[rs.length - 1].date)})` : 'brak odczytów'}${m.serial ? ' · nr ' + esc(m.serial) : ''}</div></button><button class="pill sm p" data-a="addMeterReading" data-id="${m.id}">Wpisz</button></div>
    ${last12.length ? barChart(last12.map(x => x.v), null, last12.map(x => L.MONTHS_S[Number(x.d.slice(5, 7)) - 1].slice(0, 3)), { h: 90, blue: true, w: 12 }) + `<div class="small">Zużycie: ostatnio ${lastU.v} ${esc(m.unit)}${prevU ? `, miesiąc wcześniej ${prevU.v}` : ''}${yoy ? `, rok temu ${yoy.v}` : ''} · średnia ${Math.round(avg * 100) / 100}</div>` : ''}</div>`);
  }
  if (!ms.length) out.push(`<div class="empty">Brak liczników.</div><button class="pill full" data-a="meterDefaults">Dodaj wodę zimną i ciepłą</button>`);
  out.push(addBtn('addMeter', 'Dodaj licznik'));
  if (ms.length) out.push(`<button class="pill full" data-a="exportMeters">Eksport odczytów (CSV)</button>`);
  out.push('<div class="small">1. dnia miesiąca „Spisz liczniki” pojawi się na górze ekranu Dziś i w porannej informacji, aż wpiszesz stany.</div>');
  return out.join('');
}
A.meterDefaults = () => { put('meters', { name: 'Woda zimna', unit: 'm³', active: true }); put('meters', { name: 'Woda ciepła', unit: 'm³', active: true }); afterChange('Dodano'); };
A.addMeter = () => A.editMeter({});
A.editMeter = d => {
  const m = d.id ? get('meters', d.id) : { unit: 'm³', active: true };
  const rs = d.id ? L.meterReadings(d.id).slice(-6).reverse() : [];
  sheet(`<div class="h2">${d.id ? esc(m.name) : 'Nowy licznik'}</div>${form([{ k: 'name', label: 'Nazwa', ph: 'np. Woda zimna, łazienka' }, { k: 'unit', label: 'Jednostka', type: 'chips', opts: [['m³', 'm³'], ['kWh', 'kWh'], ['GJ', 'GJ']] }, { k: 'serial', label: 'Numer licznika (opcjonalnie)' }, { k: 'active', label: 'Aktywny', type: 'switch' }], m)}
  ${rs.length ? `<p class="lbl">Ostatnie odczyty</p><div class="card tight">${rs.map(r => `<div class="li"><span class="grow">${L.fmtDateY(r.date)}</span><b>${r.value}</b><button class="iconbtn" style="width:36px;height:36px" data-a="delReading" data-id="${r.id}" aria-label="Usuń odczyt">${svg('trash')}</button></div>`).join('')}</div>` : ''}
  <button class="pill p full" data-a="saveMeter" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delMeter" data-id="${d.id}">Usuń licznik</button>` : ''}`);
};
A.saveMeter = d => { const v = readForm(sheetRoot()); if (!v.name) return toast('Podaj nazwę'); put('meters', Object.assign(d.id ? get('meters', d.id) : {}, v)); closeSheet(); afterChange('Zapisane'); };
A.delMeter = d => removeWithUndo('meters', d.id, [['meterReadings', r => r.meterId === d.id]]);
A.delReading = d => { const r = get('meterReadings', d.id); del('meterReadings', d.id); closeSheet(); afterChange('Usunięto odczyt', () => { put('meterReadings', r); render(); }); };
A.addMeterReading = d => {
  const ms = all('meters').filter(m => m.active !== false);
  if (!ms.length) { closeSheet(); return go('meters'); }
  const list = d.id ? ms.filter(m => m.id === d.id) : ms;
  sheet(`<div class="h2">Odczyt liczników</div><label class="field"><span>Data</span><input class="in" type="date" id="mrDate" value="${L.today()}"></label>
  ${list.map(m => { const rs = L.meterReadings(m.id); const last = rs[rs.length - 1]; return `<label class="field"><span>${esc(m.name)} (${esc(m.unit)})${last ? ` · poprzednio ${last.value}` : ''}</span><input class="in" inputmode="decimal" data-meter="${m.id}" placeholder="stan licznika"></label>`; }).join('')}
  <button class="pill p full" data-a="saveReadings">Zapisz</button>`);
};
A.saveReadings = () => {
  const date = document.getElementById('mrDate').value || L.today();
  const warns = [];
  let n = 0;
  sheetRoot().querySelectorAll('[data-meter]').forEach(el => {
    const val = Number(el.value.replace(',', '.'));
    if (!el.value.trim() || Number.isNaN(val)) return;
    const m = get('meters', el.dataset.meter);
    const rs = L.meterReadings(m.id).filter(r => r.date < date);
    const last = rs[rs.length - 1];
    if (last && val < last.value) warns.push(`${m.name}: stan niższy niż poprzedni. Sprawdź odczyt.`);
    else if (last && rs.length >= 3) {
      const use = []; for (let i = 1; i < rs.length; i++) use.push(rs[i].value - rs[i - 1].value);
      const avg = use.reduce((a, b) => a + b, 0) / use.length;
      if (avg > 0 && val - last.value > 2 * avg) warns.push(`${m.name}: zużycie ponad 2× większe niż średnio. Sprawdź odczyt, a może cieknie kran lub spłuczka?`);
    }
    put('meterReadings', { meterId: m.id, date, value: val });
    n++;
  });
  closeSheet(); afterChange(n ? 'Zapisane' : 'Nic nie wpisano');
  if (warns.length) setTimeout(() => sheet(`<div class="h2">Sprawdź odczyt</div>${warns.map(w => `<div class="sub">${esc(w)}</div>`).join('')}<button class="pill full" data-a="closeSheet">OK</button>`), 300);
};
A.exportMeters = () => {
  const rows = [['Licznik', 'Data', 'Stan', 'Jednostka']];
  for (const m of all('meters')) for (const r of L.meterReadings(m.id)) rows.push([m.name, r.date, String(r.value).replace('.', ','), m.unit]);
  saveFile('zycko-liczniki.csv', '﻿' + L.csv(rows), 'text/csv');
};

// ================= AUTO =================
function viewCars(p) {
  const cars = all('cars');
  if (!cars.length) return `${header('Auto', { help: 'cars' })}<div class="empty">Dodaj auto, żeby pilnować OC, przeglądu, oleju i przebiegu.</div>${addBtn('addCar', 'Dodaj auto')}`;
  const cur = (p.id && get('cars', p.id)) || cars[0];
  const obs = L.activeObligations().filter(o => o.carId === cur.id).sort((a, b) => (a.nextDue || '').localeCompare(b.nextDue || ''));
  const ml = L.mileageOf(cur.id);
  const lastKm = ml[ml.length - 1];
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const ym = L.addMonths(L.today().slice(0, 8) + '01', -i).slice(0, 7);
    const inM = ml.filter(r => r.date.slice(0, 7) <= ym);
    const before = ml.filter(r => r.date.slice(0, 7) < ym);
    const a = before.length ? before[before.length - 1].km : null, b = inM.length ? inM[inM.length - 1].km : null;
    monthly.push({ l: L.MONTHS_S[Number(ym.slice(5)) - 1].slice(0, 3), v: a != null && b != null ? b - a : 0 });
  }
  const year = L.today().slice(0, 4);
  const cost = all('obligationRecords').filter(r => r.paidAt.startsWith(year) && get('obligations', r.obligationId) && get('obligations', r.obligationId).carId === cur.id).reduce((a, r) => a + (r.amount || 0), 0);
  const oil = obs.find(o => /olej/i.test(o.name));
  let oilKm = '';
  if (oil && cur.oilEveryKm && cur.oilLastKm != null && lastKm) oilKm = `Do wymiany oleju zostało ${Math.max(0, cur.oilLastKm + cur.oilEveryKm - lastKm.km).toLocaleString('pl-PL')} km.`;
  return `${header('Auto', { help: 'cars', right: `<button class="iconbtn" data-a="editCar" data-id="${cur.id}" aria-label="Edytuj auto">${svg('edit')}</button>` })}
  <div class="grid2">${cars.map(c => `<button class="card" style="gap:2px;padding:12px;text-align:left;${c.id === cur.id ? 'background:var(--gold);color:var(--ink);border-color:var(--gold)' : ''}" data-a="carPick" data-id="${c.id}"><span style="font-size:16px;font-weight:800">${esc(c.name)}</span><span style="font-size:12px;opacity:.8">${esc(c.plate || '')}${c.year ? ' · ' + c.year : ''}</span></button>`).join('')}</div>
  <div class="card" style="gap:14px">${obs.map(o => { const st = L.obligationState(o); const pct = st.days == null ? 0 : Math.max(0, Math.min(100, 100 - (st.days / ((o.interval || 12) * 30.4)) * 100)); return `<button class="col" style="text-align:left;gap:6px" data-a="editOb" data-id="${o.id}"><div class="row"><span class="grow t" style="font-size:15px">${esc(o.name)}</span><span style="font-size:13px;font-weight:700;color:var(--${st.tone === 'bad' ? 'bad' : st.days < 30 ? 'warn' : 'ok'})">${L.relDays(st.days)}</span></div><div class="bar" style="height:6px"><div style="width:${pct}%;background:var(--${st.tone === 'bad' ? 'bad' : st.days < 30 ? 'warn' : 'ok'})"></div></div><div class="small">${o.nextDue ? L.fmtDateY(o.nextDue) : ''}${o.amount ? ' · ' + L.zl(o.amount) : ''}</div></button>`; }).join('') || '<div class="empty">Brak terminów dla tego auta.</div>'}
  <button class="pill" data-a="addCarOb" data-id="${cur.id}">${svg('plus', 2)} Dodaj termin (OC, AC, przegląd, olej, opony)</button></div>
  <p class="lbl">Przebieg</p>
  <div class="card"><div class="row"><div class="grow"><div style="font-size:26px;font-weight:800">${lastKm ? lastKm.km.toLocaleString('pl-PL') + ' km' : '—'}</div><div class="small">${lastKm ? 'ostatni wpis ' + L.fmtDate(lastKm.date) : 'brak wpisów'}</div></div><button class="pill sm" data-a="addMileage" data-id="${cur.id}">Wpisz przebieg</button></div>
  ${ml.length > 1 ? barChart(monthly.map(x => x.v), null, monthly.map(x => x.l), { h: 80, blue: true }) + '<div class="small">Kilometry przejechane w miesiącu</div>' : ''}
  ${oilKm ? `<div class="sub">${oilKm}</div>` : ''}</div>
  <div class="card"><div class="row"><span class="grow" style="font-weight:600">Koszty auta w ${year}</span><b style="font-size:18px" class="amount">${L.zl(cost, false)}</b></div></div>
  ${cars.length < 4 ? addBtn('addCar', 'Dodaj kolejne auto') : ''}`;
}
A.carPick = d => { state.params = { id: d.id }; render(); };
A.addCar = () => A.editCar({});
A.editCar = d => {
  const c = d.id ? get('cars', d.id) : {};
  sheet(`<div class="h2">${d.id ? esc(c.name) : 'Nowe auto'}</div>${form([{ k: 'name', label: 'Nazwa', ph: 'np. Octavia' }, { k: 'plate', label: 'Numer rejestracyjny' }, { k: 'year', label: 'Rok', type: 'number' }, { k: 'oilEveryKm', label: 'Olej co ile km (opcjonalnie)', type: 'number', ph: 'np. 15000' }, { k: 'oilLastKm', label: 'Przebieg przy ostatniej wymianie oleju', type: 'number' }], c)}
  <button class="pill p full" data-a="saveCar" data-id="${d.id || ''}">Zapisz</button>${d.id ? `<button class="pill danger full" data-a="delCar" data-id="${d.id}">Usuń auto</button>` : ''}`);
};
A.saveCar = d => { const v = readForm(sheetRoot()); if (!v.name) return toast('Podaj nazwę'); const c = put('cars', Object.assign(d.id ? get('cars', d.id) : {}, v)); closeSheet(); state.params = { id: c.id }; afterChange('Zapisane'); };
A.delCar = d => removeWithUndo('cars', d.id, [['mileage', r => r.carId === d.id]]);
A.addCarOb = d => sheet(`<div class="h2">Dodaj termin</div><div class="opts">${['OC', 'AC', 'Przegląd techniczny', 'Wymiana oleju', 'Opony letnie', 'Opony zimowe', 'Inne'].map(n => `<button class="opt" data-a="addCarObGo" data-id="${d.id}" data-v="${n}">${n}</button>`).join('')}</div>`);
A.addCarObGo = d => {
  closeSheet();
  const paid = d.v === 'OC' || d.v === 'AC';
  const o = { name: d.v === 'Inne' ? '' : d.v, kind: paid ? 'oplata' : 'termin', interval: 12, leadDays: paid ? 30 : 14, group: 'Auto', carId: d.id, nextDue: L.today() };
  sheet(`<div class="h2">${esc(d.v)}</div>${form(obFields(o), o)}<button class="pill p full" data-a="saveOb" data-id="">Zapisz</button>`);
};
A.addMileage = d => {
  const cars = all('cars');
  if (!cars.length) { closeSheet(); return go('cars'); }
  const cid = d.id || cars[0].id;
  sheet(`<div class="h2">Przebieg</div>${cars.length > 1 && !d.id ? form([{ k: 'carId', label: 'Auto', type: 'chips', opts: cars.map(c => [c.id, c.name]) }], { carId: cid }) : `<input type="hidden" data-f="carId" value="${cid}">`}
  ${form([{ k: 'km', label: 'Stan licznika (km)', type: 'number' }, { k: 'date', label: 'Data', type: 'date' }], { date: L.today() })}<button class="pill p full" data-a="saveMileage">Zapisz</button>`);
};
A.saveMileage = () => { const v = readForm(sheetRoot()); if (!v.km) return toast('Podaj przebieg'); put('mileage', { carId: v.carId, km: v.km, date: v.date || L.today() }); closeSheet(); afterChange('Zapisane'); };
