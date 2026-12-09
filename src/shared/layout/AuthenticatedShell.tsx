import type { ReactNode } from "react";
import type { Session } from "../../features/auth/model/realAuth";
import { ROUTES } from "../navigation/routes";

const navigation: Array<{ title: string; links: Array<{ href: string; label: string; permission?: string }> }> = [
  { title: "Consulta", links: [{ href: ROUTES.dashboard, label: "Painel epidemiológico" }] },
  { title: "Saúde animal", links: [{ href: ROUTES.animalEpidemiology, label: "Painel epidemiológico animal" }, { href: ROUTES.about + "#dados-animais", label: "Dados e metodologia" }, { href: ROUTES.animalNotifications, label: "Registrar notificação veterinária" }] },
  { title: "Administração", links: [{ href: ROUTES.adminAccessRequests, label: "Solicitações de acesso", permission: "USER_MANAGEMENT" }, { href: ROUTES.municipalUploads, label: "Envios municipais", permission: "MUNICIPAL_UPLOAD" }, { href: ROUTES.users, label: "Usuários", permission: "USER_MANAGEMENT" }] },
];

export function AuthenticatedShell({ path, session, onLogout, children }: { path: string; session: Session; onLogout: () => void; children: ReactNode }) {
  return <div className="authenticated-shell">
    <aside className="authenticated-sidebar" aria-label="Ferramentas da área autenticada">
      {navigation.map((group) => {
        const links = group.links.filter((item) => !item.permission || session.permissions.includes(item.permission));
        return links.length ? <section key={group.title}><h2>{group.title}</h2><nav aria-label={group.title}>{links.map((item) => <a key={item.href} href={item.href} aria-current={path === item.href ? "page" : undefined}>{item.label}</a>)}</nav></section> : null;
      })}
      <a className="sidebar-home" href={ROUTES.home}>Voltar ao portal</a>
      <button className="sidebar-logout" type="button" onClick={onLogout}>Sair da conta</button>
    </aside>
    <div className="authenticated-content">{children}</div>
  </div>;
}
