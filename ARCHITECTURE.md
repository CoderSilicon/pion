# PION Architecture

This document describes the internal structure of the PION DSL toolchain.

## Overview

PION is a small indentation-based DSL with a simple pipeline:

```text
.pion source
  -> Lexer (line/tokenization)
  -> Parser (data model / AST-like structure)
  -> Formatter/Emitter (canonical .pion)
  -> Transpilers (JSON, YAML, etc.)
```

The core data model is plain JavaScript values:
- objects/mappings (`{ [key: string]: PionValue }`)
- arrays/lists (`PionValue[]`)
- scalars (`string | number | boolean | null`)

## Modules

### `src/ast.ts`
Defines the PION value model (`PionValue`, `PionScalar`, `PionObject`) and type guards.

### `src/errors.ts`
Defines `PionError`, a source-aware error type used by lexer/parser. Errors include:
- error type (e.g. `SyntaxError`, `ParseError`, `IndentationError`)
- line/column
- original source line

### `src/lexer.ts`
Responsible for:
- normalizing newlines
- stripping comments (outside strings)
- validating indentation (spaces only)
- tokenizing each meaningful line

Output: `SourceLine[]` containing line number, indent level, and tokens.

### `src/parser.ts`
Consumes lexed lines and builds the PION data model.

Key responsibilities:
- parse mappings (`key = scalar`, `key:` blocks)
- parse lists (`- ...`)
- parse inline list-object entries (`- key = value` + continuations)
- enforce structure/indentation rules
- enforce top-level mapping document rule

### `src/serializer.ts`
Formats/emits canonical PION source from the data model.

Design goals:
- deterministic output
- readable formatting (4-space indentation)
- stable key order (object insertion order)
- explicit scalar encoding (`True/False/None`, quoted strings)

### `src/transpiler/`
Format-specific transpilation targets.

- `json.ts`: PION <-> JSON (`parse` + `JSON.stringify` / `JSON.parse` + `format`)
- `yaml.ts`: PION -> YAML emitter for the PION data model subset

This keeps the core DSL parser/formatter independent from output formats.

### `src/cli/main.ts`
CLI entrypoint. Handles:
- argument parsing / mode selection
- file/stdin input
- command modes (`--check`, `--format`, `--to-json`, `--to-pion`, `--to-yaml`)
- human-readable error reporting

### `src/index.ts`
Public API exports for package consumers.

## Design principles

- **Small, explicit DSL**: predictable syntax over cleverness.
- **Single source of truth**: parse into a neutral data model, then emit/transpile.
- **Deterministic formatting**: same data -> same canonical PION output.
- **Clear errors**: syntax/indentation errors should point to a line and column.
- **Extensible targets**: new transpilers can be added without changing lexer/parser.

## Extending PION

### Add a new transpile target
1. Create a new file in `src/transpiler/` (e.g. `toml.ts`).
2. Export a function like `transpilePionToToml(source: string)`.
3. Re-export it from `src/transpiler/index.ts` and `src/index.ts`.
4. Add CLI flag/mode in `src/cli/main.ts`.
5. Add tests and docs.

### Change syntax
When changing syntax:
- update `lexer.ts` / `parser.ts`
- update `serializer.ts` if formatting is affected
- update `docs/SYNTAX.md` and `README.md`
- add compatibility/migration notes in tests/docs