/**
 * Serialise structured data for a <script type="application/ld+json">
 * tag. Escaping < as \u003c stops a value containing </script> from
 * breaking out of the tag; JSON parsers read it back as <.
 */
export function jsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c')
}
