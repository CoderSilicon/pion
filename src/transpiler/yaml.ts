// PION -> YAML transpiler (emitter for the PION data model subset).
// Supports objects, arrays, strings, numbers, booleans, null.

import { isScalar, isPlainObject, type PionValue, type PionObject } from "../ast.ts";
import { parse } from "../parser.ts";

function quoteString(value: string): string {
  // Use JSON-style quoting for safe, unambiguous YAML scalar output.
  return JSON.stringify(value);
}

function scalarToYaml(value: string | number | boolean | null): string {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Cannot emit non-finite number ${value} as YAML`);
    return String(value);
  }
  return quoteString(value);
}

function writeValue(value: PionValue, indent: number, out: string[], inline = false): void {
  const pad = " ".repeat(indent);

  if (isScalar(value)) {
    out.push(`${inline ? "" : pad}${scalarToYaml(value)}`);
    return;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.push(`${inline ? "" : pad}[]`);
      return;
    }
    for (const item of value) {
      if (isScalar(item)) {
        out.push(`${pad}- ${scalarToYaml(item)}`);
      } else if (Array.isArray(item)) {
        if (item.length === 0) {
          out.push(`${pad}- []`);
        } else {
          out.push(`${pad}-`);
          writeValue(item, indent + 2, out);
        }
      } else if (isPlainObject(item)) {
        const entries = Object.entries(item);
        if (entries.length === 0) {
          out.push(`${pad}- {}`);
          continue;
        }
        const [firstKey, firstVal] = entries[0];
        if (isScalar(firstVal)) {
          out.push(`${pad}- ${firstKey}: ${scalarToYaml(firstVal)}`);
        } else if (Array.isArray(firstVal) && firstVal.length === 0) {
          out.push(`${pad}- ${firstKey}: []`);
        } else if (isPlainObject(firstVal) && Object.keys(firstVal).length === 0) {
          out.push(`${pad}- ${firstKey}: {}`);
        } else {
          out.push(`${pad}- ${firstKey}:`);
          writeValue(firstVal, indent + 4, out);
        }
        for (let i = 1; i < entries.length; i++) {
          const [k, v] = entries[i];
          writeMappingEntry(k, v, indent + 2, out);
        }
      }
    }
    return;
  }

  if (isPlainObject(value)) {
    if (Object.keys(value).length === 0) {
      out.push(`${inline ? "" : pad}{}`);
      return;
    }
    writeMapping(value, indent, out);
  }
}

function writeMappingEntry(key: string, value: PionValue, indent: number, out: string[]): void {
  const pad = " ".repeat(indent);
  if (isScalar(value)) {
    out.push(`${pad}${key}: ${scalarToYaml(value)}`);
    return;
  }
  if (Array.isArray(value) && value.length === 0) {
    out.push(`${pad}${key}: []`);
    return;
  }
  if (isPlainObject(value) && Object.keys(value).length === 0) {
    out.push(`${pad}${key}: {}`);
    return;
  }
  out.push(`${pad}${key}:`);
  writeValue(value, indent + 2, out);
}

function writeMapping(obj: PionObject, indent: number, out: string[]): void {
  for (const [key, value] of Object.entries(obj)) {
    writeMappingEntry(key, value, indent, out);
  }
}

export function transpilePionToYaml(source: string): string {
  const data = parse(source);
  return emitYaml(data);
}

export function emitYaml(value: PionValue): string {
  if (!isPlainObject(value)) throw new Error("Top-level YAML emission expects an object/mapping.");
  const out: string[] = [];
  writeMapping(value, 0, out);
  return out.join("\n") + (out.length ? "\n" : "");
}