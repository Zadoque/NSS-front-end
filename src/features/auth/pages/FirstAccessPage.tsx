import { useEffect, useState, type FormEvent } from "react";
import { requestJson } from "../../../shared/api/http";
import { PasswordField } from "../components/PasswordField";
import { BrandMark } from "../../../shared/brand/BrandMark";

export function FirstAccessPage({ onDone }: { onDone: () => void }) {
  const token = new URLSearchParams(window.location.search).get("token") || "";
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      // The token is read once from the URL; this is the terminal invalid-link state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setError("Convite inválido ou expirado.");
      setLoading(false);
      return;
    }
    void requestJson(`/auth/first-access?token=${encodeURIComponent(token)}`)
      .then((details) => setEmail((details as { email: string }).email))
      .catch((x) => setError(x instanceof Error ? x.message : "Convite inválido ou expirado."))
      .finally(() => setLoading(false));
  }, [token]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirmation) {
      setError("As senhas não coincidem.");
      return;
    }
    try {
      await requestJson("/auth/first-access", { method: "POST", body: JSON.stringify({ token, email, name, password }) });
      setDone(true);
    } catch (x) {
      setError(x instanceof Error ? x.message : "Convite inválido");
    }
  }

  return (
    <main className="auth-page">
      <section className="card auth-card">
        <BrandMark />
        <h1>Primeiro acesso</h1>
        {done ? (
          <>
            <p>Cadastro concluído. Agora você pode entrar.</p>
            <button className="primary" onClick={onDone}>Ir para o login</button>
          </>
        ) : loading ? <p role="status">Validando convite…</p> : !email ? <p className="form-error">{error || "Convite inválido ou expirado."}</p> : (
          <form onSubmit={submit}>
            <p>Olá, <strong>{email}</strong>. Preencha os campos abaixo:</p>
            <label htmlFor="first-access-name">Nome</label>
            <input id="first-access-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
            <label htmlFor="first-access-password">Senha</label>
            <PasswordField id="first-access-password" label="Senha" minLength={12} value={password} onChange={(e) => setPassword(e.target.value)} required />
            <label htmlFor="first-access-confirmation">Confirme a senha</label>
            <PasswordField id="first-access-confirmation" label="Confirme a senha" minLength={12} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} required />
            {error && <p className="form-error">{error}</p>}
            <button className="primary">Criar acesso</button>
          </form>
        )}
      </section>
    </main>
  );
}
