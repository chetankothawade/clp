import { z } from "zod";

const requiredString = (schema = z.string()) =>
  z.preprocess((value) => value ?? "", schema.trim().min(1, { message: "validation.required" }));

export default {
  toggle: z.object({
    user_id: z.union([z.coerce.number().int().positive(), z.string().uuid()]).optional(),
    userId: z.union([z.coerce.number().int().positive(), z.string().uuid()]).optional(),
    module_permission_id: z.coerce.number().int().positive().optional(),
    modulePermissionId: z.coerce.number().int().positive().optional(),
    module_id: z.coerce.number().int().positive().optional(),
    moduleId: z.coerce.number().int().positive().optional(),
    permission_id: z.coerce.number().int().positive().optional(),
    permissionId: z.coerce.number().int().positive().optional(),
    isChecked: z.union([z.boolean(), z.literal("true"), z.literal("false"), z.literal(1), z.literal(0), z.literal("1"), z.literal("0")]).optional(),
    checked: z.union([z.boolean(), z.literal("true"), z.literal("false"), z.literal(1), z.literal(0), z.literal("1"), z.literal("0")]).optional(),
  }),
  byUuid: z.object({
    uuid: requiredString(z.string()),
  }),
};
