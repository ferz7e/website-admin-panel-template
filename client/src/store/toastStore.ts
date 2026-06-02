import { create } from "zustand";

export type ToastVariant = "success" | "error" | "info" | "warning";

export type ToastMessage = {
  description?: string;
  durationMs: number;
  id: string;
  title: string;
  variant: ToastVariant;
};

type ToastInput = {
  description?: string;
  durationMs?: number;
  title: string;
  variant?: ToastVariant;
};

type ToastState = {
  removeToast: (id: string) => void;
  showToast: (toast: ToastInput) => string;
  toasts: ToastMessage[];
};

const DEFAULT_DURATION_MS = 5000;
const MAX_TOASTS = 3;

export const useToastStore = create<ToastState>((set) => ({
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    })),
  showToast: (toast) => {
    const id = createToastId();

    set((state) => ({
      toasts: [
        ...state.toasts,
        {
          description: toast.description,
          durationMs: toast.durationMs ?? DEFAULT_DURATION_MS,
          id,
          title: toast.title,
          variant: toast.variant ?? "info",
        },
      ].slice(-MAX_TOASTS),
    }));

    return id;
  },
  toasts: [],
}));

function createToastId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`
  );
}
