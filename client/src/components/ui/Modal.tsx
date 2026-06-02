import { useEffect, useId, type ReactNode } from "react";
import { FiX } from "react-icons/fi";
import { IconButton } from "./IconButton";

type ModalProps = {
  children: ReactNode;
  isOpen: boolean;
  onClose: () => void;
  size?: "md" | "lg";
  title: string;
};

const sizeClasses: Record<NonNullable<ModalProps["size"]>, string> = {
  md: "max-w-md",
  lg: "max-w-2xl",
};

/**
 * Modal muestra contenido contextual sobre la pantalla actual.
 * Usar para filtros, confirmaciones y edicion puntual.
 */
export function Modal({
  children,
  isOpen,
  onClose,
  size = "md",
  title,
}: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      aria-labelledby={titleId}
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      role="dialog"
    >
      <div
        className={`flex max-h-[calc(100svh-1rem)] w-full flex-col rounded-t-xl border border-[var(--border)] bg-[var(--bg)] p-4 shadow-sm sm:max-h-[calc(100svh-2rem)] sm:rounded-sm ${sizeClasses[size]}`}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border)] pb-3">
          <h3 className="text-lg font-semibold text-[var(--text)]" id={titleId}>
            {title}
          </h3>
          <IconButton
            aria-label="Cerrar"
            icon={<FiX aria-hidden="true" className="size-5" />}
            onClick={onClose}
            variant="secondary"
          />
        </div>

        <div className="min-h-0 overflow-y-auto pt-4">{children}</div>
      </div>
    </div>
  );
}
