/** Capitalizes the first character of a string. */
export function capitalize(value: string) {
  return value.length ? value[0].toUpperCase() + value.slice(1) : value;
}

/** Truncates a video title to the requested maximum length. */
export function truncateVideoTitle(value?: string | null, maxLength = 18) {
  if (!value) return "";
  if (value.length > maxLength) return value.slice(0, maxLength) + "...";
  return value;
}

/** Escapes HTML special characters in a string to prevent XSS attacks. */
export const escapeHtmlAttribute = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

export const buildIframeCode = (src: string, title: string) =>
  `<iframe src="${escapeHtmlAttribute(src)}" width="640" height="360" style="padding: 0; margin: 0; border:0" allowfullscreen title="${escapeHtmlAttribute(title)}" ></iframe>`;
