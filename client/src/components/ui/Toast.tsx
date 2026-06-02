import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { FiAlertCircle, FiCheckCircle, FiInfo, FiX } from "react-icons/fi";
import {
  useToastStore,
  type ToastMessage,
  type ToastVariant,
} from "../../store";

const exitAnimationMs = 220;

const variantContent: Record<
  ToastVariant,
  { icon: ReactNode; iconClassName: string }
> = {
  error: {
    icon: <FiAlertCircle aria-hidden="true" className="size-4" />,
    iconClassName: "text-[var(--danger)]",
  },
  info: {
    icon: <FiInfo aria-hidden="true" className="size-4" />,
    iconClassName: "text-[var(--info)]",
  },
  success: {
    icon: <FiCheckCircle aria-hidden="true" className="size-4" />,
    iconClassName: "text-[var(--success)]",
  },
  warning: {
    icon: <FiAlertCircle aria-hidden="true" className="size-4" />,
    iconClassName: "text-[var(--warning)]",
  },
};

export function ToastViewport() {
  const removeToast = useToastStore((state) => state.removeToast);
  const toasts = useToastStore((state) => state.toasts);

  if (!toasts.length) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-relevant="additions text"
      className="fixed bottom-6 left-1/2 z-[60] flex w-[min(calc(100%-2rem),28rem)] -translate-x-1/2 flex-col gap-2"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} onRemove={removeToast} toast={toast} />
      ))}
    </div>
  );
}

type ToastItemProps = {
  onRemove: (id: string) => void;
  toast: ToastMessage;
};

function ToastItem({ onRemove, toast }: ToastItemProps) {
  const [isClosing, setIsClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const removeTimerRef = useRef<number | null>(null);
  const variant = variantContent[toast.variant];

  const startClose = useCallback(() => {
    setIsClosing((currentValue) => {
      if (currentValue) {
        return currentValue;
      }

      clearTimer(closeTimerRef);
      removeTimerRef.current = window.setTimeout(() => {
        onRemove(toast.id);
      }, exitAnimationMs);

      return true;
    });
  }, [onRemove, toast.id]);

  useEffect(() => {
    closeTimerRef.current = window.setTimeout(startClose, toast.durationMs);

    return () => {
      clearTimer(closeTimerRef);
      clearTimer(removeTimerRef);
    };
  }, [startClose, toast.durationMs]);

  return (
    <div
      className={`toast-card ${
        isClosing ? "toast-card-exit" : "toast-card-enter"
      } rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-[var(--text)] shadow-sm`}
      role={toast.variant === "error" ? "alert" : "status"}
    >
      <div className="flex items-start gap-3">
        <span className={`mt-0.5 shrink-0 ${variant.iconClassName}`}>
          {variant.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{toast.title}</p>
          {toast.description ? (
            <p className="mt-1 text-sm leading-5 text-[var(--text-muted)]">
              {toast.description}
            </p>
          ) : null}
        </div>
        <button
          aria-label="Cerrar notificacion"
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-sm text-[var(--text-muted)] transition hover:bg-[var(--bg-muted)] hover:text-[var(--text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--bg)]"
          onClick={startClose}
          type="button"
        >
          <FiX aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

function clearTimer(timerRef: { current: number | null }) {
  if (timerRef.current !== null) {
    window.clearTimeout(timerRef.current);
    timerRef.current = null;
  }
}
