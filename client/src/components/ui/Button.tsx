import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary";

/**
 * Button centraliza las variantes de accion de la plantilla.
 * `primary` es para acciones principales y `secondary` para acciones de apoyo.
 */
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
};

// Las variantes usan tokens globales para adaptarse al tema claro/oscuro.
const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "border-transparent bg-[var(--accent)] text-[var(--accent-contrast)] hover:-translate-y-0.5 active:translate-y-0",
  secondary:
    "border-[var(--border)] bg-[var(--bg-muted)] text-[var(--text)] hover:border-[var(--text)] hover:bg-[var(--bg)] active:bg-[var(--bg-muted)]",
};

export function Button({
  className = "",
  type = "button",
  variant = "primary",
  ...props
}: ButtonProps) {
  return (
    <button
      // Animacion sobria: transicion suave y un pequeno desplazamiento en primary.
      className={`inline-flex h-11 items-center justify-center rounded-sm border px-4 text-sm font-semibold transition duration-200 ease-out focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2 focus:ring-offset-[var(--bg)] disabled:pointer-events-none disabled:opacity-50 ${variantClasses[variant]} ${className}`}
      type={type}
      {...props}
    />
  );
}
