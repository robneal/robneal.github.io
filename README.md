# Portfolio Website

---

Author(s): Robert Neal

Description: Portfolio website to showcase my work, provide a resume and give several ways to get in touch with me.

Website - https://www.robneal.me/

GitHub Pages Link - https://robneal.github.io/

Plain HTML, Sass and JavaScript. No framework and no build step apart from Sass.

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

## Things you might want to change

| What | Where |
| --- | --- |
| Contact address | `contact-address` near the top of `index.html`. It fills in every email link and the console. |
| Years of experience | `data-years-since="2017-02"` in `index.html`. It goes up by one every February. |
| Resume | Replace `Robert_Neal_Resume.pdf` and keep the name. |
| Books | The list in the `books` section of `index.html`. The order is the ranking. `data-read` is the book and `data-listen` is the audio edition. Use your own Amazon and Audible affiliate links. Leave one empty and its button goes away. Amazon asks for the "As an Amazon Associate" line to stay near them. |
| About section | Edit the words in `index.html`, then run `python3 _tools/read_aloud.py` so the recording matches. To use your own voice, run it with `--from your-recording.m4a`. The top of that file says how. |
| Console commands | `COMMANDS` in `js/console.js`. Jobs and books are read from the page. |
| Colors, type, spacing | `sass/base/_variables.scss` |
| Projects | The `projects__list` section of `index.html`. A fourth one starts a new row. |
| Picture in link previews | `img/share.jpg`, 1200 by 630 |
| The two books by your knee | `hero__books` in `index.html`. A plain `volume` says "Coming soon" and stays still. A `volume--open` link says "Available now" and opens. |
| Browser tab and home screen icons | `favicon.ico` and `img/favicon-192.png` are round. `img/favicon-180.png` stays square, because phones round it themselves. |

## Design rules

Read `_design/design-system.md` before you change how anything looks or moves. It covers color, type, space, books, links, motion and words.

## Links

- A link to another site gets an arrow and opens in a new tab: `target="_blank" rel="noopener"`. The resume PDF does too.
- A link in a sentence or a row has a teal line. Use the `line` mixin, and `line-runs` on hover.
- A button fills with its next color from the left: ink with teal, teal with mist. Use `fills`.
- A menu link has no line until you point at it. Use `line-draws` and `line-drawn`.

## Folders

- `js/main.js` moves sections in, opens books, fills in email links and counts years. `js/listen.js` is the player. `js/console.js` is what you see in the browser's console, and when you click the signature.

- `_archive/2017-site` is the old page and its images, and `_archive/booklist` has covers no longer on the shelf. GitHub Pages doesn't publish folders that start with an underscore.
- `fonts` holds Schibsted Grotesk and Source Serif 4, both under the SIL Open Font License.
