type SeparatorProps = {
  className?: string;
};

export function Separator({ className = "" }: SeparatorProps) {
  return (
    <div
      aria-hidden="true"
      className={`h-px w-full bg-[var(--border)] ${className}`}
    />
  );
}
