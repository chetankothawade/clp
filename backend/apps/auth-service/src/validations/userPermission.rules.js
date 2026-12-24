import { z } from "zod";

const identifierSchema = z.union([
  z.string().trim().uuid({ message: "validation.invalid" }),
  z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }),
]);

const booleanFlagSchema = z.union([
  z.boolean(),
  z.literal("true"),
  z.literal("false"),
  z.literal(1),
  z.literal(0),
  z.literal("1"),
  z.literal("0"),
]);

export default {
  toggle: z
    .object({
      user_id: identifierSchema.optional(),
      userId: identifierSchema.optional(),
      module_permission_id: z.coerce.number().int().positive().optional(),
      modulePermissionId: z.coerce.number().int().positive().optional(),
      module_id: z.coerce.number().int().positive().optional(),
      moduleId: z.coerce.number().int().positive().optional(),
      permission_id: z.coerce.number().int().positive().optional(),
      permissionId: z.coerce.number().int().positive().optional(),
      isChecked: booleanFlagSchema.optional(),
      checked: booleanFlagSchema.optional(),
    })
    .refine((data) => data.user_id !== undefined || data.userId !== undefined, {
      message: "validation.required",
      path: ["user_id"],
    })
    .refine(
      (data) =>
        data.module_permission_id !== undefined ||
        data.modulePermissionId !== undefined ||
        ((data.module_id !== undefined || data.moduleId !== undefined) &&
          (data.permission_id !== undefined || data.permissionId !== undefined)),
      {
        message: "validation.required",
        path: ["module_permission_id"],
      }
    )
    .refine((data) => data.isChecked !== undefined || data.checked !== undefined, {
      message: "validation.required",
      path: ["isChecked"],
    }),
  byUuid: z.object({
    uuid: identifierSchema,
  }),
};
