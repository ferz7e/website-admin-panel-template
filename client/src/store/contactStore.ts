import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "./apiClient";
import { useToastStore } from "./toastStore";

export type ContactMessagePayload = {
  name: string;
  mail: string;
  reason: string;
  context: string;
};

export type ContactMessage = {
  uuid: string;
  name: string;
  mail: string;
  reason: string;
  context: string;
  createdAt: string;
  seen: boolean;
  pinned: boolean;
};

export type ContactMessageFilters = {
  seen?: boolean;
  pinned?: boolean;
  search?: string;
  from?: string;
  to?: string;
};

type ContactSubmitStatus = "success" | "error" | null;

type ContactState = {
  adminMessageError: string | null;
  adminMessages: ContactMessage[];
  contactSubmitError: string | null;
  contactSubmitStatus: ContactSubmitStatus;
  isAdminMessageLoading: boolean;
  isContactSubmitting: boolean;
  selectedAdminMessage: ContactMessage | null;
  deleteAdminMessage: (uuid: string) => Promise<boolean>;
  fetchAdminMessages: (filters?: ContactMessageFilters) => Promise<boolean>;
  openAdminMessage: (uuid: string) => Promise<boolean>;
  resetContactSubmit: () => void;
  sendContactMessage: (payload: ContactMessagePayload) => Promise<boolean>;
  toggleAdminMessagePinned: (uuid: string) => Promise<boolean>;
};

export const useContactStore = create<ContactState>((set, get) => ({
  adminMessageError: null,
  adminMessages: [],
  contactSubmitError: null,
  contactSubmitStatus: null,
  isAdminMessageLoading: false,
  isContactSubmitting: false,
  selectedAdminMessage: null,
  deleteAdminMessage: async (uuid) => {
    const currentMessage = get().adminMessages.find(
      (message) => message.uuid === uuid,
    );

    if (!currentMessage) {
      return false;
    }

    try {
      await apiClient.delete(`/contact/messages/${uuid}`);

      set((state) => ({
        adminMessageError: null,
        adminMessages: state.adminMessages.filter(
          (message) => message.uuid !== uuid,
        ),
        selectedAdminMessage:
          state.selectedAdminMessage?.uuid === uuid
            ? null
            : state.selectedAdminMessage,
      }));
      useToastStore.getState().showToast({
        description: "El mensaje fue eliminado correctamente.",
        title: "Mensaje eliminado",
        variant: "success",
      });

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ?? "No se pudo eliminar el mensaje.";

      set({
        adminMessageError: message,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo eliminar el mensaje",
        variant: "error",
      });

      return false;
    }
  },
  fetchAdminMessages: async (filters = {}) => {
    set({ adminMessageError: null, isAdminMessageLoading: true });

    try {
      const { data: messages } = await apiClient.get<ContactMessage[]>(
        "/contact/messages",
        {
          params: buildMessageFilterParams(filters),
        },
      );

      set((state) => ({
        adminMessageError: null,
        adminMessages: messages,
        isAdminMessageLoading: false,
        selectedAdminMessage: state.selectedAdminMessage
          ? (messages.find(
              (message) => message.uuid === state.selectedAdminMessage?.uuid,
            ) ?? null)
          : null,
      }));

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ?? "No se pudieron cargar los mensajes.";

      set({
        adminMessageError: message,
        isAdminMessageLoading: false,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudieron cargar los mensajes",
        variant: "error",
      });

      return false;
    }
  },
  openAdminMessage: async (uuid) => {
    const currentMessage = get().adminMessages.find(
      (message) => message.uuid === uuid,
    );
    const openedMessage = currentMessage
      ? { ...currentMessage, seen: true }
      : null;

    if (openedMessage) {
      set((state) => ({
        adminMessageError: null,
        adminMessages: state.adminMessages.map((message) =>
          message.uuid === uuid ? openedMessage : message,
        ),
        selectedAdminMessage: openedMessage,
      }));
    } else {
      set({ adminMessageError: null });
    }

    if (currentMessage?.seen) {
      return true;
    }

    try {
      const { data: message } = await apiClient.get<ContactMessage>(
        `/contact/messages/${uuid}`,
      );

      set((state) => ({
        adminMessageError: null,
        adminMessages: state.adminMessages.map((currentMessage) =>
          currentMessage.uuid === message.uuid ? message : currentMessage,
        ),
        selectedAdminMessage:
          state.selectedAdminMessage?.uuid === message.uuid
            ? message
            : state.selectedAdminMessage,
      }));

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ??
        "No se pudo actualizar el estado del mensaje.";

      set((state) => ({
        adminMessageError: message,
        adminMessages: currentMessage
          ? state.adminMessages.map((message) =>
              message.uuid === uuid ? currentMessage : message,
            )
          : state.adminMessages,
        selectedAdminMessage:
          currentMessage && state.selectedAdminMessage?.uuid === uuid
            ? currentMessage
            : state.selectedAdminMessage,
      }));
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo marcar como leido",
        variant: "error",
      });

      return false;
    }
  },
  toggleAdminMessagePinned: async (uuid) => {
    const currentMessage = get().adminMessages.find(
      (message) => message.uuid === uuid,
    );

    if (!currentMessage) {
      return false;
    }

    const nextPinned = !currentMessage.pinned;
    const optimisticMessage = { ...currentMessage, pinned: nextPinned };

    set((state) => ({
      adminMessageError: null,
      adminMessages: sortAdminMessages(
        state.adminMessages.map((message) =>
          message.uuid === uuid ? optimisticMessage : message,
        ),
      ),
      selectedAdminMessage:
        state.selectedAdminMessage?.uuid === uuid
          ? optimisticMessage
          : state.selectedAdminMessage,
    }));

    try {
      const { data: message } = await apiClient.patch<ContactMessage>(
        `/contact/messages/${uuid}/pin`,
        {
          pinned: nextPinned,
        },
      );

      set((state) => ({
        adminMessageError: null,
        adminMessages: sortAdminMessages(
          state.adminMessages.map((currentMessage) =>
            currentMessage.uuid === message.uuid ? message : currentMessage,
          ),
        ),
        selectedAdminMessage:
          state.selectedAdminMessage?.uuid === message.uuid
            ? message
            : state.selectedAdminMessage,
      }));

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ??
        "No se pudo actualizar el fijado del mensaje.";

      set((state) => ({
        adminMessageError: message,
        adminMessages: sortAdminMessages(
          state.adminMessages.map((message) =>
            message.uuid === uuid ? currentMessage : message,
          ),
        ),
        selectedAdminMessage:
          state.selectedAdminMessage?.uuid === uuid
            ? currentMessage
            : state.selectedAdminMessage,
      }));
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo fijar el mensaje",
        variant: "error",
      });

      return false;
    }
  },
  resetContactSubmit: () =>
    set({
      contactSubmitError: null,
      contactSubmitStatus: null,
      isContactSubmitting: false,
    }),
  sendContactMessage: async (payload) => {
    set({
      contactSubmitError: null,
      contactSubmitStatus: null,
      isContactSubmitting: true,
    });

    try {
      await apiClient.post("/contact/send", normalizeContactPayload(payload));

      set({
        contactSubmitError: null,
        contactSubmitStatus: "success",
        isContactSubmitting: false,
      });
      useToastStore.getState().showToast({
        description: "Tu consulta fue enviada correctamente.",
        title: "Mensaje enviado",
        variant: "success",
      });

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ?? "No se pudo enviar el mensaje.";

      set({
        contactSubmitError: message,
        contactSubmitStatus: "error",
        isContactSubmitting: false,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo enviar el mensaje",
        variant: "error",
      });

      return false;
    }
  },
}));

