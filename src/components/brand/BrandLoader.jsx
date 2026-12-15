import { COLORS, EMBLEM } from './logoGeometry'

/**
 * Thin red bar running along the top of the window while a page loads.
 * Styles: `.load-bar` in globals.css.
 */
export function LoadingBar() {
  return (
    <div className="load-bar" aria-hidden>
      <span />
    </div>
  )
}

/**
 * Astorija loading screen (app/loading.js and others): the star emblem with
 * a ring turning around it like a print roll, the star ticking one point at
 * a time, and a label. Pure SVG + CSS (`.brand-loader` in globals.css), so
 * it is part of the instant server-rendered fallback — no JavaScript needed.
 *
 * It fades in after a short delay: quick page changes never flash it.
 */
export default function BrandLoader({ label = 'Се вчитува', minHeight = '60vh' }) {
  return (
    <>
      <LoadingBar />
      <div className="brand-loader" style={{ minHeight }} role="status" aria-live="polite">
        <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden>
          {/* track + turning arc */}
          <circle cx="60" cy="60" r="56" fill="none" stroke="rgba(215,31,43,0.12)" strokeWidth="4" />
          <circle
            className="brand-loader__arc"
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke={COLORS.red}
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray="88 264"
          />
          {/* emblem, centred (80 × 80 grid scaled into the ring) */}
          <g transform="translate(22 22) scale(0.95)">
            <circle cx={EMBLEM.circle.cx} cy={EMBLEM.circle.cy} r={EMBLEM.circle.r} fill={COLORS.red} />
            <path className="brand-loader__star" d={EMBLEM.star} fill={COLORS.white} />
          </g>
        </svg>
        <p className="brand-loader__label">
          {label}
          <span className="brand-loader__dots" aria-hidden>
            <span>.</span>
            <span>.</span>
            <span>.</span>
          </span>
        </p>
      </div>
    </>
  )
}
