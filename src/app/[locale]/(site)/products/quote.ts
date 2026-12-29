export const quoteLimit = 10;

// Only public product IDs travel between the catalog and the inquiry form.
export function quoteIds(value?: string | null) {
  if (!value || value.length > quoteLimit * 11) return [];
  const ids = value.split(',').filter(part => /^[1-9]\d{0,9}$/.test(part)).map(Number);
  return [...new Set(ids.filter(id => id <= 2147483647))].slice(0, quoteLimit);
}
