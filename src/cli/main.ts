#!/usr/bin/env node
// PION CLI — parse, validate, format, and transpile PION (.pion) files.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { PionError } from "../errors.ts";
import { parse } from "../parser.ts";
import { format } from "../serializer.ts";
import { transpileJsonToPion, transpilePionToJson } from "../transpiler/json.ts";
import { transpilePionToYaml } from "../transpiler/yaml.ts";

type Mode = "to-json" | "to-pion" | "to-yaml" | "check" | "format";

function usage(): never {
  console.log(`PION DSL toolchain

Usage:
  pion <file.pion>                 Transpile PION to JSON (default)
  pion <file.json> --to-pion       Transpile JSON to PION
  pion <file.pion> --to-yaml       Transpile PION to YAML
  pion <file.pion> --format        Parse + emit canonical PION
  pion <file.pion> --check         Validate syntax only
  pion -                           Read PION from stdin and transpile to JSON
  pion --help                      Show this help

Options:
  --to-json      Transpile PION source to JSON
  --to-pion      Transpile JSON source to PION
  --to-yaml      Transpile PION source to YAML
  --format       Normalize/format PION source
  --check        Validate only (no output)
  -h, --help     Show help
`);
  process.exit(0);
}

function fail(message: string, code = 2): never {
  console.error(`error: ${message}`);
  process.exit(code);
}

function detectMode(args: string[], file: string | undefined): Mode {
  if (args.includes("--check")) return "check";
  if (args.includes("--format")) return "format";
  if (args.includes("--to-yaml")) return "to-yaml";
  if (args.includes("--to-pion")) return "to-pion";
  if (args.includes("--to-json")) return "to-json";
  if (file && file.toLowerCase().endsWith(".json")) return "to-pion";
  return "to-json";
}

const args = process.argv.slice(2);
if (args.length === 0 || args.includes("--help") || args.includes("-h")) usage();

const file = args.find((a) => !a.startsWith("--"));
if (!file) fail("no input file given (use - for stdin)");

const mode = detectMode(args, file);

let source: string;
try {
  source = file === "-" ? readFileSync(0, "utf8") : readFileSync(resolve(file), "utf8");
} catch (e) {
  fail(`cannot read '${file}': ${(e as Error).message}`);
}

try {
  switch (mode) {
    case "check": {
      parse(source);
      console.error(`OK: ${file} is valid PION`);
      break;
    }
    case "format": {
      process.stdout.write(format(parse(source)));
      break;
    }
    case "to-pion": {
      process.stdout.write(transpileJsonToPion(source));
      break;
    }
    case "to-yaml": {
      process.stdout.write(transpilePionToYaml(source));
      break;
    }
    case "to-json":
    default: {
      process.stdout.write(transpilePionToJson(source) + "\n");
      break;
    }
  }
} catch (e) {
  if (e instanceof PionError) {
    console.error(e.message);
    if (e.sourceLine) {
      console.error(`  ${e.line} | ${e.sourceLine}`);
      const col = Math.max(1, e.column);
      console.error(`    | ${" ".repeat(col - 1)}^`);
    }
    process.exit(1);
  }

  if (e instanceof SyntaxError) {
    console.error(`JSON syntax error: ${e.message}`);
    process.exit(1);
  }

  console.error(`error: ${(e as Error).message}`);
  process.exit(1);
}