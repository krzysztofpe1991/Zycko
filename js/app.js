// Żyćko: główny moduł (start, nawigacja, ekran Dziś, rutyny, odtwarzacz treningu).
import { openDB, all, get, put, del } from './db.js';
import * as L from './logic.js';
import { EX, DECLINE_REASONS, ICONS, DEV_ICONS } from './data.js';
import { esc, svg, ic, state, A, setRender, render, go, header, sheet, closeSheet, sheetRoot, confirmSheet, toast, form, readForm, barChart, saveFile } from './ui.js';
import { renderPanel, PANELS } from './panels.js';
import { renderSettingsPanel, maybeOnboarding, syncShortcuts, planDirty, HELP } from './settings.js';

export const APP_VERSION = '1.0.0';

const TABS = [
  ['today', 'Dziś', 'today'], ['routines', 'Rutyny', 'routine'], ['calendar', 'Kalendarz', 'calendar'], ['tasks', 'Zadania', 'tasks'], ['more', 'Więcej', 'more'],
];

function shell() {
  document.getElementById('app').innerHTML = `<main id="main"></main>
  <nav class="tabbar" id="tabbar">${TABS.map(([k, l, i]) => `<button data-a="tab" data-k="${k}" id="tab-${k}">${svg(i)}<span>${l}</span></button>`).join('')}</nav>`;
}

setRender(() => {
  const m = document.getElementById('main');
  if (!m) return;
  TABS.forEach(([k]) => document.getElementById('tab-' + k).classList.toggle('on', state.tab === k));
  let html;
  if (state.panel) html = renderPanel(state.panel, state.params) ?? renderSettingsPanel(state.panel, state.params) ?? '';
  else if (state.tab === 'today') html = viewToday();
  else if (state.tab === 'routines') html = viewRoutines();
  else html = renderPanel(state.tab, {});
  m.innerHTML = html;
  updateBadge();
});

A.tab = d => { state.tab = d.k; state.panel = null; state.stack = []; state.params = {}; render(); window.scrollTo(0, 0); };
A.open = d => go(d.k, { ...(d.id ? { id: d.id } : {}), ...(d.v ? { mode: d.v } : {}) });
A.help = d => sheet(`<div class="h2">${esc((HELP[d.k] || HELP.today)[0])}</div><div class="help">${(HELP[d.k] || HELP.today)[1]}</div><button class="pill full" data-a="closeSheet">Zamknij</button>`);

function updateBadge() {
  if (!navigator.setAppBadge) return;
  const td = L.today();
  let n = 0;
  for (const r of L.routines()) if (r.key !== 'desk' && L.scheduledOn(r, td) && L.routineStatus(r, td) === 'pending') n++;
  n += L.tasksOn(td).filter(x => !x.done && !x.t.optional).length + L.overdueTasks().length;
  (n ? navigator.setAppBadge(n) : navigator.clearAppBadge()).catch(() => {});
}

// ================= DZIŚ =================
function greeting() { const h = new Date().getHours(); return h < 5 ? 'Dobranoc' : h < 12 ? 'Dzień dobry' : h < 18 ? 'Cześć' : 'Dobry wieczór'; }

