// Turns the published theme (src/css/theme.css, a plain :root block) into the
// @theme block Tailwind needs to generate utilities such as bg-night and
// text-amber. theme.css stays the only place the values are written down.
const fs = require("fs");
const path = require("path");

const source = path.join(__dirname, "..", "src", "css", "theme.css");
const target = path.join(__dirname, "..", "_build", "theme.css");

const css = fs.readFileSync(source, "utf8");
const blocks = css.match(/:root\s*{/g) || [];
if (blocks.length !== 1) {
  throw new Error(`${source} must contain exactly one :root block, found ${blocks.length}`);
}

fs.mkdirSync(path.dirname(target), { recursive: true });
// _build/ ignores itself rather than being listed in the root .gitignore:
// Eleventy 0.10 does not watch anything the root .gitignore names, and it has
// to watch _build/site.css to re-render pages when the CSS changes.
fs.writeFileSync(path.join(path.dirname(target), ".gitignore"), "*\n");
fs.writeFileSync(
  target,
  "/* Generated from src/css/theme.css by scripts/theme.js. Do not edit. */\n" +
    css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\s*{/, "@theme {").trim() +
    "\n"
);
