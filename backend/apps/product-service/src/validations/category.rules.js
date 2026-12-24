import { z } from "zod";

const CATEGORY_STATUSES = ["active", "inactive"];
const SORT_FIELDS = ["id", "uuid", "name", "parentId", "status", "createdAt"];
const SORT_DIRECTIONS = ["ASC", "DESC", "asc", "desc"];

const requiredString = (schema = z.string()) =>
  z.preprocess((value) => value ?? "", schema.trim().min(1, { message: "validation.required" }));

const uuidParam = requiredString(z.string().uuid({ message: "validation.invalid" }));
const statusField = z.preprocess((value) => value ?? "", z.enum(CATEGORY_STATUSES, { message: "validation.in" }));
const optionalPositiveInteger = (max) =>
  z.preprocess(
    (value) => (value === undefined || value === "" ? undefined : value),
    z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).max(max, { message: "validation.max" }).optional()
  );
const optionalParentId = z.preprocess(
  (value) => (value === undefined || value === "" || value === 0 || value === "0" ? null : value),
  z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }).nullable().optional()
);

export default {
  list: z.object({
    id: optionalPositiveInteger(1000000).optional(),
    page: optionalPositiveInteger(100000),
    limit: optionalPositiveInteger(100),
    search: z.string().trim().max(100, { message: "validation.max" }).optional(),
    sortedField: z.enum(SORT_FIELDS, { message: "validation.in" }).optional(),
    sortedBy: z.enum(SORT_DIRECTIONS, { message: "validation.in" }).optional(),
  }),
  create: z.object({
    name: requiredString(z.string().min(2, { message: "validation.min" }).max(255, { message: "validation.max" })),
    parentId: optionalParentId,
    status: z.enum(CATEGORY_STATUSES, { message: "validation.in" }).optional(),
  }),
  update: z.object({
    uuid: uuidParam,
    name: requiredString(z.string().min(2, { message: "validation.min" }).max(255, { message: "validation.max" })).optional(),
    parentId: optionalParentId,
    status: z.enum(CATEGORY_STATUSES, { message: "validation.in" }).optional(),
  }),
  get: z.object({ uuid: uuidParam }),
  delete: z.object({ uuid: uuidParam }),
  status: z.object({ uuid: uuidParam, status: statusField }),
};
