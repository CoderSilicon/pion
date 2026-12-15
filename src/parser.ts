// PION parser: converts lexed source lines into the PION data model.
// Grammar (indentation-based):
//   document  := mapping
//   mapping   := (key "=" scalar | key ":" block)*
//   list      := ("-" scalar | "-" block | "-" key "=" scalar ...)*
import { PionError } from "./errors.ts";
import { isScalar, type PionValue, type PionObject } from "./ast.ts";
import { lex, type SourceLine, type Token } from "./lexer.ts";

function err(line: SourceLine, message: string, type = "ParseError"): never {
  const col = line.tokens[0]?.column ?? 1;
  throw new PionError(type, message, line.number, col, line.raw);
}

function describe(token: Token): string {
  return token.type === "IDENT" ? `identifier '${token.value}'` : `'${token.value}'`;
}

function parseScalar(tokens: Token[], line: SourceLine): PionValue {
  if (tokens.length !== 1) {
    err(line, `Expected a single value, got ${tokens.length} tokens`);
  }
  const t = tokens[0];
  switch (t?.type) {
    case "STRING":
      return t.value;
    case "INT":
      return parseInt(t.value, 10);
    case "FLOAT":
      return parseFloat(t.value);
    case "BOOL":
      return t.value === "True";
    case "NONE":
      return null;
    case "EMPTY_OBJECT":
      return {};
    case "EMPTY_LIST":
      return [];
    default:
      err(line, `Invalid value ${describe(t)}. Strings must be double-quoted.`);
  }
}

interface ParserState {
  lines: SourceLine[];
  pos: number;
}

function peek(p: ParserState): SourceLine | undefined {
  return p.lines[p.pos];
}

function parseMapping(p: ParserState, indent: number): PionObject {
  const obj: PionObject = {};

  while (p.pos < p.lines.length) {
    const line = peek(p)!;
    if (line.indent < indent) break; // caller's block ended
    if (line.indent > indent) {
      err(line, `Unexpected indentation (expected ${indent} spaces, found ${line.indent})`, "IndentationError");
    }

    const tokens = line.tokens;
    const first = tokens[0];

    if (!first || first.type !== "IDENT") {
      err(line, `Expected a key at start of line, got ${first ? describe(first) : "nothing"}`);
    }
    if (Object.prototype.hasOwnProperty.call(obj, first.value)) {
      err(line, `Duplicate key '${first.value}'`);
    }

    const sep = tokens[1];
    if (!sep) {
      err(line, `Expected '=' or ':' after key '${first.value}'`);
    }

    if (sep.type === "EQUALS") {
      obj[first.value] = parseScalar(tokens.slice(2), line);
      p.pos++;
      continue;
    }

    if (sep.type === "COLON") {
      if (tokens.length !== 2) {
        err(line, "Unexpected tokens after ':'");
      }
      p.pos++;
      const next = peek(p);
      if (!next || next.indent <= indent) {
        obj[first.value] = {}; // empty block -> empty object
      } else {
        obj[first.value] = parseBlock(p, next.indent);
      }
      continue;
    }

    err(line, `Expected '=' or ':' after key '${first.value}', got ${describe(sep)}`);
  }

  return obj;
}

function parseList(p: ParserState, indent: number): PionValue[] {
  const items: PionValue[] = [];

  while (p.pos < p.lines.length) {
    const line = peek(p)!;
    if (line.indent < indent) break;
    if (line.indent > indent) {
      err(line, `Unexpected indentation (expected ${indent} spaces, found ${line.indent})`, "IndentationError");
    }

    const tokens = line.tokens;
    const first = tokens[0];
    if (!first || first.type !== "DASH") {
      err(line, `Expected '-' list item, got ${first ? describe(first) : "nothing"}`);
    }

    const rest = tokens.slice(1);

    // `-` alone: nested block follows on next line(s)
    if (rest.length === 0) {
      p.pos++;
      const next = peek(p);
      if (!next || next.indent <= indent) {
        err(line, "List item '-' must be followed by an indented block");
      }
      items.push(parseBlock(p, next.indent));
      continue;
    }

    // `- key = value` (inline object start) OR `- key:` (inline nested mapping start)
    if (rest[0]?.type === "IDENT" && (rest[1]?.type === "EQUALS" || rest[1]?.type === "COLON")) {
      p.pos++;
      items.push(parseInlineListObject(p, indent, rest, line));
      continue;
    }

    // `- <scalar>`
    items.push(parseScalar(rest, line));
    p.pos++;
  }

  return items;
}

function parseInlineListObject(
  p: ParserState,
  dashIndent: number,
  firstTokens: Token[],
  line: SourceLine,
): PionObject {
  const obj: PionObject = {};

  // Parse the first `key = value` / `key:` pair that appeared on the dash line.
  const key = firstTokens[0];
  const sep = firstTokens[1];
  if (!key) return obj;

  if (sep?.type === "EQUALS") {
    obj[key.value] = parseScalar(firstTokens.slice(2), line);
  } else if (sep?.type === "COLON") {
    if (firstTokens.length !== 2) err(line, "Unexpected tokens after ':'");
    const next = peek(p);
    if (!next || next.indent <= dashIndent) {
      obj[key.value] = {};
    } else {
      obj[key.value] = parseBlock(p, next.indent);
    }
  }

  // Continuation lines: same logical object, indented deeper than dash.
  // Accept any indent > dashIndent (pragmatic for hand-written PION).
  const next = peek(p);
  if (!next || next.indent <= dashIndent) return obj;
  if (next.tokens[0]?.type === "DASH") return obj; // sibling list item

  const contIndent = next.indent;
  const extra = parseMapping(p, contIndent);
  for (const [k, v] of Object.entries(extra)) {
    if (Object.prototype.hasOwnProperty.call(obj, k)) {
      throw new PionError("ParseError", `Duplicate key '${k}' in list item`, next.number, next.tokens[0]?.column ?? 1, next.raw);
    }
    obj[k] = v;
  }

  return obj;
}

function parseBlock(p: ParserState, indent: number): PionValue {
  const line = peek(p);
  if (!line) return {};
  if (line.tokens[0]?.type === "DASH") return parseList(p, indent);
  return parseMapping(p, indent);
}

export function parse(source: string): PionObject {
  const lines = lex(source);
  if (lines.length === 0) return {};

  const p: ParserState = { lines, pos: 0 };
  const first = lines[0];
  if (first.indent !== 0) {
    err(first, "Top-level content must not be indented", "IndentationError");
  }

  if (first.tokens[0]?.type === "DASH") {
    throw new PionError(
      "ParseError",
      "Top-level PION document must be a mapping (key/value pairs), not a list.",
      first.number,
      first.tokens[0].column,
      first.raw,
    );
  }

  const value = parseMapping(p, 0);
  if (p.pos < lines.length) {
    const leftover = lines[p.pos];
    err(leftover, "Unexpected content after end of document");
  }
  return value;
}