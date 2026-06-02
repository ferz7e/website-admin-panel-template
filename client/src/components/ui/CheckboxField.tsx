import { forwardRef, type InputHTMLAttributes } from "react";

type CheckboxFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  id: string;
  label: string;
};

/**
 * CheckboxField centraliza controles booleanos simples de formularios.
 */
export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  ({ className = "", id, label, ...props }, ref) => (
    <label
      className={`flex min-h-11 items-center justify-between gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-medium text-[var(--text)] ${className}`}
      htmlFor={id}
    >
      <span>{label}</span>
      <input
        className="size-4 rounded border-[var(--border)] accent-[var(--accent)]"
        id={id}
        ref={ref}
        type="checkbox"
        {...props}
      />
    </label>
  ),
);

CheckboxField.displayName = "CheckboxField";
