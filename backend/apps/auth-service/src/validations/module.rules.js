import { z } from "zod";

const STATUSES = ["active", "inactive"];
const YN = ["Y", "N"];
const SORT_FIELDS = ["id", "uuid", "name", "url", "seqNo", "status", "createdAt"];
const SORT_DIRECTIONS = ["ASC", "DESC", "asc", "desc"];

const requiredString = (schema = z.string()) =>
  z.preprocess((value) => value ?? "", schema.trim().min(1, { message: "validation.required" }));

const uuidParam = requiredString(z.string().uuid({ message: "validation.invalid" }));
const ynField = z.preprocess((value) => String(value ?? "").trim().toUpperCase(), z.enum(YN, { message: "validation.in" }));
const optionalPositiveInteger = (max) =>
  z.preprocess(
    (value) => (value === undefined || value === "" ? undefined : value),
    z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).max(max, { message: "validation.max" }).optional()
  );

const moduleFields = {
  name: requiredString(z.string().min(2, { message: "validation.min" }).max(50, { message: "validation.max" })),
  url: z.string().trim().max(100, { message: "validation.max" }).optional().default("#"),
  icon: z.string().trim().max(100, { message: "validation.max" }).optional().default("circle"),
  seq_no: z.coerce.number().int({ message: "validation.numeric" }).optional(),
  seqNo: z.coerce.number().int({ message: "validation.numeric" }).optional(),
  parent_id: z.coerce.number().int({ message: "validation.numeric" }).min(0).optional(),
  parentId: z.coerce.number().int({ message: "validation.numeric" }).min(0).optional(),
  is_permission: ynField.optional(),
  isPermission: ynField.optional(),
  is_sub_module: ynField.optional(),
  isSubModule: ynField.optional(),
};

const withModuleChecks = (schema) =>
  schema
    .refine((data) => data.seq_no !== undefined || data.seqNo !== undefined, { message: "validation.required", path: ["seq_no"] })
    .refine((data) => data.is_permission !== undefined || data.isPermission !== undefined, { message: "validation.required", path: ["is_permission"] })
    .refine((data) => data.is_sub_module !== undefined || data.isSubModule !== undefined, { message: "validation.required", path: ["is_sub_module"] });

export default {
  list: z.object({
    id: z.coerce.number().int().min(0).optional(),
    page: optionalPositiveInteger(100000),
    limit: optionalPositiveInteger(100),
    search: z.string().trim().max(100, { message: "validation.max" }).optional(),
    sortedField: z.enum(SORT_FIELDS, { message: "validation.in" }).optional(),
    sortedBy: z.enum(SORT_DIRECTIONS, { message: "validation.in" }).optional(),
  }),
  create: withModuleChecks(z.object(moduleFields)),
  update: withModuleChecks(z.object({ uuid: uuidParam, ...moduleFields })),
  delete: z.object({ uuid: uuidParam }),
  get: z.object({ uuid: uuidParam }),
  status: z.object({
    uuid: uuidParam,
    status: z.preprocess((value) => value ?? "", z.enum(STATUSES, { message: "validation.in" })),
  }),
};
