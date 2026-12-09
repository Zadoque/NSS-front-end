import { useEffect, useMemo, useState, type FormEvent } from "react";
import { getJson, requestJson } from "../../../shared/api/http";

type Clinic = { id: string; name: string; cityIbge?: string };
type Draft = {
  clinicId: string; notificationDate: string; speciesCode: string; sexCode: "M" | "F" | "i";
  castrationCode: string; ageValue: string; ageUnit: "YEARS" | "MONTHS" | "UNKNOWN";
  ageUnknownReason: string; breedName: string; mixedBreed: boolean;
  residenceMunicipalityIbge: string; residenceTerritoryCode: string; residenceTerritorySource: string;
  sourceDeclaration: boolean;
};
const initial: Draft = { clinicId: "", notificationDate: "", speciesCode: "", sexCode: "i", castrationCode: "", ageValue: "", ageUnit: "UNKNOWN", ageUnknownReason: "", breedName: "", mixedBreed: false, residenceMunicipalityIbge: "", residenceTerritoryCode: "", residenceTerritorySource: "", sourceDeclaration: false };
const steps = ["Clínica", "Notificação", "Animal", "Idade", "Residência", "Revisão"];
const speciesLabels: Record<string, string> = { "0": "Não informada", "1": "Felino", "2": "Canino" };
const castrationLabels: Record<string, string> = { "0": "Não informado", "1": "Não castrado", "2": "Castrado" };

export function VeterinaryNotificationPage({ onBack, canInviteClinicRepresentatives = false }: { onBack: () => void; canInviteClinicRepresentatives?: boolean }) {
  const [draft, setDraft] = useState<Draft>(initial);
  const [step, setStep] = useState(0);
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteReason, setInviteReason] = useState("");
  const [inviteStatus, setInviteStatus] = useState("");
  useEffect(() => {
    getJson("/clinics?page=0&size=60").then((value) => {
      const items = (value as { items?: unknown[] }).items ?? [];
      setClinics(items.filter((item): item is Clinic => typeof item === "object" && item !== null && typeof (item as Clinic).id === "string"));
    }).catch((cause) => setError(cause instanceof Error ? cause.message : "Não foi possível carregar as clínicas."));
  }, []);
  const selectedClinic = useMemo(() => clinics.find((clinic) => clinic.id === draft.clinicId), [clinics, draft.clinicId]);
  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((current) => ({ ...current, [key]: value }));
  const next = () => { setError(null); if (step === 0 && !draft.clinicId) return setError("Selecione a clínica."); if (step === 1 && (!draft.speciesCode || !draft.castrationCode)) return setError("Informe espécie e castração."); if (step === 5 && !draft.sourceDeclaration) return setError("Confirme a declaração da fonte."); setStep((current) => Math.min(5, current + 1)); };
  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const result = await requestJson("/animal/notifications", { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ ...draft, speciesCode: Number(draft.speciesCode), castrationCode: Number(draft.castrationCode), ageValue: draft.ageValue ? Number(draft.ageValue) : null }) });
      setSuccess(`Notificação registrada: ${(result as { protocol?: string }).protocol ?? "protocolo gerado"}.`); setDraft(initial); setStep(0);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível enviar a notificação."); }
    finally { setBusy(false); }
  };
  async function inviteRepresentative(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(null); setInviteStatus("");
    try {
      if (!draft.clinicId) throw new Error("Selecione a clínica antes de convidar.");
      const result = await requestJson(`/clinics/${draft.clinicId}/invitations`, { method: "POST", headers: { "Idempotency-Key": crypto.randomUUID() }, body: JSON.stringify({ email: inviteEmail.trim(), reason: inviteReason.trim() }) }) as { message?: string };
      setInviteStatus(`${result.message || "Convite registrado para processamento."} A entrega do e-mail ainda pode estar pendente.`); setInviteEmail(""); setInviteReason("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Não foi possível solicitar o convite."); }
  }
  return <main className="vet-page">
    <div className="page-intro"><button className="map-back" type="button" onClick={onBack}>← Voltar ao mapa</button><div className="section-label">VIGILÂNCIA ANIMAL</div><h1>Nova notificação veterinária</h1><p>Preencha as seis etapas. O rascunho permanece somente nesta sessão e não é persistido no navegador.</p></div>
    <nav className="vet-steps grid grid-cols-2 sm:flex" aria-label="Etapas da notificação">{steps.map((label, index) => <span key={label} aria-current={index === step ? "step" : undefined} className={index === step ? "active" : ""}>{index + 1}. {label}</span>)}</nav>
    <section className="card vet-card">
      {step === 0 && <><label>Clínica<select value={draft.clinicId} onChange={(event) => update("clinicId", event.target.value)}><option value="">Selecione uma clínica</option>{clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinic.name}{clinic.cityIbge ? ` · ${clinic.cityIbge}` : ""}</option>)}</select></label>{canInviteClinicRepresentatives && draft.clinicId && <section className="card admin-section"><h2>Convidar representante da clínica</h2><form onSubmit={event => void inviteRepresentative(event)}><label>E-mail do representante<input type="email" autoComplete="email" value={inviteEmail} onChange={event => setInviteEmail(event.target.value)} required /></label><label>Motivo<input value={inviteReason} onChange={event => setInviteReason(event.target.value)} /></label><button className="admin-action">Solicitar convite</button></form>{inviteStatus && <p className="form-success" role="status">{inviteStatus}</p>}</section>}</>}
      {step === 1 && <div className="vet-fields"><label>Data da notificação<input type="date" value={draft.notificationDate} onChange={(event) => update("notificationDate", event.target.value)} /></label><div className="vet-field"><label htmlFor="vet-species">Espécie</label><select id="vet-species" required value={draft.speciesCode} onChange={(event) => update("speciesCode", event.target.value)}><option value="">Selecione</option><option value="0">Não informada</option><option value="1">Felino</option><option value="2">Canino</option></select></div><label>Sexo<select value={draft.sexCode} onChange={(event) => update("sexCode", event.target.value as Draft["sexCode"])}><option value="i">Não informado</option><option value="F">Fêmea</option><option value="M">Macho</option></select></label><div className="vet-field"><label htmlFor="vet-castration">Castração</label><select id="vet-castration" required value={draft.castrationCode} onChange={(event) => update("castrationCode", event.target.value)}><option value="">Selecione</option><option value="0">Não informado</option><option value="1">Não castrado</option><option value="2">Castrado</option></select></div></div>}
      {step === 2 && <div className="vet-fields"><label>Raça<input value={draft.breedName} onChange={(event) => update("breedName", event.target.value)} /></label><label className="vet-check"><input type="checkbox" checked={draft.mixedBreed} onChange={(event) => update("mixedBreed", event.target.checked)} /> SRD / raça mista</label></div>}
... (+8 lines) [see remaining: rtk proxy git show HEAD:src/features/veterinary/pages/VeterinaryNotificationPage.tsx | tail -n +59]
