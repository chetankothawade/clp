// src/utils/helpers.jsx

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

export const formatDisplayDate = (value) => {
  if (!value) return "-";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  } catch {
    return String(value);
  }
};
