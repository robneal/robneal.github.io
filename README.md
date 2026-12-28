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
See the page at http://localhost:8000:
```bash
    python3 -m http.server
```

## Things you might want to change

| What | Where |
| --- | --- |
| Contact address | `contact-address` near the top of `index.html`. It fills in every email link. While it's empty, "Write to me" goes to LinkedIn. |
| Resume | Replace `Robert_Neal_Resume.pdf` and keep the name. |
| Books | The list in the `books` section of `index.html`. The order is the ranking. |
| Colors, type, spacing | `sass/base/_variables.scss` |
| Picture in link previews | `img/share.jpg`, 1200 by 630 |

## Folders

- `_archive/2017-site` is the old page and its images. GitHub Pages doesn't publish folders that start with an underscore.
- `fonts` holds Schibsted Grotesk and Source Serif 4, both under the SIL Open Font License.
