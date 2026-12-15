// PION AST / data model types.
// The parser produces plain JS values (objects/arrays/scalars) that follow this model.

export type PionScalar = string | number | boolean | null;

export type PionValue =
  | PionScalar
  | PionValue[]
  | { [key: string]: PionValue };

export type PionObject = { [key: string]: PionValue };

export function isScalar(value: PionValue): value is PionScalar {
  return value === null || typeof value !== "object";
}

export function isPlainObject(value: PionValue): value is PionObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}