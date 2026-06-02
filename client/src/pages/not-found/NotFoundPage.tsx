import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Container } from "../../components/ui/Container";
import { Heading } from "../../components/ui/Heading";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <main className="flex min-h-svh items-center bg-[var(--bg)] py-8 text-[var(--text)]">
      <Container className="flex justify-center">
        <section className="w-full max-w-lg rounded-sm border border-[var(--border)] bg-[var(--bg-muted)] p-6 text-center">
          <p className="mb-4 text-sm font-semibold text-[var(--text-muted)]">
            404
          </p>
          <Heading
            align="center"
            as="h3"
            subtitle="La pagina no esta disponible o fue ocultada."
            title="Pagina no encontrada"
          />

          <div className="mt-6 flex justify-center">
            <Button onClick={() => navigate("/")}>Volver al inicio</Button>
          </div>
        </section>
      </Container>
    </main>
  );
}
