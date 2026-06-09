import { useEffect, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Spinner } from "../components/ui/Spinner";
import { useAppStore } from "../store";
import { unauthorizedSessionEvent } from "../store/apiClient";

type AppBootstrapProps = {
  children: ReactNode;
  redirectAuthenticated?: boolean;
  requireAuth?: boolean;
};

/**
 * AppBootstrap ejecuta la carga inicial del frontend.
 *
 * Las rutas privadas validan siempre la sesion contra `/api/auth/me` antes de
 * renderizar el panel. Las rutas publicas cargan la estructura del sitio.
 */
export function AppBootstrap({
  children,
  redirectAuthenticated = false,
  requireAuth = false,
}: AppBootstrapProps) {
  const [isReady, setIsReady] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const bootstrapApp = useAppStore((state) => state.bootstrapApp);
  const recoverSession = useAppStore((state) => state.recoverSession);

  useEffect(() => {
    if (!requireAuth) {
      return;
    }

    const handleUnauthorizedSession = () => {
      navigate("/login", { replace: true });
    };

    window.addEventListener(
      unauthorizedSessionEvent,
      handleUnauthorizedSession,
    );

    return () => {
      window.removeEventListener(
        unauthorizedSessionEvent,
        handleUnauthorizedSession,
      );
    };
  }, [navigate, requireAuth]);

  useEffect(() => {
    let isCancelled = false;

    setIsReady(false);

    const runBootstrap = async () => {
      if (requireAuth) {
        const hasSession = await recoverSession();

        if (isCancelled) {
          return;
        }

        if (!hasSession) {
          navigate("/login", { replace: true });
          return;
        }

        setIsReady(true);
        return;
      }

      if (redirectAuthenticated) {
        const hasSession = await recoverSession();

        if (isCancelled) {
          return;
        }

        if (hasSession) {
          navigate("/admin", { replace: true });
          return;
        }

        setIsReady(true);
        return;
      }

      await bootstrapApp();

      if (isCancelled) {
        return;
      }

      setIsReady(true);
    };

    void runBootstrap();

    return () => {
      isCancelled = true;
    };
  }, [
    bootstrapApp,
    location.pathname,
    navigate,
    recoverSession,
    redirectAuthenticated,
    requireAuth,
  ]);

  useEffect(() => {
    if (!isReady) {
      return;
    }

    void removeInitialLoader();
  }, [isReady]);

  if (!isReady) {
    return <BootstrapFallback />;
  }

  return children;
}

async function removeInitialLoader() {
  if ("fonts" in document) {
    await document.fonts.ready.catch(() => undefined);
  }

  document.getElementById("initial-loader")?.remove();
}

function BootstrapFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--bg)] text-[var(--text-muted)]">
      <Spinner size="big" />
    </main>
  );
}
