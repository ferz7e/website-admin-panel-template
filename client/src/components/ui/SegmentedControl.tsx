import type { ReactNode } from "react";

type SegmentedControlProps<TValue extends string> = {
  className?: string;
  hideLabel?: boolean;
  label: string;
  options: Array<{
    ariaLabel?: string;
    label: ReactNode;
    value: TValue;
  }>;
  selectedValue: TValue;
  onChange: (value: TValue) => void;
};

/**
 * Control segmentado para filtros mutuamente excluyentes.
 * Usa botones nativos para conservar accesibilidad y estados de foco claros.
 */
export function SegmentedControl<TValue extends string>({
  className = "",
  hideLabel = false,
  label,
  options,
  selectedValue,
  onChange,
}: SegmentedControlProps<TValue>) {
  return (
    <fieldset className={className}>
      <legend
        className={
          hideLabel ? "sr-only" : "mb-2 text-sm font-medium text-[var(--text)]"
        }
      >
        {label}
      </legend>
      <div className="flex w-full flex-wrap gap-2 sm:justify-end">
        {options.map((option) => {
          const isSelected = option.value === selectedValue;

          return (
            <button
              aria-label={option.ariaLabel}
              className={`h-9 rounded-sm border px-3 text-sm font-medium transition ${
                isSelected
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--text)]"
              } inline-flex min-w-0 flex-1 items-center justify-center gap-2 sm:flex-none`}
              key={option.value}
              onClick={() => onChange(option.value)}
              type="button"
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
