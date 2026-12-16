export type TokenKind =
  | "keyword"
  | "string"
  | "number"
  | "property"
  | "function"
  | "comment"
  | "selector"
  | "punctuation"
  | "plain";

export interface HighlightToken {
  text: string;
  kind: TokenKind;
}

const TS_KEYWORDS = new Set([
  "import",
  "from",
  "const",
  "let",
  "var",
  "export",
  "default",
  "function",
  "return",
]);

const VAPOR_FUNCTIONS = new Set([
  "defineStyles",
  "defineVar",
  "defineKeyframes",
  "defineTheme",
  "defineGlobalStyles",
]);

const TS_TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|`[^`]*`|"[^"]*"|'[^']*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_$][\w$]*(?=\s*:)|\b[A-Za-z_$][\w$]*\b|[{}()[\].,:;=?+\-*/<>]+)/g;

const CSS_TOKEN_REGEX =
  /(\/\*[\s\S]*?\*\/|@[a-z-]+|\.[A-Za-z_-][\w-]*|:[a-z-]+(?:\([^)]*\))?|--[\w-]+|[A-Za-z-]+(?=\s*:)|"[^"]*"|'[^']*'|\b\d+(?:\.\d+)?(?:px|rem|em|ms|s|%|deg)?\b|#[0-9a-fA-F]{3,8}|[{}():;,])/g;

export function tokenizeTsLine(line: string): HighlightToken[] {
  if (!line) {
    return [];
  }

  const tokens: HighlightToken[] = [];
  let lastIndex = 0;
  TS_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = TS_TOKEN_REGEX.exec(line)) !== null) {
    const index = match.index;
    if (index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, index), kind: "plain" });
    }

    const text = match[0];
    let kind: TokenKind = "plain";

    if (text.startsWith("//") || text.startsWith("/*")) {
      kind = "comment";
    } else if (
      text.startsWith('"') ||
      text.startsWith("'") ||
      text.startsWith("`")
    ) {
      kind = "string";
    } else if (/^\d/.test(text)) {
      kind = "number";
    } else if (VAPOR_FUNCTIONS.has(text)) {
      kind = "function";
    } else if (TS_KEYWORDS.has(text)) {
      kind = "keyword";
    } else if (/^[A-Za-z_$][\w$]*$/.test(text)) {
      const nextChar = line[index + text.length];
      kind = nextChar === ":" ? "property" : "plain";
    } else {
      kind = "punctuation";
    }

    tokens.push({ text, kind });
    lastIndex = index + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: "plain" });
  }

  return tokens;
}

export function tokenizeCssLine(line: string): HighlightToken[] {
  if (!line) {
    return [];
  }

  const tokens: HighlightToken[] = [];
  let lastIndex = 0;
  CSS_TOKEN_REGEX.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = CSS_TOKEN_REGEX.exec(line)) !== null) {
    const index = match.index;
    if (index > lastIndex) {
      tokens.push({ text: line.slice(lastIndex, index), kind: "plain" });
    }

    const text = match[0];
    let kind: TokenKind = "plain";

    if (text.startsWith("/*")) {
      kind = "comment";
    } else if (text.startsWith("@")) {
      kind = "keyword";
    } else if (text.startsWith(".") || text.startsWith(":")) {
      kind = "selector";
    } else if (text.startsWith("--")) {
      kind = "function";
    } else if (text.startsWith('"') || text.startsWith("'")) {
      kind = "string";
    } else if (text.startsWith("#") || /^\d/.test(text)) {
      kind = "number";
    } else if (/^[A-Za-z-]+$/.test(text)) {
      const nextChar = line[index + text.length];
      kind = nextChar === ":" ? "property" : "string";
    } else {
      kind = "punctuation";
    }

    tokens.push({ text, kind });
    lastIndex = index + text.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ text: line.slice(lastIndex), kind: "plain" });
  }

  return tokens;
}
