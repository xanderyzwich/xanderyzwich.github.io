// Turns the published theme (src/css/theme.css, a plain :root block) into the
// @theme block Tailwind needs to generate utilities such as bg-night and
// text-amber. theme.css stays the only place the values are written down.
//
//   node scripts/theme.js           generate once
//   node scripts/theme.js --watch   generate, then again whenever theme.css changes
const fs = require("fs");
const path = require("path");

const source = path.join(__dirname, "..", "src", "css", "theme.css");
const target = path.join(__dirname, "..", "_build", "theme.css");
const input = path.join(__dirname, "..", "src", "styles", "site.css");

function generate() {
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
}

generate();

if (process.argv.includes("--watch")) {
  fs.watchFile(source, { interval: 300 }, () => {
    try {
      generate();
      // Tailwind's watcher does not notice changes inside _build/ (the folder
      // is git-ignored), so nudge the stylesheet that imports the result.
      const now = new Date();
      fs.utimesSync(input, now, now);
      console.log("theme.css changed, regenerated _build/theme.css");
    } catch (error) {
      // keep watching: a half-saved file should not end the dev session
      console.error(error.message);
    }
  });
}
