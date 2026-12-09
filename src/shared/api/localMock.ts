type MockUser = { id: number; email: string; name: string | null; active: boolean; roles: string[]; permissions: string[]; grants: { permission: string; scopeType: string; clinicId?: string }[] };
type MockState = { users: MockUser[]; invitations: { id: number; email: string; expiresAt: string; token: string }[]; accessRequests: Record<string, unknown>[]; uploads: Record<string, unknown>[]; notifications: Record<string, unknown>[]; passwords: Record<string, string> };

const STORAGE_KEY = "nss.local-demo.v1";
const ADMIN_EMAIL = "admin@nss.local";
const ADMIN_PASSWORD = "123456";
const READER_EMAIL = "demo@nss.local";
const READER_PASSWORD = "123456";
let memoryState: MockState | null = null;
const clinics = [
  { id: "11111111-1111-4111-8111-111111111111", name: "Clínica Veterinária UENF", cityIbge: "3301009" },
  { id: "22222222-2222-4222-8222-222222222222", name: "Hospital Veterinário Campos", cityIbge: "3301009" },
];
const seed = (): MockState => ({
  users: [
    { id: 1, email: ADMIN_EMAIL, name: "Administradora de demonstração", active: true, roles: ["ADMINISTRADOR"], permissions: ["USER_MANAGEMENT", "MUNICIPAL_UPLOAD", "map.human.view", "map.animal.view"], grants: [{ permission: "map.human.view", scopeType: "GLOBAL" }, { permission: "map.animal.view", scopeType: "GLOBAL" }] },
    { id: 2, email: READER_EMAIL, name: "Leitor de demonstração", active: true, roles: ["USUARIO_COMUM"], permissions: ["map.human.view"], grants: [{ permission: "map.human.view", scopeType: "GLOBAL" }] },
    { id: 3, email: "representante@nss.local", name: "João Pereira", active: true, roles: ["REPRESENTANTE_MUNICIPAL"], permissions: ["map.human.view"], grants: [{ permission: "map.human.view", scopeType: "CLINIC", clinicId: "11111111-1111-4111-8111-111111111111" }] },
    { id: 4, email: "marina.souza@nss.local", name: "Marina Souza", active: true, roles: ["ANALISTA_DADOS"], permissions: ["map.human.view"], grants: [{ permission: "map.human.view", scopeType: "GLOBAL" }] },
  ],
  invitations: [{ id: 10, email: "convite@nss.local", expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(), token: "local-invite" }],
  accessRequests: [], uploads: [], notifications: [],
  passwords: { [ADMIN_EMAIL]: ADMIN_PASSWORD, [READER_EMAIL]: READER_PASSWORD, "representante@nss.local": "123456", "marina.souza@nss.local": "123456" },
});

function state(): MockState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) { memoryState = { ...seed(), ...JSON.parse(saved) as Partial<MockState> }; return memoryState; }
  } catch { /* use a fresh in-memory state when browser storage is unavailable */ }
  return memoryState ??= seed();
}
function save(value: MockState) {
  memoryState = value;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch { /* current tab keeps working without persistence */ }
}
export function localMockPassword(email: string) {
  return state().passwords[email.trim().toLowerCase()];
}
export function localMockAccount(email: string) {
  return state().users.find((user) => user.email === email.trim().toLowerCase());
}
export function resetLocalMock() {
  memoryState = null;
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* storage may be disabled */ }
}
export function resetLocalMockSession() {
  try { localStorage.removeItem("nss.local-demo.session.v1"); } catch { /* storage may be disabled */ }
}
const jsonBody = (init: RequestInit) => {
  if (typeof init.body !== "string") return {};
  try { return JSON.parse(init.body) as Record<string, unknown>; } catch { return {}; }
};
const page = <T,>(items: T[], pageNumber: number, size: number) => ({ items: items.slice(pageNumber * size, (pageNumber + 1) * size), page: pageNumber, size, hasNext: items.length > (pageNumber + 1) * size, totalElements: items.length, totalPages: Math.ceil(items.length / size) });
const readQuery = (url: URL, key: string, fallback: number) => Math.max(0, Number(url.searchParams.get(key)) || fallback);

