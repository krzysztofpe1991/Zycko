// Wbudowana baza ćwiczeń, zestawów i szablonów. Działa offline.
// To ogólne ćwiczenia, nie zalecenia medyczne.

export const EX = {
  // --- rozciąganie ---
  neckTilt: { name: 'Skłon głowy w bok', area: 'Szyja', desk: true, sides: true, how: 'Usiądź prosto, opuść barki. Przechyl ucho do barku, drugą ręką możesz lekko docisnąć. Oddychaj spokojnie.' },
  chinTuck: { name: 'Cofanie brody', area: 'Szyja', desk: true, reps: '10 powt.', how: 'Patrz przed siebie i cofnij brodę poziomo, robiąc „podwójny podbródek”. Przytrzymaj 2 s, rozluźnij.' },
  shoulderRolls: { name: 'Krążenia barków', area: 'Barki', desk: true, how: 'Powolne, duże krążenia barkami do tyłu, potem do przodu. Ręce luźno wzdłuż ciała.' },
  doorChest: { name: 'Rozciąganie klatki w futrynie', area: 'Klatka, barki', desk: true, sides: true, how: 'Oprzyj przedramię o futrynę na wysokości barku i zrób mały krok do przodu, aż poczujesz rozciąganie klatki.' },
  wallAngels: { name: 'Anioły przy ścianie', area: 'Odcinek piersiowy', desk: true, reps: '10 powt.', how: 'Stań plecami przy ścianie, ręce w kształcie litery W. Przesuwaj je w górę i w dół, nie odrywając od ściany.' },
  wrists: { name: 'Nadgarstki i przedramiona', area: 'Przedramiona', desk: true, sides: true, how: 'Wyprostuj rękę przed sobą, dłonią do góry. Drugą ręką odciągnij palce w dół, potem odwróć dłoń i powtórz.' },
  catCow: { name: 'Koci grzbiet', area: 'Kręgosłup', how: 'W klęku podpartym na wdechu wygnij plecy w dół i unieś głowę, na wydechu zaokrąglij plecy i schowaj głowę.' },
  threadNeedle: { name: 'Nawlekanie igły', area: 'Odcinek piersiowy', desk: true, sides: true, how: 'W klęku podpartym wsuń jedną rękę pod tułów, kładąc bark i policzek na macie. Potem otwórz rękę do sufitu.' },
  childPose: { name: 'Pozycja dziecka', area: 'Plecy', how: 'Usiądź na piętach, wyciągnij ręce daleko przed siebie, czoło na macie. Oddychaj w plecy.' },
  sphinx: { name: 'Sfinks', area: 'Brzuch, lędźwie', how: 'Leżąc na brzuchu, oprzyj się na przedramionach i unieś klatkę. Barki z dala od uszu.' },
  hipFlexor: { name: 'Wykrok klęczny', area: 'Biodra', desk: true, sides: true, how: 'Klęknij na jedno kolano, drugą stopę postaw z przodu. Napnij pośladek i przesuń biodra lekko do przodu.' },
  figureFour: { name: '„Czwórka” leżąc', area: 'Pośladki', desk: true, sides: true, how: 'Leżąc na plecach, połóż kostkę na kolanie drugiej nogi i przyciągnij nogi do klatki.' },
  hamstring: { name: 'Tył uda z ręcznikiem', area: 'Tył uda', sides: true, how: 'Leżąc na plecach, załóż ręcznik na stopę i unieś prostą nogę, aż poczujesz rozciąganie z tyłu uda.' },
  quad: { name: 'Przód uda stojąc', area: 'Przód uda', sides: true, how: 'Stojąc, chwyć stopę za sobą i przyciągnij piętę do pośladka. Kolana razem, możesz trzymać się ściany.' },
  calves: { name: 'Łydki przy ścianie', area: 'Łydki', sides: true, how: 'Oprzyj dłonie o ścianę, jedna noga z tyłu wyprostowana, pięta na podłodze. Pochyl się do ściany.' },
  twist: { name: 'Skręt tułowia leżąc', area: 'Kręgosłup, biodra', sides: true, how: 'Leżąc na plecach, przełóż ugięte kolano na drugą stronę ciała, ręce rozłożone, głowa w przeciwną stronę.' },
  downDog: { name: 'Pies z głową w dół', area: 'Tył nóg, barki', how: 'Z podporu unieś biodra wysoko, tworząc odwrócone V. Pięty w stronę podłogi, kolana mogą być lekko ugięte.' },
  lungeTwist: { name: 'Wykrok z rotacją', area: 'Całe ciało', sides: true, how: 'Zrób wykrok do przodu i obróć tułów w stronę przedniej nogi, ręce wyciągnięte. Powoli, 5 razy na stronę.' },
  // --- rozgrzewka / kondycja ---
  jacks: { name: 'Pajacyki', area: 'Kondycja', how: 'Skacz, rozstawiając nogi i unosząc ręce nad głowę. Wersja łatwa: krok w bok zamiast skoku.' },
  armCircles: { name: 'Krążenia ramion', area: 'Barki', how: 'Proste ręce w bok, małe krążenia, stopniowo coraz większe. W połowie zmień kierunek.' },
  marching: { name: 'Marsz w miejscu', area: 'Rozgrzewka', how: 'Maszeruj w miejscu, wysoko unosząc kolana i pracując rękami.' },
  climbers: { name: 'Wspinaczka górska', area: 'Kondycja', levels: ['powoli', 'szybko'], how: 'W podporze na dłoniach przyciągaj na zmianę kolana do klatki.' },
  // --- siłowe ---
  squat: { name: 'Przysiad', area: 'Nogi', levels: ['do krzesła', 'pełny', 'z wyskokiem'], how: 'Stopy na szerokość bioder, siadaj biodrami do tyłu, plecy proste, kolana nad stopami.' },
  revLunge: { name: 'Wykrok w tył', area: 'Nogi', levels: ['z podparciem', 'naprzemienny', 'z pauzą'], how: 'Zrób krok w tył i opuść kolano nad podłogę. Wróć, odpychając się przednią nogą. Na zmianę.' },
  bridge: { name: 'Most biodrowy', area: 'Pośladki', levels: ['obunóż', 'z pauzą', 'jednonóż'], how: 'Leżąc na plecach, stopy blisko pośladków. Unieś biodra, napnij pośladki, powoli opuść.' },
  bulgarian: { name: 'Przysiad bułgarski z krzesłem', area: 'Nogi', levels: ['płytki', 'pełny'], how: 'Tylna stopa na krześle, przednia noga daleko. Opuszczaj się pionowo w dół. Połowę czasu na stronę.' },
  calfRaise: { name: 'Wspięcia na palce', area: 'Łydki', levels: ['obunóż', 'jednonóż'], how: 'Wspinaj się powoli na palce i opuszczaj. Możesz trzymać się ściany.' },
  wallSit: { name: 'Krzesełko przy ścianie', area: 'Nogi', levels: ['wysoko', 'kąt prosty'], how: 'Oprzyj plecy o ścianę i zjedź w dół, jakbyś siadał na krześle. Wytrzymaj.' },
  pushup: { name: 'Pompki', area: 'Pchanie', levels: ['od ściany', 'na kolanach', 'klasyczne'], how: 'Ciało w jednej linii, łokcie ok. 45° od tułowia. Opuść klatkę i odepchnij się.' },
  dips: { name: 'Pompki tyłem na krześle', area: 'Pchanie', levels: ['nogi ugięte', 'nogi proste'], how: 'Dłonie na krawędzi stabilnego krzesła za sobą. Uginaj łokcie do tyłu, opuszczając biodra.' },
  pike: { name: 'Pompki „szczupak”', area: 'Barki', levels: ['płytkie', 'pełne'], how: 'W pozycji odwróconego V uginaj łokcie, zbliżając głowę do podłogi.' },
  superman: { name: 'Superman', area: 'Plecy', levels: ['naprzemiennie', 'obunóż'], how: 'Leżąc na brzuchu, unieś jednocześnie ręce i nogi, przytrzymaj chwilę, opuść.' },
  ytw: { name: 'Unoszenia Y-T-W', area: 'Plecy', levels: ['bez pauzy', 'z pauzą'], how: 'Leżąc na brzuchu, unoś ręce kolejno w kształt liter Y, T i W, ściągając łopatki.' },
  swimming: { name: '„Pływanie” na brzuchu', area: 'Plecy', levels: ['wolno', 'szybko'], how: 'Leżąc na brzuchu z uniesionymi rękami i nogami, poruszaj nimi naprzemiennie jak przy kraulu.' },
  plank: { name: 'Deska', area: 'Brzuch', levels: ['na kolanach', 'na przedramionach', 'z unoszeniem nogi'], how: 'Oparcie na przedramionach, ciało w jednej linii, brzuch napięty, nie zapadaj bioder.' },
  sidePlank: { name: 'Deska boczna', area: 'Brzuch', levels: ['na kolanie', 'pełna'], how: 'Na boku, oparcie na przedramieniu, biodra w górze. Połowę czasu na stronę.' },
  deadBug: { name: 'Dead bug', area: 'Brzuch', levels: ['same nogi', 'ręka i noga'], how: 'Leżąc na plecach, ręce i kolana w górze. Opuszczaj naprzemiennie przeciwną rękę i nogę, lędźwie przy podłodze.' },
  birdDog: { name: 'Bird dog', area: 'Brzuch, plecy', levels: ['bez pauzy', 'z pauzą'], how: 'W klęku podpartym wyciągnij przeciwną rękę i nogę, przytrzymaj, zmień stronę.' },
  legRaise: { name: 'Unoszenie nóg leżąc', area: 'Brzuch', levels: ['ugięte', 'proste'], how: 'Leżąc na plecach, unoś nogi do pionu i powoli opuszczaj, nie odrywając lędźwi.' },
  // --- przy biurku ---
  chestOpen: { name: 'Otwarcie klatki', area: 'Klatka', desk: true, how: 'Splecione dłonie za głową, łokcie szeroko. Odchyl się lekko i weź kilka głębokich oddechów.' },
  tenSquats: { name: '10 przysiadów', area: 'Nogi', desk: true, how: 'Wstań i zrób 10 spokojnych przysiadów, możesz do krzesła.' },
  standLunge: { name: 'Wykrok stojąc', area: 'Biodra', desk: true, sides: true, how: 'Zrób długi krok, tylna noga prosta, napnij pośladek i przesuń biodra do przodu.' },
  water: { name: 'Przejdź się po wodę', area: 'Ruch', desk: true, how: 'Wstań, przejdź się po szklankę wody i wypij ją.' },
};

