// PION lexer: converts source text into indented, typed token lines.

import { PionError } from "./errors.ts";

export type TokenType =
  | "IDENT"
  | "STRING"
  | "INT"
  | "FLOAT"
  | "BOOL"
  | "NONE"
  | "EMPTY_OBJECT"
  | "EMPTY_LIST"
  | "EQUALS"
  | "COLON"
  | "DASH";

export interface Token {
  type: TokenType;
  value: string; // raw source token text
  column: number; // 1-based column
}

export interface SourceLine {
  number: number; // 1-based line number
  indent: number; // leading spaces
  tokens: Token[];
  raw: string;
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*/;
const NUMBER_RE = /^-?(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?/;

function stripComment(line: string): string {
  let inString = false;
  let escaped = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === "\\") escaped = true;
      else if (ch === '"') inString = false;
    } else if (ch === '"') {
      inString = true;
    } else if (ch === "#") {
      return line.slice(0, i);
    }
  }
  return line;
}

export function lexLine(raw: string, lineNumber: number): SourceLine | null {
  const noComment = stripComment(raw).replace(/\s+$/, "");
  const indentMatch = noComment.match(/^ */);
  const indent = indentMatch ? indentMatch[0].length : 0;

  // Tabs anywhere in leading whitespace are prohibited.
  const leading = raw.match(/^[\t ]*/)?.[0] ?? "";
  if (leading.includes("\t")) {
    throw new PionError(
      "IndentationError",
      "Tabs are not allowed for indentation; use spaces.",
      lineNumber,
      leading.indexOf("\t") + 1,
      raw,
    );
  }

  const body = noComment.slice(indent);
  if (body.length === 0) return null;

  const tokens: Token[] = [];
  let i = indent;

  while (i < noComment.length) {
    const rest = noComment.slice(i);
    const col = i + 1;

    const space = rest.match(/^[ ]+/);
    if (space) {
      i += space[0].length;
      continue;
    }

    if (rest[0] === '"') {
      let j = 1;
      let value = "";
      let closed = false;
      while (j < rest.length) {
        const ch = rest[j];
        if (ch === "\\") {
          const next = rest[j + 1];
          if (next === undefined) break;
          switch (next) {
            case '"':
              value += '"';
              break;
            case "\\":
              value += "\\";
              break;
            case "n":
              value += "\n";
              break;
            case "t":
              value += "\t";
              break;
            case "r":
              value += "\r";
              break;
            case "0":
              value += "\0";
              break;
            default:
              throw new PionError(
                "SyntaxError",
                `Invalid escape sequence \\${next} in string`,
                lineNumber,
                col + j,
                raw,
              );
          }
          j += 2;
          continue;
        }
        if (ch === '"') {
          closed = true;
          j++;
          break;
        }
        if (ch === "\n") break;
        value += ch;
        j++;
      }
      if (!closed) {
        throw new PionError(
          "SyntaxError",
          "Unterminated string literal",
          lineNumber,
          col,
          raw,
        );
      }
      tokens.push({ type: "STRING", value, column: col });
      i += j;
      continue;
    }

    if (rest[0] === "=") {
      tokens.push({ type: "EQUALS", value: "=", column: col });
      i += 1;
      continue;
    }
    if (rest[0] === ":") {
      tokens.push({ type: "COLON", value: ":", column: col });
      i += 1;
      continue;
    }
    if (rest[0] === "-") {
      // A dash is a list marker only at token position 0 of the line;
      // elsewhere it may start a negative number.
      if (tokens.length === 0) {
        tokens.push({ type: "DASH", value: "-", column: col });
        i += 1;
        continue;
      }
      // fall through to number parsing for negative numbers
    }

    const num = rest.match(NUMBER_RE);
    if (num && (rest[0] === "-" || /[0-9.]/.test(rest[0]))) {
      const rawNum = num[0];
      const isFloat = /[.eE]/.test(rawNum);
      tokens.push({ type: isFloat ? "FLOAT" : "INT", value: rawNum, column: col });
      i += rawNum.length;
      continue;
    }

    const ident = rest.match(IDENT_RE);
    if (ident) {
      const word = ident[0];
      let type: TokenType = "IDENT";
      if (word === "True" || word === "False") type = "BOOL";
      else if (word === "None") type = "NONE";
      else if (word === "EmptyObject") type = "EMPTY_OBJECT";
      else if (word === "EmptyList") type = "EMPTY_LIST";
      tokens.push({ type, value: word, column: col });
      i += word.length;
      continue;
    }

    const bad = rest.match(/^\S+/)?.[0] ?? rest[0];
    throw new PionError(
      "SyntaxError",
      `Unexpected token '${bad}'`,
      lineNumber,
      col,
      raw,
    );
  }

  return { number: lineNumber, indent, tokens, raw };
}

export function lex(source: string): SourceLine[] {
  const normalized = source.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  const rawLines = normalized.split("\n");
  const lines: SourceLine[] = [];
  for (let idx = 0; idx < rawLines.length; idx++) {
    const line = lexLine(rawLines[idx], idx + 1);
    if (line) lines.push(line);
  }
  return lines;
}