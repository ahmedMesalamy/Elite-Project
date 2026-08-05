/**
 * Next.js hands dynamic route segments over exactly as they appear in the URL,
 * still percent-encoded. For an ASCII slug like `classic-cotton-tee` that is
 * indistinguishable from the decoded value, so the difference goes unnoticed —
 * until a product is named in Arabic and its slug arrives as
 * `%D8%AA%D9%8A%D8%B4%D8%B1%D8%AA` instead of `تيشرت`, matches nothing in the
 * database, and 404s.
 *
 * Every route param compared against stored data has to come through here.
 * Query-string values do not: `searchParams` is parsed from URLSearchParams,
 * which decodes on the way in.
 */
export function decodeSlugParam(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    // Malformed escapes ("%", "%zz") make decodeURIComponent throw. A hand-typed
    // URL shouldn't crash the route — hand back the raw value and let the
    // lookup miss, which renders the normal not-found page.
    return value
  }
}
