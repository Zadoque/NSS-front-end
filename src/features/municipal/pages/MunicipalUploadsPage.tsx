import { useEffect, useState, type FormEvent } from "react";
import { getJson, requestJson } from "../../../shared/api/http";

type Upload = { id: string; municipalityIbge: string; disease: string; competence: string; sha256: string; status: string; effectiveLimitBytes: number };
type UploadPage = { items: Upload[]; page: number; size: number; totalElements: number };
type Toast = { kind: "success" | "error"; message: string };
const municipalityLabel = "Campos dos Goytacazes - RJ";
const municipalityIbge = "3301009";
const fieldClass = "grid gap-2 text-sm font-semibold text-slate-800";
const inputClass = "min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 shadow-sm outline-none transition focus:border-nss-blue focus:ring-2 focus:ring-nss-blue/20 disabled:cursor-not-allowed disabled:bg-slate-100";
const buttonClass = "inline-flex min-h-11 items-center justify-center rounded-lg border border-nss-blue bg-white px-4 py-2 text-center text-sm font-semibold text-nss-blue transition-colors hover:bg-nss-blue/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-nss-blue disabled:cursor-not-allowed disabled:opacity-50";

export function MunicipalUploadsPage({ onBack }: { onBack: () => void }) {
  const [municipality, setMunicipality] = useState("");
  const [disease, setDisease] = useState("ESPORO");
  const [competence, setCompetence] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [declared, setDeclared] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function load() {
    setLoading(true);
    try {
      const result = await getJson("/municipal/uploads?page=0&size=20") as UploadPage;
      setUploads(result.items ?? []);
    } catch (cause) {
      setToast({ kind: "error", message: cause instanceof Error ? cause.message : "Não foi possível carregar os envios." });
    } finally { setLoading(false); }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void load(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setToast(null);
    if (!file || !declared || municipality !== municipalityLabel) {
      setToast({ kind: "error", message: "Escolha Campos dos Goytacazes - RJ, selecione um arquivo e confirme a declaração de origem." });
      return;
    }
    setSending(true);
    const body = new FormData();
    body.append("municipalityIbge", municipalityIbge);
    body.append("disease", disease.trim());
    body.append("competence", competence);
    body.append("sourceDeclaration", String(declared));
    body.append("file", file);
    try {
      await requestJson("/municipal/uploads", { method: "POST", body, headers: { "Idempotency-Key": crypto.randomUUID() } });
      setFile(null);
      setDeclared(false);
      setToast({ kind: "success", message: "Arquivo recebido para validação. O recebimento não publica os dados automaticamente." });
      await load();
    } catch (cause) {
      setToast({ kind: "error", message: cause instanceof Error ? cause.message : "Não foi possível enviar o arquivo." });
    } finally { setSending(false); }
  }

  return <main className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-6 sm:px-6 lg:px-8">
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div><p className="text-sm font-semibold uppercase tracking-wide text-nss-blue">Dados municipais</p><h1 className="mt-1 text-2xl font-bold text-slate-950 sm:text-3xl">Envios municipais</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Envie uma planilha para conferência. O arquivo original permanece rastreável.</p></div>
      <button className={buttonClass} type="button" onClick={onBack}>← Voltar</button>
    </header>
    {toast && <div className={`fixed inset-x-4 top-4 z-50 mx-auto flex max-w-lg items-start gap-3 rounded-xl border p-4 shadow-lg sm:left-auto sm:right-6 sm:mx-0 ${toast.kind === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-950" : "border-rose-200 bg-rose-50 text-rose-950"}`} role={toast.kind === "error" ? "alert" : "status"} aria-live={toast.kind === "error" ? "assertive" : "polite"}><p className="flex-1 text-sm">{toast.message}</p><button className="rounded px-2 py-1 text-sm font-semibold hover:bg-black/5" onClick={() => setToast(null)} aria-label="Fechar aviso">Fechar</button></div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5"><h2 className="text-lg font-semibold text-slate-900">Enviar arquivo</h2><p className="mt-1 text-sm text-slate-600">Informe a doença e a competência e anexe uma planilha CSV ou Excel.</p></div>
      <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
        <label className={fieldClass}>Município<input className={inputClass} required list="municipalities" autoComplete="off" placeholder="Busque pelo nome do município" value={municipality} onChange={event => setMunicipality(event.target.value)} /><datalist id="municipalities"><option value={municipalityLabel} /></datalist><span className="text-xs font-normal text-slate-500">Por enquanto, disponível: {municipalityLabel}.</span></label>
        <label className={fieldClass}>Doença<input className={inputClass} required value={disease} onChange={event => setDisease(event.target.value)} /></label>
        <label className={fieldClass}>Competência<input className={inputClass} required type="month" value={competence} onChange={event => setCompetence(event.target.value)} /></label>
        <label className={fieldClass}>Arquivo CSV/XLS/XLSX<input className={`${inputClass} file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-semibold`} required type="file" accept=".csv,.xls,.xlsx" onChange={event => setFile(event.target.files?.[0] ?? null)} /></label>
        <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 text-sm leading-5 text-slate-700 sm:col-span-2"><input className="mt-1 size-4 accent-nss-blue" type="checkbox" checked={declared} onChange={event => setDeclared(event.target.checked)} />Declaro que o arquivo contém dados de origem municipal e está autorizado para envio.</label>
        <div className="sm:col-span-2"><button className={`${buttonClass} w-full !bg-nss-blue !text-white hover:bg-nss-blue/90 sm:w-auto`} type="submit" disabled={sending || municipality !== municipalityLabel || !file || !declared || !disease || !competence}>{sending ? "Enviando…" : "Enviar para conferência"}</button></div>
      </form>
    </section>
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" aria-labelledby="municipal-uploads-heading">
      <div className="mb-4"><h2 id="municipal-uploads-heading" className="text-lg font-semibold text-slate-900">Arquivos recebidos</h2><p className="mt-1 text-sm text-slate-600">Acompanhe os arquivos enviados por esta conta.</p></div>
      {loading && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600" role="status">Carregando envios…</p>}
      {!loading && !uploads.length && <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">Nenhum arquivo recebido para este usuário.</p>}
      {!loading && uploads.length > 0 && <ul className="grid gap-3">{uploads.map(upload => <li className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center" key={upload.id}><div className="min-w-0"><h3 className="font-semibold text-slate-900">{upload.disease} · {upload.municipalityIbge === municipalityIbge ? municipalityLabel : upload.municipalityIbge}</h3><p className="mt-1 text-sm text-slate-600">Competência: {upload.competence}</p><p className="mt-1 break-all text-xs text-slate-500">Identificador do arquivo: {upload.sha256}</p></div><span className="w-fit rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">{upload.status}</span></li>)}</ul>}
    </section>
  </main>;
}