// Zestawy rozciągania: [id, sekundy] (dla "sides" czas jest na stronę)
export const STRETCH_SETS = {
  1: { name: 'Całe ciało', items: [['neckTilt', 30], ['shoulderRolls', 30], ['catCow', 45], ['childPose', 45], ['hipFlexor', 45], ['figureFour', 45], ['hamstring', 45], ['twist', 30], ['downDog', 45], ['lungeTwist', 30]] },
  2: { name: 'Biurko: szyja, klatka, biodra', items: [['chinTuck', 40], ['neckTilt', 30], ['doorChest', 30], ['wallAngels', 45], ['hipFlexor', 45], ['figureFour', 45], ['wrists', 30], ['childPose', 45]] },
  3: { name: 'Dolna część ciała', items: [['catCow', 45], ['hipFlexor', 45], ['figureFour', 45], ['hamstring', 45], ['quad', 30], ['calves', 30], ['twist', 30], ['childPose', 45]] },
  4: { name: 'Biurko: odcinek piersiowy, nadgarstki', items: [['shoulderRolls', 30], ['wallAngels', 45], ['threadNeedle', 30], ['catCow', 45], ['wrists', 30], ['doorChest', 30], ['chinTuck', 40], ['sphinx', 30]] },
  5: { name: 'Górna część ciała i plecy', items: [['shoulderRolls', 30], ['doorChest', 30], ['threadNeedle', 30], ['catCow', 45], ['childPose', 45], ['sphinx', 30], ['downDog', 45], ['twist', 30]] },
  6: { name: 'Biurko: biodra, szyja', items: [['neckTilt', 30], ['chinTuck', 40], ['hipFlexor', 45], ['figureFour', 45], ['quad', 30], ['twist', 30], ['wrists', 30], ['childPose', 45]] },
  7: { name: 'Dłuższe, spokojne, całe ciało', items: [['neckTilt', 40], ['shoulderRolls', 40], ['catCow', 60], ['threadNeedle', 40], ['childPose', 60], ['sphinx', 40], ['hipFlexor', 50], ['figureFour', 50], ['hamstring', 50], ['calves', 30], ['twist', 40]] },
};

