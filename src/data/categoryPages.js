/**
 * Text for the category landing pages (/vizitki, /nalepnici, …).
 *
 * Every category in the database gets a page automatically; the ones listed
 * here get their own heading and introduction, the rest use the general
 * office-supplies text at the bottom. `print: true` adds the "Печатење по
 * ваш дизајн" block and question; `custom` replaces that block's title and text.
 *
 * Only facts that are already on the site go here (delivery, payment,
 * printing with your own design). Materials, sizes and prices come from the
 * products themselves, so a new product never makes this text wrong.
 */
import { company } from '@/content'
import { FREE_DELIVERY_FROM } from '@/lib/pricing'
import { formatPrice } from '@/lib/formatPrice'

// "2 000 ден." — orders from this amount always ship free (lib/pricing.js)
const FREE_FROM_TEXT = formatPrice(FREE_DELIVERY_FROM)

/**
 * "We print to order" message (shop page, empty search results, form
 * categories): anything printed on paper that isn't in the shop — the
 * customer sends a sample or describes it, and we agree on the price.
 */
export const CUSTOM_PRINT = {
  title: 'Печатиме и по нарачка',
  text: 'Ви треба нешто што го нема во продавницата — испратници, CMR, фактури, налози, блокови или образец со вашето лого? Пратете ни пример (слика или PDF) или опишете што ви треба и ќе се договориме за цената и рокот.',
}

// The same message on the form categories, instead of "your design".
const FORMS_PRINT = {
  title: 'Ви треба образец што го немаме?',
  text: 'Печатиме и обрасци по нарачка — испратници, CMR, налози, блокови, обрасци со вашето лого или по ваш пример. Пратете ни слика или PDF од образецот, или опишете што ви треба, и ќе се договориме за цената и рокот.',
}

export const CATEGORY_PAGES = {
  vizitki: {
    h1: 'Печатење визитки',
    print: true,
    intro: [
      'Визитката е првото нешто што клиентот го носи со себе по средбата со вас. Печатиме визитки за фирми, занаетчии и слободни професии — со ваш дизајн, или ни кажете што сакате и ќе ви направиме понуда.',
    ],
  },
  flaeri: {
    h1: 'Печатење флаери',
    print: true,
    intro: [
      'Флаерите се брз и евтин начин да ја пренесете вашата понуда, акција или настан до луѓето — во продавница, на штанд или по поштенски сандачиња. Печатиме флаери со ваш текст, лого или дизајн.',
    ],
  },
  nalepnici: {
    h1: 'Печатење налепници и стикери',
    print: true,
    intro: [
      'Налепници со ваше лого, текст или дизајн — за производи, пакувања, тегли, излози или промоција на фирмата. Изберете од понудата подолу или пратете ни го вашиот дизајн за понуда.',
    ],
  },
  posteri: {
    h1: 'Печатење постери',
    print: true,
    intro: [
      'Постери за реклама, настани, излози и уредување на простор — отпечатени со ваш дизајн. Изберете формат од понудата или побарајте понуда за нешто поинакво.',
    ],
  },
  pokani: {
    h1: 'Печатење покани',
    print: true,
    intro: [
      'Покани за свадба, крштевка, роденден или фирмена прослава — со ваш текст и дизајн, отпечатени за вашиот настан.',
    ],
  },
  maicki: {
    h1: 'Печатење на маички',
    print: true,
    intro: [
      'Маички со ваше лого, натпис или дизајн — за фирми, клубови, спортски екипи, настани и подароци. Печатиме и за една маичка и за цела екипа.',
    ],
  },
  chasi: {
    h1: 'Печатење на чаши',
    print: true,
    intro: [
      'Чаши со лого, фотографија или порака — убав подарок или промотивен производ за вашата фирма.',
    ],
  },
  kapi: {
    h1: 'Капи со печат',
    print: true,
    intro: ['Капи со ваше лого или натпис — за фирми, клубови, настани и промоции.'],
  },
  shishenca: {
    h1: 'Шишенца со печат',
    print: true,
    intro: [
      'Шишенца за вода со ваше лого, име или дизајн — за фирми, спортски клубови, училишта, настани и подароци. Практичен промотивен производ што се користи секој ден.',
    ],
  },
  kalendari: {
    h1: 'Календари со печат',
    print: true,
    intro: [
      'Фирмени и ѕидни календари со ваше лого и фотографии — практичен подарок за клиентите што ве потсетува на вас цела година.',
    ],
  },
  'medicinski-obrasci': {
    h1: 'Медицински обрасци',
    print: true,
    custom: FORMS_PRINT,
    intro: [
      'Обрасци за ординации, амбуланти, здравствени домови и аптеки, подготвени за секојдневна работа. Нарачајте ги онлајн и добијте ги со бесплатна достава.',
    ],
  },
  'komercijalni-obrasci': {
    h1: 'Комерцијални обрасци',
    print: true,
    custom: FORMS_PRINT,
    intro: [
      'Фактури, испратници, сметки, налози и другите обрасци што секоја фирма ги користи секој ден — за фирми, занаетчии и сметководители.',
    ],
  },
  'rabotni-knigi': {
    h1: 'Работни книги',
    print: true,
    custom: FORMS_PRINT,
    intro: [
      'Работни книги и книги за евиденција што ги водат фирмите и институциите. Нарачајте онлајн, со бесплатна достава низ цела Македонија.',
    ],
  },
  'obrasci-za-transport': {
    h1: 'Обрасци за транспорт',
    print: true,
    custom: FORMS_PRINT,
    intro: ['Обрасци за превозници, шпедиции и фирми што испраќаат стока.'],
  },
  'pecateni-obrasci': {
    h1: 'Печатени обрасци',
    print: true,
    custom: FORMS_PRINT,
    intro: ['Печатени обрасци за фирми и институции, подготвени за употреба.'],
  },
  'fiskalni-rolni': {
    h1: 'Фискални ролни',
    intro: [
      'Ролни за фискални каси и терминали за продавници, угостителски објекти и сервиси — со бесплатна достава низ цела Македонија.',
    ],
  },
}

