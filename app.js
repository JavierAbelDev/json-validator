const $ = id => document.getElementById(id);
const input = $("input");
const output = $("output");
const maxBytes = 1024 * 1024;
const bytes = value => new Blob([value]).size;
let compact = false;
let revision = 0;

function theme(light) {
  document.documentElement.classList.toggle("light", light);
}
theme(matchMedia("(prefers-color-scheme: light)").matches);
$("theme").onclick = () => theme(!document.documentElement.classList.contains("light"));

function lines(editor, gutter) {
  const count = editor.value.split("\n").length;
  // Avoid building a huge gutter when a document contains many short lines.
  gutter.hidden = count > 10000;
  gutter.textContent = gutter.hidden ? "" : Array.from({ length: count }, (_, i) => i + 1).join("\n");
  editor.onscroll = () => { gutter.scrollTop = editor.scrollTop; };
  editor.onscroll();
  return count;
}

function render() {
  revision++;
  const text = input.value;
  const result = bytes(text) > maxBytes
    ? { ok: false, message: "Input exceeds 1 MiB." }
    : inspectJSON(text, compact ? 0 : Number($("spaces").value));
  output.value = result.output ?? "";
  $("note").textContent = "";
  $("feedback").textContent = "";
  $("copy").disabled = $("download").disabled = !output.value;
  $("format").setAttribute("aria-pressed", String(!compact));
  $("minify").setAttribute("aria-pressed", String(compact));
  $("spaces").disabled = compact;
  $("jump").hidden = !text || !Number.isInteger(result.offset);
  $("jump").onclick = () => {
    input.focus();
    input.setSelectionRange(result.offset, result.offset + 1);
    input.scrollTop = (result.line - 2) * 24;
  };
  const position = result.line ? "Line " + result.line + ", column " + result.column + " · " : "";
  $("status").className = !text ? "" : result.ok ? "good" : "bad";
  $("status").textContent = !text ? "Waiting for JSON" : result.ok
    ? result.warning || "Valid JSON"
    : position + result.message;
  lines(input, $("linesIn"));
  const count = lines(output, $("linesOut"));
  $("details").textContent = output.value
    ? count + (count === 1 ? " line" : " lines") + " · " + bytes(output.value).toLocaleString("en-US") + " bytes"
    : "No output yet";
}

function replace(value) {
  input.value = value;
  input.scrollTop = input.scrollLeft = 0;
  render();
}

input.oninput = render;
$("format").onclick = () => { compact = false; render(); };
$("minify").onclick = () => { compact = true; render(); };
$("spaces").onchange = render;
$("clear").onclick = () => { replace(""); input.focus(); };
$("example").onclick = () => replace([
  '{"project":"nightshift","version":"1.4.0",',
  ' "checks":[{"name":"lint","passed":true},',
  '           {"name":"tests","passed":true}],',
  ' "duration_ms":842,"errors":[]}'
].join("\n"));
$("open").onclick = () => $("file").click();
$("file").onchange = async event => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  const current = ++revision;
  if (file.size > maxBytes) {
    $("note").textContent = "File exceeds 1 MiB. Your current input is unchanged.";
    return;
  }
  try {
    const value = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
    if (current === revision) replace(value);
  } catch {
    if (current === revision) $("note").textContent = "Could not read the file as UTF-8.";
  }
};
$("copy").onclick = async () => {
  const current = revision;
  try {
    await navigator.clipboard.writeText(output.value);
    if (current === revision) $("feedback").textContent = "Copied";
  } catch {
    output.select();
    $("feedback").textContent = "Selected. Press Ctrl+C or ⌘C.";
  }
};
$("download").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([output.value], { type: "application/json" }));
  link.download = compact ? "minified.json" : "formatted.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render();
