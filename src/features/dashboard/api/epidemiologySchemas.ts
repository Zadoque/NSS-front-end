import { z } from "zod";

const itemSchema = z.union([
  z.object({
    code: z.string().min(1),
    name: z.string(),
    notificationsTotal: z.number().int().nonnegative(),
    parentDistrictId: z.string().nullable().optional(),
  }),
  z.object({
    cdMun: z.string().min(1),
    nmMun: z.string(),
    casesTotal: z.number().int().nonnegative(),
  }),
]);

export const epidemiologyResponseSchema = z.object({
  items: z.array(itemSchema),
  year: z.union([z.number().int(), z.literal("ALL")]).nullable().optional(),
  month: z.union([z.number().int(), z.literal("ALL")]).nullable().optional(),
  totalNotifications: z.number().int().nonnegative().nullable().optional(),
  coverage: z.object({
    status: z.enum(["AVAILABLE", "UNAVAILABLE", "PARTIAL"]),
    mappedNotificationsTotal: z.number().int().nonnegative(),
    unmappedNotificationsTotal: z.number().int().nonnegative(),
    territorialLevel: z.literal("MUNICIPALITY_ONLY").nullable().optional(),
    reason: z.literal("NOTIFICATION_UNIT_NOT_PROVIDED_BY_SOURCE").nullable().optional(),
  }).optional(),
  filters: z.object({ year: z.union([z.number().int(), z.literal("ALL")]).nullable().optional(), month: z.union([z.number().int(), z.literal("ALL")]).nullable().optional() }).optional(),
  sourceExtractedAt: z.string().datetime({ offset: true }).nullable().optional(),
  addedAt: z.string().datetime({ offset: true }).nullable().optional(),
});

export const diseasesResponseSchema = z.object({ items: z.array(z.string().min(1)) });

export const metadataResponseSchema = z.object({
  availableYears: z.array(z.number().int()),
  availableMonthsByYear: z.record(z.string(), z.array(z.number().int().min(1).max(12))),
  availableMonthsByDiseaseAndYear: z.record(z.string(), z.record(z.string(), z.array(z.number().int().min(1).max(12)))),
  municipalityOnlyScopes: z.array(z.object({ disease: z.string().min(1), year: z.number().int() })).default([]),
  publicationFingerprint: z.string().min(1).default("UNAVAILABLE"),
});

export const animalMetadataResponseSchema = z.object({
  sourceDataset: z.literal("ESPORO_HISTORICAL_GABRIEL"),
  publicationFingerprint: z.string().min(1),
  availableYears: z.array(z.number().int()),
  availableMonthsByYear: z.record(z.string(), z.array(z.number().int().min(1).max(12))),
});

export const animalEpidemiologyResponseSchema = z.object({
  sourceDataset: z.literal("ESPORO_HISTORICAL_GABRIEL"),
  coverage: z.object({ status: z.string(), mappedRecords: z.number().int().nonnegative(), unknownTerritoryRecords: z.number().int().nonnegative() }),
  items: z.array(z.object({ municipalityIbgeCode: z.string().min(1), municipalityName: z.string().optional(), notificationsTotal: z.number().int().nonnegative() })),
});
