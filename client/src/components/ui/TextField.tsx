import { forwardRef, type InputHTMLAttributes } from "react";
import { FieldErrorTip } from "./FieldErrorTip";

/**
 * TextField encapsula label, input y mensaje de error.
 * Esta pensado para integrarse con react-hook-form usando `register`.
 */
type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  ({ className = "", error, id, label, ...props }, ref) => {
    // Conecta el input con su error para mejorar accesibilidad.
    const errorId = `${id}-error`;

    return (
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <label
            className="block text-sm font-medium text-[var(--text)]"
            htmlFor={id}
          >
            {label}
          </label>
          {error ? <FieldErrorTip id={errorId} message={error} /> : null}
        </div>
        <input
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? "true" : "false"}
          className={`h-11 w-full rounded-sm border bg-[var(--bg)] px-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:ring-2 ${
            error
              ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]/20"
              : "border-[var(--border)] focus:border-[var(--accent)] focus:ring-[var(--accent)]/20"
          } ${className}`}
          id={id}
          ref={ref}
          {...props}
        />
      </div>
    );
  },
);

TextField.displayName = "TextField";
