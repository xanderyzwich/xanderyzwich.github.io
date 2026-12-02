const { DateTime } = require("luxon");
const fs = require("fs");
const pluginRss = require("@11ty/eleventy-plugin-rss");
const pluginSyntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");
const syntaxHighlight = require("@11ty/eleventy-plugin-syntaxhighlight");

module.exports = function(eleventyConfig) {
  eleventyConfig.addPlugin(pluginRss);
  eleventyConfig.addPlugin(pluginSyntaxHighlight);
  eleventyConfig.addPlugin(syntaxHighlight);
  eleventyConfig.setDataDeepMerge(true);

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

  eleventyConfig.addCollection("tagList", require("./_11ty/getTagList"));

  // The homepage's curated list. src/_data/featured.json holds the picks in
  // order, each a post's file name (without .md) and a one-line blurb.
  // A name that matches no post fails the build instead of dropping the entry.
  eleventyConfig.addCollection("featured", collection => {
    const posts = collection.getFilteredByTag("posts");
    return require("./src/_data/featured.json").map(({ post, blurb }) => {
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

  /* Markdown Plugins */
  let markdownIt = require("markdown-it");
  let options = {
    html: true,
    breaks: true,
    linkify: true
  };
  let opts = {
    permalink: true,
    permalinkClass: "direct-link",
    permalinkSymbol: "#"
  };

  eleventyConfig.setBrowserSyncConfig({
    ui: false,
    callbacks: {
      ready: function(err, browserSync) {
        const content_404 = fs.readFileSync('_site/404.html');

        browserSync.addMiddleware("*", (req, res) => {
          // Provides the 404 content without redirect.
          res.write(content_404);
          res.end();
        });
      }
    }
  });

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
    dataTemplateEngine: "njk",
    passthroughFileCopy: true,
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    }
  };
};
