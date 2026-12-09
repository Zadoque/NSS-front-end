import type { FeatureCollection, Geometry } from "geojson";
import districtsMap from "../../data/assets/campos-districts.json";
import neighborhoodsMap from "../../data/assets/campos-neighborhoods.json";
import { municipalities } from "../../geography/coverage";
import type { EpidemiologyDataSource, EpidemiologyRequest, EpidemiologyResponse, EpidemiologyItem } from "../../domain/epidemiologyTypes";
import { CAMPOS_MUNICIPALITY_CODE, CAMPOS_SEAT_DISTRICT_CODE } from "../../geography/geographyDomain";

type TerritoryProperties = { territoryId: string; name: string; parentDistrictId?: string };
const districts = (districtsMap as FeatureCollection<Geometry, TerritoryProperties>).features;
const neighborhoods = (neighborhoodsMap as FeatureCollection<Geometry, TerritoryProperties>).features;
const availableMonthsByDiseaseAndYear: Record<string, Record<string, number[]>> = { DENG: { "2026": [1, 2] }, FMAC: { "2024": [1, 2], "2025": [1], "2026": [] }, TOXC: { "2023": [1], "2024": [1] } };

function response(request: EpidemiologyRequest, items: EpidemiologyItem[], total: number | null, mapped: number, unmapped: number, status: "AVAILABLE" | "UNAVAILABLE" | "PARTIAL"): EpidemiologyResponse {
  return { metric: "notifications", geography: request.geography, filters: { disease: request.disease, year: request.year, month: request.month, ...(request.sex ? { sex: request.sex } : {}), ...(request.ageBand ? { ageBand: request.ageBand } : {}) }, totalNotifications: total, coverage: { status, mappedNotificationsTotal: mapped, unmappedNotificationsTotal: unmapped } , items };
}

export const mockDataSource: EpidemiologyDataSource = {
  async listDiseases() { return ["DENG", "FMAC", "TOXC"]; },
  async getMetadata() { return { availableYears: [2023, 2024, 2025, 2026], availableMonthsByYear: { "2023": [1], "2024": [1, 2], "2025": [1], "2026": [1, 2] }, availableMonthsByDiseaseAndYear, municipalityOnlyScopes: [{ disease: "SIFA", year: 2025 }], publicationFingerprint: "DEMO" }; },
  async getAnimalMetadata() { return { sourceDataset: "ESPORO_HISTORICAL_GABRIEL", availableYears: [2025, 2026], availableMonthsByYear: { "2025": [8, 9, 10, 11, 12], "2026": [1, 2, 3, 4, 6, 7, 8, 9] }, publicationFingerprint: "DEMO-ANIMAL" }; },
  async getEpidemiology(request) {
    await new Promise((resolve) => setTimeout(resolve, 180));
    if (request.disease === "ESPORO") {
      if (request.year !== "ALL" && ![2025, 2026].includes(request.year)) return response(request, [], null, 0, 0, "UNAVAILABLE");
      if (request.year !== "ALL" && request.month !== "ALL" && !(request.year === 2025 ? [8, 9, 10, 11, 12] : [1, 2, 3, 4, 6, 7, 8, 9]).includes(request.month)) return response(request, [], null, 0, 0, "UNAVAILABLE");
      if (request.geography !== "MUNICIPALITY") return response(request, [], null, 0, 0, "UNAVAILABLE");
      const items = municipalities.slice(0, 8).map((item, index) => ({ code: item.cdMun, name: item.nmMun, notificationsTotal: [12, 8, 6, 4, 3, 2, 1, 1][index] }));
      return response(request, items, items.reduce((sum, item) => sum + item.notificationsTotal, 0), items.reduce((sum, item) => sum + item.notificationsTotal, 0), 0, "AVAILABLE");
    }
    const diseaseYears = availableMonthsByDiseaseAndYear[request.disease] ?? {};
    const yearMonths = request.year === "ALL" ? Object.values(diseaseYears).flat() : diseaseYears[String(request.year)] ?? [];
    if (!yearMonths.length || (request.month !== "ALL" && !yearMonths.includes(request.month))) {
      return response(request, [], null, 0, 0, "UNAVAILABLE");
    }
    if (request.disease === "DENG" && request.year === 2026 && request.month === 2) {
      return response(request, [], 0, 0, 0, "AVAILABLE");
    }
    if (request.geography === "MUNICIPALITY") {
      const items = municipalities.map((item) => ({ code: item.cdMun, name: item.nmMun, notificationsTotal: item.casesTotal }));
      return response(request, items, 265, 265, 0, "AVAILABLE");
    }
    if (request.geography === "DISTRICT" && request.municipalityCode === CAMPOS_MUNICIPALITY_CODE) {
      const items = districts.map((feature, index) => ({ code: String(feature.properties?.territoryId), name: String(feature.properties?.name), notificationsTotal: index === 0 ? 27 : index % 3 === 0 ? 0 : 4 + index }));
      return response(request, items, 120, 114, 6, "PARTIAL");
    }
    if (request.geography === "DISTRICT" && request.municipalityCode) {
      if (!municipalities.some((item) => item.cdMun === request.municipalityCode)) {
        return response(request, [], null, 0, 0, "UNAVAILABLE");
      }
      const code = `IBGE_DIST_${request.municipalityCode}05`;
      return response(request, [{ code, name: "Distrito principal", notificationsTotal: 4 }], 4, 4, 0, "AVAILABLE");
    }
    if (request.geography === "NEIGHBORHOOD" && request.municipalityCode === CAMPOS_MUNICIPALITY_CODE && request.districtCode === CAMPOS_SEAT_DISTRICT_CODE) {
      const items = neighborhoods.filter((feature) => feature.properties?.parentDistrictId === request.districtCode).map((feature, index) => ({ code: String(feature.properties?.territoryId), name: String(feature.properties?.name), notificationsTotal: index === 0 ? 0 : 1 + (index % 5), parentDistrictId: request.districtCode }));
      const mapped = items.reduce((total, item) => total + item.notificationsTotal, 0);
      return response(request, items, mapped + 2, mapped, 2, "PARTIAL");
    }
    if (request.geography === "NEIGHBORHOOD" && request.municipalityCode && request.districtCode) {
      if (!municipalities.some((item) => item.cdMun === request.municipalityCode)) {
        return response(request, [], null, 0, 0, "UNAVAILABLE");
      }
      const code = `IBGE_BAIRRO_${request.municipalityCode}0001`;
      return response(request, [{ code, name: "Bairro principal", notificationsTotal: 4, parentDistrictId: request.districtCode }], 4, 4, 0, "AVAILABLE");
    }
    return response(request, [], null, 0, 0, "UNAVAILABLE");
  },
};
