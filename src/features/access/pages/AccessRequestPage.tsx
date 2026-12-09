import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { requestJson } from "../../../shared/api/http";
import { isLocalMock } from "../../../shared/api/runtime";

const acceptedSchema = z.object({ accepted: z.literal(true), message: z.string(), trackingHint: z.string().optional(), demoTrackingUrl: z.string().optional() });
const permissionChoices = {
  human: ["map.human.view"],
  animal: ["map.animal.view"],
  both: ["map.human.view", "map.animal.view"],
} as const;
type Purpose = keyof typeof permissionChoices;
type Toast = { kind: "success" | "error"; message: string };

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
  const [demoTrackingUrl, setDemoTrackingUrl] = useState("");
  const [error, setError] = useState("");
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function copyTrackingLink() {
    try {
      await navigator.clipboard.writeText(new URL(demoTrackingUrl, window.location.origin).href);
      setToast({ kind: "success", message: "Link de acompanhamento copiado." });
    } catch {
      setToast({ kind: "error", message: "Não foi possível copiar o link. Você ainda pode abrir o endereço acima." });
    }
  }

  function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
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
        headers: { "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), reason: reason.trim(), requestedPermissions: permissionChoices[purpose], reviewConfirmed: confirmed, privacyNoticeAcknowledged: privacy }),
      }));
      setMessage(`${response.message}${response.trackingHint ? ` Guarde os dados de acompanhamento: ${response.trackingHint}.` : ""}`);
      if (isLocalMock) setDemoTrackingUrl(response.demoTrackingUrl ?? "");
      setToast({ kind: "success", message: "Confirme o e-mail enviado para que seu pedido de acesso seja efetivado." });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível enviar a solicitação.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="auth-page"><section className="card auth-card access-request-card">
    <p className="eyebrow">PEDIDO DE ACESSO</p><h1>Solicitar acesso</h1>
    <p>Informe como pretende usar os painéis. A solicitação será revisada antes de qualquer permissão ser concedida.</p>
    {toast && <div className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-xl border p-4 shadow-lg sm:left-auto sm:right-6 sm:mx-0 ${toast.kind === "success" ? "border-blue-200 bg-blue-50 text-blue-950" : "border-rose-200 bg-rose-50 text-rose-950"}`} role={toast.kind === "error" ? "alert" : "status"} aria-live={toast.kind === "error" ? "assertive" : "polite"}><p className="flex-1 text-sm">{toast.message}</p><button className="rounded px-2 py-1 text-sm font-semibold hover:bg-black/5" onClick={() => setToast(null)} aria-label="Fechar aviso">Fechar</button></div>}
    {message ? <><p className="form-success" role="status">{message}</p><p>O pedido foi registrado e só será efetivado após a confirmação do e-mail. A solicitação de envio não comprova que a mensagem foi entregue.</p>{demoTrackingUrl ? <div className="mt-4 grid gap-3"><a className="break-all" href={demoTrackingUrl}>Acompanhar esta solicitação de demonstração</a><button className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-nss-blue bg-white px-4 py-2 text-sm font-semibold text-nss-blue transition hover:bg-nss-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue sm:w-fit" type="button" onClick={() => void copyTrackingLink()}>Copiar link de acompanhamento</button></div> : <a href="/acompanhar-solicitacao">Acompanhar ou reenviar confirmação</a>}</> : !review ? <form onSubmit={continueToReview}>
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
