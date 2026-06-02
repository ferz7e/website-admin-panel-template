import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { Button } from "../../components/ui/Button";
import { IconButton } from "../../components/ui/IconButton";
import { Modal } from "../../components/ui/Modal";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { AdminPageScaffold } from "../../sections/admin/AdminPageScaffold";
import {
  useAdminStore,
  useAppStore,
  type AdminAccount,
  type CreateAdminPayload,
} from "../../store";

type CreateAdminFormValues = {
  password: string;
  superuserPassword: string;
  user: string;
};

type DeleteAdminFormValues = {
  superuserPassword: string;
};

export function AdminsPage() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminAccount | null>(null);
  const adminError = useAdminStore((state) => state.adminError);
  const admins = useAdminStore((state) => state.admins);
  const createAdmin = useAdminStore((state) => state.createAdmin);
  const deleteAdmin = useAdminStore((state) => state.deleteAdmin);
  const fetchAdmins = useAdminStore((state) => state.fetchAdmins);
  const isAdminLoading = useAdminStore((state) => state.isAdminLoading);
  const isAdminMutating = useAdminStore((state) => state.isAdminMutating);
  const currentUser = useAppStore((state) => state.user);

  useEffect(() => {
    void fetchAdmins();
  }, [fetchAdmins]);

  const handleCreateAdmin = async (payload: CreateAdminPayload) => {
    const didCreate = await createAdmin(payload);

    if (didCreate) {
      setIsCreateModalOpen(false);
    }

    return didCreate;
  };

  const handleDeleteAdmin = async (superuserPassword: string) => {
    if (!deleteTarget) {
      return false;
    }

    const didDelete = await deleteAdmin({
      superuserPassword,
      uuid: deleteTarget.uuid,
    });

    if (didDelete) {
      setDeleteTarget(null);
    }

    return didDelete;
  };

  return (
    <AdminPageScaffold
      error={adminError}
      subtitle="Gestiona quienes pueden acceder al panel de administracion."
      title="Administradores"
    >
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg-muted)]">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--border)] p-3">
          <h4 className="text-sm font-semibold text-[var(--text)]">
            Administradores
          </h4>
          <Button
            className="h-9 gap-2 px-3"
            disabled={isAdminMutating}
            onClick={() => setIsCreateModalOpen(true)}
          >
            <FiPlus aria-hidden="true" className="size-4" />
            Agregar
          </Button>
        </div>

        <AdminUserList
          currentUserUuid={currentUser?.uuid ?? null}
          admins={admins}
          isLoading={isAdminLoading}
          isMutating={isAdminMutating}
          onDelete={setDeleteTarget}
        />
      </div>

      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Agregar administrador"
      >
        <CreateAdminForm
          isSubmitting={isAdminMutating}
          onSubmit={handleCreateAdmin}
        />
      </Modal>

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Eliminar administrador"
      >
        {deleteTarget ? (
          <DeleteAdminForm
            admin={deleteTarget}
            isSubmitting={isAdminMutating}
            onSubmit={handleDeleteAdmin}
          />
        ) : null}
      </Modal>
    </AdminPageScaffold>
  );
}

type AdminUserListProps = {
  admins: AdminAccount[];
  currentUserUuid: string | null;
  isLoading: boolean;
  isMutating: boolean;
  onDelete: (admin: AdminAccount) => void;
};