function viewToday() {
  const td = L.today();
  const s = L.settings();
  const out = [];
  out.push(`<div class="row" style="align-items:flex-end"><div class="grow"><div class="sub">${esc(L.fmtDay(td))}</div><h1 class="h1">${greeting()}</h1></div>
    <button class="iconbtn" data-a="quickAdd" aria-label="Dodaj">${svg('plus', 2)}</button>
    <button class="iconbtn q" data-a="help" data-k="today" aria-label="Pomoc">?</button></div>`);

  // banery
  const anyData = all('tasks').length + all('people').length + all('obligations').length + all('routineLogs').length > 0;
  const last = s.lastBackupAt;
  if (anyData && (!last || L.diffDays(last.slice(0, 10), td) >= (s.backupDays || 7))) {
    out.push(`<button class="banner" data-a="doBackup">${svg('backup')}<span class="grow">${last ? `Ostatnia kopia ${L.diffDays(last.slice(0, 10), td)} dni temu.` : 'Nie masz jeszcze kopii zapasowej.'} Zrób kopię teraz</span></button>`);
  }
  if (s.shortcutsReady && planDirty()) out.push(`<button class="banner" data-a="syncNow">${svg('shortcut')}<span class="grow">Zmiany w przypomnieniach. Wyślij je do Skrótów</span></button>`);
  else if (s.shortcutsReady && s.lastSyncAt && L.diffDays(s.lastSyncAt.slice(0, 10), td) > L.PLAN_DAYS - 7) out.push(`<button class="banner warn" data-a="syncNow">${svg('bell')}<span class="grow">Plan przypomnień kończy się za ${L.PLAN_DAYS - L.diffDays(s.lastSyncAt.slice(0, 10), td)} dni. Odśwież go</span></button>`);
  else if (!s.shortcutsReady && !s.shortcutsDismissed) out.push(`<button class="banner" data-a="open" data-k="shortcuts">${svg('bell')}<span class="grow">Ustaw przypomnienia w Skrótach, żeby iPhone sam Ci przypominał</span></button>`);

  // liczniki
  const habits = all('habits').filter(h => !h.archived);
  const rs = L.routines().filter(r => L.scheduledOn(r, td) && r.key !== 'desk');
  const doneN = rs.filter(r => L.isDone(L.routineStatus(r, td))).length;
  const tiles = [];
  for (const h of habits.filter(h => h.kind === 'quit').slice(0, 1)) {
    const i = L.habitInfo(h);
    tiles.push(`<button class="card gold" style="gap:4px;text-align:left" data-a="open" data-k="habits"><span class="big">${i.days} ${L.plural(i.days, 'dzień', 'dni', 'dni')}</span><span style="font-size:13px;font-weight:600">bez: ${esc(h.name.toLowerCase())}${h.costPerDay ? ' · ' + L.zl(i.saved, false) : ''}</span></button>`);
  }
  tiles.push(`<button class="card" style="gap:4px;text-align:left" data-a="tab" data-k="routines"><span class="big">${doneN} / ${rs.length}</span><span class="sub" style="font-size:13px">rutyny zrobione dziś</span></button>`);
  if (tiles.length === 1) {
    const w = L.stats(L.monday(td), td);
    tiles.push(`<button class="card" style="gap:4px;text-align:left" data-a="tab" data-k="routines"><span class="big">${w.move} min</span><span class="sub" style="font-size:13px">ruchu w tym tygodniu</span></button>`);
  }
  out.push(`<div class="grid2">${tiles.join('')}</div>`);

  // rutyny
  const ruch = rs.filter(r => r.category !== 'rozwoj');
  const desk = L.routineByKey('desk');
  if (ruch.length || (desk && L.scheduledOn(desk, td))) {
    out.push('<p class="lbl">Rutyny</p>');
    for (const r of ruch) out.push(routineCard(r, td));
    if (desk && L.scheduledOn(desk, td)) out.push(deskCard(desk, td));
  }
  const dev = rs.filter(r => r.category === 'rozwoj');
  if (dev.length) { out.push('<p class="lbl">Rozwój</p>'); for (const r of dev) out.push(routineCard(r, td)); }

  // nawyki do budowania
  const build = habits.filter(h => h.kind === 'build');
  if (build.length) {
    out.push('<p class="lbl">Nawyki</p><div class="card tight">' + build.map(h => { const i = L.habitInfo(h); return `<div class="li"><button class="chk ${i.doneToday ? 'on' : ''}" data-a="habitToggle" data-id="${h.id}" aria-label="Odhacz">${i.doneToday ? svg('check', 3) : ''}</button><span class="grow t" style="font-weight:600">${esc(h.name)}</span><span class="small">seria ${i.streak}</span></div>`; }).join('') + '</div>');
  }

  // leki
  const meds = L.medsOn(td);
  if (meds.length) {
    out.push('<p class="lbl">Leki i suplementy</p><div class="card tight">' + meds.map(x => `<div class="li ${x.status === 'skipped' ? 'muted' : ''}"><button class="chk ${x.status === 'taken' ? 'on' : ''}" data-a="medTake" data-id="${x.m.id}" data-t="${x.time}" aria-label="Przyjęte">${x.status === 'taken' ? svg('check', 3) : ''}</button><div class="grow"><div class="t" style="font-weight:600;${x.status ? '' : ''}" ${x.status === 'taken' ? 'class="done-t"' : ''}>${esc(x.m.name)}${x.m.dose ? ' · ' + esc(x.m.dose) : ''}</div><div class="small">${x.time}${x.status === 'skipped' ? ' · pominięte' : ''}</div></div>${!x.status ? `<button class="pill sm" data-a="medSkip" data-id="${x.m.id}" data-t="${x.time}">Pomiń</button>` : ''}</div>`).join('') + '</div>');
  }

  // zadania
  const tasks = L.tasksOn(td), over = L.overdueTasks();
  const mainT = tasks.filter(x => !x.t.optional), optT = tasks.filter(x => x.t.optional);
  const waste = L.wasteOn(td), wasteTom = new Date().getHours() >= 14 ? L.wasteOn(L.addDays(td, 1)) : [];
  if (mainT.length || over.length || waste.length || wasteTom.length) {
    out.push('<p class="lbl">Do zrobienia</p><div class="card tight">');
    for (const x of over) out.push(taskRow(x, true));
    for (const x of mainT) out.push(taskRow(x));
    for (const f of waste) out.push(wasteRow(f, td, 'Wywóz dziś'));
    for (const f of wasteTom) out.push(wasteRow(f, L.addDays(td, 1), 'Jutro wywóz, wystaw wieczorem'));
    out.push('</div>');
  }
  if (optT.length) out.push('<p class="lbl">Jeśli zdążysz</p><div class="card tight">' + optT.map(x => taskRow(x)).join('') + '</div>');

  // ważne: wydarzenia, urodziny, opłaty, liczniki
  const imp = [];
  for (const e of L.eventsOn(td)) imp.push(impRow('calendar', e.title, (e.allDay || !e.time ? 'cały dzień' : e.time + (e.endTime ? '–' + e.endTime : '')) + (e.place ? ' · ' + e.place : ''), 'tab', 'calendar'));
  for (const p of all('people')) {
    const n = L.nextBirthday(p, td);
    if (n.days === 0) imp.push(impRow('cake', `Urodziny: ${p.name}`, n.age ? `kończy ${n.age} lat` : 'dziś', 'open', 'birthdays', '', 'gold'));
    else if (p.gift && n.days > 0 && n.days <= (p.giftLead || 14)) imp.push(impRow('cake', `${p.name}: urodziny ${L.relDays(n.days)}`, 'kup prezent' + (p.ideas ? ': ' + p.ideas : ''), 'open', 'birthdays'));
  }
  for (const o of L.activeObligations()) {
    const st = L.obligationState(o);
    if (st.days != null && st.days <= (o.leadDays || 0)) {
      const car = o.carId && get('cars', o.carId);
      imp.push(impRow(o.carId ? 'car' : o.kind === 'oplata' ? 'money' : 'doc', o.name + (car ? ': ' + car.name : ''), L.relDays(st.days) + (o.amount ? ' · ' + L.zl(o.amount) : ''), 'obligationDone', o.id, '', st.days < 0 ? 'bad' : 'warn', true));
    }
  }
  const md = L.metersDue();
  if (md.length && Number(td.slice(8)) >= 1) imp.push(impRow('meter', 'Spisz liczniki', md.map(m => m.name).join(', '), 'open', 'meters'));
  for (const m of all('medications')) { const d = L.medDaysLeft(m); if (m.enabled !== false && d != null && d <= (m.refillLead || 7)) imp.push(impRow('pill', `Kup: ${m.name}`, `zapas na ${d} ${L.plural(d, 'dzień', 'dni', 'dni')}`, 'open', 'meds')); }
  for (const c of all('cars')) { const ml = L.mileageOf(c.id); const lastM = ml[ml.length - 1]; if (!lastM || L.diffDays(lastM.date, td) > 31) imp.push(impRow('car', `Wpisz przebieg: ${c.name}`, lastM ? `ostatnio ${L.fmtDate(lastM.date)}` : 'brak wpisu', 'open', 'cars', c.id)); }
  const lw = L.lastWasteDate();
  if (all('wasteFractions').some(f => (f.dates || []).length) && lw && L.diffDays(td, lw) < 14) imp.push(impRow('waste', 'Harmonogram wywozu się kończy', `ostatni termin ${L.fmtDate(lw)}, wpisz nowy`, 'open', 'waste'));
  if (imp.length) out.push('<p class="lbl">Ważne</p><div class="card tight">' + imp.join('') + '</div>');

  // najbliższe 7 dni
  const next = [];
  for (let i = 1; i <= 7; i++) {
    const d = L.addDays(td, i), items = [];
    for (const e of L.eventsOn(d)) items.push(e.title);
    for (const p of all('people')) if (L.nextBirthday(p, d).days === 0) items.push('urodziny: ' + p.name);
    for (const o of L.activeObligations()) if (o.nextDue === d) items.push(o.name + (o.amount ? ' ' + L.zl(o.amount, false) : ''));
    for (const f of L.wasteOn(d)) items.push('wywóz: ' + f.name.toLowerCase());
    const tk = L.tasksOn(d).filter(x => !x.t.optional).map(x => x.t.title);
    if (tk.length) items.push(...tk);
    if (items.length) next.push(`<div class="li" style="align-items:flex-start;min-height:0;padding:10px 0"><span class="small" style="width:62px;flex:none;padding-top:2px">${L.DAYS_S[L.dow(d)]} ${Number(d.slice(8))}.${d.slice(5, 7)}</span><span class="sub grow" style="color:var(--tx)">${esc(items.join(' · '))}</span></div>`);
  }
  if (next.length) out.push('<p class="lbl">Najbliższe 7 dni</p><div class="card tight">' + next.join('') + '</div>');
  if (!rs.length && !tasks.length && !imp.length) out.push('<div class="empty">Na dziś nic więcej. Dodaj coś przyciskiem +.</div>');
  return out.join('');
}

