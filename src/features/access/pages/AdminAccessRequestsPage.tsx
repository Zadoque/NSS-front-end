import { useEffect, useState } from "react";
import { z } from "zod";
import { getJson, requestJson } from "../../../shared/api/http";

type AccessRequest = { id: string; status: string; createdAt: string; applicantName: string; email: string; justification: string; requestedPermissions: string[] };
type AccessRequestPage = { items: AccessRequest[]; hasNext: boolean; totalElements: number };
const proofSchema = z.object({ proof: z.string().min(1) });

export function AdminAccessRequestsPage() {
  const [items, setItems] = useState<AccessRequest[]>([]);
  const [hasNext, setHasNext] = useState(false);
  const [pageNumber, setPageNumber] = useState(0);
  const [approvedPermissions, setApprovedPermissions] = useState<Record<string, string[]>>({});
  const [password, setPassword] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function load(nextPage = 0) {
    try { const result = await getJson(`/access-requests?page=${nextPage}&size=20`) as AccessRequestPage; setItems(result.items); setHasNext(result.hasNext); setPageNumber(nextPage); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível carregar a fila."); }
  }
  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function decide(item: AccessRequest, decision: "APPROVE" | "REJECT") {
    if (!password.trim()) { setError("Informe sua senha para confirmar a decisão."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const { proof } = proofSchema.parse(await requestJson("/auth/step-up", { method: "POST", body: JSON.stringify({ currentPassword: password }) }));
      await requestJson(`/access-requests/${item.id}/decision`, {
        method: "POST",
        headers: { "Idempotency-Key": crypto.randomUUID(), "X-Step-Up-Proof": proof },
        body: JSON.stringify({ decision, reason: reason.trim(), approvedPermissions: decision === "APPROVE" ? approvedPermissions[item.id] ?? item.requestedPermissions : [] }),
      });
      setPassword(""); setMessage("Decisão registrada. A notificação foi solicitada à fila de e-mails; a entrega ainda pode estar pendente."); await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível registrar a decisão."); }
    finally { setBusy(false); }
  }

  return <main><h1>Solicitações de acesso</h1><p>Solicitações com e-mail confirmado aguardando análise.</p>
    <label>Motivo da decisão<input value={reason} onChange={event => setReason(event.target.value)} disabled={busy} /></label>
    <label>Senha atual para confirmar a decisão<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} disabled={busy} /></label>
    {error && <p className="form-error" role="alert">{error}</p>}{message && <p className="form-success" role="status">{message}</p>}
    {items.map(item => <article className="card admin-section" key={item.id}><h2>{item.applicantName}</h2><p>{item.email}</p><p>{item.justification}</p><fieldset><legend>Permissões solicitadas</legend>{item.requestedPermissions.map(permission => <label key={permission}><input type="checkbox" checked={(approvedPermissions[item.id] ?? item.requestedPermissions).includes(permission)} onChange={event => setApprovedPermissions(previous => ({ ...previous, [item.id]: event.target.checked ? [...(previous[item.id] ?? item.requestedPermissions), permission] : (previous[item.id] ?? item.requestedPermissions).filter(value => value !== permission) }))} />{permission}</label>)}</fieldset><p>Recebida em {new Date(item.createdAt).toLocaleString()}</p><div className="admin-actions"><button className="primary" disabled={busy} onClick={() => void decide(item, "APPROVE")}>Aprovar</button><button className="admin-action" disabled={busy} onClick={() => void decide(item, "REJECT")}>Rejeitar</button></div></article>)}
    {!items.length && !error && <p>Nenhuma solicitação aguardando análise.</p>}{(pageNumber > 0 || hasNext) && <div className="admin-actions"><button className="admin-action" disabled={busy || pageNumber === 0} onClick={() => void load(pageNumber - 1)}>Anterior</button><button className="admin-action" disabled={busy || !hasNext} onClick={() => void load(pageNumber + 1)}>Próximas solicitações</button></div>}
  </main>;
}
