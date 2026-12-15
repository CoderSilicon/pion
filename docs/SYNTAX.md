# PION Syntax Reference

PION is an indentation-based data DSL. It transpiles to a plain data model (objects, arrays, scalars) and can be emitted back as canonical PION.

## 1. Document structure

A PION document is a **mapping** at the root.

```pion
title = "Demo"
count = 3
```

Equivalent JSON:

```json
{
  "title": "Demo",
  "count": 3
}
```

## 2. Comments and blank lines

- `#` starts a comment (outside strings).
- Blank lines are ignored.

```pion
# app config
name = "Fleuris" # inline comment
```

## 3. Scalars

| PION | Meaning |
|---|---|
| `"text"` | string (double quotes) |
| `42`, `-1` | integer |
| `3.14`, `1.5e3` | float |
| `True` / `False` | boolean |
| `None` | null |
| `EmptyObject` | `{}` |
| `EmptyList` | `[]` |

Strings support escapes: `\"`, `\\`, `\n`, `\t`, `\r`, `\0`.

## 4. Mappings (objects)

### Scalar entry

```pion
name = "Grimoire"
```

### Nested mapping block

```pion
project:
    name = "Grimoire"
    version = 1
```

## 5. Lists

### Scalar list

```pion
tags:
    - "dsl"
    - "cli"
```

### List of objects

```pion
users:
    - name = "Alex"
      role = "admin"

    - name = "Sam"
      role = "user"
```

Continuation keys for a list-item object are indented to align under the object's content (the parser also accepts deeper indentation).

### Nested lists / nested blocks inside list items

```pion
groups:
    - name = "Developers"
      members:
          - "Alex"
          - "Sam"
```

## 6. Keys

Keys must be valid identifiers:

```text
[A-Za-z_][A-Za-z0-9_]*
```

Valid: `name`, `project_name`, `_id2`  
Invalid: `project-name`, `"name"`, `1name`

## 7. Indentation rules

- Spaces only (tabs are a syntax error).
- Indentation introduces nested blocks after `key:` or `-`.
- Indentation must match a known block level when dedenting.

## 8. Canonical formatting

The formatter emits deterministic PION:
- 4-space indentation
- stable key order (input object order)
- one entry/item per line
- strings always double-quoted and escaped