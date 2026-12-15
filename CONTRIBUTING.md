# Contributing to PION

Thanks for your interest in contributing to PION.

## Development setup

1. Install Node.js **22+** (the toolchain uses Node's TypeScript strip-types support).
2. Clone the repo and open the project folder.
3. Run tests:

```bash
npm test
```

## Common commands

```bash
npm test                         # Run tests
npm run check                    # Validate example .pion file
npm run transpile:json           # Transpile example to JSON
npm run transpile:yaml           # Transpile example to YAML
npm run format                   # Format/normalize example .pion
```

## Project structure

- `src/lexer.ts` — tokenization/indentation
- `src/parser.ts` — PION parsing (source -> data model)
- `src/serializer.ts` — canonical PION formatting/emission
- `src/transpiler/` — output format transpilers (JSON/YAML)
- `src/cli/main.ts` — CLI interface
- `docs/SYNTAX.md` — DSL syntax reference
- `tests/` — tests

## Making changes

- Keep changes focused and small when possible.
- Preserve PION syntax compatibility unless the change is explicitly a syntax proposal.
- Add or update tests for parser/formatter/transpiler behavior changes.
- Update `README.md` or `docs/SYNTAX.md` when user-facing behavior changes.

## Reporting issues

When reporting a bug, please include:
- the PION input (minimal repro)
- expected output/behavior
- actual output/error
- Node.js version and OS

## Pull requests

- Describe the problem and the approach.
- Include tests for bug fixes/features.
- Keep CLI output and error messages clear and actionable.