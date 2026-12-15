/**
 * "Прашај го Аце" — the shop's rule-based helper (no AI).
 *
 * Each topic is one button in the chat and one prepared answer. Typed
 * questions are matched to a topic by keywords (Cyrillic or Latin, any
 * spelling — see `matchTopic`). Everything here repeats facts that are already
 * on the site (content.js, /uslovi, order statuses), so Аце never promises
 * anything the shop doesn't.
 *
 * Answer blocks:
 *   text      paragraphs (strings)
 *   steps     numbered list
 *   links     [{ label, href }] shown as buttons
 *   contacts  true → call / Viber / e-mail buttons
 *   categories true → the shop's categories, loaded from the database
 *   track     true → the order-tracking form
 */
import { company } from '@/content'
import { searchKey } from '@/lib/transliterate'

export const ACE_NAME = 'Аце'

export const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
  `${company.address}, ${company.city}`,
)}`

export const ACE_GREETING = [
  `Здраво! 👋 Јас сум ${ACE_NAME}, автоматскиот помошник на Асторија.`,
  'Изберете прашање или напишете што ве интересира.',
]

export const ACE_TOPICS = [
  {
    id: 'products',
    emoji: '🛍️',
    label: 'Производи и цени',
    keywords: ['производ', 'каталог', 'асортиман', 'промоц', 'попуст', 'акциј'],
    // A quarter point each: "колку чини доставата?" is about delivery, not prices.
    // ("чини", not "чин" — that would also match "начин".)
    weakKeywords: ['цен', 'чини', 'чинат', 'колку'],
    answer: {
      text: [
        'Во продавницата ќе најдете обрасци, фактури, работни книги, визитки, флаери, маички, чаши и друго. Сите цени се во денари, со вклучен ДДВ.',
        'Изберете категорија:',
      ],
      categories: true,
      links: [
        { label: 'Сите производи', href: '/prodavnica' },
        { label: 'Промоции', href: '/promocii' },
      ],
      after: 'Ви треба поголема количина или нешто што го нема на сајтот? Пишете ни за понуда.',
    },
  },
  {
    id: 'track',
    emoji: '📦',
    label: 'Следи нарачка',
    keywords: ['след', 'статус', 'каде е', 'пратка', 'пратката', 'број на нарач', 'стигнал', 'стигна'],
    answer: {
      text: ['Внесете го бројот на нарачката (8 знаци, го добивте по нарачувањето) и телефонот што го оставивте:'],
      track: true,
    },
  },
  {
    id: 'order',
    emoji: '📝',
    label: 'Како да нарачам?',
    keywords: ['нарачам', 'нарача', 'нарачув', 'купам', 'купув', 'кошнич', 'како да'],
    answer: {
      text: ['Нарачувањето е едноставно:'],
      steps: [
        'Изберете производ и количина и кликнете „Додади во кошничка“.',
        'Во кошничката внесете име, телефон, град и адреса за достава.',
        'Потврдете дека се согласувате со условите и кликнете „Купи“.',
        'Добивате број на нарачка, а ние ве контактираме за потврда.',
      ],
      links: [
        { label: 'Кон продавницата', href: '/prodavnica' },
        { label: 'Услови за купување', href: '/uslovi' },
      ],
    },
  },
  {
    id: 'delivery',
    emoji: '🚚',
    label: 'Достава',
    keywords: ['достав', 'курир', 'испорак', 'рок', 'колку дена', 'кога ќе', 'поштар', 'стигне'],
    answer: {
      text: [
        'Доставата е бесплатна низ цела Македонија за повеќето производи.',
        // Exceptions live on the products (products.meta.delivery); keep this general.
        'Кај некои производи, на пример календарите, доставата е бесплатна од одредена количина, а за помалку се плаќа. Тоа пишува кај самиот производ. За нарачка од 2 000 ден. или повеќе доставата е секогаш бесплатна. Точниот износ го гледате во кошничката пред да нарачате.',
        'Кога нарачката ќе се изработи и ќе се предаде на курир, пристигнува за 1–2 работни дена. Рокот за изработка зависи од производот и ќе ви го кажеме кога ќе ве контактираме за потврда.',
      ],
      links: [{ label: 'Следи нарачка', href: '/sledenje' }],
    },
  },
  {
    id: 'payment',
    emoji: '💵',
    label: 'Плаќање',
    keywords: ['плаќ', 'плат', 'плаќа', 'готов', 'картич', 'наложен', 'фактур', 'ддв', 'фирм', 'компаниј'],
    answer: {
      text: [
        'Онлајн нарачките се плаќаат во готово при достава (наложен платеж).',
        'Фирмите можат да платат и со фактура, по претходен договор — јавете ни се или пишете ни.',
        'Сите цени се со вклучен ДДВ.',
      ],
      contacts: true,
    },
  },
  {
    id: 'custom',
    emoji: '🎨',
    label: 'Печатење по ваш дизајн',
    keywords: ['дизајн', 'лого', 'свој', 'мој', 'по нарачк', 'по мерка', 'брендир', 'понуд', 'тираж', 'персонал', 'натпис'],
    answer: {
      text: [
        'Печатиме и по ваша спецификација — со ваш текст, лого или дизајн: визитки, обрасци, маички, чаши и друго.',
        'Пратете ни го дизајнот или опишете што ви треба (производ, количина) и ќе ви направиме понуда.',
      ],
      contacts: true,
    },
  },
  {
    id: 'cancel',
    emoji: '↩️',
    label: 'Откажување и рекламации',
    keywords: ['откаж', 'врат', 'поврат', 'реклам', 'грешк', 'замен', 'оштет'],
    answer: {
      text: [
        'Нарачката можете да ја откажете без трошок додека е во статус „Примена“ или „Потврдена“ — јавете ни се по телефон.',
        'Откако ќе започне изработката, персонализираните производи (со ваш текст, лого или дизајн) не може да се откажат ниту да се вратат, освен ако имаат грешка во изработката или не одговараат на потврдената нарачка.',
      ],
      contacts: true,
      links: [{ label: 'Услови за купување', href: '/uslovi' }],
    },
  },
  {
    id: 'hours',
    emoji: '🕘',
    label: 'Работно време и адреса',
    keywords: ['работно', 'време', 'отворен', 'затворен', 'адрес', 'локац', 'каде сте', 'мапа', 'недела', 'сабота'],
    answer: {
      text: [
        `Работно време: ${company.hours.days}, ${company.hours.time}. ${company.hours.closed}: затворено.`,
        `Адреса: ${company.address}, ${company.postalCode} ${company.city}.`,
      ],
      links: [{ label: 'Отвори на мапа', href: mapsHref, external: true }],
    },
  },
  {
    id: 'human',
    emoji: '🙋',
    label: 'Разговарај со човек',
    keywords: ['човек', 'оператор', 'телефон', 'јави', 'вибер', 'viber', 'мејл', 'email', 'е-пошта', 'контакт', 'разговар', 'број'],
    answer: {
      text: ['Тука сме! Јавете ни се или пишете ни на Viber или е-пошта:'],
      contacts: true,
    },
  },
]

const TOPIC_KEYS = ACE_TOPICS.map((topic) => ({
  topic,
  keys: topic.keywords.map((k) => searchKey(k)),
  weak: (topic.weakKeywords ?? []).map((k) => searchKey(k)),
}))

/**
 * Best topic for a typed question, or null. Each matching keyword counts one
 * point (weak keywords a quarter); ties go to the topic listed first.
 */
export function matchTopic(question) {
  const q = searchKey(question)
  if (!q) return null
  let best = null
  let bestScore = 0
  for (const { topic, keys, weak } of TOPIC_KEYS) {
    const score =
      keys.filter((k) => k && q.includes(k)).length + weak.filter((k) => k && q.includes(k)).length / 4
    if (score > bestScore) {
      best = topic
      bestScore = score
    }
  }
  return best
}
