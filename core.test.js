const { test } = require("node:test");
const assert = require("node:assert/strict");
const { inspectJSON, firstError } = require("./core.js");

test("finds bad tokens even without browser-specific error positions", () => {
  for (const prefix of ['{"x":\n', '[{}, true, ', '{"a":[{},[]],', '{"b" ', '["q",null] ']) {
    assert.equal(firstError(prefix + "?"), prefix.length);
  }
  const result = inspectJSON('{"x":\n}');
  assert.deepEqual([result.line, result.column, result.offset], [2, 1, 6]);
});

test("reflows nested values and empty containers", () => {
  assert.equal(inspectJSON('{"a":[{},[]]}').output, '{\n  "a": [\n    {},\n    []\n  ]\n}');
});
test("preserves unsafe integers, exponents, negative zero and key order", () => {
  const value = '{"2":9007199254740993,"1":1e+999,"2":-0}';
  assert.equal(inspectJSON(inspectJSON(value).output, 0).output, value);
});
test("preserves escaped quotes, backslashes, punctuation and Unicode", () => {
  const input = JSON.stringify(['a "quoted" word', "x\\", " \n☕ {} , :\t "]);
  assert.equal(inspectJSON(inspectJSON(input, 4).output, 0).output, input);
});
test("allows scalar roots", () => {
  for (const value of ["true", "false", "null", "12", '"hi"']) {
    assert.equal(inspectJSON(" " + value + "\n").output, value);
  }
});
test("rejects invalid values and trailing commas", () => {
  for (const input of ["", " \t", "01", "NaN", "[1,]", '{"x":}', "/*x*/{}", "\u00a0{}"]) {
    assert.equal(inspectJSON(input).ok, false);
  }
});
test("locates a broken key with CRLF line endings", () => {
  const result = inspectJSON('{\r\n  "a": 4,\r\n  }');
  assert.deepEqual([result.line, result.column], [3, 3]);
});
test("caps whitespace expansion but still minifies deep documents", () => {
  const input = "[".repeat(130) + "]".repeat(130);
  assert.equal(inspectJSON(input).output, null);
  assert.equal(inspectJSON(input, 0).output, input);
});
test("indentation is explicit and formatting is idempotent", () => {
  assert.throws(() => inspectJSON("[]", 1), RangeError);
  const once = inspectJSON('{"x":[true,42]}', 4).output;
  assert.equal(inspectJSON(once, 4).output, once);
});