function impRow(icon, title, meta, act, k, id, tone, doneBtn) {
  return `<div class="li"><span class="ic sm" ${tone === 'bad' ? 'style="color:var(--bad)"' : tone === 'warn' ? 'style="color:var(--warn)"' : ''}>${svg(icon)}</span>
  <button class="grow" style="text-align:left" data-a="${doneBtn ? 'open' : act}" data-k="${doneBtn ? 'obligations' : k}" ${id ? `data-id="${id}"` : ''}><div class="t" style="font-size:15px">${esc(title)}</div><div class="small">${esc(meta)}</div></button>
  ${doneBtn ? `<button class="pill sm" data-a="${act}" data-id="${k}">Zrobione</button>` : ''}</div>`;
}
function taskRow(x, overdue) {
  return `<div class="li ${x.t.optional ? 'muted' : ''}"><button class="chk ${x.done ? 'on' : ''}" data-a="taskToggle" data-id="${x.t.id}" data-d="${x.date}" aria-label="Odhacz">${x.done ? svg('check', 3) : ''}</button>
  <button class="grow" style="text-align:left" data-a="taskMenu" data-id="${x.t.id}" data-d="${x.date}"><div class="${x.done ? 'done-t' : ''}" style="font-size:16px;font-weight:600">${esc(x.t.title)}</div>${overdue || x.t.time || x.moved ? `<div class="small" ${overdue ? 'style="color:var(--bad)"' : ''}>${overdue ? 'zaległe z ' + L.fmtDate(x.date) : ''}${x.t.time ? ' ' + x.t.time : ''}${x.moved && !overdue ? ' · przeniesione' : ''}</div>` : ''}</button>
  <span class="small">${esc(x.t.category || '')}</span></div>`;
}
function wasteRow(f, date, label) {
  const done = !!get('taskLogs', `waste|${f.id}|${date}`);
  return `<div class="li"><button class="chk ${done ? 'on' : ''}" data-a="wasteToggle" data-id="${f.id}" data-d="${date}" aria-label="Wystawione">${done ? svg('check', 3) : ''}</button><span style="width:10px;height:10px;border-radius:3px;background:${esc(f.color)};flex:none"></span><div class="grow"><div style="font-size:16px;font-weight:600" class="${done ? 'done-t' : ''}">${esc(f.name)}</div><div class="small">${label}</div></div></div>`;
}

const STATUS_BADGE = { done: ['Zrobione', 'ok'], swapped: ['Spacer', 'ok'], declined: ['Odrzucone', ''], postponed: ['', 'gold'], missed: ['Pominięte', 'bad'] };
function routineCard(r, date) {
  const st = L.routineStatus(r, date);
  const l = L.rlog(r.id, date);
  let sub = `${r.start}${r.end && r.end !== r.start ? ' do ' + r.end : ''} · ${r.duration || 10} min`;
  if (r.key === 'stretch') { const p = L.stretchPlan(date); sub = `${r.start} do ${r.end} · ${p.name} · ${p.minutes} min`; }
  if (r.key === 'strength') { const p = L.strengthPlan(date); sub = p.walk ? `${r.start} do ${r.end} · dziś proponowany spacer` : `${r.start} do ${r.end} · zestaw ${p.name.split(':')[0]} · ok. 20 min · lub spacer`; }
  let badge = '';
  if (st !== 'pending') {
    const [t, c] = STATUS_BADGE[st] || ['', ''];
    badge = `<span class="badge ${c}">${st === 'postponed' ? 'Na ' + esc(l.postponedTo) : t}${(st === 'done' || st === 'swapped') && l && l.durationMin ? ' · ' + l.durationMin + ' min' : ''}</span>`;
  }
  const pending = st === 'pending' || st === 'postponed';
  const startAct = r.key === 'stretch' || r.key === 'strength' ? 'startWorkout' : 'startTimer';
  const walkDay = r.key === 'strength' && L.strengthPlan(date).walk;
  return `<div class="card"><div class="row">${ic(r.icon || 'routine')}<div class="grow"><div style="font-size:17px;font-weight:700">${esc(r.name)}</div><div class="sub" style="font-size:13px">${esc(sub)}</div></div>${badge}</div>
  ${pending ? `<div class="btns"><button class="pill p" data-a="${walkDay ? 'swapWalk' : startAct}" data-id="${r.id}">${walkDay ? 'Spacer' : 'Zacznij'}</button>${r.key === 'strength' && !walkDay ? `<button class="pill" data-a="swapWalk" data-id="${r.id}">Spacer</button>` : ''}<button class="pill" data-a="postpone" data-id="${r.id}">Przesuń</button><button class="pill" data-a="decline" data-id="${r.id}">Odrzuć</button></div>
  <button class="small" style="text-align:left" data-a="markDone" data-id="${r.id}">Zrobione bez minutnika? Oznacz jako zrobione</button>` : `<button class="small" style="text-align:left" data-a="undoStatus" data-id="${r.id}">Cofnij status</button>`}</div>`;
}
function deskCard(r, date) {
  const l = L.rlog(r.id, date) || {};
  const slots = L.deskSlots(r);
  const done = (l.doneSlots || []).length;
  if (l.off) return `<div class="card"><div class="row">${ic('desk')}<div class="grow"><div style="font-size:17px;font-weight:700">Wstań od biurka</div><div class="sub" style="font-size:13px">Wyłączone na dziś</div></div><button class="pill sm" data-a="deskOn" data-id="${r.id}">Włącz</button></div></div>`;
  const nowM = L.hm2min(L.nowHM());
  const handled = new Set([...(l.doneSlots || []), ...(l.skipSlots || [])]);
  const snooze = l.snoozeTo && L.hm2min(l.snoozeTo) > nowM;
  const cur = slots.filter(s => L.hm2min(s) <= nowM && !handled.has(s)).pop();
  const nextS = slots.find(s => L.hm2min(s) > nowM);
  const exs = cur ? L.deskExercises(date, cur).map(id => EX[id].name).join(', ') : '';
  return `<div class="card"><div class="row">${ic('desk')}<div class="grow"><div style="font-size:17px;font-weight:700">Wstań od biurka</div><div class="sub" style="font-size:13px">${done} z ${slots.length} przerw · ${cur && !snooze ? 'przerwa z ' + cur : snooze ? 'odłożone do ' + l.snoozeTo : nextS ? 'następna o ' + nextS : 'na dziś koniec'}</div></div></div>
  <div class="dots7" style="grid-template-columns:repeat(${slots.length},minmax(0,1fr))">${slots.map(s => `<div style="background:${(l.doneSlots || []).includes(s) ? 'var(--gold)' : (l.skipSlots || []).includes(s) ? '#5A6273' : 'var(--el2)'}"></div>`).join('')}</div>
  ${cur && !snooze ? `<div class="sub" style="font-size:14px;color:var(--tx)">${esc(exs)}</div>
  <div class="btns"><button class="pill p" data-a="deskDo" data-id="${r.id}" data-s="${cur}">Zrobione</button><button class="pill" data-a="deskPlay" data-id="${r.id}" data-s="${cur}">Pokaż</button><button class="pill" data-a="deskSnooze" data-id="${r.id}">Za 15 min</button></div>
  <div class="row"><button class="small" data-a="deskSkip" data-id="${r.id}" data-s="${cur}">Pomiń ten raz</button><span class="grow"></span><button class="small" data-a="deskOff" data-id="${r.id}">Wyłącz na dziś</button></div>` : `<div class="row"><span class="grow"></span><button class="small" data-a="deskOff" data-id="${r.id}">Wyłącz na dziś</button></div>`}</div>`;
}

function afterChange(msg, undo) { render(); if (msg) toast(msg, undo); autoSync(); }
function autoSync() { const s = L.settings(); if (s.shortcutsReady && s.autoSync && planDirty()) setTimeout(() => syncShortcuts(true), 400); }
export { afterChange };

