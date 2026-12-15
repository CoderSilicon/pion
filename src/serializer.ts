// PION formatter/emitter: converts PION data model values into canonical PION source.

import { isScalar, isPlainObject, type PionValue, type PionObject } from "./ast.ts";

export class PionSerializeError extends Error {
  constructor(message: string) {
    super(`PION serialization error: ${message}`);
    this.name = "PionSerializeError";
  }
}

function escapeString(value: string): string {
  return (
    '"' +
    value
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t")
      .replace(/\r/g, "\\r")
      .replace(/\0/g, "\\0") +
    '"'
  );
}

export function formatScalar(value: string | number | boolean | null): string {
  if (value === null) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new PionSerializeError(`Cannot serialize non-finite number ${value}`);
    }
    return String(value);
  }
  if (typeof value === "string") return escapeString(value);
  throw new PionSerializeError(`Cannot serialize value of type ${typeof value}`);
}

const IDENT_RE = /^[A-Za-z_][A-Za-z0-9_]*$/;

function assertValidKey(key: string): void {
  if (!IDENT_RE.test(key)) {
    throw new PionSerializeError(
      `Key '${key}' is not a valid PION identifier. Keys must match [A-Za-z_][A-Za-z0-9_]*.`,
    );
  }
}

function writeEntry(
  pad: string,
  key: string,
  value: PionValue,
  spaces: number,
  out: string[],
): void {
  assertValidKey(key);

  if (isScalar(value)) {
    out.push(`${pad}${key} = ${formatScalar(value)}`);
    return;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      out.push(`${pad}${key} = EmptyList`);
      return;
    }
    out.push(`${pad}${key}:`);
    writeList(value, spaces + 4, out);
    return;
  }

  if (isPlainObject(value)) {
    if (Object.keys(value).length === 0) {
      out.push(`${pad}${key} = EmptyObject`);
      return;
    }
    out.push(`${pad}${key}:`);
    writeMapping(value, spaces + 4, out);
    return;
  }

  throw new PionSerializeError(`Unsupported value for key '${key}'`);
}

function writeMapping(obj: PionObject, spaces: number, out: string[]): void {
  const pad = " ".repeat(spaces);
  for (const [key, value] of Object.entries(obj)) {
    writeEntry(pad, key, value, spaces, out);
  }
}

function writeList(items: PionValue[], spaces: number, out: string[]): void {
  const pad = " ".repeat(spaces);

  for (const item of items) {
    if (isScalar(item)) {
      out.push(`${pad}- ${formatScalar(item)}`);
      continue;
    }

    if (Array.isArray(item)) {
      if (item.length === 0) {
        out.push(`${pad}- EmptyList`);
      } else {
        out.push(`${pad}-`);
        writeList(item, spaces + 4, out);
      }
      continue;
    }

    if (isPlainObject(item)) {
      const entries = Object.entries(item);
      if (entries.length === 0) {
        out.push(`${pad}- EmptyObject`);
        continue;
      }

      // Inline the first entry on the `-` line for readability.
      const [firstKey, firstValue] = entries[0];
      assertValidKey(firstKey);

      if (isScalar(firstValue)) {
        out.push(`${pad}- ${firstKey} = ${formatScalar(firstValue)}`);
      } else if (Array.isArray(firstValue)) {
        if (firstValue.length === 0) {
          out.push(`${pad}- ${firstKey} = EmptyList`);
        } else {
          out.push(`${pad}- ${firstKey}:`);
          writeList(firstValue, spaces + 4, out);
        }
      } else if (isPlainObject(firstValue)) {
        if (Object.keys(firstValue).length === 0) {
          out.push(`${pad}- ${firstKey} = EmptyObject`);
        } else {
          out.push(`${pad}- ${firstKey}:`);
          writeMapping(firstValue, spaces + 4, out);
        }
      } else {
        throw new PionSerializeError(`Unsupported value for key '${firstKey}'`);
      }

      // Remaining entries align under the first entry.
      const contPad = " ".repeat(spaces + 2);
      for (let i = 1; i < entries.length; i++) {
        const [key, value] = entries[i];
        writeEntry(contPad, key, value, spaces + 2, out);
      }
      continue;
    }

    throw new PionSerializeError("Unsupported value in list");
  }
}

export function format(value: PionValue): string {
  if (!isPlainObject(value)) {
    throw new PionSerializeError("Top-level PION value must be an object/mapping.");
  }
  const out: string[] = [];
  writeMapping(value, 0, out);
  return out.join("\n") + (out.length ? "\n" : "");
}

// Backward-friendly alias.
export const serialize = format;
export const serializeScalar = formatScalar;