import { getJson, getPublicJson } from "../../../../shared/api/http";
import { realAuth } from "../../../auth/model/realAuth";
import type { EpidemiologyDataSource, EpidemiologyRequest, EpidemiologyResponse } from "../../domain/epidemiologyTypes";
import { animalEpidemiologyResponseSchema, animalMetadataResponseSchema, diseasesResponseSchema, epidemiologyResponseSchema, metadataResponseSchema } from "../epidemiologySchemas";
import { dailyCache } from "../../cache/dailyCache";

const readAnalytics = (path: string) => realAuth.getAccessToken() ? getJson(path) : getPublicJson(path);
const visibilityKey = () => realAuth.getSession()?.id ? `account:${realAuth.getSession()!.id}` : "public";

let metadataCache: Awaited<ReturnType<typeof readMetadata>> | null = null;
let metadataLoadedAt = 0;
let metadataRequest: Promise<Awaited<ReturnType<typeof readMetadata>>> | null = null;
let animalMetadataCache: Awaited<ReturnType<typeof readAnimalMetadata>> | null = null;
let animalMetadataLoadedAt = 0;
let animalMetadataRequest: Promise<Awaited<ReturnType<typeof readAnimalMetadata>>> | null = null;
async function readMetadata() {
  const value = await readAnalytics("/epidemiology/metadata");
  const parsed = metadataResponseSchema.safeParse(value);
  if (!parsed.success) throw new Error("Metadata inválida.");
  return parsed.data;
}
async function readAnimalMetadata() {
  const value = await readAnalytics("/animal/epidemiology/metadata?sourceDataset=ESPORO_HISTORICAL_GABRIEL");
  const parsed = animalMetadataResponseSchema.safeParse(value);
  if (!parsed.success) throw new Error("Metadata animal inválida.");
  return parsed.data;
}
async function currentAnimalMetadata() {
  if (animalMetadataCache && Date.now() - animalMetadataLoadedAt < 30_000) return animalMetadataCache;
  if (!animalMetadataRequest) animalMetadataRequest = readAnimalMetadata().then(value => { animalMetadataCache = value; animalMetadataLoadedAt = Date.now(); return value; }).finally(() => { animalMetadataRequest = null; });
  return animalMetadataRequest;
}
async function currentMetadata() {
  if (metadataCache && Date.now() - metadataLoadedAt < 30_000) return metadataCache;
  if (!metadataRequest) {
    metadataRequest = readMetadata().then((value) => {
      metadataCache = value;
      metadataLoadedAt = Date.now();
      return value;
    }).finally(() => { metadataRequest = null; });
  }
  return metadataRequest;
}

export function parseCases(value: unknown, request: EpidemiologyRequest): EpidemiologyResponse {
  const parsed = epidemiologyResponseSchema.safeParse(value);
  if (!parsed.success) throw new Error("Resposta epidemiológica inválida.");
  const items = parsed.data.items.map((item) => "code" in item
    ? { code: item.code, name: item.name, notificationsTotal: item.notificationsTotal, parentDistrictId: item.parentDistrictId ?? undefined }
    : { code: item.cdMun, name: item.nmMun, notificationsTotal: item.casesTotal, cdMun: item.cdMun, nmMun: item.nmMun, casesTotal: item.casesTotal });
  if (new Set(items.map((item) => item.code)).size !== items.length) throw new Error("Territórios duplicados na resposta epidemiológica.");
  const responseFilters = parsed.data.filters ?? parsed.data;
  if (responseFilters?.year != null && request.year !== "ALL" && responseFilters.year !== request.year) throw new Error("Filtros divergentes na resposta epidemiológica.");
  if (responseFilters?.month != null && request.month !== "ALL" && responseFilters.month !== request.month) throw new Error("Filtros divergentes na resposta epidemiológica.");
  return {
    metric: "notifications", geography: request.geography, filters: request,
    totalNotifications: parsed.data.totalNotifications ?? null,
    coverage: parsed.data.coverage ?? { status: "PARTIAL", mappedNotificationsTotal: 0, unmappedNotificationsTotal: 0 },
    items,
    sourceExtractedAt: parsed.data.sourceExtractedAt,
    addedAt: parsed.data.addedAt,
  };
}

