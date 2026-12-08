# Yumamis SEO plan: ranking for cleaning in VI, Ikoyi, Lekki and Ajah

Local cleaning searches in Lagos are won in two places:

1. **The Google Map pack**: the three businesses with a map pin that show first. This is driven by the **Google Business Profile**: reviews, categories, photos, activity, and how close the business is to the searcher.
2. **The normal results under it**, driven by the **website**:
   - pages that match the search exactly
   - internal links
   - speed
   - links from other sites

The website is already built for (2) and supports (1). This document covers what to do next.

No honest company can promise position one. The plan below is what consistently moves local businesses up: start it in week one and keep it up every week.

---

## Launch checklist

- [ ] Put the site on its real domain and set `url` in `content/site.mjs` (see README).
- [ ] **Google Search Console** (search.google.com/search-console):
  1. *Add property* → **Domain** → verify with the DNS TXT record at your registrar.
     - Alternatively, use the URL-prefix method: paste the code into `gscVerification` in `content/site.mjs`.
  2. *Sitemaps* → submit `sitemap.xml`.
  3. *URL inspection* → request indexing for the most important pages. The daily limit is about 10, so do these first:
     - the home page
     - the 4 area pages
     - `/services/`
     - post-construction cleaning, deep cleaning and office cleaning
  4. Check *Pages* and *Performance* weekly. They show which searches you appear for.
- [ ] **Bing Webmaster Tools**: *Import from Google Search Console* (one click). Bing also feeds ChatGPT search and Copilot.
- [ ] **Google Analytics 4**: create a property and put the `G-XXXXXXX` ID in `ga4Id`. The site already tracks:
  - WhatsApp clicks
  - call clicks
  - booking form submits
  - email clicks

  In GA4, mark `whatsapp_click`, `call_click` and `generate_lead` as **key events**.
- [ ] **Google Business Profile**: see the playbook below. When it is live, put its link in `googleBusinessUrl` and the review link in `googleReviewUrl`.
- [ ] Fill in the Facebook and Instagram links (`facebookUrl`, `instagramUrl`), and add the website link to both bios.

---

## Keyword map

There is one main search phrase per page, so pages never compete with each other. Every page has its keyword in the title, the H1, the meta description and the first paragraph. Check with `npm run keywords`.

### Area pages: the most important for local ranking

| Page | Main keyword | Also targets |
|---|---|---|
| `/cleaning-services-victoria-island-lagos/` | cleaning services in Victoria Island | cleaners in VI, office cleaning VI, cleaning company Victoria Island, Oniru, Eko Atlantic |
| `/cleaning-services-ikoyi-lagos/` | cleaning services in Ikoyi | cleaner in Ikoyi, deep cleaning Ikoyi, Banana Island, Parkview, Old Ikoyi |
| `/cleaning-services-lekki-lagos/` | cleaning services in Lekki | cleaners in Lekki, post-construction cleaning Lekki, Lekki Phase 1, Chevron, Osapa, Agungi, Ikate |
| `/cleaning-services-ajah-lagos/` | cleaning services in Ajah | cleaner in Ajah, Sangotedo, Badore, Abraham Adesanya, Thomas Estate, move-in cleaning Ajah |

### Service pages

| Page | Main keyword |
|---|---|
| Regular home cleaning | home cleaning services in Lagos (house cleaning, maid service) |
| Deep cleaning | deep cleaning services in Lagos |
| Move-in / move-out | move-in and move-out cleaning in Lagos (end of tenancy cleaning) |
| Apartment cleaning | apartment cleaning in Lagos (short-let and Airbnb cleaning) |
| Office cleaning | office cleaning services in Lagos |
| Commercial building cleaning | commercial cleaning services in Lagos |
| Estate cleaning | estate cleaning services in Lagos |
| Post-construction | post-construction cleaning in Lagos (after-builders cleaning) |
| Post-renovation | post-renovation cleaning in Lagos |
| Window and glass | window cleaning services in Lagos |
| Upholstery | upholstery and sofa cleaning in Lagos (couch cleaning) |
| Plumbing | plumbing services in Lagos (plumber in Lekki/VI) |
| Electrical | electrical maintenance in Lagos (electrician) |
| General maintenance | property maintenance services in Lagos (handyman, facility maintenance) |

Each area page also links to **"[service] in [area]"** for every service, for example "Post-Construction Cleaning in Lekki". This connects every service to every area.

### Cleaning guides (questions people search)

