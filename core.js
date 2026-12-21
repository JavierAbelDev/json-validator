// Some browsers report an unexpected token without its position. Walk the
// grammar only on failure, using a stack so deeply nested input is safe.
function firstError(text) {
  const stack = ["end", "value"];
  const whitespace = /[ \n\r\t]*/y;
  const scalar = /true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/y;
  const string = /"(?:[^"\\\x00-\x1f]|\\(?:["\\/bfnrt]|u[\da-fA-F]{4}))*"/y;
  let pos = 0;
  while (stack.length) {
    whitespace.lastIndex = pos;
    whitespace.test(text);
    pos = whitespace.lastIndex;
    const expected = stack.pop();
    const char = text[pos];
    if (expected === "end" || char === undefined) return pos;
    if (expected === "array" || expected === "object") {
      const array = expected === "array";
      if (char === (array ? "]" : "}")) { pos++; continue; }
      stack.push(array ? "items" : "pairs", array ? "value" : "key");
    } else if (expected === "items" || expected === "pairs") {
      const array = expected === "items";
      if (char === ",") stack.push(expected, array ? "value" : "key");
      else if (char !== (array ? "]" : "}")) return pos;
      pos++;
    } else if (expected === ":") {
      if (char !== ":") return pos;
      pos++;
    } else if (expected === "value" && (char === "[" || char === "{")) {
      stack.push(char === "[" ? "array" : "object");
      pos++;
    } else {
      const token = char === '"' || expected === "key" ? string : scalar;
      token.lastIndex = pos;
      if (!token.test(text)) return pos;
      pos = token.lastIndex;
      if (expected === "key") stack.push("value", ":");
    }
  }
  return pos;
}

// Validate the grammar, then reflow only whitespace outside string literals.
// Parsing and re-serializing would round numbers and discard duplicate keys.
function inspectJSON(text, indent = 2) {
  if (![0, 2, 4].includes(indent)) throw new RangeError("Choose 0, 2 or 4 spaces.");
  if (/^[ \r\t\n]*$/.test(text)) {
    return { ok: false, message: "Enter a JSON value.", line: 1, column: 1, offset: 0 };
  }
  try {
    JSON.parse(text);
  } catch (error) {
    const position = error.message.match(/position (\d+)/i);
    const location = error.message.match(/line (\d+) (?:at )?column (\d+)/i);
    let offset = null;
    if (position) {
      offset = Number(position[1]);
    } else if (location) {
      const lines = text.split(/(?<=\n)|(?<=\r)(?!\n)/);
      offset = lines.slice(0, Number(location[1]) - 1).join("").length + Number(location[2]) - 1;
    } else if (/unexpected end/i.test(error.message)) {
      offset = text.length;
    }
    if (offset === null || offset > text.length) offset = firstError(text);
    const before = text.slice(0, offset).split(/\r\n?|\n/);
    const message = error.message.replace(/ at position \d+.*| at line \d+.*$/i, "");
    return { ok: false, message, offset, line: before.length, column: before.at(-1).length + 1 };
  }
  const tokens = text.match(/"(?:\\.|[^"\\])*"|[^\s{}\[\],:"]+|[{}\[\],:]/g);
  if (!indent) return { ok: true, output: tokens.join("") };
  let depth = 0;
  let output = "";
  const newline = () => "\n" + " ".repeat(depth * indent);
  for (const [index, token] of tokens.entries()) {
    if (token === "{" || token === "[") {
      if (++depth > 128) return { ok: true, output: null, warning: "Valid JSON. Use Minify beyond 128 levels." };
      output += token;
      if (!["}", "]"].includes(tokens[index + 1])) output += newline();
    } else if (token === "}" || token === "]") {
      depth--;
      if (!["{", "["].includes(tokens[index - 1])) output += newline();
      output += token;
    } else if (token === ",") {
      output += "," + newline();
    } else {
      output += token === ":" ? ": " : token;
    }
    if (output.length > 8_000_000) {
      return { ok: true, output: null, warning: "Valid JSON. Use Minify for this output size." };
    }
  }
  return { ok: true, output };
}

if (typeof module !== "undefined") module.exports = { inspectJSON, firstError };
