import type { HTMLAttributes, ReactNode } from "react";

type HeadingTag = "h1" | "h2" | "h3";
type HeadingAlign = "left" | "center" | "right";

/**
 * Heading renderiza un titulo semantico con un subtitulo opcional.
 * Usar `as` para elegir el nivel del titulo y `align` para controlar la alineacion.
 */
type HeadingProps = HTMLAttributes<HTMLHeadingElement> & {
  as?: HeadingTag;
  align?: HeadingAlign;
  /** Contenido de titulo alternativo cuando no se usa `title`. */
  children?: ReactNode;
  /** Texto de apoyo opcional que se muestra debajo del titulo. */
  subtitle?: ReactNode;
  /** Contenido principal del titulo. Preferir esta prop para nuevos usos. */
  title?: ReactNode;
};

// Escala tipografica responsive para cada nivel semantico soportado.
const sizeClasses: Record<HeadingTag, string> = {
  h1: "text-4xl sm:text-5xl lg:text-6xl",
  h2: "text-3xl sm:text-4xl lg:text-5xl",
  h3: "text-2xl sm:text-3xl lg:text-4xl",
};

// La alineacion se aplica al contenedor para coordinar titulo y subtitulo.
const alignClasses: Record<HeadingAlign, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

export function Heading({
  align = "left",
  as: Tag = "h2",
  children,
  className = "",
  subtitle,
  title,
  ...props
}: HeadingProps) {
  // `title` es la API preferida; `children` queda disponible para usos simples.
  const content = title ?? children;

  return (
    <div className={alignClasses[align]}>
      <Tag
        className={`font-semibold leading-tight tracking-normal text-[var(--text)] ${sizeClasses[Tag]} ${className}`}
        {...props}
      >
        {content}
      </Tag>
      {subtitle ? (
        <p className="mt-3 text-base leading-7 text-[var(--text-muted)] sm:text-lg">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