A.markDone = d => { const r = get('routines', d.id); const prev = L.rlog(r.id, L.today()); const snap = prev ? { ...prev } : null; L.setLog(r.id, L.today(), { status: 'done', durationMin: r.key === 'stretch' ? L.stretchPlan(L.today()).minutes : r.duration, completedAt: new Date().toISOString() }); afterChange('Zrobione. Brawo!', () => restoreLog(r.id, snap)); };
function restoreLog(rid, snap) { const id = L.logId(rid, L.today()); if (snap) put('routineLogs', snap); else del('routineLogs', id); render(); }
A.undoStatus = d => { const l = L.rlog(d.id, L.today()); if (l) { const snap = { ...l }; del('routineLogs', l.id); afterChange('Status cofnięty', () => { put('routineLogs', snap); render(); }); } };
A.decline = d => {
  sheet(`<div class="h2">Odrzucić na dziś?</div><div class="sub">Bez kary: seria się nie przerwie, a w statystykach zobaczysz, dlaczego odpuszczasz.</div>
  <div class="opts">${DECLINE_REASONS.map(x => `<button class="opt" data-a="declineWhy" data-id="${d.id}" data-v="${x}">${x}</button>`).join('')}</div><button class="pill full" data-a="closeSheet">Anuluj</button>`);
};
A.declineWhy = d => { closeSheet(); L.setLog(d.id, L.today(), { status: 'declined', reason: d.v }); afterChange('Odrzucone na dziś. Przypomnienia ucichną.'); };
A.postpone = d => {
  const r = get('routines', d.id);
  const nowM = L.hm2min(L.nowHM());
  const opts = [30, 60, 90, 120, 180].map(m => L.min2hm(Math.ceil((nowM + m) / 15) * 15)).filter(t => L.hm2min(t) < 23 * 60 + 45);
  sheet(`<div class="h2">Przesuń: ${esc(r.name)}</div><div class="sub">Do tej godziny przypomnienia milkną, potem wracają.</div>
  <div class="opts">${opts.map(t => `<button class="opt" data-a="postponeTo" data-id="${d.id}" data-v="${t}">${t}</button>`).join('')}</div>
  <label class="field"><span>Inna godzina</span><input class="in" type="time" id="ppTime"></label>
  <button class="pill p full" data-a="postponeTo" data-id="${d.id}">Przesuń</button>`);
};
A.postponeTo = d => {
  const t = d.v || (document.getElementById('ppTime') || {}).value;
  if (!t) return toast('Wybierz godzinę');
  closeSheet();
  L.setLog(d.id, L.today(), { status: 'postponed', postponedTo: t });
  const r = get('routines', d.id);
  const slot = L.firstSlotAfter(t);
  afterChange(`Przesunięte na ${t}.`);
  if (L.slot2hm(slot) !== t && L.settings().shortcutsReady) {
    setTimeout(() => sheet(`<div class="h2">Przypomnienie dokładnie o ${t}?</div><div class="sub">Najbliższe automatyczne przypomnienie będzie o ${L.slot2hm(slot)}. Możesz dodać do Kalendarza iPhone'a jednorazowy alarm na ${t} (tylko w telefonie).</div>
    <div class="btns"><button class="pill" data-a="closeSheet">Nie trzeba</button><button class="pill p" data-a="icsAlarm" data-t="${t}" data-n="${esc(r.name)}">Dodaj alarm</button></div>`), 300);
  }
};
A.icsAlarm = d => { closeSheet(); saveFile('zycko-przypomnienie.ics', L.icsFile([{ uid: 'alarm-' + Date.now(), title: 'Żyćko: ' + d.n, date: L.today(), time: d.t, endTime: L.min2hm(L.hm2min(d.t) + 15), alarm: 'PT0M' }]), 'text/calendar'); };
A.swapWalk = d => {
  sheet(`<div class="h2">Spacer zamiast treningu</div><div class="sub">Ile minut?</div>
  <div class="opts">${[15, 20, 30, 45, 60, 90].map(m => `<button class="opt" data-a="walkSave" data-id="${d.id}" data-v="${m}">${m} min</button>`).join('')}</div>
  <label class="field"><span>Inna liczba minut</span><input class="in" inputmode="numeric" id="walkMin" placeholder="np. 40"></label>
  <button class="pill p full" data-a="walkSave" data-id="${d.id}">Zapisz spacer</button>`);
};
A.walkSave = d => {
  const m = Number(d.v || (document.getElementById('walkMin') || {}).value);
  if (!m) return toast('Podaj liczbę minut');
  closeSheet();
  L.setLog(d.id, L.today(), { status: 'swapped', swappedTo: 'spacer', durationMin: m, completedAt: new Date().toISOString() });
  afterChange(`Spacer ${m} min zapisany`);
};
A.deskDo = d => { const l = L.rlog(d.id, L.today()) || {}; L.setLog(d.id, L.today(), { doneSlots: [...new Set([...(l.doneSlots || []), d.s])], snoozeTo: null }); afterChange('Przerwa zaliczona'); };
A.deskSkip = d => { const l = L.rlog(d.id, L.today()) || {}; L.setLog(d.id, L.today(), { skipSlots: [...new Set([...(l.skipSlots || []), d.s])], snoozeTo: null }); afterChange('Pominięte'); };
A.deskSnooze = d => { L.setLog(d.id, L.today(), { snoozeTo: L.min2hm(L.hm2min(L.nowHM()) + 15) }); render(); toast('Wróć do mnie za 15 minut'); };
A.deskOff = d => { L.setLog(d.id, L.today(), { off: true }); afterChange('Wstawanie wyłączone na dziś'); };
A.deskOn = d => { L.setLog(d.id, L.today(), { off: false }); afterChange(); };
A.deskPlay = d => { const p = L.playerSteps('desk', L.today(), d.s); player(p, () => A.deskDo(d)); };

