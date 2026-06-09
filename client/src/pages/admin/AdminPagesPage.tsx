import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import { Button } from "../../components/ui/Button";
import { CheckboxField } from "../../components/ui/CheckboxField";
import { IconButton } from "../../components/ui/IconButton";
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { AdminPageScaffold } from "../../sections/admin/AdminPageScaffold";
import {
  useSiteStructureStore,
  type SiteStructurePage,
  type SiteStructurePagePayload,
  type SiteStructureSection,
  type SiteStructureSectionPayload,
} from "../../store";

type ActiveModal =
  | { type: "create-page" }
  | { type: "edit-page"; page: SiteStructurePage }
  | { type: "create-section"; page: SiteStructurePage }
  | { type: "edit-section"; section: SiteStructureSection };

type DeleteTarget =
  | { kind: "page"; name: string; uuid: string }
  | { kind: "section"; name: string; uuid: string };

type PageFormValues = {
  codeKey: string;
  name: string;
  order: number;
  visible: boolean;
};

type SectionFormValues = {
  codeKey: string;
  name: string;
  order: number;
  visible: boolean;
};

const maxOrder = 2147483647;

export function AdminPagesPage() {
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const createPage = useSiteStructureStore((state) => state.createPage);
  const createSection = useSiteStructureStore((state) => state.createSection);
  const deletePage = useSiteStructureStore((state) => state.deletePage);
  const deleteSection = useSiteStructureStore((state) => state.deleteSection);
  const fetchStructure = useSiteStructureStore((state) => state.fetchStructure);
  const isStructureLoading = useSiteStructureStore(
    (state) => state.isStructureLoading,
  );
  const isStructureMutating = useSiteStructureStore(
    (state) => state.isStructureMutating,
  );
  const pages = useSiteStructureStore((state) => state.pages);
  const selectedPageUuid = useSiteStructureStore(
    (state) => state.selectedPageUuid,
  );
  const selectPage = useSiteStructureStore((state) => state.selectPage);
  const structureError = useSiteStructureStore((state) => state.structureError);
  const updatePage = useSiteStructureStore((state) => state.updatePage);
  const updateSection = useSiteStructureStore((state) => state.updateSection);
  const selectedPage = useMemo(
    () => pages.find((page) => page.uuid === selectedPageUuid) ?? null,
    [pages, selectedPageUuid],
  );

  useEffect(() => {
    void fetchStructure();
  }, [fetchStructure]);

  const handleDelete = async () => {
    if (!deleteTarget) {
      return;
    }

    const didDelete =
      deleteTarget.kind === "page"
        ? await deletePage(deleteTarget.uuid)
        : await deleteSection(deleteTarget.uuid);

    if (didDelete) {
      setDeleteTarget(null);
    }
  };

  return (
    <AdminPageScaffold
      error={structureError}
      subtitle="Crea paginas, ordena secciones y controla que queda visible en la web."
      title="Estructura"
    >
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto xl:grid-cols-2 xl:overflow-hidden">
        <PagesPanel
          isLoading={isStructureLoading}
          isMutating={isStructureMutating}
          pages={pages}
          selectedPageUuid={selectedPageUuid}
          onCreatePage={() => setActiveModal({ type: "create-page" })}
          onDeletePage={(page) =>
            setDeleteTarget({ kind: "page", name: page.name, uuid: page.uuid })
          }
          onEditPage={(page) => setActiveModal({ page, type: "edit-page" })}
          onSelectPage={selectPage}
        />

        <SectionsPanel
          isMutating={isStructureMutating}
          page={selectedPage}
          onCreateSection={(page) =>
            setActiveModal({ page, type: "create-section" })
          }
          onDeleteSection={(section) =>
            setDeleteTarget({
              kind: "section",
              name: section.name,
              uuid: section.uuid,
            })
          }
          onEditSection={(section) =>
            setActiveModal({ section, type: "edit-section" })
          }
        />
      </div>

      <StructureModal
        activeModal={activeModal}
        isMutating={isStructureMutating}
        onClose={() => setActiveModal(null)}
        onCreatePage={createPage}
        onCreateSection={createSection}
        onUpdatePage={updatePage}
        onUpdateSection={updateSection}
      />

      <ConfirmDeleteModal
        deleteTarget={deleteTarget}
        isMutating={isStructureMutating}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminPageScaffold>
  );
}

type PagesPanelProps = {
  isLoading: boolean;
  isMutating: boolean;
  pages: SiteStructurePage[];
  selectedPageUuid: string | null;
  onCreatePage: () => void;
  onDeletePage: (page: SiteStructurePage) => void;
  onEditPage: (page: SiteStructurePage) => void;
  onSelectPage: (uuid: string) => void;
};

