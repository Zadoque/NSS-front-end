import { useState, type FormEvent } from "react";
import { requestJson } from "../../../shared/api/http";
import { BrandMark } from "../../../shared/brand/BrandMark";
import { PasswordField } from "../components/PasswordField";

export function ResetPasswordPage({ onDone }: { onDone: () => void }) {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") || "";
  const [email, setEmail] = useState(params.get("email") || "");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (password !== confirmation) { setError("As senhas não coincidem."); return; }
    setBusy(true);
    try { await requestJson("/auth/password-reset/complete", { method: "POST", body: JSON.stringify({ token, email, password }) }); setDone(true); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Link inválido ou expirado."); }
    finally { setBusy(false); }
  }
  return <main className="auth-page"><section className="card auth-card"><BrandMark /><h1>Nova senha</h1>{done ? <><p>Senha redefinida com sucesso.</p><button className="primary" onClick={onDone}>Ir para o login</button></> : !token ? <><p className="form-error" role="alert">Link inválido ou expirado.</p><button className="primary" onClick={onDone}>Voltar para o login</button></> : <form onSubmit={submit}><label htmlFor="reset-email">E-mail</label><input id="reset-email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /><label htmlFor="reset-password">Nova senha</label><PasswordField id="reset-password" label="Nova senha" autoComplete="new-password" minLength={12} value={password} onChange={event => setPassword(event.target.value)} required /><label htmlFor="reset-confirmation">Confirme a senha</label><PasswordField id="reset-confirmation" label="Confirme a senha" autoComplete="new-password" minLength={12} value={confirmation} onChange={event => setConfirmation(event.target.value)} required />{error && <p className="form-error" role="alert">{error}</p>}<button className="primary" disabled={busy}>{busy ? "Redefinindo…" : "Redefinir senha"}</button></form>}</section></main>;
}
