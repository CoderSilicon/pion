# PION

PION (**Pythonic Indent Object Notation**) is a small, indentation-based data format for structured data which was inspired by concepts of **lists** and **dictionaries** in `Python`.
It is designed to be readable like a config file, but strict enough to parse, format, and transpile reliably. This was initally, an integral part of **one my projects**; [Fleuris](https://fleuris3.vercel.app), where it is now used to store data of mind-maps, which was earlier done JSON. The reason to make this format indent-based was out of **curiosity and frustration** with JSON when data is huge; Curly braces, make it organisable but of *a hell to read*. & I just thought to fix, *by making my own* :D.

This folder contains the PION toolchain:

- **Lexer** (`src/lexer.ts`) — tokenizes source lines and indentation.
- **Parser** (`src/parser.ts`) — builds an AST/data model from tokens.
- **Formatter/Emitter** (`src/serializer.ts`) — prints canonical `.pion` source.
- **Transpiler** (`src/transpiler/`) — converts PION to JSON/YAML and JSON to PION.
- **CLI** (`src/cli/main.ts`) — command-line interface for validation and transpilation.

## Syntax (quick reference)

```pion
# comments start with #

name = "Grimoire"
version = 1
pi = 3.14
enabled = True
disabled = False
nothing = None

project:
    title = "PION"
    tags:
        - "dsl"
        - "transpiler"

    author:
        name = "CoderSilicon"
        anonymous = True

users:
    - name = "Alex"
      role = "admin"
    - name = "Sam"
      role = "user"
```

### Rules

- **Indentation** defines structure (spaces only, tabs are rejected).
- **Mappings** use `key = value` for scalars and `key:` for nested blocks.
- **Lists** use `- value` items. List item objects can continue with aligned `key = value` lines.
- **Scalars**: double-quoted strings, integers/floats, `True`, `False`, `None`.
- **Empty containers**: `EmptyObject`, `EmptyList`.
- **Keys** must match `[A-Za-z_][A-Za-z0-9_]*`.
- A document root must be a **mapping/object** (top-level key/value entries).

See `docs/SYNTAX.md` for the full syntax reference.

## CLI

> Requires Node.js with TypeScript strip-types support (Node 22+).

```bash
# Transpile PION -> JSON (stdout)
node --experimental-strip-types ./src/cli/main.ts ./examples/sample.pion

# Transpile PION -> YAML (stdout)
node --experimental-strip-types ./src/cli/main.ts ./examples/sample.pion --to-yaml

# Transpile JSON -> PION (stdout)
node --experimental-strip-types ./src/cli/main.ts ./examples/sample.json --to-pion

# Validate syntax only
node --experimental-strip-types ./src/cli/main.ts ./examples/sample.pion --check

# Format/normalize PION (parse + emit canonical PION)
node --experimental-strip-types ./src/cli/main.ts ./examples/sample.pion --format

# Read from stdin
cat ./examples/sample.pion | node --experimental-strip-types ./src/cli/main.ts -
```

## Programmatic API

```ts
import { parse, format, transpilePionToJson, transpileJsonToPion, transpilePionToYaml } from "./src/index.ts";

const data = parse(`name = "PION"`);
const pion = format(data);
const json = transpilePionToJson(`name = "PION"`);
const yaml = transpilePionToYaml(`name = "PION"`);
```

## npm package

This project is structured as an npm package (`pion-dsl`) with:
- `bin` entry (`pion`)
- ESM `exports` (`.` and `./cli`)
- publishable `files` (`src`, `docs`, `examples`, `README.md`)

## Project layout

```text
src/
  cli/main.ts            # CLI entrypoint
  errors.ts              # Source-aware DSL errors
  lexer.ts               # Line/token lexer
  parser.ts              # Parser (PION source -> data model)
  serializer.ts          # Formatter/emitter (data model -> PION source)
  ast.ts                 # DSL value/type definitions
  transpiler/
    json.ts              # PION <-> JSON transpilation
    yaml.ts              # PION -> YAML transpilation
  index.ts               # Public API
examples/                # Sample .pion files
tests/                   # Parser/format/transpile tests
docs/SYNTAX.md           # Syntax reference
```