A.taskToggle = d => {
  const l = L.tlog(d.id, d.d);
  if (l && l.status === 'done') del('taskLogs', l.id); else L.setTlog(d.id, d.d, { status: 'done', doneAt: new Date().toISOString() });
  afterChange();
};
A.taskMenu = d => {
  const t = get('tasks', d.id);
  sheet(`<div class="h2">${esc(t.title)}</div><div class="sub">${esc(L.taskRule(t))}${t.category ? ' · ' + esc(t.category) : ''}</div>
  <div class="btns"><button class="pill" data-a="taskMove" data-id="${d.id}" data-d="${d.d}" data-n="1">Na jutro</button><button class="pill" data-a="taskMovePick" data-id="${d.id}" data-d="${d.d}">Inny dzień</button></div>
  <button class="pill full" data-a="editTask" data-id="${d.id}">Edytuj</button><button class="pill full" data-a="closeSheet">Zamknij</button>`);
};
A.taskMove = d => { closeSheet(); const to = L.addDays(L.today(), Number(d.n)); moveTask(d.id, d.d, to); };
A.taskMovePick = d => { sheet(`<div class="h2">Przenieś na dzień</div><input class="in" type="date" id="mvDate" value="${L.addDays(L.today(), 1)}"><button class="pill p full" data-a="taskMoveGo" data-id="${d.id}" data-d="${d.d}">Przenieś</button>`); };
A.taskMoveGo = d => { const v = document.getElementById('mvDate').value; if (!v) return; closeSheet(); moveTask(d.id, d.d, v); };
function moveTask(id, from, to) {
  const t = get('tasks', id);
  if (t.kind === 'once') { t.due = to; put('tasks', t); }
  else L.setTlog(id, from, { status: 'moved', movedTo: to });
  afterChange('Przeniesione na ' + L.fmtDate(to));
}
A.wasteToggle = d => { const id = `waste|${d.id}|${d.d}`; if (get('taskLogs', id)) del('taskLogs', id); else put('taskLogs', { id, taskId: 'waste', date: d.d, status: 'done' }); afterChange(); };
A.habitToggle = d => { const id = `${d.id}|${L.today()}`; if (get('habitLogs', id)) del('habitLogs', id); else put('habitLogs', { id, habitId: d.id, date: L.today(), type: 'done' }); render(); };
A.medTake = d => {
  const id = `${d.id}|${L.today()}|${d.t}`; const m = get('medications', d.id); const l = get('medLogs', id);
  if (l && l.status === 'taken') { del('medLogs', id); if (m.stock != null && m.stock !== '') { m.stock += (m.perDose || 1); put('medications', m); } }
  else { put('medLogs', { id, medicationId: d.id, date: L.today(), time: d.t, status: 'taken', takenAt: new Date().toISOString() }); if (m.stock != null && m.stock !== '') { m.stock = Math.max(0, m.stock - (m.perDose || 1)); put('medications', m); } }
  afterChange();
};
A.medSkip = d => { put('medLogs', { id: `${d.id}|${L.today()}|${d.t}`, medicationId: d.id, date: L.today(), time: d.t, status: 'skipped' }); afterChange(); };
A.obligationDone = d => {
  const o = get('obligations', d.id);
  const members = L.settings().members || [];
  if (o.kind === 'oplata' && members.length > 1) {
    sheet(`<div class="h2">${esc(o.name)}: kto zapłacił?</div><div class="opts">${members.map(m => `<button class="opt" data-a="obDonePay" data-id="${o.id}" data-v="${m.id}">${esc(m.name)}</button>`).join('')}</div><button class="pill full" data-a="closeSheet">Anuluj</button>`);
  } else { L.markObligationDone(o, o.defaultPayer || (members[0] && members[0].id)); afterChange(o.kind === 'oplata' ? 'Zapłacone' : 'Zrobione'); }
};
A.obDonePay = d => { closeSheet(); L.markObligationDone(get('obligations', d.id), d.v); afterChange('Zapłacone'); };

A.quickAdd = () => sheet(`<div class="h2">Dodaj</div><div class="grid3">
  ${[['addTask', 'tasks', 'Zadanie'], ['addEvent', 'calendar', 'Wydarzenie'], ['addObligation', 'money', 'Opłata / termin'], ['addPerson', 'cake', 'Urodziny'], ['addMed', 'pill', 'Lek'], ['addDev', 'book', 'Rozwój'], ['addHabit', 'habit', 'Nawyk'], ['addMeterReading', 'meter', 'Odczyt licznika'], ['addMileage', 'car', 'Przebieg']].map(([a, i, l]) => `<button class="card" style="align-items:center;gap:8px;padding:14px 6px" data-a="${a}">${ic(i)}<span style="font-size:13px;font-weight:700">${l}</span></button>`).join('')}</div>`);

// ================= RUTYNY =================
function viewRoutines() {
  const mode = state.params.mode || 'list';
  const out = [header('Rutyny', { help: 'routines' })];
  out.push(`<div class="seg"><button class="${mode === 'list' ? 'on' : ''}" data-a="rMode" data-v="list">Dziś</button><button class="${mode === 'hist' ? 'on' : ''}" data-a="rMode" data-v="hist">Historia</button><button class="${mode === 'plan' ? 'on' : ''}" data-a="rMode" data-v="plan">Plan</button></div>`);
  if (mode === 'hist') return out.join('') + viewHistory();
  if (mode === 'plan') return out.join('') + viewPlan();
  const td = L.today();
  for (const r of L.routines()) {
    const week = [];
    const mon = L.monday(td);
    for (let i = 0; i < 7; i++) {
      const d = L.addDays(mon, i);
      let c = 'var(--el2)';
      if (!L.scheduledOn(r, d)) c = 'transparent;border:1px solid var(--el2)';
      else if (r.key === 'desk') { const l = L.rlog(r.id, d); const n = l ? (l.doneSlots || []).length : 0; c = n >= L.deskSlots(r).length / 2 ? 'var(--gold)' : n ? '#8a7546' : d < td ? '#3a2a2a' : 'var(--el2)'; }
      else { const st = L.routineStatus(r, d); c = L.isDone(st) ? 'var(--gold)' : st === 'declined' ? '#5A6273' : st === 'missed' ? '#5c3434' : 'var(--el2)'; }
      week.push(`<div style="background:${c}"></div>`);
    }
    const sday = r.days.length === 7 ? 'codziennie' : [1, 2, 3, 4, 5, 6, 0].filter(x => r.days.includes(x)).map(x => L.DAYS_S[x]).join(', ');
    out.push(`<button class="card" style="text-align:left;${r.enabled === false ? 'opacity:.5' : ''}" data-a="editRoutine" data-id="${r.id}"><div class="row">${ic(r.icon || 'routine')}<div class="grow"><div style="font-size:16px;font-weight:700">${esc(r.name)}</div><div class="sub" style="font-size:13px">${r.enabled === false ? 'wyłączona' : `${sday} · ${r.start}${r.end && r.end !== r.start ? '–' + r.end : ''}`}</div></div><div style="text-align:right"><div style="font-size:20px;font-weight:800">${L.streak(r)}</div><div class="small">${r.key === 'desk' ? 'dni serii' : 'seria'}</div></div></div>
    <div class="dots7">${week.join('')}</div></button>`);
  }
  out.push(`<button class="pill full" data-a="addDev">${svg('plus', 2)} Dodaj aktywność rozwoju</button>`);
  out.push(`<div class="small">Rutyny ruchowe (rozciąganie, trening, wstawanie) są wbudowane. Możesz je wyłączyć lub zmienić godziny. Dotknij, aby edytować.</div>`);
  return out.join('');
}
A.rMode = d => { state.params = { ...state.params, mode: d.v }; render(); };

function viewPlan() {
  const td = L.today();
  const rows = [];
  for (let i = 0; i < 7; i++) {
    const d = L.addDays(td, i), s = L.stretchPlan(d), t = L.strengthPlan(d);
    rows.push(`<div class="li" style="align-items:flex-start;padding:12px 0"><span class="small" style="width:56px;flex:none">${i === 0 ? 'dziś' : L.DAYS_S[L.dow(d)] + ' ' + Number(d.slice(8))}</span><div class="grow col"><span style="font-weight:700;font-size:15px">${esc(s.name)}</span><span class="sub" style="font-size:13px">${esc(t.walk ? 'Spacer 30 min' : t.name + ': ' + t.items.map(L.exLabel).join(', '))}</span></div></div>`);
  }
  return `<p class="lbl">Najbliższe 7 dni</p><div class="card tight">${rows.join('')}</div>
  <p class="lbl">Baza ćwiczeń</p><div class="card tight">${Object.entries(EX).map(([id, e]) => `<button class="li" data-a="exInfo" data-id="${id}"><div class="grow"><div style="font-weight:700">${esc(e.name)}</div><div class="small">${esc(e.area)}${e.desk ? ' · przy biurku' : ''}${e.levels ? ' · poziom: ' + esc(e.levels[L.levelOf(id)]) : ''}</div></div></button>`).join('')}</div>
  <div class="small">To ogólne ćwiczenia, nie zalecenia medyczne. Przy bólu pomiń ćwiczenie.</div>`;
}
A.exInfo = d => {
  const e = EX[d.id];
  sheet(`<div class="h2">${esc(e.name)}</div><div class="small">${esc(e.area)}</div><div class="sub" style="font-size:15px;line-height:1.5;color:var(--tx)">${esc(e.how)}</div>
  ${e.levels ? `<div class="field"><span>Twój poziom</span><div class="opts">${e.levels.map((l, i) => `<button class="opt ${i === L.levelOf(d.id) ? 'on' : ''}" data-a="setLevel" data-id="${d.id}" data-v="${i}">${esc(l)}</button>`).join('')}</div></div>` : ''}
  <button class="pill full" data-a="closeSheet">Zamknij</button>`);
};
A.setLevel = (d, el) => { const s = L.settings(); s.levels[d.id] = Number(d.v); L.saveSettings({ levels: s.levels }); A.opt(d, el); };

