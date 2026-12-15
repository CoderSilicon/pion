# Accessibility

PION aims to be accessible to developers and contributors using different tools, environments, and assistive technologies.

## CLI accessibility

- **Plain text output**: CLI output is plain text and works in standard terminals/screen readers.
- **No color-only meaning**: messages do not rely on color to convey success/failure.
- **Actionable errors**: parse/syntax errors include error type, line/column, and source context when available.
- **Stdin/stdout support**: supports piping (`-`) for use with accessible editors and shell workflows.

## Documentation accessibility

- Use clear headings and short sections.
- Prefer concrete examples over dense prose.
- Keep code blocks labeled and minimal.
- Avoid relying on images for critical information.

## Language and DSL accessibility

- PION syntax is intentionally small and explicit.
- Keywords are readable (`True`, `False`, `None`, `EmptyObject`, `EmptyList`).
- Indentation-based structure is visually simple, but can be challenging for some users; the formatter (`--format`) helps produce consistent structure.

## Contributor accessibility

- Issues and PRs should include plain-text repro steps and expected/actual behavior.
- Maintainers should be open to feedback about accessibility barriers in docs, CLI ergonomics, or error messages.

## Known limitations / improvements to consider

- Add JSON-formatted diagnostics mode for editor/tool integration.
- Add optional `--no-context` / compact error output modes.
- Provide editor tooling (syntax highlighting, diagnostics) to reduce cognitive load.
- Consider clearer indentation error hints (expected vs found levels).