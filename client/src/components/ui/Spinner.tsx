type SpinnerSize = "big" | "small";

type SpinnerProps = {
  size?: SpinnerSize;
};

const sizeClasses: Record<SpinnerSize, string> = {
  big: "size-8",
  small: "size-4",
};

/**
 * Spinner muestra una carga circular simple y reutilizable.
 *
 * Usar `size="small"` dentro de botones o controles compactos.
 * Usar `size="big"` para estados de carga de pantalla o secciones completas.
 *
 * El color se toma de `currentColor`, por eso hereda el color del contenedor.
 */
export function Spinner({ size = "small" }: SpinnerProps) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${sizeClasses[size]}`}
    />
  );
}
