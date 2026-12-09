import { useState, type FormEvent } from "react";
import { requestJson } from "../../../shared/api/http";
import { isLocalMock } from "../../../shared/api/runtime";
import { BrandMark } from "../../../shared/brand/BrandMark";

export function ForgotPasswordPage({ onBack }: { onBack: () => void }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [demoLink, setDemoLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await requestJson("/auth/password-reset/request", { method: "POST", body: JSON.stringify({ email }) }) as { demoToken?: string };
      setSent(true);
      if (isLocalMock && result.demoToken) setDemoLink(`/redefinir-senha?token=${encodeURIComponent(result.demoToken)}&email=${encodeURIComponent(email)}`);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível processar a solicitação."); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><section className="card auth-card"><BrandMark /><h1>Esqueci minha senha</h1>{sent ? <><p>Se o e-mail estiver cadastrado e ativo, enviaremos um link para redefinição.</p>{demoLink && <p><a href={demoLink}>Abrir link de redefinição da demonstração</a></p>}<button className="primary" onClick={onBack}>Voltar para o login</button></> : <form onSubmit={submit}><label htmlFor="reset-email">E-mail</label><input id="reset-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required />{error && <p className="form-error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy ? "Enviando…" : "Enviar link"}</button></form>}</section></main>;
}
