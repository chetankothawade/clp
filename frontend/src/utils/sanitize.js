const BLOCKED_TAGS = new Set([
  "script",
  "style",
  "iframe",
  "object",
  "embed",
  "form",
  "input",
  "button",
  "select",
  "textarea",
  "option",
  "link",
  "meta",
  "base",
  "svg",
  "math",
  "template",
  "noscript",
  "plaintext",
  "title",
  "xmp",
  "applet",
]);

const URL_ATTRS = new Set([
  "href",
  "src",
  "xlink:href",
  "action",
  "formaction",
  "poster",
  "data",
  "cite",
  "srcset",
  "background",
]);

const RASTER_DATA_IMAGE_RE = /^data:image\/(png|jpeg|jpg|gif|webp);base64,[a-z0-9+/=]+$/i;

// Strip control characters (e.g., tabs/newlines) before scheme checks to block obfuscated `java\tscript:` URLs.
const stripControlAndWhitespace = (value = "") =>
  Array.from(String(value))
    .filter((ch) => ch.charCodeAt(0) > 32 && ch.charCodeAt(0) !== 127)
    .join("");

/**
 * Validates URLs against an explicit safe scheme allowlist, blocking protocol-relative (`//`) and script URIs.
 */
export const isSafeUrl = (value = "", { allowDataImage = false, allowMailTel = false } = {}) => {
  const trimmed = String(value || "").trim();
  if (!trimmed) return false;

  const normalized = stripControlAndWhitespace(trimmed).toLowerCase();
  if (!normalized) return false;

  if (
    normalized.startsWith("//") ||
    normalized.startsWith("\\") ||
    normalized.startsWith("/\\")
  ) {
    return false;
  }

  if (
    normalized.startsWith("#") ||
    normalized.startsWith("/") ||
    normalized.startsWith("./") ||
    normalized.startsWith("../")
  ) {
    return true;
  }

  if (allowDataImage && RASTER_DATA_IMAGE_RE.test(normalized)) {
    return true;
  }

  const colonIdx = normalized.indexOf(":");
  if (colonIdx === -1) {
    return true;
  }

  const scheme = normalized.slice(0, colonIdx);
  if (scheme === "http" || scheme === "https") {
    return true;
  }
  if (allowMailTel && (scheme === "mailto" || scheme === "tel")) {
    return true;
  }

  return false;
};

export const encodePathSegment = (value) => encodeURIComponent(String(value ?? "").trim());

/**
 * Sanitizes CMS HTML by stripping executable tags/handlers, unsafe styles/URLs, and enforcing `noopener noreferrer`.
 */
export const sanitizeHtmlContent = (html = "") => {
  if (!html || typeof html !== "string") return "";

  if (typeof DOMParser === "undefined") {
    return html
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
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
      if (name.startsWith("on") || name === "srcdoc" || name === "srcset" || name === "formaction") {
        el.removeAttribute(attr.name);
        continue;
      }

      if (name === "style") {
        const cleanStyle = stripControlAndWhitespace(attr.value).toLowerCase();
        if (cleanStyle.includes("expression(") || cleanStyle.includes("url(") || cleanStyle.includes("javascript:")) {
          el.removeAttribute(attr.name);
        }
        continue;
      }

      if (URL_ATTRS.has(name)) {
        const safe = isSafeUrl(attr.value, {
          allowDataImage: name === "src" && tag === "img",
          allowMailTel: name === "href" && tag === "a",
        });
        if (!safe) {
          el.removeAttribute(attr.name);
        }
      }
    }

    if (tag === "a") {
      const target = el.getAttribute("target");
      if (target && !["_blank", "_self"].includes(target.toLowerCase())) {
        el.removeAttribute("target");
      }
      if (el.getAttribute("target")?.toLowerCase() === "_blank") {
        el.setAttribute("rel", "noopener noreferrer");
      }
    }
  }

  return doc.body.innerHTML;
};
