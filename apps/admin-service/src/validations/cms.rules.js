import { z } from "zod";

const CMS_STATUSES = ["active", "inactive"];
const SORT_FIELDS = ["id", "uuid", "title", "status", "createdAt"];
const SORT_DIRECTIONS = ["ASC", "DESC", "asc", "desc"];

const requiredString = (schema = z.string()) =>
  z.preprocess((value) => value ?? "", schema.trim().min(1, { message: "validation.required" }));

const uuidParam = requiredString(z.string().uuid({ message: "validation.invalid" }));
const statusField = z.preprocess((value) => value ?? "", z.enum(CMS_STATUSES, { message: "validation.in" }));
const optionalPositiveInteger = (max) =>
  z.preprocess(
    (value) => (value === undefined || value === "" ? undefined : value),
    z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).max(max, { message: "validation.max" }).optional()
  );

export default {
  list: z.object({
    page: optionalPositiveInteger(100000),
    limit: optionalPositiveInteger(100),
    search: z.string().trim().max(100, { message: "validation.max" }).optional(),
    sortedField: z.enum(SORT_FIELDS, { message: "validation.in" }).optional(),
    sortedBy: z.enum(SORT_DIRECTIONS, { message: "validation.in" }).optional(),
  }),
  create: z.object({
    title: requiredString(z.string().min(2, { message: "validation.min" }).max(50, { message: "validation.max" })),
    content: requiredString(z.string().max(50000, { message: "validation.max" })),
    status: z.enum(CMS_STATUSES, { message: "validation.in" }).optional(),
  }),
  update: z.object({
    uuid: uuidParam,
    title: requiredString(z.string().min(2, { message: "validation.min" }).max(50, { message: "validation.max" })),
    content: requiredString(z.string().max(50000, { message: "validation.max" })),
    status: z.enum(CMS_STATUSES, { message: "validation.in" }).optional(),
  }),
  get: z.object({ uuid: uuidParam }),
  delete: z.object({ uuid: uuidParam }),
  status: z.object({ uuid: uuidParam, status: statusField }),
};
