import axios from "axios";

export const unauthorizedSessionEvent = "app:unauthorized-session";

export const apiClient = axios.create({
  baseURL: "/api",
  withCredentials: true,
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    // Las rutas admin escuchan este evento para salir al login cuando expira la sesion.
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 401 &&
      typeof window !== "undefined" &&
      window.location.pathname.startsWith("/admin")
    ) {
      window.dispatchEvent(new Event(unauthorizedSessionEvent));
    }

    return Promise.reject(error);
  },
);

export function getApiErrorMessage(error: unknown): string | null {
  if (!axios.isAxiosError(error)) {
    return error instanceof Error ? error.message : null;
  }

  const message = (error.response?.data as { message?: unknown } | undefined)
    ?.message;

  if (typeof message === "string") {
    return message;
  }

  if (Array.isArray(message)) {
    return message
      .filter((item): item is string => typeof item === "string")
      .join(" ");
  }

  return null;
}
