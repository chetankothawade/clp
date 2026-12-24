import { z } from "zod";

const requiredString = (schema = z.string()) =>
  z.preprocess((value) => value ?? "", schema.trim().min(1, { message: "validation.required" }));

export default {
  register: z.object({
    name: requiredString(z.string().min(2, { message: "validation.min" }).max(100, { message: "validation.max" })),
    email: requiredString(z.string().email({ message: "validation.email" }).max(150, { message: "validation.max" })),
    password: requiredString(z.string().min(8, { message: "validation.min" }).max(255, { message: "validation.max" })),
    phone: z.string().trim().max(20, { message: "validation.max" }).optional(),
  }),
  login: z.object({
    email: requiredString(z.string().email({ message: "validation.email" })),
    password: requiredString(z.string()),
  }),
  forgot_password: z.object({
    email: requiredString(z.string().email({ message: "validation.email" })),
  }),
  reset_password: z.object({
    token: requiredString(z.string().max(256, { message: "validation.max" })),
    password: requiredString(z.string().min(8, { message: "validation.min" }).max(255, { message: "validation.max" })),
  }),
};
