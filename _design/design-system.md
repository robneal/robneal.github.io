# The ledge: how this site looks and moves

Version 0.10.0. Read this before you change how anything looks, and update it when a rule changes. The same rules, drawn out, are on the Design system page of the design canvas. `system-checks.md`, next to this file, covers everything people don't see: search, screen readers, AI assistants, link previews.

## The idea

White, then black. Things sit on the edge where the two meet: Robert, his two books, and the shelf at the bottom. Sections are flat and meet at a hard line. No gradients, no shadows, no floating cards.

## Color

Values are in `sass/base/_variables.scss`. Use the names, never a new hex code.

| Name | Use it for |
| --- | --- |
| `$white` | The page itself. It always comes first. |
| `$ink` | The section after it, the footer, all text |
| `$teal` | Arrows, lines under links, a button you're pointing at. At most one block on the page, never a whole section |
| `$mist` | Book spines, and a teal button you're pointing at |
| `$deep-teal` | Links and small labels on white, and the keyboard ring on white |
| `$gray` | Window bars and one quiet block |
| `$night` | The console, and nothing else |

- Teal on white is only 2.4:1, so teal is never text on a light background. Use `$deep-teal`.
- The order is white, ink, white, ink. The footer is always ink.
- The keyboard ring is `var(--ring)`: deep teal on white, teal on ink. A new ink section has to be added to that list in `_base.scss`.
- The photo is always in full color, on white or on ink. Never on teal, and never tinted.

## Type

- **Schibsted Grotesk** (`$sans`) is for the work: headings, labels, buttons, facts.
- **Source Serif 4** (`$serif`) is for Robert talking: the greeting, About me, the closing words, his signature.
- Section headings use the `heading` mixin. Text is never smaller than 15px. The only smaller words are the ones printed on a book.

## Space

- `$space` goes above and below every section: 152px on a phone, 186 on a tablet, 235 at 1440 and never more than 240. Half of it separates big things inside a section. `$gutter` is the side margin.
- When in doubt, add space rather than a line or a box.
- Phone is up to 699px, tablet is 700 to 1039px, desktop is 1040px and up. Use the `phone` and `tablet` mixins.
- Nothing may scroll sideways, down to 320px wide.

## The header

It stays at the top on every screen, 76px tall (`$header`) and 64px on a phone. It holds four things and no more: his name, Projects, About, Books and Resume. On a phone his face stands in for his name.

- The part you're in is underlined.
- Resume is a plain link while "View my resume" is on screen, then it becomes the button. So there's one solid button in view at a time.
- A new section needs `scroll-margin-top` (see `_document.scss`), or a jump to it stops in empty space.

## The two books by his knee

| | Can't open yet | Can open |
| --- | --- | --- |
| Markup | `<figure class="volume">` | `<a class="volume volume--open">` |
| Label on the ledge | "Coming soon", quiet, no line, no arrow | "Available now", white, teal line, arrow |
| Movement | None at all | The cover lifts three times, then waits. Point at it and it opens to the first page. |

They stand between the words and Robert on a desktop, under the words on a tablet, and under his picture on a phone. When *Patterns of Marketing* is out, give it a link, a first page and "Available now".

## Links and buttons

- A link to another site has an arrow, opens in a new tab, and says so to screen readers. The arrow is always visible, because a phone can't hover.
- A link in a sentence or a row has a teal line. Point at it and the line runs out to the right and back in from the left (`line`, `line-runs`).
- A menu link has no line until you point at it (`line-draws`, `line-drawn`).
- A button fills with its next color from the left: ink with teal, teal with mist (`fills`).
- One solid button per section. Everything else is a link.
- A project's link is its name, stretched over the whole card. A screen reader hears the name once, and everybody else can press anywhere.
- Anything you can press is at least 44px tall to a finger. Use `reach` when the words are smaller than that.

## Listening

- The play button sits beside "About me", so you know you can listen before you start reading. It and the player's own button are the same switch.
- Playing never moves the page. On a phone the player docks at the bottom.

## Jobs

The company is a bold heading. The role and years are one quiet line under it: *Tech Lead for SugarWOD, 2022 to 2026*. Titles are written the way the resume writes them.