function viewHistory() {
  const per = state.params.per || 'w';
  const td = L.today();
  let a, b, pa, pb, labels, cur, prev, curName, prevName;
  if (per === 'w') {
    a = L.monday(td); b = L.addDays(a, 6); pa = L.addDays(a, -7); pb = L.addDays(a, -1);
    const s = L.stats(a, b), p = L.stats(pa, pb);
    cur = Object.values(s.perDay); prev = Object.values(p.perDay);
    labels = ['pn', 'wt', 'śr', 'cz', 'pt', 'sb', 'nd']; curName = 'Ten tydzień'; prevName = 'Poprzedni';
    return histBody(s, p, cur, prev, labels, curName, prevName, `${L.fmtDate(a)} – ${L.fmtDate(b)}`);
  }
  a = td.slice(0, 8) + '01'; b = L.addDays(L.addMonths(a, 1), -1); pa = L.addMonths(a, -1); pb = L.addDays(a, -1);
  const s = L.stats(a, b), p = L.stats(pa, pb);
  const weeks = (st, start) => { const out = [0, 0, 0, 0, 0]; Object.entries(st.perDay).forEach(([d, v]) => { out[Math.min(4, Math.floor(L.diffDays(start, d) / 7))] += v; }); return out; };
  cur = weeks(s, a); prev = weeks(p, pa);
  const m = L.parse(td).getMonth();
  return histBody(s, p, cur, prev, ['1–7', '8–14', '15–21', '22–28', '29+'], L.MONTHS_N[m], L.MONTHS_N[(m + 11) % 12], L.MONTHS_N[m] + ' ' + td.slice(0, 4));
}
function delta(c, p, unit = '') {
  const d = c - p;
  const pct = p ? Math.round((d / p) * 100) : null;
  return { txt: `${d >= 0 ? '+' : '−'}${Math.abs(d)}${unit}${pct != null ? ` (${pct >= 0 ? '+' : '−'}${Math.abs(pct)}%)` : ''}`, style: d > 0 ? 'color:var(--ok)' : d < 0 ? 'color:var(--warn)' : 'color:var(--mut)' };
}
function histBody(s, p, cur, prev, labels, curName, prevName, range) {
  const per = state.params.per || 'w';
  const dm = delta(s.move, p.move, ' min');
  const real = s.planned ? Math.round((s.done / s.planned) * 100) : 0, preal = p.planned ? Math.round((p.done / p.planned) * 100) : 0;
  const reasons = Object.entries(s.reasons).sort((a, b) => b[1] - a[1]);
  const tiles = [
    ['Treningi siłowe', s.strength, delta(s.strength, p.strength)],
    ['Rozciąganie', s.stretch, delta(s.stretch, p.stretch)],
    ['Spacery', s.walk, delta(s.walk, p.walk)],
    ['Realizacja rutyn', real + '%', delta(real, preal, ' pp')],
    ['Wstawanie od biurka', `${s.deskDone} z ${s.deskPlanned}`, delta(s.deskDone, p.deskDone)],
    ['Rozwój', s.dev + ' min', delta(s.dev, p.dev, ' min')],
  ];
  // trend 12 tygodni
  const trend = [];
  const mon = L.monday(L.today());
  for (let i = 11; i >= 0; i--) { const a = L.addDays(mon, -7 * i); trend.push(L.stats(a, L.addDays(a, 6)).move); }
  return `<div class="row" style="gap:8px"><button class="pill sm ${per === 'w' ? 'p' : ''}" data-a="hPer" data-v="w">Tydzień</button><button class="pill sm ${per === 'm' ? 'p' : ''}" data-a="hPer" data-v="m">Miesiąc</button><span class="sub grow" style="text-align:right;font-size:13px">${esc(range)}</span></div>
  <div class="card"><div class="row"><div class="grow"><div class="sub" style="font-size:13px">Minuty ruchu</div><div style="font-size:30px;font-weight:800">${s.move} min</div></div><span style="font-size:13px;font-weight:700;${dm.style}">${dm.txt}</span></div>
  ${barChart(cur, prev, labels)}
  <div class="legend"><span><i style="background:var(--gold)"></i>${esc(curName)}</span><span><i style="background:#3B4252"></i>${esc(prevName)}</span></div></div>
  <div class="grid2">${tiles.map(([n, v, d]) => `<div class="card" style="gap:2px;padding:14px"><span class="sub" style="font-size:12px">${n}</span><span style="font-size:22px;font-weight:800">${v}</span><span style="font-size:12px;font-weight:700;${d.style}">${d.txt}</span></div>`).join('')}</div>
  ${reasons.length ? `<div class="card"><div class="sub" style="font-size:13px">Najczęstszy powód odpuszczenia</div><div class="t">${esc(reasons[0][0])} (${reasons[0][1]}×)</div></div>` : ''}
  <p class="lbl">Trend: ostatnie 12 tygodni</p><div class="card">${barChart(trend, null, trend.map((_, i) => i === 11 ? 'teraz' : ''), { h: 90, w: 12 })}</div>
  <button class="pill full" data-a="histDays">Dni po kolei (dopisz lub popraw)</button>`;
}
A.hPer = d => { state.params = { ...state.params, per: d.v }; render(); };
A.histDays = () => {
  const td = L.today();
  const rows = [];
  for (let i = 0; i < 21; i++) {
    const d = L.addDays(td, -i);
    const items = L.routines().filter(r => L.scheduledOn(r, d) && r.key !== 'desk').map(r => { const st = L.routineStatus(r, d); return `<button class="badge ${L.isDone(st) ? 'ok' : st === 'missed' ? 'bad' : ''}" data-a="editPast" data-id="${r.id}" data-d="${d}">${esc(r.name)}: ${({ done: 'zrobione', swapped: 'spacer', declined: 'odrzucone', missed: 'pominięte', pending: 'czeka', postponed: 'przesunięte' })[st]}</button>`; });
    rows.push(`<div class="li" style="align-items:flex-start;padding:10px 0"><span class="small" style="width:60px;flex:none">${L.DAYS_S[L.dow(d)]} ${Number(d.slice(8))}.${d.slice(5, 7)}</span><div class="opts grow" style="gap:6px">${items.join('')}</div></div>`);
  }
  sheet(`<div class="h2">Ostatnie 3 tygodnie</div><div class="sub">Dotknij wpisu, żeby go poprawić.</div><div class="card tight">${rows.join('')}</div><button class="pill full" data-a="closeSheet">Zamknij</button>`);
};
A.editPast = d => {
  const r = get('routines', d.id);
  const l = L.rlog(r.id, d.d) || {};
  sheet(`<div class="h2">${esc(r.name)}, ${esc(L.fmtDate(d.d))}</div>
  ${form([{ k: 'status', label: 'Status', type: 'chips', opts: [['done', 'Zrobione'], ['swapped', 'Spacer'], ['declined', 'Odrzucone'], ['', 'Brak']], def: l.status || '' }, { k: 'durationMin', label: 'Minuty', type: 'number', ph: String(r.duration || '') }], { status: l.status || '', durationMin: l.durationMin })}
  <button class="pill p full" data-a="savePast" data-id="${r.id}" data-d="${d.d}">Zapisz</button>`);
};
A.savePast = d => {
  const v = readForm(sheetRoot());
  closeSheet();
  if (!v.status) del('routineLogs', L.logId(d.id, d.d));
  else L.setLog(d.id, d.d, { status: v.status, durationMin: v.durationMin || get('routines', d.id).duration, reason: v.status === 'declined' ? 'Inny' : null });
  afterChange('Zapisane');
  A.histDays();
};

