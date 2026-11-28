export type GmailMessagePart = {
  mimeType?: string;
  filename?: string;
  headers?: { name: string; value: string }[];
  body?: { data?: string; size?: number };
  parts?: GmailMessagePart[];
};

export type ParsedEmailContent = {
  text: string;
  links: string[];
};

const MAX_SOURCE_CHARS = 250_000;

function header(part: GmailMessagePart, name: string) {
  return part.headers?.find((h) => h.name.toLowerCase() === name.toLowerCase())?.value ?? "";
}

function decodeBase64Url(data: string) {
  const base64 = data.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function decodeQuotedPrintable(bytes: Uint8Array) {
  const source = Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
  const decoded = source.replace(/=\r?\n/g, "").replace(/=([0-9A-Fa-f]{2})/g, (_, hex: string) =>
    String.fromCharCode(Number.parseInt(hex, 16)),
  );
  return Uint8Array.from(decoded, (char) => char.charCodeAt(0));
}

function decodePartBody(part: GmailMessagePart) {
  const data = part.body?.data;
  if (!data) return "";
  let bytes = decodeBase64Url(data);
  if (header(part, "Content-Transfer-Encoding").toLowerCase().includes("quoted-printable")) {
    bytes = decodeQuotedPrintable(bytes);
  }
  const charset = header(part, "Content-Type").match(/charset\s*=\s*["']?([^;"'\s]+)/i)?.[1] ?? "utf-8";
  try {
    return new TextDecoder(charset).decode(bytes);
  } catch {
    return new TextDecoder("utf-8").decode(bytes);
  }
}

function decodeEntities(value: string) {
  const named: Record<string, string> = {
    amp: "&",
    apos: "'",
    gt: ">",
    lt: "<",
    nbsp: " ",
    quot: '"',
  };
  return value.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] === "#") {
      const hex = code[1]?.toLowerCase() === "x";
      const number = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(number) && number >= 0 && number <= 0x10ffff
        ? String.fromCodePoint(number)
        : entity;
    }
    return named[code.toLowerCase()] ?? entity;
  });
}

function htmlToText(html: string) {
  return decodeEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(script|style|head|svg)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|li|tr|h[1-6]|section|article|blockquote)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  );
}

function normalizeText(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[\u200b-\u200d\ufeff]/g, "")
    .replace(/[\t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function linksIn(value: string) {
  const matches = value.match(/https?:\/\/[^\s<>"']+/gi) ?? [];
  return matches.map((link) => link.replace(/[.,;!?]+$/, ""));
}

/** Converts Gmail's MIME payload into readable text without rendering email HTML. */
export function parseEmailContent(payload?: GmailMessagePart): ParsedEmailContent {
  if (!payload) return { text: "", links: [] };

  const plain: string[] = [];
  const html: string[] = [];
  const links = new Set<string>();

  function visit(part: GmailMessagePart) {
    for (const child of part.parts ?? []) visit(child);

    // Attachments are not message content; only text bodies are parsed.
    if (part.filename || !part.body?.data) return;
    const source = decodePartBody(part).slice(0, MAX_SOURCE_CHARS);
    for (const link of linksIn(source)) links.add(link);

    if (part.mimeType === "text/plain") plain.push(source);
    if (part.mimeType === "text/html") html.push(htmlToText(source));
  }

  visit(payload);
  return {
    text: normalizeText((plain.length > 0 ? plain : html).join("\n\n")),
    links: [...links].slice(0, 15),
  };
}
