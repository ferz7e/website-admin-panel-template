import { create } from "zustand";
import { apiClient, getApiErrorMessage } from "./apiClient";
import { useToastStore } from "./toastStore";

export type SiteStructureSection = {
  uuid: string;
  pageUuid: string;
  name: string;
  codeKey: string | null;
  visible: boolean;
  isSystem: boolean;
  order: number;
};

export type SiteStructurePage = {
  uuid: string;
  codeKey: string;
  name: string;
  visible: boolean;
  isSystem: boolean;
  order: number;
  sections: SiteStructureSection[];
};

export type SiteStructurePagePayload = {
  codeKey: string;
  name: string;
  visible: boolean;
  order: number;
};

export type SiteStructureSectionPayload = {
  name: string;
  codeKey: string | null;
  visible: boolean;
  order: number;
};

type ApiPage = Omit<SiteStructurePage, "sections"> & {
  sections?: SiteStructureSection[];
};

type SiteStructureState = {
  isStructureLoading: boolean;
  isStructureMutating: boolean;
  pages: SiteStructurePage[];
  selectedPageUuid: string | null;
  structureError: string | null;
  createPage: (payload: SiteStructurePagePayload) => Promise<boolean>;
  createSection: (
    pageUuid: string,
    payload: SiteStructureSectionPayload,
  ) => Promise<boolean>;
  deletePage: (uuid: string) => Promise<boolean>;
  deleteSection: (uuid: string) => Promise<boolean>;
  fetchStructure: () => Promise<boolean>;
  selectPage: (uuid: string) => void;
  updatePage: (
    uuid: string,
    payload: SiteStructurePagePayload,
  ) => Promise<boolean>;
  updateSection: (
    uuid: string,
    payload: SiteStructureSectionPayload,
  ) => Promise<boolean>;
};