// edycja rutyny / aktywności rozwoju
const routineFields = (r) => [
  { k: 'name', label: 'Nazwa', ph: 'np. Krzyżówki' },
  ...(r.category === 'rozwoj' ? [{ k: 'icon', label: 'Ikona', type: 'chips', opts: DEV_ICONS.map(i => [i, i === 'book' ? 'Książka' : i === 'star' ? 'Gwiazda' : i === 'heart' ? 'Serce' : i === 'sun' ? 'Słońce' : i === 'moon' ? 'Księżyc' : 'Zegar']) }] : []),
  { k: 'days', label: 'Dni', type: 'days' },
  { k: 'start', label: r.key === 'desk' ? 'Pierwsza przerwa' : 'Od godziny', type: 'time' },
  { k: 'end', label: r.key === 'desk' ? 'Ostatnia przerwa' : 'Do godziny (okno przypomnień)', type: 'time' },
  ...(r.key === 'desk' ? [] : [{ k: 'duration', label: 'Czas (minuty)', type: 'number' }]),
  ...(r.category === 'rozwoj' ? [{ k: 'note', label: 'Notatka (np. tytuł książki)', type: 'textarea' }] : []),
  { k: 'enabled', label: 'Włączona', type: 'switch' },
];
A.editRoutine = d => {
  const r = d.id ? get('routines', d.id) : { category: 'rozwoj', icon: 'book', days: [0, 1, 2, 3, 4, 5, 6], start: '20:00', end: '22:00', duration: 10, enabled: true, name: '' };
  sheet(`<div class="h2">${d.id ? 'Edytuj' : 'Nowa aktywność rozwoju'}</div>${form(routineFields(r), r)}
  ${r.key ? `<div class="small">Przypomnienia w Skrótach przychodzą o stałych godzinach: 7:30, 8:00, 8:30, 9:00, 9:15–16:15 co godzinę, 17:00–21:00 co godzinę. Okno wybiera, które z nich dotyczą tej rutyny.</div>` : ''}
  <button class="pill p full" data-a="saveRoutine" data-id="${d.id || ''}">Zapisz</button>
  ${d.id && !r.key ? `<button class="pill danger full" data-a="delRoutine" data-id="${d.id}">Usuń</button>` : ''}`);
};
A.addDev = () => A.editRoutine({});
A.saveRoutine = d => {
  const v = readForm(sheetRoot());
  if (!v.name) return toast('Podaj nazwę');
  if (!v.start) return toast('Podaj godzinę');
  const r = d.id ? get('routines', d.id) : { category: 'rozwoj', order: 10 };
  Object.assign(r, v, { duration: v.duration || r.duration || 10, end: v.end || v.start });
  put('routines', r);
  closeSheet(); afterChange('Zapisane');
};
A.delRoutine = d => confirmSheet('Usunąć tę aktywność razem z historią?', 'Usuń', () => {
  const r = get('routines', d.id); const logs = all('routineLogs').filter(l => l.routineId === d.id);
  del('routines', d.id); logs.forEach(l => del('routineLogs', l.id));
  afterChange('Usunięto', () => { put('routines', r); logs.forEach(l => put('routineLogs', l)); render(); });
});

// ================= ODTWARZACZ =================
let audioCtx;
function beep(f = 880, ms = 140) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.25, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + ms / 1000);
    o.start(); o.stop(audioCtx.currentTime + ms / 1000);
  } catch (e) { /* brak dźwięku */ }
  if (navigator.vibrate) navigator.vibrate(60);
}
let wake;
async function keepAwake(on) { try { if (on && navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); else if (wake) { await wake.release(); wake = null; } } catch (e) { /* brak */ } }

function player(p, onFinish) {
  let i = 0, paused = false, endAt = 0, remain = p.steps[0].sec * 1000, startedAt = Date.now(), timer;
  const el = document.createElement('div');
  el.className = 'full-screen';
  document.body.appendChild(el);
  document.body.style.overflow = 'hidden';
  keepAwake(true);
  beep(660, 60);
  const C = 2 * Math.PI * 108;
  function draw() {
    const s = p.steps[i], e = EX[s.ex];
    const left = Math.max(0, Math.ceil((paused ? remain : endAt - Date.now()) / 1000));
    const frac = left / s.sec;
    const nx = p.steps.slice(i + 1).find(x => !x.prep && !x.rest);
    el.innerHTML = `<div class="row"><button class="iconbtn" data-a="plClose" aria-label="Zamknij">${svg('close', 2)}</button><div class="grow" style="text-align:center"><div class="t">${esc(p.title)}</div><div class="small">${esc(p.sub)} · ${i + 1} z ${p.steps.length}</div></div><span style="width:44px"></span></div>
    <div class="bar"><div style="width:${(i / p.steps.length) * 100}%"></div></div>
    <div style="text-align:center"><span class="badge ${s.rest || s.prep ? '' : 'gold'}">${esc(s.phase)}</span></div>
    <div class="ring"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="108" fill="none" stroke="#20242D" stroke-width="10"/><circle cx="120" cy="120" r="108" fill="none" stroke="${s.rest || s.prep ? '#6E8BFF' : '#D6B06B'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - frac)}" transform="rotate(-90 120 120)"/></svg><div class="timer">${left}</div></div>
    <div style="text-align:center"><div class="h2" style="font-size:24px">${s.rest ? 'Następne: ' : ''}${esc(L.exLabel(s.ex))}</div><div class="small" style="margin-top:4px">${esc(e.area)}${e.reps ? ' · ' + esc(e.reps) : ''}</div></div>
    <div class="card"><div class="sub" style="font-size:15px;line-height:1.5;color:var(--tx)">${esc(e.how)}</div></div>
    ${nx && !s.rest ? `<div class="small" style="text-align:center">Potem: ${esc(L.exLabel(nx.ex))}</div>` : ''}
    <div class="row" style="justify-content:center;gap:18px;margin-top:auto"><button class="iconbtn" style="width:60px;height:60px;border-radius:30px" data-a="plPrev" aria-label="Poprzednie">${svg('prev')}</button>
    <button class="iconbtn" style="width:80px;height:80px;border-radius:40px;background:var(--gold);color:var(--ink)" data-a="plPause" aria-label="${paused ? 'Wznów' : 'Pauza'}">${svg(paused ? 'play' : 'pause')}</button>
    <button class="iconbtn" style="width:60px;height:60px;border-radius:30px" data-a="plNext" aria-label="Dalej">${svg('next')}</button></div>`;
  }
  function startStep() { endAt = Date.now() + remain; draw(); }
  function next(dir = 1) {
    i += dir;
    if (i < 0) i = 0;
    if (i >= p.steps.length) return finish(true);
    remain = p.steps[i].sec * 1000; paused = false;
    beep(p.steps[i].rest || p.steps[i].prep ? 520 : 880);
    startStep();
  }
  function tick() {
    if (paused) return;
    const left = endAt - Date.now();
    const sec = Math.ceil(left / 1000);
    if (left <= 0) return next(1);
    if (sec <= 3 && sec !== tick.last) { tick.last = sec; beep(440, 80); }
    draw();
  }
  function finish(completed) {
    clearInterval(timer); keepAwake(false);
    const mins = Math.max(1, Math.round((Date.now() - startedAt) / 60000));
    el.remove(); document.body.style.overflow = '';
    if (onFinish) onFinish(completed, mins);
  }
  A.plPause = () => { if (paused) { paused = false; startStep(); } else { paused = true; remain = endAt - Date.now(); draw(); } };
  A.plNext = () => next(1);
  A.plPrev = () => next(-1);
  A.plClose = () => {
    paused = true; remain = endAt - Date.now(); draw();
    sheet(`<div class="h2">Zakończyć?</div><div class="btns"><button class="pill" data-a="plResume">Wróć do ćwiczeń</button><button class="pill p" data-a="plEndSave">Zakończ i zapisz</button></div><button class="pill danger full" data-a="plEndDrop">Zakończ bez zapisu</button>`);
  };
  A.plResume = () => { closeSheet(); A.plPause(); };
  A.plEndSave = () => { closeSheet(); finish(true); };
  A.plEndDrop = () => { closeSheet(); clearInterval(timer); keepAwake(false); el.remove(); document.body.style.overflow = ''; };
  startStep();
  timer = setInterval(tick, 250);
}

