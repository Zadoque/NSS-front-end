import { useEffect, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from "react";
import { requestJson, getJson } from "../../../shared/api/http";
import { z } from "zod";
import { permissionLabel, roleLabel } from "../../../shared/accessLabels";
import { isLocalMock } from "../../../shared/api/runtime";
import { PasswordField } from "../../auth/components/PasswordField";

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
  useEffect(() => { const timer = window.setTimeout(() => { void reload(); }, 0); return () => window.clearTimeout(timer); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const element = sentinel.current;
    if (!element) return;
    const observer = new IntersectionObserver(entries => { if (entries[0]?.isIntersecting && hasNext && !loadingUsers) void loadUsers(page + 1, true); }, { rootMargin: "240px" });
    observer.observe(element);
    return () => observer.disconnect(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasNext, loadingUsers, page]);

  function requestConfirmation(action: ProtectedAction) {
    setCurrentPassword("");
    setToast(null);
    setPasswordConfirmation({ action, password: "" });
  }

  async function performAction(path: string, method = "POST", body?: object, successMessage = "Operação concluída.") {
    setToast(null);
    setDemoLink("");
    setActiveAction(`${method}:${path}`);
    try {
      const result = await requestJson(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) }) as { demoUrl?: string };
      setToast({ kind: "success", message: successMessage });
      if (isLocalMock && result?.demoUrl) setDemoLink(result.demoUrl);
      await reload();
    } catch (error) { setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível concluir a ação." }); }
    finally { setActiveAction(""); }
  }

  async function invite(proof: string) {
    setSendingInvite(true);
    setDemoLink("");
    try {
      const invitation = await requestJson("/admin/users", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID(), "X-Step-Up-Proof": proof }, body: JSON.stringify({ email: email.trim(), role: inviteRole }) }) as { demoUrl?: string };
      if (isLocalMock && invitation.demoUrl) setDemoLink(invitation.demoUrl);
      setEmail("");
      setToast({ kind: "success", message: "Convite registrado. O envio do e-mail foi solicitado; a entrega ainda pode estar pendente." });
      await reload();
    } catch (error) { setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível enviar o convite." }); }
    finally { setSendingInvite(false); }
  }

  async function resetPassword(user: User, proof: string) {
    setActiveAction(`POST:/admin/users/${user.id}/password-reset`);
    setDemoLink("");
    try {
      const result = await requestJson(`/admin/users/${user.id}/password-reset`, { method: "POST", headers: { "X-Step-Up-Proof": proof } }) as { demoUrl?: string };
      if (isLocalMock && result.demoUrl) setDemoLink(result.demoUrl);
      setToast({ kind: "success", message: "Pedido de redefinição registrado. O envio do e-mail foi solicitado; a entrega ainda pode estar pendente." });
    } catch (error) { setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível solicitar a redefinição." }); }
    finally { setActiveAction(""); }
  }

  async function changeAuthorization(user: User, kind: AuthorizationKind, value: string, revoke = false, proof = "") {
    const reason = authorizationReason.trim();
    if (!reason) { setToast({ kind: "error", message: "Informe o motivo da alteração." }); return; }
    setToast(null);
    setAuthorizationBusy(true);
    try {
      const path = kind === "role" ? `/users/${user.id}/roles${revoke ? `/${encodeURIComponent(value)}` : ""}` : `/users/${user.id}/grants${revoke ? `/${encodeURIComponent(value)}` : ""}`;
      const headers: Record<string, string> = { "Idempotency-Key": crypto.randomUUID() };
      if (kind === "role") headers["X-Step-Up-Proof"] = proof;
      const init: RequestInit = { method: revoke ? "DELETE" : "POST", headers };
      if (revoke) {
        const clinic = kind === "grant" && authorizationClinicId.trim() ? `&clinicId=${encodeURIComponent(authorizationClinicId.trim())}` : "";
        await requestJson(`${path}?reason=${encodeURIComponent(reason)}${clinic}`, init);
      } else {
        init.body = JSON.stringify(kind === "role" ? { role: value, reason, stepUpProof: proof } : { permission: value, reason, ...(authorizationClinicId.trim() ? { clinicId: authorizationClinicId.trim() } : {}) });
        await requestJson(path, init);
      }
      setToast({ kind: "success", message: revoke ? "Acesso removido." : "Acesso atualizado." });
      setAuthorizationReason("");
      setAuthorizationClinicId("");
      await loadUsers(0);
    } catch (error) { setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível atualizar o acesso." }); }
    finally { setAuthorizationBusy(false); }
  }

  async function confirmSensitiveAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!passwordConfirmation || !currentPassword) return;
    setConfirmingPassword(true);
    try {
      const { proof } = stepUpSchema.parse(await requestJson("/auth/step-up", { method: "POST", body: JSON.stringify({ currentPassword }) }));
      const action = passwordConfirmation.action;
      setPasswordConfirmation(null);
      setCurrentPassword("");
      if (action.type === "invite") await invite(proof);
      else if (action.type === "reset") await resetPassword(action.user, proof);
      else await changeAuthorization(action.user, "role", action.value, action.revoke, proof);
    } catch (error) {
      setCurrentPassword("");
      setToast({ kind: "error", message: error instanceof Error ? error.message : "Não foi possível confirmar sua senha." });
    } finally { setConfirmingPassword(false); }
  }

  function changeAccess(user: User, kind: AuthorizationKind, value: string, revoke = false) {
    if (kind === "role") requestConfirmation({ type: "role", user, value, revoke });
    else void changeAuthorization(user, kind, value, revoke);
  }

  const actionInProgress = sendingInvite || Boolean(activeAction);
  const modalTitle = passwordConfirmation?.action.type === "invite" ? "Confirmar convite" : passwordConfirmation?.action.type === "reset" ? "Confirmar redefinição de senha" : "Confirmar alteração de função";
  return <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><p className="text-sm font-semibold uppercase tracking-wide text-nss-blue">Administração</p><h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Gerenciar usuários</h1><p className="mt-2 max-w-2xl text-sm text-slate-600">Convide pessoas, ajuste os acessos e acompanhe as solicitações pendentes.</p></div>
      <button className={buttonClass} onClick={onBack}>← Voltar</button>
    </header>

    {toast && <div className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-xl border p-4 shadow-lg sm:left-auto sm:right-6 sm:mx-0 ${toast.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-rose-200 bg-rose-50 text-rose-950"}`} role={toast.kind === "error" ? "alert" : "status"} aria-live={toast.kind === "error" ? "assertive" : "polite"}><span className="min-w-0 flex-1 text-sm font-medium">{toast.message}</span><button className="rounded px-2 py-1 text-sm font-semibold hover:bg-black/5" aria-label="Fechar aviso" onClick={() => setToast(null)}>Fechar</button></div>}

    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5"><h2 className="text-lg font-semibold text-slate-900">Enviar convite</h2><p className="mt-1 text-sm text-slate-600">A pessoa receberá um link para completar o cadastro.</p></div>
      <form className="grid grid-cols-1 items-end gap-4 md:grid-cols-2 xl:grid-cols-[minmax(16rem,1.5fr)_minmax(14rem,1fr)_auto]" onSubmit={event => { event.preventDefault(); requestConfirmation({ type: "invite" }); }}>
        <label className={fieldClass}>E-mail<input className={inputClass} type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} disabled={sendingInvite} required /></label>
        <label className={fieldClass}>Papel inicial<select className={inputClass} value={inviteRole} onChange={event => setInviteRole(event.target.value)} disabled={sendingInvite}>{roles.map(role => <option key={role} value={role}>{roleLabel(role)}</option>)}</select></label>
        <button className="inline-flex min-h-11 items-center justify-center rounded-lg bg-nss-blue px-5 py-2 font-semibold text-white transition-colors hover:bg-nss-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={sendingInvite}>{sendingInvite ? "Enviando convite…" : "Enviar convite"}</button>
      </form>
      {sendingInvite && <p className="mt-4 text-sm text-slate-600" role="status">Confirmando a ação e enviando o convite…</p>}
      {demoLink && <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm font-medium text-emerald-950">Link local de demonstração gerado.</p><a className="mt-2 inline-flex font-semibold text-nss-blue underline underline-offset-2" href={demoLink}>Abrir link para continuar o teste</a></div>}
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-semibold text-slate-900">Convites pendentes</h2><p className="mt-1 text-sm text-slate-600">Renove o prazo ou cancele um convite ainda não utilizado.</p></div>{loadingInvites && <span className="text-sm text-slate-500" role="status">Carregando convites…</span>}</div>
      {!loadingInvites && invites.length === 0 ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nenhum convite pendente.</p> : <ul className="grid gap-3">{invites.map(invite => {
        const renewKey = `POST:/admin/users/invitations/${invite.id}/renew`;
        const cancelKey = `POST:/admin/users/invitations/${invite.id}/cancel`;
        return <li className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={invite.id}><div className="min-w-0"><p className="break-all font-semibold text-slate-900">{invite.email}</p><p className="mt-1 text-sm text-slate-600">Expira em {new Date(invite.expiresAt).toLocaleString()}</p></div><div className="grid grid-cols-1 gap-2 sm:flex"><button className={buttonClass} disabled={actionInProgress} onClick={() => void performAction(`/admin/users/invitations/${invite.id}/renew`, "POST", undefined, "Convite renovado. O envio do e-mail foi solicitado; a entrega ainda pode estar pendente.")}>{activeAction === renewKey ? "Renovando…" : "Renovar convite"}</button><button className={buttonClass} disabled={actionInProgress} onClick={() => void performAction(`/admin/users/invitations/${invite.id}/cancel`, "POST", undefined, "Convite cancelado.")}>{activeAction === cancelKey ? "Cancelando…" : "Cancelar convite"}</button></div></li>;
      })}</ul>}
    </section>

    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5"><h2 className="text-lg font-semibold text-slate-900">Contas de usuário</h2><p className="mt-1 text-sm text-slate-600">Consulte funções, acessos e situação de cada conta.</p></div>
      <form className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end" onSubmit={event => { event.preventDefault(); void loadUsers(0); }}>
        <label className={fieldClass}>Pesquisar por nome ou e-mail<input className={inputClass} value={search} onChange={event => setSearch(event.target.value)} placeholder="Digite um nome ou e-mail" /></label>
        <button className={buttonClass} type="submit" disabled={loadingUsers}>{loadingUsers ? "Pesquisando…" : "Pesquisar"}</button>
      </form>
      {users.length === 0 && !loadingUsers ? <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nenhum usuário encontrado.</p> : <ul className="grid gap-4">{users.map(user => {
        const resetKey = `POST:/admin/users/${user.id}/password-reset`;
        const activationKey = `PATCH:/admin/users/${user.id}/activation`;
        const open = authorizationUser === user.id;
        const accessText = user.grants?.map(item => `${permissionLabel(item.permission)}${item.clinicId ? ` · clínica ${item.clinicId}` : " · acesso geral"}`).join("; ") || user.permissions?.map(permissionLabel).join("; ") || "Nenhum acesso liberado";
        return <li className="rounded-xl border border-slate-200 p-4 sm:p-5" key={user.id}>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="break-all font-semibold text-slate-900">{user.name || "Primeiro acesso pendente"}</h3><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${user.active ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-700"}`}>{user.active ? "Ativa" : "Desativada"}</span></div><p className="mt-1 break-all text-sm text-slate-600">{user.email}</p><dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="font-semibold text-slate-700">Funções</dt><dd className="mt-0.5 text-slate-600">{user.roles?.map(roleLabel).join(", ") || "Nenhuma"}</dd></div><div><dt className="font-semibold text-slate-700">Acessos</dt><dd className="mt-0.5 text-slate-600">{accessText}</dd></div></dl></div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:w-64">
              <button className={buttonClass} disabled={actionInProgress} onClick={() => requestConfirmation({ type: "reset", user })}>{activeAction === resetKey ? "Solicitando…" : "Redefinir senha"}</button>
              <button className={buttonClass} disabled={actionInProgress} onClick={() => void performAction(`/admin/users/${user.id}/activation`, "PATCH", { active: !user.active }, user.active ? "Conta desativada." : "Conta ativada.")}>{activeAction === activationKey ? "Atualizando…" : user.active ? "Desativar conta" : "Ativar conta"}</button>
              <button className={`${buttonClass} sm:col-span-2`} aria-expanded={open} aria-controls={`authorization-${user.id}`} onClick={() => setAuthorizationUser(open ? null : user.id)}>{open ? "Fechar funções e acessos" : "Gerenciar funções e acessos"}</button>
            </div>
          </div>
          {activeAction === resetKey || activeAction === activationKey ? <p className="mt-3 text-sm text-slate-500" role="status">{activeAction === resetKey ? "Solicitando o envio do link de redefinição…" : "Atualizando a situação da conta…"}</p> : null}
          {open && <AuthorizationControls user={user} busy={authorizationBusy || actionInProgress} reason={authorizationReason} setReason={setAuthorizationReason} role={authorizationRole} setRole={setAuthorizationRole} grant={authorizationGrant} setGrant={setAuthorizationGrant} clinicId={authorizationClinicId} setClinicId={setAuthorizationClinicId} onChange={(kind, value, revoke) => changeAccess(user, kind, value, revoke)} />}
        </li>;
      })}</ul>}
      <div ref={sentinel} aria-hidden="true" />
      {loadingUsers && users.length > 0 && <p className="mt-4 text-sm text-slate-500" role="status">Carregando usuários…</p>}
      {!loadingUsers && !hasNext && users.length > 0 && <p className="mt-4 text-sm text-slate-500">Todos os {users.length} usuários foram carregados.</p>}
    </section>

    <dialog ref={passwordDialog} aria-labelledby="admin-password-title" aria-describedby="admin-password-description" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50" onCancel={event => { event.preventDefault(); setPasswordConfirmation(null); setCurrentPassword(""); }} onClose={() => { if (passwordConfirmation) setPasswordConfirmation(null); }}>
      <form className="grid gap-5 p-5 sm:p-6" onSubmit={event => void confirmSensitiveAction(event)}>
        <div><p className="text-sm font-semibold uppercase tracking-wide text-nss-blue">Confirmação de segurança</p><h2 id="admin-password-title" className="mt-1 text-xl font-bold">{modalTitle}</h2><p id="admin-password-description" className="mt-2 text-sm text-slate-600">Digite sua senha atual para autorizar esta ação.</p></div>
        <label className={fieldClass}>Senha atual<PasswordField key={passwordConfirmation ? JSON.stringify(passwordConfirmation.action) : "closed"} className={inputClass} autoComplete="current-password" autoFocus value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} disabled={confirmingPassword} required label="Senha atual" /></label>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2"><button className={buttonClass} type="button" disabled={confirmingPassword} onClick={() => { setPasswordConfirmation(null); setCurrentPassword(""); }}>Cancelar</button><button className="inline-flex min-h-11 items-center justify-center rounded-lg bg-nss-blue px-4 py-2 font-semibold text-white transition-colors hover:bg-nss-blue/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue disabled:cursor-not-allowed disabled:opacity-50" type="submit" disabled={confirmingPassword || !currentPassword}>{confirmingPassword ? "Confirmando…" : "Confirmar ação"}</button></div>
      </form>
    </dialog>
  </main>;
}
