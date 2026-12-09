import { useEffect, useRef, useState, type MouseEvent } from "react";
import { mockAuth } from "../features/auth/model/mockAuth";
import { realAuth, type AuthClient } from "../features/auth/model/realAuth";
import { isDemo, isProdMock } from "../features/dashboard/api/sources/dataSource";
import { AppRoutes } from "./router/AppRoutes";
import { useSession } from "../features/auth/model/useSession";
import { PublicHeader } from "../shared/layout/PublicHeader";
import { PublicFooter } from "../shared/layout/PublicFooter";
import { AUTHENTICATED_LAYOUT_PATHS, isClientRoute, PUBLIC_LAYOUT_PATHS, ROUTES } from "../shared/navigation/routes";
import { isLocalMock } from "../shared/api/runtime";
import { resetLocalMock, resetLocalMockSession } from "../shared/api/localMock";

export function App() {
  const auth: AuthClient = isDemo ? mockAuth : realAuth;
  const [path, setPath] = useState(window.location.pathname);
  const previousPath = useRef<string | null>(null);
  const { session, ready: authReady, logout: logoutSession } = useSession(auth, isDemo);
  const publicLayout = PUBLIC_LAYOUT_PATHS.has(path) || path.startsWith(`${ROUTES.news}/`);
  const headingReady = path === "/" || publicLayout || authReady;
  const sharedNavigation = publicLayout || AUTHENTICATED_LAYOUT_PATHS.has(path) || (path === ROUTES.login && !!session);
  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  useEffect(() => {
    document.title =
      path === "/mapa"
        ? "Mapa | NSS — UENF"
        : path === "/epidemiologia-animal"
          ? "Painel epidemiológico animal | NSS — UENF"
        : path === "/login"
          ? "Login | NSS — UENF"
        : path === "/admin/usuarios"
          ? "Usuários | NSS — UENF"
        : path === "/uploads-municipais"
          ? "Envios municipais | NSS — UENF"
        : path === "/notificacoes-animais"
          ? "Notificação animal | NSS — UENF"
        : path === "/sobre"
          ? "Sobre o NSS | NSS — UENF"
        : path === "/noticias"
          ? "Notícias | NSS — UENF"
        : path === "/boletins"
          ? "Boletins | NSS — UENF"
        : path === "/privacidade"
          ? "Privacidade | NSS — UENF"
        : path === "/termos"
          ? "Termos de uso | NSS — UENF"
        : path === "/aceitar-convite"
          ? "Aceitar convite | NSS — UENF"
        : path === "/buscar"
          ? "Buscar | NSS — UENF"
        : "NSS — Núcleo de Situação de Saúde";
    if (headingReady && previousPath.current !== path) {
      const shouldFocusHeading = previousPath.current !== null || path !== "/";
      previousPath.current = path;
      if (!shouldFocusHeading) return;
      document.querySelector("h1")?.setAttribute("tabindex", "-1");
      document.querySelector("h1")?.focus();
    }
  }, [path, headingReady, session]);
  function followLink(event: MouseEvent<HTMLDivElement>) {
    const link = (event.target as Element).closest("a");
    if (
      !link ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey ||
      link.target ||
      link.hasAttribute("download")
    )
      return;
    const url = new URL(link.href);
    if (url.origin !== window.location.origin || !isClientRoute(url.pathname))
      return;
    if (url.pathname === window.location.pathname && url.hash) return;
    event.preventDefault();
    window.history.pushState(null, "", url);
    setPath(url.pathname);
    if (url.hash) window.setTimeout(() => document.getElementById(decodeURIComponent(url.hash.slice(1)))?.scrollIntoView(), 0);
    else window.scrollTo(0, 0);
  }
  async function logout() {
    try {
      await logoutSession();
      window.history.pushState(null, "", "/");
      setPath("/");
    } catch {
      window.alert("Não foi possível encerrar a sessão. Tente novamente.");
    }
  }
  if (!authReady && path !== "/" && !publicLayout) return <main><p role="status">Verificando sessão…</p></main>;
  const go = (nextPath: string) => {
    window.history.pushState(null, "", nextPath);
    setPath(window.location.pathname);
    window.scrollTo(0, 0);
  };
  return (
    <div onClick={followLink}>
      {sharedNavigation && <PublicHeader path={path} session={session} onLogout={logout} />}
      {sharedNavigation && (isDemo || isProdMock) && <div className="preview-banner"><div className="flex flex-wrap items-center gap-2"><span className="preview-label">PRÉVIA</span><span>{isLocalMock ? "Demonstração local com dados sintéticos. Nenhuma informação é enviada ao NSS." : "Ambiente de demonstração. Nenhum formulário envia informações ao NSS."}</span>{isLocalMock && <button className="ml-0 min-h-10 w-full shrink-0 rounded border border-[#8ba4b4] bg-white px-3 text-xs font-bold text-nss-blue sm:ml-auto sm:w-auto" type="button" onClick={() => { resetLocalMock(); resetLocalMockSession(); window.location.reload(); }}>Restaurar demonstração</button>}</div></div>}
      {sharedNavigation ? <div id="main-content" tabIndex={-1}><AppRoutes path={path} session={session} auth={auth} demo={isDemo} prodMock={isProdMock} go={go} logout={logout} /></div> : <AppRoutes path={path} session={session} auth={auth} demo={isDemo} prodMock={isProdMock} go={go} logout={logout} />}
      {sharedNavigation && <PublicFooter />}
    </div>
  );
}
