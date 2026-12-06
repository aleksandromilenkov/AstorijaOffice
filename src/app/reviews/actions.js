'use server'

import { createPublicClient } from '@/lib/supabase/public'

const REVIEW_ERRORS = {
  invalid_name: 'Внесете име (2–60 знаци).',
  invalid_city: 'Градот е предолг.',
  invalid_rating: 'Изберете оценка од 1 до 5 ѕвезди.',
  invalid_body: 'Напишете кратко мислење, на пр. „Одлично!“ (најмногу 1000 знаци).',
  unknown_product: 'Производот повеќе не постои.',
  order_not_found:
    'Не најдовме нарачка со тој број и телефон. Проверете ги податоците или оставете ги празни.',
  duplicate_review: 'Ова мислење веќе го испративте денес.',
  too_many_reviews: 'Моментално добиваме многу мислења. Обидете се повторно подоцна.',
}

/**
 * Save a customer review (shown on the site only after an admin approves
 * it). Payload: { productId?, name, city?, rating, body, orderCode?, phone?,
 * website }. `website` is a honeypot: people never see it, bots fill it in —
 * those get a fake success and nothing is saved.
 *
 * Returns { ok: true, verified } or { ok: false, error }.
 */
export async function submitReview(payload) {
  if (String(payload?.website ?? '').trim()) {
    return { ok: true, verified: false }
  }

  const { data, error } = await createPublicClient().rpc('submit_review', {
    p_product_id: payload?.productId || null,
    p_name: String(payload?.name ?? ''),
    p_city: String(payload?.city ?? ''),
    p_rating: Number(payload?.rating) || 0,
    p_body: String(payload?.body ?? ''),
    p_order_code: String(payload?.orderCode ?? ''),
    p_phone: String(payload?.phone ?? ''),
  })

  if (error) {
    const friendly = REVIEW_ERRORS[error.message]
    if (!friendly) console.error('submit_review failed:', error)
    return { ok: false, error: friendly ?? 'Мислењето не може да се зачува. Обидете се повторно.' }
  }
  return { ok: true, verified: Boolean(data?.verified) }
}
