# Newsletter playbook (run every Monday and Wednesday, 11:23 WAT)

Kaffy reviews each draft and taps **Send** herself on Tuesday/Thursday at about 7am WAT.
Never send or schedule a campaign.
**Free-plan limits (learned Nov 2026):** max 250 contacts AND a monthly email-send allowance (Nov: ~456 sends used, then 'Not enough credits'). Twice-weekly to ~245 people (~2,000 sends/month) does not fit the free plan. Before building, check the list size and warn Kaffy if a send would be blocked. Keep Mailchimp calls to about 5 per run (Zapier free plan: ~100 tasks/month).

## Accounts
- **Google Sheet:** "Get the Complete Cleaning Business Launch Guide" (id `17HcNhK-SYZPz6xxLbiOfApNcbG5vdHS_fVIBwwhFVpU`, tab "Form responses").
  Columns: First Name, Last Name, Email Address, Phone, consent ("Yes, please send me tips" or blank), Submission ID.
- **Mailchimp via the Zapier connector:** app `MailchimpCLIAPI`, connection `028c6975-5021-8b26-a812-c84bde9d5d8a`.
  Action `_zap_raw_request`: `mailchimp_make_api_get_request` for GET, `mailchimp_make_api_mutating_request` for POST/PUT, `fail_on_errors: "false"`.
  API base `https://us15.api.mailchimp.com/3.0`. Audience `c51439d252` ("Smart Cleaning Business Bosses"). Tag `launch-guide` = static segment `287`. Tag `smart-cleaners-app` = `288`. Tag `bought-cleaning-calculator` = `289`. Buyers ALSO have merge field `CUSTOMER` = `yes`. Buyers DO get the newsletter (Kaffy wants them included for the value); they just see a buyer version of the bridge and button (see Job 2).
  If the connection has expired, Kaffy reconnects it here: https://mcp.zapier.com/api/v1/connect-auth/MailchimpCLIAPI?accountId=23864706
- **Gmail connector:** sends the welcome emails.

## Job 1: new sign-ups
1. **Source = Jotform notification emails in Gmail, not the sheet** (on 23 Nov 2026 the Drive read of the sheet was stale and missed 5 sign-ups). Search `from:noreply@jotform.com subject:"Launch Guide" newer_than:10d` and read each thread (PLAIN_TEXT): name, email, and whether "Yes, please send me tips" appears. Everyone up to and including Blessing Ifeanyi (20 Nov 2026) is already handled. You may also read the sheet as a cross-check. Candidates need consent "Yes" and a valid email.
   Skip typos (`@gmai.com`, `.comt`) and Kaffy's own addresses (smartgirlfounder@gmail.com, keffyola.ko@gmail.com). Lower-case and de-duplicate; Title Case the names.
2. Drop anyone already welcomed: search Gmail `in:sent to:<email> subject:"Here's your first pricing lesson"`.
3. If any are left, make one call `POST /lists/c51439d252` with `{"members":[...status "subscribed", FNAME, LNAME], "update_existing": false}`.
   Then make one call `POST /lists/c51439d252/segments/287` with `{"members_to_add":[...]}`.
4. Send each one the welcome email in `welcome-email.md` from Gmail.
5. **"YES" replies:** on 20 Nov 2026, 13 Launch Guide people who hadn't ticked "send me tips" were emailed asking them to reply YES.
   Search Gmail for `in:inbox subject:("Quick question" OR "did something go wrong") newer_than:14d`, then read each thread.
   On 20 Nov 2026, Selar abandoned-checkout people got a "did something go wrong?" email that also asks them to reply YES for tips; handle those replies the same way, tagging them `abandoned-checkout` as well.
   If someone asks about payment or the calculator, don't answer it yourself: list it in the report so Kaffy can reply personally.
   Add anyone who clearly said yes in the same batch call as step 3 (with the `launch-guide` tag), and send them the welcome email. Never add anyone who said no or didn't reply.

