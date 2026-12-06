// Ustawienia, kopia zapasowa, Skróty iOS, poradnik i pomoc.
import { all, put, del, exportAll, importAll, clearAll, STORES } from './db.js';
import * as L from './logic.js';
import { esc, svg, ic, state, A, render, go, header, sheet, closeSheet, sheetRoot, confirmSheet, toast, form, readForm, saveFile, pickFile } from './ui.js';
import { afterChange, APP_VERSION } from './app.js';

export const SC_SAVE = 'Zycko Zapis';
export const SC_CHECK = 'Zycko Przypomnij';

export const HELP = {
  today: ['Ekran Dziś', '<p>Tu widzisz wszystko, co dotyczy dzisiaj: rutyny, zadania, leki, wydarzenia, urodziny i terminy. Pusty blok się nie pokazuje.</p><ul><li><b>Zacznij</b> uruchamia ćwiczenia z minutnikiem.</li><li><b>Przesuń</b> wycisza przypomnienia do wybranej godziny.</li><li><b>Odrzuć</b> z powodem: bez kary, seria się nie przerywa.</li><li>Przycisk <b>+</b> u góry szybko dodaje wpis dowolnego typu.</li></ul><p>Wszystkie dane są tylko w tym telefonie. Rób regularnie kopię w Ustawieniach.</p>'],
  routines: ['Rutyny', '<p>Rozciąganie rano, trening wieczorem i wstawanie od biurka są wbudowane. Zestawy zmieniają się w 7-dniowym cyklu.</p><ul><li><b>Dziś</b>: lista rutyn, seria i kropki z tego tygodnia. Dotknij, żeby zmienić godziny lub wyłączyć.</li><li><b>Historia</b>: minuty ruchu, tydzień do tygodnia i miesiąc do miesiąca.</li><li><b>Plan</b>: zestawy na 7 dni i baza ćwiczeń z opisami. W bazie ustawisz poziom trudności.</li></ul><p>Po treningu oceń go. Dwie oceny „za łatwy” podnoszą poziom ćwiczeń.</p>'],
  calendar: ['Kalendarz', '<p>Kropki: złote to wydarzenia, czerwone urodziny, niebieskie opłaty, zielone wywóz śmieci.</p><p><b>Wyślij do Kalendarza iPhone\'a</b> tworzy plik .ics. iPhone pyta, do którego kalendarza dodać (wybierz Google). Żyćko nie łączy się z Google i nic z niego nie czyta.</p>'],
  tasks: ['Zadania', '<p>Zadania jednorazowe i cykliczne (w wybrane dni tygodnia albo co X dni). Dotknij zadania, żeby przenieść je na inny dzień lub edytować.</p><p>Opcjonalne zadania są na szaro w grupie „jeśli zdążysz” i nie przypominają się.</p><p>Ikona kosza u góry prowadzi do harmonogramu wywozu śmieci.</p>'],
  more: ['Więcej', '<p>Tu są panele używane rzadziej. Każdy ma przycisk „Dodaj” na dole. Dotknięcie pozycji otwiera edycję, a w niej „Usuń” (z możliwością cofnięcia przez 5 sekund).</p>'],
  birthdays: ['Urodziny', '<p>Rano w dniu urodzin dostaniesz informację. Z przełącznikiem „prezent” przypomnienie przyjdzie też wcześniej (domyślnie 14 dni). Rok urodzenia jest opcjonalny; jeśli go podasz, zobaczysz wiek.</p>'],
  obligations: ['Opłaty i terminy', '<p>Opłaty (z kwotą) i terminy (bez kwoty), które się powtarzają: co miesiąc, rok albo jednorazowo. Przed terminem pojawią się na ekranie Dziś i w porannej informacji, aż oznaczysz je jako zrobione.</p><p><b>Podsumowanie</b> pokazuje średni koszt miesięczny, podział na grupy i miesiące z większymi opłatami. <b>Szablony</b> to gotowa lista rzeczy do pilnowania.</p>'],
  dev: ['Rozwój', '<p>Własne aktywności, np. krzyżówki czy czytanie po 10 minut. Każda ma porę i dni, przypomina się jak rutyna, a „Start” uruchamia minutnik.</p>'],
  habits: ['Nawyki', '<p><b>Rzucam</b>: licznik dni bez (np. papierosów) i zaoszczędzone pieniądze. Przy wpadce licznik startuje od nowa, a najdłuższa seria zostaje.</p><p><b>Buduję</b>: odhaczasz codziennie i budujesz serię.</p>'],
  meds: ['Leki i suplementy', '<p>Wpisz nazwę, dawkę i godziny. Odhaczaj „przyjęte”. Jeśli podasz zapas, aplikacja odejmie sztuki i przypomni o zakupie. Niczego nie doradza.</p>'],
  meters: ['Liczniki', '<p>1. dnia miesiąca przypomnienie o spisaniu liczników. Po wpisaniu stanów zobaczysz zużycie na wykresie. Stan niższy niż poprzedni lub bardzo duże zużycie daje ostrzeżenie.</p>'],
  cars: ['Auto', '<p>Do kilku aut, każde z osobnym widokiem: OC, AC, przegląd, olej, opony z paskiem „ile zostało”, przebieg na wykresie i koszty w roku.</p>'],
  waste: ['Wywóz śmieci', '<p>Dla każdej frakcji wklej daty z harmonogramu gminy (np. „7.01, 21.01, 4.02”) albo ustaw regułę (np. środa co 2 tygodnie). Wieczór wcześniej o 19:00 przyjdzie przypomnienie.</p>'],
  settings: ['Ustawienia', '<p>Kopia zapasowa, przypomnienia w Skrótach, domownicy do opłat i poradnik.</p>'],
  shortcuts: ['Przypomnienia w Skrótach', '<p>Żyćko nie działa w tle, więc o godzinie przypomina aplikacja Skróty. Żyćko wysyła jej plan na 4 tygodnie, a automatyzacje o stałych godzinach pokazują powiadomienie tylko wtedy, gdy coś czeka.</p>'],
};