A.startWorkout = d => {
  const r = get('routines', d.id);
  const p = L.playerSteps(r.key, L.today());
  player(p, (ok, mins) => {
    if (!ok) return;
    L.setLog(r.id, L.today(), { status: 'done', durationMin: mins, setId: p.setId, completedAt: new Date().toISOString() });
    afterChange();
    if (r.key === 'strength') {
      sheet(`<div class="h2">Brawo! ${mins} min</div><div class="sub">Jak było? Po dwóch ocenach „za łatwy” zaproponuję trudniejsze wersje.</div>
      <div class="btns"><button class="pill" data-a="fb" data-id="${r.id}" data-v="easy">Za łatwy</button><button class="pill p" data-a="fb" data-id="${r.id}" data-v="ok">W sam raz</button><button class="pill" data-a="fb" data-id="${r.id}" data-v="hard">Za trudny</button></div>`);
      A.fb = dd => {
        closeSheet();
        L.setLog(r.id, L.today(), { feedback: dd.v });
        const s = L.settings();
        let changed = [];
        for (const id of p.items || []) {
          const max = (EX[id].levels || ['']).length - 1;
          s.votes[id] = (s.votes[id] || 0) + (dd.v === 'easy' ? 1 : dd.v === 'hard' ? -1 : 0);
          if (s.votes[id] >= 2 && L.levelOf(id) < max) { s.levels[id] = L.levelOf(id) + 1; s.votes[id] = 0; changed.push(EX[id].name); }
          if (s.votes[id] <= -1 && L.levelOf(id) > 0) { s.levels[id] = L.levelOf(id) - 1; s.votes[id] = 0; changed.push(EX[id].name); }
        }
        L.saveSettings({ votes: s.votes, levels: s.levels });
        toast(changed.length ? 'Zmieniony poziom: ' + changed.join(', ') : 'Zapisane');
      };
    } else toast(`Brawo! ${mins} min rozciągania`);
  });
};

// minutnik dla rozwoju
A.startTimer = d => {
  const r = get('routines', d.id);
  const target = (r.duration || 10) * 60;
  const t0 = Date.now();
  let asked = false, iv;
  const el = document.createElement('div');
  el.className = 'full-screen';
  document.body.appendChild(el); document.body.style.overflow = 'hidden';
  keepAwake(true);
  const draw = () => {
    const s = Math.floor((Date.now() - t0) / 1000);
    if (s >= target && !asked) { asked = true; beep(880, 300); setTimeout(() => beep(990, 300), 350); }
    el.innerHTML = `<div class="row"><span class="grow t">${esc(r.name)}</span></div>
    <div style="margin:auto 0;text-align:center"><div class="small">cel ${r.duration || 10} min</div><div class="timer">${L.min2hm(Math.floor(s / 60)).replace(/^00:/, '0:').replace(/^0(\d):/, '$1:')}:${String(s % 60).padStart(2, '0')}</div>
    ${asked ? '<div class="badge gold">Cel osiągnięty. Zakończyć czy kontynuować?</div>' : ''}</div>
    ${r.note ? `<div class="card"><div class="sub">${esc(r.note)}</div></div>` : ''}
    <label class="field"><span>Czego się nauczyłeś? (opcjonalnie)</span><textarea class="in" id="tmNote"></textarea></label>
    <div class="btns"><button class="pill" data-a="tmDrop">Anuluj</button><button class="pill p" data-a="tmEnd">Zakończ i zapisz</button></div>`;
  };
  draw();
  iv = setInterval(() => { const note = document.getElementById('tmNote'); const v = note ? note.value : ''; const f = document.activeElement === note; draw(); const n2 = document.getElementById('tmNote'); n2.value = v; if (f) n2.focus(); }, 1000);
  const close = () => { clearInterval(iv); keepAwake(false); el.remove(); document.body.style.overflow = ''; };
  A.tmDrop = () => close();
  A.tmEnd = () => { const note = document.getElementById('tmNote').value; const m = Math.max(1, Math.round((Date.now() - t0) / 60000)); close(); L.setLog(r.id, L.today(), { status: 'done', durationMin: m, note, completedAt: new Date().toISOString() }); afterChange(`Zapisane: ${m} min`); };
};

// ================= START =================
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});

async function boot() {
  try {
    await openDB();
  } catch (e) {
    document.getElementById('app').innerHTML = `<main><h1 class="h1">Nie mogę otworzyć bazy danych</h1><p class="sub">${esc(e.message || e)}</p></main>`;
    return;
  }
  L.ensureDefaults();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  shell();
  render();
  maybeOnboarding();
  // odśwież widok co minutę (zmiana przerw, pory dnia) i po powrocie do aplikacji
  let lastDay = L.today();
  setInterval(() => { if (!document.querySelector('.scrim') && !document.querySelector('.full-screen')) { if (L.today() !== lastDay) lastDay = L.today(); render(); } }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.querySelector('.scrim') && !document.querySelector('.full-screen')) render(); });
}

// service worker: tryb offline i aktualizacje
if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' });
      reg.update().catch(() => {});
      let refreshing = false;
      const hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (refreshing || !hadController) return;
        refreshing = true;
        sessionStorage.setItem('zycko-updated', '1');
        location.reload();
      });
    } catch (e) { /* bez trybu offline */ }
    if (sessionStorage.getItem('zycko-updated')) { sessionStorage.removeItem('zycko-updated'); setTimeout(() => toast('Zaktualizowano Żyćko do nowej wersji. Dane są bez zmian.'), 600); }
  });
}

boot();
