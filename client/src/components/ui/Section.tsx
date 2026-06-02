import type { HTMLAttributes, ReactNode } from "react";
import { Container } from "./Container";

type SectionProps = HTMLAttributes<HTMLElement> & {
  children?: ReactNode;
  containerClassName?: string;
};

/**
 * Section es la base para bloques completos de pagina.
 *
 * Siempre usa Container internamente para mantener ancho y padding consistentes.
 * Si no recibe `children`, muestra un mensaje por defecto para secciones aun no
 * desarrolladas.
 */
export function Section({
  children,
  className = "",
  containerClassName = "",
  ...props
}: SectionProps) {
  return (
    <section className={`py-12 ${className}`} {...props}>
      <Container className={containerClassName}>
        {children ?? (
          <p className="text-sm text-[var(--text-muted)]">
            Seccion no disponible.
          </p>
        )}
      </Container>
    </section>
  );
}
