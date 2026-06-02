import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "./apiClient";
import { useToastStore } from "./toastStore";

type ThemeMode = "light" | "dark";

type AppUser = {
  uuid: string;
  user: string;
};

type AppSession = {
  uuid: string;
  createdAt: string;
  expiresAt: string;
  lastUsedAt: string | null;
};

type LoginPayload = {
  user: string;
  password: string;
};

type LoginResponse = {
  message: string;
  expiresAt: string;
  user: AppUser;
};

type MeResponse = {
  user: AppUser;
  session: AppSession;
};

type WebsiteSection = {
  uuid: string;
  pageUuid: string;
  name: string;
  codeKey: string | null;
  visible: boolean;
  isSystem: boolean;
  order: number;
};

type WebsitePage = {
  uuid: string;
  name: string;
  visible: boolean;
  isSystem: boolean;
  order: number;
  sections: WebsiteSection[];
};

type WebsiteStructure = {
  pages: WebsitePage[];
};

export type { WebsitePage, WebsiteSection, WebsiteStructure };

type AppState = {
  theme: ThemeMode;
  user: AppUser | null;
  websiteStructure: WebsiteStructure | null;
  sessionExpiresAt: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  isBootstrapping: boolean;
  isLogoutLoading: boolean;
  authError: string | null;
  bootstrapError: string | null;
  bootstrapApp: () => Promise<"structure" | "authenticated" | "guest">;
  login: (payload: LoginPayload) => Promise<boolean>;
  logout: () => Promise<boolean>;
  recoverSession: () => Promise<boolean>;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
};

export const useAppStore = create<AppState>((set, get) => ({
  theme: "light",
  user: null,
  websiteStructure: null,
  sessionExpiresAt: null,
  isAuthenticated: false,
  isAuthLoading: false,
  isBootstrapping: false,
  isLogoutLoading: false,
  authError: null,
  bootstrapError: null,
  setTheme: (theme) => set({ theme }),
  toggleTheme: () =>
    set((state) => ({
      theme: state.theme === "light" ? "dark" : "light",
    })),
  bootstrapApp: async () => {
    set({ bootstrapError: null, isBootstrapping: true });

    try {
      const { data: websiteStructure } =
        await apiClient.get<WebsiteStructure>("/public/structure");

      set({
        bootstrapError: null,
        isBootstrapping: false,
        websiteStructure,
      });

      return "structure";
    } catch {
      const didRecoverSession = await get().recoverSession();

      set({
        bootstrapError: didRecoverSession
          ? null
          : "No se pudo recuperar la estructura publica ni una sesion activa.",
        isBootstrapping: false,
      });

      return didRecoverSession ? "authenticated" : "guest";
    }
  },
  login: async (payload) => {
    set({ authError: null, isAuthLoading: true });

    try {
      const { data: loginResult } = await apiClient.post<LoginResponse>(
        "/auth/login",
        payload,
      );

      set({
        authError: null,
        isAuthenticated: true,
        isAuthLoading: false,
        sessionExpiresAt: loginResult.expiresAt,
        user: loginResult.user,
      });
      useToastStore.getState().showToast({
        description: "Ya estas dentro del panel de administracion.",
        title: "Sesion iniciada",
        variant: "success",
      });

      return true;
    } catch (error) {
      const message =
        getApiErrorMessage(error) ?? "No se pudo conectar con el servidor.";

      set({
        authError: message,
        isAuthLoading: false,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo iniciar sesion",
        variant: "error",
      });

      return false;
    }
  },
  recoverSession: async () => {
    set({ authError: null, isAuthLoading: true });

    try {
      const { data: sessionResult } =
        await apiClient.get<MeResponse>("/auth/me");

      set({
        authError: null,
        isAuthenticated: true,
        isAuthLoading: false,
        sessionExpiresAt: sessionResult.session.expiresAt,
        user: sessionResult.user,
      });

      return true;
    } catch {
      set({
        authError: null,
        isAuthenticated: false,
        isAuthLoading: false,
        sessionExpiresAt: null,
        user: null,
      });

      return false;
    }
  },
  logout: async () => {
    set({ authError: null, isLogoutLoading: true });

    try {
      await apiClient.post("/auth/logout");

      set({
        authError: null,
        isAuthenticated: false,
        isLogoutLoading: false,
        sessionExpiresAt: null,
        user: null,
      });
      useToastStore.getState().showToast({
        title: "Sesion cerrada",
        variant: "success",
      });

      return true;
    } catch (error) {
      const message = getApiErrorMessage(error) ?? "No se pudo cerrar sesion.";

      set({
        authError: message,
        isLogoutLoading: false,
      });
      useToastStore.getState().showToast({
        description: message,
        title: "No se pudo cerrar sesion",
        variant: "error",
      });

      return false;
    }
  },
}));
