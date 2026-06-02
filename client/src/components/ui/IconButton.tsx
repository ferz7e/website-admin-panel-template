import type { ButtonHTMLAttributes, ReactNode } from "react";

type IconButtonVariant = "primary" | "secondary";
type IconButtonShape = "rounded" | "circle";

type IconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> & {
  "aria-label": string;
  icon: ReactNode;
  shape?: IconButtonShape;
  variant?: IconButtonVariant;
};

const variantClasses: Record<IconButtonVariant, string> = {
  primary:
    "border-transparent bg-[var(--accent)] text-[var(--accent-contrast)] hover:-translate-y-0.5 active:translate-y-0",
  secondary:
    "border-[var(--border)] bg-[var(--bg-muted)] text-[var(--text)] hover:border-[var(--text)] hover:bg-[var(--bg)] active:bg-[var(--bg-muted)]",
};

const shapeClasses: Record<IconButtonShape, string> = {
  circle: "size-9 rounded-full",
  rounded: "size-11 rounded-sm",
};

/**
 * IconButton centraliza botones compactos que ejecutan acciones con un icono.
 * Mantiene las mismas variantes visuales que Button.
 */
export function IconButton({
  className = "",
  icon,
  shape = "rounded",
  title,
  type = "button",
  variant = "primary",
  ...props
}: IconButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center border text-sm font-semibold transition duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 ${shapeClasses[shape]} ${variantClasses[variant]} ${className}`}
      title={title ?? props["aria-label"]}
      type={type}
      {...props}
    >
      {icon}
    </button>
  );
}
