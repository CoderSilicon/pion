import { test } from "node:test";
import assert from "node:assert/strict";
import { parse, format, PionError, transpilePionToJson, transpileJsonToPion, transpilePionToYaml } from "../src/index.ts";

test("scalars parse", () => {
  const data = parse(`
name = "Grimoire"
version = 1
pi = 3.14
enabled = True
disabled = False
nothing = None
neg = -42
sci = 1.5e3
esc = "a\\"b\\\\c\\nd"
`);
  assert.deepEqual(data, {
    name: "Grimoire",
    version: 1,
    pi: 3.14,
    enabled: true,
    disabled: false,
    nothing: null,
    neg: -42,
    sci: 1500,
    esc: 'a"b\\c\nd',
  });
});

test("nested objects and lists parse", () => {
  const data = parse(`
project:
    name = "Grimoire"
    version = 1

groups:
    - name = "Developers"
      members:
          - "Alex"
          - "Sam"
`);
  assert.deepEqual(data, {
    project: { name: "Grimoire", version: 1 },
    groups: [{ name: "Developers", members: ["Alex", "Sam"] }],
  });
});

test("format emits canonical pion", () => {
  const source = `name = "A"\nitems:\n    - 1\n    - 2\n`;
  assert.equal(format(parse(source)), source);
});

test("json transpilation round trip", () => {
  const json = transpilePionToJson(`name = "PION"\ncount = 2\n`);
  assert.deepEqual(JSON.parse(json), { name: "PION", count: 2 });
  const pion = transpileJsonToPion(json);
  assert.deepEqual(parse(pion), { name: "PION", count: 2 });
});

test("yaml transpilation", () => {
  const yaml = transpilePionToYaml(`name = "PION"\nenabled = True\nitems:\n    - 1\n    - "two"\n`);
  assert.match(yaml, /name: "PION"/);
  assert.match(yaml, /enabled: true/);
  assert.match(yaml, /- 1/);
  assert.match(yaml, /- "two"/);
});

test("invalid syntax throws PionError", () => {
  assert.throws(() => parse(`name: [oops]`), PionError);
});