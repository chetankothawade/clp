import { createValidateRequest } from "@loyalty/shared";
import { validationRegistry } from "../validations/index.js";

export const validateRequest = createValidateRequest(validationRegistry);
