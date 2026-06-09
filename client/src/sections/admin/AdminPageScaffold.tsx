import type { ReactNode } from "react";
import { Heading } from "../../components/ui/Heading";

type AdminPageScaffoldProps = {
  children: ReactNode;
  error?: string | null;
  subtitle: string;
  title: string;
};

/**
 * Base compartida para pantallas del panel.
 * Mantiene una altura acotada para que cada modulo controle su propio scroll.
 */
export function AdminPageScaffold({
  children,
  error,
  subtitle,
  title,
}: AdminPageScaffoldProps) {
  return (
    <section className="flex h-full max-h-full min-h-0 w-full flex-1 flex-col gap-4 overflow-hidden">
      <div className="shrink-0">
        <Heading as="h3" subtitle={subtitle} title={title} />
      </div>

      <div className="shrink-0 border-t border-[var(--border)]" />

      {error ? (
        <p className="shrink-0 rounded-sm border border-[var(--danger)] p-3 text-sm text-[var(--danger)]">
          {error}
        </p>
      ) : null}

      {children}
    </section>
  );
}
