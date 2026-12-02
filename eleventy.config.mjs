import fs from "node:fs";
import { DateTime } from "luxon";
import pluginRss from "@11ty/eleventy-plugin-rss";
import pluginSyntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import getTagList from "./_11ty/getTagList.js";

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

  // The stylesheet Tailwind compiled (see "build:css" in package.json),
  // inlined into every page by base.njk. Read from disk on each render so a
  // rebuild picks up new CSS, and so the CSS is never parsed as a template.
  eleventyConfig.addShortcode("siteCss", () => fs.readFileSync("_build/site.css", "utf8"));
  eleventyConfig.addWatchTarget("./_build/site.css");

  // The pages that belong in sitemap-blog.xml: real content pages only.
  // Generated tag pages, the page list, the 404 page and non-HTML output
  // (feed, robots.txt, the sitemaps themselves) are left out.
  eleventyConfig.addFilter("sitemapPages", pages =>
    pages.filter(page =>
      page.outputPath.endsWith(".html") &&
      !/^\/(tags|page-list)\//.test(page.url) &&
      page.url !== "/404.html"
    )
  );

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
  eleventyConfig.addPassthroughCopy("src/css");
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
