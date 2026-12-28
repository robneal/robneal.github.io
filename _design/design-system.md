# The ledge: how this site looks and moves

Version 0.9.0. Read this before you change how anything looks, and update it when a rule changes. The same rules, drawn out, are on the Design system page of the design canvas.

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
| `$deep-teal` | Links and small labels on white |
| `$gray` | Window bars and one quiet block |
| `$night` | The console, and nothing else |

- Teal on white is only 2.4:1, so teal is never text on a light background. Use `$deep-teal`.
- The order is white, ink, white, ink. The footer is always ink.
- The photo is always in full color, on white or on ink. Never on teal, and never tinted.

## Type

- **Schibsted Grotesk** (`$sans`) is for the work: headings, labels, buttons, facts.
- **Source Serif 4** (`$serif`) is for Robert talking: the greeting, About me, the closing words, his signature.
- Section headings use the `heading` mixin. Text is never smaller than 15px. The only smaller words are the ones printed on a book.

## Space

- `$space` goes above and below every section (88px on a phone, 152px on a wide screen). `$gutter` is the side margin.
- Phone is up to 699px, tablet is 700 to 1039px, desktop is 1040px and up. Use the `phone` and `tablet` mixins.
- Check 390, 820, 1040 and 1440 before you push. Nothing may scroll sideways.

## The two books by his knee

| | Can't open yet | Can open |
| --- | --- | --- |
| Markup | `<div class="volume">` | `<a class="volume volume--open">` |
| Label on the ledge | "Coming soon", quiet, no line, no arrow | "Available now", white, teal line, arrow |
| Movement | None at all | The cover lifts three times, then waits. Point at it and it opens to the first page. |

They stand between the words and Robert on a desktop, under the words on a tablet, and under his picture on a phone. When *Patterns of Marketing* is out, give it a link, a first page and "Available now".

## Links and buttons

- A link to another site has an arrow, opens in a new tab, and says so to screen readers. The arrow is always visible, because a phone can't hover.
- A link in a sentence or a row has a teal line. Point at it and the line runs out to the right and back in from the left (`line`, `line-runs`).
- A menu link has no line until you point at it (`line-draws`, `line-drawn`).
- A button fills with its next color from the left: ink with teal, teal with mist (`fills`).
- One solid button per section. Everything else is a link.
- Anything you can press is at least 44px tall to a finger. Use `reach` when the words are smaller than that.

## Motion

Everything that moves uses one of these. If a new thing needs to move, pick one before you invent one.

| Name | What it does | Where |
| --- | --- | --- |
| Sit | Drops 44px and settles, 640ms | Robert and his two books |
| Rise | Comes up 56px, 480ms, 80ms apart | Headings, text, projects |
| Shelve | Comes up from behind the shelf, 640ms, 45ms apart | Favorite books |
| Wipe | Fills from the bottom, 560ms, 110ms apart | The three skills |
| Pull | Turns from spine to cover, 640ms | Picking a favorite book |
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
- The reader drives. Nothing pins, snaps or takes over scrolling.
- Hover adds something. It never moves a line of text.
- A hint moves three times at most, then stops. The blinking cursor after the signature is the one exception.
- Two curves only: `$glide` to arrive, `$land` to land.
- With `prefers-reduced-motion`, everything is already in place and nothing loops.

## Icons and pictures

- `favicon.ico` and `img/favicon-192.png` are his face in an ink circle with clear corners. Small sizes are cropped closer, so it still reads as a face at 16px.
- `img/favicon-180.png` is the home screen icon. It stays square and full, because a phone cuts the corners itself and fills clear ones with black.
- `img/share.jpg` is the link preview, 1200 by 630: Robert on the ledge, his two books, Robert Neal, Senior Product Engineer.

## Where each piece lives

| Piece | File |
| --- | --- |
| Color, space, curves | `sass/base/_variables.scss` |
| Link lines, button fill, headings | `sass/base/_mixins.scss` |
| Portrait and opening | `sass/module/_hero.scss` |
| Menu | `sass/module/_site-nav.scss` |
| Button | `sass/module/_btn.scss` |
| Two books by his knee | `sass/module/_volume.scss` |
| Projects | `sass/module/_projects.scss` |
| Three skills | `sass/module/_skills.scss` |
| Jobs | `sass/module/_about.scss` |
| Player | `sass/module/_listen.scss`, `js/listen.js` |
| Favorite books | `sass/module/_books.scss`, `js/main.js` |
| Footer and signature | `sass/module/_site-footer.scss` |
| Console | `sass/module/_console.scss`, `js/console.js` |

If something new needs making, see if one of these does it first.

## Words

- First person, short sentences. If a line could be on anyone's site, cut it.
- Numbers come from the resume or they don't go in.
- Links say where they go: "View my resume", never "learn more".
- He is Robert, not Rob. The work is marketing, not selling.
- Source Serif is only for words Robert really wrote. Anything an AI says for him is in Schibsted Grotesk, and it calls him Robert.
