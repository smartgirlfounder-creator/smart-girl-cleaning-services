# Yumamis Integrated Services Limited: website

The website for Yumamis Integrated Services Limited. It offers cleaning and property maintenance in **Victoria Island, Ikoyi, Lekki and Ajah, Lagos**.

It is a fast static website: plain HTML pages, with no WordPress and no database. Every page is built to rank on Google for a cleaning search in one of the four areas. Clients book through WhatsApp with one tap.

| Guide | What it covers |
|---|---|
| [SEO-PLAN.md](SEO-PLAN.md) | The keyword map, the Google Business Profile playbook, Search Console steps and the content calendar |
| [IMAGE-VIDEO-PROMPTS.md](IMAGE-VIDEO-PROMPTS.md) | Prompts for Meta AI and ChatGPT to make on-brand photos and videos showing the Yumamis uniform |
| [MISSING-INFO.md](MISSING-INFO.md) | Details still needed from Yumamis before or soon after launch |

---

## What is on the site (55 pages for Google)

- **Home page**: services, areas, how it works, FAQs, and Book / WhatsApp buttons.
- **14 service pages**, one for each service, for example `/services/post-construction-cleaning-lagos/`. They are grouped under 4 category pages:
  - Residential
  - Commercial
  - Specialised
  - Property Maintenance
- **4 area pages**, one each for Victoria Island, Ikoyi, Lekki and Ajah. Each lists the local estates and neighbourhoods, local FAQs and a map.
- **23 cleaning guides** (blog articles). They answer the questions people type into Google, for example "how to hire a cleaner in Ikoyi", "post-construction cleaning in Lekki" and "how much do cleaning services cost in Lagos". Every guide links to the right service and area pages, and those pages link back.
- **Our Work** (gallery), **Testimonials**, About, FAQ, Book Now and Contact. All of them are in the menu.
- `/review/`: a private page to send to happy clients, or to print as a QR code. It asks them to leave a Google review. It is hidden from Google.
- Behind the scenes:
  - `sitemap.xml` and `robots.txt`
  - Google structured data: LocalBusiness, Service, FAQ, Article and Breadcrumbs
  - social sharing cards
  - `llms.txt`, for AI search tools

**Booking:** the Book Now form doesn't need a server. When a client presses *Send booking on WhatsApp*, WhatsApp opens on their phone with all the booking details already typed. Messages go to **+234 814 368 6278**.

---

## Updating the site yourself (no code): the `/admin` panel

Once the site is live (see *One-time setup* below), go to **`https://YOUR-DOMAIN/admin/`**. Log in with the GitHub account that owns the website files.

There are three things you can update:

### 1. Testimonials
*Testimonials → Client testimonials → Add.* Fill in:
- the client's name (first name and initial is fine, e.g. "Funmi A.")
- what they said and their star rating
- the service, area, source (Google review, WhatsApp and so on) and date

Press **Publish**. The site rebuilds itself in 1–2 minutes. The newest three testimonials also show on the home page.

> **Only add real feedback** from real clients, with their permission. Fake reviews break Google's rules and Nigerian consumer protection law, and they can get the Google Business Profile suspended. The page starts empty on purpose, with a friendly "we're just getting started" note, until real testimonials come in.
>
> Quick way to collect them: screenshot a happy client's WhatsApp message, ask "May I share this on our website?", then type it in.

### 2. Our Work (photos and videos)
*Our Work → Work gallery → Add.*
- Give each item a descriptive title, for example *"Post-construction cleaning of a duplex in Chevron, Lekki"*. That title helps Google too.
- Upload the photo.
- Optionally upload a **before** photo as well. The site then shows a before-and-after pair.
- For video, paste a YouTube link. The video only loads when someone taps it, so the page stays fast.

Photos straight from a phone are fine. The site resizes and compresses them automatically.

### 3. Cleaning Guides (new articles)
*Cleaning Guides → New Guide.*
- Write the article in the editor.
- Pick a **main keyword**, for example "deep cleaning in Lekki", and use it in the title and the first paragraph.
- Write a Google description of 140–160 characters.
- Tick the related services and areas. That creates the internal links automatically.