function PagesPanel({
  isLoading,
  isMutating,
  onCreatePage,
  onDeletePage,
  onEditPage,
  onSelectPage,
  pages,
  selectedPageUuid,
}: PagesPanelProps) {
  return (
    <div className="flex min-h-[18rem] flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] xl:min-h-0">
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] p-3">
        <h4 className="text-sm font-semibold text-[var(--text)]">Paginas</h4>
        <Button
          className="h-9 gap-2 px-3"
          disabled={isMutating}
          onClick={onCreatePage}
        >
          <FiPlus aria-hidden="true" className="size-4" />
          Nueva
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {isLoading && !pages.length ? (
          <div className="flex h-full min-h-40 items-center justify-center text-[var(--text-muted)]">
            <Spinner size="big" />
          </div>
        ) : null}

        {!isLoading && !pages.length ? (
          <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
            No hay paginas creadas.
          </div>
        ) : null}

        <div className="space-y-3">
          {pages.map((page) => (
            <PageCard
              isMutating={isMutating}
              isSelected={page.uuid === selectedPageUuid}
              key={page.uuid}
              page={page}
              onDelete={() => onDeletePage(page)}
              onEdit={() => onEditPage(page)}
              onSelect={() => onSelectPage(page.uuid)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

type PageCardProps = {
  isMutating: boolean;
  isSelected: boolean;
  page: SiteStructurePage;
  onDelete: () => void;
  onEdit: () => void;
  onSelect: () => void;
};

function PageCard({
  isMutating,
  isSelected,
  onDelete,
  onEdit,
  onSelect,
  page,
}: PageCardProps) {
  const hasSystemSections = page.sections.some((section) => section.isSystem);
  const canDelete = !page.isSystem && !hasSystemSections;

  return (
    <div
      className={`flex w-full flex-col gap-3 rounded-sm border bg-[var(--bg)] p-3 transition sm:flex-row sm:items-center ${
        isSelected
          ? "border-[var(--accent)]"
          : "border-[var(--border)] hover:border-[var(--text)]"
      }`}
    >
      <button
        className="w-full min-w-0 flex-1 text-left"
        onClick={onSelect}
        type="button"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="truncate text-sm font-semibold text-[var(--text)]">
            {page.name}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {page.isSystem ? <SystemBadge /> : null}
            <VisibilityBadge visible={page.visible} />
          </div>
        </div>
        <div className="mt-2 flex items-center gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">{page.codeKey}</span>
          <span aria-hidden="true">/</span>
          <span>Orden {page.order}</span>
          <span aria-hidden="true">/</span>
          <span>{page.sections.length} secciones</span>
        </div>
      </button>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] pt-3 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
        <IconButton
          aria-label={`Editar pagina ${page.name}`}
          disabled={isMutating}
          icon={<FiEdit2 aria-hidden="true" className="size-4" />}
          onClick={onEdit}
          shape="circle"
          variant="secondary"
        />
        <IconButton
          aria-label={`Eliminar pagina ${page.name}`}
          disabled={isMutating || !canDelete}
          icon={<FiTrash2 aria-hidden="true" className="size-4" />}
          onClick={onDelete}
          shape="circle"
          title={getPageDeleteTitle(page.isSystem, hasSystemSections)}
          variant="secondary"
        />
      </div>
    </div>
  );
}

type SectionsPanelProps = {
  isMutating: boolean;
  page: SiteStructurePage | null;
  onCreateSection: (page: SiteStructurePage) => void;
  onDeleteSection: (section: SiteStructureSection) => void;
  onEditSection: (section: SiteStructureSection) => void;
};

function SectionsPanel({
  isMutating,
  onCreateSection,
  onDeleteSection,
  onEditSection,
  page,
}: SectionsPanelProps) {
  if (!page) {
    return (
      <div className="flex min-h-[18rem] items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-6 text-sm text-[var(--text-muted)] xl:min-h-0">
        Selecciona o crea una pagina.
      </div>
    );
  }

  return (
    <div className="flex min-h-[18rem] flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] xl:min-h-0">
      <div className="flex shrink-0 flex-col gap-3 border-b border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-[var(--text)]">
            {page.name}
          </h4>
        </div>
        <Button
          className="h-9 gap-2 px-3"
          disabled={isMutating}
          onClick={() => onCreateSection(page)}
        >
          <FiPlus aria-hidden="true" className="size-4" />
          Seccion
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!page.sections.length ? (
          <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
            No hay secciones creadas para esta pagina.
          </div>
        ) : null}

        <div className="space-y-3">
          {page.sections.map((section) => (
            <SectionCard
              isMutating={isMutating}
              key={section.uuid}
              section={section}
              onDelete={() => onDeleteSection(section)}
              onEdit={() => onEditSection(section)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

type SectionCardProps = {
  isMutating: boolean;
  section: SiteStructureSection;
  onDelete: () => void;
  onEdit: () => void;
};

function SectionCard({
  isMutating,
  onDelete,
  onEdit,
  section,
}: SectionCardProps) {
  return (
    <div className="flex w-full flex-col gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="truncate text-sm font-semibold text-[var(--text)]">
            {section.name}
          </p>
          <div className="flex shrink-0 items-center gap-2">
            {section.isSystem ? <SystemBadge /> : null}
            <VisibilityBadge visible={section.visible} />
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>Orden {section.order}</span>
          <span aria-hidden="true">/</span>
          <span className="truncate">{section.codeKey ?? "Sin codeKey"}</span>
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] pt-3 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
        <IconButton
          aria-label={`Editar seccion ${section.name}`}
          disabled={isMutating}
          icon={<FiEdit2 aria-hidden="true" className="size-4" />}
          onClick={onEdit}
          shape="circle"
          variant="secondary"
        />
        <IconButton
          aria-label={`Eliminar seccion ${section.name}`}
          disabled={isMutating || section.isSystem}
          icon={<FiTrash2 aria-hidden="true" className="size-4" />}
          onClick={onDelete}
          shape="circle"
          title={
            section.isSystem
              ? "Las secciones de sistema no se pueden eliminar"
              : undefined
          }
          variant="secondary"
        />
      </div>
    </div>
  );
}

function VisibilityBadge({ visible }: { visible: boolean }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
        visible
          ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
          : "bg-[var(--bg-muted)] text-[var(--text-muted)]"
      }`}
    >
      {visible ? "Visible" : "Oculta"}
    </span>
  );
}

function SystemBadge() {
  return (
    <span className="shrink-0 rounded-full bg-[var(--bg-muted)] px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
      Sistema
    </span>
  );
}

function getPageDeleteTitle(isSystem: boolean, hasSystemSections: boolean) {
  if (isSystem) {
    return "Las paginas de sistema no se pueden eliminar";
  }

  if (hasSystemSections) {
    return "Las paginas con secciones de sistema no se pueden eliminar";
  }

  return undefined;
}

type StructureModalProps = {
  activeModal: ActiveModal | null;
  isMutating: boolean;
  onClose: () => void;
  onCreatePage: (payload: SiteStructurePagePayload) => Promise<boolean>;
  onCreateSection: (
    pageUuid: string,
    payload: SiteStructureSectionPayload,
  ) => Promise<boolean>;
  onUpdatePage: (
    uuid: string,
    payload: SiteStructurePagePayload,
  ) => Promise<boolean>;
  onUpdateSection: (
    uuid: string,
    payload: SiteStructureSectionPayload,
  ) => Promise<boolean>;
};

function StructureModal({
  activeModal,
  isMutating,
  onClose,
  onCreatePage,
  onCreateSection,
  onUpdatePage,
  onUpdateSection,
}: StructureModalProps) {
  if (!activeModal) {
    return null;
  }

  if (activeModal.type === "create-page") {
    return (
      <Modal isOpen onClose={onClose} title="Nueva pagina">
        <PageForm
          isSubmitting={isMutating}
          submitLabel="Crear pagina"
          onSubmit={async (payload) => {
            const didCreate = await onCreatePage(payload);

            if (didCreate) {
              onClose();
            }
          }}
        />
      </Modal>
    );
  }

  if (activeModal.type === "edit-page") {
    return (
      <Modal isOpen onClose={onClose} title="Editar pagina">
        <PageForm
          initialPage={activeModal.page}
          isSubmitting={isMutating}
          submitLabel="Guardar cambios"
          onSubmit={async (payload) => {
            const didUpdate = await onUpdatePage(
              activeModal.page.uuid,
              payload,
            );

            if (didUpdate) {
              onClose();
            }
          }}
        />
      </Modal>
    );
  }

  if (activeModal.type === "create-section") {
    return (
      <Modal isOpen onClose={onClose} title="Nueva seccion">
        <SectionForm
          isSubmitting={isMutating}
          submitLabel="Crear seccion"
          onSubmit={async (payload) => {
            const didCreate = await onCreateSection(
              activeModal.page.uuid,
              payload,
            );

            if (didCreate) {
              onClose();
            }
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal isOpen onClose={onClose} title="Editar seccion">
      <SectionForm
        initialSection={activeModal.section}
        isSubmitting={isMutating}
        submitLabel="Guardar cambios"
        onSubmit={async (payload) => {
          const didUpdate = await onUpdateSection(
            activeModal.section.uuid,
            payload,
          );

          if (didUpdate) {
            onClose();
          }
        }}
      />
    </Modal>
  );
}

type PageFormProps = {
  initialPage?: SiteStructurePage;
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: SiteStructurePagePayload) => Promise<void>;
};

function PageForm({
  initialPage,
  isSubmitting,
  onSubmit,
  submitLabel,
}: PageFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<PageFormValues>({
    defaultValues: {
      codeKey: initialPage?.codeKey ?? "",
      name: initialPage?.name ?? "",
      order: initialPage?.order ?? 0,
      visible: initialPage?.visible ?? true,
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit((values) =>
        onSubmit({
          codeKey: values.codeKey,
          name: values.name,
          order: values.order,
          visible: values.visible,
        }),
      )}
    >
      <TextField
        id="page-code-key"
        label="Code key"
        placeholder="home"
        error={errors.codeKey?.message}
        {...register("codeKey", {
          maxLength: {
            message: "No puede superar 120 caracteres.",
            value: 120,
          },
          pattern: {
            message: "Usa minusculas, numeros, puntos o guiones.",
            value: /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/,
          },
          required: "El code key es obligatorio.",
        })}
      />
      <TextField
        id="page-name"
        label="Nombre"
        placeholder="Inicio"
        error={errors.name?.message}
        {...register("name", {
          maxLength: {
            message: "No puede superar 120 caracteres.",
            value: 120,
          },
          required: "El nombre es obligatorio.",
        })}
      />
      <TextField
        id="page-order"
        label="Orden"
        min={0}
        placeholder="0"
        type="number"
        error={errors.order?.message}
        {...register("order", {
          validate: validateOrder,
          valueAsNumber: true,
        })}
      />
      <CheckboxField
        id="page-visible"
        label="Visible"
        {...register("visible")}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner size="small" /> : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type SectionFormProps = {
  initialSection?: SiteStructureSection;
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: SiteStructureSectionPayload) => Promise<void>;
};

function SectionForm({
  initialSection,
  isSubmitting,
  onSubmit,
  submitLabel,
}: SectionFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<SectionFormValues>({
    defaultValues: {
      codeKey: initialSection?.codeKey ?? "",
      name: initialSection?.name ?? "",
      order: initialSection?.order ?? 0,
      visible: initialSection?.visible ?? true,
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit((values) =>
        onSubmit({
          codeKey: values.codeKey.trim() || null,
          name: values.name,
          order: values.order,
          visible: values.visible,
        }),
      )}
    >
      <TextField
        id="section-name"
        label="Nombre"
        placeholder="Hero principal"
        error={errors.name?.message}
        {...register("name", {
          maxLength: {
            message: "No puede superar 120 caracteres.",
            value: 120,
          },
          required: "El nombre es obligatorio.",
        })}
      />
      <TextField
        id="section-code-key"
        label="Code key"
        placeholder="home.hero"
        error={errors.codeKey?.message}
        {...register("codeKey", {
          maxLength: {
            message: "No puede superar 120 caracteres.",
            value: 120,
          },
          pattern: {
            message: "Usa minusculas, numeros, puntos o guiones.",
            value: /^$|^[a-z0-9]+(?:[.-][a-z0-9]+)*$/,
          },
        })}
      />
      <TextField
        id="section-order"
        label="Orden"
        min={0}
        placeholder="0"
        type="number"
        error={errors.order?.message}
        {...register("order", {
          validate: validateOrder,
          valueAsNumber: true,
        })}
      />
      <CheckboxField
        id="section-visible"
        label="Visible"
        {...register("visible")}
      />

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner size="small" /> : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type ConfirmDeleteModalProps = {
  deleteTarget: DeleteTarget | null;
  isMutating: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function ConfirmDeleteModal({
  deleteTarget,
  isMutating,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal isOpen={Boolean(deleteTarget)} onClose={onClose} title="Eliminar">
      {deleteTarget ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[var(--text)]">
            Vas a eliminar{" "}
            <span className="font-semibold">{deleteTarget.name}</span>.
            {deleteTarget.kind === "page"
              ? " Tambien se eliminaran sus secciones."
              : ""}
          </p>

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button disabled={isMutating} onClick={onConfirm} type="button">
              {isMutating ? <Spinner size="small" /> : "Eliminar"}
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function validateOrder(value: number): true | string {
  if (!Number.isInteger(value) || value < 0 || value > maxOrder) {
    return `Debe ser un entero entre 0 y ${maxOrder}.`;
  }

  return true;
}
