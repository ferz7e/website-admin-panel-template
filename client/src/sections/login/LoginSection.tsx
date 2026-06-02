import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/Button";
import { Container } from "../../components/ui/Container";
import { Heading } from "../../components/ui/Heading";
import { Spinner } from "../../components/ui/Spinner";
import { TextField } from "../../components/ui/TextField";
import { useAppStore } from "../../store";

type LoginFormValues = {
  username: string;
  password: string;
};

export function LoginSection() {
  const navigate = useNavigate();
  const isAuthLoading = useAppStore((state) => state.isAuthLoading);
  const login = useAppStore((state) => state.login);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    const didLogin = await login({
      user: values.username,
      password: values.password,
    });

    if (didLogin) {
      navigate("/admin");
    }
  };

  const isLoading = isSubmitting || isAuthLoading;

  return (
    <main className="flex min-h-svh items-center bg-[var(--bg)] py-6 text-[var(--text)]">
      <Container className="flex justify-center">
        <section className="w-full max-w-sm">
          <Heading
            align="center"
            as="h3"
            subtitle="Ingresa para gestionar el contenido de tu web."
            title="Iniciar sesion"
          />

          <form
            className="mt-8 rounded-md border border-[var(--border)] bg-[var(--bg-muted)] p-4 sm:p-8"
            onSubmit={handleSubmit(onSubmit)}
            noValidate
          >
            <div className="space-y-4">
              <TextField
                id="username"
                label="Usuario"
                autoComplete="username"
                error={errors.username?.message}
                {...register("username", {
                  required: "El usuario es obligatorio.",
                  minLength: {
                    value: 3,
                    message: "El usuario debe tener al menos 3 caracteres.",
                  },
                })}
              />

              <TextField
                id="password"
                label="Contrasena"
                type="password"
                autoComplete="current-password"
                error={errors.password?.message}
                {...register("password", {
                  required: "La contrasena es obligatoria.",
                  minLength: {
                    value: 6,
                    message: "La contrasena debe tener al menos 6 caracteres.",
                  },
                })}
              />
            </div>

            <Button className="mt-6 w-full" disabled={isLoading} type="submit">
              {isLoading ? <Spinner size="small" /> : "Ingresar"}
            </Button>
          </form>
        </section>
      </Container>
    </main>
  );
}
