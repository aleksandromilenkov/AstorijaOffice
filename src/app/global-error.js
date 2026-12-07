'use client' // Error boundaries must be Client Components

/**
 * Last resort, when even the main layout fails: replaces the whole page, so
 * it brings its own <html>/<body> and plain inline styles (no MUI theme).
 */
export default function GlobalError({ unstable_retry }) {
  return (
    <html lang="mk">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fff', color: '#1d2024' }}>
        <title>Грешка — Асторија</title>
        <main style={{ maxWidth: 520, margin: '0 auto', padding: '96px 24px', textAlign: 'center' }}>
          <p style={{ color: '#d71f2b', fontWeight: 800, letterSpacing: '0.12em', margin: 0 }}>АСТОРИЈА</p>
          <h1 style={{ fontSize: 30, margin: '12px 0' }}>Нешто тргна наопаку</h1>
          <p style={{ color: '#5b6475', lineHeight: 1.6 }}>
            Страницата моментално не може да се вчита. Обидете се повторно или јавете ни се на{' '}
            <a href="tel:+38970210128" style={{ color: '#d71f2b', fontWeight: 700 }}>070-210-128</a>.
          </p>
          <button
            type="button"
            onClick={() => unstable_retry()}
            style={{ marginTop: 16, padding: '12px 24px', border: 0, borderRadius: 8, background: '#d71f2b', color: '#fff', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          >
            Обиди се повторно
          </button>
        </main>
      </body>
    </html>
  )
}
