// Все слова сайта и фильма на двух языках.
import { DAY } from "./astro.js";
let lang = "ru";
export const setLang = (l) => { lang = l === "en" ? "en" : "ru"; };
export const getLang = () => lang;
const pl = (n, f) => { n = Math.abs(n); const m = n % 10, h = n % 100; return f[m === 1 && h !== 11 ? 0 : m > 1 && m < 5 && (h < 12 || h > 14) ? 1 : 2]; };
const num = (n) => n.toLocaleString(lang === "ru" ? "ru-RU" : "en-US");
export const count = (n, ru, en) => `${num(n)}\u00a0${lang === "ru" ? pl(Math.floor(n), ru) : en[Math.abs(n) === 1 ? 0 : 1]}`;
export const days = (n) => count(n, ["день", "дня", "дней"], ["day", "days"]);
export const years = (n) => count(n, ["год", "года", "лет"], ["year", "years"]);
export const months = (n) => count(n, ["месяц", "месяца", "месяцев"], ["month", "months"]);
export const span = (y) => { let a = Math.floor(y), m = Math.round((y - a) * 12); if (m === 12) { a++; m = 0; } return [a && years(a), m && months(m)].filter(Boolean).join(" "); };
export const date = (n, y = "numeric") => new Date(Math.round(n * DAY)).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "long", ...(y && { year: y }), timeZone: "UTC" }).replace(/\s*г\.$/, "").replace(/ /g, "\u00a0"); // дата не рвётся на две строки
export const trillions = (ly) => count(Math.max(0.1, ly * 9.4607 < 10 ? Math.round(ly * 94.607) / 10 : Math.round(ly * 9.4607)), ["триллион километров", "триллиона километров", "триллионов километров"], ["trillion km", "trillion km"]);
export const starName = (s) => (lang === "ru" ? s.ru : s.en);
const EN_CON = { CMa: "Canis Major", UMa: "Ursa Major", Boo: "Boötes" }; // в источнике рисунков эти имена записаны иначе, чем принято
export const conName = (sky, id) => (lang === "ru" ? sky.con[id]?.[0] : EN_CON[id] || sky.con[id]?.[1]) ?? id;
export const cityName = (c) => c[lang === "ru" ? 0 : 1];
export const colour = (c) => { const i = c < 0.35 ? 0 : c < 0.72 ? 1 : c < 1.05 ? 2 : c < 1.75 ? 3 : 4; return (lang === "ru" ? ["голубовато-белая", "белая", "жёлтая, как Солнце", "оранжевая", "красная"] : ["blue-white", "white", "yellow, like the Sun", "orange", "red"])[i]; };
const WAY = { ru: ["на север", "на северо-восток", "на восток", "на юго-восток", "на юг", "на юго-запад", "на запад", "на северо-запад"], en: ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"] };
export const way = (az) => WAY[lang][Math.round(az / 45) % 8];
export const gapText = (g) => g === 0 ? t("gap0") : lang === "ru" ? (g < 0 ? `за ${days(-g)} до дня рождения` : `через ${days(g)} после дня рождения`) : `${days(Math.abs(g))} ${g < 0 ? "before" : "after"} the birthday`;
export const milestones = (age) => (lang === "ru" ? [[7, "Первый класс"], [18, "Восемнадцать лет"], [30, "Тридцать лет"], [45, "Сорок пять лет"], [60, "Шестьдесят лет"], [75, "Семьдесят пять лет"]] : [[6, "First day at school"], [18, "Eighteen"], [30, "Thirty"], [45, "Forty-five"], [60, "Sixty"], [75, "Seventy-five"]]).filter((e) => e[0] < age - 0.8);

const T = {
  ru: {
    gift: "Подарок. Чей это свет: {n}", title: "Свет дня рождения", brand: "Свет дня рождения",
    h1: "Свет, который летел всю жизнь", lede: "У каждой даты рождения есть настоящая звезда. Её свет вышел примерно в те дни и всё это время летел к Земле. Сегодня ночью он долетает.",
    born: "Дата рождения", go: "Полететь со светом", hint: "Фильм идёт около минуты. Лучше со звуком.",
    it: "Звезда", con: "созвездие", left: "Свет вышел примерно", wait: "Свет самой близкой из таких звёзд летит почти шесть лет. Первая звезда этого человека придёт",
    badDate: "Выберите дату с 1928 года до сегодняшнего дня.", none: "Для этой даты звезды пока нет. Попробуйте другую ночь.", gap0: "в самый день рождения",
    photo: "Настоящий снимок этой звезды. Обзор неба 2MASS в инфракрасном свете, 1997–2001 годы. Мы его не снимали.",
    f1: "Свет был в пути", f2: "Прошёл", f3: "Цвет", f4: "Точность расстояния", f5: "Чем увидеть", f6: "Сдвинулась на небе за жизнь",
    code: "Это номер в каталоге: своего имени у звезды нет.", moonW: "на {n} ширины Луны", ofWay: "пути", eye0: "глазами вдали от города", eye1: "биноклем", eye2: "небольшим телескопом", eyeCity: "глазами даже в городе",
    pl1: "У этой звезды есть планета", pln: "У этой звезды есть планеты", plTell: "Открыта в {y} году.", plYear: "Год на ней длится {d}.", noPl: "Планет у неё пока не нашли.",
    skyH: "Где она сегодня ночью", city: "Город", when: "Лучшее время", to: "Повернитесь", up: "Поднимите взгляд на", deg: "{n}° от горизонта", fist: "Кулак на вытянутой руке закрывает около 10°.",
    never: "Из этого города звезда не поднимается над горизонтом.", noDark: "Полной темноты в эту ночь не бывает, но звезду можно поискать.", near: "Рядом яркая звезда {s}, до неё {d}.", nearDeg: "около {n}°", inTown: "Увидеть её можно {w}.",
    eyeH: "А эту видно глазами", eyeP: "{s}, созвездие {c}. Её свет вышел около {y} года, {a}.", eyeBefore: "за {n} до дня рождения", eyeAfter: "когда человеку было {n}", eyeSame: "почти в день рождения",
    yearsH: "Каждый год приходит другая", yearsP: "Человек становится старше, и свет его дня рождения доносит уже более далёкая звезда.",
    giftH: "Соберите подарок", giftP: "Впишите имя и важные годы. Они станут остановками на пути света.", name: "Чей это свет", namePh: "Имя", from: "Подпись", fromPh: "От кого", words: "Ваши слова", wordsPh: "Этот свет ждал встречи с тобой всю жизнь", nightL: "Какой ночью вручаете",
    stops: "Остановки на пути", yr: "Год", what: "Что случилось", add: "Добавить год", del: "Убрать", play: "Посмотреть фильм", saveFilm: "Сохранить фильм", savePoster: "Сохранить открытку", copy: "Скопировать ссылку", copied: "Ссылка скопирована", linkNote: "Имя и дата остаются в самой ссылке, на сервер они не уходят.",
    night: "Ночная", paper: "Светлая", saving: "Записываю фильм, не закрывайте страницу", saved: "Готово", noSave: "Этот браузер не умеет записывать видео. Откройте страницу в Chrome, Edge или Safari.", saveFail: "Сохранить не получилось.",
    telH: "Дальше — настоящий телескоп", telP: "Сейчас это сайт и фильм. Следующий шаг: наш телескоп в назначенную ночь наводится на звезду человека и снимает её только для него. Этот снимок встанет в конец фильма.",
    tel1: "Точно", tel1p: "Расстояния до звёзд измерил космический телескоп Gaia. Для взрослых свет обычно расходится с датой рождения на две-три недели.", tel2: "Честно", tel2p: "Звезду нельзя купить или назвать своим именем, и здесь этого не обещают. Настоящий здесь сам свет.", tel3: "Пока не работает", tel3p: "Телескопа ещё нет, заказы не принимаются. Как только он появится, об этом будет написано здесь.",
    src: "Данные: Gaia DR3 (Credit: ESA, Gaia DPAC) и Hipparcos (Credit: ESA), лицензия CC BY-NC 3.0 IGO, пересчитаны на 2027 год; каталог близких звёзд CNS5; NASA Exoplanet Archive; имена звёзд Международного астрономического союза; рисунки созвездий d3-celestial; карта Natural Earth. Снимки звёзд: 2MASS/UMass/IPAC-Caltech/NASA/NSF.",
    art: "Поверхность звезды в фильме нарисована. Места звёзд, их цвет и расстояния настоящие.",
    pause: "Пауза", resume: "Дальше", sound: "Звук", close: "Закрыть", seek: "Место в фильме", canvas: "Фильм: свет летит от звезды к Земле", chart: "Карта неба: где искать звезду", poster: "Открытка со звездой", km: "трлн км позади",
    zen: "над головой", N: "С", E: "В", S: "Ю", W: "З", moon: "Луна", gl: "Браузер не показывает трёхмерную графику, поэтому фильм здесь недоступен. Всё остальное работает.",
    openGift: "Открыть подарок", send: "Отправить подарок", sendFilm: "Отправить фильм", again: "Ещё раз", shareText: "Фильм о свете, который летел к Земле всю жизнь", shareNamed: "{n}, это свет твоего дня рождения. Он летел к тебе всю жизнь",
    endH: "Подарите такой фильм близкому человеку", endMake: "Собрать подарок", endOwnH: "А какая звезда у вас?", endOwn: "Найти свою звезду",
    priv: "Сайт бесплатный, ничего не продаёт и не ставит cookies. Мы считаем только число заходов, просмотров и подарков и видим, с какого сайта пришли. Имена и даты к нам не приходят.",
    // фильм
    m1: "Начинается новая жизнь", m2a: "В те же дни", m2b: "Примерно в те же дни", m2c: "Примерно в то же время", m2: "от звезды {s} отделяется свет", m2s: "созвездие {c}, {k} от Земли", m3: "Он летит к Земле", age: "{n}", ageL: "пройдено", m4: "Впереди Солнце", m5: "И маленькая Земля", m6: "Этой ночью свет долетел", m7: "Вот эта звезда", m7s: "настоящий снимок, обзор неба 2MASS", ownPhoto: "снято этой ночью нашим телескопом", m8: "Свет вышел {a}, пришёл {b}",
  },
  en: {
    gift: "A gift. Whose light it is: {n}", title: "Birthday Starlight", brand: "Birthday Starlight",
    h1: "Light that travelled a whole lifetime", lede: "Every birthday has a real star. Its light set out at about that time and has been flying to Earth ever since. Tonight it arrives.",
    born: "Date of birth", go: "Fly with the light", hint: "The film runs for about a minute. Best with sound.",
    it: "The star", con: "constellation", left: "Its light set out around", wait: "Light from the nearest of these stars takes almost six years. This person's first star arrives on",
    badDate: "Choose a date from 1928 up to today.", none: "There is no star for this date yet. Try another night.", gap0: "on the very birthday",
    photo: "A real photograph of this star. 2MASS sky survey, infrared light, 1997–2001. We did not take it.",
    f1: "Time in flight", f2: "Distance covered", f3: "Colour", f4: "Distance is known to", f5: "How to see it", f6: "Shift across the sky in this lifetime",
    code: "This is a catalogue number: the star has no name of its own.", moonW: "{n} of the Moon's width", ofWay: "of flight", eye0: "by eye, away from the city", eye1: "with binoculars", eye2: "with a small telescope", eyeCity: "by eye, even in the city",
    pl1: "This star has a planet", pln: "This star has planets", plTell: "Discovered in {y}.", plYear: "A year there lasts {d}.", noPl: "No planets have been found there so far.",
    skyH: "Where it is tonight", city: "City", when: "Best time", to: "Face", up: "Look up by", deg: "{n}° from the horizon", fist: "A fist at arm's length covers about 10°.",
    never: "The star never rises above the horizon from this city.", noDark: "It does not get fully dark this night, but you can still try.", near: "The bright star {s} is close by, {d} away.", nearDeg: "about {n}°", inTown: "You can see it {w}.",
    eyeH: "And this one you can see by eye", eyeP: "{s}, constellation {c}. Its light set out around {y}, {a}.", eyeBefore: "{n} before the birthday", eyeAfter: "when the person was {n} old", eyeSame: "almost on the birthday",
    yearsH: "A different star every year", yearsP: "As a person grows older, the light of their birthday is brought by a star farther away.",
    giftH: "Make it a gift", giftP: "Add a name and the years that matter. They become stops along the way of the light.", name: "Whose light is it", namePh: "Name", from: "Signed", fromPh: "From", words: "Your words", wordsPh: "This light was on its way to you all your life", nightL: "The night you give it",
    stops: "Stops along the way", yr: "Year", what: "What happened", add: "Add a year", del: "Remove", play: "Watch the film", saveFilm: "Save the film", savePoster: "Save the card", copy: "Copy the link", copied: "Link copied", linkNote: "The name and date stay in the link itself and are not sent to a server.",
    night: "Night", paper: "Light", saving: "Recording the film, keep this page open", saved: "Done", noSave: "This browser cannot record video. Open the page in Chrome, Edge or Safari.", saveFail: "Saving did not work.",
    telH: "Next: a real telescope", telP: "Today this is a website and a film. The next step is our own telescope that turns to one person's star on the chosen night and photographs it only for them. That photograph will close the film.",
    tel1: "Accurate", tel1p: "Distances were measured by the Gaia space telescope. For adults the light usually differs from the birthday by two or three weeks.", tel2: "Honest", tel2p: "A star cannot be bought or officially named, and nobody promises that here. What is real is the light itself.", tel3: "Not working yet", tel3p: "There is no telescope yet and no orders are taken. When it is ready, this page will say so.",
    src: "Data: Gaia DR3 (Credit: ESA, Gaia DPAC) and Hipparcos (Credit: ESA), CC BY-NC 3.0 IGO licence, recalculated for 2027; the CNS5 catalogue of nearby stars; NASA Exoplanet Archive; star names of the International Astronomical Union; constellation figures by d3-celestial; Natural Earth map. Star photographs courtesy of 2MASS/UMass/IPAC-Caltech/NASA/NSF.",
    art: "The surface of the star in the film is drawn. Star positions, colours and distances are real.",
    pause: "Pause", resume: "Play", sound: "Sound", close: "Close", seek: "Position in the film", canvas: "Film: light flies from the star to Earth", chart: "Sky chart: where to look for the star", poster: "Card with the star", km: "trillion km covered",
    zen: "overhead", N: "N", E: "E", S: "S", W: "W", moon: "Moon", gl: "This browser does not show 3D graphics, so the film is not available. Everything else works.",
    openGift: "Open the gift", send: "Send the gift", sendFilm: "Send the film", again: "Watch again", shareText: "A film about light that flew to Earth for a whole lifetime", shareNamed: "{n}, this is the light of your birthday. It was on its way to you all your life",
    endH: "Give this film to someone you love", endMake: "Make a gift", endOwnH: "Which star is yours?", endOwn: "Find my star",
    priv: "The site is free, sells nothing and sets no cookies. We count only visits, views and gifts, and see which site you came from. Names and dates never reach us.",
    m1: "A new life begins", m2a: "In those very days", m2b: "At about that time", m2c: "At about that time", m2: "light leaves the star {s}", m2s: "constellation {c}, {k} from Earth", m3: "It flies towards Earth", age: "{n}", ageL: "covered", m4: "The Sun lies ahead", m5: "And the little Earth", m6: "Tonight the light has arrived", m7: "This is the star", m7s: "a real photograph, 2MASS sky survey", ownPhoto: "taken tonight by our telescope", m8: "Left on {a}, arrived on {b}",
  },
};
export const t = (key, vars) => { let s = T[lang][key] ?? T.ru[key] ?? key; if (vars) for (const k in vars) s = s.replace(`{${k}}`, vars[k]); return s; };
export const both = T;
