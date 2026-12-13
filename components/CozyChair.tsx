/** A little reading nook: armchair, glowing lamp, books and a mug. */
export default function CozyChair({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 110" className={className} aria-hidden>
      {/* lamp glow */}
      <circle cx="96" cy="30" r="26" fill="#f7d58a" opacity=".45" />
      {/* rug */}
      <ellipse cx="58" cy="100" rx="52" ry="7" fill="#c98579" opacity=".55" />
      {/* floor lamp */}
      <rect x="95" y="32" width="3" height="64" rx="1.5" fill="#4a2e1c" />
      <ellipse cx="96.5" cy="96" rx="9" ry="2.5" fill="#4a2e1c" />
      <path d="M84 32 L109 32 L103 16 L90 16 Z" fill="#d9a441" stroke="#4a2e1c" strokeWidth="1.5" strokeLinejoin="round" />
      {/* armchair */}
      <rect x="20" y="30" width="52" height="40" rx="14" fill="#b5562f" />
      <rect x="26" y="36" width="40" height="28" rx="9" fill="#c86a43" />
      <rect x="12" y="52" width="16" height="32" rx="8" fill="#9e4826" />
      <rect x="64" y="52" width="16" height="32" rx="8" fill="#9e4826" />
      <rect x="22" y="62" width="48" height="18" rx="6" fill="#c86a43" />
      <rect x="18" y="80" width="56" height="8" rx="4" fill="#9e4826" />
      <rect x="22" y="88" width="4" height="8" rx="1" fill="#4a2e1c" />
      <rect x="66" y="88" width="4" height="8" rx="1" fill="#4a2e1c" />
      {/* knit blanket */}
      <path d="M50 36 q8 14 2 44 l10 0 q4 -26 -4 -44 z" fill="#7d8f69" />
      <path d="M53 50 h8 M54 58 h8 M54 66 h8" stroke="#a7b493" strokeWidth="1.5" />
      {/* book stack */}
      <rect x="2" y="90" width="20" height="5" rx="1" fill="#3b5b6b" />
      <rect x="4" y="85" width="17" height="5" rx="1" fill="#d9a441" />
      <rect x="1" y="80" width="19" height="5" rx="1" fill="#7d8f69" />
      {/* mug with steam */}
      <rect x="82" y="84" width="9" height="10" rx="2" fill="#fbf5ea" stroke="#4a2e1c" strokeWidth="1.2" />
      <path d="M91 86 q4 0 4 3 q0 3 -4 3" fill="none" stroke="#4a2e1c" strokeWidth="1.2" />
      <path d="M85 80 q-2 -3 0 -6 M88 80 q2 -3 0 -6" fill="none" stroke="#a98c6c" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}
