// src/utils/helpers.jsx
import i18n from "../i18n";

/**
 * PHONE HELPERS
 */
export const formatPhone = (value = "") => {
  const digits = value.replace(/\D/g, "");

  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
};

export const isValidPhone = (value = "") => {
  const digits = value.replace(/\D/g, "");
  return digits.length === 10;
};

/**
 * VALIDATION HELPERS
 */
export const emailPattern = /^\S+@\S+$/i;

export const passwordPattern = /(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}/;

/**
 * GENERAL FORMATTERS
 */
export const capitalize = (value = "") =>
  value.charAt(0).toUpperCase() + value.slice(1);

// Replace underscores with spaces and capitalize each word
export const formatString = (str = "") =>
  str
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

export const currentYear = new Date().getFullYear();

export const formatDisplayDate = (value, locale) => {
  if (!value) return "-";
  try {
    const resolvedLocale =
      locale || i18n?.resolvedLanguage || i18n?.language || undefined;
    return new Intl.DateTimeFormat(resolvedLocale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
};

export const formatCurrency = (value, currency = "INR", locale) => {
  const num = Number(value);
  const safeNum = Number.isFinite(num) ? num : 0;
  try {
    const resolvedLocale =
      locale || i18n?.resolvedLanguage || i18n?.language || undefined;
    return new Intl.NumberFormat(resolvedLocale, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeNum);
  } catch {
    return safeNum.toFixed(2);
  }
};

const BLOCKED_TAGS = new Set(["script", "style", "iframe", "object", "embed", "form", "link", "meta", "base"]);
const URL_ATTRS = new Set(["href", "src", "xlink:href", "action", "formaction"]);

export const sanitizeHtmlContent = (html = "") => {
  if (!html || typeof html !== "string") return "";

  if (typeof DOMParser === "undefined") {
    return html.replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "");
  }

  const doc = new DOMParser().parseFromString(html, "text/html");
  const elements = Array.from(doc.body.querySelectorAll("*"));

  for (const el of elements) {
    const tag = el.tagName.toLowerCase();
    if (BLOCKED_TAGS.has(tag)) {
      el.remove();
      continue;
    }

    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith("on")) {
        el.removeAttribute(attr.name);
      } else if (
        URL_ATTRS.has(name) &&
        (val.startsWith("javascript:") || val.startsWith("vbscript:") || val.startsWith("data:text/html"))
      ) {
        el.removeAttribute(attr.name);
      }
    }
  }

  return doc.body.innerHTML;
};
