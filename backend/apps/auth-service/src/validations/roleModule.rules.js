import { z } from "zod";

const ROLES = ["super_admin", "admin", "user"];

export default {
  toggle: z.object({
    role: z.preprocess((value) => String(value ?? "").trim().toLowerCase(), z.enum(ROLES, { message: "validation.in" })),
    module_id: z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).optional(),
    moduleId: z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).optional(),
    enabled: z.boolean().optional(),
    checked: z.boolean().optional(),
  }).refine((data) => Boolean(data.module_id || data.moduleId), {
    message: "validation.required",
    path: ["module_id"],
  }).refine((data) => data.enabled !== undefined || data.checked !== undefined, {
    message: "validation.required",
    path: ["enabled"],
  }),
};
