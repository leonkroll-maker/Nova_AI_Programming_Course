// Converts the HTML job descriptions returned by provider APIs into plain text.
// Output is plain text only (the UI inserts it with textContent / escaping), so this is
// about readability for the CV matcher, not about sanitising HTML for rendering.

export const MAX_DESCRIPTION_CHARS = 20000;

const NAMED_ENTITIES = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—",
  hellip: "…", bull: "•", middot: "·", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“",
  auml: "ä", ouml: "ö", uuml: "ü", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", szlig: "ß",
  eacute: "é", egrave: "è", agrave: "à", ccedil: "ç", copy: "©", reg: "®", euro: "€",
};

function decodeEntities(text) {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);/gi, (whole, body) => {
    if (body[0] === "#") {
      const code = body[1].toLowerCase() === "x" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    }
    return NAMED_ENTITIES[body] ?? NAMED_ENTITIES[body.toLowerCase()] ?? whole;
  });
}

function stripTags(html) {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\s*br\s*\/?>/gi, "\n")
    .replace(/<\s*li[^>]*>/gi, "\n• ")
    .replace(/<\/\s*(p|div|h[1-6]|ul|ol|tr|section|article)\s*>/gi, "\n")
    .replace(/<[^>]*>/g, " ");
}

// Some APIs (e.g. Greenhouse) return HTML that is itself entity-escaped
// ("&lt;p&gt;..."), so tags are stripped, entities decoded and, if decoding
// revealed new tags, stripped once more.
export function htmlToText(input, { maxChars = MAX_DESCRIPTION_CHARS } = {}) {
  if (typeof input !== "string" || !input.trim()) return null;
  let text = decodeEntities(stripTags(input));
  if (/<[a-z/][^>]*>/i.test(text)) text = decodeEntities(stripTags(text));
  text = text
    .replace(/\r/g, "")
    .replace(/[ \t\f\v ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!text) return null;
  return text.length > maxChars ? text.slice(0, maxChars) : text;
}

// Joins several optional HTML/text parts (e.g. description + requirements) into one description.
export function joinDescription(...parts) {
  const texts = parts.map((part) => htmlToText(part)).filter(Boolean);
  return texts.length ? texts.join("\n\n").slice(0, MAX_DESCRIPTION_CHARS) : null;
}