// Treningi siłowe: obwód 5 ćwiczeń x 3 rundy (40 s / 20 s). Dwie wersje każdego zestawu na zmianę co tydzień.
export const STRENGTH_SETS = {
  A: { name: 'A: nogi i brzuch', v: [['squat', 'revLunge', 'plank', 'bridge', 'deadBug'], ['wallSit', 'bulgarian', 'legRaise', 'calfRaise', 'sidePlank']] },
  B: { name: 'B: pchanie, plecy, brzuch', v: [['pushup', 'superman', 'dips', 'ytw', 'plank'], ['pike', 'swimming', 'pushup', 'birdDog', 'deadBug']] },
  C: { name: 'C: całe ciało', v: [['squat', 'pushup', 'bridge', 'superman', 'climbers'], ['revLunge', 'dips', 'birdDog', 'calfRaise', 'jacks']] },
  D: { name: 'D: nogi i pośladki', v: [['bridge', 'bulgarian', 'squat', 'calfRaise', 'wallSit'], ['revLunge', 'bridge', 'wallSit', 'squat', 'calfRaise']] },
  E: { name: 'E: góra ciała i brzuch', v: [['pushup', 'ytw', 'pike', 'sidePlank', 'legRaise'], ['dips', 'superman', 'pushup', 'plank', 'deadBug']] },
  F: { name: 'F: całe ciało z kondycją', v: [['jacks', 'squat', 'climbers', 'pushup', 'plank'], ['jacks', 'revLunge', 'climbers', 'bridge', 'birdDog']] },
};
export const WARMUP = [['marching', 60], ['armCircles', 60], ['jacks', 60]];
export const COOLDOWN = [['childPose', 40], ['figureFour', 20], ['doorChest', 20]];
export const DESK_POOL = ['chinTuck', 'chestOpen', 'tenSquats', 'standLunge', 'wrists', 'water', 'shoulderRolls', 'neckTilt'];

