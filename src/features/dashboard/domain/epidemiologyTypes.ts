export type GeographyLevel = "REGION" | "STATE" | "MUNICIPALITY" | "DISTRICT" | "NEIGHBORHOOD";
export type CoverageStatus = "AVAILABLE" | "UNAVAILABLE" | "PARTIAL";
export type Metric = "notifications";
export type Sex = "M" | "F" | "I";
export type AgeBand = "LT1" | "01_04" | "05_09" | "10_14" | "15_19" | "20_39" | "40_59" | "60_64" | "65_69" | "70_74" | "75_79" | "80_PLUS";
export type PeriodFilter = number | "ALL";
export type EpidemiologyFilters = { disease: string; year: PeriodFilter; month: PeriodFilter; sex?: "M" | "F"; ageBand?: AgeBand };
export type EpidemiologyRequest = EpidemiologyFilters & { geography: GeographyLevel; municipalityCode?: string; districtCode?: string; ufCode?: string; regionCode?: string };
export type Coverage = { status: CoverageStatus; mappedNotificationsTotal: number; unmappedNotificationsTotal: number; territorialLevel?: "MUNICIPALITY_ONLY" | null; reason?: "NOTIFICATION_UNIT_NOT_PROVIDED_BY_SOURCE" | null };
export type EpidemiologyItem = {
  code: string;
  name: string;
  notificationsTotal: number;
  parentDistrictId?: string;
  /** Compatibility fields for the pre-envelope municipal adapter. */
  cdMun?: string;
  nmMun?: string;
  casesTotal?: number;
};
export type EpidemiologyResponse = { metric: Metric; geography: GeographyLevel; filters: EpidemiologyFilters; totalNotifications: number | null; coverage: Coverage; items: EpidemiologyItem[]; sourceExtractedAt?: string | null; addedAt?: string | null };
export type MunicipalityCases = EpidemiologyItem & { cdUf: string; nmUf: string; cdMun: string; nmMun: string; casesTotal: number };
export type MunicipalityCasesResponse = EpidemiologyResponse & { items: MunicipalityCases[] };
export interface EpidemiologyDataSource {
  listDiseases(): Promise<string[]>;
  getMetadata(): Promise<{ availableYears: number[]; availableMonthsByYear: Record<string, number[]>; availableMonthsByDiseaseAndYear?: Record<string, Record<string, number[]>>; animalAvailableYears?: number[]; animalPublicationFingerprint?: string; municipalityOnlyScopes: { disease: string; year: number }[]; publicationFingerprint: string }>;
  getAnimalMetadata?(): Promise<{ sourceDataset: string; publicationFingerprint: string; availableYears: number[]; availableMonthsByYear: Record<string, number[]> }>;
  getEpidemiology(request: EpidemiologyRequest): Promise<EpidemiologyResponse>;
}
export type MapLevel =
  "BRAZIL_REGIONS" | "SOUTHEAST_STATES" | "NATIONAL_STATES" | "RJ_MUNICIPALITIES" | "NATIONAL_MUNICIPALITIES" | "CAMPOS_MUNICIPALITY" | "CAMPOS_DISTRICTS" | "CAMPOS_NEIGHBORHOODS" | "MUNICIPALITY_DISTRICTS" | "MUNICIPALITY_NEIGHBORHOODS";
export type GeographySelection = {
  level: "region" | "state" | "municipality" | "district" | "neighborhood";
  code: string;
  name: string;
  municipalityCode?: string;
  districtCode?: string;
  /** False means the ranking item is descriptive only and has no map polygon. */
  geometryAvailable?: boolean;
};