export const apiDataSource: EpidemiologyDataSource = {
  async listDiseases() {
    const value = await getJson("/diseases");
    const parsed = diseasesResponseSchema.safeParse(value);
    if (!parsed.success) throw new Error("Lista de doenças inválida.");
    return parsed.data.items;
  },
  async getMetadata() {
    return currentMetadata();
  },
  async getAnimalMetadata() { return currentAnimalMetadata(); },
  async getEpidemiology(request: EpidemiologyRequest): Promise<EpidemiologyResponse> {
    if (request.disease === "ESPORO") {
      const animalMetadata = await currentAnimalMetadata();
      const params = new URLSearchParams({ sourceDataset: "ESPORO_HISTORICAL_GABRIEL" });
      if (request.year !== "ALL") params.set("competence", request.month === "ALL" ? String(request.year) : `${request.year}-${String(request.month).padStart(2, "0")}`);
      const path = `/animal/epidemiology/municipalities?${params}`;
      const cachePath = `${path}&publicationFingerprint=${encodeURIComponent(animalMetadata.publicationFingerprint)}`;
      const value = await dailyCache(`${visibilityKey()}:${cachePath}`, () => readAnalytics(path), (candidate): candidate is unknown => animalEpidemiologyResponseSchema.safeParse(candidate).success);
      const parsed = animalEpidemiologyResponseSchema.safeParse(value);
      if (!parsed.success) throw new Error("Resposta de esporotricose inválida.");
      const items = parsed.data.items.map(item => ({ code: item.municipalityIbgeCode, name: item.municipalityName ?? item.municipalityIbgeCode, notificationsTotal: item.notificationsTotal }));
      const status = parsed.data.coverage.status === "AVAILABLE" ? "AVAILABLE" : parsed.data.coverage.status === "UNAVAILABLE" || parsed.data.coverage.status === "NO_DATA" ? "UNAVAILABLE" : "PARTIAL";
      return { metric: "notifications", geography: "MUNICIPALITY", filters: { disease: request.disease, year: request.year, month: request.month }, totalNotifications: status === "UNAVAILABLE" ? null : items.reduce((sum, item) => sum + item.notificationsTotal, 0), coverage: { status, mappedNotificationsTotal: parsed.data.coverage.mappedRecords, unmappedNotificationsTotal: parsed.data.coverage.unknownTerritoryRecords }, items };
    }
    const metadata = await currentMetadata();
    const params = new URLSearchParams({ geography: request.geography, disease: request.disease });
    if (request.year !== "ALL") params.set("year", String(request.year));
    if (request.month !== "ALL") params.set("month", String(request.month));
    if (request.sex) params.set("sex", request.sex);
    if (request.ageBand) params.set("ageBand", request.ageBand);
    if (request.municipalityCode) params.set("municipalityCode", request.municipalityCode);
    if (request.districtCode) params.set("districtCode", request.districtCode);
    if (request.ufCode) params.set("ufCode", request.ufCode);
    if (request.regionCode) params.set("regionCode", request.regionCode);
    const endpoint = request.geography === "MUNICIPALITY"
      ? "municipalities"
      : request.geography === "DISTRICT"
        ? "districts"
        : request.geography === "NEIGHBORHOOD"
          ? "neighborhoods"
          : request.geography.toLowerCase();
    const path = `/epidemiology/${endpoint}?${params}`;
    const cachePath = `${path}&publicationFingerprint=${encodeURIComponent(metadata.publicationFingerprint)}`;
    const value = await dailyCache(`${visibilityKey()}:${cachePath}`, () => readAnalytics(path), (candidate): candidate is unknown => {
      try { parseCases(candidate, request); return true; } catch { return false; }
    });
    return parseCases(value, request);
  },
};
