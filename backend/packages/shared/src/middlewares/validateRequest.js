const capitalizeFirst = (value) => {
  if (typeof value !== "string" || !value.length) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
};

export function createValidateRequest(validationRegistry) {
  return (key) => {
    return async (req, res, next) => {
      const [entity, action] = key.split(".");
      const rules = validationRegistry?.[entity]?.[action];

      if (!rules || typeof rules.safeParseAsync !== "function") {
        return res.status(500).json({
          success: false,
          message: req.__("error.internal"),
          ...(req.id ? { requestId: req.id } : {}),
        });
      }

      const isReadMethod = ["GET", "HEAD", "OPTIONS"].includes(req.method);
      const requestData = isReadMethod
        ? {
            ...req.query,
            ...req.params,
          }
        : {
            ...(req.body && typeof req.body === "object" ? req.body : {}),
            ...req.params,
          };

      const parsed = await rules.safeParseAsync(requestData);
      if (!parsed.success) {
        const errors = {};
        for (const issue of parsed.error.issues) {
          const field = issue.path?.[0] || "request";
          if (!errors[field]) {
            const params = {
              field: String(field),
              ...(typeof issue.minimum === "number" ? { min: issue.minimum } : {}),
              ...(typeof issue.maximum === "number" ? { max: issue.maximum } : {}),
            };
            errors[field] = capitalizeFirst(req.__(issue.message, params));
          }
        }

        return res.status(422).json({
          success: false,
          message: req.__("validation.error"),
          errors,
          ...(req.id ? { requestId: req.id } : {}),
        });
      }

      req.validated = parsed.data;
      return next();
    };
  };
}
