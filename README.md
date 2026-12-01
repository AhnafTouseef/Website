# Skillwaves Flask Website

A Flask-based site and admin console for the Skillwaves learning platform.

> **Legacy name:** this project started as **Belajar.id** (its original working name). The public name is now
> `SITE_NAME` in `app.py` (`Skillwaves`), also settable with the `SITE_NAME` environment variable, and every page,
> title, logo text and admin label follows it. The old name survives only where it must: in the code comment above
> `SITE_NAME`, and in the importer, which still accepts content zips made before the rename (`belajar-export.json`
> manifest, `static/` paths).

## Folders

| Folder | What lives there |
|---|---|
| `static/css`, `static/js` | the site's skeleton: the only things in `static/` |
| `content/` | everything dynamic: `course/`, `instructors/`, `webinars/`, `images/`, `logo/`, `site/` (contact settings), `faq/`, `analytics/` and the default `webinar.jpg`. Served to visitors at `/media/...` (the data files `.json` and `curriculum.csv`, and anything starting with a dot, are never served) |
| `templates/` | page templates |
| `_trash/`, `_import/` | soft-deleted items and staged imports (created when needed, never served) |

An older install that still keeps its content inside `static/` is moved into `content/` automatically the first
time the new version starts (nothing is overwritten or deleted; a warning in the terminal says what moved).

## Our team page (`/team`)

The old About page is now **Our team** (`/about` redirects to it). Two sections, both built from the instructor records:

- **Founding members** (top, dark navy and gold): everyone ticked **founder / co-founder** in the instructor editor
  (`"founder": true` in `profile.json`), ordered by the `order` field. Each card shows photo, role, location, short
  description, up to four expertise tags, social links, CV link and a profile button.
- **Instructors** (below): every other published instructor as a course-style card (photo, name, role, short
  description, up to three tags, *View profile*).

If nobody is ticked as founder, the founding section is left out and everyone appears under Instructors. The home
page teaser shows the same founders. The picture style set for an instructor photo applies on every page.

## Run locally

```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5001`

## Course cards and thumbnails

Every course thumbnail is shown in a fixed **16:9** frame and cropped to fill it, so no image can change a card's size. Use a 16:9 image (e.g. 1280x720) to avoid cropping. To change the shape for the whole site, edit `--thumb-ratio` at the top of `static/css/main.css`.

Home page: the **2 newest** courses appear as compact side-by-side cards; with only 1 course it becomes a single card spanning the whole section. The Courses page gives each card a stable, random-looking pastel background (picked from the course folder name, from the palette `CARD_TINTS` in `app.py`).

## FAQ, messages, visitors and enrollments

Visitors are never asked for more than name, email and message. Everything else is tracked from our side.

