# Portfolio Website

---

Author(s): Robert Neal

Description: Portfolio website to showcase my work, provide a resume and give several ways to get in touch with me.

Website - https://www.robneal.me/

GitHub Pages Link - https://robneal.github.io/

Plain HTML, Sass and JavaScript, with no framework. The page works as it is. Two small scripts keep the parts nobody sees in step with it.

## Working on it

Run the scss compiler:
```bash
    npx sass sass/main.scss css/main.css
```
or use the live reload:
```bash
    npx sass --watch sass/main.scss:css/main.css
```
See the page at http://localhost:8000, link previews included:
```bash
    python3 _tools/preview.py
```
Use this one, not `python3 -m http.server`, which can't skip around in the recording. The share picture comes from www.robneal.me, so before a new picture is live the plain server shows the wrong preview in a text.

## Before every push

```bash
    npm --prefix _tools install      # the first time
    npm --prefix _tools run setup    # the first time: gets a browser to test with
    npm --prefix _tools run check
```
That compiles the Sass, rewrites everything search engines and AI assistants read (`_tools/build.py`), then runs every check that can be automated. What's checked, and what still needs a person, is in `_design/system-checks.md`. Without npm, `python3 _tools/build.py` and `python3 _tools/check.py` do most of it.

## Things you might want to change

| What | Where |
| --- | --- |
| Any words | `index.html`, then `python3 _tools/build.py`. It carries them into `llms.txt`, `sitemap.xml` and the facts for search engines, so don't edit those by hand. |
| Contact address | `contact-address` near the top of `index.html`, then run `build.py`. It fills in every email link and the console. |
| Tagline | The `h1`, the description, the two preview descriptions, `manifest.json` and `img/share.jpg`. |
| Years of experience | `data-years-since="2017-02"` in `index.html`. It goes up by one every February by itself. Run `build.py` then too, so the copy that robots read catches up. |
| Resume | Replace `Robert_Neal_Resume.pdf` and keep the name. |
| Books | The list in the `books` section of `index.html`. The order is the ranking. Each book has its cover in `data-cover`, then its author, a line about it, and a Read link, a Listen link or both. Leave one out and its button goes away. Use your own Amazon and Audible affiliate links. Amazon asks for the "As an Amazon Associate" line to stay near them. |
| About section | Edit the words in `index.html`, then run `python3 _tools/read_aloud.py` so the recording matches. To use your own voice, run it with `--from your-recording.m4a`. The top of that file says how. |
| Console commands | `COMMANDS` in `js/console.js`. Jobs and books are read from the page. |
| Colors, type, spacing | `sass/base/_variables.scss` |
| Projects | The `projects__list` section of `index.html`. A fourth one starts a new row. |
| Picture in link previews | `img/share.jpg`, 1200 by 630 |
| The two books by your knee | `hero__books` in `index.html`. A plain `volume` says "Coming soon" and stays still. A `volume--open` link says "Available now" and opens. |
| Browser tab and home screen icons | `favicon.ico` and `img/favicon-192.png` are round. `img/favicon-180.png` stays square, because phones round it themselves. |

## Design rules

Read `_design/design-system.md` before you change how anything looks or moves. It covers color, type, space, books, links, motion and words. Read `_design/system-checks.md` before you change anything at all. Cursor reads both by itself, from `.cursor/rules`.

## Links

- A link to another site gets an arrow and opens in a new tab: `target="_blank" rel="noopener"`. The resume PDF does too.
- A link in a sentence or a row has a teal line. Use the `line` mixin, and `line-runs` on hover.
- A button fills with its next color from the left: ink with teal, teal with mist. Use `fills`.
- A menu link has no line until you point at it. Use `line-draws` and `line-drawn`.

## Folders

- `js/main.js` moves sections in, runs the header, opens books and counts years. `js/listen.js` is the player. `js/console.js` is what you see in the browser's console, and when you click the signature.

- `_archive/2017-site` is the old page and its images, and `_archive/booklist` has covers no longer on the shelf. GitHub Pages doesn't publish folders that start with an underscore.
- `fonts` holds Schibsted Grotesk and Source Serif 4, both under the SIL Open Font License.