function normalizeContactPayload(
  payload: ContactMessagePayload,
): ContactMessagePayload {
  return {
    context: payload.context.trim(),
    mail: payload.mail.trim(),
    name: payload.name.trim(),
    reason: payload.reason.trim(),
  };
}

function buildMessageFilterParams(
  filters: ContactMessageFilters,
): Record<string, string | boolean> {
  const params: Record<string, string | boolean> = {};
  const search = filters.search?.trim();

  if (filters.seen !== undefined) {
    params.seen = filters.seen;
  }

  if (filters.pinned !== undefined) {
    params.pinned = filters.pinned;
  }

  if (search) {
    params.search = search;
  }

  if (filters.from) {
    params.from = new Date(`${filters.from}T00:00:00`).toISOString();
  }

  if (filters.to) {
    params.to = new Date(`${filters.to}T23:59:59.999`).toISOString();
  }

  return params;
}

function sortAdminMessages(messages: ContactMessage[]): ContactMessage[] {
  return [...messages].sort((currentMessage, nextMessage) => {
    if (currentMessage.pinned !== nextMessage.pinned) {
      return currentMessage.pinned ? -1 : 1;
    }

    if (currentMessage.seen !== nextMessage.seen) {
      return currentMessage.seen ? 1 : -1;
    }

    return (
      new Date(nextMessage.createdAt).getTime() -
      new Date(currentMessage.createdAt).getTime()
    );
  });
}