/** Text for categories without their own entry (mostly office supplies). */
export function defaultCategoryPage(name) {
  return {
    h1: name,
    print: false,
    intro: [
      `${name} за канцеларии, училишта и дома — нарачајте онлајн од Асторија и добијте ги со бесплатна достава низ цела Македонија.`,
    ],
  }
}

export function categoryPage(slug, name) {
  return CATEGORY_PAGES[slug] ?? defaultCategoryPage(name)
}

/**
 * Delivery rules of a category's products (products.meta.delivery), one per
 * group: [{ label, free_from, fee }]. Empty = everything is delivered free.
 */
export function deliveryRules(products) {
  const byGroup = new Map()
  for (const p of products) {
    const r = p.delivery
    if (r?.group && Number.isInteger(r.free_from) && Number.isInteger(r.fee) && !byGroup.has(r.group)) {
      byGroup.set(r.group, { label: r.label ?? 'парчиња', free_from: r.free_from, fee: r.fee })
    }
  }
  return [...byGroup.values()].sort((a, b) => a.free_from - b.free_from)
}

/** "бесплатна од 10 календари или за нарачка од 2 000 ден., инаку 150 ден." (ends with a period) */
export function ruleText(rule) {
  return `бесплатна од ${rule.free_from} ${rule.label} или за нарачка од ${FREE_FROM_TEXT}, инаку ${rule.fee} ден.`
}

/** Short reasons to order — all facts from the site. */
/**
 * `allRuled`: every product of the category has a delivery rule. One rule →
 * its exact minimum; several, or a mix with always-free products → a general
 * line (the exact rules are in the questions, on each product and in the cart).
 */
export function categoryBenefits(rules = [], allRuled = false) {
  let delivery = 'Бесплатна достава низ цела Македонија'
  if (rules.length === 1 && allRuled) delivery = `Бесплатна достава од ${rules[0].free_from} ${rules[0].label} или од ${FREE_FROM_TEXT}`
  else if (rules.length && allRuled) delivery = 'Бесплатна достава при поголеми количини'
  else if (rules.length) delivery = 'Бесплатна достава за повеќето производи'
  return [
    delivery,
    'Плаќање во готово при достава',
    'Фирмите можат да платат и со фактура',
    `Печатница во ${company.city} од ${company.founded}`,
  ]
}

/** Questions and answers shown on every category page (and as FAQ data). */
export function categoryFaq({ print }, rules = [], allRuled = false) {
  const ruleList = rules.map((r) => `за ${r.label} — ${ruleText(r)}`).join('; ')
  return [
    {
      q: 'Колку чини доставата?',
      a: !rules.length
        ? 'Доставата е бесплатна низ цела Македонија.'
        : `${allRuled ? 'Доставата низ цела Македонија е бесплатна при поголеми количини' : 'Доставата е бесплатна низ цела Македонија, освен'}: ${ruleList} Точниот износ за достава го гледате во кошничката, пред да нарачате.`,
    },
    {
      q: 'За колку време ќе ја добијам нарачката?',
      a: 'Кога нарачката ќе се изработи и ќе се предаде на курир, пристигнува за 1–2 работни дена. Рокот за изработка зависи од производот и ќе ви го кажеме кога ќе ве контактираме за потврда.',
    },
    {
      q: 'Како се плаќа?',
      a: 'Онлајн нарачките се плаќаат во готово при достава. Фирмите можат да платат и со фактура, по претходен договор.',
    },
    ...(print
      ? [
          {
            q: 'Може ли да нарачам со мој дизајн, текст или лого?',
            a: `Да, печатиме и по ваша спецификација. Пратете ни го дизајнот или опишете што ви треба на Viber, на ${company.email} или јавете се на ${company.phones[0].text}, и ќе ви направиме понуда.`,
          },
        ]
      : []),
    {
      q: 'Каде се наоѓате?',
      a: `Печатницата е на ${company.address}, ${company.postalCode} ${company.city}. Работиме ${company.hours.days.toLowerCase()}, ${company.hours.time}.`,
    },
  ]
}

/**
 * Category links in the footer (on every page — strong internal links for
 * Google). Slugs must match categories in the database; a removed category
 * would leave a link that answers 404, so update this list with it.
 */
export const FOOTER_CATEGORIES = [
  { slug: 'vizitki', label: 'Визитки' },
  { slug: 'flaeri', label: 'Флаери' },
  { slug: 'nalepnici', label: 'Налепници' },
  { slug: 'posteri', label: 'Постери' },
  { slug: 'pokani', label: 'Покани' },
  { slug: 'maicki', label: 'Маички со печат' },
  { slug: 'chasi', label: 'Чаши со печат' },
  { slug: 'shishenca', label: 'Шишенца со печат' },
  { slug: 'kalendari', label: 'Календари' },
  { slug: 'komercijalni-obrasci', label: 'Комерцијални обрасци' },
  { slug: 'medicinski-obrasci', label: 'Медицински обрасци' },
  { slug: 'rabotni-knigi', label: 'Работни книги' },
  { slug: 'obrasci-za-transport', label: 'Обрасци за транспорт' },
  { slug: 'fiskalni-rolni', label: 'Фискални ролни' },
  { slug: 'siten-kancelariski-materijal', label: 'Канцелариски материјал' },
]