## Motion

Everything that moves uses one of these. If a new thing needs to move, pick one before you invent one.

| Name | What it does | Where |
| --- | --- | --- |
| Sit | Drops 44px and settles, 640ms | Robert and his two books |
| Rise | Comes up 56px, 480ms, 80ms apart | Headings, text, projects |
| Shelve | Comes up from behind the shelf, 640ms, 45ms apart | Recommended books |
| Wipe | Fills from the bottom, 560ms, 110ms apart | The three skills |
| Pull | Turns from spine to cover, 640ms | Picking a recommended book |
| Peek | The cover lifts 34 degrees, three times | A book you can open |
| Open | The cover swings to 86 degrees, 600ms | Pointing at that book |
| Look through | The page scrolls a few screens, then back | Pointing at a project |
| Run | The line runs out right and in from the left, 600ms | Links |
| Draw | The line comes in from the left and leaves to the right, 360ms | Menu links |
| Fill | The next color comes in from the left, 420ms | Buttons |
| Ride | The bars follow the voice, and the words light up | The player |
| Come up | The console rises from the footer | Pressing the signature |
| Sign | Writes itself from left to right, 900ms | The signature |

- Things come up from a line. Only what sits comes down.
- Each section moves once, the first time you reach it.
- Nothing below the opening is hidden until somebody scrolls. A screen reader, reader view, a printer or an AI assistant may never scroll, and they get the whole page.
- The reader drives. The header stays put. Nothing else pins, snaps or takes over scrolling.
- Hover adds something. It never moves a line of text.
- A hint moves three times at most, then stops. The blinking cursor after the signature is the one exception.
- Two curves only: `$glide` to arrive, `$land` to land.
- With `prefers-reduced-motion`, everything is already in place and nothing loops.

## Icons and pictures

- `favicon.ico` and `img/favicon-192.png` are his face in an ink circle with clear corners. Small sizes are cropped closer, so it still reads as a face at 16px.
- `img/favicon-180.png` is the home screen icon. It stays square and full, because a phone cuts the corners itself and fills clear ones with black.
- `img/favicon-512.png` is the round one, larger, and `img/favicon-512-square.png` has more ink around him, for phones that cut icons into other shapes. `manifest.json` lists them.
- `img/share.jpg` is the link preview, 1200 by 630: Robert on the ledge, his two books, the tagline, Robert Neal, Senior Product Engineer. If the tagline changes, the picture has to change too.

## Where each piece lives

| Piece | File |
| --- | --- |
| Color, space, curves | `sass/base/_variables.scss` |
| Link lines, button fill, headings | `sass/base/_mixins.scss` |
| Portrait and opening | `sass/module/_hero.scss` |
| Header and menu | `sass/module/_site-nav.scss`, `js/main.js` |
| Button | `sass/module/_btn.scss` |
| Two books by his knee | `sass/module/_volume.scss` |
| Projects | `sass/module/_projects.scss` |
| Three skills | `sass/module/_skills.scss` |
| Jobs | `sass/module/_about.scss` |
| Player | `sass/module/_listen.scss`, `js/listen.js` |
| Recommended books | `sass/module/_books.scss`, `js/main.js` |
| Closing words | `sass/module/_closing.scss` |
| Footer and signature | `sass/module/_site-footer.scss` |
| Not-found page | `404.html`, `sass/module/_lost.scss` |
| Console | `sass/module/_console.scss`, `js/console.js` |

If something new needs making, see if one of these does it first.

## Words

- First person, short sentences. If a line could be on anyone's site, cut it.
- Numbers come from the resume or they don't go in.
- Links say where they go: "View my resume", never "learn more".
- He is Robert, not Rob. The work is marketing, not selling.
- The tagline is "I design, build and market digital products and experiences." It's in the opening, the description, the link preview and the share picture. Change all of them together.
- He's a Senior Product Engineer, with capitals. Section headings only capitalize the first word.
- Source Serif is only for words Robert really wrote. Anything an AI says for him is in Schibsted Grotesk, and it calls him Robert.
