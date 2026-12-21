# JSON Validator

Check a JSON payload, jump to a syntax error, then copy or download a formatted or minified version. The app runs in your browser and also works offline.

![The built-in example open in JSON Validator, with input and formatted output side by side](preview.png)

## Run locally

Download the repository and open `index.html` in a current browser. Keep `app.js`, `core.js` and `style.css` beside it. There is no install or build step.

1. Choose **Try example**, paste JSON or open a UTF-8 file up to 1 MiB.
2. Choose **Format** with two or four spaces, or **Minify** to remove unnecessary whitespace.
3. Use **Go to error** to inspect a failure. Copy and download are disabled while the input is invalid.
4. Select **Copy** or **Download**. If the browser blocks clipboard access, the app selects the result for manual copying.

The color scheme follows your system on load. The header button switches themes for the current tab.

## Why preserve the source tokens?

Try this input with a large integer and a repeated key.

```json
{
  "id": 9007199254740993,
  "id": -0,
  "note": "a  b"
}
```

Minifying produces `{"id":9007199254740993,"id":-0,"note":"a  b"}`. The browser checks syntax with `JSON.parse`. A separate pass changes only whitespace between tokens, preserving number spelling, key order and string contents. Duplicate keys can still be ambiguous to other tools.

## Limits and privacy

- Syntax validation only. Comments, trailing commas and JSON Lines are outside the supported grammar.
- Error wording varies by browser. A fallback locates the offending token when the browser omits a position.
- For nesting beyond 128 levels or formatted output above 8 million characters, use **Minify**.
- Input stays in memory. The app has no backend, analytics, third-party scripts or saved history. Copied text and downloads are managed by your device.

## Tests

With Node.js 22 or newer, run the following from this directory.

```sh
node --check app.js
node --test core.test.js
```

The tests cover malformed input, error locations, escaping, numeric precision, duplicate keys, deep nesting and formatting stability.
