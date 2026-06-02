import { AdminPageScaffold } from "../../sections/admin/AdminPageScaffold";

export function AdminResourcesPage() {
  return (
    <AdminPageScaffold
      subtitle="Gestiona archivos y recursos reutilizables de la plantilla."
      title="Recursos"
    >
      <div className="rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-4 text-sm text-[var(--text-muted)]">
        Este modulo queda reservado para la gestion de recursos.
      </div>
    </AdminPageScaffold>
  );
}