// Cykl 7 dni: rozciąganie (klucz STRETCH_SETS), trening (klucz STRENGTH_SETS lub 'walk')
export const CYCLE = [
  { s: 1, t: 'A' }, { s: 2, t: 'B' }, { s: 3, t: 'C' }, { s: 4, t: 'walk' }, { s: 5, t: 'D' }, { s: 6, t: 'E' }, { s: 7, t: 'F' },
];

export const DECLINE_REASONS = ['Brak czasu', 'Zmęczenie', 'Choroba', 'Inny'];

// Szablony: domyślnie wyłączone. Włączenie tworzy zwykły wpis.
export const TEMPLATES = [
  { id: 'doc-id', sec: 'Dokumenty', name: 'Dowód osobisty (ważność)', kind: 'termin', interval: 0, lead: 60, group: 'Inne' },
  { id: 'doc-pass', sec: 'Dokumenty', name: 'Paszport (ważność)', kind: 'termin', interval: 0, lead: 60, group: 'Inne' },
  { id: 'doc-drive', sec: 'Dokumenty', name: 'Prawo jazdy (ważność)', kind: 'termin', interval: 0, lead: 60, group: 'Inne' },
  { id: 'car-oc', sec: 'Auto', name: 'OC', kind: 'oplata', interval: 12, lead: 30, group: 'Auto', car: true },
  { id: 'car-ac', sec: 'Auto', name: 'AC', kind: 'oplata', interval: 12, lead: 30, group: 'Auto', car: true },
  { id: 'car-insp', sec: 'Auto', name: 'Przegląd techniczny', kind: 'termin', interval: 12, lead: 14, group: 'Auto', car: true },
  { id: 'car-oil', sec: 'Auto', name: 'Wymiana oleju', kind: 'termin', interval: 12, lead: 14, group: 'Auto', car: true },
  { id: 'car-tires-s', sec: 'Auto', name: 'Opony letnie (kwiecień)', kind: 'termin', interval: 12, lead: 7, group: 'Auto', car: true },
  { id: 'car-tires-w', sec: 'Auto', name: 'Opony zimowe (październik)', kind: 'termin', interval: 12, lead: 7, group: 'Auto', car: true },
  { id: 'h-dentist', sec: 'Zdrowie', name: 'Dentysta', kind: 'termin', interval: 12, lead: 30, group: 'Inne' },
  { id: 'h-checkup', sec: 'Zdrowie', name: 'Badania okresowe', kind: 'termin', interval: 12, lead: 30, group: 'Inne' },
  { id: 'home-boiler', sec: 'Dom', name: 'Przegląd pieca', kind: 'termin', interval: 12, lead: 30, group: 'Dom' },
  { id: 'home-chimney', sec: 'Dom', name: 'Przegląd kominka i komina', kind: 'termin', interval: 12, lead: 30, group: 'Dom' },
  { id: 'home-smoke', sec: 'Dom', name: 'Bateria w czujniku dymu i czadu', kind: 'termin', interval: 12, lead: 0, group: 'Dom' },
  { id: 'home-filters', sec: 'Dom', name: 'Wymiana filtrów', kind: 'termin', interval: 4, lead: 0, group: 'Dom' },
  { id: 'tax', sec: 'Podatki', name: 'Podatek (uzupełnij nazwę i termin)', kind: 'oplata', interval: 0, lead: 7, group: 'Podatki' },
  { id: 'sub', sec: 'Subskrypcje', name: 'Subskrypcja (np. muzyka)', kind: 'oplata', interval: 1, lead: 3, group: 'Inne', sub: true },
  { id: 'warranty', sec: 'Gwarancje', name: 'Gwarancja (sprzęt)', kind: 'termin', interval: 0, lead: 30, group: 'Inne' },
  { id: 't-sheets', sec: 'Zadania', name: 'Wymiana pościeli', task: { kind: 'everyN', everyN: 14, category: 'Dom' } },
  { id: 't-laundry', sec: 'Zadania', name: 'Pranie', task: { kind: 'weekly', weekdays: [2, 4], category: 'Dom' } },
  { id: 't-laundry-we', sec: 'Zadania', name: 'Pranie w weekend (opcjonalne)', task: { kind: 'weekly', weekdays: [6], category: 'Dom', optional: true } },
];

