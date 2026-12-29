# System checks

Go through this every time something changes: words, looks or code. The same list, drawn out, is on the Engineering system page of the design canvas.

```bash
npm --prefix _tools run check
```

That does everything marked **files** or **browser**. The numbers are the same here, in the results and on the canvas. What's marked **you** needs a person.

A change isn't finished until this passes. If a check is wrong, fix the check and say why in the pull request. Don't switch it off.

## 1. Search engines and AI can find it

| | What has to be true | Checked by |
| --- | --- | --- |
| 1.1 | `sitemap.xml` lists every page. `_tools/build.py` writes it from the pages that exist. Never add an address by hand. | files |
| 1.2 | `robots.txt` names the sitemap, lets in the big search engines and AI search (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`), and blocks nothing, CSS and JS included. | files |
| 1.3 | No page has `noindex`, in the page or in a header. | files |
| 1.4 | Every page has a canonical link to itself: https, `www.robneal.me`, folders end in a slash. | files |
| 1.5 | `llms.txt` is plain Markdown: one heading, a one-line summary in a blockquote, then links that each say what they are. `build.py` writes it from the page. | files |

## 2. Everybody can use it

The bar is WCAG 2.2 AA.

| | What has to be true | Checked by |
| --- | --- | --- |
| 2.1 | One `header`, `main` and `footer`, a named `nav`, and a name on every section. A thing that makes sense by itself is an `article`. | files |
| 2.2 | `button` does something, `a` goes somewhere. Never a clickable `div` or `span`. | files |
| 2.3 | One `h1`. Headings go down one step at a time. | files |
| 2.4 | Every field has a `label` and an `autocomplete`. If it can be filled in wrong, it says what's wrong in words, tied to the field with `aria-describedby`. | files, you |
| 2.5 | Tab reaches everything, in order. You can always see where you are, at 3 to 1 or better, and the header never covers it. The first stop skips to the content. | files, browser |
| 2.6 | A picture that says something has `alt` that says it. Decoration has `alt=""`. | files, you |
| 2.7 | Pictures have a width and a height. Layout shift stays under 0.1. | files, browser |
| 2.8 | axe finds nothing. | browser |
| 2.9 | A screen reader and reader view both get every word. | browser |
| 2.10 | Nothing is hidden before somebody scrolls. | browser |
| 2.11 | With reduced motion on, nothing moves by itself. | browser |
| 2.12 | Listen to the change once with VoiceOver (Cmd+F5) or NVDA. Being readable isn't the same as making sense. | you |

## 3. It reads well when it's found or shared

| | What has to be true | Checked by |
| --- | --- | --- |
| 3.1 | Every page has its own title, up to 60 characters. | files |
| 3.2 | Every page has its own description, 120 to 160 characters. | files |
| 3.3 | Every page has the full set of `og:` and `twitter:` tags, and a picture 1200 by 630 and under 300 KB. | files |
| 3.4 | The JSON-LD facts come from the words on the page. `build.py` writes them, so they can't disagree. The homepage has `Person`, `ProfilePage` and `WebSite`. Any other page has a `BreadcrumbList`, plus `Article` or `SoftwareApplication` if it is one. Don't count on `FAQPage` for Google. | files |
| 3.5 | `favicon.ico`, the PNG icons and `manifest.json` are there, and are the sizes they say they are. | files |
| 3.6 | If the tagline or the title changed, `img/share.jpg` changed too. | you |

## 4. It loads cleanly

| | What has to be true | Checked by |
| --- | --- | --- |
| 4.1 | The words, headings and links are in the HTML before any script runs. | files |
| 4.2 | An address that doesn't exist sends `404.html` with a real 404. | files, browser |
| 4.3 | Every link, picture, font and `#part` on the site is there. | files |
| 4.4 | Nothing unfinished is left in, and no key or password. This site has no environment variables. If it gets some, each one has to be listed in the README and checked here. | files |
| 4.5 | No errors in the console, no missing files. | browser |
| 4.6 | No sideways scrolling at 1440, 820, 390 or 320. | browser |
| 4.7 | If an address moved, the old one goes to the new one in a single 301. GitHub Pages can only do that for `robneal.me` to `www.robneal.me`, so on this host don't move addresses. | you |
| 4.8 | After it's live, click the links to other sites. | you |

## 5. Our own rules

| | What has to be true | Checked by |
| --- | --- | --- |
| 5.1 | A link to another site opens in a new tab and says so. | files |
| 5.2 | Amazon and Audible links carry the affiliate code and `rel="sponsored"`, with the "As an Amazon Associate" line near them. | files |
| 5.3 | It follows `design-system.md`. If a rule changed, the file and the canvas changed with it. | you |
| 5.4 | If the About section changed, run `python3 _tools/read_aloud.py` so the voice still says what's written. | you |

## Adding something new

- **A page:** give it everything in part 3, its own `h1` and a way home. `check.py` and the sitemap pick it up by themselves.
- **A section:** a `section` with a heading and `aria-labelledby`. If it's on ink, add it to the `--ring` line in `_base.scss`. Words and links go in the HTML, never only in a script.
- **A fact somebody might look for** (a job, a book, a price): put it on the page first. Then teach `build.py` to carry it to the robots.
- **A name a reader view would throw out:** don't call a section `contact`, `share`, `related`, `sidebar` or `comment`. Safari and Firefox take those for clutter and drop them.