| Guide | Searches it answers |
|---|---|
| How to find a reliable cleaner in Lagos | how to get a cleaner in Lagos, cleaning company Lagos |
| How to hire a cleaner in Ikoyi | cleaner in Ikoyi |
| Finding a good cleaner in Ajah | cleaner in Ajah |
| Cleaning services in Lekki: what to expect | cleaning services Lekki |
| Office cleaning in Victoria Island | office cleaning VI |
| Post-construction cleaning in Lekki | post-construction cleaning Lekki |
| Post-construction cleaning checklist | post-construction cleaning checklist |
| How much do cleaning services cost in Lagos? | cleaning prices Lagos |
| Deep cleaning vs regular cleaning | deep vs regular cleaning |
| How often should you deep clean your home? | how often deep clean |
| Move-in / move-out cleaning checklist | move-out cleaning checklist |
| Short-let cleaning checklist | short-let / Airbnb cleaning Lagos |
| Estate cleaning guide for estate managers | estate cleaning |
| How to clean a fabric sofa at home | how to clean a sofa |
| How to clean windows without streaks | streak-free windows |
| Harmattan dust | harmattan dust in the home |
| Mould in Lagos homes | how to remove mould |
| Dust after renovation | how to remove dust after renovation |
| Kitchen grease and palm oil stains | how to remove kitchen grease |
| Borehole water stains | brown stains on tiles and toilets |
| Common plumbing problems | plumber in Lagos |
| Home electrical safety checklist | electrician in Lagos |
| What to do before your cleaner arrives | preparing for a cleaner |

---

## Google Business Profile playbook

This is the single biggest lever for "cleaning service near me", "cleaners in Lekki" and similar searches.

### 1. Create it correctly (business.google.com)

- **Business name:** `Yumamis Integrated Services Limited`, exactly as registered with CAC.
  - Do **not** add keywords such as "Yumamis Cleaning Lekki Ikoyi". That breaks Google's rules and is a common reason for suspension.
- **Primary category:** **House cleaning service**
- **Additional categories:** Google allows up to 9. Add these:
  - Commercial cleaning service
  - Janitorial service
  - Window cleaning service
  - Upholstery cleaning service
  - Property maintenance
  - Handyman / handywoman / handyperson
- Do **not** add *Plumber* or *Electrician*: those jobs go to partner tradespeople, not Yumamis staff.
- **Location type:** a **service-area business**. Yumamis goes to clients, so:
  - enter the Victoria Island office address for verification, then choose to **hide the address**
  - unless clients visit an office, in which case show it
- **Service areas:** add Victoria Island, Ikoyi, Lekki, Ajah, Oniru, Lekki Phase 1, Chevron, Sangotedo, Banana Island and Eko Atlantic. The limit is 20.
- **Phone:** +234 814 368 6278. **Website:** the home page URL.
- **Hours:** Monday to Sunday, 7:00 AM – 7:00 PM. This is exactly what the website shows; keep them identical.
- **Verification:** usually a video. Film the branded equipment, the uniform, the office or signage, and proof of the business such as the CAC certificate. Keep it continuous, with no cuts.

### 2. Fill everything in

**Services:** add all 14 services, each with a 1–2 sentence description. Copy them from the service pages.

**Description** (750 characters maximum; paste this):

> Yumamis Integrated Services Limited provides professional cleaning services in Lagos, focused on Victoria Island, Ikoyi, Lekki and Ajah. We offer regular home cleaning, deep cleaning, move-in and move-out cleaning, apartment and short-let cleaning, office and commercial building cleaning, estate cleaning, post-construction and post-renovation cleaning, window and glass cleaning, upholstery and sofa cleaning, and property maintenance. Our vetted, uniformed team brings its own equipment and eco-friendly products, and is open every day, 7am–7pm, with same-day and next-day visits usually available. Every client gets a written quote before work begins, and our satisfaction guarantee means we put right anything that was missed. People • Spaces • Solutions.

**Attributes:** set *Online estimates*, *Onsite services* and, if true, *Women-owned*.

**Focus:** dominate Victoria Island, Ikoyi, Lekki and Ajah first; no other areas for now. The home page targets **"cleaning services in Lagos"**. Google shows map results mostly to people near the business, so the broad Lagos search is won through the website, reviews that mention Lagos, and links from Lagos directories. That is why every listing should say "Lagos".

**Booking link:** the `/book/` page URL.

**Messaging:** connect WhatsApp, if the option shows for your profile.

### 3. Photos: the profile that keeps adding real photos wins

- Upload **10+ photos at launch**:
  - logo
  - cover
  - the team in uniform
  - branded supplies
  - real job photos: before and after, with the uniform visible
- Then add **3–5 new real photos every week** from actual jobs.
- Use descriptive file names before uploading, for example `post-construction-cleaning-lekki-yumamis.jpg`.
- Add a short **video** (10–30 seconds) at least monthly.
- AI-generated images (see the prompts file) are fine for **social media and ads**. For the **Google profile and the "Our Work" gallery, use real job photos**. Google and clients both value authenticity.

### 4. Reviews: the number-one ranking factor you control

