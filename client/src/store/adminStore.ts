import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "./apiClient";
import { useToastStore } from "./toastStore";

export type AdminAccount = {
  uuid: string;
  user: string;
};

export type CreateAdminPayload = {
  password: string;
  superuserPassword: string;
  user: string;
};

export type DeleteAdminPayload = {
  superuserPassword: string;
  uuid: string;
};

type DeleteAdminResponse = {
  message: string;
  user: AdminAccount;
};

type CreateAdminResponse = {
  message: string;
  user: AdminAccount;
};

type AdminState = {
  adminError: string | null;
  admins: AdminAccount[];
  isAdminLoading: boolean;
  isAdminMutating: boolean;
  createAdmin: (payload: CreateAdminPayload) => Promise<boolean>;
  deleteAdmin: (payload: DeleteAdminPayload) => Promise<boolean>;
  fetchAdmins: () => Promise<boolean>;
};

export const useAdminStore = create<AdminState>((set) => ({
  adminError: null,
  admins: [],
  isAdminLoading: false,
  isAdminMutating: false,
  createAdmin: async (payload) => {
    set({ adminError: null, isAdminMutating: true });

    try {
      const { data: createdAdmin } = await apiClient.post<CreateAdminResponse>(
        "/admins",
        normalizeCreateAdminPayload(payload),
      );

      set((state) => ({
        adminError: null,
        admins: [...state.admins, createdAdmin.user],
        isAdminMutating: false,
      }));
      useToastStore.getState().showToast({
        description: createdAdmin.message,
        title: "Administrador creado",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleAdminError(error, set, "No se pudo crear el administrador.");
      return false;
    }
  },
  deleteAdmin: async ({ superuserPassword, uuid }) => {
    set({ adminError: null, isAdminMutating: true });

    try {
      const { data } = await apiClient.delete<DeleteAdminResponse>(
        `/admins/${uuid}`,
        {
          data: {
            superuserPassword,
          },
        },
      );

      set((state) => ({
        adminError: null,
        admins: state.admins.filter((admin) => admin.uuid !== data.user.uuid),
        isAdminMutating: false,
      }));
      useToastStore.getState().showToast({
        description: data.message,
        title: "Administrador eliminado",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleAdminError(error, set, "No se pudo eliminar el administrador.");
      return false;
    }
  },
  fetchAdmins: async () => {
    set({ adminError: null, isAdminLoading: true });

    try {
      const { data: admins } = await apiClient.get<AdminAccount[]>("/admins");

      set({
        adminError: null,
        admins,
        isAdminLoading: false,
      });

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ??
        "No se pudieron cargar los administradores.";

      set({
        adminError: message,
        isAdminLoading: false,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudieron cargar los administradores",
        variant: "error",
      });

      return false;
    }
  },
}));

function normalizeCreateAdminPayload(
  payload: CreateAdminPayload,
): CreateAdminPayload {
  return {
    password: payload.password,
    superuserPassword: payload.superuserPassword,
    user: payload.user.trim(),
  };
}

function handleAdminError(
  error: unknown,
  set: (partial: Partial<AdminState>) => void,
  fallbackMessage: string,
) {
  const message = getApiErrorMessage(error) ?? fallbackMessage;

  set({
    adminError: message,
    isAdminMutating: false,
  });
  useToastStore.getState().showToast({
    description: message,
    title: fallbackMessage,
    variant: "error",
  });
}
