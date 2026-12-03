import { z } from "zod";

export const teamResponseSchema = z.object({
  team: z.array(z.object({
    id: z.string().min(1),
    displayName: z.string().min(1),
    role: z.string().min(1),
    description: z.string().nullable().optional(),
    photoAssetId: z.string().uuid().nullable().optional(),
    socialLinks: z.array(z.string()).default([]),
    visible: z.boolean(),
  })),
  revision: z.number().int().nonnegative(),
});

export type TeamMember = z.infer<typeof teamResponseSchema>["team"][number];