export const GROUPS = ['Dom', 'Auto', 'Podatki', 'Inne'];
export const GROUP_COLORS = { Dom: '#D6B06B', Auto: '#6E8BFF', Podatki: '#E07A5F', Inne: '#7FB7A4' };
export const TASK_CATS = ['Dom', 'Zwierzęta', 'Rodzina', 'Praca', 'Inne'];
export const WASTE_DEFAULT = [
  { name: 'Zmieszane', color: '#8C94A4' }, { name: 'Papier', color: '#6E8BFF' }, { name: 'Metale i tworzywa', color: '#F0C94A' },
  { name: 'Szkło', color: '#4CC38A' }, { name: 'Bio', color: '#B08155' }, { name: 'Gabaryty', color: '#C27BD6' },
];

// Liniowe ikony (ścieżki SVG 24x24)
export const ICONS = {
  today: 'M3 10h18M7 3v4M17 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM8 15l2.5 2.5L16 13',
  routine: 'M12 3a2 2 0 1 0 0 .01M5 9l7 1 7-1M12 10v5M8 21l4-6 4 6',
  strength: 'M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8',
  desk: 'M4 7h16M6 7v12M18 7v12M9 4h6M12 11v4M10 15h4',
  calendar: 'M3 10h18M7 3v4M17 3v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  tasks: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  more: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  book: 'M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3zM21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z',
  cake: 'M4 21h16M5 21v-7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7M5 16c2 1.5 4 1.5 7 0s5-1.5 7 0M12 12V8M12 5.5a1 1 0 1 0 0 .01',
  money: 'M3 7h18v10H3zM12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4M6 10v4M18 10v4',
  pill: 'M10.5 20.5a5 5 0 0 1-7-7l7-7a5 5 0 0 1 7 7zM7 10l7 7',
  meter: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  car: 'M5 16h14M3 16v-3l2-5h14l2 5v3M6 16v2M18 16v2M7 12.5h.01M17 12.5h.01',
  habit: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v4l2 2M9 2h6',
  nosmoke: 'M3 15h13v3H3zM19 15v3M21 15v3M18 11c0-2 2-2 2-4s-2-2-2-4M3 3l18 18',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  help: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17h.01',
  trash: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  waste: 'M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  back: 'M15 6l-6 6 6 6',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12l5 5L20 7',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  next: 'M5 4l10 8-10 8zM19 5v14',
  prev: 'M19 4L9 12l10 8zM5 5v14',
  close: 'M6 6l12 12M18 6L6 18',
  walk: 'M13 4a1.5 1.5 0 1 0 0 .01M10 21l2-6 3 3v3M9 11l3-3 3 3 3 1M12 8l-2 5',
  backup: 'M12 3v12M7 10l5 5 5-5M5 21h14',
  upload: 'M12 21V9M7 14l5-5 5 5M5 3h14',
  edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  shortcut: 'M7 4h10l3 3v10l-3 3H7l-3-3V7zM9 12h6M12 9v6',
  star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  doc: 'M6 2h9l5 5v15H6zM14 2v6h6M9 13h8M9 17h8',
  shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  repeat: 'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3',
};
export const DEV_ICONS = ['book', 'star', 'heart', 'sun', 'moon', 'habit'];