// ================= SKRÓTY =================
function stripPast(plan) {
  const td = L.today(), nowM = L.hm2min(L.nowHM());
  const out = {};
  for (const [d, day] of Object.entries(plan || {})) {
    if (d < td) continue;
    const x = {};
    for (const [k, v] of Object.entries(day)) if (d > td || L.hm2min(L.slot2hm(k)) >= nowM) x[k] = v;
    out[d] = x;
  }
  return out;
}
export function planDirty() {
  const s = L.settings();
  if (!s.lastPlan) return true;
  const cur = stripPast(L.buildPlan({ full: true })), last = stripPast(s.lastPlan);
  const horizon = L.addDays(L.today(), 21);
  for (const [d, day] of Object.entries(cur)) {
    if (last[d]) { if (JSON.stringify(last[d]) !== JSON.stringify(day)) return true; }
    else if (d <= horizon) return true;
  }
  return false;
}
export async function syncShortcuts(auto) {
  const plan = L.buildPlan();
  const json = JSON.stringify(plan);
  L.saveSettings({ lastPlan: L.buildPlan({ full: true }), lastSyncAt: new Date().toISOString() });
  let url;
  const enc = encodeURIComponent(json);
  if (enc.length < 60000) url = `shortcuts://run-shortcut?name=${encodeURIComponent(SC_SAVE)}&input=text&text=${enc}`;
  else {
    try { await navigator.clipboard.writeText(json); } catch (e) { toast('Nie mogę skopiować planu'); return; }
    url = `shortcuts://run-shortcut?name=${encodeURIComponent(SC_SAVE)}&input=clipboard`;
  }
  render();
  location.href = url;
}
A.syncNow = () => syncShortcuts(false);