export const useSiteStructureStore = create<SiteStructureState>((set, get) => ({
  isStructureLoading: false,
  isStructureMutating: false,
  pages: [],
  selectedPageUuid: null,
  structureError: null,
  createPage: async (payload) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      const { data: page } = await apiClient.post<ApiPage>(
        "/pages",
        normalizePagePayload(payload),
      );
      const normalizedPage = normalizePage(page);

      set((state) => ({
        isStructureMutating: false,
        pages: sortPages([...state.pages, normalizedPage]),
        selectedPageUuid: normalizedPage.uuid,
        structureError: null,
      }));
      useToastStore.getState().showToast({
        description: "La pagina fue creada correctamente.",
        title: "Pagina creada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo crear la pagina.");
      return false;
    }
  },
  createSection: async (pageUuid, payload) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      const { data: section } = await apiClient.post<SiteStructureSection>(
        `/pages/${pageUuid}/sections`,
        normalizeSectionPayload(payload),
      );

      set((state) => ({
        isStructureMutating: false,
        pages: sortPages(
          state.pages.map((page) =>
            page.uuid === pageUuid
              ? { ...page, sections: sortSections([...page.sections, section]) }
              : page,
          ),
        ),
        structureError: null,
      }));
      useToastStore.getState().showToast({
        description: "La seccion fue creada correctamente.",
        title: "Seccion creada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo crear la seccion.");
      return false;
    }
  },
  deletePage: async (uuid) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      await apiClient.delete(`/pages/${uuid}`);

      set((state) => {
        const pages = sortPages(
          state.pages.filter((page) => page.uuid !== uuid),
        );
        const selectedPageUuid =
          state.selectedPageUuid === uuid
            ? (pages[0]?.uuid ?? null)
            : state.selectedPageUuid;

        return {
          isStructureMutating: false,
          pages,
          selectedPageUuid,
          structureError: null,
        };
      });
      useToastStore.getState().showToast({
        description: "La pagina fue eliminada correctamente.",
        title: "Pagina eliminada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo eliminar la pagina.");
      return false;
    }
  },
  deleteSection: async (uuid) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      const { data: section } = await apiClient.delete<SiteStructureSection>(
        `/sections/${uuid}`,
      );

      set((state) => ({
        isStructureMutating: false,
        pages: sortPages(
          state.pages.map((page) =>
            page.uuid === section.pageUuid
              ? {
                  ...page,
                  sections: page.sections.filter(
                    (currentSection) => currentSection.uuid !== uuid,
                  ),
                }
              : page,
          ),
        ),
        structureError: null,
      }));
      useToastStore.getState().showToast({
        description: "La seccion fue eliminada correctamente.",
        title: "Seccion eliminada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo eliminar la seccion.");
      return false;
    }
  },
  fetchStructure: async () => {
    set({ isStructureLoading: true, structureError: null });

    try {
      const { data: pages } = await apiClient.get<ApiPage[]>("/pages");
      const sortedPages = sortPages(pages.map(normalizePage));
      const currentSelectedPageUuid = get().selectedPageUuid;
      const selectedPageUuid = sortedPages.some(
        (page) => page.uuid === currentSelectedPageUuid,
      )
        ? currentSelectedPageUuid
        : (sortedPages[0]?.uuid ?? null);

      set({
        isStructureLoading: false,
        pages: sortedPages,
        selectedPageUuid,
        structureError: null,
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo cargar la estructura.");
      set({ isStructureLoading: false });
      return false;
    }
  },
  selectPage: (uuid) => set({ selectedPageUuid: uuid }),
  updatePage: async (uuid, payload) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      const { data: page } = await apiClient.patch<ApiPage>(
        `/pages/${uuid}`,
        normalizePagePayload(payload),
      );
      const normalizedPage = normalizePage(page);

      set((state) => ({
        isStructureMutating: false,
        pages: sortPages(
          state.pages.map((currentPage) =>
            currentPage.uuid === normalizedPage.uuid
              ? normalizedPage
              : currentPage,
          ),
        ),
        structureError: null,
      }));
      useToastStore.getState().showToast({
        description: "La pagina fue actualizada correctamente.",
        title: "Pagina actualizada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo actualizar la pagina.");
      return false;
    }
  },
  updateSection: async (uuid, payload) => {
    set({ isStructureMutating: true, structureError: null });

    try {
      const { data: section } = await apiClient.patch<SiteStructureSection>(
        `/sections/${uuid}`,
        normalizeSectionPayload(payload),
      );

      set((state) => ({
        isStructureMutating: false,
        pages: sortPages(
          state.pages.map((page) =>
            page.uuid === section.pageUuid
              ? {
                  ...page,
                  sections: sortSections(
                    page.sections.map((currentSection) =>
                      currentSection.uuid === section.uuid
                        ? section
                        : currentSection,
                    ),
                  ),
                }
              : page,
          ),
        ),
        structureError: null,
      }));
      useToastStore.getState().showToast({
        description: "La seccion fue actualizada correctamente.",
        title: "Seccion actualizada",
        variant: "success",
      });

      return true;
    } catch (error) {
      handleStructureError(error, set, "No se pudo actualizar la seccion.");
      return false;
    }
  },
}));

function normalizePage(page: ApiPage): SiteStructurePage {
  return {
    ...page,
    sections: sortSections(page.sections ?? []),
  };
}

function normalizePagePayload(
  payload: SiteStructurePagePayload,
): SiteStructurePagePayload {
  return {
    codeKey: payload.codeKey.trim(),
    name: payload.name.trim(),
    order: payload.order,
    visible: payload.visible,
  };
}

function normalizeSectionPayload(
  payload: SiteStructureSectionPayload,
): SiteStructureSectionPayload {
  const codeKey = payload.codeKey?.trim() || null;

  return {
    codeKey,
    name: payload.name.trim(),
    order: payload.order,
    visible: payload.visible,
  };
}

function sortPages(pages: SiteStructurePage[]): SiteStructurePage[] {
  return [...pages].sort((currentPage, nextPage) => {
    if (currentPage.order !== nextPage.order) {
      return currentPage.order - nextPage.order;
    }

    return currentPage.name.localeCompare(nextPage.name, "es");
  });
}

function sortSections(
  sections: SiteStructureSection[],
): SiteStructureSection[] {
  return [...sections].sort((currentSection, nextSection) => {
    if (currentSection.order !== nextSection.order) {
      return currentSection.order - nextSection.order;
    }

    return currentSection.name.localeCompare(nextSection.name, "es");
  });
}

function handleStructureError(
  error: unknown,
  set: (partial: Partial<SiteStructureState>) => void,
  fallbackMessage: string,
) {
  const message = getApiErrorMessage(error) ?? fallbackMessage;

  set({
    isStructureMutating: false,
    structureError: message,
  });
  useToastStore.getState().showToast({
    description: message,
    title: fallbackMessage,
    variant: "error",
  });
}
