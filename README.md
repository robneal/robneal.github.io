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
Use this one, not `python3 -m http.server`, when you test how a link looks in a text. The share picture comes from www.robneal.me, so before a new picture is live the plain server shows the wrong preview.

## Things you might want to change

| What | Where |
| --- | --- |
| Contact address | `contact-address` near the top of `index.html`. It fills in every email link. While it's empty, "Write to me" goes to LinkedIn. |
| Years of experience | `data-years-since="2017-02"` in `index.html`. It goes up by one every February. |
| Resume | Replace `Robert_Neal_Resume.pdf` and keep the name. |
| Books | The list in the `books` section of `index.html`. The order is the ranking. |
| Colors, type, spacing | `sass/base/_variables.scss` |
| Projects | The `projects__list` section of `index.html`. A fourth one starts a new row. |
| Picture in link previews | `img/share.jpg`, 1200 by 630 |
| Browser tab and home screen icons | `favicon.ico`, `img/favicon-192.png` and `img/favicon-180.png` |

## Folders

- `_archive/2017-site` is the old page and its images. GitHub Pages doesn't publish folders that start with an underscore.
- `fonts` holds Schibsted Grotesk and Source Serif 4, both under the SIL Open Font License.
