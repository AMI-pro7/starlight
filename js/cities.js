// [по-русски, по-английски, широта, долгота, часовой пояс]
export const CITIES = [
  ["Астана", "Astana", 51.17, 71.43, "Asia/Almaty"], ["Барнаул", "Barnaul", 53.35, 83.78, "Asia/Barnaul"], ["Владивосток", "Vladivostok", 43.12, 131.89, "Asia/Vladivostok"], ["Волгоград", "Volgograd", 48.71, 44.51, "Europe/Volgograd"],
  ["Воронеж", "Voronezh", 51.66, 39.2, "Europe/Moscow"], ["Екатеринбург", "Yekaterinburg", 56.84, 60.61, "Asia/Yekaterinburg"], ["Ижевск", "Izhevsk", 56.85, 53.21, "Europe/Samara"], ["Иркутск", "Irkutsk", 52.29, 104.28, "Asia/Irkutsk"],
  ["Казань", "Kazan", 55.8, 49.11, "Europe/Moscow"], ["Калининград", "Kaliningrad", 54.71, 20.51, "Europe/Kaliningrad"], ["Краснодар", "Krasnodar", 45.04, 38.98, "Europe/Moscow"], ["Красноярск", "Krasnoyarsk", 56.01, 92.87, "Asia/Krasnoyarsk"],
  ["Минск", "Minsk", 53.9, 27.57, "Europe/Minsk"], ["Москва", "Moscow", 55.76, 37.62, "Europe/Moscow"], ["Мурманск", "Murmansk", 68.97, 33.08, "Europe/Moscow"], ["Нижний Новгород", "Nizhny Novgorod", 56.33, 44.0, "Europe/Moscow"],
  ["Новосибирск", "Novosibirsk", 55.03, 82.92, "Asia/Novosibirsk"], ["Омск", "Omsk", 54.99, 73.37, "Asia/Omsk"], ["Пермь", "Perm", 58.01, 56.25, "Asia/Yekaterinburg"], ["Ростов-на-Дону", "Rostov-on-Don", 47.24, 39.71, "Europe/Moscow"],
  ["Самара", "Samara", 53.2, 50.15, "Europe/Samara"], ["Санкт-Петербург", "Saint Petersburg", 59.94, 30.31, "Europe/Moscow"], ["Саратов", "Saratov", 51.53, 46.03, "Europe/Saratov"], ["Сочи", "Sochi", 43.6, 39.73, "Europe/Moscow"],
  ["Тюмень", "Tyumen", 57.15, 65.53, "Asia/Yekaterinburg"], ["Уфа", "Ufa", 54.74, 55.97, "Asia/Yekaterinburg"], ["Хабаровск", "Khabarovsk", 48.48, 135.08, "Asia/Vladivostok"], ["Челябинск", "Chelyabinsk", 55.16, 61.4, "Asia/Yekaterinburg"], ["Якутск", "Yakutsk", 62.03, 129.73, "Asia/Yakutsk"],
  ["Берлин", "Berlin", 52.52, 13.41, "Europe/Berlin"], ["Дубай", "Dubai", 25.2, 55.27, "Asia/Dubai"], ["Ереван", "Yerevan", 40.18, 44.51, "Asia/Yerevan"], ["Лондон", "London", 51.51, -0.13, "Europe/London"], ["Нью-Йорк", "New York", 40.71, -74.01, "America/New_York"],
  ["Лос-Анджелес", "Los Angeles", 34.05, -118.24, "America/Los_Angeles"], ["Париж", "Paris", 48.86, 2.35, "Europe/Paris"], ["Стамбул", "Istanbul", 41.01, 28.98, "Europe/Istanbul"], ["Ташкент", "Tashkent", 41.3, 69.24, "Asia/Tashkent"], ["Тбилиси", "Tbilisi", 41.72, 44.79, "Asia/Tbilisi"], ["Токио", "Tokyo", 35.68, 139.69, "Asia/Tokyo"],
];
const RU = /^(Europe\/(Moscow|Minsk|Kaliningrad|Samara|Volgograd|Saratov|Ulyanovsk|Astrakhan|Kirov)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Barnaul|Tomsk|Novokuznetsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Khandyga|Vladivostok|Ust-Nera|Magadan|Sakhalin|Srednekolymsk|Kamchatka|Anadyr))$/;
// Русский — если он есть среди языков устройства или часы стоят по российскому времени.
export const speaksRussian = (langs, tz) => langs.some((l) => /^(ru|be|kk|uk|ky|uz|hy|tg)\b/i.test(l)) || RU.test(tz);
export function homeCity() { // по часовому поясу устройства, без запроса места
  let tz = ""; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
  const big = { "Europe/Moscow": "Moscow", "Asia/Yekaterinburg": "Yekaterinburg", "Asia/Almaty": "Astana" }[tz];
  return CITIES.find((c) => c[1] === big) || CITIES.find((c) => c[4] === tz) || CITIES.find((c) => c[1] === "Moscow");
}