- **General FAQ:** `content/faq/faq.csv`, two columns `question,answer`. Edit it in the admin **files** section (or in Excel and upload it). A blank line inside an answer starts a new paragraph; `{site_name}` becomes the site name. It is read on every request.
- **Messages:** the form on the FAQ page appends to `content/faq/messages.json` (a JSON list, one object per message; a `messages.csv` from an earlier version is imported automatically the first time and kept as `messages.imported-<date>.csv`). Each message has: id, received (Bangladesh time), status, name, email, message, visitor_id, ip, country, region, city, isp, visitor_timezone, device, browser, os, language, first_referrer, utm_source, utm_medium, utm_campaign, landing_page, user_agent, kind. **Course ideas:** the "What course would you like us to make?" box on the Courses page (`/suggest`) stores into the same file with `kind` = `idea`; only the idea is required, name and email are optional. The inbox marks them with a "course idea" tag and has a "course ideas" filter. Read them in the admin **messages** section (opening marks it read, delete to trash, download as CSV for Excel, "who is writing to us" summary, the pages each sender viewed).
- **Visitor tracker:** every page a real visitor opens becomes one row in `content/analytics/visits-YYYY-MM.csv` (one file per month): time, anonymous visitor id (cookie `vid`, 400 days), new/returning, ip, country, region, city, isp, page, referring site, campaign tags, device, browser, os, language. The admin **visitors** section shows online now, today / 7 days / 30 days, visitors per day, top pages, countries, cities, networks, sources, campaigns, devices, new vs returning, and the latest activity.
- **Enrollments per course:** a course page has one Enroll button, in the price card; it goes to `/course/<course>/enroll`, which records the visitor in `content/course/<course>/enrollments.csv` and sends them straight on to the course's enrol link. Admin: the **enrolled (n)** button on the courses list, or **enrollments** in the course editor. It records interest (a press of the button); whether the person then finished enrolling happens on the other site and is not visible. The same visitor pressing again within 30 minutes counts once. A duplicated course starts without the original's enrollments. Below 980 px wide (phones, tablets) the price card sits under the page content, so the hero shows an extra Enroll button that only scrolls down to the price card (`#enroll-card`); on a wide screen that hero button is hidden. The phone hero order is badge, title, picture, text, facts, buttons.
- **Location:** the country, region, city and network of an IP address are looked up at free public services (ipwho.is, then ipapi.co) from a background thread, once per IP, and remembered (also across restarts, from the visits log). Pages are never slowed down. These services receive the IP addresses of visitors.
- **Not tracked:** the admin console, logged-in admins, bots, and browsers that send Do Not Track or Global Privacy Control. Private and local addresses are never looked up.
- **Env switches:** `TRACK_VISITORS=off` (no visit or enrollment rows), `GEO_LOOKUP=off` (no outside lookups, location columns stay empty), `RESPECT_DNT=off` (ignore Do Not Track), `TRUSTED_PROXIES=1` (set the number of reverse proxies in front of the app: nginx, Cloudflare, a hosting platform. Without it every IP is the proxy's).
- **Privacy:** these files hold IP addresses and emails. They are never served at `/media/` and not shown on the website, but they are inside the transfer export (so they move with the site). Keep them out of GitHub: add `content/faq/messages.json`, `content/analytics/`, `content/course/*/enrollments.csv` and `content/.datalock` to `.gitignore`. Consider a short privacy page that tells visitors what is recorded.
- Form protection: a hidden field, a minimum fill-in time, 5 messages per hour per IP. The log files are plain CSV (UTF-8 with BOM), messages are JSON, and all are written under a lock, so simultaneous visitors cannot corrupt them.

## Contact details, footer and payment instructions

All of it lives in one file, `content/site/contact.json`, edited in the admin **Profile** page (Contact section) (nothing is hard-coded in Python or in the templates). A field left empty is simply not shown anywhere.

- **Ways to reach you** (email, phone, WhatsApp number, location, reply promise) show in the footer of every page and in the contact box on the FAQ page. The email becomes a mail link, the phone a tap-to-call link, the WhatsApp number a `wa.me` chat link (`01XXXXXXXXX` is read as a Bangladesh number, `+880...`).
- **Social accounts** (Facebook, Instagram, YouTube, LinkedIn, TikTok, Telegram, X, GitHub): paste the link, or an `@handle` for Instagram, TikTok, Telegram, X and GitHub. A link must point at its own platform, so a typo cannot send visitors elsewhere; `javascript:` and similar links are refused. Filled ones appear in the footer's Follow column and on the FAQ page.
- **Footer text** under the logo and the small **bottom line**. The `(c) year` and the site name are automatic.
- **Payment:** the "How to pay with bKash" box above the Enroll button on every course page: a number with a Copy button and the instructions (a blank line starts a new paragraph). A single course can use its own instructions in its editor (`payment_instructions` in `meta.json`); the site-wide number is still shown. The box is hidden while the course has no enroll link, or while both the number and the instructions are empty.
- The file is not served at `/media/`. A missing or damaged file falls back to the defaults and the page still opens in admin so it can be saved again.

## CSV table editor

Double-click any `.csv` in the admin Files browser (`faq.csv`, a course's `curriculum.csv`, the visitor logs...) and it opens as a table instead of a text box.

The same table editor is used for the **curriculum** in the course editor: it replaces the plain text box, and what you type is written to the form (and so to `curriculum.csv`) when you press *save changes*. Importing an Excel / CSV file redraws the table.

- **Editing:** click a cell and type (replaces it); Enter or double-click edits the existing text; Tab / Enter move on; Esc cancels; Alt+Enter is a line break inside a cell. Arrow keys, Shift+arrows (select a block), Ctrl+arrows, Home/End and Page Up/Down move around. Delete clears the selection.
- **Rows and columns:** `+ row`, `+ column`, delete, Alt+Up / Alt+Down move rows, a right-click menu (insert above/below, duplicate, delete) and a menu on every column header (insert, delete, move, sort A to Z or Z to A). Drag a header edge to resize a column.
- **Excel:** copy and paste cells as tab-separated text, in both directions. Pasting one value into a selected block fills the block.
- **Safety:** Ctrl+Z / Ctrl+Y undo and redo, an "unsaved changes" warning before closing, and a warning when the file was changed by someone else (or by the site itself) while you were editing. The file is written back the way it was: same delimiter (comma, semicolon or tab), same BOM, same line endings, same encoding. If you type characters an old Windows-1252 file cannot hold, it becomes UTF-8 and you are told.
- **Notes:** short rows are filled out to the width of the table, and empty rows at the end are dropped. Files up to 3 MB and 60,000 rows open (only the visible rows are drawn, so big files stay quick); "edit as text" is still available for files up to 512 KB. The plain text box now also keeps a file's BOM and Windows line endings when saving.

## Phone layout: cards in two columns

On phones (640px and narrower) every card grid runs in **two columns**: course cards (Courses, home, instructor profile), instructor and founder cards and the values on Our team, and the instructors on a course page. The templates mark those grids with the class `cards-2`, and the compact sizes live in the last block of `static/css/responsive.css`. A grid with a single card keeps the full width, and tablets and desktops are unchanged.

## Desktop scale

On screens 1024px and wider, everything below the banner and the nav bar is shown at 80% (like 80% browser zoom: text, images, spacing). To change it, edit `--site-zoom` in the last block of `static/css/main.css` (`0.8` now; `1` turns it off). Phones and tablets are not affected. The admin console has its own stylesheet and is not scaled.

## Picture style (every place a photo is set)

Course thumbnail, instructor photo, webinar cover, header logo, footer logo and the home brand-slide picture each have a
collapsible **picture style** panel in the admin, right under the upload box, with a live preview. A picture that has no
saved style looks exactly as it did before; only differences from the default are written to the JSON file
(`thumb_style` in `meta.json`, `photo_style` in `profile.json`, `cover_style` in `webinar.json`, `img` inside
`content/logo/branding.json`).

| Control | Course thumbnail | Instructor photo / webinar cover | Logos | Brand slide picture |
|---|---|---|---|---|
| fit, focus (left/right, top/bottom), zoom | yes | yes | – | has its own (above the panel) |
| border: style, width, colour | yes | yes | yes | yes |
| corners (keep / custom px / circle) | – (cards keep their shape) | yes | yes | – (it has its own shape) |
| shadow / glow (glow uses the border colour) | – | yes | yes | yes |
| custom CSS | yes | yes | yes | yes |

"none (as designed)" for border or shadow means *do not add one*; the page's own design stays. To remove a designed
border or shadow, use custom CSS (`border: none;` / `box-shadow: none;`).

**Custom CSS box** - for anything the controls do not cover. One `property: value;` per line, applied to the picture's
frame (max 600 characters, 20 lines), for example `filter: grayscale(1);` or `opacity: 0.9;`. Refused, with a message
naming the problem: selectors, braces, `@rules`, `url()`, `image-set()`, `expression()`, `javascript:`, `data:`, comments,
`cursor`, `content`, background/mask/border images, `position` other than static/relative, and `z-index` outside -1..10.
Nothing can be loaded from elsewhere and a picture cannot cover the page.

## Custom CSS and JS (admin → Custom code)

Style and behaviour changes (colours, spacing, animations, small scripts) go here instead of into the base files.

- **Where it loads:** the CSS link comes after `main.css` and `responsive.css`, the JS script is the last thing on the page, on every public page. It is never loaded on the admin pages, so a bad stylesheet cannot lock you out of the editor.
- **Where it lives:** `content/site/custom.json` (the published code, the draft and the on/off switch) and `content/site/custom-history.json` (replaced versions). Not in `static/`, which only holds the site's own css and js. Both travel with Files → Transfer ("other" part). Visitors get the code from `/custom.css` and `/custom.js`.
- **Switch:** on / off at the top. Off keeps the saved code but visitors get the base site only.
- **Draft and preview:** *save draft* keeps work in progress without touching the live site. *Save & preview* opens the public site with the draft applied, for the logged-in admin's browser only; a bar at the bottom says so and has *Stop preview*. *Publish* makes it live (if the switch is on). *Discard draft* goes back to the published code.
- **History:** every time published code is replaced, the old version is kept (the last 20). *Load into editor* puts it in the draft; *restore & publish* makes it live at once (the code it replaces goes into the history too).
- **JS errors:** the script runs inside a try block, so a runtime error is written to the browser console (`[custom.js]`) and cannot stop anything else on the page. A *syntax* error only stops the custom script itself.
- **Way out:** add `?nocustom=1` to any public address to see that page without custom code.
- **Limits:** 200 KB each for CSS and JS. The CSS box warns (but still saves) when its `{` and `}` do not pair up. One site-wide CSS and one JS; no per-page versions.

## Code editor and shortcuts

The two boxes on the **Custom code** page and the file manager's text editor (any text file, coloured by its extension) are a real code editor, not a plain text box: syntax colours, line numbers, folding, bracket matching and auto-closing, auto-indent, auto-complete suggestions (Ctrl+Space; CSS properties, JS keywords and so on), a find/replace bar, and a status bar with line and column, language, word wrap and a **shortcuts** list. Languages: CSS, JavaScript, TypeScript, JSON (invalid JSON gets a red mark, but saving is never blocked), HTML, XML/SVG, Markdown and Python; any other file is plain text with the same shortcuts.

| Keys | Does |
|---|---|
| Ctrl+F, Ctrl+H, F3 / Shift+F3, Ctrl+G | find, find and replace, next / previous match, go to line |
| Ctrl+D, Ctrl+Shift+L | select the next occurrence of the word, select every occurrence (then type once to edit them all) |
| Alt+Click, Ctrl+Alt+Up/Down, Alt+Shift+drag | extra cursors, column selection |
| Alt+Up/Down, Shift+Alt+Up/Down | move line, copy line |
| Ctrl+Shift+K, Ctrl+L | delete line, select line |
| Ctrl+Enter, Ctrl+Shift+Enter | new line below, new line above |
| Ctrl+/, Shift+Alt+A | comment line (in the file's own comment style), block comment |
| Tab, Shift+Tab, Ctrl+], Ctrl+[ | indent (4 spaces), outdent |
| Ctrl+Shift+[ and ], Ctrl+Shift+\\ | fold and unfold, jump to the matching bracket |
| Alt+Z | word wrap on / off |
| Ctrl+Z, Ctrl+Y, Ctrl+U | undo, redo, undo the last cursor move |
| Ctrl+S | save (file editor) |

On a Mac use Cmd for Ctrl and Option for Alt. Escape closes the find bar, or the file editor when nothing is selected.

- **How it is built:** the editor is CodeMirror 6 (MIT licence), bundled into one file, `static/js/codeedit.js`, so nothing is loaded from the internet. `static/js/codeedit.src.js` is the readable source (our wrapper); to rebuild the bundle: `npm install esbuild codemirror @codemirror/state @codemirror/view @codemirror/commands @codemirror/search @codemirror/autocomplete @codemirror/language @codemirror/lint @codemirror/lang-css @codemirror/lang-javascript @codemirror/lang-json @codemirror/lang-html @codemirror/lang-markdown @codemirror/lang-python @codemirror/lang-xml @lezer/highlight`, then `npx esbuild codeedit.src.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --outfile=codeedit.js`, and put the licence line back at the top of the result.
- **Fallback:** the original text box is kept in the page, hidden, and stays in sync (the form still posts it). If `codeedit.js` is missing or fails to load, the plain text box simply shows instead.
- **Other text boxes** (descriptions, bios and so on) are ordinary text boxes on purpose; only code gets the editor. To give another box the editor, add `data-code="css"` (or `javascript`, `json`, `html`, `markdown`, `python`, `text`) and load `js/codeedit.js` before the page's own script.

## Link previews and search basics

Every public page carries a `<meta name="description">`, a canonical link, Open Graph and Twitter-card tags (so a pasted link shows a title, description and picture), a favicon and JSON-LD (Organization on the home page, Course on course pages, Event for the next dated webinar). The picture is the course thumbnail, the instructor photo or the webinar cover where there is one, otherwise the home brand slide. The description comes from the course/instructor/webinar text, or from the home slide's text on general pages.

- `/sitemap.xml` lists the home, Courses, Webinar, Team and FAQ pages, every open course and every published instructor. Coming-soon and hidden items and the admin console are never listed.
- `/robots.txt` allows everything except the idea form and the Enroll redirect, and points to the sitemap. It never mentions the admin address (the admin pages carry `noindex` themselves).
- `/favicon.svg` is a built-in navy tile with the first letter of `SITE_NAME`.
- Environment variables: `SITE_URL` (for example `https://skillwaves.example`; used for the absolute links in these tags and the sitemap; empty = the address the visitor used) and `SITE_DESCRIPTION` (default description for general pages).

## Moving to another server (zip for content)

Courses, instructors, webinars, images and logos are your data, not code, and live in `content/`. The code can move
by whatever means you use; the content moves through the **Transfer** section at the bottom of the admin Files page:

1. **Old server:** admin, *Files*, scroll to *Transfer*, tick the parts, *download the content zip* (images, PDFs and every file of every course, instructor and webinar, plus `branding.json`).
2. **New server:** put the code there, `pip install -r requirements.txt`, `python app.py` (a fresh admin password and secret key are generated; set your own with `ADMIN_PASSWORD` / `SECRET_KEY`).
3. **New server:** admin, *Files*, scroll to *Transfer*, drop the zip on the import box. You see what it contains and how much already exists, then choose *add only what is new*, *add and overwrite* or *make this server match the zip* (which first moves the current content to the trash, so it is restorable).

The zip never contains code, the admin password, the secret key, the trash or hidden files. Every file type travels. It is checked while importing only for safety: no paths leaving `content/`, no links or password-protected entries, size and entry limits.

## File browser

Admin, *files*: a full file manager for everything under `content/` (the code in `static/css` and `static/js` and everything outside `content/` cannot be reached).

- Folder tree, breadcrumbs, list or thumbnail view, sort, search in the current folder and its sub-folders.
- Upload files or whole folders (button or drag and drop, with progress), new folder, new text file, rename, copy, cut, paste, move by dragging (hold Ctrl to copy), properties with the public link.
- Name clashes always ask: replace, keep both, or skip.
- **Delete moves to the trash** (admin, *trash*), where it can be restored in place. Core folders (`course`, `instructors`, `webinars`, `images`, `logo`) cannot be deleted, renamed or moved.
- Preview images, PDF, audio and video. Edit any text file in place in the code editor (colours and shortcuts, see *Code editor and shortcuts*; Ctrl+S saves).
- **Zip:** upload a zip and unpack it (into a folder named after it, or right here), unzip a zip already on the server, or select files and folders and download them as one zip.
- Keyboard: click / Ctrl-click / Shift-click, Ctrl+A, F2, Delete, Enter, Backspace (up), Ctrl+C / X / V, arrow keys.
- Inside `course/`, `instructors/` and `webinars/` every folder is one course, person or webinar, so folder names must be lowercase slugs and loose files are not accepted there.

It behaves like a file manager on a computer: **any file type** can be uploaded, created (a new file starts empty, any name), renamed to any extension, opened or downloaded, and nothing is checked against its name or contents (a `.jpg` that is not really a picture is stored as it is; an empty `.json` can be saved; a `.json` that is not valid JSON saves with a note, not a refusal). Double-clicking opens a file in the text editor when it is text (any extension, up to 512 KB) and downloads it when it is not. SVG files are stored exactly as uploaded.

Everything inside `content/` is dynamic, so every folder in it, including `course`, `instructors`, `webinars`, `images`, `logo`, `site` and `faq`, can be deleted (it goes to the trash and can be restored), renamed or moved. The site shows empty states without them, and adding a course, webinar or instructor from the admin recreates its folder.

What is still guarded, because it protects the site rather than restricting you: names with characters Windows does not allow, names starting with a dot, `..` paths and links, zip bombs and "zip slip" archives are refused. Files that a browser would run if opened as a page (`.html`, `.js`, `.svg`, `.xml`) are served from `/media/` inside a sandbox, so they cannot run scripts or touch the admin session. The photo and CV fields in the course and instructor editors still require a real image / PDF, because the site draws them as such. Everything in `static/` is public on the website, so put only what you want shown there.

Limits (environment variables): `MAX_UPLOAD_MB` (default 300, per upload batch or import zip) and `MAX_UNZIP_MB` (default 1000, what a zip may unpack to). The browser splits big uploads into batches automatically. This needs Flask 3.1 or newer (`pip install -U Flask`); on older Flask uploads are limited to 12 MB.

## Adding content (no code changes needed)

Courses, instructors and webinars are read from folders on every page load, so just add or edit files and refresh the browser.

### Add a course: `content/course/<course-folder>/`

The folder name becomes the course URL (`/course/<course-folder>`), so use lowercase letters and hyphens.

| File | Purpose |
|---|---|
| `meta.json` | Course details (see below) |
| `curriculum.csv` | The curriculum sheet, any columns (see below) |
| `thumbnail.jpg` | Course image (`.png`, `.webp`, `.jpeg` also work) |

`meta.json` keys (all optional except you should set `title`):

```json
{
    "title": "Course title",
    "tagline": "Enrolling Now · Cohort 1",
    "subtitle": "One-line summary shown on cards",
    "description": "Longer text shown at the top of the course page",
    "duration": "8 Weeks",
    "capacity": "Max 30 Students",
    "certificate": "Certificate",
    "price": "Tk 500.00",
    "discount": 20,
    "start_date": "July 21, 2024",
    "enroll_link": "https://forms.gle/...",
    "webinar": "",
    "features": ["shown in the price box"],
    "what_you_will_learn": ["shown as ticks"],
    "instructors": ["Exact Name As In profile.json"],
    "order": 1,
    "added": "2026-10-25",
    "published": true
}
```

- `discount` (optional): a percentage from 0 to 99.99 (`20` or `12.5`). Leave it out for no discount. The public site then shows the original price grey and struck through, the new price in a vivid red, and an "N% OFF" badge on the card thumbnail and course page; the Enroll button shows the discounted price too. The new price is worked out with whole-number maths and keeps your currency text, commas and decimals (`Tk 1,500.00` at 12.5% = `Tk 1,312.50`). `price` must contain a number for a discount to apply (a warning is logged otherwise). Keep `price` as the normal, undiscounted price.
- `webinar` (optional): the folder name of a webinar from the **Webinars** section, picked from a dropdown in the course editor (hidden webinars are listed too, marked "(hidden)", but only a published one is shown). The course page then shows "Webinar: title · date →" linking to it on `/webinar`. Empty = a webinar that lists this course in its own `courses` is used, if any. The older pasted `webinar_link` (a plain URL) still works, and only when no webinar is picked; the editor shows that box only while the course still has such a link.
- `order`: lower numbers first. The first course is also what the header "Enroll Now" button opens.
- `added`: date the course was added (`YYYY-MM-DD`). The home page shows the **2 newest** courses by this date; the Courses page shows all of them in a grid ordered by `order`. If `added` is missing, the file's modified time is used, so set it. The admin console fills it in automatically.
- `published: false` hides a course without deleting its folder.
- `coming_soon: true` (with `published: true`) announces a course that is not ready. It shows as a card in the **Coming Soon** section of the home and Courses pages (title, `subtitle`, `start_date` written as an expected time such as `Est. Q1 2027`, and only the `icon` emoji, `✨` when empty: a coming-soon card never shows the thumbnail, it stays hidden until the course is published). It has no course page (its address goes to the Courses page), no Enroll button, and is left out of the main grid, the home featured cards, instructor profiles and webinar links. Only a `title` is needed. In the admin editor this is the **Status** choice (draft / coming soon / published); switching it to published moves the course to the main grid. The six placeholder cards that used to be typed into `app.py` were created once as ordinary coming-soon course folders (marker file `content/site/coming-soon-seeded.txt`); edit or delete them like any course.
- Folders starting with `_` or `.` are ignored.

`curriculum.csv` is **whatever sheet the instructor wrote**: any number of columns, any rows, any wording. The course page shows it exactly as it is, as a table: the first row becomes the table header, every other row is shown in its own order, and nothing is renamed, grouped or reinterpreted. Different instructors can lay their curriculum out differently.

```csv
Month,Session,Date,Hours,Topics covered
Month 1,Intro,05-Nov-2026,3,"Setup
Variables"
,Loops,12-Nov-2026,3,for / while
Month 2,Project kickoff,26-Nov-2026,2,Plan your project
```

- An empty cell under a filled cell is drawn joined to it (like a merged cell in Excel).
- Line breaks inside a cell are kept, and web addresses (`https://…`) become links.
- Only empty rows at the top/bottom and columns with no content at all are dropped. Limits: 2000 rows, 40 columns.
- Sheets with up to 3 columns sit in the main column; wider sheets get the full page width and scroll sideways on phones.
- If you edit it in Excel, save as **CSV UTF-8**, or skip this and upload the `.xlsx` in the admin console.

### Add an instructor: `content/instructors/<person-folder>/`

| File | Purpose |
|---|---|
| `profile.json` | the profile (below) |
| `photo.jpg` | Profile image (`.png`, `.webp`, `.jpeg` also work) |
| `cv.pdf` | optional CV, linked from the profile page |

Only `name` is needed. **Every other key is optional**, and a section is simply not shown on the public profile when it is empty (a fresh graduate has no job experience, and that is fine):

```json
{
    "name": "Jane Doe",
    "role": "Lead Instructor",
    "bio": "Short description for the instructor cards.",
    "biography": "Longer story.\n\nA blank line starts a new paragraph.",
    "teaching_approach": "What students can expect.",
    "location": "Dhaka, Bangladesh",
    "email": "jane@example.com",
    "phone": "+880 1711-000000",
    "website": "https://example.com",
    "socials": [{"platform": "LinkedIn", "url": "https://linkedin.com/in/jane"}],
    "expertise": ["Python", "Data analysis"],
    "languages": ["Bangla", "English"],
    "education": [{"degree": "B.Sc. in CSE", "institution": "KUET", "period": "2019-2023", "details": ""}],
    "experience": [{"role": "Data Analyst", "organization": "Acme", "period": "2023-now", "details": ""}],
    "certifications": [{"name": "AWS SA", "issuer": "AWS", "year": "2024", "link": ""}],
    "achievements": [{"title": "Won a hackathon", "year": "2025", "details": "", "link": ""}],
    "sections": [{"title": "Awards", "items": ["Gold medal", "Best paper"]}],
    "order": 1,
    "published": true
}
```

- `bio` is the short text on cards; `biography` is the long text on the profile page `/instructor/<folder-name>`.
- Links must be `http(s)` web addresses (`github.com/me` is turned into `https://github.com/me`). Anything else (`javascript:` etc.) is dropped. A bad email/phone is not shown.
- `published: false` hides the instructor everywhere on the public site.
- `founder: true` puts the person in the **Founding members** section of the Our team page and in the home page teaser (tickbox *founder / co-founder* in the admin editor). Leave it out for a normal instructor.
- Courses pick instructors by `name` (case and extra spaces don't matter). Course pages and the Our team page link each instructor card to their profile page.

Problems (bad JSON, unknown instructor name, missing curriculum) never crash the site; they are printed in the terminal where `python app.py` is running.

## Admin console (hidden)

A developer-style control panel for courses. It is not linked from the public site.

- **Scroll position:** clicking a link to the page you are already on, saving, deleting, sorting and so on reload the page, and the console puts you back where you were instead of at the top (`static/js/admin_scroll.js`; the position is remembered for 20 seconds and only if the next page is the same address; going to another page, back/forward and reload are left alone). When a save leaves its message at the top, out of sight, the message is also shown as a small note for a few seconds. If a save fails, you are left at the top so the error is visible.
- URL: `http://127.0.0.1:5001/_console/` (change the path with the `ADMIN_URL_PREFIX` environment variable, e.g. `ADMIN_URL_PREFIX=ops-7f3k`)
- Password: on first start a random password is generated, saved in `admin_password.txt` and printed once in the terminal. To choose your own, set the `ADMIN_PASSWORD` environment variable or edit that file.
- `secret_key.txt` (session signing key) is generated the same way, or set `SECRET_KEY`. Keep both files private; `.gitignore` already excludes them.

Layout: the top row holds the console name, the session time, *view site* and *logout*. The section tabs sit in their own second row, each with an icon (inline SVG in `templates/admin_base.html`, no icon files or libraries), and that row stays pinned while the page scrolls. On a phone the tabs stack icon over label and the row scrolls sideways, starting at the current tab.

What it does:

| Page | Purpose |
|---|---|
| Courses | every folder in `content/course/` incl. hidden and broken ones; stats, health warnings, raw `meta.json` / `curriculum.csv`, file list; edit, publish/hide, duplicate, delete, enrolment list |
| + new course / edit | **Status** at the top (draft / coming soon / published); form for all `meta.json` fields incl. optional discount % with a live "was / now" preview; curriculum import from an Excel (`.xlsx`) or CSV file (drag and drop; first sheet; **all columns and rows are kept exactly as in the sheet**, dates and numbers formatted as Excel shows them, hidden rows/columns left out) with a live table preview and the text box still editable; thumbnail uploader with drag and drop, 16:9 preview, one-click remove with undo; per-course payment instructions; live `meta.json` preview; Ctrl+S to save |
| Webinars | add, edit, hide and delete live sessions (see below) |
| Instructors | the people behind the courses: add, edit, publish/hide, delete (see below) |
| Files | the file browser (below), and under it **Transfer**: export / import all content as one zip. Every `.csv` opens in a **table editor** (below). Drag a rectangle over empty space or the size / date columns to select several items (Ctrl or Shift adds to the selection) |
| Profile | one page, one Save button: **Branding** (logos, home slide; see below) and **Contact** (email, phone, WhatsApp, location, social accounts, footer text, bKash number and payment instructions) |
| Custom code | your own CSS and JS, loaded after the base code (see below) |
| Visitors | who visits the site, by day, country, device and source |
| Messages | the FAQ form inbox: one line per message like a mail app; click a line to read it in a popup, which also marks it as read (reply, mark as unread, delete) |
| Trash | deleted courses, instructors, webinars, files and messages are moved to `_trash/` (outside `content/`), restorable or deletable forever. The type column shows the file's extension (`csv`, `jpg`, …, `folder`); click any column heading to sort, click again to reverse |
| System | versions, paths, registered routes, instructors/logos/webinars found, the site clock and its status, recent log |

### Instructors section

- **There are no instructor accounts.** Profiles are created and edited in this one console by the manager, or by an instructor the manager lets use it. Everything goes through the same login, CSRF protection and activity log.
- **+ add instructor** opens a form where only the name is required. Optional sections (each can simply be left empty): photo, short description, biography, how I teach, location, email, phone, website, any number of social/professional links, CV (PDF), expertise tags, languages, education, experience, certifications, projects and achievements, and free-form extra sections (publications, awards, volunteering...). Repeatable lists have **+ add**, up/down and ✕ buttons, and a "profile strength" checklist shows what is filled in.
- New instructors start as drafts (hidden) until you tick **published**.
- Renaming an instructor updates every course that lists the old name. Deleting moves the folder to `_trash/` (restorable); courses that still list the name show it as plain text.
- Uploads are checked by content: photos must be real JPG/PNG/WEBP/GIF (max 5 MB), the CV a real PDF (max 5 MB). Everything you enter is public, so add only what you want shown.

### Webinars section

A webinar lives in `content/webinars/<folder>/webinar.json` (plus an optional `cover.jpg/png/webp/gif`; without one, `content/webinar.jpg` is used). You can create zero, one or many, from the admin or by hand.

| Key | Meaning |
|---|---|
| `title` (required), `subtitle`, `description` | text; blank lines in the description make paragraphs |
| `date` (`YYYY-MM-DD`), `time` (`HH:MM`, 24 h) | the **start** time, always **Bangladesh time (UTC+6)**. Both empty = "date to be announced" |
| `tba` | `true` shows "Date to be announced (TBA)" instead of the date even when a date and time are stored (they are kept, just hidden; the join link does not open by itself). In the editor it is the **TBA** tickbox; untick it when the date is final |
| `platform`, `capacity` | shown as facts; capacity is text only, nothing is enforced |
| `join_link` | revealed on the page at the start time (never present in the page before that) |
| `rsvp_link` | optional "let us know you're coming" link. Anyone can join without it; it is only a headcount |
| `agenda` | list of `{time, item}` |
| `speakers` | instructor names (linked to their profile pages) |
| `courses` | course folder names; a course page shows a "Webinar: ..." link to its soonest linked webinar |
| `published` | `false` hides it everywhere |

How it behaves:

- A webinar only has a start time (nobody knows how long it will run), so there is no "ended" state. It shows **upcoming** until the start time, then **started** with the join link. It stays on the page **until you hide or delete it** in the admin; nothing is removed automatically. There are no recordings and no past list.
- `/webinar` shows the soonest webinar with full details, then every later one as a single full-width notice line ("More details" opens the rest). Later lines carry no join link (when one becomes the soonest it moves to the top and gets it) but do carry the **"Let us know you're coming"** button when `rsvp_link` is set. On the featured webinar that button is a solid gold, glowing button placed above the join note, so it cannot be missed. **Once a webinar has started the button disappears** everywhere (webinar page and home slider), since the headcount no longer matters. With none planned the page says so.
- Webinars with `tba` (or no valid date) are listed last, show "TBA" in place of the date and are left out of the home slider.
- The home hero is a slider: the brand slide first, then up to 3 webinar slides. With no webinar it is just the brand slide. It autoplays, and pauses on hover, keyboard focus and when the tab is hidden; no autoplay when the visitor prefers reduced motion.
- Which webinar a course page offers: the one picked in the course editor (`webinar`), else an old pasted `webinar_link`, else the soonest webinar that lists the course.
- Restoring a webinar from the trash brings it back as a draft (hidden) until you tick **published**.

#### Time

The site never trusts the visitor's device clock. The server keeps its own clock corrected from an online time service (tried in order: timeapi.io, worldtimeapi.org, the `Date` header of google.com), re-checked every 10 minutes, retried every minute after a failure. If no service is reachable it keeps the last correction, or uses the server's own clock. The join link reveals itself by the page reloading once, at the moment the server says the webinar starts.

- The **system** page shows the clock status (ok / stale / waiting / off) and the current Bangladesh time.
- Set `TIME_SYNC=off` to skip the online check (e.g. offline development, tests).
- Keep the server's own clock reasonably right too (NTP is on by default on most hosts); it is the fallback.

### Branding (top half of the Profile page)

Logo, hero picture and hero text are managed here, not in code. Settings are saved in `content/logo/branding.json`; if it is missing or damaged the defaults are used.

- **Header logo** and **footer logo**: upload a PNG, JPG, WEBP, GIF or **SVG** (max 5 MB). Set the height (desktop and phone separately) and the alignment (left / center / right). The footer logo can also be shown plain, on a soft plate or on white (useful for dark logos), or left empty to reuse the header logo. Files are saved as `content/logo/header.<ext>` and `content/logo/footer.<ext>`; your own files in that folder are never touched. With no setting at all, the old behaviour (a logo picked from `content/logo/`) still applies.
- **Hero picture** (`content/images/brand-slide.<ext>`, default `content/webinar.jpg`): fit (cover/contain), focus point (x / y), zoom (100 to 300%), shape (rounded / square / circle), ratio (3:2, 4:3, 16:9, 1:1, 4:5), side (left/right) and tilt. Every control has a live preview next to it.
- **Hero text**: badge, headline (with one highlighted word), paragraph and the two button labels. A blank headline falls back to the default.
- Replaced images show up immediately (their URLs carry a version stamp, so browsers never keep the old one).
- **SVG rules** (an SVG can carry code, so it is checked before saving): UTF-8 only, max 1 MB, must be a real `<svg>` with a `viewBox` (or width and height). Scripts, `foreignObject`, animation, `on...` handlers, external references, DOCTYPE/ENTITY and CSS `@import` / external `url()` are refused with the reason shown. Images embedded as `data:` (PNG/JPG/GIF/WEBP) are fine. SVGs are also served with a locked-down security header.

Safety notes:

- Login is rate-limited (5 wrong passwords = 5 minute lock) and sessions expire after 8 hours idle. Every action needs a CSRF token.
- Curriculum import reads `.xlsx` with the Python standard library only (no new packages). Max 2 MB, 2000 rows; files with DTDs/entities are refused. Old `.xls` is not supported: save as `.xlsx` or CSV.
- Uploaded thumbnails are checked by their real content (JPG/PNG/WEBP/GIF only, max 5 MB); the file name you upload is ignored.
- The folder name (slug) is fixed after creation. Editing a course keeps any extra keys you added to `meta.json` by hand.
- The FAQ is the file `content/faq/faq.csv`: edit it in the Files page.
- If you deploy this publicly: use HTTPS, turn off `debug=True` in the last line of `app.py`, and set `ADMIN_PASSWORD` / `SECRET_KEY` as environment variables.
