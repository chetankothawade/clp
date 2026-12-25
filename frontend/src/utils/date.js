const pad2 = (num) => String(num).padStart(2, "0");

/**
 * Format a date/timestamp value in `DD/MM/YYYY HH:mm:ss` (`D/M/Y H:I:S`) format.
 */
export const formatDisplayDate = (value) => {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = date.getFullYear();
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  const seconds = pad2(date.getSeconds());

  return `${day}/${month}/${year} ${hours}:${minutes}:${seconds}`;
};
