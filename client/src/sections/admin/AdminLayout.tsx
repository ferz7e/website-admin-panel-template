import { useEffect, useState } from "react";
import { FiMenu, FiX } from "react-icons/fi";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Container } from "../../components/ui/Container";
import { IconButton } from "../../components/ui/IconButton";
import { SidebarButton } from "../../components/ui/SidebarButton";
import { Spinner } from "../../components/ui/Spinner";
import { useAppStore } from "../../store";

const sidebarItems = [
  {
    label: "Mensajes",
    to: "/admin/messages",
  },
  {
    label: "Estructura",
    to: "/admin/structure",
  },
  {
    label: "Administradores",
    to: "/admin/admins",
  },
  {
    label: "Recursos",
    to: "/admin/resources",
  },
];

export function AdminLayout() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isLogoutLoading = useAppStore((state) => state.isLogoutLoading);
  const logout = useAppStore((state) => state.logout);

  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isSidebarOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsSidebarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSidebarOpen]);

  const handleLogout = async () => {
    const didLogout = await logout();

    if (didLogout) {
      setIsSidebarOpen(false);
      navigate("/login");
    }
  };

  return (
    <main className="admin-panel h-[100svh] min-h-[100svh] max-h-[100svh] overflow-hidden overscroll-contain bg-[var(--bg)] text-[var(--text)]">
      <Container className="flex h-full min-h-0 max-w-none flex-col gap-3 overflow-hidden p-3 sm:p-4 md:grid md:grid-cols-[240px_minmax(0,1fr)] md:gap-4">
        <header className="flex shrink-0 items-center justify-between rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-3 md:hidden">
          <p className="text-sm font-semibold text-[var(--text)]">
            Administrador
          </p>
          <IconButton
            aria-label="Abrir menu"
            icon={<FiMenu aria-hidden="true" className="size-5" />}
            onClick={() => setIsSidebarOpen(true)}
            shape="circle"
            variant="secondary"
          />
        </header>

        <AdminSidebar
          className="hidden md:flex"
          isLogoutLoading={isLogoutLoading}
          onLogout={handleLogout}
        />

        <MobileSidebarDrawer
          isLogoutLoading={isLogoutLoading}
          isOpen={isSidebarOpen}
          onClose={() => setIsSidebarOpen(false)}
          onLogout={handleLogout}
        />

        <section className="flex h-full min-h-0 flex-1 flex-col overflow-hidden rounded-sm border border-[var(--border)] bg-[var(--bg)] p-3 sm:p-4">
          <Outlet />
        </section>
      </Container>
    </main>
  );
}

type AdminSidebarProps = {
  className?: string;
  isLogoutLoading: boolean;
  onClose?: () => void;
  onLogout: () => void;
};

function AdminSidebar({
  className = "",
  isLogoutLoading,
  onClose,
  onLogout,
}: AdminSidebarProps) {
  return (
    <aside
      className={`h-full min-h-0 flex-col overflow-hidden overscroll-contain rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-4 ${className}`}
    >
      <div className="flex shrink-0 items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--text)]">
          Administrador
        </p>
        {onClose ? (
          <IconButton
            aria-label="Cerrar menu"
            icon={<FiX aria-hidden="true" className="size-5" />}
            onClick={onClose}
            shape="circle"
            variant="secondary"
          />
        ) : null}
      </div>

      <div className="mt-4 shrink-0 border-t border-[var(--border)]" />

      <nav className="mt-4 flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
        {sidebarItems.map((item) => (
          <SidebarButton
            key={item.to}
            label={item.label}
            onClick={onClose}
            to={item.to}
          />
        ))}
      </nav>

      <div className="shrink-0 pt-8">
        <Button
          className="w-full"
          disabled={isLogoutLoading}
          onClick={onLogout}
          variant="primary"
        >
          {isLogoutLoading ? <Spinner size="small" /> : "Cerrar sesion"}
        </Button>
      </div>
    </aside>
  );
}

type MobileSidebarDrawerProps = {
  isLogoutLoading: boolean;
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
};

function MobileSidebarDrawer({
  isLogoutLoading,
  isOpen,
  onClose,
  onLogout,
}: MobileSidebarDrawerProps) {
  return (
    <div
      aria-hidden={!isOpen}
      className={`fixed inset-0 z-50 h-[100svh] overflow-hidden overscroll-contain md:hidden ${isOpen ? "visible" : "invisible pointer-events-none"}`}
    >
      <button
        aria-label="Cerrar menu"
        className={`absolute inset-0 bg-black/40 transition-opacity duration-200 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
        type="button"
      />

      <AdminSidebar
        className={`absolute right-0 top-0 flex h-[100svh] max-h-[100svh] w-[min(20rem,calc(100%-1rem))] rounded-none border-y-0 border-r-0 shadow-sm transition-transform duration-200 ease-out ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        isLogoutLoading={isLogoutLoading}
        onClose={onClose}
        onLogout={onLogout}
      />
    </div>
  );
}
