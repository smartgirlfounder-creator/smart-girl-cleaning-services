# Information still needed from Yumamis

The site works without these, but each one adds trust or ranking. Most go into `content/site.mjs` → `site`. A developer can do it in a minute, or send the details and ask for an update.

| # | What | Why | Where it goes |
|---|---|---|---|
| 1 | **Domain name**, e.g. `yumamis.com.ng` | Needed for Google Search Console, the sitemap and a professional email | `url`, then see README → "Connect the domain" |
| 2 | **Opening hours**, e.g. Mon–Sat 8am–6pm | Shown on the site and in Google's structured data. Must match the Google Business Profile exactly | `hours` (e.g. `"Mo-Sa 08:00-18:00"`) and `hoursDisplay` (e.g. `"Mon–Sat, 8am–6pm"`) |
| 3 | **CAC RC number** | A strong trust signal for office, estate and developer clients | `rcNumber` (shown in the footer) |
| 4 | **Google Business Profile link** | Links the site and the map listing together | `googleBusinessUrl` |
| 5 | **Google review link** | Turns on the big "Leave a Google review" button on `/review/` | `googleReviewUrl` |
| 6 | **Facebook page link** | Footer icons and Google's "sameAs" data. At the moment the footer shows the page names as text only | `facebookUrl` |
| 7 | **Instagram link** | As above | `instagramUrl` |
| 8 | **Google Analytics 4 ID** (`G-…`) | Shows how many WhatsApp, call and booking clicks the site produces | `ga4Id` |
| 9 | **Search Console verification code** | Only if you verify with the HTML-tag method instead of DNS | `gscVerification` |
| 10 | **Real job photos and videos**, before and after if possible | The biggest trust and Google Business boost. Upload through /admin → Our Work | `/admin` |
| 11 | **Real client testimonials**, with permission | The Testimonials page is empty on purpose until real ones arrive | `/admin` → Testimonials |

## Please confirm, so the site says exactly what is true

The website deliberately avoids promises Yumamis hasn't confirmed. If any of these are true, tell the developer and they can be added to the service pages and FAQs, which strengthens them:

- [ ] Are **quotes/site inspections free**? Then "Free quote" can be added to the buttons.
- [ ] Does Yumamis **bring its own cleaning supplies and equipment**? The FAQ currently says "Yes, we can", and that the quote states what is included. Confirm this is always true.
- [ ] **Same-day or next-day** availability? Currently not promised.
- [ ] Are staff **background-checked / guarantor-verified**? That is a big selling point in Ikoyi and VI if true.
- [ ] Is the business **insured**? What kind?
- [ ] **Payment methods**: bank transfer, POS, cash?
- [ ] Is it **women-owned**? It can be set as a Google Business Profile attribute.
- [ ] Do the **plumbing and electrical** jobs use Yumamis' own staff or partner tradespeople? The site currently says "coordinated by Yumamis with qualified tradespeople".
- [ ] A **physical office address** in Victoria Island that clients can visit? If not, keep it hidden on Google (a service-area business).
- [ ] Any **other areas** to add later, e.g. Oniru, Eko Atlantic, VGC, Ikota or Surulere? Each new area can get its own page.
