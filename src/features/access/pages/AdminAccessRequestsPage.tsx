import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { getJson, requestJson } from "../../../shared/api/http";
import { permissionLabel } from "../../../shared/accessLabels";

type AccessRequest = { id: string; status: string; createdAt: string; applicantName: string; email: string; justification: string; requestedPermissions: string[] };
type AccessRequestPage = { items: AccessRequest[]; hasNext: boolean; totalElements: number };
type Decision = "APPROVE" | "REJECT";
type Toast = { kind: "success" | "error"; message: string };
const proofSchema = z.object({ proof: z.string().min(1) });
const fieldClass = "grid gap-2 text-sm font-semibold text-slate-800";
const inputClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 shadow-sm outline-none transition focus:border-nss-blue focus:ring-2 focus:ring-nss-blue/20 disabled:cursor-not-allowed disabled:bg-slate-100";
const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-lg border border-nss-blue bg-white px-4 py-2 text-center text-sm font-semibold text-nss-blue transition-colors hover:bg-nss-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue disabled:cursor-not-allowed disabled:opacity-50";

export function AdminAccessRequestsPage() {
  const [items, setItems] = useState<AccessRequest[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [pageNumber, setPageNumber] = useState(0);
  const [approvedPermissions, setApprovedPermissions] = useState<Record<string, string[]>>({});
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<{ item: AccessRequest; decision: Decision } | null>(null);
  const [password, setPassword] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pendingDecision && !dialog.open) dialog.showModal();
    else if (!pendingDecision && dialog.open) dialog.close();
  }, [pendingDecision]);

  async function load(nextPage = 0) {
    try {
      const result = await getJson(`/access-requests?page=${nextPage}&size=20`) as AccessRequestPage;
      setItems(result.items); setHasNext(result.hasNext); setPageNumber(nextPage);
    } catch (cause) {
      setToast({ kind: "error", message: cause instanceof Error ? cause.message : "Não foi possível carregar as solicitações." });
    }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function decide() {
    if (!pendingDecision || !password.trim()) {
      setToast({ kind: "error", message: "Informe sua senha atual para confirmar a decisão." });
      return;
    }
    const { item, decision } = pendingDecision;
    setBusy(true); setToast(null);
    try {
      const { proof } = proofSchema.parse(await requestJson("/auth/step-up", { method: "POST", body: JSON.stringify({ currentPassword: password }) }));
      await requestJson(`/access-requests/${item.id}/decision`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID(), "X-Step-Up-Proof": proof },
        body: JSON.stringify({ decision, reason: reason.trim(), approvedPermissions: decision === "APPROVE" ? approvedPermissions[item.id] ?? item.requestedPermissions : [] }),
      });
      setPassword(""); setPendingDecision(null);
      setToast({ kind: "success", message: "Decisão registrada. A notificação foi solicitada; a entrega do e-mail ainda pode estar pendente." });
      await load(pageNumber);
    } catch (cause) {
      setToast({ kind: "error", message: cause instanceof Error ? cause.message : "Não foi possível registrar a decisão." });
    } finally { setBusy(false); }
  }

  return <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
    <header><p className="text-sm font-semibold uppercase tracking-wide text-nss-blue">Administração</p><h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">Solicitações de acesso</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Analise os pedidos de pessoas com e-mail confirmado e escolha os acessos adequados.</p></header>
    {toast && <div className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-xl border p-4 shadow-lg sm:left-auto sm:right-6 sm:mx-0 ${toast.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-rose-200 bg-rose-50 text-rose-950"}`} role={toast.kind === "error" ? "alert" : "status"} aria-live={toast.kind === "error" ? "assertive" : "polite"}><p className="flex-1 text-sm">{toast.message}</p><button className="rounded px-2 py-1 text-sm font-semibold hover:bg-black/5" onClick={() => setToast(null)} aria-label="Fechar aviso">Fechar</button></div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5"><h2 className="text-lg font-semibold text-slate-900">Pedidos aguardando análise</h2><p className="mt-1 text-sm text-slate-600">Revise a justificativa e os acessos solicitados antes de decidir.</p></div>
      {items.length > 0 ? <ul className="grid gap-4">{items.map(item => {
        const selectedPermissions = approvedPermissions[item.id] ?? item.requestedPermissions;
        return <li key={item.id} className="rounded-xl border border-slate-200 p-4 sm:p-5"><article className="grid gap-4">
          <header className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"><div className="min-w-0"><h3 className="break-words text-lg font-semibold text-slate-900">{item.applicantName}</h3><p className="break-all text-sm text-slate-600">{item.email}</p></div><time className="text-sm text-slate-500">Recebida em {new Date(item.createdAt).toLocaleString()}</time></header>
          <div className="rounded-lg bg-slate-50 p-4"><h4 className="text-sm font-semibold text-slate-800">Motivo do pedido</h4><p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{item.justification}</p></div>
          <fieldset className="grid gap-2 rounded-lg border border-slate-200 p-4"><legend className="px-1 text-sm font-semibold text-slate-800">Acessos que serão concedidos</legend>{item.requestedPermissions.map(permission => <label className="flex min-h-10 items-center gap-3 rounded-md px-2 text-sm text-slate-700 hover:bg-slate-50" key={permission}><input className="size-4 accent-nss-blue" type="checkbox" checked={selectedPermissions.includes(permission)} onChange={event => setApprovedPermissions(previous => ({ ...previous, [item.id]: event.target.checked ? [...selectedPermissions, permission] : selectedPermissions.filter(value => value !== permission) }))} />{permissionLabel(permission)}</label>)}</fieldset>
          <label className={fieldClass}>Observação da decisão (opcional)<input className={inputClass} value={reason} onChange={event => setReason(event.target.value)} disabled={busy} placeholder="Inclua um contexto para esta decisão" /></label>
          <div className="grid gap-2 sm:flex sm:justify-end"><button className={`${buttonClass} border-emerald-700 text-emerald-800 hover:bg-emerald-50`} disabled={busy} onClick={() => { setPassword(""); setPendingDecision({ item, decision: "APPROVE" }); }}>Aprovar solicitação</button><button className={`${buttonClass} border-rose-700 text-rose-800 hover:bg-rose-50`} disabled={busy} onClick={() => { setPassword(""); setPendingDecision({ item, decision: "REJECT" }); }}>Recusar solicitação</button></div>
        </article></li>;
      })}</ul> : <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nenhuma solicitação aguardando análise.</p>}
      {(pageNumber > 0 || hasNext) && <nav className="mt-5 flex flex-col justify-between gap-2 border-t border-slate-200 pt-4 sm:flex-row" aria-label="Paginação das solicitações"><button className={buttonClass} disabled={busy || pageNumber === 0} onClick={() => void load(pageNumber - 1)}>Solicitações anteriores</button><span className="self-center text-sm text-slate-600">Página {pageNumber + 1}</span><button className={buttonClass} disabled={busy || !hasNext} onClick={() => void load(pageNumber + 1)}>Próximas solicitações</button></nav>}
    </section>
    <dialog ref={dialogRef} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl p-0 shadow-2xl backdrop:bg-slate-950/50" aria-labelledby="access-decision-title" aria-describedby="access-decision-description" onClose={() => { setPendingDecision(null); setPassword(""); }}>
      <form className="grid gap-4 p-5 sm:p-6" onSubmit={event => { event.preventDefault(); void decide(); }}><div><p className="text-sm font-semibold uppercase tracking-wide text-nss-blue">Confirmação segura</p><h2 id="access-decision-title" className="mt-1 text-xl font-bold text-slate-950">{pendingDecision?.decision === "APPROVE" ? "Confirmar aprovação" : "Confirmar recusa"}</h2><p id="access-decision-description" className="mt-2 text-sm leading-6 text-slate-600">Digite sua senha atual para confirmar a decisão para {pendingDecision?.item.applicantName}.</p></div><label className={fieldClass}>Senha atual<input className={inputClass} type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} disabled={busy} /></label><div className="grid gap-2 sm:grid-cols-2"><button className={buttonClass} type="button" disabled={busy} onClick={() => setPendingDecision(null)}>Voltar</button><button className={`${buttonClass} !bg-nss-blue !text-white hover:bg-nss-blue/90`} type="submit" disabled={busy}>{busy ? "Confirmando…" : "Confirmar decisão"}</button></div></form>
    </dialog>
  </main>;
}
