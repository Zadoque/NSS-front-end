import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { requestJson, getJson } from "../../../shared/api/http";
import { z } from "zod";
import { permissionLabel, roleLabel } from "../../../shared/accessLabels";
import { isLocalMock } from "../../../shared/api/runtime";

type Grant = { permission: string; scopeType?: string | null; clinicId?: string | null };
type User = { id: number; email: string; name?: string; active: boolean; roles?: string[]; permissions?: string[]; grants?: Grant[] };
type Invite = { id: number; email: string; expiresAt: string };
type UserPage = { items: User[]; page: number; size: number; hasNext: boolean; totalItems: number };
type AuthorizationKind = "role" | "grant";
type ProtectedAction = { type: "invite" } | { type: "reset"; user: User } | { type: "role"; user: User; value: string; revoke: boolean };
type PasswordConfirmation = { action: ProtectedAction; password: string };
type Toast = { kind: "success" | "error"; message: string };

const roles = ["USUARIO_COMUM", "CHEFE_GERAL", "ADMINISTRADOR", "AGENTE_EPIDEMIOLOGICO", "REPRESENTANTE_CLINICA", "REPRESENTANTE_MUNICIPAL", "ANALISTA_DADOS", "ESCRITOR", "ESCRITOR_CHEFE"];
const grants = ["map.human.view", "map.animal.view"];
const stepUpSchema = z.object({ proof: z.string().min(1) });
const fieldClass = "grid gap-2 text-sm font-semibold text-slate-800";
const inputClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 shadow-sm outline-none transition focus:border-nss-blue focus:ring-2 focus:ring-nss-blue/20 disabled:cursor-not-allowed disabled:bg-slate-100";
const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-lg border border-nss-blue bg-white px-4 py-2 text-center text-sm font-semibold text-nss-blue transition-colors hover:bg-nss-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue disabled:cursor-not-allowed disabled:opacity-50";

function AuthorizationControls({ user, busy, reason, setReason, role, setRole, grant, setGrant, clinicId, setClinicId, onChange }: {
  user: User; busy: boolean; reason: string; setReason: Dispatch<SetStateAction<string>>;
  role: string; setRole: Dispatch<SetStateAction<string>>; grant: string; setGrant: Dispatch<SetStateAction<string>>; clinicId: string; setClinicId: Dispatch<SetStateAction<string>>;
  onChange: (kind: AuthorizationKind, value: string, revoke?: boolean) => void;
}) {
  return <div className="mt-5 grid gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 md:grid-cols-2" id={`authorization-${user.id}`} aria-label={`Autorização de ${user.email}`}>
    <section className="grid content-start gap-4">
      <div><h3 className="text-base font-semibold text-slate-900">Funções no sistema</h3><p className="mt-1 text-sm text-slate-600">Defina o papel que orienta as atividades desta pessoa.</p></div>
      <label className={fieldClass}>Função<select className={inputClass} value={role} onChange={event => setRole(event.target.value)} disabled={busy}>{roles.map(value => <option key={value} value={value}>{roleLabel(value)}</option>)}</select></label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><button className={buttonClass} aria-label={`Conceder função a ${user.email}`} disabled={busy} onClick={() => onChange("role", role)}>Conceder função</button><button className={buttonClass} aria-label={`Revogar função de ${user.email}`} disabled={busy} onClick={() => onChange("role", role, true)}>Revogar função</button></div>
    </section>
    <section className="grid content-start gap-4">
      <div><h3 className="text-base font-semibold text-slate-900">Acessos aos painéis</h3><p className="mt-1 text-sm text-slate-600">Escolha quais informações podem ser consultadas.</p></div>
      <label className={fieldClass}>Área de acesso<select className={inputClass} value={grant} onChange={event => setGrant(event.target.value)} disabled={busy}>{grants.map(value => <option key={value} value={value}>{permissionLabel(value)}</option>)}</select></label>
      <label className={fieldClass}>Clínica (opcional)<input className={inputClass} placeholder="Deixe vazio para acesso geral" value={clinicId} onChange={event => setClinicId(event.target.value)} disabled={busy} /></label>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><button className={buttonClass} aria-label={`Liberar acesso para ${user.email}`} disabled={busy} onClick={() => onChange("grant", grant)}>Liberar acesso</button><button className={buttonClass} aria-label={`Remover acesso de ${user.email}`} disabled={busy} onClick={() => onChange("grant", grant, true)}>Remover acesso</button></div>
    </section>
    <label className={`${fieldClass} md:col-span-2`}>Motivo da alteração<input className={inputClass} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} placeholder="Explique o motivo da mudança" /></label>
  </div>;
}

export function AdminUsersPage({ onBack }: { onBack: () => void }) {
  const [users, setUsers] = useState<User[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [search, setSearch] = useState("");
  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("USUARIO_COMUM");
  const [toast, setToast] = useState<Toast | null>(null);
  const [page, setPage] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingInvites, setLoadingInvites] = useState(false);
  const [sendingInvite, setSendingInvite] = useState(false);
  const [activeAction, setActiveAction] = useState("");
  const [demoLink, setDemoLink] = useState("");
  const [authorizationUser, setAuthorizationUser] = useState<number | null>(null);
  const [authorizationRole, setAuthorizationRole] = useState(roles[0]);
  const [authorizationGrant, setAuthorizationGrant] = useState(grants[0]);
  const [authorizationClinicId, setAuthorizationClinicId] = useState("");
  const [authorizationReason, setAuthorizationReason] = useState("");
  const [authorizationBusy, setAuthorizationBusy] = useState(false);
  const [passwordConfirmation, setPasswordConfirmation] = useState<PasswordConfirmation | null>(null);
  const [confirmingPassword, setConfirmingPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const sentinel = useRef<HTMLDivElement>(null);
  const passwordDialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const dialog = passwordDialog.current;
    if (!dialog) return;
    if (passwordConfirmation && !dialog.open) dialog.showModal();
    else if (!passwordConfirmation && dialog.open) dialog.close();
  }, [passwordConfirmation]);

  async function loadUsers(nextPage = 0, append = false) {
    setLoadingUsers(true);
    try {
      const result = await getJson(`/admin/users?search=${encodeURIComponent(search)}&page=${nextPage}&size=60`) as UserPage;
      setUsers(previous => append ? [...previous, ...result.items] : result.items);
      setPage(result.page);
      setHasNext(result.hasNext);
    } catch (error) {
      if (!append) { setUsers([]); setHasNext(false); }
      setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível carregar usuários." });
    } finally { setLoadingUsers(false); }
  }

  async function loadInvites() {
    setLoadingInvites(true);
    try { setInvites(await getJson("/admin/users/invitations") as Invite[]); }
    catch (error) { setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível carregar convites." }); }
    finally { setLoadingInvites(false); }
  }

  async function reload() { await Promise.all([loadUsers(0), loadInvites()]); }
... (+169 lines) [see remaining: rtk proxy git show HEAD:src/features/admin-users/pages/AdminUsersPage.tsx | tail -n +104]