## Job 2: next newsletter draft
1. Monday's run builds Tuesday's **TEACH** email (one practical lesson). Wednesday's run builds Thursday's **STORY/PROOF** email (a story, Kaffy's journey, or a real industry news story). Never invent testimonials.
2. One call: `GET /campaigns?count=30&sort_field=create_time&sort_dir=DESC`.
   Titles follow `Newsletter #N - Tue 24 Nov 2026 - topic`. If tomorrow's email already exists, skip this job. Otherwise pick a topic not used before.
3. Every email follows the same order: value (200–300 words, naira examples labelled as example numbers, maths checked) → a 1–2 line bridge → the calculator button → the sign-off, with a teaser for the next email → the resource footer.
   The body starts with `<p>*|IF:FNAME|*Hi *|FNAME|*,*|ELSE:|*Hi there,*|END:IF|*</p>`.
4. Make one call `POST /campaigns` (type regular, recipients `{"list_id":"c51439d252","segment_opts":{"match":"all","conditions":[{"condition_type":"EmailAddress","field":"EMAIL","op":"contains","value":"@"}]}}` (= everyone; do NOT send empty conditions, Mailchimp then defaults to "subscribed after previous campaign"), title, subject, preview_text, from_name "Kaffy Olaitan", reply_to smartgirlfounder@gmail.com).
   Then make one call `PUT /campaigns/<id>/content` with the HTML from `template.html`, replacing {{PREVIEW}}, {{BODY}}, {{BUTTON}}, {{BUYER_NOTE}} and {{SIGNOFF}}.
   In {{BODY}}, wrap the bridge (the part that sells the calculator) as `*|IF:CUSTOMER=yes|*<p>buyer version: you already have Cleaning Calculator Pro, here is how to use it for this lesson</p>*|ELSE:|*<p>normal bridge</p>*|END:IF|*`. {{BUYER_NOTE}} is a short action for buyers instead of the buy button (e.g. use the calculator on your next quote and reply with the result). See `2026-11-24-tuesday.html` for a worked example.
   Kaffy may later ask for pure value/relationship emails with no pitch at all; then drop the button and bridge for everyone.
5. **Thursday 26 Nov 2026** must deliver the teaser from email #1. Sara Allan of Housekeeping Heroes (Sydney) turned down a pre-handover clean of new townhouses worth about $1.5M each because the pay was far too low. Builders blame cleaners when buyers find problems; this is her side, and the builder's response wasn't reported. Lesson: say no to underpriced work and know your floor price.

**Topic pool:**
- deep clean vs regular pricing
- post-construction pricing
- office/commercial contracts
- small jobs still need full costing
- forgotten transport and feeding costs
- down payments and balances
- following up quiet quotes
- a quote vs a price
- proposals for offices and schools
- knowing your numbers
- raising prices
- "your price is too high"
- staff pay and profit
- equipment wear
- Kaffy's start in one small room (1 Nov 2023)

**Calculator facts:**
- ₦20,000 one-time, no subscription
- iPhone, Android and laptop; 26 African currencies
- private cost and profit breakdown
- branded quote PDF sent on WhatsApp
- quote follow-up tracking
- invoices and balances
- completion report with before/after photos
- dashboard
- Proposal Generator

## Job 3: report
Report the number of new sign-ups (first names only), the welcome emails sent, and the draft's subject and topic. End with the reminder to tap Send tomorrow at about 7am WAT.

## Cleaning Calculator Pro buyers (from Selar, 20 Nov 2026)
If any of these emails appears as a new sign-up or YES reply, still add them, but set `merge_fields.CUSTOMER` = `yes` in the batch call and ALSO add them to tag 289 (`POST /lists/c51439d252/segments/289` with members_to_add) in the same run.
abalosarafina20@gmail.com, appiahelsie40@gmail.com, chidinmaonyewuche@gmail.com, misstobyglory@gmail.com, abike008@gmail.com,
boakyeglay6@gmail.com, experiencesparkle360@gmail.com, princemuyea@gmail.com, sparklingoutlookcleaning@gmail.com,
ademolalateef332@gmail.com, godakorf@gmail.com, mbsally47@gmail.com, whitneyvivian0@gmail.com, ethelakuagh@gmail.com,
millymatt4422@gmail.com, hakeemmariam5@gmail.com, meemeelustre@gmail.com, qverafacilities@gmail.com (also moghaluhope@gmail.com, same buyer),
deborahumoren2019@gmail.com, akuaasubonteng12@gmail.com (Akua Korama Asubonteng, Ghana, bought ~23 Nov 2026)
When Kaffy shares new buyers, add them to this list; for any already in Mailchimp set CUSTOMER=yes (batch POST with update_existing true) and add to tag 289. Don't add buyers who aren't on the list just to tag them.

## Waiting to be added to Mailchimp (held because the free plan is at its 250-contact / send limit)
- Agbaje Mubarak, mubarakagbaje04@gmail.com (Launch Guide, said yes, welcome sent 2 Dec 2026). Tag launch-guide.
- Idowu Mayowa, idowuojodun@gmail.com (Launch Guide, said yes, welcome sent 7 Dec 2026). Tag launch-guide. NOT in the Sender import CSV made 4 Dec; add when Sender is connected.
- Note (7 Dec 2026): Kaffy is moving to Sender (sender.net). Import CSV (242 contacts incl. Mubarak) was given to her on 4 Dec. Until she says "Sender is ready", don't build Mailchimp drafts; just welcome new sign-ups from Gmail and list them here.
- Albert Oseabhi, skilledreserves@gmail.com and Ijeoma Nnadozie, dozieijeoma4@gmail.com (Launch Guide, said yes, welcome sent 9 Dec 2026). Not in the 4 Dec Sender CSV; add when Sender is connected.
- Skipped 9 Dec: Sukurah Mojisola (fataimojisolasukurah@email.com, probably a typo for gmail.com; ask Kaffy), Fem Okozogbon (no consent tick).
- Akaba Jennifer umukorojeni3@gmail.com, Temi Adeniyi temitopeadeniyi268@gmail.com, Sarah Emmanuel se862807@gmail.com (Launch Guide, said yes, welcome sent 14 Dec 2026). Add when Sender is connected.
- Oluwapelumi Akinniranye akinnsprecious@gmail.com, Loom&Lather Cleaning Services loomlathercleaningservices@gmail.com, Juliet Nzeli julietnzeli1@gmail.com, Clara-Mary Bonsu bonsuclaramary@gmail.com (Launch Guide, said yes, welcome sent 16 Dec 2026). Tag launch-guide. Add when Sender is connected.

- 19 Dec 2026: added to Sender group aQR79L and sent the welcome email: Eno James jameseno644@gmail.com, Ada Benita adabenita2018@gmail.com, Grace Ike tommygrace002@gmail.com, Daniel Oluwasanya ayooluwasanya@gmail.com (Launch Guide, said yes).
- 19 Dec 2026: 4 levels newsletter sent to 280 people via Sender (campaign rkgpG2). Tuesday 22 Dec email (floor price) approved for preview: 2026-12-22-tuesday.html.
- 27 Dec 2026 (catch-up run; the 21 and 23 Dec runs were missed): added to Sender group aQR79L: Olamide Swizz midebane@gmail.com and Faith Omeje faithomeje1@gmail.com (welcomes already sent 19 Dec), Ima Usen imaekere12@gmail.com, Tunde Adegboro safespace.solutions.ltd@gmail.com, Abundance Christopher christopherabundance@gmail.com, Nkwain Ngoin nkwainlarissangoin@gmail.com, Olaide Lawal olaidelawal004@gmail.com, Harley H katieaquilarzz@gmail.com, Peace Obadike peaceobadike@gmail.com (welcomes sent 27 Dec), and Amudalat Ibrahim ahmedaishakemisola15@gmail.com (NO welcome sent: already bought Cleaning Calculator Pro on 23 Dec and has an open support issue, so don't pitch the calculator).
- Skipped 27 Dec, no consent tick: Tamunoboma Jack, Omony Ocaya.
- 27 Dec 2026: checked Sender. The floor price email (2026-12-22-tuesday.html) was only ever sent as a preview (jRABwv, kR6gx6), never to the list. No 24 Dec email exists. NEXT RUN (Mon 28 Dec, for Tue 29 Dec): use the floor price email, changing "On Saturday I told you" and any other dates to fit.
- 4 levels newsletter (rkgpG2) as of 27 Dec: 280 sent, 40 opens, 4 clicks, 11 bounces.
- 28 Dec 2026 run: added to Sender group aQR79L and sent the welcome email: Balogun Fehintola balogunislamiyahfehintola@gmail.com (Launch Guide, said yes). Skipped: Esingbemi Wura (no consent tick). No new YES replies.
- 28 Dec 2026: floor price email saved as 2026-12-29-tuesday.html ("On Saturday" changed to "Last week"). Preview G6wP6J sent to bkP7LK. Real campaign J6EV6g (281 recipients) SCHEDULED for 2026-12-29 07:00 WAT. Scheduling works: POST /campaigns/{id}/schedule with {"schedule_time":"YYYY-MM-DDT07:00:00+01:00"}; Sender shows times in WAT.
- (done) NEXT RUN (Wed 30 Dec, for Thu 31 Dec): write the "your price is too high" email (promised in the 29 Dec teaser). It's New Year's Eve: a short, warm 2027 angle fits.
- 29 Dec 2026: floor price email J6EV6g sent to 281 (as of 30 Dec: 14 opens, 1 click, 7 bounces).
- 30 Dec 2026 run: added to Sender group aQR79L and sent the welcome email: Almaas Akintola almaasakintola14@gmail.com, Victoria Nwogu voninteriorhub@gmail.com, Ngozi Dibie dibiengozi49@gmail.com (Launch Guide, said yes). Also added to aQR79L without a new welcome (already welcomed before, re-submitted the form): Juliet Nzeli julietnzeli1@gmail.com, Daniel Oluwasanya ayooluwasanya@gmail.com. Smart Cleaners app opt-ins: none yet (profiles table empty). No YES replies.
- 30 Dec 2026: wrote 2026-12-31-thursday.html ("Your price is too high." Here's what to say; New Year's Eve angle). Preview n5Nxzp sent to bkP7LK. Real campaign pYX8zy (283 recipients) SCHEDULED for 2026-12-31 07:00 WAT.
- NEXT RUN (Mon 4 Jan 2027, for Tue 5 Jan): first email of 2027. Suggested topic: a simple 2027 pricing reset (review your costs and update your rates for the new year), then the calculator CTA.

## How Cleaning Calculator Pro works (describe it accurately)
It does NOT generate prices on its own. The owner sets it up once with their own rates (staff pay, feeding, materials, equipment, transport, overhead) and currency (26 African currencies, works outside Nigeria). Each quote is then built from those real costs plus profit, and produces an itemised quote/invoice. Never write "enter the job and it gives you the price".

## YouTube videos in every email (Kaffy's request, 1 Jan 2027)
Goal: grow real watch hours on public long videos (3,376 on 1 Jan 2027; aiming for 4,000 by 31 Jan 2027). Every email must carry a video that matches its lesson.
1. Choose ONE main video that teaches the same topic as the email. Newer public long videos count too: check kaffy-website/src/data/videos.json on branch claude/video-editor-setup-coach-qultfy, and the channel if it can be opened. Never use Shorts, private, unlisted or members-only videos, and don't repeat the main video from the last 4 emails.
2. Mention it once in the lesson with a text link, in a natural sentence, then fill {{VIDEO}} with the block below. Link to the normal YouTube watch page.
3. Under the block, add one "Watch next" text link to a second related video.
4. The video comes before the calculator button. Keep the calculator and consultation sections. Say what the viewer will learn, using only what the title supports unless you have read the transcript. Invite people to watch for the lesson: never ask them to leave it running or watch to boost hours.
5. Log the main video ID in the campaign's line in this file.

{{VIDEO}} block:
```html
<p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:16px;color:#222222;"><strong>🎬 Watch the full lesson (LENGTH)</strong></p>
<a href="https://www.youtube.com/watch?v=VIDEO_ID"><img src="https://i.ytimg.com/vi/VIDEO_ID/hqdefault.jpg" width="480" alt="Watch: VIDEO TITLE" style="display:block;width:100%;max-width:480px;height:auto;border:0;border-radius:6px;"></a>
<p style="margin:10px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;"><a href="https://www.youtube.com/watch?v=VIDEO_ID" style="color:#00838c;font-weight:bold;">VIDEO TITLE</a></p>
<p style="margin:10px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#222222;">Watch next: <a href="https://www.youtube.com/watch?v=SECOND_ID" style="color:#00838c;">SECOND TITLE</a></p>
```

Video library (public on 1 Jan 2027):
- Full course: How to Start a Cleaning Business in Nigeria: Complete Guide 2027 (Full Free Course) (2 hr 13 min): tCVgYGV1Blo
- Start your cleaning business: How to Start a Cleaning Business in 7 Days (Step by Step, 2027) (21 min): WLvY4kHrsp4
- Start your cleaning business: How I Started My Cleaning Business With Nothing (No Equipment, No Clients) + Your 30-Day Plan (13 min): Kh1XLmYneP4
- Start your cleaning business: How to Start a Cleaning Business With Just a Phone (16 min): sFD8HpQhsJY
- Start your cleaning business: How Much Does It Cost to Start a Cleaning Business? (Low, Medium & Large Budget) (10 min): rNZSLXEMXNM
- Start your cleaning business: 5 Reasons Cleaning Businesses Fail in the First Year (And How to Avoid Them) (19 min): zuTqY-urcso
- Price your work properly: Why Clients Price You Cheap (and How to Fix It) | Live Q&A (1 hr 39 min): cbvGrpfcD9Y
- Price your work properly: 4 Pricing Mistakes Keeping Your Cleaning Business Stuck (11 min): IF6OqHrWgzo
- Price your work properly: How to Price Your First Post-Construction Cleaning Job (Step by Step) (7 min): lH0pH8CunK8
- Get clients: How to Get Your First 5 Cleaning Clients (Without Social Media) (13 min): UN_zEX0zi-M
- Get clients: Your First Cleaning Job Checklist: What to Do Before, During and After Your First Client (16 min): Ff8LasztiSI
- Get clients: How to Set Up Google Business Profile for a Cleaning Business (Step by Step) (15 min): TNEwYihxSV4
- Grow and run it without doing the cleaning: How to Own a Cleaning Business Without Doing the Cleaning | Run It Remotely in Nigeria (16 min): _6rMrj5gkJQ
- Grow and run it without doing the cleaning: How to Run a Cleaning Business Without Doing the Cleaning | Systems & Subcontracting (12 min): vxU26s5LqA0
- Grow and run it without doing the cleaning: The 4 Levels of Making Money in a Cleaning Business (Which One Are You?) (17 min): xagCFUM0J3A
- Grow and run it without doing the cleaning: 4 Things to Do If Your Cleaning Business Is Stuck (11 min): o0xrqyKEkr0

For Tue 5 Jan (2027 pricing reset): main video IF6OqHrWgzo (4 Pricing Mistakes), watch next cbvGrpfcD9Y (Why Clients Price You Cheap).