export async function localMockRequest(path: string, init: RequestInit = {}): Promise<unknown> {
  const method = (init.method ?? "GET").toUpperCase();
  const url = new URL(path, window.location.origin);
  const pathname = decodeURIComponent(url.pathname);
  const body = jsonBody(init);
  const current = state();
  const persist = () => save(current);

  if (pathname === "/public/brand") return { wordmark: { text: "NSS" } };
  if (pathname === "/auth/step-up" && method === "POST") return { proof: "local-demo-proof", expiresInSeconds: 300 };
  if (pathname === "/auth/password-reset/request" && method === "POST") return { accepted: true, demoToken: "local-reset" };
  if (pathname === "/auth/password-reset/complete" && method === "POST") {
    if (body.token !== "local-reset" || typeof body.email !== "string" || typeof body.password !== "string" || !current.passwords[body.email.toLowerCase()]) throw new Error("Link inválido ou expirado.");
    current.passwords[body.email.toLowerCase()] = body.password;
    persist();
    return { completed: true };
  }
  if (pathname === "/auth/first-access" && method === "GET") {
    const token = url.searchParams.get("token");
    const invitation = current.invitations.find((item) => item.token === token);
    if (!invitation) throw new Error("Convite inválido ou expirado.");
    return { email: invitation.email };
  }
  if (pathname === "/auth/first-access" && method === "POST") {
    const invitation = current.invitations.find((item) => item.token === body.token && item.email === body.email);
    if (!invitation || typeof body.password !== "string" || typeof body.name !== "string") throw new Error("Convite inválido ou expirado.");
    const user = current.users.find((item) => item.email === invitation.email);
    if (user) user.name = body.name;
    else current.users.push({ id: Math.max(0, ...current.users.map((item) => item.id)) + 1, email: invitation.email, name: body.name, active: true, roles: ["USUARIO_COMUM"], permissions: [], grants: [] });
    current.passwords[invitation.email] = body.password;
    current.invitations = current.invitations.filter((item) => item.id !== invitation.id);
    persist();
    return { completed: true };
  }

  if (pathname === "/admin/users/invitations" && method === "GET") return current.invitations;
  if (pathname === "/admin/users" && method === "GET") {
    const search = (url.searchParams.get("search") ?? "").toLowerCase();
    const users = current.users.filter((item) => `${item.name ?? ""} ${item.email}`.toLowerCase().includes(search));
    return page(users, readQuery(url, "page", 0), readQuery(url, "size", 60));
  }
  if (pathname === "/admin/users" && method === "POST") {
    if (typeof body.email !== "string" || typeof body.role !== "string") throw new Error("Informe um e-mail e um papel válidos.");
    const email = body.email.trim().toLowerCase();
    if (current.users.some((item) => item.email === email) || current.invitations.some((item) => item.email === email)) throw new Error("Já existe um usuário ou convite para este e-mail.");
    const invitation = { id: Math.max(0, ...current.invitations.map((item) => item.id)) + 1, email, expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(), token: `local-invite-${Date.now()}` };
    current.invitations.push(invitation);
    persist();
    return { id: invitation.id, email, name: null, active: false, roles: [body.role], permissions: [], demoUrl: `/primeiro-acesso?token=${invitation.token}` };
  }
  const invitationAction = pathname.match(/^\/admin\/users\/invitations\/(\d+)\/(renew|cancel)$/);
  if (invitationAction && method === "POST") {
    const invite = current.invitations.find((item) => item.id === Number(invitationAction[1]));
    if (!invite) throw new Error("Convite não encontrado.");
    if (invitationAction[2] === "cancel") current.invitations = current.invitations.filter((item) => item.id !== invite.id);
    else invite.expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
    persist();
    return { updated: true };
  }
  const userAction = pathname.match(/^\/admin\/users\/(\d+)\/(activation|password-reset)$/);
  if (userAction) {
... (+94 lines) [see remaining: rtk proxy git show HEAD:src/shared/api/localMock.ts | tail -n +118]
