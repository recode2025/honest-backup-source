export { getLocalizedContent as textOf } from '@/utils/locale';

// Excerpts are plain text even when the editor stores Markdown.
export function excerpt(markdown: string) {
  return markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^(?:#+|[-*>])\s+/gm, '')
    .replace(/(\*\*|__|`)/g, '')
    .trim().slice(0, 240);
}

export function publicationDate(date: Date, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(date);
}