Ideas for the next guides are in [SEO-PLAN.md](SEO-PLAN.md#content-calendar).

---

## One-time setup (for whoever deploys the site)

### A. Host on Netlify (free)

The Kaffy site already uses GitHub Pages in this repository, so Yumamis goes on Netlify.

1. Merge this site into the branch the live site should be built from. `content/cms.mjs` assumes `claude/video-editor-setup-coach-qultfy`; change it if you use another branch.
2. Netlify → **Add new site → Import an existing project → GitHub** → choose `smart-girl-cleaning-services`.
3. Use these build settings:
   - **Base directory:** `yumamis-website`
   - **Build command:** `npm run build`
   - **Publish directory:** `yumamis-website/dist` (Netlify shows it as `dist` relative to the base)
   - **Branch:** the branch from step 1
4. Deploy, then rename the site to **`yumamis`** under *Site configuration → Change site name*. The site is then at `yumamis.netlify.app`.

### B. Let the /admin panel log in (GitHub OAuth)

1. GitHub → *Settings → Developer settings → OAuth Apps → New OAuth App*. Fill in:
   - Homepage URL: `https://yumamis.netlify.app`
   - Authorization callback URL: `https://api.netlify.com/auth/done`
2. Copy the **Client ID** and generate a **Client secret**.
3. Netlify → *Site configuration → Access & security → OAuth → Install provider → GitHub*. Paste both values.
4. Go to `https://yumamis.netlify.app/admin/` and log in.

Anyone who edits through /admin needs write access to the GitHub repository.

### C. Connect the domain

1. Buy the domain, for example `yumamis.com.ng` or `yumamis.ng`, from a Nigerian registrar such as Whogohost, Qservers or Web4Africa.
2. Netlify → *Domain management → Add a domain*. Follow the DNS instructions. HTTPS is free and automatic.
3. Open **`content/site.mjs`** and set `url:` to the real domain, for example `https://yumamis.com.ng`. Every canonical link, the sitemap and the structured data use it.
4. If the Netlify site name is not `yumamis`, set `siteDomain` in **`content/cms.mjs`** to match.
5. Commit, and Netlify rebuilds.

### D. Google

Follow [SEO-PLAN.md → Launch checklist](SEO-PLAN.md#launch-checklist). It covers:
- Search Console and the sitemap
- the Google Business Profile
- Analytics

---

## Editing the content directly (for a developer)

| What | Where |
|---|---|
| Business details: phone, email, hours, social links, Google review link, GA4 | `content/site.mjs` → `site` |
| Services: titles, descriptions, FAQs, what is included | `content/site.mjs` → `services` |
| Area pages: VI, Ikoyi, Lekki, Ajah | `content/site.mjs` → `areas` |
| Articles | `content/articles/*.md` |
| Testimonials / gallery | `content/testimonials.json`, `content/gallery.json` (or use /admin) |
| Design | `src/styles.css` (navy `#0b2a6f`, gold `#f2b705`, Poppins and Inter fonts) |
| Page templates | `scripts/build.mjs` |

### Commands

```bash
npm install          # once
npm run build        # builds dist/ and runs every quality check
npm run keywords     # shows whether each page's main keyword is in its title, H1, description and intro
npx serve dist       # preview at http://localhost:3000 (or: python3 -m http.server -d dist)
```

The build **fails on purpose** if any of these slip in:
- a broken link or a missing image
- duplicate or over-long titles and descriptions
- a page without exactly one H1
- invalid structured data
- a wrong phone number in a WhatsApp link

### Adding a new photo by hand

1. Save it in `src/images/` with a descriptive lowercase name, for example `yumamis-deep-cleaning-kitchen-lekki.jpg`.
2. Add a line to `photos` in `content/site.mjs` with an honest description. That becomes the alt text Google reads.
3. Use it by name (without `.jpg`) as the `image` of a service, an area or an article.

The build makes WebP versions at 480, 800 and 1200 pixels wide.

### Brand files

`brand/` holds the original uniform design, flyers and logo. `scripts/prepare-brand.mjs` is a one-off script. It:
- cropped the flyer photos (removing the printed text)
- made the transparent logo and the favicons in `src/brand/`

Re-run it only if the logo changes.
