import type { AuthClient, Session } from "../../features/auth/model/realAuth";
import { AdminUsersPage } from "../../features/admin-users/pages/AdminUsersPage";
import { DashboardPage } from "../../features/dashboard/DashboardPage";
import { FirstAccessPage } from "../../features/auth/pages/FirstAccessPage";
import { ForgotPasswordPage } from "../../features/auth/pages/ForgotPasswordPage";
import { LoginPage } from "../../features/auth/pages/LoginPage";
import { ResetPasswordPage } from "../../features/auth/pages/ResetPasswordPage";
import { AccessRequestPage } from "../../features/access/pages/AccessRequestPage";
import { AccessVerificationPage } from "../../features/access/pages/AccessVerificationPage";
import { AccessRequestTrackingPage } from "../../features/access/pages/AccessRequestTrackingPage";
import { AdminAccessRequestsPage } from "../../features/access/pages/AdminAccessRequestsPage";
import { VeterinaryNotificationPage } from "../../features/veterinary/pages/VeterinaryNotificationPage";
import { ClinicInvitationPage } from "../../features/veterinary/pages/ClinicInvitationPage";
import { HomePage } from "../../features/home/pages/HomePage";
import { AboutPage } from "../../features/home/pages/AboutPage";
import { PublicContentPage } from "../../features/home/pages/PublicContentPage";
import { LegalPage } from "../../features/home/pages/LegalPage";
import { PublicSearchPage } from "../../features/home/pages/PublicSearchPage";
import { PublicPostPage } from "../../features/home/pages/PublicPostPage";
import { MunicipalUploadsPage } from "../../features/municipal/pages/MunicipalUploadsPage";
import { RequirePermission, RequireSession } from "./guards";
import { AuthenticatedShell } from "../../shared/layout/AuthenticatedShell";
import { PROD_MOCK_BLOCKED_PATHS, ROUTES } from "../../shared/navigation/routes";

type Props = {
  path: string;
  session: Session | null;
  auth: AuthClient;
  demo: boolean;
  prodMock: boolean;
  go: (path: string) => void;
  logout: () => void;
};

export function AppRoutes({ path, session, auth, demo, prodMock, go, logout }: Props) {
  const done = (next: string) => () => go(next);
  if (prodMock && PROD_MOCK_BLOCKED_PATHS.has(path.replace(/\/+$/, ""))) {
    return <main><h1>Recurso indisponível na demonstração</h1><p>Esta versão publica um snapshot de dados agregados e não cadastra usuários nem recebe senhas pessoais.</p><a href="/">Voltar à página inicial</a></main>;
  }
  if (path === ROUTES.firstAccess) return <FirstAccessPage onDone={done(ROUTES.login)} />;
  if (path === ROUTES.resetPassword) return <ResetPasswordPage onDone={done(ROUTES.login)} />;
  if (path === ROUTES.forgotPassword) return <ForgotPasswordPage onBack={done(ROUTES.login)} />;
  if (path === ROUTES.accessRequest) return <AccessRequestPage />;
  if (path === ROUTES.accessVerification) return <AccessVerificationPage />;
  if (path === ROUTES.accessTracking) return <AccessRequestTrackingPage />;
  if (path === ROUTES.clinicInvitation) return <RequireSession session={session} fallback={<LoginPage auth={auth} demo={demo} onSuccess={() => { done(`${ROUTES.clinicInvitation}${window.location.hash}`)(); requestAnimationFrame(() => document.getElementById("clinic-invitation-heading")?.focus()); }} />}><ClinicInvitationPage onDone={done(ROUTES.animalNotifications)} /></RequireSession>;
  if (path === ROUTES.about) return <AboutPage />;
  if (path === ROUTES.news) return <PublicContentPage kind="posts" />;
  if (path === ROUTES.bulletins) return <PublicContentPage kind="bulletins" />;
  if (path === ROUTES.privacy) return <LegalPage slug="privacidade" title="Política de privacidade" />;
  if (path === ROUTES.terms) return <LegalPage slug="termos" title="Termos de uso" />;
  if (path === ROUTES.search) return <PublicSearchPage />;
  if (path.startsWith(`${ROUTES.news}/`) && path.length > `${ROUTES.news}/`.length) return <PublicPostPage slug={decodeURIComponent(path.slice(`${ROUTES.news}/`.length))} />;
  if (path === ROUTES.users) return <RequirePermission session={session} permission="USER_MANAGEMENT">{session && <AuthenticatedShell path={path} session={session} onLogout={logout}><AdminUsersPage onBack={done(ROUTES.dashboard)} /></AuthenticatedShell>}</RequirePermission>;
  if (path === ROUTES.adminAccessRequests) return <RequirePermission session={session} permission="USER_MANAGEMENT">{session && <AuthenticatedShell path={path} session={session} onLogout={logout}><AdminAccessRequestsPage /></AuthenticatedShell>}</RequirePermission>;
  if (path === ROUTES.municipalUploads) return <RequirePermission session={session} permission="MUNICIPAL_UPLOAD">{session && <AuthenticatedShell path={path} session={session} onLogout={logout}><MunicipalUploadsPage onBack={done(ROUTES.dashboard)} /></AuthenticatedShell>}</RequirePermission>;
  if (path === ROUTES.animalNotifications) return <RequireSession session={session} fallback={<LoginPage auth={auth} demo={demo} onSuccess={done(ROUTES.animalNotifications)} />}>{session && <AuthenticatedShell path={path} session={session} onLogout={logout}><VeterinaryNotificationPage key={session.id ?? session.email} onBack={done(ROUTES.dashboard)} canInviteClinicRepresentatives={session.roles.some(role => ["ADMINISTRADOR", "CHEFE_GERAL", "AGENTE_EPIDEMIOLOGICO"].includes(role))} /></AuthenticatedShell>}</RequireSession>;
  if (path === ROUTES.animalEpidemiology) return <RequireSession session={session} fallback={<LoginPage auth={auth} demo={demo} onSuccess={done(ROUTES.animalEpidemiology)} />}>{session && <AuthenticatedShell path={path} session={session} onLogout={logout}><DashboardPage key="animal-epidemiology" animalOnly /></AuthenticatedShell>}</RequireSession>;
  if (path === ROUTES.dashboard || path === ROUTES.login) return <RequireSession session={session} fallback={<LoginPage auth={auth} demo={demo} onSuccess={done(`${ROUTES.dashboard}${window.location.search}`)} />}>
    {session && <AuthenticatedShell path={ROUTES.dashboard} session={session} onLogout={logout}><DashboardPage /></AuthenticatedShell>}
  </RequireSession>;
  if (path === ROUTES.home) return <HomePage />;
  return <main><h1>Página não encontrada</h1><a href={ROUTES.home}>Voltar ao início</a></main>;
}
