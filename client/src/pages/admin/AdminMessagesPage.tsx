import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { BsPinAngle } from "react-icons/bs";
import {
  FiCalendar,
  FiEye,
  FiEyeOff,
  FiRefreshCw,
  FiTrash2,
} from "react-icons/fi";
import { Button } from "../../components/ui/Button";
import { DateField } from "../../components/ui/DateField";
import { IconButton } from "../../components/ui/IconButton";
import { Modal } from "../../components/ui/Modal";
import { SegmentedControl } from "../../components/ui/SegmentedControl";
import { Separator } from "../../components/ui/Separator";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { AdminPageScaffold } from "../../sections/admin/AdminPageScaffold";
import {
  useContactStore,
  type ContactMessage,
  type ContactMessageFilters,
} from "../../store";

type FilterFormValues = {
  search: string;
  from: string;
  to: string;
  seen: "all" | "read" | "unread";
};

const defaultFilters: FilterFormValues = {
  from: "",
  search: "",
  seen: "all",
  to: "",
};

export function AdminMessagesPage() {
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<ContactMessage | null>(null);
  const adminMessageError = useContactStore((state) => state.adminMessageError);
  const adminMessages = useContactStore((state) => state.adminMessages);
  const deleteAdminMessage = useContactStore(
    (state) => state.deleteAdminMessage,
  );
  const fetchAdminMessages = useContactStore(
    (state) => state.fetchAdminMessages,
  );
  const isAdminMessageLoading = useContactStore(
    (state) => state.isAdminMessageLoading,
  );
  const openAdminMessage = useContactStore((state) => state.openAdminMessage);
  const selectedAdminMessage = useContactStore(
    (state) => state.selectedAdminMessage,
  );
  const toggleAdminMessagePinned = useContactStore(
    (state) => state.toggleAdminMessagePinned,
  );
  const { control, handleSubmit, register, setValue, watch } =
    useForm<FilterFormValues>({
      defaultValues: defaultFilters,
    });
  const selectedSeen = watch("seen");

  useEffect(() => {
    void fetchAdminMessages();
  }, [fetchAdminMessages]);

  const onSubmit = (values: FilterFormValues) => {
    void fetchAdminMessages(toMessageFilters(values));
  };

  const handleApplyDateFilters = () => {
    setIsDateFilterOpen(false);
    void fetchAdminMessages(toMessageFilters(watch()));
  };

  const handleClearDateFilters = () => {
    setValue("from", "");
    setValue("to", "");
    void fetchAdminMessages(toMessageFilters({ ...watch(), from: "", to: "" }));
  };

  const handleSeenChange = (seen: FilterFormValues["seen"]) => {
    setValue("seen", seen);
    void fetchAdminMessages(toMessageFilters({ ...watch(), seen }));
  };

  const handleOpenMessage = (uuid: string) => {
    void openAdminMessage(uuid);
    setIsMessageModalOpen(true);
  };

  const handleDeleteMessage = async () => {
    if (!deleteTarget) {
      return;
    }

    const didDelete = await deleteAdminMessage(deleteTarget.uuid);

    if (didDelete) {
      setDeleteTarget(null);

      if (selectedAdminMessage?.uuid === deleteTarget.uuid) {
        setIsMessageModalOpen(false);
      }
    }
  };

  return (
    <AdminPageScaffold
      error={adminMessageError}
      subtitle="Revisa consultas, filtra por estado y abre mensajes para marcarlos como vistos."
      title="Mensajes"
    >
      <form className="shrink-0 space-y-3" onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-[minmax(0,1fr)_44px] items-end gap-2">
          <TextField
            id="message-search"
            label="Buscar"
            placeholder="Nombre, email o asunto"
            {...register("search")}
          />
          <IconButton
            aria-label="Filtros de fecha"
            icon={<FiCalendar aria-hidden="true" className="size-5" />}
            onClick={() => setIsDateFilterOpen(true)}
            title="Filtros de fecha"
          />
        </div>

        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Button
            className="h-9 gap-2 px-3"
            disabled={isAdminMessageLoading}
            onClick={() => {
              void fetchAdminMessages(toMessageFilters(watch()));
            }}
            type="button"
            variant="secondary"
          >
            <FiRefreshCw
              aria-hidden="true"
              className={
                isAdminMessageLoading ? "size-4 animate-spin" : "size-4"
              }
            />
            Actualizar
          </Button>

          <SegmentedControl
            label="Lectura"
            hideLabel
            options={[
              { label: "Todos", value: "all" },
              {
                ariaLabel: "No leidos",
                label: (
                  <>
                    <FiEyeOff aria-hidden="true" className="size-4 sm:hidden" />
                    <span className="hidden sm:inline">No leidos</span>
                  </>
                ),
                value: "unread",
              },
              {
                ariaLabel: "Leidos",
                label: (
                  <>
                    <FiEye aria-hidden="true" className="size-4 sm:hidden" />
                    <span className="hidden sm:inline">Leidos</span>
                  </>
                ),
                value: "read",
              },
            ]}
            selectedValue={selectedSeen}
            onChange={handleSeenChange}
          />
        </div>
      </form>

      <Modal
        isOpen={isDateFilterOpen}
        onClose={() => setIsDateFilterOpen(false)}
        title="Filtrar por fecha"
      >
        <div className="space-y-4">
          <Controller
            control={control}
            name="from"
            render={({ field }) => (
              <DateField
                id="message-from"
                label="Desde"
                name={field.name}
                onBlur={field.onBlur}
                onChange={field.onChange}
                ref={field.ref}
                value={field.value}
              />
            )}
          />
          <Controller
            control={control}
            name="to"
            render={({ field }) => (
              <DateField
                id="message-to"
                label="Hasta"
                name={field.name}
                onBlur={field.onBlur}
                onChange={field.onChange}
                ref={field.ref}
                value={field.value}
              />
            )}
          />

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button onClick={handleApplyDateFilters} type="button">
              Aplicar
            </Button>
            <Button
              onClick={handleClearDateFilters}
              type="button"
              variant="secondary"
            >
              Limpiar fechas
            </Button>
          </div>
        </div>
      </Modal>

      <div className="min-h-0 w-full flex-1 overflow-hidden">
        <MessageList
          isLoading={isAdminMessageLoading}
          messages={adminMessages}
          onDeleteMessage={setDeleteTarget}
          onOpenMessage={handleOpenMessage}
          onTogglePinned={(uuid) => {
            void toggleAdminMessagePinned(uuid);
          }}
        />
      </div>

      <Modal
        isOpen={isMessageModalOpen}
        onClose={() => setIsMessageModalOpen(false)}
        size="lg"
        title="Mensaje"
      >
        <MessageDetail message={selectedAdminMessage} />
      </Modal>

      <ConfirmDeleteMessageModal
        deleteTarget={deleteTarget}
        isLoading={isAdminMessageLoading}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteMessage}
      />
    </AdminPageScaffold>
  );
}

