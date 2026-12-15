// PION transpiler targets.
// PION is the source DSL; JSON is a supported transpilation target (and source).

import { parse } from "../parser.ts";
import { format } from "../serializer.ts";
import type { PionValue, PionObject } from "../ast.ts";

export function transpilePionToJson(source: string, space = 2): string {
  const data = parse(source);
  return JSON.stringify(data, null, space);
}

export function transpileJsonToPion(jsonSource: string): string {
  const data = JSON.parse(jsonSource) as PionValue;
  return format(data);
}

export function transpilePionToPion(source: string): string {
  // Parse + emit = normalize/format pass.
  return format(parse(source));
}

export function parsePion(source: string): PionObject {
  return parse(source);
}

export function emitPion(value: PionValue): string {
  return format(value);
}