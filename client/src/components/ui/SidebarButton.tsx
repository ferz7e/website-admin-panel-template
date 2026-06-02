import { NavLink } from "react-router-dom";

type SidebarButtonProps = {
  label: string;
  onClick?: () => void;
  to: string;
};

/**
 * SidebarButton representa una accion de navegacion dentro del dashboard.
 * Usa NavLink para detectar la ruta activa y aplicar contraste automaticamente.
 */
export function SidebarButton({ label, onClick, to }: SidebarButtonProps) {
  return (
    <NavLink
      className={({ isActive }) =>
        `block w-full rounded-md border px-4 py-2 text-sm font-medium transition ${
          isActive
            ? ""
            : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--text)]"
        }`
      }
      onClick={onClick}
      style={({ isActive }) =>
        isActive
          ? {
              background: "var(--accent)",
              borderColor: "var(--accent)",
              color: "var(--text-inverse)",
            }
          : undefined
      }
      to={to}
    >
      {label}
    </NavLink>
  );
}
