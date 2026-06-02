import type { HTMLAttributes, ReactNode } from "react";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
};

/**
 * Container es el wrapper base para contenido de pagina.
 *
 * Responsabilidades:
 * - Centrar el contenido con `mx-auto`.
 * - Mantener el ancho fluido con `w-full`.
 * - Aplicar padding lateral/base consistente con `p-4`.
 * - Limitar el ancho maximo segun breakpoint para mejorar lectura y layout.
 *
 * Usar `className` para sumar layout puntual sin duplicar la escala responsive.
 */
export function Container({
  children,
  className = "",
  ...props
}: ContainerProps) {
  return (
    <div
      className={`mx-auto w-full max-w-sm p-4 sm:max-w-xl md:max-w-3xl lg:max-w-5xl xl:max-w-6xl 2xl:max-w-7xl ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
