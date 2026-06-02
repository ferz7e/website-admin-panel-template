import { useForm } from "react-hook-form";
import { Button } from "../../components/ui/Button";
import { Container } from "../../components/ui/Container";
import { Heading } from "../../components/ui/Heading";
import { Spinner } from "../../components/ui/Spinner";
import { TextArea } from "../../components/ui/TextArea";
import { TextField } from "../../components/ui/TextField";
import { useContactStore } from "../../store";

type ContactFormValues = {
  name: string;
  mail: string;
  reason: string;
  context: string;
};

export function ContactSection() {
  const isContactSubmitting = useContactStore(
    (state) => state.isContactSubmitting,
  );
  const sendContactMessage = useContactStore(
    (state) => state.sendContactMessage,
  );
  const {
    formState: { errors, isSubmitting },
    handleSubmit,
    register,
    reset,
  } = useForm<ContactFormValues>({
    defaultValues: {
      context: "",
      mail: "",
      name: "",
      reason: "",
    },
  });

  const onSubmit = async (values: ContactFormValues) => {
    const didSendMessage = await sendContactMessage(values);

    if (didSendMessage) {
      reset();
    }
  };

  const isLoading = isSubmitting || isContactSubmitting;

  return (
    <section className="min-h-svh bg-[var(--bg)] py-4 text-[var(--text)] sm:h-svh sm:overflow-hidden">
      <Container className="flex min-h-[calc(100svh-2rem)] max-w-6xl sm:h-full">
        <section className="flex min-h-0 flex-1 items-center rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] p-3 sm:p-8">
          <form
            className="w-full max-w-xl rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-8"
            noValidate
            onSubmit={handleSubmit(onSubmit)}
          >
            <Heading
              align="center"
              as="h3"
              subtitle="Envianos tu consulta y la vamos a revisar desde el panel de administracion."
              title="Contacto"
            />

            <div className="mt-8">
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  autoComplete="name"
                  error={errors.name?.message}
                  id="name"
                  label="Nombre"
                  {...register("name", {
                    required: "El nombre es obligatorio.",
                    minLength: {
                      message: "El nombre debe tener al menos 2 caracteres.",
                      value: 2,
                    },
                    maxLength: {
                      message: "El nombre no puede superar 120 caracteres.",
                      value: 120,
                    },
                  })}
                />

                <TextField
                  autoComplete="email"
                  error={errors.mail?.message}
                  id="mail"
                  label="Email"
                  type="email"
                  {...register("mail", {
                    pattern: {
                      message: "Ingresa un email valido.",
                      value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    },
                    maxLength: {
                      message: "El email no puede superar 254 caracteres.",
                      value: 254,
                    },
                    required: "El email es obligatorio.",
                  })}
                />
              </div>

              <div className="mt-4">
                <TextField
                  error={errors.reason?.message}
                  id="reason"
                  label="Asunto"
                  {...register("reason", {
                    required: "El asunto es obligatorio.",
                    minLength: {
                      message: "El asunto debe tener al menos 3 caracteres.",
                      value: 3,
                    },
                    maxLength: {
                      message: "El asunto no puede superar 160 caracteres.",
                      value: 160,
                    },
                  })}
                />
              </div>

              <div className="mt-4">
                <TextArea
                  error={errors.context?.message}
                  id="context"
                  label="Mensaje"
                  {...register("context", {
                    required: "El mensaje es obligatorio.",
                    minLength: {
                      message: "El mensaje debe tener al menos 10 caracteres.",
                      value: 10,
                    },
                    maxLength: {
                      message: "El mensaje no puede superar 5000 caracteres.",
                      value: 5000,
                    },
                  })}
                />
              </div>

              <div className="mt-6 flex justify-center">
                <Button
                  className="w-full sm:w-auto"
                  disabled={isLoading}
                  type="submit"
                >
                  {isLoading ? <Spinner size="small" /> : "Enviar mensaje"}
                </Button>
              </div>
            </div>
          </form>
        </section>
      </Container>
    </section>
  );
}
