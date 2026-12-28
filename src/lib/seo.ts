const DEFAULT_DESCRIPTION =
  'NihilPlus studies neglect-zero: cases where everyday reasoning diverges from classical logic.';

/** Turn HTML or plain text into a short meta description. */
export function metaDescription(source: string, fallback = DEFAULT_DESCRIPTION): string {
  const text = source
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, ' ')
    .trim();
  const value = text || fallback;
  if (value.length <= 160) return value;
  const clipped = value.slice(0, 157).replace(/\s+\S*$/, '');
  return `${clipped || value.slice(0, 157)}…`;
}
