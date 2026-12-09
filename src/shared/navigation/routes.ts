export const ROUTES = {
  home: "/",
  dashboard: "/mapa",
  animalEpidemiology: "/epidemiologia-animal",
  login: "/login",
  firstAccess: "/primeiro-acesso",
  resetPassword: "/redefinir-senha",
  forgotPassword: "/esqueci-senha",
  accessRequest: "/solicitar-acesso",
  accessVerification: "/confirmar-acesso",
  accessTracking: "/acompanhar-solicitacao",
  adminAccessRequests: "/admin/solicitacoes-acesso",
  clinicInvitation: "/aceitar-convite",
  about: "/sobre",
  news: "/noticias",
  bulletins: "/boletins",
  privacy: "/privacidade",
  terms: "/termos",
  search: "/buscar",
  users: "/admin/usuarios",
  municipalUploads: "/uploads-municipais",
  animalNotifications: "/notificacoes-animais",
} as const;

export const CLIENT_ROUTE_PATHS = [
  ROUTES.home, ROUTES.dashboard, ROUTES.animalEpidemiology, ROUTES.login, ROUTES.firstAccess, ROUTES.resetPassword,
  ROUTES.forgotPassword, ROUTES.accessRequest, ROUTES.accessVerification, ROUTES.accessTracking, ROUTES.adminAccessRequests, ROUTES.clinicInvitation,
  ROUTES.about, ROUTES.news, ROUTES.bulletins, ROUTES.privacy, ROUTES.terms, ROUTES.search,
  ROUTES.users, ROUTES.municipalUploads, ROUTES.animalNotifications,
] as const;

export const PUBLIC_LAYOUT_PATHS = new Set<string>([
  ROUTES.home, ROUTES.about, ROUTES.news, ROUTES.bulletins, ROUTES.search, ROUTES.privacy,
  ROUTES.terms, ROUTES.accessRequest, ROUTES.accessVerification, ROUTES.accessTracking,
]);
export const AUTHENTICATED_LAYOUT_PATHS = new Set<string>([
  ROUTES.dashboard, ROUTES.animalEpidemiology, ROUTES.users, ROUTES.adminAccessRequests, ROUTES.municipalUploads, ROUTES.animalNotifications, ROUTES.clinicInvitation,
]);
export const PROD_MOCK_BLOCKED_PATHS = new Set<string>([
  ROUTES.firstAccess, ROUTES.resetPassword, ROUTES.forgotPassword, ROUTES.clinicInvitation, ROUTES.users, ROUTES.adminAccessRequests, ROUTES.municipalUploads, ROUTES.animalEpidemiology,
]);

export function isClientRoute(path: string): boolean {
  return CLIENT_ROUTE_PATHS.includes(path as (typeof CLIENT_ROUTE_PATHS)[number]) || path.startsWith(`${ROUTES.news}/`);
}
