import path from "path";

export function createI18nMiddleware(i18n, { logger, directory = path.join(process.cwd(), "locales") } = {}) {
  i18n.configure({
    locales: ["en"],
    directory,
    defaultLocale: "en",
    queryParameter: "lang",
    autoReload: process.env.NODE_ENV === "development",
    syncFiles: false,
    logWarnFn: (msg) => logger.warn({ msg }, "i18n warning"),
    logErrorFn: (msg) => logger.error({ msg }, "i18n error"),
  });

  return i18n.init;
}