const AUTOMATIONS = [
  ['0715', 'Poranna informacja (urodziny, opłaty, zadania)'],
  ['0730', 'Rozciąganie'], ['0800', 'Rozciąganie (ponowienie)'], ['0830', 'Rozciąganie (ponowienie)'], ['0900', 'Rozciąganie (ostatnia szansa)'],
  ['0915', 'Wstań od biurka'], ['1015', 'Wstań od biurka'], ['1115', 'Wstań od biurka'], ['1215', 'Wstań od biurka'], ['1315', 'Wstań od biurka'], ['1415', 'Wstań od biurka'], ['1515', 'Wstań od biurka'], ['1615', 'Wstań od biurka'],
  ['1700', 'Trening lub spacer'], ['1800', 'Trening (ponowienie)'], ['1900', 'Trening + jutrzejszy wywóz śmieci'], ['2000', 'Trening (ostatnia szansa) + podsumowanie tygodnia'],
  ['2100', 'Wieczór: rozwój, leki wieczorne'],
];

function viewShortcuts() {
  const s = L.settings();
  const step = (n, title, body) => `<div class="card"><div class="row"><span class="ic sm" style="font-weight:800;color:var(--gold)">${n}</span><div class="t grow">${title}</div></div><div class="help">${body}</div></div>`;
  return `${header('Przypomnienia w Skrótach', { help: 'shortcuts' })}
  <div class="sub">Jednorazowa konfiguracja, ok. 15–20 minut. Potem iPhone sam przypomina, a gdy coś oznaczysz w Żyćku, przypomnienie milknie. Wszystko działa w telefonie, bez internetu.</div>
  ${step(1, `Skrót „${SC_SAVE}”`, `<p>Zapisuje plan od Żyćka do pliku.</p><ol><li>Otwórz aplikację <b>Skróty</b>, zakładka <b>Skróty</b>, dotknij <b>+</b>.</li><li>Nazwij go dokładnie: <span class="code">${SC_SAVE}</span> (dotknij nazwy u góry, „Zmień nazwę”).</li><li>Dodaj akcję <b>Zachowaj plik</b> (ang. Save File). Jako plik wybierz <b>Dane wejściowe skrótu</b>.</li><li>Rozwiń akcję (strzałka): wyłącz <b>Pytaj, gdzie zachować</b>, w polu <b>Podścieżka</b> wpisz <span class="code">zycko.json</span>, włącz <b>Zastąp, jeśli plik istnieje</b>.</li><li>Jeśli pojawi się pole „Odbieraj … z”, zostaw domyślne. Zapisz (Gotowe).</li></ol>`)}
  ${step(2, 'Pierwsze wysłanie planu', `<p>Dotknij przycisku. Otworzą się Skróty i zapiszą plik. Jeśli iPhone zapyta o dostęp do folderu lub wklejanie, wybierz <b>Zawsze zezwalaj</b>. Potem wróć do Żyćka.</p><button class="pill p full" data-a="syncNow">${svg('shortcut')} Wyślij plan do Skrótów</button>${s.lastSyncAt ? `<p class="small" style="margin-top:8px">Ostatnio wysłano: ${L.fmtDate(s.lastSyncAt.slice(0, 10))}, ${s.lastSyncAt.slice(11, 16)} UTC</p>` : ''}`)}
  ${step(3, `Skrót „${SC_CHECK}”`, `<p>Sprawdza w pliku, czy o tej porze coś czeka, i pokazuje powiadomienie.</p><ol>
    <li>Nowy skrót, nazwa: <span class="code">${SC_CHECK}</span>.</li>
    <li>Akcja <b>Pobierz plik</b> (Get File): folder <b>Skróty</b>, ścieżka <span class="code">zycko.json</span>, wyłącz „Błąd, gdy nie znaleziono”.</li>
    <li>Akcja <b>Pobierz słownik z</b> (Get Dictionary from Input): wejście to <b>Plik</b> z poprzedniej akcji.</li>
    <li>Akcja <b>Formatuj datę</b> (Format Date): data <b>Bieżąca data</b>, format <b>Własny</b>, wzór <span class="code">yyyy-MM-dd</span>.</li>
    <li>Akcja <b>Pobierz wartość ze słownika</b> (Get Dictionary Value): „Pobierz <b>wartość</b> dla <b>Sformatowana data</b> w <b>Słownik</b>”.</li>
    <li>Druga akcja <b>Pobierz wartość ze słownika</b>: „Pobierz <b>wartość</b> dla <b>Dane wejściowe skrótu</b> w <b>Wartość słownika</b>”.</li>
    <li>Akcja <b>Jeżeli</b> (If): <b>Wartość słownika</b> <b>ma dowolną wartość</b>.</li>
    <li>Wewnątrz „Jeżeli” akcja <b>Pokaż powiadomienie</b> (Show Notification): treść <b>Wartość słownika</b>, tytuł <span class="code">Żyćko</span>. Koniec.</li></ol>
    <p>Test: w edytorze skrótu dotknij ▶ i wpisz np. <span class="code">0730</span>. Jeśli rozciąganie dziś czeka, zobaczysz powiadomienie.</p>`)}
  ${step(4, 'Automatyzacje (18 sztuk)', `<p>Dla każdej godziny z listy poniżej:</p><ol><li>Skróty, zakładka <b>Automatyzacja</b>, <b>+</b>, <b>Pora dnia</b>.</li><li>Ustaw godzinę, <b>Codziennie</b>, zaznacz <b>Uruchom natychmiast</b> i wyłącz <b>Powiadamiaj o uruchomieniu</b>. Dalej.</li><li>Dodaj akcję <b>Tekst</b> i wpisz kod godziny (np. <span class="code">0730</span>).</li><li>Dodaj akcję <b>Uruchom skrót</b>, wybierz <b>${SC_CHECK}</b>, rozwiń i jako <b>Dane wejściowe</b> ustaw <b>Tekst</b>. Gotowe.</li></ol><p>Najszybciej: zrób pierwszą automatyzację, potem przytrzymaj ją i wybierz <b>Duplikuj</b>, a w kopii zmień tylko godzinę i kod.</p>`)}
  <div class="card tight">${AUTOMATIONS.map(([c, n]) => `<div class="li"><span style="width:64px;font-weight:800">${L.slot2hm(c)}</span><span class="code">${c}</span><span class="small grow" style="text-align:right">${esc(n)}</span></div>`).join('')}</div>
  ${step(5, 'Gotowe', `<p>Włącz poniżej „Skróty są ustawione”. Od teraz, gdy coś zmienisz (zrobione, przesunięte, odrzucone), Żyćko poprosi o wysłanie planu albo zrobi to samo. Plan starcza na 4 tygodnie, więc warto otworzyć Żyćko przynajmniej raz na kilka tygodni.</p>`)}
  <div class="card">${form([{ k: 'shortcutsReady', label: 'Skróty są ustawione', type: 'switch' }, { k: 'autoSync', label: 'Wysyłaj zmiany automatycznie', type: 'switch', hint: 'Po każdej zmianie na chwilę otworzą się Skróty' }], s)}<button class="pill p full" data-a="saveSc">Zapisz</button></div>
  <div class="card"><div class="t">Zapas na wszelki wypadek</div><div class="sub">Gdyby automatyzacje nie działały, dodaj do Kalendarza iPhone'a powtarzane alarmy (tylko w telefonie, nie milkną po wykonaniu).</div><button class="pill full" data-a="icsRoutines">Dodaj alarmy rutyn do Kalendarza</button></div>
  ${!s.shortcutsReady ? `<button class="small" data-a="scDismiss" style="text-align:center">Nie teraz, ukryj przypomnienie na ekranie Dziś</button>` : ''}`;
}
A.saveSc = () => { const v = readForm(sheetRoot() || document.getElementById('main')); L.saveSettings(v); toast('Zapisane'); render(); };
A.scDismiss = () => { L.saveSettings({ shortcutsDismissed: true }); toast('Ukryte. Znajdziesz to w Ustawieniach.'); };
A.icsRoutines = () => {
  const items = L.routines().filter(r => r.enabled !== false && r.key !== 'desk').map(r => ({ uid: 'r-' + r.id, title: 'Żyćko: ' + r.name, date: L.today(), time: r.start, endTime: L.min2hm(L.hm2min(r.start) + (r.duration || 15)), rrule: r.days.length === 7 ? 'FREQ=DAILY' : 'FREQ=WEEKLY;BYDAY=' + r.days.map(d => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'][d]).join(','), alarm: 'PT0M' }));
  saveFile('zycko-rutyny.ics', L.icsFile(items), 'text/calendar');
};

// ================= USTAWIENIA =================
function viewSettings() {
  const s = L.settings();
  const counts = STORES.filter(x => x !== 'settings').reduce((a, x) => a + all(x).length, 0);
  return `${header('Ustawienia', { help: 'settings' })}
  <p class="lbl">Kopia zapasowa</p>
  <div class="card"><div class="sub">${s.lastBackupAt ? 'Ostatnia kopia: ' + L.fmtDateY(s.lastBackupAt.slice(0, 10)) : 'Nie masz jeszcze kopii.'} Dane są tylko w tym telefonie. Usunięcie ikony usuwa wszystko, dlatego kopia jest obowiązkowa.</div>
  <button class="pill p full" data-a="doBackup">${svg('backup')} Zrób kopię</button>
  <button class="pill full" data-a="doImport">${svg('upload')} Wczytaj kopię</button>
  ${form([{ k: 'backupDays', label: 'Przypominaj o kopii co ile dni', type: 'chips', opts: [[3, '3'], [7, '7'], [14, '14'], [30, '30']] }], s)}
  <div class="small">Zapis w iCloud Drive oznacza, że plik trafi do chmury Apple. Jeśli dane mają zostać tylko w telefonie, zapisz w folderze „Na iPhonie”.</div></div>
  <p class="lbl">Przypomnienia</p>
  <button class="card" style="text-align:left" data-a="open" data-k="shortcuts"><div class="row">${ic('bell')}<div class="grow"><div class="t">Przypomnienia w Skrótach</div><div class="small">${s.shortcutsReady ? 'ustawione' : 'nieustawione'}${s.lastSyncAt ? ' · plan wysłany ' + L.fmtDate(s.lastSyncAt.slice(0, 10)) : ''}</div></div></div></button>
  <p class="lbl">Opłaty: domownicy</p>
  <div class="card">${(s.members || []).map(m => `<div class="row"><input class="in grow" data-member="${m.id}" value="${esc(m.name)}">${m.id !== 'me' ? `<button class="iconbtn" data-a="delMember" data-id="${m.id}" aria-label="Usuń">${svg('trash')}</button>` : ''}</div>`).join('')}
  <button class="pill" data-a="addMember">${svg('plus', 2)} Dodaj osobę</button>
  ${form([{ k: 'splitHalf', label: 'Dziel koszty po połowie', type: 'switch', hint: 'Dla dwóch osób: kto komu ile oddaje' }], s)}</div>
  <button class="pill p full" data-a="saveSettings">Zapisz ustawienia</button>
  <p class="lbl">Pomoc</p>
  <div class="card tight"><button class="li" data-a="showTutorial">${ic('help', 'sm')}<span class="grow t" style="font-weight:600">Pokaż poradnik ponownie</span></button>
  <button class="li" data-a="open" data-k="obligations" data-v="tpl">${ic('repeat', 'sm')}<span class="grow t" style="font-weight:600">Szablony (co chcesz śledzić)</span></button>
  <button class="li" data-a="faq">${ic('book', 'sm')}<span class="grow t" style="font-weight:600">Pytania i odpowiedzi</span></button></div>
  <p class="lbl">Aplikacja</p>
  <div class="card"><div class="row"><span class="grow">Wersja</span><b>${APP_VERSION}</b></div><div class="row"><span class="grow">Wpisów w bazie</span><b>${counts}</b></div>
  <button class="pill full" data-a="checkUpdate">Sprawdź aktualizację</button></div>
  <button class="pill danger full" data-a="wipe">Usuń wszystkie dane</button>
  <div class="small" style="text-align:center">Żyćko działa offline. Bez kont, reklam i śledzenia.</div>`;
}
A.addMember = () => { const s = L.settings(); s.members.push({ id: 'm' + Date.now().toString(36), name: 'Osoba ' + (s.members.length + 1) }); L.saveSettings({ members: s.members }); render(); };
A.delMember = d => { const s = L.settings(); L.saveSettings({ members: s.members.filter(m => m.id !== d.id) }); render(); };
A.saveSettings = () => {
  const main = document.getElementById('main');
  const s = L.settings();
  main.querySelectorAll('[data-member]').forEach(el => { const m = s.members.find(x => x.id === el.dataset.member); if (m && el.value.trim()) m.name = el.value.trim(); });
  const v = readForm(main);
  L.saveSettings({ members: s.members, splitHalf: v.splitHalf, backupDays: Number(v.backupDays || 7) });
  toast('Zapisane'); render();
};
A.doBackup = async () => {
  const data = exportAll();
  const ok = await saveFile(`zycko-kopia-${L.today()}.json`, JSON.stringify(data), 'application/json');
  if (ok) { L.saveSettings({ lastBackupAt: new Date().toISOString() }); render(); toast('Kopia gotowa. Zachowaj ją w Plikach.'); }
};
A.doImport = async () => {
  const f = await pickFile('application/json,.json');
  if (!f) return;
  let json;
  try { json = JSON.parse(await f.text()); if (json.app !== 'zycko') throw new Error(); } catch (e) { return toast('To nie jest plik kopii Żyćka'); }
  sheet(`<div class="h2">Wczytać kopię?</div><div class="sub">Plik z ${esc((json.exportedAt || '').slice(0, 10))}.</div>
  <button class="pill p full" data-a="impGo" data-v="merge">Połącz z obecnymi danymi</button><div class="small">Nowsze wpisy wygrywają, nic nie znika.</div>
  <button class="pill danger full" data-a="impGo" data-v="replace">Zastąp wszystko (nowy telefon)</button><button class="pill full" data-a="closeSheet">Anuluj</button>`);
  A.impGo = async d => { closeSheet(); try { const n = await importAll(json, d.v); L.ensureDefaults(); render(); toast(`Wczytano ${n} wpisów`); } catch (e) { toast(e.message || 'Błąd wczytywania'); } };
};
A.wipe = () => confirmSheet('Usunąć wszystkie dane z tego telefonu? Tego nie da się cofnąć bez kopii.', 'Usuń wszystko', async () => { await clearAll(); L.ensureDefaults(); state.panel = null; state.tab = 'today'; render(); toast('Wszystkie dane usunięte'); });
A.checkUpdate = async () => {
  try { const r = await navigator.serviceWorker.getRegistration(); if (r) { await r.update(); toast(r.installing || r.waiting ? 'Pobieram nową wersję…' : 'Masz najnowszą wersję'); } else toast('Tryb offline nie jest aktywny'); } catch (e) { toast('Brak połączenia z internetem'); }
};
A.faq = () => sheet(`<div class="h2">Pytania i odpowiedzi</div><div class="help">
<p><b>Czemu nie dostałem przypomnienia?</b> Sprawdź, czy automatyzacja ma „Uruchom natychmiast”, czy plan był wysłany do Skrótów (Ustawienia, Przypomnienia) i czy rutyna nie była już zrobiona, przesunięta lub odrzucona.</p>
<p><b>Jak przenieść dane na nowy telefon?</b> Zrób kopię, przenieś plik (AirDrop, iCloud), na nowym telefonie dodaj Żyćko do ekranu początkowego i wybierz „Wczytaj kopię”, „Zastąp wszystko”.</p>
<p><b>Czy aktualizacja usunie dane?</b> Nie. Nowa wersja pobiera się sama przy otwarciu z internetem, a dane zostają w telefonie.</p>
<p><b>Czy potrzebuję internetu?</b> Nie, poza pierwszą instalacją i aktualizacjami.</p>
<p><b>Co jeśli usunę ikonę?</b> Dane znikną. Dlatego rób kopie.</p></div><button class="pill full" data-a="closeSheet">Zamknij</button>`);

// ================= PORADNIK =================
const TUT = [
  ['shield', 'Witaj w Żyćku', 'Jedna aplikacja do rutyn, zadań, opłat, urodzin i nawyków. Wszystkie dane są tylko w tym telefonie: bez konta, bez logowania.'],
  ['today', 'Ekran Dziś', 'Na wejściu widzisz tylko to, co dotyczy dzisiaj. Odhaczasz jednym dotknięciem, a każdy wpis prowadzi do swojego panelu.'],
  ['routine', 'Rutyny', 'Rano rozciąganie, wieczorem trening lub spacer, w pracy krótkie przerwy. „Zacznij” prowadzi z minutnikiem. Możesz też „Przesuń” albo „Odrzuć”.'],
  ['plus', 'Dodawanie i usuwanie', 'Przycisk + na ekranie Dziś i „Dodaj” w każdym panelu. Dotknięcie pozycji otwiera edycję, tam jest też „Usuń” z cofnięciem.'],
  ['backup', 'Kopia zapasowa', 'Rób kopię co tydzień w Ustawieniach i zapisz ją w Plikach. Bez kopii dane znikną razem z ikoną.'],
];
export function maybeOnboarding() { if (!L.settings().onboarded) showTutorial(0); }
function showTutorial(i) {
  const [icon, t, body] = TUT[i];
  sheet(`<div style="display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;padding:10px 0">${ic(icon)}<div class="h2">${t}</div><div class="sub" style="font-size:15px;line-height:1.5">${body}</div></div>
  <div class="stepdots">${TUT.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div>
  <div class="btns"><button class="pill" data-a="tutSkip">Pomiń</button><button class="pill p" data-a="tutNext" data-v="${i + 1}">${i === TUT.length - 1 ? 'Zaczynamy' : 'Dalej'}</button></div>`);
}
A.showTutorial = () => showTutorial(0);
A.tutNext = d => { const n = Number(d.v); if (n < TUT.length) showTutorial(n); else A.tutSkip(); };
A.tutSkip = () => {
  closeSheet();
  if (L.settings().onboarded) return;
  L.saveSettings({ onboarded: true });
  sheet(`<div class="h2">Co chcesz śledzić?</div><div class="sub">Zaznacz, a resztę ustawisz później. Wszystko możesz zmienić lub usunąć.</div>
  ${form([{ k: 'smoke', label: 'Dni bez papierosa', type: 'switch' }, { k: 'water', label: 'Liczniki wody (1. dnia miesiąca)', type: 'switch' }, { k: 'laundry', label: 'Pranie wt i czw', type: 'switch' }, { k: 'waste', label: 'Wywóz śmieci (frakcje do uzupełnienia)', type: 'switch' }], {})}
  <div class="sub">Opłaty, auto, przeglądy i dokumenty znajdziesz w „Więcej”, „Opłaty i terminy”, „Szablony”.</div>
  <button class="pill p full" data-a="firstSetup">Gotowe</button><button class="pill full" data-a="closeSheet">Pomiń</button>`);
};
A.firstSetup = () => {
  const v = readForm(sheetRoot());
  closeSheet();
  if (v.smoke && !all('habits').some(h => h.kind === 'quit')) put('habits', { name: 'Papierosy', kind: 'quit', startDate: L.today(), costPerDay: null });
  if (v.water && !all('meters').length) { put('meters', { name: 'Woda zimna', unit: 'm³', active: true }); put('meters', { name: 'Woda ciepła', unit: 'm³', active: true }); }
  if (v.laundry && !all('tasks').some(t => t.templateId === 't-laundry')) put('tasks', { title: 'Pranie', kind: 'weekly', weekdays: [2, 4], category: 'Dom', startDate: L.today(), enabled: true, templateId: 't-laundry' });
  if (v.waste && !all('wasteFractions').length) A.wasteDefaults();
  render();
  sheet(`<div class="h2">Przypomnienia</div><div class="sub">Żeby iPhone sam przypominał o rutynach i terminach, trzeba raz ustawić automatyzacje w aplikacji Skróty (ok. 15–20 min). Zrobić to teraz?</div>
  <div class="btns"><button class="pill" data-a="closeSheet">Później</button><button class="pill p" data-a="scGo">Teraz</button></div>`);
};
A.scGo = () => { closeSheet(); go('shortcuts'); };

export function renderSettingsPanel(name) {
  if (name === 'settings') return viewSettings();
  if (name === 'shortcuts') return viewShortcuts();
  return '';
}
