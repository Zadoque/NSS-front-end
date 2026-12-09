import { useState, type FormEvent } from "react";
import type { AuthClient } from "../model/realAuth";
import { AuthLoginError } from "../model/realAuth";
import { isProdMock } from "../../dashboard/api/sources/dataSource";
import { PasswordField } from "../components/PasswordField";
import { BrandMark } from "../../../shared/brand/BrandMark";
import { isLocalMock } from "../../../shared/api/runtime";

export function LoginPage({ auth, demo, onSuccess }: { auth: AuthClient; demo: boolean; onSuccess: () => void }) {
  const [email, setEmail] = useState(demo ? "demo@nss.local" : "");
  const [password, setPassword] = useState(isProdMock ? "123456" : "");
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
        {isLocalMock && <div className="mt-5 grid gap-2 border-t border-nss-border pt-4 text-sm"><p>Contas locais para testar os diferentes níveis de acesso:</p><button className="min-h-11 rounded-md border border-nss-blue bg-white px-3 text-left font-semibold text-nss-blue" type="button" onClick={() => setEmail("demo@nss.local")}>Usar conta de leitura</button><button className="min-h-11 rounded-md border border-nss-blue bg-white px-3 text-left font-semibold text-nss-blue" type="button" onClick={() => setEmail("admin@nss.local")}>Usar conta administrativa</button><a href="/primeiro-acesso?token=local-invite">Testar primeiro acesso</a></div>}
        {(!demo || isLocalMock) && <a className="mt-6 flex min-h-11 items-center justify-center rounded-md border border-nss-blue bg-white px-4 py-2 text-center text-sm font-semibold text-nss-blue transition-all duration-150 ease-out hover:scale-[1.02] hover:bg-nss-blue/5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue" href="/esqueci-senha">Esqueci minha senha</a>}
        <a className="mt-3 flex min-h-11 items-center justify-center rounded-md border border-nss-blue bg-white px-4 py-2 text-center text-sm font-semibold text-nss-blue transition-all duration-150 ease-out hover:scale-[1.02] hover:bg-nss-blue/5 active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:scale-100 motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue" href="/">← Voltar à página inicial</a>
      </section>
    </main>
  );
}
