import { useState, type FormEvent } from "react";
import type { AuthClient } from "../model/realAuth";
import { AuthLoginError } from "../model/realAuth";
import { isProdMock } from "../../dashboard/api/sources/dataSource";
import { PasswordField } from "../components/PasswordField";
import { BrandMark } from "../../../shared/brand/BrandMark";

export function LoginPage({ auth, demo, onSuccess }: { auth: AuthClient; demo: boolean; onSuccess: () => void }) {
  const [email, setEmail] = useState(demo ? "demo@nss.local" : "");
  const [password, setPassword] = useState(demo ? "NSS-DEMO-2026" : "");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionConflict, setSessionConflict] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement> | undefined, replaceExistingSession = false) {
    event?.preventDefault();
    setError("");
    setSessionConflict(false);
    setLoading(true);
    try {
      await auth.login(email, password, { replaceExistingSession });
      onSuccess();
    } catch (reason) {
      if (reason instanceof AuthLoginError && reason.code === "ACTIVE_SESSION") {
        setSessionConflict(true);
      } else {
        setError(reason instanceof Error ? reason.message : "Não foi possível entrar.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page" aria-busy={loading}>
      <section className="card auth-card" aria-labelledby="login-title">
        <BrandMark />
        <div className="section-label">{demo ? "ACESSO DEMONSTRAÇÃO" : "ACESSO RESTRITO"}</div>
        <h1 id="login-title">Entrar no NSS</h1>
        <p>{isProdMock ? "Acesso público ao snapshot de dados reais agregados. Não é necessário informar e-mail ou senha." : demo ? "Use a conta DEMO para acessar o mapa epidemiológico sintético." : "Entre com suas credenciais institucionais para acessar o mapa epidemiológico."}</p>
        <form onSubmit={submit}>
          {!isProdMock && <>
          <label htmlFor="email">E-mail</label>
          <input id="email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <label htmlFor="password">Senha</label>
          <PasswordField id="password" label="Senha" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          </>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {sessionConflict && <div className="form-error" role="alert">
            <p>Este usuário já está conectado em outra sessão. Deseja deslogar a outra sessão para entrar aqui?</p>
            <div className="auth-actions">
              <button className="primary" type="button" disabled={loading} onClick={() => void submit(undefined, true)}>Deslogar a outra sessão e entrar</button>
              <button type="button" disabled={loading} onClick={() => setSessionConflict(false)}>Voltar</button>
            </div>
          </div>}
          <button className="primary" type="submit" disabled={loading}>{loading ? "Entrando…" : isProdMock ? "Entrar na demonstração" : "Entrar"}</button>
          {loading && <p role="status">{isProdMock ? "Abrindo demonstração…" : "Validando suas credenciais…"}</p>}
        </form>
        {!demo && <a href="/esqueci-senha">Esqueci minha senha</a>}
        {demo && !isProdMock && <p className="demo-note"><strong>Credenciais DEMO</strong>demo@nss.local · NSS-DEMO-2026</p>}
        <a href="/">← Voltar à página inicial</a>
      </section>
    </main>
  );
}
