/** Ghana flag (official colours), drawn inline so it renders without emoji fonts. */
export function GhanaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} role="img" aria-label="Ghana flag">
      <rect width="30" height="20" fill="#006b3f" />
      <rect width="30" height="13.334" fill="#fcd116" />
      <rect width="30" height="6.667" fill="#ce1126" />
      <path fill="#000" d="M15 6.9l.74 2.27h2.39l-1.93 1.4.74 2.27L15 11.44l-1.94 1.4.74-2.27-1.93-1.4h2.39z" />
    </svg>
  );
}
