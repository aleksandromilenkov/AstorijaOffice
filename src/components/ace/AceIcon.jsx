/**
 * Аце's icon: a speech bubble with a question mark and two twinkling
 * sparkles. `bubble` is the bubble colour, `mark` the "?" colour.
 * The twinkle animation lives in globals.css (.ace-spark).
 */
export default function AceIcon({ size = 24, bubble = '#fff', mark = '#d71f2b', spark = '#ffd166' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" style={{ overflow: 'visible' }}>
      {/* bubble with a tail at the bottom left */}
      <path
        d="M6 3.5h9A3.5 3.5 0 0 1 18.5 7v5A3.5 3.5 0 0 1 15 15.5h-4.6l-3.9 3.2c-.45.37-1 .05-1-.5v-2.75A3.5 3.5 0 0 1 2.5 12V7A3.5 3.5 0 0 1 6 3.5z"
        fill={bubble}
      />
      {/* question mark */}
      <path d="M8.3 7.9a2.2 2.2 0 1 1 3.05 2.03c-.6.26-.85.7-.85 1.25v.32" fill="none" stroke={mark} strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="10.5" cy="13.35" r="1.05" fill={mark} />
      {/* sparkles */}
      <path className="ace-spark" d="M20.6 0.6l.75 1.75 1.75.75-1.75.75-.75 1.75-.75-1.75-1.75-.75 1.75-.75z" fill={spark} />
      <path
        className="ace-spark ace-spark--late"
        d="M22.2 7.2l.45 1.05 1.05.45-1.05.45-.45 1.05-.45-1.05-1.05-.45 1.05-.45z"
        fill={spark}
      />
    </svg>
  )
}
