import { forwardRef, type TextareaHTMLAttributes } from "react";
import { FieldErrorTip } from "./FieldErrorTip";

/**
 * TextArea encapsula label, textarea y mensaje de error.
 * Esta pensado para formularios con react-hook-form usando `register`.
 */
type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string;
};

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  ({ className = "", error, id, label, ...props }, ref) => {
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
        <textarea
          aria-describedby={error ? errorId : undefined}
          aria-invalid={error ? "true" : "false"}
          className={`min-h-32 w-full resize-y rounded-sm border bg-[var(--bg)] px-3 py-3 text-sm text-[var(--text)] outline-none transition placeholder:text-[var(--text-muted)] focus:ring-2 ${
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

TextArea.displayName = "TextArea";
