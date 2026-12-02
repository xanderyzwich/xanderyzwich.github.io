# eleventy-base-blog

A starter repository showing how to build a blog with the [Eleventy](https://github.com/11ty/eleventy) static site generator.

[![Build Status](https://travis-ci.org/11ty/eleventy-base-blog.svg?branch=master)](https://travis-ci.org/11ty/eleventy-base-blog)

## Demos

* [Netlify](https://eleventy-base-blog.netlify.com/)
* [Get your own Eleventy web site on Netlify](https://app.netlify.com/start/deploy?repository=https://github.com/11ty/eleventy-base-blog)—seriously, just click OK a few times and it’s live—Netlify is amazing.
* [GitHub Pages](https://11ty.github.io/eleventy-base-blog/)

## Getting Started

### 1. Clone this repository:

```
git clone https://github.com/11ty/eleventy-base-blog.git my-blog-name
```


### 2. Navigate to the directory

```
cd my-blog-name
```

Specifically have a look at `eleventy.config.mjs` to see if you want to configure any Eleventy options differently.

### 3. Install dependencies

```
npm install
```

### 4. Edit _data/metadata.json

### 5. Build the site

The site is built in two steps, both run by the npm scripts: Tailwind compiles
the stylesheet, then Eleventy renders the pages. Running `npx eleventy` on its
own fails on a fresh checkout because the compiled stylesheet does not exist
yet.

```
npm run build
```

Or build and host locally for local development (rebuilds the CSS and the
pages as you edit):
```
npm run dev
```

Or build automatically when a file changes, without the local server:
```
npm run watch
```

Or in debug mode:
```
npm run debug
```

### Styling

* The site is styled with [Tailwind CSS](https://tailwindcss.com/) v4. The
  layouts in `src/_includes/` and the homepage use utility classes; posts are
  markdown rendered without classes, so their elements (headings, lists, code
  blocks, tags, the post list) are styled in `src/styles/site.css`.
* `src/styles/site.css` is the Tailwind input. `npm run build:css` compiles it
  to `_build/site.css`, which `base.njk` inlines into every page.
* The colours and the font are theme tokens in `src/css/theme.css`, and
  nowhere else. That file is published as-is at `/css/theme.css`, where the
  [datapy docs](https://coreydmccarty.dev/datapy/) load it so the two sites
  share one theme. `scripts/theme.js` turns it into the `@theme` block that
  gives Tailwind utilities such as `bg-night` and `text-amber`. The token
  names are shared with datapy: rename one in both places or not at all.
* Tailwind needs Node 20 or newer (see `.nvmrc`).

### Sitemaps

`npm run build` also writes `_site/sitemap-blog.xml` (this site's pages) and
`_site/sitemap_index.xml`, which points to it and to the sitemaps that datapy
and ai-job-search-kit publish under their own paths. `robots.txt` names the
index. The generator is `scripts/sitemap.cjs`, a dependency-free file shared
with those two projects (keep the copies identical); its header comment lists
the rules, and `npm test` runs its tests.

* Only pages Eleventy wrote to the output folder are listed. Generated tag
  pages, the page list and the 404 page are excluded in `eleventy.config.mjs`.
* `<lastmod>` is when the page's source file last changed, from git, not the
  time the output was written. A file with uncommitted changes uses its
  modification time. The deploy checks out full history for this
  (`fetch-depth: 0`); in a shallow clone the dates are left out with a warning.
* The base URL comes from `src/_data/metadata.json`. Set `SITE_BASE_URL` to
  override it, for example `SITE_BASE_URL=http://localhost:8080 npm run build`.
* The sitemaps are only written by `npm run build`, not by `dev` or `watch`.

### Search metadata

`src/_includes/seo.njk`, included from `layouts/base.njk`, writes the title,
description, canonical link, Open Graph tags and JSON-LD for every page. It
reads front matter (`title`, `description`, `date`) and `src/_data/metadata.json`
(the author's `jobTitle` and `sameAs` profile links); there is nothing to
maintain per page beyond a good `description:` on each post.

* Set `noindex: true` in a page's front matter to keep it out of search
  results. It also drops the canonical link. Tag pages, the page list and the
  404 page do this; keep it in step with the exclusions in the sitemap.
* The canonical address is built the same way as the sitemap's, so the two
  always agree.
* Posts get `BlogPosting` data whose `dateModified` comes from git, like the
  sitemap's `<lastmod>`. The homepage gets `Person` and `WebSite`; about and
  resume get `Person`. The email address is deliberately not published.
* There is no share image yet; `og:image` is left out until there is one.

### Implementation Notes

* `about/index.md` shows how to add a content page.
* `posts/` has the blog posts but really they can live in any directory. They need only the `post` tag to be added to this collection.
* Add the `nav` tag to add a template to the top level site navigation. For example, this is in use on `index.njk` and `about/index.md`.
* Content can be any template format (blog posts needn’t be markdown, for example). Configure your supported templates in `eleventy.config.mjs` -> `templateFormats`.
	* Because `css` and `png` are listed in `templateFormats` but are not supported template types, any files with these extensions will be copied without modification to the output (while keeping the same directory structure).
* The blog post feed template is in `feed/feed.njk`. This is also a good example of using a global data files in that it uses `_data/metadata.json`.
* This example uses three layouts:
  * `_includes/layouts/base.njk`: the top level HTML structure
  * `_includes/layouts/home.njk`: the home page template (wrapped into `base.njk`)
  * `_includes/layouts/post.njk`: the blog post template (wrapped into `base.njk`)
* `_includes/postlist.njk` is a Nunjucks include and is a reusable component used to display a list of all the posts. `index.njk` has an example of how to use it.