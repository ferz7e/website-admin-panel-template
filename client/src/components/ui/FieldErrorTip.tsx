import { useState } from "react";
import { FiAlertCircle } from "react-icons/fi";

type FieldErrorTipProps = {
  id: string;
  message: string;
};

/**
 * FieldErrorTip muestra errores de formulario junto al label.
 * Se abre con hover, foco de teclado o click para mantener el mensaje visible.
 */
export function FieldErrorTip({ id, message }: FieldErrorTipProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <span className="group relative inline-flex">
      <button
        aria-describedby={id}
        aria-label="Ver error del campo"
        className="inline-flex size-5 items-center justify-center rounded-full text-[var(--warning)] transition hover:bg-[var(--bg)] focus:outline-none focus:ring-2 focus:ring-[var(--warning)]/30"
        onBlur={() => setIsOpen(false)}
        onClick={() => setIsOpen((currentValue) => !currentValue)}
        type="button"
      >
        <FiAlertCircle aria-hidden="true" className="size-4" />
      </button>
      <span
        className={`absolute left-0 top-7 z-10 w-56 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-2 text-xs font-medium leading-5 text-[var(--warning)] shadow-sm transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 ${
          isOpen ? "visible opacity-100" : "invisible opacity-0"
        }`}
        id={id}
        role="tooltip"
      >
        {message}
      </span>
    </span>
  );
}
