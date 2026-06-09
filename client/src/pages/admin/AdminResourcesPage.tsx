import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import { Button } from "../../components/ui/Button";
import { CheckboxField } from "../../components/ui/CheckboxField";
import { IconButton } from "../../components/ui/IconButton";
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { TextArea } from "../../components/ui/TextArea";
import { TextField } from "../../components/ui/TextField";
import { AdminPageScaffold } from "../../sections/admin/AdminPageScaffold";
import { apiClient, getApiErrorMessage } from "../../store/apiClient";
import { useToastStore } from "../../store/toastStore";

type ResourceItem = {
  uuid: string;
  resourceUuid: string;
  name: string;
  codeKey: string | null;
  value: string | null;
  description: string | null;
  imageUrl: string | null;
  order: number;
  visible: boolean;
  metadata: unknown | null;
};

type Resource = {
  uuid: string;
  key: string;
  name: string;
  order: number;
  visible: boolean;
  items: ResourceItem[];
};

type ActiveModal =
  | { type: "create"; resourceKey: string }
  | { type: "edit"; item: ResourceItem };

type ResourceItemFormValues = {
  codeKey: string;
  description: string;
  imageUrl: string;
  metadata: string;
  name: string;
  order: number;
  value: string;
  visible: boolean;
};

const maxOrder = 2147483647;
const keyPattern = /^[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

export function AdminResourcesPage() {
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ResourceItem | null>(null);
  const [draftKey, setDraftKey] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isMutating, setIsMutating] = useState(false);
  const [resources, setResources] = useState<Resource[]>([]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const showToast = useToastStore((state) => state.showToast);

  const selectedResource = useMemo(
    () => resources.find((resource) => resource.key === selectedKey) ?? null,
    [resources, selectedKey],
  );
  const cleanDraftKey = draftKey.trim();
  const canUseDraftKey = keyPattern.test(cleanDraftKey);
  const targetResourceKey =
    selectedKey ?? (canUseDraftKey ? cleanDraftKey : "");

  const fetchResources = async (nextSelectedKey = selectedKey) => {
    setIsLoading(true);
    setResourceError(null);

    try {
      const { data } = await apiClient.get<Resource[]>("/resources");
      const sortedResources = sortResources(data);
      const fallbackKey = sortedResources[0]?.key ?? null;
      const resolvedSelectedKey = sortedResources.some(
        (resource) => resource.key === nextSelectedKey,
      )
        ? nextSelectedKey
        : fallbackKey;

      setResources(sortedResources);
      setSelectedKey(resolvedSelectedKey);

      if (resolvedSelectedKey) {
        setDraftKey(resolvedSelectedKey);
      }
    } catch (error) {
      const message =
        getApiErrorMessage(error) ?? "No se pudieron cargar los recursos.";

      setResourceError(message);
      showToast({
        description: message,
        title: "Recursos",
        variant: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void fetchResources(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const createItem = async (
    resourceKey: string,
    payload: ResourceItemFormValues,
  ) => {
    setIsMutating(true);

    try {
      await apiClient.post(
        `/resources/${resourceKey}/items`,
        toItemPayload(payload),
      );
      showToast({
        description: "El item fue creado correctamente.",
        title: "Recurso actualizado",
        variant: "success",
      });
      await fetchResources(resourceKey);
      setActiveModal(null);
    } catch (error) {
      showResourceError(error, "No se pudo crear el item.");
    } finally {
      setIsMutating(false);
    }
  };

  const updateItem = async (
    item: ResourceItem,
    payload: ResourceItemFormValues,
  ) => {
    setIsMutating(true);

    try {
      await apiClient.patch(
        `/resources/items/${item.uuid}`,
        toItemPayload(payload),
      );
      showToast({
        description: "El item fue actualizado correctamente.",
        title: "Recurso actualizado",
        variant: "success",
      });
      await fetchResources(selectedKey);
      setActiveModal(null);
    } catch (error) {
      showResourceError(error, "No se pudo actualizar el item.");
    } finally {
      setIsMutating(false);
    }
  };

  const deleteItem = async () => {
    if (!deleteTarget) {
      return;
    }

    setIsMutating(true);

    try {
      await apiClient.delete(`/resources/items/${deleteTarget.uuid}`);
      showToast({
        description: "El item fue eliminado correctamente.",
        title: "Recurso actualizado",
        variant: "success",
      });
      await fetchResources(selectedKey);
      setDeleteTarget(null);
    } catch (error) {
      showResourceError(error, "No se pudo eliminar el item.");
    } finally {
      setIsMutating(false);
    }
  };

  const openDraftResource = () => {
    if (!canUseDraftKey) {
      setResourceError(
        "La clave debe usar minusculas, numeros, puntos o guiones.",
      );
      return;
    }

    setSelectedKey(cleanDraftKey);
    setResourceError(null);
  };

  const showResourceError = (error: unknown, fallbackMessage: string) => {
    const message = getApiErrorMessage(error) ?? fallbackMessage;

    setResourceError(message);
    showToast({
      description: message,
      title: fallbackMessage,
      variant: "error",
    });
  };

  return (
    <AdminPageScaffold
      error={resourceError}
      subtitle="Gestiona recursos reutilizables propios de cada web sin seed estatico del template."
      title="Recursos"
    >
      <div className="grid min-h-0 flex-1 gap-4 overflow-y-auto xl:grid-cols-[20rem_minmax(0,1fr)] xl:overflow-hidden">
        <div className="flex min-h-[18rem] flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] xl:min-h-0">
          <div className="border-b border-[var(--border)] p-3">
            <div className="flex flex-col gap-2">
              <TextField
                id="resource-key"
                label="Clave"
                placeholder="customers"
                value={draftKey}
                onChange={(event) => setDraftKey(event.target.value)}
              />
              <Button
                className="h-9"
                disabled={!canUseDraftKey || isMutating}
                onClick={openDraftResource}
                variant="secondary"
              >
                Abrir recurso
              </Button>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {isLoading ? (
              <div className="flex h-full min-h-40 items-center justify-center text-[var(--text-muted)]">
                <Spinner size="big" />
              </div>
            ) : null}

            {!isLoading && !resources.length ? (
              <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
                Todavia no hay recursos creados.
              </div>
            ) : null}

            <div className="space-y-2">
              {resources.map((resource) => (
                <button
                  className={`w-full rounded-sm border bg-[var(--bg)] p-3 text-left transition ${
                    resource.key === selectedKey
                      ? "border-[var(--accent)]"
                      : "border-[var(--border)] hover:border-[var(--text)]"
                  }`}
                  key={resource.uuid}
                  onClick={() => {
                    setDraftKey(resource.key);
                    setSelectedKey(resource.key);
                  }}
                  type="button"
                >
                  <p className="truncate text-sm font-semibold text-[var(--text)]">
                    {resource.key}
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-muted)]">
                    {resource.items.length} items
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        <ResourceItemsPanel
          isMutating={isMutating}
          resource={selectedResource}
          resourceKey={targetResourceKey}
          onCreate={(resourceKey) =>
            setActiveModal({ resourceKey, type: "create" })
          }
          onDelete={setDeleteTarget}
          onEdit={(item) => setActiveModal({ item, type: "edit" })}
        />
      </div>

      <ResourceItemModal
        activeModal={activeModal}
        isMutating={isMutating}
        onClose={() => setActiveModal(null)}
        onCreate={createItem}
        onUpdate={updateItem}
      />

      <ConfirmDeleteModal
        item={deleteTarget}
        isMutating={isMutating}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteItem}
      />
    </AdminPageScaffold>
  );
}

type ResourceItemsPanelProps = {
  isMutating: boolean;
  resource: Resource | null;
  resourceKey: string;
  onCreate: (resourceKey: string) => void;
  onDelete: (item: ResourceItem) => void;
  onEdit: (item: ResourceItem) => void;
};

function ResourceItemsPanel({
  isMutating,
  onCreate,
  onDelete,
  onEdit,
  resource,
  resourceKey,
}: ResourceItemsPanelProps) {
  const items = resource?.items ?? [];

  return (
    <div className="flex min-h-[22rem] flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] xl:min-h-0">
      <div className="flex shrink-0 flex-col gap-3 border-b border-[var(--border)] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-[var(--text)]">
            {resourceKey || "Selecciona un recurso"}
          </h4>
        </div>
        <Button
          className="h-9 gap-2 px-3"
          disabled={!resourceKey || isMutating}
          onClick={() => onCreate(resourceKey)}
        >
          <FiPlus aria-hidden="true" className="size-4" />
          Item
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {!resourceKey ? (
          <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
            Escribe una clave o selecciona un recurso existente.
          </div>
        ) : null}

        {resourceKey && !items.length ? (
          <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
            Este recurso no tiene items.
          </div>
        ) : null}

        <div className="space-y-3">
          {items.map((item) => (
            <ResourceItemCard
              isMutating={isMutating}
              item={item}
              key={item.uuid}
              onDelete={() => onDelete(item)}
              onEdit={() => onEdit(item)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

type ResourceItemCardProps = {
  isMutating: boolean;
  item: ResourceItem;
  onDelete: () => void;
  onEdit: () => void;
};

function ResourceItemCard({
  isMutating,
  item,
  onDelete,
  onEdit,
}: ResourceItemCardProps) {
  return (
    <div className="flex w-full flex-col gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
          <p className="truncate text-sm font-semibold text-[var(--text)]">
            {item.name}
          </p>
          <VisibilityBadge visible={item.visible} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
          <span>Orden {item.order}</span>
          <span aria-hidden="true">/</span>
          <span>{item.codeKey ?? "Sin codeKey"}</span>
          {item.value ? (
            <>
              <span aria-hidden="true">/</span>
              <span className="truncate">{item.value}</span>
            </>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] pt-3 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
        <IconButton
          aria-label={`Editar item ${item.name}`}
          disabled={isMutating}
          icon={<FiEdit2 aria-hidden="true" className="size-4" />}
          onClick={onEdit}
          shape="circle"
          variant="secondary"
        />
        <IconButton
          aria-label={`Eliminar item ${item.name}`}
          disabled={isMutating}
          icon={<FiTrash2 aria-hidden="true" className="size-4" />}
          onClick={onDelete}
          shape="circle"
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
      {visible ? "Visible" : "Oculto"}
    </span>
  );
}

type ResourceItemModalProps = {
  activeModal: ActiveModal | null;
  isMutating: boolean;
  onClose: () => void;
  onCreate: (
    resourceKey: string,
    payload: ResourceItemFormValues,
  ) => Promise<void>;
  onUpdate: (
    item: ResourceItem,
    payload: ResourceItemFormValues,
  ) => Promise<void>;
};

function ResourceItemModal({
  activeModal,
  isMutating,
  onClose,
  onCreate,
  onUpdate,
}: ResourceItemModalProps) {
  if (!activeModal) {
    return null;
  }

  if (activeModal.type === "create") {
    return (
      <Modal isOpen onClose={onClose} size="lg" title="Nuevo item">
        <ResourceItemForm
          isSubmitting={isMutating}
          submitLabel="Crear item"
          onSubmit={(payload) => onCreate(activeModal.resourceKey, payload)}
        />
      </Modal>
    );
  }

  return (
    <Modal isOpen onClose={onClose} size="lg" title="Editar item">
      <ResourceItemForm
        initialItem={activeModal.item}
        isSubmitting={isMutating}
        submitLabel="Guardar cambios"
        onSubmit={(payload) => onUpdate(activeModal.item, payload)}
      />
    </Modal>
  );
}

type ResourceItemFormProps = {
  initialItem?: ResourceItem;
  isSubmitting: boolean;
  submitLabel: string;
  onSubmit: (payload: ResourceItemFormValues) => Promise<void>;
};

function ResourceItemForm({
  initialItem,
  isSubmitting,
  onSubmit,
  submitLabel,
}: ResourceItemFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
  } = useForm<ResourceItemFormValues>({
    defaultValues: {
      codeKey: initialItem?.codeKey ?? "",
      description: initialItem?.description ?? "",
      imageUrl: initialItem?.imageUrl ?? "",
      metadata: formatMetadata(initialItem?.metadata),
      name: initialItem?.name ?? "",
      order: initialItem?.order ?? 0,
      value: initialItem?.value ?? "",
      visible: initialItem?.visible ?? true,
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit((values) => onSubmit(values))}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="resource-item-name"
          label="Nombre"
          placeholder="Logo cliente"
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
          id="resource-item-code-key"
          label="Code key"
          placeholder="whatsapp-primary"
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
      </div>

      <TextField
        id="resource-item-value"
        label="Valor"
        placeholder="Texto, telefono, URL o dato principal"
        error={errors.value?.message}
        {...register("value", {
          maxLength: {
            message: "No puede superar 500 caracteres.",
            value: 500,
          },
        })}
      />

      <TextField
        id="resource-item-image-url"
        label="Imagen / URL"
        placeholder="/uploads/logo.webp"
        error={errors.imageUrl?.message}
        {...register("imageUrl", {
          maxLength: {
            message: "No puede superar 500 caracteres.",
            value: 500,
          },
        })}
      />

      <TextArea
        id="resource-item-description"
        label="Descripcion"
        placeholder="Descripcion opcional"
        error={errors.description?.message}
        {...register("description", {
          maxLength: {
            message: "No puede superar 500 caracteres.",
            value: 500,
          },
        })}
      />

      <TextArea
        id="resource-item-metadata"
        label="Metadata JSON"
        placeholder='{"target":"_blank"}'
        error={errors.metadata?.message}
        {...register("metadata", {
          validate: validateOptionalJson,
        })}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          id="resource-item-order"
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
        <div className="flex items-end pb-1">
          <CheckboxField
            id="resource-item-visible"
            label="Visible"
            {...register("visible")}
          />
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner size="small" /> : submitLabel}
        </Button>
      </div>
    </form>
  );
}

type ConfirmDeleteModalProps = {
  item: ResourceItem | null;
  isMutating: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function ConfirmDeleteModal({
  isMutating,
  item,
  onClose,
  onConfirm,
}: ConfirmDeleteModalProps) {
  return (
    <Modal isOpen={Boolean(item)} onClose={onClose} title="Eliminar item">
      {item ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[var(--text)]">
            Vas a eliminar <span className="font-semibold">{item.name}</span>.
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

function toItemPayload(values: ResourceItemFormValues) {
  const metadata = values.metadata.trim();

  return {
    codeKey: values.codeKey.trim() || null,
    description: values.description.trim() || null,
    imageUrl: values.imageUrl.trim() || null,
    metadata: metadata ? JSON.parse(metadata) : null,
    name: values.name.trim(),
    order: values.order,
    value: values.value.trim() || null,
    visible: values.visible,
  };
}

function sortResources(resources: Resource[]) {
  return [...resources].sort((currentResource, nextResource) => {
    if (currentResource.order !== nextResource.order) {
      return currentResource.order - nextResource.order;
    }

    return currentResource.name.localeCompare(nextResource.name, "es");
  });
}

function formatMetadata(metadata: unknown) {
  if (metadata === undefined || metadata === null) {
    return "";
  }

  return JSON.stringify(metadata, null, 2);
}

function validateOptionalJson(value: string): true | string {
  if (!value.trim()) {
    return true;
  }

  try {
    JSON.parse(value);
    return true;
  } catch {
    return "Debe ser JSON valido.";
  }
}

function validateOrder(value: number): true | string {
  if (!Number.isInteger(value) || value < 0 || value > maxOrder) {
    return `Debe ser un entero entre 0 y ${maxOrder}.`;
  }

  return true;
}
