import { useState, type FormEvent } from "react";
import { z } from "zod";
import { requestJson } from "../../../shared/api/http";

const acceptedSchema = z.object({ accepted: z.literal(true), message: z.string(), trackingHint: z.string().optional() });
const permissionChoices = {
  human: ["map.human.view"],
  animal: ["map.animal.view"],
  both: ["map.human.view", "map.animal.view"],
} as const;
type Purpose = keyof typeof permissionChoices;

export function AccessRequestPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [purpose, setPurpose] = useState<Purpose | "">("");
  const [confirmed, setConfirmed] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) { setError("Informe um nome com pelo menos 2 caracteres."); event.currentTarget.querySelector<HTMLInputElement>("#access-name")?.focus(); return; }
    if (reason.trim().length < 20) { setError("A justificativa deve ter pelo menos 20 caracteres, sem contar espaços nas extremidades."); event.currentTarget.querySelector<HTMLTextAreaElement>("#access-reason")?.focus(); return; }
    if (name.trim().length < 2) { setError("Informe um nome com pelo menos 2 caracteres."); event.currentTarget.querySelector<HTMLInputElement>("#access-name")?.focus(); return; }
    if (reason.trim().length < 20) { setError("A justificativa deve ter pelo menos 20 caracteres, sem contar espaços nas extremidades."); event.currentTarget.querySelector<HTMLTextAreaElement>("#access-reason")?.focus(); return; }
    if (!purpose) { setError("Selecione a finalidade do acesso."); return; }
    setError("");
    setReview(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!purpose || !confirmed || !privacy || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = acceptedSchema.parse(await requestJson("/public/access-requests", {
        method: "POST",
        body: JSON.stringify({ name: name.trim(), email: email.trim(), reason: reason.trim(), requestedPermissions: permissionChoices[purpose], reviewConfirmed: confirmed, privacyNoticeAcknowledged: privacy }),
      }));
      setMessage(`${response.message}${response.trackingHint ? ` Protocolo: ${response.trackingHint}.` : ""}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar a solicitação.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><section className="card auth-card access-request-card">
    <p className="eyebrow">PEDIDO DE ACESSO</p><h1>Solicitar acesso</h1>
    <p>Informe como pretende usar os painéis. A solicitação será revisada antes de qualquer permissão ser concedida.</p>
    {message ? <p className="form-success" role="status">{message}</p> : !review ? <form onSubmit={continueToReview}>
      <label htmlFor="access-name">Nome</label><input id="access-name" value={name} onChange={event => setName(event.target.value)} minLength={2} maxLength={150} autoComplete="name" required />
      <label htmlFor="access-email">E-mail</label><input id="access-email" type="email" value={email} onChange={event => setEmail(event.target.value)} autoComplete="email" required />
      <fieldset className="access-purpose"><legend>Finalidade do acesso</legend>
        <label><input type="radio" name="access-purpose" value="human" checked={purpose === "human"} onChange={() => setPurpose("human")} required /> Saúde humana</label>
        <label><input type="radio" name="access-purpose" value="animal" checked={purpose === "animal"} onChange={() => setPurpose("animal")} /> Saúde animal</label>
        <label><input type="radio" name="access-purpose" value="both" checked={purpose === "both"} onChange={() => setPurpose("both")} /> Ambas</label>
      </fieldset>
      <label htmlFor="access-reason">Justificativa</label><textarea id="access-reason" value={reason} onChange={event => setReason(event.target.value)} minLength={20} maxLength={4000} required aria-describedby="access-reason-help" />
      <p className="field-hint" id="access-reason-help"><strong>Não inclua dados pessoais.</strong> Explique a finalidade profissional ou de pesquisa, entre 20 e 4000 caracteres.</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary" type="submit">Revisar solicitação <span aria-hidden="true">→</span></button>
    </form> : <form onSubmit={submit}>
      <h2>Revise antes de enviar</h2>
      <dl className="access-review"><div><dt>Nome</dt><dd>{name}</dd></div><div><dt>E-mail</dt><dd>{email}</dd></div><div><dt>Finalidade</dt><dd>{purpose === "both" ? "Saúde humana e saúde animal" : purpose === "animal" ? "Saúde animal" : "Saúde humana"}</dd></div><div><dt>Justificativa</dt><dd>{reason}</dd></div></dl>
      <label className="access-check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} required /> Confirmo que revisei os dados desta solicitação.</label>
      <label className="access-check"><input type="checkbox" checked={privacy} onChange={event => setPrivacy(event.target.checked)} required /> Li o aviso de privacidade.</label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="access-actions"><button className="admin-action" type="button" disabled={busy} onClick={() => { setError(""); setConfirmed(false); setPrivacy(false); setReview(false); }}>Voltar e editar</button><button className="primary" type="submit" disabled={busy || !confirmed || !privacy}>{busy ? "Enviando…" : "Enviar solicitação"}</button></div>
    </form>}
  </section></main>;
}