function AdminUserList({
  admins,
  currentUserUuid,
  isLoading,
  isMutating,
  onDelete,
}: AdminUserListProps) {
  if (isLoading && !admins.length) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-8 text-[var(--text-muted)]">
        <Spinner size="big" />
      </div>
    );
  }

  if (!admins.length) {
    return (
      <div className="min-h-0 flex-1 p-3">
        <div className="rounded-sm border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-muted)]">
          No hay administradores creados.
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto p-3">
      <div className="space-y-3">
        {admins.map((admin) => {
          const isCurrentUser = admin.uuid === currentUserUuid;

          return (
            <div
              className="flex w-full flex-col gap-3 rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 sm:flex-row sm:items-center"
              key={admin.uuid}
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[var(--text)]">
                  {admin.user}
                </p>
                <p className="mt-2 truncate text-xs text-[var(--text-muted)]">
                  {admin.uuid}
                </p>
              </div>

              <div className="flex shrink-0 items-center justify-end gap-2 border-t border-[var(--border)] pt-3 sm:border-l sm:border-t-0 sm:pl-2 sm:pt-0">
                {isCurrentUser ? <CurrentUserBadge /> : null}
                <IconButton
                  aria-label={`Eliminar administrador ${admin.user}`}
                  disabled={isMutating || isCurrentUser}
                  icon={<FiTrash2 aria-hidden="true" className="size-4" />}
                  onClick={() => onDelete(admin)}
                  shape="circle"
                  title={
                    isCurrentUser
                      ? "No puedes eliminar tu usuario activo"
                      : undefined
                  }
                  variant="secondary"
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CurrentUserBadge() {
  return (
    <span className="shrink-0 rounded-full bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-contrast)]">
      Actual
    </span>
  );
}

type CreateAdminFormProps = {
  isSubmitting: boolean;
  onSubmit: (payload: CreateAdminPayload) => Promise<boolean>;
};

function CreateAdminForm({ isSubmitting, onSubmit }: CreateAdminFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<CreateAdminFormValues>({
    defaultValues: {
      password: "",
      superuserPassword: "",
      user: "",
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        const didCreate = await onSubmit(values);

        if (didCreate) {
          reset({
            password: "",
            superuserPassword: "",
            user: "",
          });
        }
      })}
    >
      <TextField
        autoComplete="username"
        error={errors.user?.message}
        id="admin-user"
        label="Usuario"
        {...register("user", {
          maxLength: { message: "No puede superar 80 caracteres.", value: 80 },
          required: "El usuario es obligatorio.",
        })}
      />
      <TextField
        autoComplete="new-password"
        error={errors.password?.message}
        id="admin-password"
        label="Password"
        type="password"
        {...register("password", {
          minLength: {
            message: "La password debe tener al menos 8 caracteres.",
            value: 8,
          },
          required: "La password es obligatoria.",
        })}
      />
      <TextField
        autoComplete="off"
        error={errors.superuserPassword?.message}
        id="admin-superuser-password"
        label="Password de superusuario"
        type="password"
        {...register("superuserPassword", {
          required: "La password de superusuario es obligatoria.",
        })}
      />

      <div className="flex justify-end">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner size="small" /> : "Crear administrador"}
        </Button>
      </div>
    </form>
  );
}

type DeleteAdminFormProps = {
  admin: AdminAccount;
  isSubmitting: boolean;
  onSubmit: (superuserPassword: string) => Promise<boolean>;
};

function DeleteAdminForm({
  admin,
  isSubmitting,
  onSubmit,
}: DeleteAdminFormProps) {
  const {
    formState: { errors },
    handleSubmit,
    register,
    reset,
  } = useForm<DeleteAdminFormValues>({
    defaultValues: {
      superuserPassword: "",
    },
  });

  return (
    <form
      className="space-y-4"
      onSubmit={handleSubmit(async (values) => {
        const didDelete = await onSubmit(values.superuserPassword);

        if (didDelete) {
          reset({ superuserPassword: "" });
        }
      })}
    >
      <p className="text-sm leading-6 text-[var(--text)]">
        Vas a eliminar <span className="font-semibold">{admin.user}</span>.
      </p>
      <TextField
        autoComplete="off"
        error={errors.superuserPassword?.message}
        id="delete-admin-superuser-password"
        label="Password de superusuario"
        type="password"
        {...register("superuserPassword", {
          required: "La password de superusuario es obligatoria.",
        })}
      />

      <div className="flex justify-end">
        <Button disabled={isSubmitting} type="submit">
          {isSubmitting ? <Spinner size="small" /> : "Eliminar"}
        </Button>
      </div>
    </form>
  );
}
