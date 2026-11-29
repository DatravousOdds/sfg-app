/**
 * Shortens long text for a mailto: body. Outlook and the Windows shell cut links off around
 * 2,000 characters; the visitor's full text stays in the form for them to paste.
 */
export function shortenForDraft(text: string, max = 1200): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}…\n\n(Shortened to fit an email link. Please paste the rest from the form.)`;
}
