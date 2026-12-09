import { useState, type FormEvent } from "react";
import { requestJson } from "../../../shared/api/http";
import { PasswordField } from "../../auth/components/PasswordField";

type Tracking = { id: string; status: string; createdAt: string; emailVerifiedAt: string | null };

export function AccessRequestTrackingPage() {
  const trackingParams = new URLSearchParams(window.location.search);
  const [protocol, setProtocol] = useState(trackingParams.get("protocol") ?? "");
  const [secret, setSecret] = useState(trackingParams.get("secret") ?? "");
  const [tracking, setTracking] = useState<Tracking | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function lookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage(""); setTracking(null);
    try {
      const query = new URLSearchParams({ protocol: protocol.trim(), secret: secret.trim() });
      setTracking(await requestJson(`/public/access-requests/status?${query}`) as Tracking);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível consultar o protocolo."); }
    finally { setBusy(false); }
  }

  async function resend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const query = new URLSearchParams({ protocol: protocol.trim() });
      const result = await requestJson(`/public/access-requests/resend?${query}`, { method: "POST" }) as { message?: string };
      setMessage(`${result.message || "Pedido de reenvio aceito."} Isso não confirma a entrega do e-mail.`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível solicitar o reenvio."); }
    finally { setBusy(false); }
  }

  return <main className="auth-page"><section className="card auth-card">
    <p className="eyebrow">ACOMPANHAMENTO</p><h1>Acompanhar solicitação</h1>
    <p>Use o protocolo e o segredo recebidos ao solicitar acesso. Mantenha o segredo privado.</p>
    <form onSubmit={lookup}>
      <label htmlFor="tracking-protocol">Protocolo</label><input id="tracking-protocol" placeholder="protocolo recebido no email" value={protocol} onChange={event => setProtocol(event.target.value)} required />
      <label htmlFor="tracking-secret">Segredo de acompanhamento</label><PasswordField id="tracking-secret" label="Segredo de acompanhamento" autoComplete="off" value={secret} onChange={event => setSecret(event.target.value)} required />
      <button className="primary" disabled={busy}>{busy ? "Consultando…" : "Consultar protocolo"}</button>
    </form>
    {tracking && <section aria-label="Resultado do acompanhamento"><h2>Status: {tracking.status}</h2><p>Solicitação criada em {new Date(tracking.createdAt).toLocaleString()}.</p><p>{tracking.emailVerifiedAt ? "E-mail confirmado." : "E-mail ainda não confirmado."}</p></section>}
    <form onSubmit={resend}><h2>Reenviar confirmação</h2><p>O pedido será processado sem revelar se há uma confirmação pendente.</p><label htmlFor="resend-protocol">Protocolo</label><input id="resend-protocol" value={protocol} onChange={event => setProtocol(event.target.value)} required /><button className="admin-action" disabled={busy}>{busy ? "Solicitando…" : "Solicitar reenvio"}</button></form>
    {message && <p className="form-success" role="status">{message}</p>}{error && <p className="form-error" role="alert">{error}</p>}
  </section></main>;
}
