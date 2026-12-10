# CoreWebAI Restaurant – demo website with menu admin

**Live demo:** <https://corewebai-restaurant.pages.dev/>

A premium, mobile-first website for a **fictional** Punjabi / North Indian family restaurant in Sangli, Maharashtra, built as a portfolio demo.

- Plain HTML5, CSS3 and vanilla JavaScript. No framework, no build step, no npm.
- Hosted free as a static site on **Cloudflare Pages**.
- The menu lives in a **Google Sheet**. A **Google Apps Script** web app is the only "backend": it serves the menu to the website and checks the owner's login when the menu is edited.
- If the Sheet can't be reached, the menu page shows the built-in backup menu (`js/menu-data.js`), so it is never empty.

> All business details (name, address, phone, people, reviews) are fictional. Phone `+91 98765 43210` and `hello@example.com` are placeholders.

## Files

| Path | What it is |
|---|---|
| `index.html` | Home: hero, signature dishes, story, why us, sample reviews, live open/closed hours, map |
| `menu.html` | Menu and QR table menu (`menu.html?table=5`) with search, Veg only, Bestsellers, category chips |
| `about.html` | Story, owner and chef, food philosophy, ingredients, photos, photo credits |
| `contact.html` | Contact cards, Google Map, Get Directions, WhatsApp booking form, FAQ |
| `admin.html` | Owner's menu editor (noindex, not linked from the site) |
| `404.html` | Not-found page (Cloudflare Pages serves it automatically) |
| `css/style.css`, `css/admin.css` | Styles |
| `js/config.js` | **The one place for `SCRIPT_URL`** (your Apps Script web app URL) |
| `js/main.js` | Mobile menu, scroll reveal, open/closed status, WhatsApp booking form |
| `js/menu.js` | Loads and filters the menu |
| `js/menu-data.js` | Backup menu (34 dishes) and the list of dish photos the admin can pick |
| `js/admin.js` | Admin login and editor |
| `apps-script/Code.gs` | Google Apps Script backend (paste into the Sheet's Apps Script editor) |
| `assets/images/dishes/` | 640×480 WebP dish photos (+ `placeholder.webp`) |
| `assets/images/site/` | Hero, interior and kitchen photos, `og-image.webp` |
| `_headers` | Cloudflare security headers (CSP, HSTS, noindex for admin) |
| `robots.txt`, `sitemap.xml` | SEO (admin is blocked) |
| `CREDITS.md` | Photo sources and licences (Wikimedia Commons, CC BY / CC BY-SA) |

---

## 1. Run it locally

**Quickest:** double-click `index.html`. Everything works except the live menu from Google (the menu page shows the backup menu).

**Recommended (a real local server):** open a terminal in this folder and run:

```powershell
python -m http.server 8080
```

Then open <http://localhost:8080> in your browser. Stop it with `Ctrl + C`.

Try the QR table menu at <http://localhost:8080/menu.html?table=5>.

---

## 2. Google setup (step by step, for beginners)

You need a Google account. This takes about 10 minutes and you only do it once.

### 2.1 Create the Google Sheet

1. Go to <https://sheets.google.com> and click **Blank spreadsheet**.
2. Name it, for example **CoreWebAI Restaurant Menu** (click "Untitled spreadsheet" at the top left).

You don't need to type anything into the Sheet – the script creates the `Menu` tab for you.

### 2.2 Add the Apps Script

1. In the Sheet, click **Extensions → Apps Script**. A new tab opens with a file called `Code.gs`.
2. Delete everything in that file.
3. Open `apps-script/Code.gs` from this project, copy **all** of it, and paste it into the editor.
4. Click the **Save** icon (💾) or press `Ctrl + S`.

### 2.3 Fill the Sheet with the sample menu (one click)

1. In the toolbar at the top of the Apps Script editor, pick **setupSheet** from the function dropdown (next to "Debug").
2. Click **Run**.
3. The first time, Google asks for permission: click **Review permissions** → choose your account → **Advanced** → **Go to (project name) (unsafe)** → **Allow**. (It says "unsafe" only because you wrote the script yourself and Google hasn't reviewed it.)
4. Go back to the Sheet tab. You now have a **Menu** tab with this header row and 34 dishes:

   `category | name | description | price | veg | available | tag | image`

   - `veg` and `available`: `yes` or `no`
   - `tag`: empty, `best` (Bestseller) or `chef` (Chef's Special)
   - `image`: a file name from `assets/images/dishes/`, e.g. `butter-chicken.webp`

> Running `setupSheet` again **replaces** the menu with the sample menu. Only run it once.

### 2.4 Set the admin username and password (Script Properties)

The password is never written in the website code. It is stored privately in the script:

1. In the Apps Script editor, click the **⚙ Project Settings** icon in the left sidebar.
2. Scroll down to **Script Properties** and click **Add script property**.
3. Add two properties:

   | Property | Value |
   |---|---|
   | `ADMIN_USER` | the owner's username, e.g. `owner` |
   | `ADMIN_PASS` | a strong password, e.g. 12+ characters with numbers |

4. Click **Save script properties**.

### 2.5 Deploy as a Web app

1. Click the blue **Deploy** button (top right) → **New deployment**.
2. Click the ⚙ gear next to "Select type" and choose **Web app**.
3. Fill in:
   - **Description:** `Menu API v1`
   - **Execute as:** **Me** (your Google account)
   - **Who has access:** **Anyone**  ← required so the public website can read the menu
4. Click **Deploy** (authorise again if asked).
5. Copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfycb..../exec`

Test it: paste the URL into your browser. You should see text starting with `{"ok":true,"menu":[`.

### 2.6 Paste the URL into the website

1. Open `js/config.js`.
2. Paste the URL between the quotes:

   ```js
   SCRIPT_URL: "https://script.google.com/macros/s/AKfycb..../exec",
   ```

3. Save, then upload the site again (section 4). That's it – the menu page now reads from your Sheet, and `admin.html` shows the login screen.

**Why this works without CORS errors:** the website reads the menu with a normal `GET`, and saves with a `POST` whose body is plain text with no custom headers. That is a "simple request", so the browser does not send a CORS preflight, which Apps Script can't answer.

---

## 3. Redeploy the script after changes (keep the same URL)

If you edit `Code.gs` later, the live web app does **not** change until you publish a new version. To keep the same URL:

1. In the Apps Script editor click **Deploy → Manage deployments**.
2. Select your existing deployment and click the ✏️ **Edit** (pencil) icon.
3. Under **Version**, choose **New version**.
4. Click **Deploy**.

The URL stays exactly the same, so `js/config.js` needs no change.
(Using **Deploy → New deployment** instead would create a *new* URL.)

Editing the Sheet itself or the Script Properties needs no redeploy – changes are live immediately.

---

## 4. Deploy to Cloudflare Pages (free)

### Option A – connect a GitHub repository (auto-deploys on every push)

1. Push this folder to a GitHub repository.
2. In the Cloudflare dashboard go to **Workers & Pages → Create → Pages → Connect to Git**.
3. Pick the repository and set:
   - **Framework preset:** None
   - **Build command:** *(leave empty)*
   - **Build output directory:** `/`
4. Click **Save and Deploy**. Your site is live at `https://<project-name>.pages.dev`.

### Option B – direct upload (no Git)

1. **Workers & Pages → Create → Pages → Upload assets**.
2. Name the project, drag this whole folder in, and click **Deploy**.

### After the first deploy

- If your address is not `https://corewebai-restaurant.pages.dev`, replace that address in the `<head>` of each page (canonical and `og:` tags), in `sitemap.xml` and in `robots.txt`.
- `_headers` is applied automatically (security headers, CSP, `noindex` for the admin page).
- Cloudflare serves pages without `.html` (`/menu`), and `404.html` for unknown addresses.
- **QR codes for tables:** make one QR code per table pointing to `https://<your-site>/menu?table=5` (change the number). The menu shows "Table 5" at the top.

---

## 5. Owner's guide: editing the menu

1. On your phone, open `https://<your-site>/admin.html` (it is not linked anywhere on the site – bookmark it).
2. Enter your username and password and tap **Log in**.
3. Dishes are grouped by category. Tap a dish to open it. You can change:
   - **Dish name**, **short description**
   - **Price** in rupees, numbers only (e.g. `249`, not `₹249`)
   - **Category** (moves the dish to another group)
   - **Veg / Non-veg**
   - **Tag**: None, ★ Bestseller or Chef's Special
   - **Photo**: pick one of the existing photos
4. **Available today** switch (on the right of each dish): turn it **off** to hide a dish from the public menu for today (e.g. when it's sold out). Turn it back on tomorrow.
5. Other buttons:
   - **↑ Move up / ↓ Move down** – change the order on the menu
   - **Delete dish** – asks you to confirm first
   - **+ Add dish to …** – at the bottom of each category
   - **+ Add category** – at the very bottom (a new category needs at least one dish to be saved)
6. Tap **Save all**. You'll see **Saving…** and then **Menu updated ✓**. The public menu shows the change on the next page load.
   If a dish has no name or the price isn't a number, it is marked in red and nothing is saved until it's fixed.
7. Tap **Logout** when you're done. (Closing the tab also logs you out.)

**Security notes**

- After **5 wrong passwords**, login is locked for **15 minutes** (for everyone, so a stranger guessing passwords can't get in).
- Two saves at the same moment can't overwrite each other: the script handles one save at a time.
- You can also edit the Google Sheet directly – the website reads it on every visit.

---

## 6. Change the admin password

1. Open the Google Sheet → **Extensions → Apps Script**.
2. Click **⚙ Project Settings** → **Script Properties**.
3. Click **Edit script properties**, change the value of `ADMIN_PASS` (or `ADMIN_USER`), and click **Save script properties**.

The new password works immediately – no redeploy needed. Anyone still logged in with the old password will be asked to log in again when they save.

---

## Customising

- **Opening hours, WhatsApp number:** `js/config.js` (used for "Open now / Closed now" and the booking form) and the text in the HTML pages.
- **New dish photos:** add a 640×480 `.webp` file to `assets/images/dishes/` (lowercase, dashes, e.g. `veg-kolhapuri.webp`), add its name to `window.MENU_IMAGES` in `js/menu-data.js`, and redeploy the site. It then appears in the admin photo list.
- **Colours and fonts:** CSS variables at the top of `css/style.css`.

## Quality checklist (done before delivery)

- Layout checked at 375 px, 768 px and 1280 px with no horizontal scrolling.
- Veg only, search and Bestsellers filters hide items on screen; empty search shows a "clear filters" message.
- Menu page with `SCRIPT_URL` empty or wrong shows the backup menu.
- Admin tested end-to-end against `Code.gs` running in a local test harness: wrong password, lockout, correct login, add, edit, delete, reorder, validation, save, logout.
- Prices formatted the Indian way (`₹1,250`), never dollars.

## Credits

Photos: Wikimedia Commons contributors, see `CREDITS.md` (CC BY / CC BY-SA). Fonts: Playfair Display and Manrope (Google Fonts, OFL).

*Demo website – fictional restaurant.*
