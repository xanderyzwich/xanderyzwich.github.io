import fs from "node:fs";
import { DateTime } from "luxon";
import pluginRss from "@11ty/eleventy-plugin-rss";
import pluginSyntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import getTagList from "./_11ty/getTagList.js";
import { generateSitemap, generateSitemapIndex, lastModified } from "./scripts/sitemap.cjs";

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginSyntaxHighlight);

  // Eleventy 0.10 ignored a Liquid filter it did not know; Eleventy 3 fails the
  // build. The "Starting 11ty" post has Nunjucks code in a code block that
  // Liquid evaluates (see that post), so keep the old behaviour for now.
  eleventyConfig.setLiquidOptions({ strictFilters: false });

  eleventyConfig.addLayoutAlias("post", "layouts/post.njk");

  eleventyConfig.addFilter("readableDate", dateObj => {
    return DateTime.fromJSDate(dateObj, {zone: 'utc'}).toFormat("dd LLL yyyy");
  });

  // https://html.spec.whatwg.org/multipage/common-microsyntaxes.html#valid-date-string
  eleventyConfig.addFilter('htmlDateString', (dateObj) => {
    return DateTime.fromJSDate(dateObj, {zone: 'utc'}).toFormat('yyyy-LL-dd');
  });

  // Get the first `n` elements of a collection.
  eleventyConfig.addFilter("head", (array, n) => {
    if( n < 0 ) {
      return array.slice(n);
    }

    return array.slice(0, n);
  });

  // Structured data: serialised so that a "<" in a title can never close the
  // <script> element it is printed into.
  eleventyConfig.addFilter("jsonLd", data => JSON.stringify(data).replace(/</g, "\\u003c"));

  // When a page's source file last changed, from git: the same date the
  // sitemap reports, so the two agree. Only on a production build, so that
  // `npm run dev` does not run git for every page on every edit.
  let production = false;
  eleventyConfig.on("eleventy.before", ({ runMode }) => {
    production = runMode === "build";
  });
  eleventyConfig.addFilter("sourceModified", inputPath => (production ? lastModified(inputPath) : null));

  // The stylesheet Tailwind compiled (see "build:css" in package.json),
  // inlined into every page by base.njk. Read from disk on each render so a
  // rebuild picks up new CSS, and so the CSS is never parsed as a template.
  eleventyConfig.addShortcode("siteCss", () => fs.readFileSync("_build/site.css", "utf8"));
  eleventyConfig.addWatchTarget("./_build/site.css");

  // Sitemaps, written once a production build has finished (scripts/sitemap.cjs
  // explains what they contain). sitemap-blog.xml lists this site's own pages;
  // sitemap_index.xml points to it and to the sitemaps datapy and
  // ai-job-search-kit publish themselves, each under its own path. The base
  // URL comes from src/_data/metadata.json; SITE_BASE_URL overrides it.
  eleventyConfig.on("eleventy.after", ({ dir, results, runMode, outputMode }) => {
    if (runMode !== "build" || outputMode !== "fs") return;
    const { url: baseUrl } = JSON.parse(fs.readFileSync("src/_data/metadata.json", "utf8"));
    const blog = generateSitemap({
      baseUrl,
      outputDir: dir.output,
      pages: results.map(({ outputPath, inputPath }) => ({ outputPath, source: inputPath })),
      exclude: [/^\/tags\//, /^\/page-list\//, "/404.html"],
      file: "sitemap-blog.xml",
    });
    generateSitemapIndex({
      baseUrl,
      outputDir: dir.output,
      sitemaps: ["/sitemap-blog.xml", "/datapy/sitemap.xml", "/ai-job-search-kit/sitemap.xml"],
    });
    console.log(`[sitemap] ${blog.count} pages in sitemap-blog.xml, ${blog.withLastmod} with a last-modified date`);
  });

  eleventyConfig.addCollection("tagList", getTagList);

  // The homepage's curated list. src/_data/featured.json holds the picks in
  // order, each a post's file name (without .md) and a one-line blurb.
  // A name that matches no post fails the build instead of dropping the entry.
  eleventyConfig.addCollection("featured", collection => {
    const posts = collection.getFilteredByTag("posts");
    const featured = JSON.parse(fs.readFileSync("src/_data/featured.json", "utf8"));
    return featured.map(({ post, blurb }) => {
      const match = posts.find(p => p.fileSlug === post);
      if (!match) {
        throw new Error(`src/_data/featured.json: no post named "${post}"`);
      }
      return { post: match, blurb };
    });
  });

  // Used in the footer: {% year %}
  eleventyConfig.addShortcode("year", () => `${new Date().getFullYear()}`);

  eleventyConfig.addPassthroughCopy("src/img");
  // Published stylesheets only. src/css/markdown-preview.css is for VS Code's
  // markdown preview (a user setting points at it), so it is not copied.
  eleventyConfig.addPassthroughCopy("src/css/theme.css");
  eleventyConfig.addPassthroughCopy("src/css/resume.css");
  eleventyConfig.addPassthroughCopy("src/favicon.ico");

  return {
    templateFormats: [
      "md",
      "njk",
      "html",
      "liquid"
    ],

    // If your site lives in a different subdirectory, change this.
    // Leading or trailing slashes are all normalized away, so don’t worry about it.
    // If you don’t have a subdirectory, use "" or "/" (they do the same thing)
    // This is only used for URLs (it does not affect your file structure)
    pathPrefix: "/",

    markdownTemplateEngine: "liquid",
    htmlTemplateEngine: "njk",
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    }
  };
}
