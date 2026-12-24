import { z } from "zod";

export default {
  byUserId: z.object({
    userId: z.union([
      z.string().trim().uuid({ message: "validation.invalid" }),
      z.coerce.number().int({ message: "validation.numeric" }).positive({ message: "validation.numeric" }),
    ]),
  }),
};