- Get the review link: *Google Business Profile → Ask for reviews → copy link*. Paste it into `googleReviewUrl`. The website's `/review/` page then shows a big **Leave a Google review** button.
- **Ask every happy client within 24 hours of the job**, on WhatsApp:

> Hi [Name], thank you for choosing Yumamis! 🙏 If you're happy with the [deep clean / post-construction clean] at your [Lekki] home, would you mind leaving us a quick Google review? It really helps a small Lagos business. [review link] Thank you! — Yumamis Team

- When a client mentions the **service and area** naturally ("great deep clean in our Lekki flat"), it helps you rank for those words.
  - You may *thank them for mentioning it*.
  - You may not script the words, offer discounts for reviews, or review yourself or a friend. Google removes these and can suspend the profile.
- Print a **QR code** of the `/review/` link on the back of a thank-you card and on the invoice.
- **Reply to every review** within 48 hours. Mention the service and area in your reply:

> Thank you, Funmi! It was a pleasure doing the post-construction clean at your new home in Chevron.

- Aim for **5 new reviews in month one, then 4–8 a month**. Steady reviews beat a sudden burst.
- Real reviews can also be added to the website's **Testimonials** page through /admin. Ask the client first.

### 5. Posts: weekly

Use *Add update* once a week. Rotate through:
- a job photo with a 2–3 line story ("Post-construction clean of a 4-bed duplex in Osapa London. Cement dust, paint splashes and window film removed.")
- a link to a cleaning guide on the website
- a seasonal tip, for example harmattan dust in December–February, or mould in the rainy season

### 6. Q&A

The Q&A feature varies by region. If your profile shows it, add 5 common questions with answers, taken from the website FAQ: areas covered, how to book, pricing, supplies, post-construction.

### 7. Keep the business details (NAP) identical everywhere

Name, Address area and Phone must match exactly on the website, Google, Facebook, Instagram and every directory:

```
Yumamis Integrated Services Limited
Victoria Island, Lagos, Nigeria
+234 814 368 6278
yumamisserviceslimited@gmail.com
```

---

## Citations and links (months 1–2)

List the business, with identical NAP and a link to the website, on each of these:

- [ ] Bing Places (can import from Google)
- [ ] Apple Business Connect: Apple Maps on iPhones, very common in VI and Ikoyi
- [ ] Facebook Page: category *Cleaning Service*, website link, WhatsApp button
- [ ] Instagram: business account with the website link in the bio
- [ ] LinkedIn Company Page, for office and commercial clients
- [ ] VConnect
- [ ] Finelib
- [ ] BusinessList.com.ng
- [ ] Nigeria Galleria
- [ ] Jiji.ng (Services)
- [ ] Ask estate associations, facility managers, real-estate agents and short-let hosts you work with to link to the site or recommend you on their pages and WhatsApp groups.
- [ ] Partner content: offer a free cleaning guide ("Move-in checklist for new tenants") to Lagos estate agents and property developers to share. Developers in Lekki and Ajah are ideal post-construction partners.

---

## Content calendar

Publish **one new guide every 2 weeks**. Each new guide must:
- target one question
- link to 1–2 service pages and 1 area page
- be linked from an older related guide (edit the older guide to add the link)

Suggested next topics, in priority order:

1. Post-construction cleaning in Ajah and Sangotedo: what developers need
2. Deep cleaning in Ikoyi: a room-by-room checklist
3. How to choose an office cleaning company in Lagos (questions to ask)
4. End-of-tenancy cleaning in Lekki: getting your caution fee back
5. How to clean marble and granite floors without damaging them
6. How to clean a mattress and get rid of dust mites
7. Rainy season cleaning checklist for Lagos homes
8. How to clean an AC unit and when to call a technician
9. Short-let turnover: how long does a professional clean take?
10. Post-renovation cleaning in Victoria Island apartments
11. Kitchen deep-clean checklist for Nigerian kitchens
12. How to remove hard water stains from glass shower screens
13. Estate cleaning contracts: what to include
14. Getting a new house ready to move into in Lekki (complete guide)
15. Office cleaning checklist (daily, weekly, monthly)

Also update the **Our Work** gallery with every notable job. Use the service and area in the title, for example *"Deep cleaning of a 3-bed apartment in Oniru, Victoria Island"*.

---

## Monthly check (30 minutes)

1. Search Console → *Performance*:
   - Which queries get impressions but few clicks? Improve that page's title and description.
   - Which pages are on page 2 (position 11–20)? Add a section, an FAQ or more internal links to them.
2. Search Console → *Pages*: fix anything "Not indexed" that should be indexed.
3. Google Business Profile → *Performance*: calls, website clicks, direction requests and search terms.
4. Count new reviews, and reply to any you missed.
5. Run `npm run keywords` after editing pages.
