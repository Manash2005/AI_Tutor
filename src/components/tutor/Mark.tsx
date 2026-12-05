// Midpoint mark: a bar split at its middle, the right half lifted — one halving step.
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <rect width="32" height="32" rx="8" fill="var(--charcoal)" />
      <rect x="6" y="17" width="9" height="5" rx="1.5" fill="#ffffff" opacity="0.45" />
      <rect x="17" y="10" width="9" height="5" rx="1.5" fill="var(--green)" />
      <rect x="15.25" y="7" width="1.5" height="18" rx="0.75" fill="#ffffff" />
    </svg>
  );
}
