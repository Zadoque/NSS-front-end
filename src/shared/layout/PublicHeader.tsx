import { useEffect, useRef, useState } from "react";
import { BrandMark } from "../brand/BrandMark";
import type { Session } from "../../features/auth/model/realAuth";
import { ROUTES } from "../navigation/routes";

const links = [
  [ROUTES.home, "Início"],
  [ROUTES.news, "Notícias"],
  [ROUTES.bulletins, "Boletins"],
  [ROUTES.about, "Sobre"],
] as const;

export function PublicHeader({ path, session, onLogout }: { path: string; session: Session | null; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const authHref = session ? ROUTES.dashboard : ROUTES.login;
  const authLabel = session ? "Meu painel" : "Entrar";
  const privateLinks = session ? [
    ["/mapa", "Painel epidemiológico"],
    [ROUTES.animalEpidemiology, "Painel epidemiológico animal"],
    ["/sobre#dados-animais", "Dados e metodologia animal"],
    ["/notificacoes-animais", "Registrar notificação veterinária"],
    ...(session.permissions.includes("MUNICIPAL_UPLOAD") ? [["/uploads-municipais", "Envios municipais"]] : []),
    ...(session.permissions.includes("USER_MANAGEMENT") ? [["/admin/usuarios", "Usuários"]] : []),
  ] : [];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  const close = () => setOpen(false);
  const navLinks = (mobile = false) => <>
    {links.map(([href, label]) => <a key={href} href={href} aria-current={path === href || (href !== "/" && path.startsWith(`${href}/`)) ? "page" : undefined} onClick={mobile ? close : undefined}>{label}</a>)}
    <a className="site-auth-link" href={authHref} aria-current={path === authHref ? "page" : undefined} onClick={mobile ? close : undefined}>{authLabel}</a>
    {mobile && privateLinks.length > 0 && <div className="mobile-private-nav"><span>Ferramentas</span>{privateLinks.map(([href, label]) => <a key={href} href={href} aria-current={path === href ? "page" : undefined} onClick={close}>{label}</a>)}<button type="button" onClick={() => { close(); onLogout(); }}>Sair da conta</button></div>}
  </>;

  return <>
    <a className="skip-link" href="#main-content">Pular para o conteúdo</a>
    <header className={`site-header${session ? " site-header--authenticated" : ""}`}>
      <div className="site-header-inner">
        <a className="site-brand" href={ROUTES.home} aria-label="NSS — Início"><BrandMark /><span>Núcleo de Situação de Saúde<small>UENF · Saúde e território</small></span></a>
        <nav className="site-nav" aria-label="Navegação principal">{navLinks()}{session && <button className="site-logout" type="button" onClick={onLogout}>Sair</button>}</nav>
        <button ref={toggle} className="menu-toggle" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls="site-mobile-menu" onClick={() => setOpen(true)}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg><span>Menu</span>
        </button>
      </div>
    </header>
    <dialog ref={dialog} id="site-mobile-menu" className="site-menu" aria-label="Menu principal" onCancel={close} onClose={() => { setOpen(false); toggle.current?.focus(); }} onClick={(event) => { if (event.target === dialog.current) close(); }}>
      <div className="site-menu-head"><strong>Navegação</strong><button type="button" className="menu-close" aria-label="Fechar menu" onClick={close}>Fechar</button></div>
      <nav aria-label="Navegação móvel">{navLinks(true)}</nav>
    </dialog>
  </>;
}
