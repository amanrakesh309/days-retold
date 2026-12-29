export function BrandMark({ className = '' }: { className?: string }) {
  return <svg className={`brand-mark ${className}`} aria-hidden="true" width="64" height="44" viewBox="0 0 64 44" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d="M32 36C24 28 14 26 3 28L9 7c10-1 18 2 23 9 5-7 13-10 23-9l6 21c-11-2-21 0-29 8Z"/>
    <path d="M32 16v20M9 7l-3 17c10-1 19 3 26 12 7-9 16-13 26-12L55 7M3 32c12-2 21 0 29 7 8-7 17-9 29-7"/>
  </svg>;
}