function toMessageFilters(values: FilterFormValues): ContactMessageFilters {
  return {
    from: values.from || undefined,
    search: values.search || undefined,
    seen: getSeenFilter(values.seen),
    to: values.to || undefined,
  };
}

function getSeenFilter(value: FilterFormValues["seen"]): boolean | undefined {
  if (value === "read") {
    return true;
  }

  if (value === "unread") {
    return false;
  }

  return undefined;
}

type MessageListProps = {
  isLoading: boolean;
  messages: ContactMessage[];
  onDeleteMessage: (message: ContactMessage) => void;
  onOpenMessage: (uuid: string) => void;
  onTogglePinned: (uuid: string) => void;
};

function MessageList({
  isLoading,
  messages,
  onDeleteMessage,
  onOpenMessage,
  onTogglePinned,
}: MessageListProps) {
  if (isLoading && !messages.length) {
    return (
      <div className="flex h-full min-h-0 w-full items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-8 text-[var(--text-muted)]">
        <Spinner size="big" />
      </div>
    );
  }

  if (!messages.length) {
    return (
      <div className="h-full min-h-0 w-full rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-6 text-sm text-[var(--text-muted)]">
        No hay mensajes para los filtros seleccionados.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)]">
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {messages.map((message) => (
          <div
            className="flex w-full flex-col gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 transition hover:-translate-y-0.5 hover:border-[var(--text)] sm:flex-row sm:items-center sm:p-4"
            key={message.uuid}
          >
            <button
              className="w-full min-w-0 flex-1 text-left"
              onClick={() => onOpenMessage(message.uuid)}
              type="button"
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <div className="min-w-0">
                  <p
                    className={`text-sm ${message.seen ? "font-medium" : "font-semibold"} text-[var(--text)]`}
                  >
                    {message.name}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-[var(--text)]">
                    {message.reason}
                  </p>
                </div>
                <time
                  className="shrink-0 text-xs text-[var(--text-muted)] sm:text-right"
                  dateTime={message.createdAt}
                >
                  {formatMessageDate(message.createdAt)}
                </time>
              </div>
            </button>

            <div className="flex self-end shrink-0 gap-2 sm:self-center">
              <IconButton
                aria-label={
                  message.pinned ? "Desfijar mensaje" : "Fijar mensaje"
                }
                icon={<BsPinAngle aria-hidden="true" className="size-4" />}
                onClick={() => onTogglePinned(message.uuid)}
                shape="circle"
                title={message.pinned ? "Desfijar mensaje" : "Fijar mensaje"}
                variant={message.pinned ? "primary" : "secondary"}
              />
              <IconButton
                aria-label="Eliminar mensaje"
                icon={<FiTrash2 aria-hidden="true" className="size-4" />}
                onClick={() => onDeleteMessage(message)}
                shape="circle"
                title="Eliminar mensaje"
                variant="secondary"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

type ConfirmDeleteMessageModalProps = {
  deleteTarget: ContactMessage | null;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function ConfirmDeleteMessageModal({
  deleteTarget,
  isLoading,
  onClose,
  onConfirm,
}: ConfirmDeleteMessageModalProps) {
  return (
    <Modal
      isOpen={Boolean(deleteTarget)}
      onClose={onClose}
      title="Eliminar mensaje"
    >
      {deleteTarget ? (
        <div className="space-y-4">
          <p className="text-sm leading-6 text-[var(--text)]">
            Vas a eliminar el mensaje de{" "}
            <span className="font-semibold">{deleteTarget.name}</span>. Esta
            accion no se puede deshacer.
          </p>

          <Separator />

          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button disabled={isLoading} onClick={onConfirm} type="button">
              {isLoading ? <Spinner size="small" /> : "Eliminar"}
            </Button>
            <Button
              disabled={isLoading}
              onClick={onClose}
              type="button"
              variant="secondary"
            >
              Cancelar
            </Button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function MessageStatus({ message }: { message: ContactMessage }) {
  return (
    <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
      {message.pinned ? (
        <span className="text-[var(--warning)]">Fijado</span>
      ) : null}
      <span
        className={
          message.seen
            ? "text-[var(--text-muted)]"
            : "font-semibold text-[var(--accent)]"
        }
      >
        {message.seen ? "Leido" : "No leido"}
      </span>
    </span>
  );
}

function MessageDetail({ message }: { message: ContactMessage | null }) {
  if (!message) {
    return (
      <div className="flex min-h-40 items-center justify-center rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-8 text-center text-sm text-[var(--text-muted)]">
        Selecciona un mensaje para verlo completo.
      </div>
    );
  }

  return (
    <article>
      <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-4 text-sm text-[var(--text-muted)]">
        <MessageStatus message={message} />
        <time dateTime={message.createdAt}>
          {formatMessageDateTime(message.createdAt)}
        </time>
      </div>

      <div className="border-b border-[var(--border)] py-4">
        <p className="text-sm text-[var(--text-muted)]">De</p>
        <h4 className="mt-1 text-xl font-semibold text-[var(--text)]">
          {message.name}
        </h4>
        <a
          className="mt-1 block text-sm text-[var(--text-muted)]"
          href={`mailto:${message.mail}`}
        >
          {message.mail}
        </a>
      </div>

      <div className="border-b border-[var(--border)] py-4">
        <p className="text-sm text-[var(--text-muted)]">Asunto</p>
        <h5 className="mt-1 text-lg font-semibold text-[var(--text)]">
          {message.reason}
        </h5>
      </div>

      <div className="pt-4">
        <p className="whitespace-pre-wrap text-sm leading-6 text-[var(--text)]">
          {message.context}
        </p>
      </div>
    </article>
  );
}

function formatMessageDate(value: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(value));
}

function formatMessageDateTime(value: string): string {
  return new Intl.DateTimeFormat("es-AR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}
