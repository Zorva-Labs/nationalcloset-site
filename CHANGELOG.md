# Changelog — National Closet Company

## 2027-01-02 — Tommy Holt and Kathy Thomas added to the CRM and Gusto; Jeff Grammer waits on an email address
- **Asked (Michael):** "add to crm and gusto", for the three new salespeople in Terry's emails of 2027-01-01 (agreements for Jeff Grammer, Tommy Holt and Kathy Thomas). All three are 1099: 20% of gross profit on company leads, 30% on their own, plus 10% for managing the project.
- **CRM:** Tommy Holt, team member #14, tholt@safeguardfence.net (the address in Terry's email), and Kathy Thomas, #15, kthomas@hpphub.com (the address on Home Project Partner's own website; Terry gave only the phone, 205-999-6030). Both "Sales Rep", each with a `sales` login (#14, #15) and an admin-only pay note. Their passwords were not kept: reset them on Team when they are handed over.
- **Gusto (`af5d38c7-…`, in Michael's Chrome):** Tommy as an individual contractor (`1d194ed2-…`) and Home Project Partner, LLC as a business contractor (`36896ee0-…`), both Sales, Sales Representative, contract start 01/02/2027 as a placeholder. Both are linked to their CRM rows. **No Gusto invitation was sent**: it asks for tax and bank details, and the agreements have not gone out yet.
- **Not done:** Jeff Grammer, in either system. Both need an email address, and none is in Terry's emails, the calendar invite or the CRM.
- **Good to know:** as active roster members they are mailed the crew brief for any visit with nobody assigned. No code change, so no deploy.
- **Still owed:** Jeff's email; Michael's word on the Gusto invitations; signed agreements, W-9s, license and insurance checks; real start dates. Terry's two blank emails to hello@ carry contact cards (.vcf) for Tommy and Kathy, not opened.

## 2027-01-01 — Gusto: Michael is the account owner, BRM added with view-only access
- **Asked (Michael):** "terry has changed the ownership of gusto so that we cand give brm access". Terry answered "Done" that morning in the "Lion's Lab & BRM" thread. Closes what the 2026-12-30 BRM entry left owed.
- **Ownership:** Gusto's Permissions page shows Michael Blair (hello@) as Account owner and Terry with All access, on the real company (national-closet-company-4313).
- **Added as collaborators (External bookkeeper):** Adam Bednowitz (abedno@brmcompany.com), on a new role "Bookkeeper (view only)", and David Bednowitz (dbedno@brmcompany.com), with the same three permissions set on him directly, because the form stopped offering the saved role once Adam had it. A change to the role therefore does not reach David: change both.
- **What they can see:** payroll reports and tax filings (payroll and contractor payment history, tax and compliance documents), each person's basic information, and pay and work, view only. Everything else is No access: running payroll, paying contractors, bills, hiring, settings. Team members' documents are also off, because Gusto warns they can hold sensitive information.
- **Not seen yet:** either of them signing in. Gusto emails the invitations itself. No code change, so no deploy.

## 2026-12-31 — The 3D studio now ends in "Send to a designer", with name, phone and email
- **Asked (Michael):** "Yes and make it capture name email and phone at that point", then "Make it so that they can design but the main goal is to send it to the designer not download." Until now a finished design could only be printed or downloaded, and we never knew whose it was.
- **In the studio:** a "Send to a designer" button stays in view from the first drawing on, and the last step opens with a form (first name, last name, phone, email, an optional note). Print and download are small links under it. Someone who already sent one can send a changed version without filling it in again.
- **What we get:** a normal lead with the drawing on it. The alert to hello@ links to it; the lead and the job show "Their 3D design"; `/crm/design.html` draws it in 3D with the floor plan, every wall, the finishes, the fit checks and the storage list.
- **Counted as a lead** in GA4, Google Ads and Meta, once, on `/thank-you` (the studio page runs no tags). A changed version is not a second lead.
- **Copy:** every mention of the studio on the site, `llms.txt` and the privacy page now says to send the design to a designer instead of saving a PDF.
- **How:** `planner/send.js`, `functions/_lib/lead-design.js`, `/api/contact-design`, migration 0108 (`lead_designs`); cache pins ncc139 and, for the CRM, ncc131.
- **Tested** on a local database with the mail off: 21 API checks, and the whole path in the browser at 375 and 1280px. The alert and welcome mail have not been seen in a real inbox yet; the first real design will be the first.

## 2026-12-31 — The 3D design studio is promoted across the whole site
- **Asked (Michael):** "make the build your own design 3d more prominent and more attention. add cta to it all over the site." Until now it had a third button in the home hero, the last line of the home menu, and a plain text band on four pages.
- **Home:** a dark section above the services, "Build your own closet in 3D", with a real 3D view from the studio and a finish picker (white, white oak, sage, navy, walnut). The hero's studio button is now solid and second; "See real projects" became a text link.
- **Every page:** "Design in 3D" in the header, first in the menu, in the middle of the phone bar and in the footer. 44 pages get a band with their own heading (each town by name); the 29 posts get a card mid-article. The four old bands were replaced.
- **Kept:** the free design visit is still the primary button. `/free-design` (paid landing page) is unchanged apart from the shared stylesheet; `/privacy` and `/work-with-us` have no band.
- **Pictures:** `img/studio-*.webp` are 3D views exported from the studio, not generated.
- **Measured:** GA4 event `studio_cta_click` with the placement; a tap, not a lead. The office still gets its alert when someone starts a design.
- **How:** `tools/site-build/studio.py`, run by `stage4.py`; cache pin ncc138. Checked at 375, 1100, 1240 and 1280px.

## 2026-12-31 — Michael Blair reimbursed $696.50 for Red River Warehousing, January 2027
- **Asked (Michael):** reimburse Michael Blair $696.50 for the January Red River Warehousing payment, Instant in Gusto, and record it in the CRM.
- **Gusto:** one payment, $696.50, entered as a reimbursement (wages $0), direct deposit, Firstbank …8451, note "Reimbursement - Red River Warehousing, January 2027". **Instant was not offered** (nor Same-day), on two loads of the review page, the same as Jeremy Hale's payment earlier the same day. **Michael submitted it 12-31 at regular speed:** withdrawn 12-31, payday Mon 1-4-2027. The draft was prepared through the connector (`pay_contractors`) and opened on gusto.com for the speed choice.
- **CRM:** bill #43, category Reimbursement, no job, marked paid with the payday, 1-4-2027, as its date, the Gusto payment's id in `gusto_ref` and the `gusto_payments` row linked. Gusto still read Unfunded; the daily sync updates the status and adds no second bill. If the payment is canceled or fails, the bill has to be reopened by hand.
- **Not a duplicate:** the other $696.50 (bill #22, paid 12-02) was December's warehouse reimbursement.
- **Still owed:** nothing.

## 2026-12-31 — Final invoice email: the "last N% of your project" line is gone
- **Why (Michael, on Steve Studzinski's invoice):** with a discount on the final payment, the email called it "Final payment (25%)" and then "the last 18% of your project, due on installation day".
- **Done:** `sendInvoiceEmail()` (`functions/_lib/invoices.js`) adds no note to a final invoice, for every job; its description already says what it is. The second-payment and "Remaining balance" emails keep theirs. Rendered locally with the network off: all three read right.
- **Deployed, then sent:** INV-2026-0056 emailed to Steve again (CRM message #3030), $1,450.24 due, with the whole-job breakdown and no percentages.

## 2026-12-31 — Steve Studzinski: $787.00 off his final balance
- **Asked (Michael):** "Discount Steve Studzinski's final balance $787.00."
- **Done (live CRM):** a $787.00 discount on the final payment through the CRM's own `POST /api/projects/82/discount` (`final_discount_cents` 78700, no note). The final payment was already invoiced, so INV-2026-0056 went from $2,237.24 to $1,450.24, still open, same pay link.
- **Read back:** job total $8,161.97 (was $8,948.97), paid $6,711.73, balance $1,450.24. The contract and proposal totals stay as signed; the discount sits on the job.
- **Then (Michael: "installer damage is the reason. and yes resend it"):** the reason "Installer damage" put on the discount (it shows on the invoice page and in the email), and INV-2026-0056 resent to stevestudz@yahoo.com (CRM message #3029): $1,450.24 due, including the $787.00 discount.
- **Then (Michael: "make it all one final invoice"):** INV-2026-0056's description, "Final payment (25%) — due the day of installation", now reads "Final invoice: project total $8,948.97, less $6,711.73 already paid and a $787.00 discount". Amount ($1,450.24), number and pay link unchanged; the two paid invoices stay as they are. Not resent after this edit.

## 2026-12-31 — Riley Woodhouse removed from the CRM; riley@ is now an alias of hello@
- **Asked (Michael):** remove Riley's access to the CRM, remove the riley@ email, send all future mail for it to hello@, and see its current and sent mail.
- **Done in the live CRM:** the login (`admin_users` #6) and all its sessions deleted through `/api/logins`; roster row #6 deactivated, which also stops the personal calendar link; taken off the one future visit (appointment 89, Jonathan Mathews, Jan 16 at 2:00 pm), which now has nobody on it. Past visits keep the name as history.
- **`CONSULT_FOLLOWUP_TO` is empty:** Riley was the only rep asked how a consult went. Nobody is asked until an address is added.
- **The mailbox:** all 65 messages (61 inbox, 3 sent, 1 draft) copied to `~/riley-mailbox-2026-12-31` on Michael's Mac, not in the repo. The service account's delegation covers riley@, so the copy ran through a temporary read-only endpoint in production (`/api/internal/mailbox-export`, Bearer `CRON_SECRET`, that one mailbox only), gone with this deploy.
- **The Google account (the same day, on Michael's yes, in the admin console as hello@):** the user riley@nationalclosetco.com deleted, Drive and Calendar transferred to hello@, and riley@ added as an alias of hello@, so its mail arrives there. Google can restore the deleted user until about 2027-01-20. Checked first against Google's mail log: 41 messages received since Dec 2, all 41 in the copy, and none sent. Google's own count for the mailbox was 71, not 65; the six are older than that or a counting difference.
- **Appointment 89 (Jonathan Mathews, Jan 16, 2:00 pm) is Noah's (Michael, the same day: "Noah, Jan 16 only", "send him the info"):** assigned in the CRM and the crew brief sent to Noah at 11:54 am; nothing went to the customer.
- **Left unassigned on Michael's word:** Riley's eight other open leads, #110, #114, #116, #118, #119, #123, #128, #130.

## 2026-12-31 — Neutral public payment copy

- Michael approved marketing-only wording: “You’ll receive a written quote and payment schedule before you decide.” Removed blanket three-payment percentages, interest/fee promises and the homepage payment split graphic from public site marketing copy, footers, comparison tables, service pages, price guide, FAQs and blog copy.
- Updated structured data, `llms.txt`, marketing generator source, public site-assistant marketing rule and the copy standards to keep generated pages and customer answers consistent. Existing actual payment terms, contract templates, proposal/invoice and CRM logic, payment calculator, lead routing, form fields and diagnostics unchanged.
- Separately, NCC Ads copy: existing RSAs 833272161517 and 833353452719 use Written Payment Schedule and the neutral approved explanation; old campaign callout 444592855494 paused and new 452566209361 linked. Existing five ads remained approved; no other Ads settings or bidding changes.
- Public marketing scan after build: no fixed schedule/interest promises in HTML, generated assistant/structured data, llms text or public marketing assets. Staff calculator `/calc` is noindex and retains existing payment calculation unchanged.


## 2026-12-31 – Paid landing pages: service intent and visit-to-lead diagnostics

- Five search pages now emphasize professional design and installation, free written quotes and a no-obligation request instead of booking; contact requirements, lead routing and the saved-lead conversion remain unchanged. A direct call option and early homeowner-review link support visitors needing a question answered first.
- Anonymous form-instance stage telemetry on the five paid pages: visible, start, attempt, validation_error, save_failed and saved. The browser sends only an allowlisted path/stage/source category and random per-form id; no click IDs, contact fields, raw URLs or visitor identities. Diagnostic stages are NOT Google Ads conversions. The CRM is authoritative for leads.
- Read-only diagnostic query (D1): `SELECT date(created_at, '-6 hours') AS day, path, source, stage, count(*) FROM lead_funnel_events GROUP BY day,path,source,stage ORDER BY day,path,source,stage`. Stage counts are distinct form instances, not unique prospects or a complete event log. Use the CRM's saved paid inquiries separately; do not count planner or call taps as leads.
- Browser test at 320px and 390px on all five destinations with a mocked contact endpoint: required fields, invalid attempt, rejected save, actual mock-success, one existing generate_lead and no unrelated diagnostic conversion; no overflow or script exceptions. Endpoint validation also covered by `node scripts/lead-funnel.test.mjs`.
- Separately in Google Ads (same user-approved NCC fix): six research-prone phrase keywords paused, 66 commercial-intent exact/phrase additions, 17 exact negatives, broad wire exclusion replaced with exact product-shopping exclusions (509 total negatives); 12 active sitelinks and five new ads under review, five existing approved ads retained. $170/day, Maximize Clicks $24 cap and saved-lead-only goal unchanged.
- Apply only additive migration 0107 before deploying. Existing contact and anti-spam endpoints, all required form fields, sales routing and public booking state untouched. No synthetic production lead.

## 2026-12-31 — Jeremy Hale, $586.36 for repairs on Steve Studzinski's job, paid through Gusto at regular speed
- **Asked (Michael):** pay Jeremy Hale $586.36 Instant in Gusto for the Studzinski repairs and record it in the CRM.
- **Gusto:** one payment, $586.36, direct deposit, Firstbank …8451, note "Repairs - Steve Studzinski". **Instant was not offered** (nor Same-day), on three loads of the review page, though it was on 12-23 and 12-28. Gusto doesn't say why; it refused a 12-31 payday, and Pay settings are already at Next-day, the fastest. **Michael submitted it 12-31 at regular speed:** withdrawn 12-31, payday Mon 1-4-2027.
- **CRM:** bill #42, Crew pay, job #82, marked paid with the payday, 1-4-2027, as its date, the Gusto payment's id in `gusto_ref` and the `gusto_payments` row linked. Gusto still read Unfunded; the daily sync updates the status and adds no second bill. If the payment is canceled or fails, the bill has to be reopened by hand.
- **Still owed:** nothing.

## 2026-12-30 — Crawlers no longer count as visits on /traffic
- **Asked (Michael):** "fix all sites traffic pages."
- **Was:** the site's own log counted crawlers from data-center networks as people.
- **Now:** 84 more networks and 16 proxy sellers are logged as "Hosting network" (`functions/_middleware.js`, from traffic-kit). The label is on the page view only: forms, calls and lead sources are unchanged.
- The Analytics tab's two notes about Google's tag now say bots are part of the gap.
- **Expect** visits to step down from today. Earlier days keep their old figures.
- **Owed:** nothing.

## 2026-12-30 — An alert for every use of the design studio; no date in the hero line
- **Asked (Michael):** "send a notification every time someone uses the design it yourself feature on the site", then "also update this wording with no date: Custom closets are built to order — start your free design now and be organized by January."
- **The alert:** `planner/notify.js` → `POST /api/public/planner-used` → a staff alert to hello@, once per visit, when a design is started or changed or a photo is analyzed (not on a page view). It gives the time, the source, the device and the estimated area. The studio asks for no name or phone, so it can't say who, and it sends nothing of the design. Not a lead, no ad conversion. Capped at 10 a day per network and 100 in all (migration 0106, `planner_uses`). `scripts/sync-homeowner-planner.mjs` keeps the script tag; the privacy page says the office gets the note (`docs/tracking.md` → The design studio alert).
- **The hero line** now reads "Custom closets are built to order — start your free design now." It is plain text in `index.html`: the inline script that worked out the month is gone, and `js/main.js` keeps only the `data-slots` override.
- **Checked:** the endpoint against stubbed mail (sent, cross-site refused, bots ignored, mail down, both caps), the studio in the browser over a local D1, the home page at 375 and 1280.

## 2026-12-30 — Staff alerts leave from crm@ through Cloudflare, Gmail as the backup
- **Asked (Michael):** "did we get notified of the Brian Wiese lead?" We did: the alert for lead #133 reached hello@ on 2026-12-28 at 11:41 am Central. But it came from hello@ to hello@ ("me" in Gmail), because crm@ is not a Workspace user and Google refuses to send as it, so every alert fell back to hello@. Then: "Every staff alert goes from crm@ via Cloudflare, with Gmail as the backup."
- **Done:** `sendEmail()` sends anything marked `sendAs` through the `nationalcloset-mail` Worker first, From crm@, and through Gmail only if Cloudflare refuses. That is every `sendStaffAlert()` (leads, texts, calls, payments, contracts, proposals) and the crew's briefs, cancellations and consult follow-ups. Reply on a lead alert now goes to the customer; the Gmail road dropped that Reply-To as self-addressed. Customer mail and the Monday report are unchanged: Gmail first, Cloudflare second.
- **With it:** the inbox sync skips mail from crm@; a lead's alert and its "details added" follow-up share a `References` value, since Cloudflare writes its own Message-ID; the payment alert's saved row keeps the id the mail really has. The Worker itself did not change (comments only).
- **Checked:** both roads and each refusal against stubbed Gmail and Cloudflare, before the deploy.
- **Closes** the 2026-12-03 item to make crm@ a real Workspace user: it is no longer needed for alerts.

## 2026-12-30 — BRM (the new bookkeepers): CRM sign-ins for Adam and David Bednowitz
- **Asked (Michael):** "email from Adam Bednowitz, the new book keeper. setup he and his father David Bednowitz with all access for crm, stripe and gusto. Email them the logins and passwords." Adam's email of the same day (#3005, after their Zoom) asks for the same three. BRM, LLC (brmcompany.com) is the outside accounting firm Terry brought in (his email of 2026-12-21).
- **CRM:** two `admin` logins through `/api/logins`: abedno@brmcompany.com (#12) and dbedno@brmcompany.com (#13), both checked live. They are not on the team roster, so they get no crew briefs and show under "Other sign-ins" on `/crm/team`. Each was mailed his own password from hello@ (messages #3006 and #3007); the passwords are masked in the CRM's saved copies and not kept in `~/.env`. No code change, so no deploy.
- **Stripe:** both invited as Administrator on 2026-12-30, after Michael approved the passkey prompt; Team and security shows both as pending until they accept. Administrator, not Super administrator, which can also close the account.
- **Gusto, read only (Michael: "they only need read access in gusto", "give them read only access for now"):** not set up in Gusto yet. Only the Account owner (Terry) can create a role or add a collaborator, whatever the access level; Michael's "All access" role cannot (support.gusto.com, article 114138050100000). Until then their admin CRM login opens `/crm/payouts`, which carries Gusto's contractor payments, year totals and W-2 payrolls. When Terry's sign-in is available: a Custom admin role "Bookkeeper (view only)", then People → Add → Add collaborator → Bookkeeper for each. Both letters said a Gusto invitation would come separately.
- **Terry emailed about it (Michael: "ok, email terry, they need gusto access"):** a reply in the "Lion's Lab & BRM" thread from michael@leadgendigitalmarketing.com, asking Terry to make Michael the Account owner in Gusto (steps included), or to add both as collaborators. **Owed:** once Michael is the owner, make the view-only role and add both.

## 2026-12-30 — December P&L for Terry
- **Asked (Michael):** "Terry is asking for a P&L for December. Get all info from CRM, Gusto and Closet parts for expenses etc. include the comments for the scheduled installs." Terry's email of the same day asks for all business charges on the credit cards too.
- **Where:** `~/fleet/reports/monthly/nationalcloset/2026-12-pl.pdf`, two pages, cash basis, through December 30. NCC and NLC together. No CRM row, Gusto item or code changed.
- **Figures:** collected $11,560.66 (CRM and Stripe agree); job costs $14,080.18; overhead $15,533.73; operating loss $18,053.25. **For January's P&L:** the January 1 pay ($7,250: Michael $6,250, Mike Cornwell $1,000) leaves the bank December 31 and is not in December's (Michael: "do not include January 1st pay"), so count it in January.
- **Counted once:** Red River's $696.50 invoice is Michael's December 2 warehouse reimbursement. **Left out:** the Lowe's receipts (standing rule) and a Home Depot order of December 9 ($1,297.25, PO "Blair"). **Taken out (Michael: "remove websites and google workspace"):** the $1,150 and $500 website plans and the $39.34 Google Workspace charge, $1,689.34 together; then ("remove the $4500 for the business") the Closet Business payment of December 22. The report no longer lists what it leaves out (Michael: "remove the Not in these numbers section"); it still says December's card statements are not in.
- **Still to collect, added to page 1** (Michael: "make it more clear about the amounts that are still to collect"): $12,677.92 on five signed jobs, outside the loss: $8,179.42 due by January 9 (Studzinski $2,237.24, Gapstur $2,890.31, Costanza $1,934.60, Schroeder $1,117.27) and Jordan Delaney's other half, $4,498.50, with no install date. The operating loss is unchanged. Crew, painter and Delaney's materials are still to be paid.
- **Closet Parts:** $0.00 owed. New $0 order 38763, the remake of Studzinski's panel #313.
- **Still owed:** December's card statements; amounts for the van, CallRail, Thumbtack, Houzz, insurance and the magazine; Google Ads for December 30 and 31. Confirm the parts Closet Parts listed as backordered on December 18 are in: Costanza's drawer boxes (install January 2) and Gapstur's rod ends (January 5).


## 2026-12-30 — NCC Google Ads delivery recovery

- **Ads:** At Michael's request, restored capped Maximize Clicks ($24 maximum CPC) to NCC Search Campaign 24585713194; average daily budget remains $170. The December 29 daily watchdog had reinstated Maximize Conversions after the December 28 bidding change. Updated the watchdog to keep the same strategy and cap. API validated and read back the changed bidding, five exact-match negatives (493 total), unchanged saved-inquiry goal and unchanged NLC settings. No budget, targeting, website, lead routing or other campaign changes.
- **Verified:** the five paid landing pages return HTTP 200 and contain consultation forms; no real lead was submitted. The guard's stable and drift paths were tested with fictional API responses, including unchanged NLC and old-account rules. Delivery and actual paid inquiries need follow-up once data has accrued.

## 2026-12-30 — Noah Blair back in the CRM as a sales rep
- **Asked (Michael):** "add Noah Blair back to the crm as a salesperson."
- **CRM:** team member #13 "Noah Blair", title "Sales Rep", noah@blaircustominteriors.com (his address on the roster until 2026-10-07), 615-982-0074, added through `/api/team`, and a `sales` login (#11) through `/api/logins`. Sign-in checked live: it opens, his leads and jobs are empty until an admin assigns him something, and the sign-ins list refuses him.
- **Not changed:** the assignments deleted on 2026-10-07 (consult 40, jobs 48 and 49) are not restored, the "Blair Custom Interiors" installer row (#8) stays deactivated, and Gusto is untouched. No code change, so no deploy.
- **Good to know:** as an active roster member he is mailed the crew brief for any visit with nobody assigned, like everyone on the roster.
- **Still owed:** Michael hands Noah the CRM password (not kept in `~/.env`).
- **Cindy Taylor's consult, 2:00 pm the same day (appointment 90):** Michael: "add Noah to the Cindy Taylor 2:00pm consult today and send him the info. Mark the consult as not cancelled", then "send a reminder to Cindy Taylor and let her know Noah will see her at 2:00pm". Riley had cancelled it in the CRM on 2026-12-28 with no reason logged and no notice to the customer. It is confirmed again (saved with `notify: false`), with Noah on it; Riley and Terry had been taken off it in the CRM at 10:04 that morning. Noah was sent the crew brief at 10:04 and again by the morning sweep at 10:09. Cindy got one reminder, written by hand and naming Noah (message #2996); the automatic one was held by claiming its `client_morning` row in `event_notices` (outcome `sent:by_hand`). On Michael's yes, the same consult info also went to Noah's Gmail, blaircustominteriors@gmail.com; his CRM address is unchanged.


## 2026-12-29 — customize storage controls

- Sync one-click More Double Hang, More Long Hang, More Shoe Storage and More Drawers actions. Preserve dimensions, standard sections, existing doors and corners; support repeatable changes and Undo/Redo.


## 2026-12-29 — door controls and handle positions

- Sync one-click doors directly above the selected drawing; coverage, count and hinge settings, protected drawer banks and reachable tall-door hardware. Preserve settings in saved design files.


## 2026-12-29 — whole-room storage optimizer

- Sync layout comparisons, corner shelving and physical clearance scoring, width redistribution, old-draft sizing warnings, and non-destructive release refresh alerts. Optimized exact reported closet draft and verified browser behavior.


## 2026-12-29 — practical auto-fill

- Sync minimum 12-inch automatic units, double hang / shoe tower / long hang priority, large-closet drawer and door gating and one-click reversible refill. Manual smaller sizes remain available.


## 2026-12-29 — planner navigation

- Sync pan arrows, zoom controls, reset and drag-to-pan in 3D; click empty background to deselect. Tested 2D and 3D interactions with no change to stored dimensions.


## 2026-12-29 — corner photo layout refit

- Sync shared stepped-wall geometry for full-height edge bump-outs, usable front-face shelving and reversible refitting of existing photo layouts. Preserve 36-inch maximum, corner clearances and user-selected optional top bridge shelves.


## 2026-12-29 — homeowner planner manufacturing sizes

- Sync shared 36-inch maximum storage span, discrete closet drawer widths (24, 28, 30), standard vertical drawer-box depths (3.5, 5, 7, 10, 12 inches), and default Shaker drawer fronts; apply to photo-assisted and manual plans.
- Verified browser controls and exact-photo regression. Existing marketing-site audit warnings are unchanged.


Newest first. One entry per session that changed this repo: what changed, why, what the client asked for, what is still owed. Infrastructure changes also go in `site.json` and `CLAUDE.md`. Entries dated before 2026-09-17 are reconstructed from git history; the reasoning behind them is in `CLAUDE.md`, `docs/` and `~/fleet/docs/archive`.


## 2026-12-29 — Show both L corner shelf legs
- Shared CMP source 7e0014032761c11fb63004cfb9420994772362cd. Main and returned leg overall and exposed dimensions appear in the measured plan, wall elevation, 3D and the adjoining wall's measurement list. Tested left- and right-hand unequal legs.

## 2026-12-29 — Quick uppers, molding and dimension-only preview
- Shared CMP source 78bc18d55ced2ca496006777f38256368c635bb3. Add measured uppers over selected closet units or entire wall, crown and exposed-wall or cabinet base molding. A dimension-only toggle removes background grid lines, adds complete measurement details beneath the preview, and distinguishes actual open space from floor/ceiling offsets. Both measured homeowner and professional flows tested.

## 2026-12-29 — Visible corner bridge prompt and measurement grid
- Shared CMP source 2fada21fbcb8f89f31607a65aba1a22f31b3a982. The visible bridge question above the drawing lets homeowners add a measured shelf or leave it open; legacy corners can be packed/fitted first. Toggle the 12″ grid in the floor plan, elevation or 3D for exact unit sizes, corner gaps and wall/ceiling clearances. Both browser flows tested, including toggle off and bridge removal; existing consultation flow unchanged.

## 2026-12-29 — Measured closet corner gap and optional bridge shelf
- Shared CMP source 7a0039b1e417bb48aea7fbc91881782a8f48e27f. Closet runs leave at least 10″ beyond the perpendicular section's depth; optional measured top bridge shelf at supported square corners appears in 2D/3D, without closing the space below. Both interfaces tested with measured fictional designs. Existing consultation flow unchanged.

## 2026-12-29 — Reliable drag-and-drop, including 3D
- Shared CMP source 83782b3e08793d2df64212b3d2089750d66c7bca. Drag module cards directly onto the floor plan, elevation or a visible 3D wall with actual measured targeting. Real browser pointer and click tests passed in all three views; physical fitting and existing CRM/consultation flow unchanged.

## 2026-12-29 — Auto-fit closet sections without physical collisions
- Shared CMP source 3faac7fa63540bf96fee0e462af9a1bccce84a42. Added exact-width fitting, occupied corner reservation, layout validation before save, and Pack & fit this wall for an existing overfilled design. New pieces shrink only to viable dimensions; no space means placement is rejected. Existing units retain their dimensions, and planning/installer warnings remain. Tested straight and L-shaped walls in the homeowner browser.

## 2026-12-29 — Adjustable top shelf at 84 inches above finished floor
- Shared CMP source 7cc7205c05785b78247f8ea4a27ceae9c80c2b02. New standard closet sections default to an absolute 84-inch top shelf under either mount style. Adjust all sections or individually. Mount and clearance changes retain measured top heights; cut lengths account for clearance. Verified guest browser and mobile UI, 3D, and saved file geometry.

## 2026-12-29 — Floor or wall-mounted floating closet planner
- Shared CMP engine and guest planner from 1f9917f6e5d05b91d2dfae637a94b2e1e18d27be: choose system type in Storage, adjust exact floor clearance, preserve measured sizes and shared panels, remove toe kicks from floating panel sections, and check ceiling clearance. Saved designs and PDFs include mount geometry; no CRM or routing change. Verified mobile and 3D flows.

## 2026-12-29 — Snap closet sections and share panels
- Shared engine source a48c1f40ad183182918609c8e3079a1973800d57: closet-style runs pack left automatically, retain configured wall allowance, and join compatible depths with one vertical panel. Different depths use two separate touching panels. Manual placement and Pack this wall remain available; no CRM or inquiry changes.

## 2026-12-29 — Floor-plan orientation
- Added rotation left/right and reset to the guest designer from CMP b5aaa3f576540b9c94cda4b7cb65841046833b81. Quarter turns save orientation only, retain the measured wall coordinates and door hinge, and keep drawing labels readable.

## 2026-12-29 — Homeowner designer drag and drop (published)
- **Asked (Michael):** make the design experience more drag and drop, with adjustable dimensions. Updated the shared guest planner to place or move pieces on the floor plan/elevation, drag width/height/depth handles, and enter exact 1/16-inch dimensions. Source Cabinet Maker Pro commit afc9676bcea6227310d99caf55fcb57af38bfbb9. Existing local-only design storage, download/share and consultation routing remain the same.
- Published 920a19a36291f77676754e992f2a92c999430737 to Pages deployment c93b579e. Live homeowner planner assets match the tested build; actual live guest resize, local save, plan depth handle and mobile input verified using fictional measurements. No real lead or CRM record created.

## 2026-12-29 — Homeowner design studio (published)
- **Asked (Michael):** let homeowners plan cabinets, closets and pantries on National Closet Company’s site, like an online 3D closet designer.
- Added /planner/ as a first-party branded guest planner, vendored from Cabinet Maker Pro commit 420ea472d8e8d11264b5c8f7bbe201e04ed437fc. Start with room measurements, add and edit storage, see the floor plan/elevation/3D, check fit conflicts and narrow aisle clearance, choose finishes, download/reopen the editable file and print the plan.
- Added a secondary homepage CTA, mobile menu link and links from the core closet, cabinet, kitchen and pantry pages. Existing request-a-visit CTA, forms, routing, CRM, billing, Ads and calendar behavior unchanged. Review link returns to the existing inquiry form; it does not book or transmit the local design automatically.
- Privacy: draft and dimensions remain in local browser storage; no guest account or design upload. Planner is a noindex utility without the chatbot; no new runtime API or tracking. No public pricing. Professional verifies field measurements before fabrication.
- Published on 2026-12-29 from deeb64596f53a19627ce576385dee8c3907a3c8d (Pages deployment 1c0f2a4b). Verified the live homepage CTA, byte-identical planner assets, fractional closet fit and correction on desktop/mobile, kitchen and pantry WebGL and local-only draft/review flow using fictional measurements. No live lead submitted. The guest CSP intentionally blocks Cloudflare’s injected analytics beacon. Search sitemap and IndexNow accepted.

## 2026-12-29 — The unused thanks page no longer counts a lead
- **Asked (Michael):** "Fix the over counting on all sites."
- `/thanks/` sent `generate_lead` (and a Meta Lead, had the pixel been there) on every view, though no form leads to it: every form confirms in place and `js/main.js` counts the lead once it is saved. The event is gone from the page; nothing else changed.
- **Owed:** nothing.

## 2026-12-28 — Riley Woodhouse's $80 reimbursement; automated payments can't be Instant
- **Asked (Michael):** pay Riley Woodhouse $80 back for the Closet Pro software and record it in the CRM; then make the automated payments to Mike Cornwell and Michael Blair instant.
- **Riley, paid:** $80 in Gusto to RAWDAWGS LLC dated 12-28, entered as a reimbursement (wages $0), submitted by Michael. CRM bill #39, category Reimbursement, no job, marked paid with the Gusto payment's id and its `gusto_payments` row linked.
- **Automated payments, not changed to Instant:** Gusto doesn't allow it (`docs/crm.md` → Crew pay and Gusto). Michael Blair's is $6,250 monthly only, not the 1st and 15th; Mike's is $1,000 twice per month. Both next withdraw 12-30, payday 12-31.
- **Our mistake:** looking for a speed option by paging through the editor of Mike's automated payment left it "Incomplete, Finish setup" in Gusto, where it had been active. Its amount, dates and memo are unchanged.
- **Settled (Michael: "Keep them automated"):** no Instant. He submitted Mike's schedule again the same day; both automated payments read active in Gusto, next withdrawal 12-30.
- **Still owed:** nothing.

## 2026-12-28 — Crew pay on Steve Studzinski's install: $690 to Mike Cornwell, $450 to Jeremy Hale, paid Instant
- **Asked (Michael):** pay Mike Cornwell $690 for today's install, in Gusto and the CRM; then Jeremy Hale $350 for the same install, changed to $450 before it was submitted. He picked Instant for Mike; Jeremy's was set the same way.
- **Paid (Gusto, Instant, direct deposit, Firstbank …8451, no fee shown), $1,140 in all:** two separate payments dated 12-28, each with the note "Installation - Steve Studzinski 12/28/2026". Set up on gusto.com in Michael's Chrome (the connector has no speed setting); checked afterwards, one payment each.
- **CRM:** bills #37 (Mike) and #38 (Jeremy), category Crew pay, on job #82, marked paid 12-28 with each Gusto payment's id in `gusto_ref` and the matching `gusto_payments` rows linked, the way the 12-23 instant payments were closed. Gusto's API still read Unfunded for both; the daily sync updates the status and adds no second bill.
- **Mike's commission (Michael: "$690 covers it"):** his pay note gives him 10% of the job total on completion ($894.90 on $8,948.97). The $690 covers it on this job, so no commission is owed and none was entered; bill #37's note says so. His pay note is unchanged.
- **Still owed:** nothing.

## 2026-12-28 — the ad click id on every lead
- **Asked (Michael):** "patch the live sites and deploy them", the live half of rulebook 59–60.
- **The ad click:** the visit cookie (`functions/_middleware.js`) carries the campaign name and the click id as they arrived, and `functions/_lib/lead-visit.js` puts them on the lead’s row in the CRM: `click_gclid`, `click_gbraid`, `click_wbraid`, `click_fbclid`, `click_msclkid` (`crm/migrations/0104_lead_click_ids.sql`, applied to the live database). `utm_campaign` and `gclid` keep what the form sent; the cookie only fills an empty campaign. `/api/lead` stores no row, so there the campaign shows in the mail and nothing else changes.
- **The phone tap** was already counted (Analytics, Ads and the Meta Pixel), so no second event was added.
- **The privacy page** already says the ad click id and campaign tags are kept with a request, so it is unchanged.
- **Checked:** the repo's check passes, and after the deploy the live site was read back for each piece.
- **Owed:** nothing.

## 2026-12-23 — Michael Blair: 10% commission on four jobs, paid Instant through Gusto
- **Asked (Michael):** an instant payment in Gusto to Michael Blair, recorded in the CRM, of 10% of the total job as a commission on Scott Schroeder, Kevin Gapst, Steve Studzinski and Cate Costanza, each paid individually. He approved the four amounts before anything was set up.
- **Paid (Gusto, Instant, direct deposit, Firstbank …8451, no fee shown on the review pages), $2,512.48 in all:** Schroeder #77 $265.68 (of $2,656.77, the total after his $558.23 discount), Gapst #76 $578.06 (of $5,780.62), Studzinski #82 $894.90 (of $8,948.97), Costanza #87 $773.84 (of $7,738.43). Set up on gusto.com in Michael's Chrome, because the connector has no speed setting.
- **Studzinski went through twice, paid once:** the first $894.90 was submitted at Next day speed before Instant was selected, either by Michael or by the click that opened the review page (not known which). On Michael's word it was canceled, Gusto's record of it was confirmed gone, and it was set up again as Instant.
- **CRM:** bills #33–#36, category Commission, on their jobs, marked paid 12-23 with each Gusto payment's id in `gusto_ref` and the matching `gusto_payments` rows linked, the way the 12-02 instant payments were closed. Gusto's API still read Unfunded for all four; the daily sync updates the status and adds no second bill.
- **Paid ahead of the work:** none of the four is installed yet (12-28 to 01-09), and Schroeder's and Gapst's second payments were still open. This is a one-off instruction, not a standing rule.
- **Still owed:** nothing.

## 2026-12-23 — Follow-up emails to Riley's open leads
- **Asked (Michael):** a follow-up email to all of Riley's leads: where they are in their decision, and whether they are waiting on anything from us.
- **Sent** from hello@ with `tools/crm/mail.mjs new`, signed by Michael, one written for each and logged on the lead: #2919 (lead 110), #2920 (116) and #2921 (118), whose proposals have expired; #2922 (114), #2923 (119) and #2924 (123), who have no proposal in the CRM.
- **Not sent:** signed customers, lost or cancelled leads, and the three whose consult hasn't happened yet (leads 126, 128, 130).
- **Still owed:** answers to the replies. An expired proposal needs a new date or a resend before the customer can accept it; leads 114, 119 and 123 need a proposal or a note saying why not.

## 2026-12-23 — Kevin Gapstur: paint January 4 to Nashville Paint Co, both dates to Kevin
- **Asked (Michael):** email Johnny Bowling at Nashville Paint Co confirming the January 4 paint job with the client's details, and email Kevin that the painter arrives by 9 am on January 4 and the install is January 5.
- **Sent** from hello@ with `tools/crm/mail.mjs new`, logged on job #76 (install date 2027-01-05): CRM message #2909 to Kevin and #2910 to Nashville Paint Co (nashpaintco@gmail.com). Johnny's names the three spaces in the contract (C-2026-0038, `wallprep`): the pantry and the his and hers closets, wall repair and paint.
- **Name:** he signs his mail Kevin Gapstur, so both emails' records use that; the CRM still says "Gapst".
- **Then (Michael: "yes"):** #2911 asks Johnny to take out the old shelving on the 4th before the wall repair and paint; #2912 asks Kevin to have the pantry and both closets emptied before 9 am that day.
- **Still owed:** Johnny's yes to the 4th and the shelving. The job's `painter_booked_at` is still empty.

## 2026-12-22 — Paid search funnel, offline outcome safeguards and local targeting
- **Asked (Michael):** implement the next recommendations to get better leads and track actual outcomes.
- **Ads (API readback):** NCC 127 presence exclusions (49 other US states + DC, 77 nonadjacent TN counties) while keeping five positive counties and 13 adjacent counties open; NLC 137 exclusions (50 states/DC, 87 distant TN counties), keeping Williamson positive and seven contiguous counties open. NCC sitelinks now /custom-pantry-nashville, /free-design and /custom-garage-storage-nashville; verified live. $170/$30 budgets and approved strategies/custom saved-form goals unchanged.
- **Reporting:** new aggregate CRM outcomes card on existing admin-only Traffic > Google Ads page, grouped by NCC and NLC: saved ad-attributed inquiries, unique lead records with active/completed bookings, completed consultations, progress proxy (completed consult or signed contract), signed-lead records, distinct signed contracts and signed value. Counts current outcomes of selected inquiry cohort, not actual qualification or paid revenue; no customer identity fields added.
- **Offline secondary events:** first eligible NCC consultation per lead (not rebooks), never upload NLC to NCC's GA4, separate non-void signed contracts, existing browser analytics identifiers only and no forced consent override; fail-closed validation, ledger reservation before transmission, uncertain outcome marked for manual review instead of retry, aggregate-only logs/dry-run. Privacy disclosure clarifies existing outcome/contract value measurement. No new primary signals or live upload initiated.
- **Checked:** mock SQLite and mocked requests verify brand isolation, row deduplication, distinct consultation/signed stages, void exclusion, DST boundary, fail-closed debug validation and ambiguous attempt reservation. Production read-only Nov 22–Dec 21 Central cohort: NCC 5 ad-attributed inquiry records, 2 currently booked, 0 completed or signed; NLC 0. Both dry runs showed 0 eligible recent offline events. No live fake lead/email or export sent.
- **Deployed:** source a6d75fe, Cloudflare Pages 2f853910.nationalcloset.pages.dev; verified public privacy copy, private Ads API authentication boundary (401 unauthenticated), built dashboard source and mock actual API response. IndexNow accepted the changed privacy page; Search Console sitemap resubmitted and Bing sitemap present.
- **Owed:** verify current status with sales team (qualification has no explicit CRM stage), wait for real downstream outcome evidence; NLC GA4 offline association is not enabled since its own property lacks a verified setup for these events.

## 2026-12-22 — Paid search negative-keyword audit
- **Asked (Michael):** check all negative keywords after the approved lead-generation improvements.
- **Audit:** all 481 active NCC and 398 NLC campaign negatives; no shared/account-level/ad-group negatives. Scanned enabled positive keywords and disclosed converting search terms Sept 23–Dec 21; no literal collisions. Broader legitimate custom installation queries were blocked by feature exclusions.
- **NCC changes (validated, applied, read back):** converted 26 broad/phrase negatives to exact: workbench, tool storage, tool bench, pull out, roll out, basket, dividers, spice rack, pot and pan, pots and pans, hanging, shoe storage, shoe rack, rod, rods, door, doors, cabinet installation, cabinet shelves, handles, hardware, hinges, hinge, organization, organize, organizing. Added exact cabinet hardware to keep generic retail searches blocked. NCC 481 → 482 negatives; $170/day Maximize Conversions unchanged.
- **NLC changes (same account):** 10 broad/phrase negatives converted to exact: door, doors, handles, hardware, hinge, hinges, mantel, floating shelf, floating shelves, wall shelves. Added exact cabinet hardware. NLC 398 → 399; $30/day Maximize Clicks pilot unchanged. All other negatives preserved, including cross-campaign service splits and kitchen/bathroom, DIY, retail and competitor exclusions.
- **Checked:** representative pantry pull-out storage, garage workbench, custom closet shoe storage, media-wall mantel and built-in doors queries pass the negative-match check; IKEA, DIY, kitchen/bathroom and generic feature-only queries remain blocked. No lead form, website, budget or strategy change; no deployment needed. Jan 4 check includes these changes.


## 2026-12-22 — Paid landing pages and saved-lead bidding
- **Asked (Michael):** "make all recommended changes" following a Google Ads lead-generation audit.
- **Ads (read back via API):** NCC 24585713194 is $170/day, Maximize Conversions without target CPA, custom goal 6460695480 only action 7924311963; NLC 24596025074 remains $30/day Maximize Clicks with no ceiling, custom goal 6460698516 only action 7929915505. Standard biddable goals disabled; phone clicks and booked consultation secondary. Four "custom cabinets"/"custom cabinetry" campaign-negative phrase entries narrowed to exact; all other negatives and yesterday’s refocus intact. The Jan 4 check remains. The daily guard now respects NCC’s strategy, keeping its other checks and NLC/old account unchanged.
- **Pages:** /custom-pantry-nashville, /free-design, /custom-closet-cost-nashville and /custom-garage-storage-nashville organize the paid landing hero around the consultation CTA, show the short four-required-field form early on phones (with explicit saved-request confirmation), and provide genuine Fraleys before/after photos for pantry and closet; the garage visual is labeled inspiration. Form API, routing, fields, CRM and the established saved-lead conversion remain unchanged.
- **Checked:** Nov 22–Dec 21 CRM aggregate: five NCC ad-attributed records (none marked spam), nine other/unknown; one NLC other/unknown, no ad-attributed record. Local 375px/1280px tests: above-fold consultation links, zero horizontal overflow, first name/last name/phone/email required, mock unsaved response did not convert, saved response did and showed confirmation. No live test lead sent. The generic site-kit launch check reports existing custom-CRM integration warnings/errors (the repo uses its custom build gate and does not have a site-kit check command); no form routing or infrastructure was changed.
- **Deployed:** source 409a765, Cloudflare Pages a4f81508.nationalcloset.pages.dev; all four paid landing URLs verified HTTP 200 with changed CTA, required fields and confirmation/proof. Three changed indexable URLs accepted by IndexNow; sitemap resubmitted to Search Console, present in Bing.
- **Owed:** recheck actual qualified inquiries, appointments and costs against the post-change period rather than counting phone taps or treating the five Google events as unique customers.

## 2026-12-21 — Metricool stopped
- **Asked (Michael):** "stop all metricool posts and cancel subscription to metricool."
- **Done:** the plan is cancelled (ends 2027-01-08) and the daily sync into `/crm/social` is retired. The brand never had an account connected or a post scheduled, so no figures are lost. No site or CRM code changed.
- **Open:** `/crm/social` is still in the CRM menu, with nothing new to show.

## 2026-12-21 — An × on each team member and vendor, to remove them
- **Asked (Michael):** "I can't easily remove them", about the team members and vendors on a lead or job.
- **Why:** removing meant opening Edit and unticking. Someone on a visit only couldn't be removed there at all, and someone also on a visit came back as a "visit" chip.
- **Done:** an × on every name, on the leads list, the jobs list and each lead's and job's page, with one confirmation. Removing a team member also takes them off that lead's or job's visits, past ones too, and the confirmation names each visit. The dialog lists visit-only people with a tick as well (`remove_visit_members`, `docs/crm.md` → Team & vendors). Nobody is emailed about a removal.
- **Checked** on the local D1: both lists and both pages, the dialog, the rows left in the database, 1280px and 375px.

## 2026-12-21 — Every lead form requires first and last name, phone and email
- **Asked (Michael):** "make sure all lead forms require first and last name, phone and email." This replaces the two-field form of 2026-11-11.
- **Done:** all 45 public forms (home, the landing pages, `/free-design`, the partner form on `/work-with-us`) have First name, Last name, Phone and Email, all required; "What space?" stays optional. `/api/contact` and `/api/lead` refuse a lead without all four, and the form now shows which field to fix instead of the general "couldn't send" message. Cloe collects the same four before a call-back. The home page and the Gallatin FAQ no longer say "just your name and number".
- **Not changed:** the CRM's own Add lead (name and phone, for callers), `/api/inbound/lead` (GoHighLevel) and `/api/intake/lead` (Nashville Luxury Closets), which are programs, not forms.
- **Checked** on the local D1: each field missing, a bad email, a good save, Cloe's call-back, and the layout at 375px and 1280px.
- **Watch:** more required fields usually means fewer leads. Compare form leads against the weeks before 12-21.

## 2026-12-21 — Google Ads: $170/day closets, $30/day media walls
- **Asked (Michael):** "Move it now", to moving part of the media wall campaign's $70 to closets instead of waiting for Jan 4. He named no amount; $40 was moved, so media walls keep running at $30.
- **Done (`scripts/ads-bids-budgets-2026-12-21.mjs`, read back):** NCC Search Campaign $130 → $170/day, NLC Cabinets Search $70 → $30/day; the total stays $200. The Jan 4 scheduled check knows the new figures.

## 2026-12-21 — Add and remove team members and vendors from the leads and jobs pages
- **Asked (Michael):** a way to add and remove team members and vendors on the leads and jobs main pages, not just in scheduling.
- **Done:** a Team & vendors column with an add/edit button on both lists, and the same on each lead's and each job's page (`docs/crm.md` → Team & vendors). `_lib/people.js`, `/api/{leads,projects}/:id/people`, migration 0103 (`record_vendors`; the 5 rows of `project_vendors` copied, the old table left). A lead's people carry onto its job. On the jobs list, email and phone now share one Contact column to make room.
- **Removed:** `/api/projects/:id/vendors`, which no page called.
- **Fixed on the way:** `getAssigneeMap` bound one value per record and D1 takes 100, so a list of more than 99 showed nobody assigned.
- **Checked** on the local D1 at 1280px and 375px: add, remove, the sales scope, the carry to a job, the clean-up on delete. The install-details email on adding someone was not sent for real.

## 2026-12-21 — Riley is asked how each consult went, two days after it
- **Asked (Michael):** an automated follow-up to Riley two days after a consult, asking how it went and the status; and now, an email listing each consult Riley has been on and its status, except the ones that booked.
- **Done:** `functions/_lib/consult-followup.js`, run by the cron through `advance-jobs`; `/api/internal/consult-followup` for the list by hand; `CONSULT_FOLLOWUP_TO` in `wrangler.toml` (`docs/automations.md` → The rep's consult follow-up). Checked against a copy of the live data: each visit asked about once, nothing outside 9am–8pm. Deployed. The first automatic one is due Thursday 2026-12-24, for the Dec 22 consult.
- **Sent to Riley the same day:** Alison Kellam (lost), Kelly Jordan, Jacob Craft and Alisha Olige (no proposal on file), Kyle and Scott Stevens (proposal open until Dec 22), Carrie Gray and Austin Hudson (proposals expired Dec 17). Left out as booked: Cate Costanza, Jordan Delaney, Helena Kirkendall.
- **Corrected (Michael: "only send the ones that Riley was on, he was not on Kelly Jordan"):** Kelly's visit was assigned to Terry and Riley, but fell in Riley's blocked days (Nov 15–19). Visits during a rep's own blocked time are now left out, by the list and by the automatic follow-up; Riley was sent a corrected list of six.
- **Owed:** Riley's answers, which come to hello@; the leads get updated from them. Kelly Jordan's address needs confirming: a delivery failure came back right after the "Designs" email of Nov 17 to usmail0329@, and the Nov 23 follow-up went to usmale0329@.

## 2026-12-21 — Google Ads refocused on closets, high-end closets, pantries, garages and media walls
- **Asked (Michael):** "remove the bathroom vanity and kitchen cabinets, lets focus on closets and high end closets. The cabinets leads we are looking for are for pantries, closets, media wall and garage. Make all recommended changes."
- **Account (`scripts/ads-refocus-2026-12-21.mjs`, 362 operations, validated, applied, re-run finds nothing to do):**
  - NLC: Bathroom Vanities and Kitchen Cabinets paused as asked; Home Office and Laundry & Mudroom paused too, because they are not on his list. Built-Ins & Media Walls is what runs.
  - 65 broad keywords paused, 102 phrase keywords added (NCC 85, NLC 17), ten of them for high-end closets. 183 negatives added (NCC 119, NLC 64).
  - The paused lines' sitelinks and snippet are off NLC; NCC lost its leftover kitchen and vanity snippet.
- **Signed contracts now go back to Google with their value** (`scripts/ads-signed-contracts.mjs`, migration 0102 applied, a line in `~/bin/ncc-ads-conversions.sh`). The Ads action "close_convert_lead" is on, as secondary. Nothing was signed in the last 70 hours, so the first real send is still to be seen.
- **Not switched:** Maximize Conversions, until about 15–30 conversions a month.
- **Owed:** the 2027-01-04 media wall check (scheduled task `ncc-media-wall-ads-deadline`); a call to the two ad leads still at "contacted" (#121, #125), which is the sales team's; a look at the spend in a few days, since phrase match may not use the full budget, NLC's above all.

## 2026-12-21 — Google Ads: no CPC ceiling, $130/day closets, $70/day cabinets
- **Asked (Michael):** "check google ads and set them to auto for cost per click instead of the $14 limit. Give recommendations for more quality leads. Shift the budget to $130 a day for closets and $70 a day for cabinets."
- **Done (`scripts/ads-bids-budgets-2026-12-21.mjs`, validated, applied, read back):** both campaigns stay on Maximize Clicks and lose the $14 CPC ceiling; NCC Search Campaign $100 → $130/day, NLC Cabinets Search $100 → $70/day (the total stays $200). `ads-guard.mjs` now holds "no ceiling" on the two live campaigns, or it would have put the $14 back at the next 07:15 run; run once, nothing restored. The old, paused account keeps its $14.
- **Found (Nov 30 – Dec 21):** NCC $2,197, 571 clicks at $3.85, 5 ad leads in the CRM (2 at consult, 2 contacted, 1 lost), about $440 each. NLC $1,773, 251 clicks at $7.06, no form, no lead, and one missed 3-second call on its number. Of the searches Google shows, up to about 40% (NCC) and 55% (NLC) of the spend went to searches that name none of our products (a rough word match, so an upper bound: it also counts "ceiling storage rack", which converted; clear misses are "bathroom", "ferguson's", "desk for 2 monitors and a laptop", "rooms to go"): broad match on Maximize Clicks buys the cheapest click, not the likeliest customer.
- **Owed:** Michael's pick of the recommendations (phrase match on the bare product words, a negatives pass, conversions for qualified leads). Nothing else was changed.

## 2026-12-21 — The Monday status report, to Terry with Michael copied
- **Asked (Terry, email "Status Report"):** a recap every Monday morning of the week before: appointments scheduled and run, sales, installs, revenue collected, ad spend per campaign, expenses (equipment, Closet Parts materials), and an audit of leads and appointments to follow up or close out; a monthly P&L later. **Michael:** "show me what one would look like first", then "Terry, copy me".
- **Done:** `functions/_lib/weekly-report.js` builds it from the live D1 (leads, calls, appointments, contracts, proposals, installs, `invoice_payments`, open invoices, `ads_campaigns`, expenses, materials ordered from `job_financials`); `functions/api/internal/weekly-report.js` sends it Mondays 7–10 am Central, once a week (`weekly_reports`, migration 0100, applied); the cron Worker has a Monday trigger (`~/nationalcloset-cron`). Recipients are `WEEKLY_REPORT_TO` (Terry, tmccarthy33@yahoo.com) and `WEEKLY_REPORT_CC` (michael@nashvilleswebdesign.com, also the Reply-To) in `wrangler.toml`. `tools/crm/weekly-report.mjs` renders any week on this Mac. Checked at 375 and 1280 px. Deployed; a "[Test]" copy for Dec 14–20 went to michael@ only and arrived in the inbox. The first real one goes Monday 2026-12-28 at 7 am, covering Dec 21–27.
- **Found while building it:** consultations are almost never marked completed or no-show (67 of 68 still "confirmed"), so "run" counts what was held on the calendar and the audit lists 16 past visits to mark; Closet Parts bills and other purchases are not entered as expenses, so only crew pay from Gusto and costed materials show; no calls reached either NCC number Dec 14–20 (CallRail agrees).
- **Then (Michael: "reply to terry and send the report and make sure it is scheduled for every monday"):** `?now=1` added to the endpoint (the real send outside the Monday window, still once a week); the Dec 14–20 report went to Terry with michael@ copied (logged in `weekly_reports`, 2026-12-21 18:11 UTC). Cloudflare lists the Worker's schedules as `*/3 * * * *` and `0 12,13,14 * * 1`, which is 6, 7 and 8 am Central on a Monday in winter: 6 is skipped, 7 sends, 8 finds it sent. Replied to Terry from michael@leadgendigitalmarketing.com (the address he wrote to): the report is in his inbox, a new one comes every Monday at 7 am, and he can send the Closet Parts invoices and other spend to fill in expenses; his email marked read.
- **Then (Terry: "I don't have any invoices for Closet Parts. I have no idea what we are paying them"):** looked for the figures ourselves. Gusto has no Closet Parts payments (only crew pay and Michael's two reimbursements, already in expenses). Neither hello@ nor Michael's Gmail holds a Closet Parts amount: it bills in Allmoxy and charges the card ending 8162 when an order is placed; mail carries only shipping notices, the Nov 30 freight quotes (waived; orders under $3,500 pay freight from now on) and the Dec 21 "Open Balance" note with no amounts. Costed materials stop after Oct 6: the six orders since Nov 16 are at $0 in `job_financials`. **Michael:** the Lowe's receipts in hello@ (Dec 10, 14, 15) are not National Closet's; never enter them (`docs/automations.md`). Terry's email left unanswered and unread.
- **Then (Michael: "use chrome to login to get the info from" the Closet Parts account):** read all 35 orders there. Billed to Terry (College Grove), Oct 22 to Dec 7: 8 paid orders, $11,888.52 (Studzinski $4,261.42, Costanza $3,494.50, Gapst $2,395.54, Schroeder $960.82, two sample bags $250 each, the pinrail $255.60, Marquart $20.64), no tax or freight. Billed to Michael Blair (360 Quarry Rd), Jul 15 to Oct 22: 19 paid orders, $38,279.00. Remakes are $0. Owed now: $276.24, past due (38282 $20.64, 38441 $255.60). Nothing written to the CRM yet.
- **Then (Michael: "Only Terry's 8"; then "show each order for what has come in and paid etc"):** the 8 orders billed to Terry are bills in the CRM (expenses 25–32, vendor Closet Parts, Materials, `source` closetparts, linked to Gapst 76, Studzinski 82, Costanza 87, Schroeder 77 and Marquart 49; Closet Parts set as those jobs' manufacturer). They total $11,888.52, with 38282 and 38441 unpaid ($276.24), the same as the account. The 19 orders billed to Michael (Jul–Oct, $38,279.00) are not entered. Migration 0101 (applied) adds `expenses.shipped_on`, filled from the account (Dec 17 for five, Nov 16, Oct 27 for the sample bags). The Monday report has a new section, "Closet Parts orders": each order with ordered, shipped, arrived and paid or owed, in two columns so it reads at 375 px (checked at 375 and 1280), and the costed-materials rows skip a job that has a Materials bill, so nothing counts twice. Deployed. Found: none of the four jobs whose orders shipped Dec 17 has its materials marked received in the CRM.
- **Then (Michael: "reply to terry"):** replied from michael@leadgendigitalmarketing.com in the "Status Report" thread: the 8 orders billed to him since October with each amount ($11,888.52), the $276.24 still owed on the pinrail and the Marquart add-on, and that the Monday report now lists each Closet Parts order. His email marked read.
- **Still owed:** the monthly P&L; Terry's ad spend figures; the $276.24 past due at Closet Parts (38282, 38441); marking the Dec 17 shipment received on Gapst, Studzinski, Costanza and Schroeder once it is in.
- **Then (Michael: "update the every monday scheduled update to include the new info each week"):** the Closet Parts section already goes out every Monday; what was missing was keeping the orders current. `tools/crm/closetparts-read.js` (run in the signed-in Closet Parts tab: every order, its ship date, the open balances, each order's invoice, Terry's only) and `tools/crm/closetparts.mjs ingest <file> [--apply]` (new orders become linked Materials bills, known ones get amount, paid and ship date, $0 remakes skipped, the account's owed total printed beside the CRM's). Tested on today's read: 0 changes, owed $276.24 on both sides. Scheduled task `ncc-closetparts-sync`, Mondays about 6:15 CT, saved in Bypass permissions mode; it runs only while the app is open and the Mac awake, and stops without signing in if Chrome is signed out of Closet Parts.
- **Then (Michael: "redo this weeks update with the new info and send it over how it will look next week"):** a test copy of Dec 14–20 with the Closet Parts section sent to michael@nashvilleswebdesign.com only (`?to=`, Gmail id 1a29a2c2e4f0b347); Terry's copy was not re-sent.

## 2026-12-20 — Voice Assist says a real person answers weekdays 8–5

- **Michael asked:** "Make a Callrail explain that a human answers Monday through Friday 8 to 5. They are leaving a message for us to call them back. People are getting frustrated with the ai and need to be reassured humans normally answer. Do this for all Callrail numbers."
- **Done over CallRail v3** on (615) 488-3575 and (615) 857-5668: both Voice Assist steps of the flow now say "Thanks for calling National Closet Company. A real person on our team answers the phone Monday through Friday, from 8 in the morning to 5 in the afternoon. You've reached our message line, so I'll take a few details and a team member will call you back. This call is recorded so we get them right. What can we help you with?" (it said "Our team can't get to the phone right now…"). The flow is otherwise unchanged: weekdays 8–5 ring Michael for 20 s, then Voice Assist. Read back.
- **Still owed:** `callrail/voice-assist.json` and the Voice Assist settings page keep the old greeting (the flow step is what plays); the call-behavior rule for frustrated callers needs the web app.

## 2026-12-18 — Scott Schroeder: $558.23 off his final balance, invoice email resent
- **Asked (Michael):** "edit Scott Shroeder's final balance and -$558.23 and update the invoices", then "and resend the invoice email."
- **Before:** job #77, C-2026-0035 at $3,215.00 (with the 12-04 paint line); deposit INV-2026-0042 $1,539.50 paid by check; second payment INV-2026-0053 $837.75 open, emailed this morning (message #2844) saying the remaining $837.75 would be invoiced on install day (2027-01-09).
- **Done (live CRM):** a $558.23 discount on the final payment through the CRM's own `POST /api/projects/77/discount` (`final_discount_cents` 55823, no note). It came out of the part not yet invoiced, so no open invoice changed: INV-2026-0053 stays $837.75, and the final payment, raised on install day, is $279.52 (was $837.75). Read back: job total $2,656.77, paid $1,539.50, balance $1,117.27. The contract and proposal totals stay as signed; the discount sits on the job, as every final discount does.
- **Resent** INV-2026-0053 with the invoice's Resend (message #2862, to ksudc@bellsouth.net): it now reads "just 32% of your project total … The remaining $279.52 (final 11%) will be invoiced on install day." Same pay link.

## 2026-12-18 — Jeremy Hale: his calendar link and his upcoming schedule
- **Asked (Michael):** the same as Mike Cornwell's for Jeremy Hale.
- **Sent** from hello@ with `tools/crm/mail.mjs new` (not tied to a job): CRM message #2860, to spiralhcustoms@gmail.com. It has his own feed (team member #9's existing `calendar_token`, not rotated; the feed answered 200 with the same three installs), webcal and https forms. His schedule as the D1 has it: installs on 2026-12-28 (Steve Studzinski, job #82), 2027-01-02 (Cate Costanza, #87) and 2027-01-09 (Scott Schroeder, #77), Mike Cornwell on all three; no repairs or other appointments ahead, and no undated jobs assigned to him.

## 2026-12-18 — Mike Cornwell: his calendar link and his upcoming schedule
- **Asked (Michael):** send Mike Cornwell the link to subscribe to his calendar, with a list of the future installs and repairs he is scheduled on and the other installer on each.
- **Sent** from hello@ with `tools/crm/mail.mjs new` (not tied to a job): CRM message #2859, to cornwellmike98@gmail.com. It has his own feed (team member #5's existing `calendar_token`, not rotated; the feed answered 200 and listed the same jobs), as the webcal link with the CRM's iPhone wording and the https form for Google Calendar. His schedule as the D1 has it: installs on 2026-12-28 (Steve Studzinski, job #82), 2027-01-02 (Cate Costanza, #87) and 2027-01-09 (Scott Schroeder, #77), Jeremy Hale on all three; one repair, Lesia Wood on 2026-12-30 from 10 to 12 (appointment #87, drawer fronts and hinges), with no one else assigned.
- **Left out:** Kevin Gapst's job (#76) has Mike assigned but no install date yet (status `contracted`), so it is not on the list.

## 2026-12-18 — Steve Studzinski: install details to the crew
- **Asked (Michael):** the same as Cate Costanza's for Steve Studzinski's December 28 install: name, email, phone and address to Mike Cornwell and Jeremy Hale, and a note to be at the warehouse to load up that morning.
- **Sent** from hello@ with `tools/crm/mail.mjs new`, logged on job #82 (owner's suite closet, pantry and hall closet; install date 2026-12-28, Monday; Mike and Jeremy are its assigned crew): CRM message #2852. The address, 820 John Dale Dr, Mt. Juliet, TN 37122, is the job's `site_address`; the contact (#94) and lead (#95) hold it all in the street field, with no city, state or zip of their own.
- **Not stated:** no start time and no warehouse address (the CRM has neither). Materials are not marked received yet.

## 2026-12-18 — Cate Costanza: install details to the crew
- **Asked (Michael):** send Mike Cornwell and Jeremy Hale the details of Cate Costanza's January 2 install: the client's name, email, phone and address, and a note to be at the warehouse to load up that morning.
- **Sent** from hello@ with `tools/crm/mail.mjs new`, logged on job #87 (Walk-In Closet, Cate Costanza; install date 2027-01-02, Saturday; Mike and Jeremy are its assigned crew): CRM message #2849. The address, 250 Carrellton Drive, Gallatin, TN 37066, is on the contact (#100), the lead (#102) and the job.
- **Not stated:** no start time (the CRM has no time for the install) and no warehouse address. Materials were ordered 2026-11-30 (PO-00087) and are not marked received yet.

## 2026-12-18 — Scott Schroeder: install details to the crew, paint details to Nashville Paint Co
- **Asked (Michael):** send Mike Cornwell and Jeremy Hale the details of Scott Schroeder's January 9 install (the client's name, email, phone and address, and a note to be at the warehouse to load up that morning), and send the same details to Johnny Bowling at Nashville Paint Co for the paint on January 8.
- **Sent** from hello@ with `tools/crm/mail.mjs new`, logged on job #77 (Walk-In Closet, Scott Schroeder; install date 2027-01-09): CRM message #2847 to Mike Cornwell and Jeremy Hale (the job's assigned crew), which also tells them the painter comes on the 8th, and #2848 to Nashville Paint Co (nashpaintco@gmail.com), which asks Johnny to confirm the 8th. The address, 1260 Wentworth Dr, Gallatin, TN 37066, comes from lead #90 and the October consult; the contact and job rows have no address of their own.
- **Not stated:** no start time (the CRM has no time for the install) and no warehouse address. Scott's contract (C-2026-0035) is `custom_order`, walls as-is, so the paint is not in it. The job's `painter_booked_at` is still empty.

## 2026-12-18 — Steve Nickell and Blair Custom Interiors removed
- **Asked (Michael):** "remove Steve Nickell."
- **Done:** team member #12 deactivated through the CRM (the Team page's Deactivate; never a hard delete). He had no assignments, no bills, no job links and no CRM sign-in, so nothing else changed. His vendor entry (#14, made earlier today) was already gone when I went to delete it.
- **Not touched:** his contractor record in Gusto (`2e3b439e-…`). He stays there until someone dismisses him in Gusto.
- **Found:** between 15:11 and 15:19 UTC, while I was working, someone signed in to the CRM as hello@ deleted three vendors: #8 Shawn Furlong (Closet Parts, Sales Rep), #11 Noah Blair (Blair Custom Interiors, Installer) and #14 Steve Nickell. Vendor deletes are not in the activity log. Bill #7 ("Blair Custom Interiors", paid) has no vendor link now, which is what deleting its vendor does. Michael: "Leave them deleted", then "remove them as well": they stay deleted, and Blair Custom Interiors (team member #8, Installer) was deactivated on the team too, so the roster sync will not add it back. It had no assignments and no CRM sign-in. Shawn Furlong was never on the team. Blair Custom Interiors stays a business contractor in Gusto (`a3f0b778-…`), not touched.

## 2026-12-18 — Installers on the roster added to Vendors, automatically from now on
- **Asked (Michael):** "There are several installers that have been added but are not in the vendors list in the crm."
- **Found:** the team roster (`team_members`) and the Vendors address book (`vendors`) are separate tables, and nothing copies one into the other. Of the five installers on the roster, Mike Cornwell (vendor #1) and Blair Custom Interiors (vendor #11, Noah Blair) were in Vendors; Jeremy Hale, Alexander Paul Baker and Steve Nickell were not.
- **Done:** added them to Vendors with the role Installer, their roster email and phone, and a note of their team member number and Gusto contractor type: Jeremy Hale (vendor #12), Alexander Paul Baker (vendor #13, title "Installer & Sales Rep"), Steve Nickell (vendor #14). Data only, in the live D1; no code changed, no deploy.
- **Then automated (Michael: "Yes, automate it"):** adding someone on `/crm/team` whose role has "install" in it ("installer", "Lead Installer", "Installer & Sales Rep") adds them to Vendors too, with the role Installer, their roster role as the title, their email and phone, and the note "Added from the team roster (team member #N)". An edit that makes someone an installer, or puts an installer back on the team, does the same. `ensureInstallerVendor()` in `functions/_lib/team.js`, called from `POST /api/team` and `PATCH /api/team/[id]`, which now return `vendor_id`. The Team page's toast says so when a vendor is added. A vendor with the same email, name or company counts as already there, so nothing is duplicated and nothing on Vendors is overwritten. Deactivating someone leaves their vendor and its bills alone. Tested on SQLite (existing by email, new, repeat, sales rep, inactive). Deployed; a live save of Steve Nickell returned `vendor_id: null` and Vendors still lists five installers.
- **Still owed:** nothing.

## 2026-12-17 — Confirmations to everyone involved the moment it is scheduled
- **Asked (Michael):** "when scheduling a meeting, install or consult send a confirmation email to all parties involved." Then: "go ahead and send one to terry and shane for the 23rd."
- **Sent now:** the crew brief for Bijan Jabbari's in-home consultation, Wednesday 2026-12-23 at 10:00 am (appointment 85, 519 Rochester Close, Franklin), to Terry McCarthy (tmccarthy33@yahoo.com) and Shane Gillespie (shane@candmcabinets.com), through the CRM's "Send crew brief" action. Bijan had his confirmation when it was booked. The other visit that morning (Jonathan Mathews, Greenbrier, Riley's) was not touched.
- **Before:** a booking emailed only the customer, and only for a consultation or measure; the people assigned heard nothing until the day-before brief; a new install day emailed the crew nothing, and an install moved from the job page emailed no one.
- **Now** (`functions/_lib/schedule-confirm.js`; `docs/automations.md` → Confirmations the moment it is scheduled): a new appointment of any kind emails the customer (when it has one with an email) and everyone assigned, at once; a new time does the same, worded as a new time; people added later get it; a job's install day set or moved emails the client (not twice with the "Scheduled" stage email) and the job's crew. Never for time off, past dates or cancelled or completed events. The client's Schedule tab passes `notify: false` and keeps its own boxes. `setAssignees` now reports who was added; the crew brief can go to some of the crew while naming all of it. The CRM hints say who gets mail.
- Tested on the local CRM (fresh schema from the live D1): 12 cases, each sent to exactly who it should and nothing for time off, notes-only edits or `notify: false`. Deployed.

## 2026-12-17 — Facebook Page: Terry McCarthy invited with full control
- **Asked (Michael):** add Terry McCarthy as an admin on the National Closet Company Facebook Page.
- The Page belongs to the National Closet Company business portfolio (1316157209899051), so its access is managed in Meta Business Suite, not in the Page's settings. Business Suite → Settings → People → Invite people: tmccarthy33@yahoo.com, portfolio access **Basic** (Meta defaults to full portfolio control, which was turned off because only the Page was asked for), Facebook Page National Closet Company with **full access (everything)**. The Instagram account was not assigned. Meta's invitation email expires in 30 days.
- **Still to do (Terry):** accept the email invite to the portfolio; the Page access applies once he joins.

## 2026-12-16 — ChatGPT business profile: the domain claim record
- **Asked (Michael):** a phone photo of ChatGPT's "Verify that you control nationalclosetco.com" step, for the business profile.
- Added TXT `openai-business-claim.nationalclosetco.com` on the zone through the Cloudflare API, TTL 60. The photo leaves `0` (zero) and `O` unsure in `-0Urq…`, so both spellings went in as two records (the check takes the one that matches; the other is harmless). Both answer on 1.1.1.1 and 8.8.8.8. ChatGPT says the token expires 2026-12-17 10:30.
- **Still to do (Michael):** click "Verify domain" in ChatGPT. The records stay on the zone afterwards, as on our other claims (`~/fleet/docs/reference/chatgpt-business.md`).

## 2026-12-14 — Google Ads: the report's Plan carried out
- **Asked (Michael):** "fix all", on the 2026-12-14 report's recommendations.
- **NLC tracking (Plan item 1): it works, so NLC's zero is real.** The two NLC conversion actions (7929915505 form, 7929915508 phone) are enabled and primary, and their labels match the site's `main.js`. Auto-tagging is on. In the browser pane, a tap on the phone number of `/bathroom-vanities-nashville/` sent `en=conversion` with label `I7LFCPTQo8UdEIr5x6dF` to AW-18605014154; the form's conversion fires from `/thank-you/` the same way. The intake reached this CRM as brand NLC on 11-09, 11-17 and 11-25. NLC's own log for 12-04 to 12-13: 133 ad entries (101 phone and tablet), and no form, call or email event; NLC's `lead_drops` holds only the monitor's probes; Google shows 0 calls from 368 call-eligible impressions. About 45% of ad visits left within 10 seconds (vanities averaged 19 s, cabinetry 15 s, kitchens 89 s). No test lead was sent, since the pieces were each proven without one.
- **NLC's form now asks for two things:** name and phone required, email and "Which room?" optional, as this site's form has been since 11-11 (nashvilleluxuryclosets-site, deployed and checked live: a name and phone alone pass, no phone is still refused). NLC's `/api/lead` and `/api/intake/lead` here already took a name with a phone alone.
- **Speed is not the landing-page problem:** PageSpeed mobile scores 100 on the NLC vanity, kitchen and cabinetry pages and on `/custom-pantry-nashville`, `/custom-garage-storage-nashville` and `/free-design`, with LCP 0.9 to 1.9 s. The garage page already answers overhead storage ("What belongs on slatwall, and what goes overhead?"), so no page copy was rewritten.
- **Account (`scripts/ads-promote-2026-12-14.mjs`, validated, applied, read back):** "ceiling storage rack" (phrase) in Garage, Laundry & Wardrobes, "best pantry storage" (phrase) in Pantries, "design a space" (**exact**, not phrase as the Plan said: as a phrase it would buy every "design a space for …") in Affordable Closets. NCC now has 75 keywords. The Garage ad's "Garage Storage Installation" headline is replaced by "Ceiling Storage Racks" (the page says overhead racks run "up along the ceiling"); the ad goes back through review. The split holds: "storage rack" (phrase) and "design a space" (exact) added as NLC negatives (334 now), none blocking an NLC keyword.
- **Left as the Plan says:** NCC's budget ($100/day), the no-lead keywords (too few clicks), the ad schedule and the out-of-area clicks. The booked-consultation conversion stays primary: it is the deepest signal the account has and the one a later switch to conversion bidding needs, so leads are counted as distinct CRM people in the reports instead.
- **Owed:** NLC's budget call on 12-21 (Michael and Terry; the Plan's rule: still nothing after about 200 clicks with the shorter form → $50/day); the pantry search-terms review on 12-28 (idea and DIY wording); the close rate and average job value from Terry (`google.adsCloseRate`, `adsJobValue`).

## 2026-12-14 — Google Ads report, 30 days to 12-13 (account 1228610019)
- **Run:** `/ads-report nationalcloset --days 30`; report and PDF at `~/fleet/reports/ads/nationalcloset/2026-12-14.md` / `.pdf`, with the Plan appended.
- **Numbers:** since go-live 11-30, $2,489 spend, 503 clicks, 4 Google conversions at $622 (NCC Search $1,450 and 4; NLC Cabinets $1,040 and 0). The CRM shows 3 distinct ad leads (#114, #120, #121), since one person filled the form and booked, about $830 per real lead. No closed ad jobs yet; ROAS reads 0.00x on the $1 placeholder value.
- **Plan, owed:** test NLC's form and phone tracking end to end (both NLC conversions show zero) and decide its budget by 12-21; hold NCC's budget until cost per lead holds; fix cabinet landing pages before pausing keywords; add the 3 converting searches as phrase keywords; get the close rate and average job value from the client (`google.adsCloseRate`, `adsJobValue` are not set in `site.json`).
- Nothing changed in the account or the site.

## 2026-12-11 — Thumbtack profile completed and corrected
- **Asked (Michael):** "use chrome to complete and optimize our thumbtack profile"; mid-way: "no addresss".
- **Found:** profile 597793579896954891, 8 reviews (5.0), one service (closet and shelving installation), the business hidden until 12-12. Year founded read 2026, cash was listed as a payment, the eight FAQs were blank, the 14 photos had no captions and match nothing of ours.
- **Done, in Chrome on Michael's login:** year founded 2012 (`about.html`); street address left empty, the ZIP as it was (37205); cash unticked; a new introduction and all eight FAQ answers, written from the site and this manual (no prices, the 50/25/25 terms, no self-booking, the customer clears the space); eight real job photos uploaded and captioned (the Fraleys, Keith & Irena). The copy and the photo list are in `docs/thumbtack.md`.
- **Not touched:** lead prices, budget, the pause, the services list, the customer price (still blank), featured projects (each asks for a price).
- **Open (Michael's call):** remove the 14 older photos, which look like stock or generated pictures, not our jobs; the 12-10 review from "Kristin M." is Amber Fraley's Google review word for word under another name; add Cabinet installation and Closet remodel as services (more leads, more spend); credentials need the license number and an insurance certificate; the listed ZIP is Nashville 37205, not Gallatin; "5 employees" is unverified.

## 2026-12-08 — Jordan Delaney's proposal on 25/25/25/25 terms; a third payment plan in the CRM
- **Asked (Michael):** "Make the proposal for Jordan Delaney" with 25% due to lock in the price, 25% by January 1, 25% upon scheduling, 25% at completion.
- **The proposal:** PROP-2026-0063 on job #94 (lead #112, 119 Pima Trl, Lebanon; from ChatGPT 11-27, visit 12-01), the draft already made that evening: one option, "Multiple Spaces", $8,997, good through 12-11. Set to the new plan with the second payment due 2027-01-01: $2,249.25 at signing, by January 1, at scheduling and at completion. **Still a draft, not sent**; the view counters bumped by our check of the customer page were reset.
- **The plan (`quarters`):** the CRM knew only 50/25/25 and pay-in-full, and accepting a proposal makes the contract and its 50% deposit on its own, so the terms are built in rather than patched by hand. Payments picker on the proposal page (with the date), migration 0099 (`second_payment_due` on proposals and contracts), `_lib/payment-plan.js`; the contract's Payment Schedule reads four installments with the date; the deposit is 25%; paying it raises the dated 25% invoice; scheduling and final bill 25% each; the customer's proposal, contract, invoice page and receipt word it (`docs/crm.md` → Payment plans). Tested on a copy of the live schema: four invoices of $2,249.25 summing to $8,997, no duplicate on a re-run, 50/25/25 unchanged.
- **Fixed on the way:** pay-in-full contracts made from the live template kept the 50/25/25 wording (the swap matched only the code's fallback text); the section is now replaced by its heading.
- **Sent (Michael: "Yes, send it"):** 2026-12-08 20:59 CT through the CRM, From hello@ to Jordan.delaney@icloud.com, logged on the job; good through 11:59 pm CT 12-11.
- **Still open:** the contract says manufacturing begins after the 25% deposit; change it if materials should wait for the January payment.

## 2026-12-07 — Ads status read and 66 negatives across both campaigns (account 1228610019)
- **Asked (Michael):** "give us an update on google ads".
- **Health (API, 12-07 midday):** both campaigns enabled and serving, the 07:15 guard restored nothing, all 11 ads approved (Affordable Closets still Average, the rest Excellent). Both are still LEARNING: NCC's restarted on the 12-04 split (`LEARNING_COMPOSITION_CHANGE`), NLC's is new, so the 12-07 learning-ends read moves to about 12-11.
- **Since go-live (11-30 to 12-07 midday):** NCC Search 4,371 impressions, 186 clicks, $733.06, of it $268.53 in the now-paused Custom Cabinets; NLC Cabinets 1,125 / 33 / $288.42 (average click $8.74, NCC's $3.94). $1,021.48 in all; one ad lead, still Jacob Craft (#114, 12-02, form + booked consult); no ad calls counted; no NLC lead. NCC lost 40% of impressions to budget and 37% to rank; NLC 56% to rank, none to budget.
- **Search terms since 12-04:** NLC is buying research and off-target searches (ferguson nashville, "before and after", "inspo", renovation costs, european hinges, bathroom mirror, medicine cabinet, design your own house); NCC a few furniture and software ones (furniture companies, unfinished furniture stores, grabsketch, home by me, tool grid, pilaster system).
- **Negatives (Michael: "Yes, block them"), each checked against its campaign's keywords and a list of wanted searches with plurals folded, applied and read back:** NCC 36 (`scripts/ads-negatives-2026-12-07.mjs`): furniture, pottery barn, ballard designs, room store, harbor freight, prestige remodeling, the planning tools (grabsketch, home by me, floorplanner, room planner, room designer, space planner, design your own, house designs, interior design), chests of drawers, floating shelves, tool grid, pilaster, inset cabinets, movable, cabinet accessories, counter height, pots and pans, gray cabinets, storage unit, garage builder, murphy bed and a few exact one-offs; 362 campaign negatives now. Left alone: our own name, closet and shoe organizer searches, and "storage cabinet"/"storage rack", which would catch the garage keywords. NLC 30, recorded in `~/nashvilleluxuryclosets-site` (its `scripts/ads-negatives-2026-12-07.mjs`); 332 there now.
- **Owed:** the Affordable Closets ad rewrite; the learning-ends read about 12-11, with whether the new negatives cut the off-target clicks.

## 2026-12-07 — Proposal expiration: see it and change it in the CRM
- **Asked (Michael):** "I need to be able to see and adjust the expiration date of proposals."
- **What:** the CRM proposal page has an Expiration card: when it expires (Central, with "in 2 days" / "expired 3 days ago"), and a "Good through" date picker that saves the end of that day, Central. An expired proposal given a later date opens again for the customer; a draft can carry a date that the send keeps (or go back to the 2-day default); send and resend now keep a picked date while it is still ahead, where before every send stamped a fresh 2 days. The proposals list has an Expires column. Migration 0098 (`proposals.valid_until_set`) applied to the live D1. The customer page, the proposal email and the reminder no longer say "2 days"; they name the deadline ("good through Sunday, December 20" or "good until 2:15 pm on Wednesday, December 9"). A change sends no email; resend if the customer should hear about it.
- **Checked:** on the local D1 (`nationalcloset-local-crm`): changing a sent one, extending an expired one (status back to sent, the customer's link open again), clearing a sent one refused, the draft card and the list at 375px. Live: the API returns the new column.

## 2026-12-04 — NLC's cabinet campaign cut to Williamson County
- **Asked (Michael):** "NLCC should only advertise in Williamson county."
- **What:** "NLC Cabinets Search" (24596025074) now targets Williamson County alone; Davidson, Rutherford, Sumner and Wilson removed. "NCC Search Campaign" is unchanged (five counties, cabinets paused), so a cabinet search from those four counties now shows neither company's ad. Recorded in `docs/google-ads.md` and in nashvilleluxuryclosets-site.

## 2026-12-04 — Gusto year-end compliance check for Terry

- **Asked:** Terry, 2026-12-04, forwarding Gusto's "new tasks" mail: "Can you make sure that we are compliant with all legal and tax-related stuff?"
- **Found (Gusto connector, company af5d38c7…):** C-corp, approved, on Gusto's premium plan. One W-2 employee, Anthony Potts (terminated 11-16), paid in two payrolls (11-13 and 11-27), regular salary only. $14,110 in contractor pay through Gusto since November to six contractors. Two of Gusto's tasks are open: tax exemptions (due 12-28) and special compensation for W-2s (due 01-02). Alex Baker and Steve Nickell have not finished their Gusto invites, so there is no W-9 or tax ID for either, and neither has been paid. Gusto lists the company at College Grove and Lebanon, not 513 Red River Road.
- **Done, in Gusto as Michael (admin) through Claude in Chrome; the connector can't close tasks:** the exemptions task was marked done with none, the W-2 special compensation review was submitted with none (Anthony only, all blank), the December HR law update was marked reviewed (IRS IRIS: Gusto files our 1099s, so it doesn't apply), and the Mike Cornwell new-hire check-in was dismissed. Gusto now lists no tasks and the compliance page reads "All caught up". Tennessee's tax account setup is complete.
- **Terry:** a first reply (1a24210f55b409f2) listed steps for him. Michael: "don't ever ask him to do it", so a follow-up (1a24215f84755dc4) says it is all handled. Gusto work for NCC is ours from now on: report it done, never give Terry steps.
- **Still open (ours, not Terry's):** Alex Baker and Steve Nickell haven't finished their Gusto invites (no W-9), so don't pay either through Gusto until they do. Gusto's company locations (College Grove, Lebanon) don't match 513 Red River Road; Michael, 2026-12-04: "Leave it"; "513 address is just shipping address", so Gusto's address stays College Grove (noted in `CLAUDE.md`). Then: "no lebanon address, only college grove": the Lebanon location (1534 Olympic Ln, Anthony Potts's past work address, never the filing or mailing address) was deactivated in Gusto; College Grove is the only active location.

## 2026-12-04 — Invoices ask for bank transfer (ACH) first

- **Asked:** Michael, 2026-12-04: "can we set the invoice to ask for ACH as the preferred payment method?"
- **Found:** ACH (`us_bank_account`) was already on in the live Stripe account and listed first on `/invoice/`, so its tab already opened selected. Nothing on the page or in the email said it was preferred: the label read "Pay by bank transfer or card" and the email listed "card, bank transfer (ACH) or digital wallet". Of the last 34 Stripe payments, 20 were card, 9 ACH and 5 Link.
- **Done:** `invoice/index.html`: the label is now "Bank transfer (ACH) preferred", with a line under it asking the customer to pay by bank transfer when they can (bank sign-in, or routing and account number) and saying a card works too. `_lib/invoices.js`: the invoice email asks for bank transfer (ACH) first, says the button opens the invoice with it selected, then names card, wallet and check; the plain-text version says the same. Card, Link and check are unchanged, and no method pays more or less. The contract terms (`_lib/lifecycle.js`) were not changed. Checked in a test-mode Payment Element at 375px; built, deployed, and the live page carries the new label.

## 2026-12-04 — Scott Schroeder: the $500 paint option added to his job

- **Asked:** Michael, 2026-12-04: "Scott Schroeder wants to add the $500 paint option. Can you update his existing final balance."
- **Found:** job 77 (Walk-In Closet), contract C-2026-0035 signed 10-23 on Option 1 of PROP-2026-0059 at $2,715.00 (laundry $2,000 + pantry $715; its "Patch & Paint" line was $0). Option 2's wall finishing was the $500 line. Paid so far: the deposit INV-2026-0042, $1,539.50 by check #1095. No second or final invoice raised yet, no install date.
- **Done (live D1, one file):** a "Patch & Paint" line, Whole project, $500.00 added to the contract's lines; the contract total, Option 1's line and totals and the proposal's selected total all raised to $3,215.00; an `activity_log` row "contract-amended" on the job. The deposit stays as paid. Read back through the live CRM API: billing total $3,215.00, balance $1,675.50. The second payment and the final payment are figured from the total less what is invoiced, so each will now be $837.75 (before: $587.75 each). Scott was not emailed.
- **Note:** this is a one-off on Michael's say-so for a contract signed before the 11-18 no-painting call; the standing call is unchanged. The signed contract's scope text still says wall repair and painting are not included; it was not rewritten.

## 2026-12-04 — Google Ads: closets/cabinets split, $100/day each (account 1228610019)
- **Asked:** Terry: "Can we push Nashville Luxury Closets & Cabinets for the cabinet searches and NCC for closets/pantries/garages?" Michael: "do the split and set the budget to $100 per day for both. Make sure landers make sense."
- **NLC's campaign first, so cabinets never went dark:** two new NLC pages (kitchen cabinets, bathroom vanities) were built and deployed, then "NLC Cabinets Search" (24596025074) went live in this account at $100/day, five ad groups on five NLC pages (`~/nashvilleluxuryclosets-site/CHANGELOG.md`, same day).
- **Then this campaign (`scripts/ads-split-2026-12-04.mjs`, read back):** budget $130 → $100/day; the Custom Cabinets ad group and the "custom laundry room cabinets" keyword (Garage, Laundry & Wardrobes) paused; 32 cabinet phrase negatives (kitchen cabinets, vanity, built ins, media wall, custom cabinets, cabinet maker, mudroom, home office, bar cabinets, fireplace and the rest), none blocking an NCC keyword or a wanted closet/pantry/garage search; the "Custom Cabinets" sitelink and the "Custom Cabinets Too" callout unlinked. 326 negatives now. The script refused to run until NLC's campaign was live, and checked that each campaign's keywords are all blocked in the other.
- **Landers checked:** Closets → `/free-design`, Luxury → `/luxury-closets-nashville`, Affordable → `/custom-closet-cost-nashville`, Pantries → `/custom-pantry-nashville`, Garage & Wardrobes → `/custom-garage-storage-nashville` (it covers wardrobes): each answers with its own H1 and a form. The cost guide is the loosest fit for "affordable" searches and the Affordable Closets ad is the one rated Average; both are on the 12-07 list.
- **The guard** (`ads-guard.mjs`) now watches the NLC campaign too (`nlc`, found by name): $14 cap, Search only, auto-apply. First run clean.
- **Owed:** the NLC ads clear review; the 12-07 read (learning ends), now per campaign; the Affordable Closets ad; tell Terry it is done (no letter sent).

## 2026-12-04 — Ads check and 7 more negatives (account 1228610019)
- **Asked (Michael):** "check the google ads", then "Yes, add them" to the negatives.
- **Health (API, 12-04 early afternoon):** campaign 24585713194 enabled and serving, still LEARNING (Maximize Clicks, $14 cap, Search only, $130/day); the 07:15 guard restored nothing; old campaign paused. All six ads approved; ad strength Excellent except Affordable Closets (Average). Every click from the five target counties.
- **Since go-live:** 2,212 impressions, 94 clicks, $412.20 (12-01 $12.00, 12-02 $250.33, 12-03 $133.47, 12-04 $16.40 so far). Still one ad lead, Jacob Craft (#114); no ad calls counted. Custom Cabinets has $263.83 (64%); the 12-03 negatives went in at 15:00, so they are not yet tested. The closet groups are serving (14 clicks, about $59, no lead). 67% lost to budget on 12-03 is pacing while learning, not a budget limit.
- **Negatives added (7, `scripts/ads-negatives-2026-12-04.mjs`, checked against the 72 keywords and 57 wanted searches, read back):** phrase novasolo, spaceplanner, amish, electric, spice rack organizer, small cabinet, counter top. "g5193 rbms5lbw40zd" was already covered by the 12-03 phrase. Left alone: "glass cabinets kitchen" and "pantry kitchen shelves". 294 campaign negatives now.
- **Next:** around 12-07, when learning ends: whether Cabinets gets a lower ceiling or a campaign of its own, and a rewrite of the Affordable Closets ad.

## 2026-12-03 — CRM mail sends again: Cloudflare Email Sending when Gmail refuses, From hello@
- **Asked (Michael):** "fix emails from crm".
- **Cause, unchanged:** Google still refuses every Gmail API call for hello@ (21:45 UTC: "User-rate limit exceeded. Retry after 22:00"), and each call moves the time out again, so waiting it out from code doesn't work. See the entry below.
- **Done:** every CRM send now goes Gmail first and, when Gmail refuses, the same message goes through Cloudflare Email Sending (`sendEmail()` → `sendViaCloudflare()` in `functions/_lib/email.js`; the `nationalcloset-mail` Worker's new `single: true` mode: one message with to/cc/bcc, Reply-To, In-Reply-To/References and attachments). `nationalclosetco.com` was onboarded for Email Sending on the nwd account (id `836e80f8f0db40e5b4bb4e427ba36776`), which added only `cf-bounce.nationalclosetco.com` MX/SPF and the `cf-bounce._domainkey` DKIM; Google's MX, SPF, DKIM and the p=reject DMARC are untouched. So customer mail still leaves From hello@nationalclosetco.com and replies still land in hello@'s Gmail; staff alerts leave From crm@. Cloudflare refuses a Message-ID of ours and writes its own, so the CRM stores Cloudflare's (the row is updated) and a customer's reply threads onto the right lead. What this road lacks: no copy in hello@'s Sent folder. Worker and site deployed.
- **Proved:** two test mails from the CRM (`tools/crm/mail.mjs new`, messages #2593 and #2594) to michael@nashvilleswebdesign.com arrived in the inbox as Important, with DKIM (d=nationalclosetco.com, s=cf-bounce), SPF and DMARC all passing; #2594's stored Message-ID is the one Gmail received (#2593's corrected by hand).
- **Resent on Michael's word ("Yes, resend them"):** Helena Kirkendall's Dec 5 1:00 pm confirmation (#2597) and Riley's brief, through appointment 77's Send confirmation / Send team brief; Jacob Craft's reminder for his Dec 4 10:15 am consult (#2598) and its crew brief, by deleting the two failed `event_notices` rows (114, 115) so the cron's evening sweep sent them again. Kevin Gapst's expiry reminder went by itself on the cron (#2595). All through the new road. The Dec 9 confirmation (#2590) was not resent: that appointment is now a repair, which sends none.
- **Still owed:** what is holding hello@ at Google (2-step verification on hello@ opens the ncc-mail Cloud console's quota page); the inbound sync stays stopped until Gmail answers, so customer replies since 23:52 UTC Dec 2 are in hello@'s Gmail but not yet in the CRM.

## 2026-12-03 — Home hero: "& Cabinets." on one line, slogan and proof chips removed
- **Asked (Michael):** "make the & and Cabinets on the same line and resize to fit. Remove the closet freaks statement", then "remove these from the hero" (the four check-marked chips).
- **Done:** the hero's copy column is a CSS container, and the headline is capped at `17cqi` (`.hero h1.display`, both breakpoints) with `white-space: nowrap` on its last line, so "& Cabinets." always fits on one line. At 1024px, where it used to break, it is now 81px instead of 87px; at 375px and 1280px nothing changed (it already fit). "Custom Closets" can still wrap onto two lines where the column is narrow. The handwritten "We're Closet Freaks!" line and its `.hero__slogan` styles are gone, and so is `.hero__slogan` in the WebPage `speakable` selectors. The chips paragraph (free 3D design, one exact price, lifetime warranty, three payments) is removed from the home hero only; `.proof-chips` stays because the cabinet, luxury, garage and about pages still use it. Inline CSS re-synced with `stage4.py sync_inline_css()`. Checked at 375, 1024 and 1280; deployed and submitted. The "closet freaks" line in the story section and the truck photo are unchanged.

## 2026-12-03 — Text alerts: texts to the CallRail numbers reach hello@ and the lead
- **Asked (Michael):** "is texting turned on in call rail for national closet? … can we receive them?", then "Yes, add alerts".
- **Found:** texting is on for (615) 488-3575 and receives (Terry's test today), but no message flow forwarded anything and the CRM's webhook took calls only, so texts sat in CallRail's inbox. Two customer texts to (615) 857-5668 on Oct 22–23 (one cancelling a visit) were never seen there.
- **Done:** `functions/api/callrail-text.js`, CallRail's text-received and text-sent webhooks: every message stored in `texts` (migration 0097, applied), tied to the lead by number (a new number gets a lead in New, source "text"), and each text received mailed to hello@ with Terry copied, threaded per conversation with its last five messages. The lead's tab is now **Calls & texts**. CallRail integration 2720607 now posts `sms_received_webhook` and `sms_sent_webhook` to it. Tested locally with signed payloads (lead made once, repeat ignored, the tab shows them) and live with a signed probe (secret bound). Nothing texts anyone from the CRM.
- **Then (Michael): "set this up for all of our callrail accounts for nashvilles network, nwd, and lgdm", then "include nashville luxury closets".** Read every active company in Terry's CallRail account (74): all 47 network sites, NWD, LGDM, Gateway Sewer and Charlotte's Landscapers already had text webhooks (since 2026-11-02), every endpoint answers, and every number but Charlotte's has texting on. The network's databases hold 13 texts received since Nov 2, every one mailed; NWD and LGDM have had none, and signed probes are accepted on both. Nothing to change there. **Nashville Luxury Closets & Cabinets** ((615) 551-5868) had texting on and no webhook: made integration 2731528 (texts only) to this CRM's `/api/callrail-text` with its own key (Pages secret and `~/.env` `CALLRAIL_SIGNING_KEY_NLC`), and the handler now makes NLC-branded leads and `[NLC]` alerts from it. Deployed; an NLC-signed probe is accepted.
- **First real text (Michael, 21:28 UTC: "i texted 615-488-3575 and did not receive anything"):** it arrived, was stored and put on lead #115 (his cell's lead), but the alert failed with `rate_limited`: hello@'s Gmail block (entry below) takes crm@'s alerts with it, because they are sent through hello@. **Fixed with a second road:** the private Worker `nationalcloset-mail` (`workers/mail`, a copy of the estate's site-kit mail Worker, Cloudflare Email Sending from `website@leads.nashvilleswebdesign.com`), bound to the Pages project as `MAIL` (`wrangler.toml [[services]]`). `sendStaffAlert()` now tries Gmail first and, when Gmail refuses, sends the same alert through it (no attachments, no threading), so call, text, lead and every other staff alert reach hello@ and the cc while Gmail is down. Deployed; his text's alert resent by replaying CallRail's stored webhook (`notified` 1). No call alert had failed since Dec 2.
- **Texting turned on for the old number (615) 857-5668** (Michael: "Yes, turn it on"): v3 `PUT /trackers/TRK01a1598b8c95750fb93e519c5db8e758.json {sms_enabled: true}`, read back on; its calls still run the flow. Its texts come through the same webhook and alerts.
- **Still to do:** see the resent alert in hello@ (Gmail's API for hello@ is still blocked, so it can't be read from here). Texting is off on the old number (615) 857-5668 (`sms_enabled: false`), so it receives no texts now; turning it on is Michael's call.

## 2026-12-03 — Ads: campaign update, 82 negatives on the cabinet searches (account 1228610019)
- **Asked (Michael):** an update on the campaign, then "Yes, add them" to the cabinet negatives, then a draft update to Terry.
- **Where it stands (read from the API, 12-03 midday):** still LEARNING on Maximize Clicks, $130/day, $14 cap. Since go-live: 1,773 impressions, 73 clicks, $336.82. 12-02 spent $250.33 against the $130 budget (Google's up-to-2x daily overdelivery, evened out over the month). One real lead: Jacob Craft (lead #114, 12-02, garage ad → `/custom-garage-storage-nashville`, gclid saved, already at consult); Google's 2 conversions are his form and his booked consult. The three closet groups are now serving (Luxury 3 clicks, Affordable 5, Closets 1).
- **The problem found:** Custom Cabinets took $223.54 of the $337 (47 clicks), mostly on searches that aren't buyers: Spanish ("gabinetes de cocina", "diseño de islas para cocina", $32 though the campaign is English-only), countertops and islands, hardware, other makers and stores, research phrasing.
- **Negatives added (82, `scripts/ads-negatives-2026-12-03.mjs`, checked against the 72 keywords and 50 wanted searches, read back):** phrase gabinetes, cocina, islas, diseño, countertop(s), onyx, quartz(ite), formica, butcher block, hardware, knobs, handles, pulls, drawer slides, other makers and stores (kraftmaid, masterbrand, cabinets to go, cabinotch, tucks, walnut ridge, knox rail, gracie oaks, ashley, sprintz, homestyler, at home store, lighting store, craigslist), research and DIY phrasing (what color, type of, overlay, lipped, face frame, build, spacing, alternative to, refacing, restoration, 2026), base cabinet(s), fully assembled, decor/decorations, baker racks, chests, bedroom sets, buy, morristown; exact kitchen island and its variants, bathroom counter, retrofit pull-out drawer searches, kitchen, home, shelves and a few one-offs. 287 campaign negatives now.
- **Left alone on purpose:** "bathroom vanity" and "kitchen cabinets" (the new cabinet pages), "pull out pantry", coffee bar and bar cabinets, wardrobes, "ceiling storage rack", Hendersonville (in the area). "national closet company" was served by the Cabinets group ($5.53), a brand click.
- **Terry:** an update letter drafted to tmccarthy33@yahoo.com from michael@nashvilleswebdesign.com (Gmail draft r6760382396787236857), held for Michael to read and send.
- **Next:** re-check around 12-07 when learning ends; if Cabinets still takes most of the spend or the closet groups lag, give cabinets a lower ceiling or a campaign of its own.

## 2026-12-03 — CRM mail refused by Gmail all day; backoff added
- **Asked (Michael):** did Kevin Gapst's proposal go out (yes: PROP-2026-0055 re-sent Dec 2, 12:14 pm Central), then "look into" the failed mail that turned up.
- **What happened:** from 05:42 UTC (11:42 pm Central, Dec 2) Google refuses every Gmail API call for hello@ with "User-rate limit exceeded. Retry after <15 minutes on>", reads (the inbound sync) and sends alike. Nothing sent from the CRM on Dec 3: Jacob Craft's day-before reminder and its crew brief, Kevin Gapst's expiry reminder, three confirmations to Helena Kirkendall (hvladiss@) and her consult's brief to Riley. The inbound sync's cursor stands at 23:52 UTC Dec 2, so replies since then are not in the CRM yet; it catches up on its own once the block lifts. Google's status page shows no incident, the CRM sent about 10 mails a day all week, and no other project holds the service account.
- **Ruled out:** our own polling keeping the block alive. With the backoff live, the CRM made no Gmail call for 15 minutes and the next call (21:12 UTC) was still refused. The cause is outside this code (another app using hello@, or a Gmail sending limit on the mailbox) and needs the Workspace admin console or hello@'s inbox to see.
- **Also found:** crm@ cannot be impersonated (`google_token_failed: Client is unauthorized ...`), so every staff alert and crew brief has been falling back to hello@ (`_lib/email.js`); all CRM mail rides on the one mailbox.
- **Changed:** `_lib/gmail-backoff.js` (new): the first rate-limit refusal stores Google's retry time per mailbox (`email_sync_state` row `backoff:<user>`), and the send (`_lib/email.js`) and the sync (`_lib/email-sync.js`) skip that mailbox until then, failing at once with "Gmail is cooling down" and `error_code` `rate_limited`. The proposal expiry reminder takes its stamp back on a rate limit and goes on a later tick; its activity now says `expiry-reminder-failed` when it fails (it said sent). Visit reminders and appointment confirmations now log the error on a failed row (they logged none). Kevin's reminder stamp was cleared, so it goes by itself once Gmail answers (his proposal expires Dec 4, 12:14 pm Central). Deployed. `docs/automations.md` → Mail.
- **Admin console, checked the same afternoon (hello@ is the Workspace's super admin):** the Workspace has two users, hello@ and riley@; there is no crm@, which is why impersonating it fails. The Gmail log for the week is ordinary (32 CRM sends, about a dozen by hand, 85 received, nothing unusual near 11:42 pm Dec 2); connected apps are iOS and macOS Mail (since Nov 18), CallRail (basic info) and Chrome; the alert center has no sending-limit or suspension alert. Mail still arrives, Mac Mail reads it over IMAP, and Gmail on the web opens (it showed "Temporary Error (404)", code 6446, earlier in the afternoon). Only the API (the ncc-mail project's service account) is still refused (21:45 UTC). The Cloud console for project ncc-mail is closed to hello@ until 2-step verification is on (Google Cloud enforces it since 2026-10-20), so the project's Gmail quota page was not read.
- **Still owed:** find what is holding hello@ (admin console: the user's Gmail limits, third-party apps with access, the email log); then re-send Helena Kirkendall's Dec 5 confirmation and Riley's brief (appointment 77: Send confirmation / Send team brief). Her Dec 9 appointment (76) is now a repair, which sends no confirmation; ask whether it is meant. Make crm@ a real Workspace user (or fix its delegation) so staff mail stops sharing hello@'s limit.

## 2026-12-03 — Networx profile filled in
- **Asked (Michael):** fill out the profile at accounts.networx.com/profile (public page networx.com/c.national-closet-company). Done in his Chrome session; no repo files changed.
- **Filled, from `llms.txt` and `/about`:** main services (Custom Closets & Custom Cabinets), the company description, what sets us apart, best known for, the offer (free in-home design visit), social links (Facebook, Instagram, website, Business Profile), seven highlights (1 Year Guarantee and Workmanship Guarantee for the one-year install guarantee, Extended Warranty for the lifetime component warranty, Family-owned, Locally-owned, Free Consultation, Free In-home Estimate), the logo, a real walk-in as the background, and eight real job photos with captions (Fraley pantry and walk-in, the large walk-in, the 3D-design reach-in, the closet makeover, Keith and Irena's office wall). No prices, no financing, no awards (none to name).
- **Year founded 2020 → 2012** (Michael: "Yes, set 2012"), to match the site's "family-owned since 2012"; the public page now reads 15 years in business.
- **Still to settle:** Networx lists the address as College Grove, TN 37046. It can't be edited on the profile or in Settings, so Networx support has to change it to 513 Red River Road, Gallatin, TN 37066.

## 2026-12-02 — From an outside AI visibility report: review count, hours, service schema
- **Asked (Michael):** is the "AI Search Visibility Report" (outside vendor, Semrush-based, 36 answers from ChatGPT, Gemini and Google AI Mode) legit, and what can we improve; then "fix and deploy".
- **The report:** accurate on the whole. The site is strong for AI (cost questions, the California Closets comparison, #1 for Hendersonville/Gallatin in all three engines); the gap is outside proof: 7 Google reviews against 41–586 for the companies AI lists first, and no Franklin/Brentwood or cabinet answers. Two of its recommendations are against standing calls and were not taken: publish price ranges (no prices on the site, 2026-11-08) and ask for reviews by text from the CRM (no SMS). Its "make sure 615-857-5668 forwards" was already true (both numbers on the same flow since 11-16); the Business Profile shows only 615-488-3575, so ChatGPT's old number comes from print or a directory.
- **Business Profile category stays "Cabinet store"** (Michael: changing it means going through verification again). "Cabinet maker" is already a secondary category.
- **Fixed:**
  - Review count 6 → 7 everywhere it is printed (18 places on the pages, `/reviews` copy, `llms.txt`, `site.json`), checked against the Business Profile (SerpApi, 5.0 from 7).
  - Hours → Monday–Friday 8–5 (Michael), to match the phones since 12-01: the footer on 78 pages, the LocalBusiness `openingHoursSpecification` on the home page and in `tools/site-build/sections/head.html`, and the office hours in the Gallatin and La Vergne copy. Saturday is gone.
  - The home page's Service catalog now links each service to its own page: kitchen cabinets, bathroom vanities and a new "Built-Ins & Media Walls" entry to today's three cabinet pages; home office and media centers to built-ins; pantry and garage/laundry to theirs.
- **Checked:** `site-kit check` clean (the image-repeat and two orphan-image notices were there before); home JSON-LD parses; at 375px no overflow on the home and Gallatin pages. Deployed, live `llms.txt` reads 7, submitted (16 URLs to IndexNow, sitemap to Search Console and Bing).
- **The phone agent's hours, the same day (Michael: "Yes, update it"):** `callrail/voice-assist.json → business_profile.business_hours` is now weekdays 8:00 AM–5:00 PM, Saturday removed, and it was written into CallRail through the web app's `business_profile/ai_details/940760506` PUT in Chrome (the session had lapsed; Michael signed in again). Read back: the new hours, and every other profile field byte-identical. The flow's Schedule step was already Mon–Fri 8–5 (12-01), so the agent's stated hours and when it answers now agree.
- **Still owed:**
  - The Business Profile's hours read 9 am–8 pm Monday–Saturday and 1–6 pm Sunday. Michael or the zorvalabs@ owner login changes them to Monday–Friday 8–5 (hours, unlike the category, don't need verification again).
  - Reviews are the report's first lever: the crew asks on install day from their own phones with nationalclosetco.com/review, on top of the CRM's email request.

## 2026-12-02 — Steve Nickell added as an installer, in the CRM and Gusto
- **Asked (Michael):** "add Steve Nickell as an installer +1 (313) 693-2312 stevienickell@gmail.com in the crm and in gusto".
- **CRM:** team member #12 "Steve Nickell", role Installer, stevienickell@gmail.com, 313-693-2312, with its activity-log entry, linked to his Gusto uuid so crew pay can go on a job for him. No CRM sign-in was made (as with Jeremy Hale); his calendar link is made the first time it is opened on `/crm/team`.
- **Gusto:** checked first: no contractor named Nickell. The connector still can't add people: `manage_company_members` answered "requires additional permissions" even with today's reconnected token (`contractors:write` is granted; adding a person needs more). Added on gusto.com in Michael's Chrome after he signed in: Contractor (Individual), Steve Nickell, start 2026-12-02, department Installation, job title Installer, no hourly rate (flat payments per job), no contractor agreement, W-9 requested, no 30/60/90 check-ins. uuid `2e3b439e-aba4-43c6-8c68-65c509bb24b4`. The self-onboarding invite went to stevienickell@gmail.com. Until he enters his W-9, address and bank, Gusto can pay him only by check.
- **Still owed:** Steve finishes onboarding in Gusto. His legal first name went in as "Steve", as given; if it is Steven, correct it in Gusto before his 1099. Gusto's checklist also shows "Add Steve's work email", which doesn't apply (he has none).

## 2026-12-02 — Three cabinet service pages: kitchen cabinets, bathroom vanities, built-ins
- **Asked (Michael):** build the separate cabinetry pages the conversion audit recommended (kitchen, vanities, built-ins and media walls, laundry/mudroom, home office, bars and hutches), each with its own Keyword Planner target, from real facts only.
- **The facts check first:** the CRM showed one finished cabinet-type job ever, Keith & Irena's office storage wall (job 22). No kitchen, vanity, media wall, bar or hutch has ever been sold. Of about 65 leads, 8 asked for something cabinet-like: 4 home offices, 2 media walls or built-ins, 1 "custom cabinets", 1 pair of garage cabinets. The cabinet copy from September rested on the parent company, which came off the site on 10-01. So the questions went to Michael first.
- **Michael's answers (2026-12-02), now the source for every cabinet claim:**
  - "We build them with an internal team of professional cabinet and closet builders."
  - Every construction: "solid wood, frameless, face frame, melamine. All types."
  - "2 to 4 weeks is most common, but during busy times can be longer."
  - "We are licensed and insured, that's all to mention."
  - Kitchens: "we do it all" (the old cabinets and countertops out, the new ones in). On countertops: "We work with a countertop company, but we still do it all. Do not mention specifics." So the pages say the countertops are part of the job and name no partner, stone or process.
  - Vanities: yes.
  - Media walls: "No electrical."
  - Past cabinet jobs to show: skipped, so the only real job on the pages is Keith & Irena's wall.
- **The set, by Keyword Planner demand in Nashville:**
  - `/custom-kitchen-cabinets-nashville`: "custom kitchen cabinets nashville" 90/mo (210 in the last three months), "kitchen cabinets nashville" 70.
  - `/custom-bathroom-vanities-nashville`: "bathroom vanity nashville" 40.
  - `/custom-built-ins-nashville`: built-ins, media walls, home offices, dry bars and dining hutches together, because each of those is 10–20 a month on its own.
- **Not built, and why:**
  - Laundry and mudroom stay on `/custom-garage-storage-nashville`, which already targets "laundry room cabinets" and is that ad group's landing page.
  - "dry bar nashville" (880) is the blow-dry salon and "hutch" (260) is furniture shopping, so neither gets a page.
- **How the pages are built:** `tools/site-build/stage8_cabinet_pages.py`, on the stage6 pattern with stage7's form-on-top hero.
  - The form is preselected to Kitchen Cabinets, Bathroom Vanity or Media / Wall Unit; the space vocabulary is unchanged.
  - Each page has a TL;DR in `tldr.json`, question headings, its own FAQ of 6–7 from `site-kit faq --topic` research, breadcrumbs through Custom Cabinets, Service, BreadcrumbList and WebPage schema, and an OG card (cropped from `cab-kitchen-run`, `cab-vanity` and `cab-media`, and added to `convert.mjs`).
  - The `cab-*` pictures are captioned as design ideas. The vanity and kitchen pages say plainly what we don't do: wall repair, painting and electrical. The built-ins page says the TV mount and wiring are for the homeowner's electrician.
- **Linked in:**
  - The hub's room list now links all three pages, laundry links to the garage page, and the home office line links Keith & Irena's story. The hub also names the construction types, and its timing FAQ now gives the 2–4 weeks.
  - The home page's Home Offices and Media & Wall Units tiles go to the built-ins page.
  - The footer's Services column, sitewide through the stage4 sweep (78 pages), adds Kitchen Cabinets and Bathroom Vanities, and Home Offices goes to the built-ins page.
  - The three pages are in `sitemap.xml` and `llms.txt`, which also gained the timing, licensed and insured, and no wall repair, paint or electrical.
- **Checked:** `site-kit check` (no failures; one duplicate FAQ question with the Keith & Irena post was reworded), `chunks.mjs` clean, no prices in `dist/` outside the usual pages. In the browser pane at 375px: no overflow, the form on the first screen, every tap 44px or more. Also checked at 1280px.
- **Deployed:** `site-kit submit` sent 5 URLs (IndexNow 200, Search Console and Bing).
- **Still owed:**
  - Photos of a real NCC kitchen, vanity or built-in when one is done: they replace the design-idea pictures.
  - The form card on every landing page still reads "Book your free in-home design". Its button says Request, but the card title was left as it is sitewide.

## 2026-12-02 — Conversion pass from an outside audit (home hero, services-first nav, "Request" buttons)
- **Asked (Michael):** "make recommended changes to the website to help with conversions" from a ChatGPT conversion audit of the site (shared link; 20 recommendations, scored 66/100). Done where it fits the standing calls; the rest is listed below with the reason.
- **Home hero:** the headline is now "Custom Closets & Cabinets." (was "Custom Closets Made Affordable."), so a cabinet or pantry shopper sees their project in the first line; "Saving marriages one closet at a time" is off the hero (the "We're Closet Freaks!" slogan stays). The lead names the range first and the value second: designed free in your home, built to the inch, our own crew, "for well under what the national franchises charge". The CTA is still above the fold on a 375px phone (bottom at 565px).
- **Services straight under the hero:** the "What we build" section moved from below the reviews to right after the hero (order now hero → services → before/after → reviews → …), with the tiles first and the wall-mounted/floor-based choice after them. Six tiles that went straight to the form now go to a page about them: walk-in and reach-in → `/custom-closets-nashville`, home offices and media walls → `/custom-cabinets-nashville`, garage and laundry/mudroom → `/custom-garage-storage-nashville`. A line under the tiles tells a multi-room customer to pick "Multiple Spaces" and have the rooms planned at one visit.
- **Nav, sitewide (stage4 chrome sweep, 72 pages):** Closets, Cabinets, Pantries, Garage, Our Work, Pricing, Reviews, About. Gallery and Closet Cases moved to the drawer (and Closet Cases stays in the footer). The footer's walk-in, reach-in and garage links go to their pages instead of `/#services`. Fits on one line at 1100px.
- **"Request", not "Book" (sitewide):** "Book my free design visit" → "Request my free design visit" (223 buttons), "Book a free design visit" → "Request a free design visit" (146), the mobile bar's "✨ Book a visit" → "✨ Free design" (73). The audit's point: the buttons promised an appointment and the form is a callback request; with no self-booking the button now says what happens.
- **Payments as a picture:** the home pricing section shows the 50/25/25 as a bar with the three moments (sign, materials arrive, install day) above the existing sentence. No financing copy.
- **Closing band:** "Let's design your dream space — free." (was "dream closet"), and its paragraph says what happens after the form (a designer texts within one business day) and names the lifetime warranty next to the form.
- CSS `.pay3`, `.svc-multi` in `css/styles.css` (inline copy re-synced); cache pin ncc136. Built, checked at 375 and 1100 in the browser pane, deployed, `site-kit submit` (60 changed URLs to IndexNow, Search Console, Bing).
- **Not done, and why:**
  - Self-scheduling ("Schedule My Design" with a calendar): no self-booking (Michael, 2026-09-29).
  - Project price examples, Essential/Signature/Luxury tiers with prices, a cost estimator: no prices on the public site (Michael, 2026-11-08).
  - Third-party financing: no financing copy.
  - Automated SMS follow-up through GoHighLevel: no SMS from the CRM (the owner declined Twilio).
  - Required project type, an email or ZIP field: the form stays name and phone (Michael, 2026-11-11).
  - Moving the pantry page's TL;DR down: the TL;DR under the title is the estate standard (2026-11-08); the pantry page already opens with its form since 2026-11-30.
  - Already in place: the sticky mobile call/design bar, lead source on every lead, review requests after install, ad groups sent to their own landing pages.
  - Needs the owner's facts first: introducing the designers and installers, insurance, where the products are made, video testimonials, more real project case studies (especially cabinets), a materials and finishes showcase from the real samples.
- **Still open (a choice for Michael):** the audit's new cabinetry pages (kitchen cabinets, vanities, built-ins and media walls, laundry/mudroom, home office, bars) — each needs its own facts and real photos before it can be written; and a review push, since six Google reviews is the thinnest proof on the page.

## 2026-12-02 — Ads health check and first search-terms review (account 1228610019)
- **Asked (Michael):** health check and search-terms review to adjust negative keywords.
- **Health:** campaign 24585713194 enabled, Maximize Clicks with the $14 cap, Search only, no auto-apply; the guard restored nothing. Report `~/fleet/reports/ads/nationalcloset/2026-12-02.md`: one day of data (Dec 1), 48 impressions, 3 clicks, $12.00, 0 leads, all three clicks on Pantries and sent to `/custom-pantry-nashville`. Three ad groups (Luxury Closets, Affordable Closets, Closets) had no impressions yet; 63.7% of eligible searches lost to budget at $130/day is an early-ramp reading, re-check in a week. One click came from Woodbury (Cannon County), outside the targets, about $4.
- **Search terms:** 45 distinct searches, none converting, no waste to the report's threshold. Cost went to "high cabinet pull down shelf" ($6.76) and "cabinet styles" ($5.76).
- **Negatives added (21, `scripts/ads-negatives-2026-12-02.mjs`, which refuses any that would block a keyword or a wanted search):** phrase walzcraft, kabinart, procraft, woodstone, kino (other cabinet makers), hoosier, steel, pull down, zeukmxoo, geitin; exact cabinets empire, cabinets by design, old country cabinets, cabinet styles, kitchen organizers and five retrofit pull-out shelf searches. 205 campaign negatives now.
- **Left alone on purpose:** "kitchen cabinets", "pantry cabinet" and the pull-out pantry searches (our keywords); "pull out larder drawers" ($1.80) is a watch item. Re-run `terms nationalcloset` in about two weeks, when there are clicks to judge.
- **Owed:** the report's PDF/Plan was not written (one day of data); do it with the first full week.
- **Why Closets, Affordable Closets and Luxury Closets showed nothing (checked the same day, Michael: "check them"):** nothing is broken. All six ads are approved and reviewed (the closet ads Excellent), all 72 keywords eligible, no campaign negative blocks a keyword, no shared negative list, no account exclusion but parked domains; BCI's 3903807644 is paused with 0 impressions in 7 days and NLC has no Ads account, so no sister ad takes the auction. The closet groups do enter auctions (under 10% impression share on 12-01) and lose them mostly to Google's pacing, reported as "lost to budget" (campaign 66% on 12-01) while spending $12 of $130, plus 12–33% to rank. The campaign is LEARNING on Maximize Clicks, which buys the cheapest clicks first (pantry $4, cabinets) and holds back from the dearer closet auctions; 12-01 went dark 13:00–17:00. Luxury Closets began to show on 12-02 (6 impressions, "walk in closet with island"). Decision: wait for learning to end (about 12-07); if the three closet groups are still near zero then, give closets a budget of their own (a closets campaign) or move to manual bids per ad group. Raising the $130 budget or the $14 cap will not fix it: neither is binding.

## 2026-12-02 — Riley sent instructions for sending a proposal
- **Asked (Michael):** "send Riley an email with instructions on how to send a proposal to a client."
- **Sent** from hello@ through `tools/crm/mail.mjs new` to riley@nationalclosetco.com, subject "How to send a proposal from the CRM", signed Michael (CRM message #2576). It covers signing in and seeing only his own leads and jobs, adding the client's email (the site form doesn't ask for one), starting a proposal from the lead ("+ Send proposal") or the job ("+ Proposal"), the intro, job notes, line items and discount, one option and walls as-is, no wall repair, painting or financing, 50/25/25 or Pay in full, "Save & Send to customer" or "Save & open for customer" on a tablet, the two-day validity, what happens on acceptance (contract, 50% deposit, card, bank or check), customer comments, and "Edit proposal" to change and resend.
- **Not in it:** drawings. The proposal page has no upload for them today, though the job page said "Add them on the proposal".
- **Then (Michael: "remove the mention of drawings"):** the job page's "Job drawings" card shows only on a job that has drawing files, the way the installer's page already did. The empty "No drawings attached. Add them on the proposal." line is gone. Jobs 22, 26 and 27 keep their 4 files and the customer's initials. Checked locally: job 22 still shows its drawings, and job 60 has no mention of drawings.

## 2026-12-02 — Sales logins see only their own leads and jobs
- **Asked (Michael):** could Riley Woodhouse create proposals and send them to the clients he is assigned to? He could, but a sales login saw and could send on every lead and job in the CRM. Michael: "limit them".
- **Done:** a sales login (Riley, Alexander Paul Baker, Shane Gillespie) now reaches only its own book: the visits it is on, those visits' leads and jobs, the jobs it is assigned to, every job from one of its leads, their clients, and everything under those jobs (proposals, contracts, invoices, estimates, drawings, mail, history). The check is in one place, `requireAuth` → `_lib/roles.js` `salesCanReach`, which tests every record a request names (path, query, JSON body) and answers 404 "This isn't assigned to you…", shown as a toast. The lists filter the same way: leads, clients, jobs, proposals, contracts, invoices, estimates, calls, the calendar, search, the dashboard and the activity page. A lead a rep adds, a job a rep creates, and a visit a rep books with nobody on it are assigned to that rep. Admin and installer logins are unchanged. `crm-app.js` is now `?v=ncc127`.
- **Tested** on a local copy of the live CRM: Riley sees 6 leads, 6 jobs and 1 proposal of 65, 64 and 27; 22 record checks pass (his own proposal opens and sends, another rep's proposal, job, lead, mail, history and worksheet answer 404, a proposal on someone else's job is refused, a lead he adds stays his). The admin lists return the same as before. Live after deploy: admin jobs, leads, dashboard, proposals and activity all answer 200.
- **What it means day to day:** a new lead from the site is in no rep's book until an admin assigns someone to its visit or job. Alexander has no visit or job assigned yet, so he sees nothing until he gets one. Shane has 1 lead and 3 visits.
- **Found and fixed the same day (Michael: "fix it"):** adding a lead by hand in the CRM (`POST /api/leads`, the New lead dialog) failed with a 500 unless both email and phone were filled in, because the `leads` table has both as NOT NULL and the endpoint sent a blank as null. The bug was already there and hit admins too. Now name and phone are required, the same as the site's form (the dialog and the API say "Phone is required"), and a blank email is saved as `""`, as `/api/contact` does. Tested locally with name and phone only, with all three, and with no phone (refused). `crm-app.js` is now `?v=ncc128`. The CSV import already saved blanks as `""`.

## 2026-12-02 — Gusto connector reconnected with payment access
- **Asked (Michael):** he changed the Gusto connector's permissions and asked whether it can do everything now.
- **Checked:** the first test still had the old token, with no contractor-payment permission, and `get_contractor_payment_draft` was refused. After Michael reconnected, the token carries `contractor_payments:write` and the draft read works on `af5d38c7-…`. Contractor payment drafts can be prepared from here again with `pay_contractors` (`docs/crm.md` → Crew pay and Gusto). A person still submits every payment in Gusto.
- **Gusto's state:** no open draft. The two payments from today's entries below were submitted, both by direct deposit dated 12-02 and both Unfunded at the time of the check: RAWDAWGS LLC $1,500 wages, and Michael Blair $743.48 in reimbursements ($696.50 + $46.98). The daily `ncc-gusto-sync` marks bills #21, #22 and #23 paid once Gusto funds them.
- **Docs (Michael: "update the gusto docs to say the connector has pay access"):** `docs/crm.md` → Crew pay and Gusto now says the connector has pay access, what to do if it is refused again, and how a payment is prepared (check the open draft first, wages as a flat amount, reimbursements as reimbursement, ask for the payday). `CLAUDE.md` says the same in one line.
- **CRM expenses (Michael: "update crm expenses"):** ran the Gusto sync by hand (`gusto.mjs ingest`): 7 contractors, 14 contractor payments, 2 payrolls, no to-dos. Nothing closed yet. Both of today's payments are Unfunded, and the sync closes bills only once Gusto funds them, so bills #21 ($1,500, Riley) and #22 + #23 ($743.48, Michael Blair) stay "Ready to submit in Gusto" until then. The next daily `ncc-gusto-sync` after funding closes all three (checked: the $1,500 matches #21, and the $743.48 matches #22 + #23 together).
- **Paid (Michael: "they were paid instantly through gusto"):** the three bills are marked paid on 12-02, by Gusto direct deposit, though Gusto's API still read Unfunded: #21 ($1,500, ref the Riley payment `69bf839c-…`), and #22 ($696.50) + #23 ($46.98) (refs `7b10e278-…#1`/`#2`, the Michael Blair payment). Each is closed the way the sync closes one: an `expense_payments` row, `gusto_ref`, and `gusto_payments.expense_id` set. So when Gusto turns the payments Funded, `ncc-gusto-sync` skips them rather than adding a second paid bill. The 1099 year-to-date figure on `/crm/payouts` counts only Funded payments, so it picks these up at that sync.
- **Still owed:** nothing.

## 2026-12-02 — Riley Woodhouse: one-time November salary, $1,500
- **Asked (Michael):** "pay Riley Woodhouse $1500 labeled one-time salary for November in both the crm and in gusto."
- **CRM:** bill #21, Riley Woodhouse (team member #6), $1,500.00, category Contractor pay, no job, "One-time salary — November 2026" (`source='crew_pay'`, written straight into the D1 like the 11-24 reimbursement, because `/api/payouts` needs a job). It is separate from his commission under the Rawdogs, LLC agreement. Marked prepared (`gusto.mjs mark-prepared 21`); the daily sync closes it when Gusto funds the payment (same contractor and amount).
- **Gusto:** the connector's `pay_contractors` and `get_contractor_payment_draft` returned "requires additional permissions" (the connector needs reconnecting; reads still work), so the payment was entered on gusto.com through Chrome as hello@: Pay → Pay US contractors, RAWDAWGS LLC, flat $1,500.00, note "One-time salary - November 2026", direct deposit, next-day speed, withdrawal Wed Dec 2 from Firstbank …8451, payday Thu Dec 3. Left at Review and submit for Michael to click Submit payments.
- **Still owed:** Michael submits it in Gusto; reconnect the Gusto connector with payment permissions so drafts can be prepared from here again.

## 2026-12-02 — Reimbursements to Michael Blair: warehouse $696.50 and van fuel $46.98
- **Asked (Michael):** "pay Michael Blair $696.50 for warehouse reimbursement and 46.98 for van fuel reimbursement in CRM and in Gusto. soonest payout"
- **Checked first:** Gusto's 2026 payments to Michael Blair since 11-25 are only the $6,250 monthly (12-01) and the $108 reimbursement (11-25), so neither amount had been paid before.
- **CRM:** bill #22, warehouse reimbursement, $696.50, and bill #23, van fuel reimbursement, $46.98. Both are for Michael Blair (team member #1), category Reimbursement, no job, dated 12-02, status unpaid, written straight into the D1 the way bill #8 was. Both are marked prepared (`gusto.mjs mark-prepared`). The daily sync closes them together when the $743.48 is funded.
- **Gusto (gusto.com in Michael's Chrome):** the Gusto connector refused both `get_contractor_payment_draft` and `pay_contractors` ("requires additional permissions"; it needs reconnecting with pay access). Gusto already held the company's one open draft: RAWDAWGS LLC $1,500, "One-time salary - November 2026" (bill #21), payday Thu 12-03. Michael Blair's row went into that same draft: Reimbursements $743.48, nothing under wages, note "Reimbursement - warehouse $696.50 + van fuel $46.98", direct deposit. The review shows $2,243.48 from Firstbank checking (…8451), withdrawal Wed 12-02 and payday Thu 12-03 (next day, the default speed). Gusto also offers Same day (by 5 pm if submitted by 11 am PST) and Instant; that choice applies to the whole batch. Stopped at review, **not submitted**: Michael submits it in Gusto.

## 2026-12-01 — Riley Woodhouse's pay note: the Rawdogs, LLC sales agreement
- **Asked (Michael):** "This is the pay scale for Riley Woodhouse. Make a note of it in the crm", with the Independent Contractor Sales Representative Agreement between National Closet Company Inc. and Rawdogs, LLC (Riley's company), effective 2026-11-30. The copy sent was unsigned.
- **Done:** team member #6 Riley Woodhouse's pay note, written through `PATCH /api/team/6` as hello@ (so it logged itself), summarizes the agreement. Commission only, paid to Rawdogs, LLC. **NCC:** 12% when the sale price is more than 3.0× the cost of goods, 10% at 3.0× or below, on the whole net amount collected. Install labor is left out of the cost of goods. It is paid as each installment clears. **NLC:** 20% of positive job margin before commission, paid after completion. It counts only sales he closes himself. Shared commission needs a written agreement first. Commission is paid by the 15th of the following month with a statement per job. Read back from the admin roster. Nothing calculates pay from the note.
- **Not done:** the agreement itself isn't stored anywhere in the CRM (not asked). No crew pay entries and nothing in Gusto.

## 2026-12-01 — Phones: open hours Monday–Friday 8–5 Central on both numbers
- **Asked (Michael):** both National Closet Company numbers ring only his cell, 629-298-8241, Monday–Friday 8:00 am–5:00 pm Central, and take a message at every other time, ringing no one.
- **Found:** (615) 488-3575 and (615) 857-5668 both run the flow "Nashville Home Pros Magazine Default Call Flow" (`8cc975a5-…`). Its dial step rings only the saved contact "Michael Blair" (`dest:29025`, +1 629-298-8241) for 20 s, then Voice Assist. Outside open hours it goes straight to Voice Assist, which rings no one. That was all right already. The Schedule step "Open" (`200206476`) was wrong: weekdays 8:00–6:00 **and Saturday 9:00–4:00**, left over from the November menu.
- **Done:** signed in to CallRail as Terry in Chrome, the flow body was read and `PUT` back with only that step's times changed, to `weekdays 0800–1700`. Saturday was removed. The schedule runs on the company's time zone, "Central Time (US & Canada)".
- **Checked:** the web app reads back one changed step and the name, recording and first step as before. v3 reads both trackers active on the flow, with the same Schedule step, after-hours → Voice Assist (`385301689`), and the dial `dest:29025`, 20 s → Voice Assist (`985860633`). There is no other dial step.
- **Left alone:** the "Voice Assist Fallback" tracker (615) 469-2734. v3 now answers 404 for its id and finds no tracker with that number, so it may be gone or hidden from v3. Not checked further.
- **Not changed (Michael's call):** the hours Voice Assist states for the business (`callrail/voice-assist.json → business_profile.business_hours`), the site's `openingHoursSpecification` and the Business Profile still say weekdays 8–6 and Saturday 9–4. Those are the company's stated hours, not phone routing. Change them only if the business hours changed too.
- No test call placed (only on Michael's say-so). No site deploy: nothing public changed. `CLAUDE.md` and `docs/crm.md` → Phone calls updated.

## 2026-12-01 — `/crm/traffic`: the Google Ads tab on the new account
- **Asked (Michael):** "connect the google ads account to the google ads on the traffic page".
- **Found:** the nightly ads-report sync (`com.zorvalabs.ads-sync`, 06:45 CT) already read `google.adsCustomerId` = 1228610019 this morning, but it only replaces its 35-day window, so the tab showed the new account's name over the old account 8968122786's Aug–Sep history ($2,397.51, "to 15 Sep"). `google.adsManagedSince` was never set.
- **Done:**
  - `site.json → google.adsManagedSince` = 2026-11-30 (the tab's "managed since").
  - The old account's rows cleared from the `ads_*` tables and the tab re-synced: it now shows 1228610019 only, campaign 24585713194 "NCC Search Campaign" ($130/day, Maximize clicks), three primary goals. No spend through 11-30. Today it has served 5 impressions and no clicks; that shows tomorrow after the 06:45 sync. The edge side shows one Google Ads visit (11-30, `/custom-pantry-nashville`).
  - The sync itself (`~/fleet` 5f646d7): a site whose `adsCustomerId` changes now starts its `ads_*` tables clean on the next run.
  - `docs/traffic.md` updated (it still said the campaign was paused).
- No site deploy: nothing public changed.

## 2026-11-30 — Gusto: Alexander Baker reminded; the CRM's Gusto to-dos cleared
- **Asked (Michael):** "send alexander baker his gusto onboarding reminder and clear out the gusto todos in the crm".
- **Done:**
  - **Alexander Baker:** Gusto → People → Onboarding → Send reminder. Gusto confirmed "Invitation resent to Alexander" (to alexbaker.tx@gmail.com). He was at 33%: no SSN, address or bank account yet.
  - **CRM:** Gusto's list was down to the stale "Run payroll" (the empty Dec 11 payroll left from the hidden pay schedule). `tools/crm/gusto.mjs ingest` now leaves the `run_payroll` category out, so the daily `ncc-gusto-sync` won't bring it back. Re-ingested Gusto's current list: `gusto_tasks` holds 0, so `/crm/payouts` and the dashboard card show no Gusto to-dos.

## 2026-11-30 — Gusto: the to-do list cleared for a contractor-only company
- **Asked (Michael):** take care of Gusto's eight to-dos; Anthony Potts no longer works here, NCC runs no payroll and only pays 1099 contractors after each job. Chose to stop the W-2 payroll (contractor-only) and said the TN Franchise & Excise and Business Tax accounts already exist.
- **Done (company `af5d38c7-…`, in Michael's Chrome as hello@ after he signed in):**
  - **Run payroll:** the only pay schedule ("every other Friday") is hidden in Pay → Settings, so Gusto stops scheduling W-2 payrolls. Reversible only through Gusto support. The Dec 11 payroll's task may still show until the next refresh: it has no one on it, so leave it unrun.
  - **W-2 review:** checked against the API (Anthony Potts, Lebanon TN, $1,384.62 + $1,661.54 = $3,046.16 gross over the Nov 13 and Nov 27 payrolls) and marked done. Gusto finalizes Jan 4, 2027.
  - **1099 review:** marked done. 2026 payments so far: Michael Blair $6,250 (+$108 reimbursement), Mike Cornwell $2,450, Jeremy Hale $1,260, Blair Custom Interiors $1,000, Nashville Paint Co $900, RAWDAWGS LLC $750. Every paid contractor has a TIN and address on file.
  - **Anthony's state taxes:** the missing piece was Tennessee's new-hire report; set to "Gusto will file the new hire report".
  - **2% shareholders:** dismissed (no W-2 employees, no health plan, so there is no one to elect). Gusto lists the company as a C-Corporation taxed as an S-Corporation (Tax setup).
  - **Business Compliance Terms:** accepted on Michael's yes ("You accept them"); they gated the agency mail and both TN tasks.
  - **Agency mail:** both TN Department of Labor letters read, nothing to act on. Employer Account Number 10092061, liable from Oct 1, 2026, contributory, quarterly reports filed electronically (Gusto files them); UI premium rate 2.70% from Jul 1, 2026. Gusto's Tax setup already carries both. The letters are addressed to McCarthy Enterprises, 9450 SW Gemini Dr #29059, Beaverton OR.
  - **TN Franchise & Excise and TN Business Tax:** marked completed (Michael: already registered). Gusto holds no account numbers for them, and tracks the F&E estimated payments, the F&E annual return and the Business Tax return as obligations from here.
- **Still open:** Gusto's contractor-only plan isn't self-serve (the plan page offers Solo, Simple, Plus and Premium; today Premium, $179 + $22 a person). Ask the Premium account partner, Kenny Brown.
- **Noticed:** Alexander Baker hasn't finished his Gusto onboarding (no SSN, address or bank account; set to hourly, $35, by check) — he can't be paid or get a 1099 until he does. Mike Cornwell's street has a stray comma ("100 Spadeleaf Blvd,"). Gusto's company page shows "A federal EIN change is in progress". Its two locations are College Grove and Lebanon (Anthony's home), not 513 Red River Road.

## 2026-11-30 — CRM: a Schedule tab on the client's lead and job pages
- **Asked (Michael):** a section in the client page's tab bar for scheduled events: consults, meetings, phone calls, installs and the rest for that client, each one able to be rescheduled or cancelled, or confirmed to the team or the client from there.
- **Done:**
  - **Schedule tab** on `crm/lead.html` and `crm/project.html` (after Overview, counting what is still ahead): upcoming events first, then past and cancelled. Each upcoming one has Reschedule, ✉ Client, ✉ Team, Cancel and Open (the calendar editor, or the job for an install). "+ Add event" opens the calendar's quick add pre-filled and stays on the page. Shared component `SSCrm.mountSchedule` in `crm-app.js`; checked at 375px (no sideways scroll, every button 44px) and 1280px.
  - **API:** `GET /api/appointments?lead_id=|project_id=` (the client's events, installs included); `POST /api/appointments/:id` takes `{action:"cancel", notify_client, notify_team}` and `send_confirmation` with `rescheduled`; new `POST /api/projects/:id/install` (send_client, send_team, cancel).
  - **Emails:** a confirmation for every customer event type (a consult's is unchanged), a "new time" version, a cancellation, the install-day notes (set, moved, off the schedule), the crew brief for an install day and a short "cancelled" note to the team. Client mail is logged to Messages.
  - Cache pins `crm-app.js` ncc126, `crm-app.css` ncc131. Tested on a local D1 under `wrangler pages dev` (reschedule, cancel of a consult and an install, add, the job page's redraw), then a read of a real job's schedule on the live CRM.
- **Not submitted:** no public page changed (`/crm` is noindex), so no `site-kit submit`.
- **Still owed:** none of the new emails has gone to a real inbox yet; the first real use is the check. The installs' brief says 8:00 AM, as the calendar does; if the crew starts at another hour, say so and it changes in one place (`schedule-notices.js`).

## 2026-11-30 — Ad landing pages: the title and the form on top, then the page
- **Asked (Michael):** "the landing pages should have a better design, a title and a short lead form at the top. Then info?"
- **Done:**
  - The five ad landing pages that had a text hero and the form at the very bottom now open with the title and the form: `/luxury-closets-nashville`, `/custom-closet-cost-nashville` (Affordable Closets), `/custom-pantry-nashville`, `/custom-garage-storage-nashville`, `/custom-cabinets-nashville`. `/free-design` (Closets) already did.
  - Desktop: crumbs, eyebrow, title and intro on the left, the form card beside them. Phone (375px): title → form → intro, so name, phone and space are on the first screen. A trust line under the intro (5.0 on Google → `/reviews`, free in-home 3D design, based in Gallatin).
  - The form is the same short one (name, phone, optional space, preselected per page), moved, not copied: one form and one `#consult` per page. The bottom form section became a one-line band, "Back to the form ↑". The header's Free Design button already scrolls to a page's own `#consult`.
  - The form's title and its success line are paragraphs, not headings, so each TL;DR is still the first thing under the title. `site-kit check`: no TL;DR warning; `chunks.mjs`: 62 of 62 content pages clean.
  - `tools/site-build/stage7_lead_heroes.py` makes the change (idempotent); `stage6_landing_pages.py` runs it after writing its two pages, and a re-run reproduces them byte for byte. CSS pin `ncc135`.
  - Deployed from a clean worktree of the commit, because the checkout holds another session's uncommitted edits to `functions/_lib/appointment-emails.js` and `consult-brief.js` that were not ours to ship.
- **Still owed:** nothing new. Worth watching the form rate on these pages against the weeks before 2026-11-30 once the ads have a couple of weeks of clicks.

## 2026-11-30 — "Fix everything": landing pages, the hashed CSP, the no-script hold, Enhanced conversions
- **Asked (Michael):** "fix everything" (the list of suggestions for Ads, landing pages, city pages, SEO and the site), then "Yes, accept" (Google's customer data terms).
- **Done:**
  - **Two landing pages** for the ad groups that landed on `/free-design`: `/custom-garage-storage-nashville` and `/luxury-closets-nashville`. Built by `tools/site-build/stage6_landing_pages.py` (its docstring maps each claim to the page it comes from), with the pantry page's form, breadcrumbs, a TL;DR, a FAQ of their own, new OG cards and two new crops of the Fraleys' walk-in. The other pictures are generated ones from the manifest, captioned as design ideas. Linked from the garage guide and the walk-in ideas post; in the sitemap and `llms.txt`.
  - **Copy:** the city pages, FAQs and repeated sentences (the entry below). The last repeat (the FAQ intro on the garage guide and the walk-in ideas post) is removed, and the gallery form's "Prefer to lock in a time now?" leftover is gone. `site-kit check`: no FAQ question and no sentence repeated across pages.
  - **CSP:** no `'unsafe-inline'` script on the public pages. `build.mjs` hashes every inline script and handler into `dist/_headers`; the CRM, `/book`, `/thanks`, `/calc` and the token pages keep `'unsafe-inline'` on rules of their own. `purelymail.com` (nothing calls it) and a duplicate Google Analytics host came out of the policy to keep the line under Cloudflare's 2,000 characters. Checked locally under `wrangler pages dev`: no violation, GA4, Meta and the capacity line run.
  - **No-script hold** on `/api/contact` and `/api/lead`: a post with neither `hp_ms` nor a Turnstile token is kept in `lead_drops` as `no_script`, never emailed. Every form on the site sends `hp_ms`.
  - **`/api/pv-event`** answers 204 (Cloe's beacon got a 404).
  - **Gallery:** `blog-large-walkin` and `blog-3d-design-result` are captioned "Illustration" and are out of the "Real projects" filter.
  - **Postmaster Tools:** nationalclosetco.com added under michael@nashvilleswebdesign.com; verified at once.
  - **Google Ads 122-861-0019:** customer data terms accepted and Enhanced conversions on through the Google tag. `scripts/ads-landing-pages-1228610019.mjs` moved the Garage, Laundry & Wardrobes and the Luxury Closets RSAs from `/free-design` to the new pages once both answered 200 (applied; the two ads go back through Google's review).
  - **Deploy:** Cloudflare refused the Functions publish three times ("Unknown internal error", during a Workers incident on its status page); the functions bundle compiled locally, and the next retry went through. `site-kit submit`: 65 changed URLs to IndexNow, the sitemap to Search Console and Bing.
- **Left on purpose:** `site.json → serviceArea` stays false (Michael's exemption of 2026-11-18). Cloe's own Anthropic key needs a Console workspace and key made by Michael. GBP products need photo uploads.
- **Still owed:**
  - **Search terms:** review them around 2026-12-07.
  - **Image assets:** add them once Google offers them on the account.
  - **Bidding:** a target cost per lead after about 30 conversions (the guard needs the same change).
  - **From Terry:** reviews, the portrait, crew photo and video, and the Metricool connection.
  - **The $6,700 walk-in post:** `blog/large-walk-in-closet-6700` shows `blog-large-walkin.webp` as the photo of the real job. A 2026-09-22 note calls that picture generated, and it looks generated. Replace it with a photo of the install, or say what it is.
  - **Wording:** the city copy keeps the site's "our own crew/installers" wording, while the installers are 1099 contractors paid through Gusto. Worth checking with Michael.

## 2026-11-30 — Copy: site-kit check's FAQ and Content repeats cleared; 19 city pages rewritten
- **Asked:** clear the FAQ and Content warnings by rewriting copy so no page reads as a template with the name swapped. City pages first, each written from what is true of that city.
- **Before:** 61 sentences of 10 words or more repeated across content pages, and FAQ questions repeated across city, competitor and service pages. `closet-cases.html` had no FAQ.
- **After:**
  - `site-kit check`: FAQ is clean.
  - Content has one repeat left (below) and the old "no src/facts.md" note.
  - `chunks.mjs nationalcloset`: 62 of 62 content pages clean.
  - Em-dash warnings fell from 57 pages to 32.
- **City pages (all 19 `custom-closets-*.html`):**
  - The shared intro, the eight-item services list, the "why choose us" list, the "How it works" paragraph, the in-prose FAQ copy and the nine-question template accordion are gone.
  - Each page now has three sections under question headings (75–300 words, paragraphs under 120), its own nearby-towns line, its own figure caption and meta description, and five FAQs about that town.
  - Content is built from real facts: the drive from Red River Road, neighborhoods and roads, county lines, and which spaces we have built or designed there.
  - Built-or-designed facts come from a SELECT-only read of the CRM D1: cities and space types only, with no names or addresses.
  - Towns with no job yet say so plainly. Examples:
    - Gallatin's finished master closets, pantries, storage wall, shoe tower and laundry.
    - Lebanon's five-closet job and the bonus room that became a walk-in.
    - Mt. Juliet's walk-in and closet-plus-pantry.
    - The Antioch walk-in that replaced collapsed wire.
    - The Smyrna small walk-in.
    - Thompson's Station (Franklin and Spring Hill pages).
    - Springfield and Cottontown (White House page).
    - Hartsville (Gallatin page).
    - Designs measured in Brentwood, Franklin, Hendersonville, Nashville and White House.
  - The old accordion's "Do you offer financing? Yes…" is gone.
  - Content is wrapped in `<main id="main">` (it was missing, so the hero/title check read "nav + h1").
  - The figure image has `width`/`height`.
  - The TL;DRs in `tldr.json` are unchanged.
- **FAQ repeats:**
  - **Competitor pages:** each question is re-aimed at its own brand: location, worth-it, difference, payments and cost.
  - **Payments wording:** "How do payments work if I choose you?" now opens with "There's no financing" on the California Closets page.
  - **ClosetMaid:** asks about replacing an existing wire system. The answer is walls as-is: the customer takes the wire out and patches first.
  - **Single-question rewrites:** `custom-cabinets-nashville`, `custom-pantry-nashville`, `faq.html` (Costco), and the posts `california-closets-cost`, `custom-closet-cost`, `pantry-organization-ideas`, `custom-pantry-design`, `fraley-…` and `keith-irena-…`.
- **`closet-cases.html`:**
  - Five FAQs about the blog itself: which posts are real jobs, who writes it, and why there are no prices.
  - Four card headings retitled so they no longer repeat the posts' own titles.
- **Sitewide lines:**
  - The form-success text on 38 pages (and the two new ad landing pages) was "…Prefer to lock in a time now?", a self-booking leftover. It now reads "Thanks. Your request reached us." `js/main.js` still adds the "We'll text you…" line.
  - The "Everything you might be wondering…" FAQ lead is removed from 31 pages.
- **Competitor pages, per page:**
  - The materials, "one honest price", services-sentence and closing sentences are rewritten for each page.
  - The before-and-after captions name their own job.
  - Source lists re-cited as publisher, title and year.
  - The table cell is now "50% / 25% / 25%, no interest".
- **Posts:** `affordable-custom-closet-company` said "paid by check". It now says online or by check, since Stripe is back as of 11-16.
- **Pipeline:** `stage4.py` re-synced `index.html`'s inline stylesheet with `css/styles.css` (the crumb rules), as the manual says it must.
- **Still owed, out of this change's reach:**
  - `blog/garage-storage-systems-guide.html` and `blog/walk-in-closet-design-ideas.html` still share the "Everything you might be wondering…" lead. Both were held for another change; drop that line from both.
  - `gallery.html` keeps the old form-success line ("Prefer to lock in a time now?").
  - Shared pictures, which are image work:
    - `hero-closet` appears on 20 pages, including all 19 city pages.
    - `blog-fraley-closet` appears twice on the competitor pages and on 14 pages in all.
  - The TL;DR still renders as a box, and `src/facts.md` doesn't exist.
  - The em-dash warnings are on the 32 pages listed by check.

## 2026-11-30 — Shane Gillespie added as a sales consultant
- **Asked (Michael):** "add Shane Gillespie - 615-439-4448 - shane@candmcabinets.com as a sales consultant in the crm".
- **CRM:** team member #11 "Shane Gillespie", title "Sales Consultant", shane@candmcabinets.com, 615-439-4448, added through `/api/team` (so the activity log has it), and a `sales` login (`crm/setup-admin.mjs --role sales`, display name set to his name). Sign-in checked live. The password went to Michael to hand over and is not kept in `~/.env`. His calendar link is made the first time someone opens it on `/crm/team`.
- **Not done:** no pay note (none given), not added to Gusto (not asked), no calendar link sent.
- **Still owed:** Michael hands Shane his CRM password.
- **Also (Michael: "Yes, fix it"):** Alexander Paul Baker's login showed the display name "alexbaker.tx" (what `setup-admin.mjs` makes from the email); set to his full name in `admin_users`.

## 2026-11-30 — Business Profile: new description, texting number (615) 488-3575
- **Asked (Michael):** "Yes, fix both" (the two items left on the listing by the phone change below).
- **Done, as zorvalabs@gmail.com, both in Google's review ("up to 10 minutes"):**
  - **Description** rewritten from the site's facts, 742 of 750 characters. It drops "wall and Murphy beds" (never offered) and "an honest, all-in price" (no price language). It now names: family-owned and not a franchise; closets, pantries, garage storage and cabinets; 3/4-inch furniture board and soft-close hardware; the free in-home design shown in 3D; our own installers, most closets in a day; the lifetime warranty; seven cities.
  - **Chat texting number:** sms:+1 615-857-5668 changed to sms:+1 615-488-3575, the main number.
- **Still owed:** nothing on the listing. Texts to 488-3575 land in CallRail on Terry's account, not the CRM (no SMS from the CRM).

## 2026-11-30 — Business Profile: primary phone is (615) 488-3575
- **Asked (Michael):** "Yes, change it" (the listing showed the old (615) 857-5668; the site and the ads' call asset use 488-3575).
- **Done:** as zorvalabs@gmail.com: Edit profile → Contact → Primary phone → (615) 488-3575, saved. It is in Google's review ("up to 10 minutes"). Both numbers run the same CallRail flow, so no call is lost in between.
- **Still on the listing, not changed:**
  - The chat texting number is still sms:+1 615-857-5668.
  - The description still names "wall and Murphy beds", against the standing rule. It also promises "an honest, all-in price".

## 2026-11-30 — Business Profile invite withdrawn; Ads readiness check
- **Asked (Michael):** "withdraw the pending invite, is everything setup?"
- **Done:** cancelled the owner invitation to michael@nashvilleswebdesign.com on NCC's listing. People and access now lists michael@elopementsinc.com (primary owner) and zorvalabs@gmail.com (owner).
- **Checked (API, campaign 24585713194):**
  - ENABLED and SERVING, primary status Learning.
  - $130/day, Maximize Clicks with the $14 cap, Search only, presence targeting on 5 counties, 7-day schedule, 184 negatives.
  - 6 ad groups and 72 keywords, all approved. 6 RSAs approved; strength Excellent ×4, Good ×2.
  - Assets: 13 sitelinks, 14 callouts, 4 snippets, call, name and logo, all still in Google's review. The NCC location set 9143814293 is on.
  - 3 primary conversions plus calls from ads. Billing approved. No auto-apply on. The landing pages return 200 and carry the AW-18605014154 tag. No impressions yet today.
- **Still owed:**
  - Images, once Google offers Image assets on the account.
  - The first week's search terms.
  - The Business Profile lists (615) 857-5668, the old number (it runs the same call flow), while the site and the call asset use (615) 488-3575. Changing the profile's number is Michael's call.

## 2026-11-30 — Google Ads: NCC's Business Profile is the location asset
- **Asked (Michael):** "Yes, accept and link". Then "it didnt send" (the owner invitation to michael@).
- **Done:**
  - Removed the old location set 9144122730 (NWD and Paich Tax listings) and unlinked michael@nashvilleswebdesign.com's Business Profile from Ads. Ads allows one link, and that one blocked NCC's.
  - Asked to link zorvalabs@gmail.com, the account that owns NCC's listing (Assets → + Location → Request access), and approved it as zorvalabs@ in Business Profile Manager → Linked accounts.
  - New location set 9143814293, filtered to "National Closet Company", linked account-wide. It synced one location: NCC (`ChIJhxwNszEGaqwRqWPjnfc_iUE`). Campaign 24585713194 now shows NCC's address and reviews with its ads.
- **Still owed:** nothing for this. The pending owner invitation to michael@ can be left or withdrawn.

## 2026-11-30 — Business Profile: michael@nashvilleswebdesign.com invited as an owner
- **Asked (Michael):** add michael@nashvilleswebdesign.com as an admin on the Business Profile; "try under zorva labs".
- **Done:** hello@ manages no listing. The NCC profile (location 15109366912857529732, verified) sits under zorvalabs@gmail.com (owner) and michael@elopementsinc.com (primary owner). From zorvalabs@: Business Profile settings → People and access → Add, michael@nashvilleswebdesign.com as Owner. The invitation is sent and pending.
- **Still owed:** accept the invitation from michael@nashvilleswebdesign.com (the email had not arrived 30 s later). Then link NCC's listing to Ads 122-861-0019 as a location asset, filtered to NCC alone, never the old set 9144122730.

## 2026-11-30 — Google Ads: product-led copy in all six ads
- **Asked (Michael):** "change all of the ads to be more like ads from california closets. more about the products, closets, pantries, cabinets, luxury and affordable options".
- **Done:** `scripts/ads-product-copy-1228610019.mjs --apply` rewrote the 15 headlines and 4 descriptions of every RSA in campaign 24585713194. The national-brand style: what goes in the space and the finishes and hardware it comes in. Luxury: islands, glass fronts, lighting, jewelry and valet drawers, shoe walls. Affordable: reach-in and walk-in systems, double-hang, white or wood-grain. Pantries: walk-in and butler's, pull-outs, baskets, spice. Cabinets: kitchens, islands, vanities, built-ins and media walls; Shaker, inset or flat-panel doors; brass, black or nickel hardware. Garage: cabinets, overhead racks, slatwall, workbenches; also laundry, mudroom and wardrobes. All of it is plus the free in-home 3D design. The contrarian lines ("no fake 40% off", "not a franchise", "not subs") are gone. The words are ours; no competitor's name or wording. Every claim is checked against the site: no prices, no phone number, no Murphy beds. Final URLs and paths are unchanged. Google approved all six the same hour; ad strength was recalculating.
- **Still owed:** read ad strength and the first week's search terms.

## 2026-11-30 — Google Ads: every asset Google allows on the campaign; wrong locations unlinked
- **Asked (Michael):** "is everything done and ready? all assets are being used, as many links and images as can be used".
- **Done:**
  - `scripts/ads-assets-more-1228610019.mjs --apply`: 7 more sitelinks (gallery, our work, reviews, custom cabinets, the cost guide, warranty, about; each page checked 200), 7 more callouts, and Styles, Types and Neighborhoods snippets. The campaign has 13 sitelinks, 14 callouts and 4 snippets, all in Google's review.
  - The Garage, Laundry & Wardrobes ad (strength Poor) got headlines that match its keywords; it is back in review.
  - Removed the account-wide "Business Profile" location set: it synced Nashville's Web Design's and Paich Tax's listings onto NCC's ads.
  - The call terms are accepted (Click-to-Call terms: "Terms of Service have been accepted"). The banner is Google's and stays up.
- **Still owed:** the 12 images (no Image asset on this account yet); NCC's own Business Profile linked to the Ads account for a location asset (whoever manages the listing).

## 2026-11-30 — Google Ads: advertiser verified as National Closet Company; logo and name on the campaign
- **Asked (Michael):** "zorva labs is the agency, 360 Quarry Rd, Gallatin, TN 37066", with Zorva's EIN letter and photos of NCC's Tennessee charter; then "the ads should show National Closet Company" and "Yes, reset and redo".
- **Done:**
  - The agency step went in as Zorva Labs with its EIN letter (Michael uploaded it; the upload sits in Google's payments frame). It is in Google's review, 3–5 business days.
  - The client step: a new payments profile, National Closet Company (3502-0256-1303), at the principal office on the Secretary of State charter. Google verified it on the spot; the disclosure reads National Closet Company, United States.
  - `scripts/ads-images-1228610019.mjs --apply` linked the business name and the logo to campaign 24585713194.
  - `~/Downloads/NCC-TN-SOS-Charter.pdf` was made from the charter photos (not in the repo).
- **A mistake, fixed:** the first try at the client step used the Zorva Labs profile because the click on "Create new payments profile" didn't take, and the ads named Zorva Labs as the advertiser. Michael approved the reset; the verification was reset and redone as NCC.
- **Still waiting on Google:** the image assets (no Image option on this account yet; the 12 pictures stay in the library). The Zorva agency review.
- **Seen:** Lead form ads terms read Accepted in Account settings; Michael is told. The call-terms banner is stale (click-to-call terms accepted).

## 2026-11-30 — Google Ads: the site's photos and logo uploaded to 122-861-0019; images, name and logo wait on Google
- **Asked (Michael):** "grab the images from the site and logo as well. take care of everything".
- **Done:**
  - 12 crops of real jobs and one 3D design render (`scripts/ads-images/`) and the logo on white are in the account's asset library. They were uploaded by `scripts/ads-images-1228610019.mjs --apply`.
  - None of the generated pictures were used, and no collage with text over it.
- **Refused by Google:**
  - Image links over the API, at campaign, ad group and account level (`UNSUPPORTED_FIELD_TYPE`). The UI has no Image asset on this account yet either.
  - The business name and logo, which need advertiser verification (`CUSTOMER_NOT_VERIFIED`).
- **Waiting on Michael:**
  - Advertiser verification: the organization, D-U-N-S and affiliation. The ads disclose "funded by Nashville's Web Design".
  - Accepting the Call and Messaging Ads Terms, which the call asset needs.
  - After those, rerun the script to link the name and logo, and attach the images in the UI once Google offers them.

## 2026-11-30 — Google Ads live in 122-861-0019
- **Asked (Michael):** "Yes, go live" (repoint the daily guard and switch the campaign on).
- **Checked first:**
  - BCI's only campaign (24272928147 in 3903807644) is paused.
  - The new account's billing is approved and auto-tagging is on.
  - All 72 keywords are approved.
  - The six ads are in Google's review, so they serve once approved.
- **Done:**
  - Campaign 24585713194 is ENABLED. It is serving, in the learning period, at $130/day with the $14 cap.
  - `scripts/ads-guard.mjs` now guards both accounts and warns if both campaigns are on at once. It was run clean.
  - The monitor's Ads check is back on (`monitor.ads` removed, roster pushed with `fleet index`).
  - The docs, CLAUDE.md and site.json are updated.
- **Still owed:**
  - The 13 images, the business name and the logo, once Google verifies the advertiser.
  - A look at the first week's search terms for new negatives.

## 2026-11-30 — Google Ads: the new account 122-861-0019 built (campaign paused), affordable and luxury ad groups, conversions, pantry form
- **Asked (Michael):** "do this for me in chrome" (finish the account setup), then "make sure all ads line up with the closet business for affordable and luxury closets and cabinets. use negative keywords that won't hurt the positive keywords. setup all conversion tracking and all the landing pages as needed per ad."
- **The account:** Michael's account setup was finished in Chrome, and he entered the card himself. The account is linked under the NWD manager 1611228190 and named "National Closet Company".
- **Conversions:** all primary.
  - Submit lead form and website click-to-call were made by `ads-rebuild-1228610019.mjs conversions --apply`.
  - GA4 property 539664920 is linked to the account (`googleAdsLinks/16450160214`, the same settings as the old account's link).
  - `booked_consultation` is imported as Book appointment, in the UI.
  - Google refuses an `AD_CALL` action over the API and offers none in the UI, so calls from ads count through Google's system call action. The call asset uses the account-level setting.
- **The site:**
  - `js/main.js` loads both Ads tags. Each conversion goes to every account that has a label for it, so the old account keeps counting past clicks.
  - The privacy page names both tags (`stage5_privacy.py` too).
  - `/custom-pantry-nashville` got its own form (`#consult`, Pantry preselected), because it is the Pantries ad group's landing page.
  - Built and deployed. The tag was checked firing live.
- **The campaign:** 24585713194 "NCC Search Campaign", **paused**. The rebuild copied the 11-9 campaign. Then `scripts/ads-affordable-luxury-2026-11-30.mjs` reworked it:
  - Two new ad groups: **Luxury Closets** (12 keywords) → `/free-design`, and **Affordable Closets** (9 keywords) → `/custom-closet-cost-nashville`.
  - New RSAs in Closets, Pantries and Custom Cabinets with affordable-to-luxury lines.
  - 13 more keywords across Pantries, Cabinets and Garage.
  - The total is now 6 groups, 72 broad keywords and 6 RSAs, all in Google's review. Every ad line is something the site says; there are no prices and no phone number.
- **Negatives:** island, rack(s), free, scullery, coffee bar, heavy duty and stain came out, because each blocked one of our own keywords. "Free" became phrase negatives (for free, free printable, free shelving), plus printable, download and giveaway. The script checks all 184 negatives against every keyword and the searches we want, and none blocks one.
- **Still owed:**
  - Michael's go to switch the campaign on.
  - The 13 images, the business name and the logo. Google refuses them until the advertiser is verified.
  - Repointing the daily guard and cutover (`ads-guard.mjs`, `ads-adgroup-cutover.mjs`, which assert 8968122786) to the new account before the campaign runs long.
  - Turning the monitor's Ads check on once the ads run.

## 2026-11-30 — Google Ads: the campaign to be rebuilt in a new account, 122-861-0019 (not built yet)
- **Asked (Michael):** "lets start a new ads campaign using this account 122-861-0019 michael@nashvilleswebdesign.com", then "Rebuild as it stands".
- **Found:** michael@nashvilleswebdesign.com sees 122-861-0019 directly (not under the NWD manager 1611228190), but every API call is refused `CUSTOMER_NOT_ENABLED`: the account's setup was never finished. The same is true of 790-341-2407, also visible to that login. The BCI conflict doesn't arise: BCI's only campaign (3903807644, "Campaign #1") is paused, so nothing of ours bids on the same terms.
- **Ready:** `scripts/ads-snapshot-ncc-2026-11-30.mjs` read the paused "NCC Search Campaign" (24052252978) out of 896-812-2786 into `scripts/ads-snapshot-2026-11-30.json`: $130/day, Maximize Clicks capped at $14, Search only, five counties by presence, 06:00–24:00 daily, 186 negatives, the four broad ad groups (39 keywords, one RSA each), six sitelinks, seven callouts, the services snippet, the business name, 13 images, the logo and the call asset (615) 488-3575. Every claim in the ads and assets is on the site. `scripts/ads-rebuild-1228610019.mjs` copies it: `status`, `conversions` (Submit lead form, website click-to-call, Calls from ads 30s+; prints the new AW- id and labels) and `campaign` (one atomic mutate, created PAUSED), validate-only without `--apply`.
- **Still owed:** Michael finishes the account setup in the Ads UI (Expert Mode → create without a campaign, billing). Then: link it under 1611228190, run `conversions --apply`, add the new AW- id and labels to `js/main.js` beside the old ones and deploy, run `campaign --apply`, check it, and switch it on at Michael's word. The GA4 `booked_consultation` import needs GA4 property 539664920 linked to the new account in the UI. The old campaign in 896-812-2786 stays paused.

## 2026-11-28 — Calendar links: one company-wide, and one per person with everything they're assigned to
- **Asked (Michael):** "i need a company wide link and a link for each persons calendar that only show what they are assigned to."
- **Each person's link now carries everything they're assigned to**, not only consults: every appointment they're on (consults, repairs, phone calls, meetings, follow-ups, their own time off) and the install day of every job they're assigned to, with the client's details on each. Renamed on the phone to "National Closet Company — <first name>'s calendar". Nothing assigned to anyone else. `_lib/rep-calendar.js` (`buildMemberFeed`; `loadInstalls` is shared with the company feed, which now also puts the client's email and address on an install).
- **The company link** is unchanged (every appointment and install, `CALENDAR_FEED_TOKEN`) and now has its own button for admins: `/crm/team` → **Company calendar link** (Copy, Email it). It is still in Calendar → Sync to phone for admins; nobody else is shown it.
- **Links made for everyone on the team** (all eight active people). Checked every one against the D1 on the preview: Michael Blair 12 visits / 3 installs, Terry McCarthy 5 / 0, Mike Cornwell 1 / 1, Riley Woodhouse 7 / 0 (her six consults and her Unavailable day), Alexander Paul Baker, Nashville Paint Co, Blair Custom Interiors and Jeremy Hale 0 / 0 (nothing assigned yet), each exactly what they're assigned to. The company feed: 59 visits and 15 installs. Checked live after the deploy: Mike Cornwell's link shows his visit (#69) and his install (job #79). The Team page's new dialog checked on the local CRM.
- **Not done:** no link has been sent to anyone. Each person's is on their row of `/crm/team` (Email to them). The company link's token is the same as before, so anyone already subscribed to it, possibly Riley through the old dialog, still sees everything.

## 2026-11-27 — A calendar link for each sales rep: only their own consults, with the client's details
- **Asked (Michael):** "generate a calendar link for each sales person to be able to subscribe to their own consults. They should only see their consults and the client info for that consult."
- **What a rep's link shows:** the consultations they are assigned to (and the old `measure` visits), a year back to five years ahead, canceled ones left out. Nothing else: no installs, no time off, nobody else's visits. Each event carries the client's name, phone, email, address, rooms, notes, what they asked for on the lead, and the lead's CRM link. The phone shows it as "National Closet Company — <first name>'s consults". Same path as the company feed, `/api/public/calendar/<token>.ics`; the token is the new `team_members.calendar_token` (migration 0096, applied). `_lib/rep-calendar.js`.
- **Where to get it:** `/crm/team` → **Calendar link** on each row (admin): Copy, Email to them (opens a mail to their address with the link and how to subscribe), New link. A rep can also get their own from Calendar → **Sync to phone**, which for a sales login now shows only their link; before today a sales login was handed the company feed with every appointment. The company feed is still there for admins. New link replaces a leaked one at once; a deactivated person's link stops answering.
- **Made today:** links for Riley Woodhouse (#6) and Alexander Paul Baker (#10), the two sales logins. Checked live on nationalclosetco.com: Riley's feed holds exactly her six live consults (her canceled one, #59, and her Unavailable day left out), each with the client's details; Alex's is empty because no consult is assigned to him yet. A wrong token answers 401.
- **Fixed on the way:** the feed builder put the notes, phone and rooms into the description unescaped (a line break in the notes broke the event) and folded long lines twice, which could split a line in the wrong place; both feeds now escape every field and fold once, by byte. The "Sync to phone" dialog's buttons are 44px tall on a phone. Checked on the local CRM at 1280 and 375 px.
- **Not done:** the links have not been sent to Riley or Alex. If Riley ever subscribed to the company feed through the old dialog, her phone still has every appointment until `CALENDAR_FEED_TOKEN` is replaced (which means Michael and Terry subscribe again).

## 2026-11-27 — Mike Cornwell made Lead Installer: $1,000 on the 1st and 15th, plus 10% of every booked job
- **Asked (Michael):** "He will be getting paid $1,000 on the 1st and $1,000 on the 15th of every month starting on 12/01/2026. He will also get paid 10% of every job booking. Set it in the CRM and in Gusto." Asked what a booking counts: "10% of the total booked job paid on install completion". Asked whether Gusto should pay the $1,000 automatically: "yes pay the $1,000 automatically" (typed "$1,00", read as the $1,000 above).
- **CRM:** team member #5 Mike Cornwell's title is Lead Installer (written in the D1, with its activity-log entry, #1372). His pay note, written through `PATCH /api/team/5` as hello@ (so it logged itself), reads: "Lead Installer, from 12/01/2026: $1,000 on the 1st and $1,000 on the 15th of each month, starting 12/01/2026. Plus 10% of every job booking: 10% of the booked job's total, paid when the install is complete." Checked live: the admin roster returns it. The sales side wasn't re-checked live (no sales password here and no test login made); the roster code returns pay notes only to admin logins, and that same code was checked live with Alex's sales login today. Nothing calculates pay from the note.
- **Gusto:** read first. Mike (Michael Cornwell, `aebb6c6f-…`) was already an individual contractor paid fixed amounts by direct deposit, onboarded, $1,450 paid this year, all per job (crew pay bills #13, #16, #17), so his type and rate stayed as they were. On gusto.com in Michael's Chrome: Pay → Pay US contractors → Set up automated payment, "Mike Cornwell Lead Installer 1st and 15th", Twice per month, $1,000 flat, memo "Lead Installer pay", first withdrawals Nov 30 and Dec 14 (paydays Tue Dec 1 and Tue Dec 15). Michael clicked Submit payments himself. It is listed active beside his own $6,250 monthly, next withdrawal Nov 30.
- **What Gusto can and can't do:** it schedules by withdrawal date and moves a withdrawal earlier when it falls on a weekend or holiday. After December, the "1st" withdrawals fall around the 26th–30th (Dec 30, Jan 29, Feb 26, Mar 26, then mostly the 28th), so that payment can reach Mike a few days before the 1st, never after it. The mid-month one lands on the 15th or a day or two before. Gusto can't work out the 10%: each one is crew pay on the job, category Commission, paid as a flat amount once the install is complete (`docs/crm.md` → Crew pay and Gusto).
- **Side effect:** opening Pay US contractors on the way to automated payments loaded the contractor payment worksheet (`contractor_adhoc…86360dc7…`, payday 11/30, every amount $0). Nothing was entered or submitted there.
- **Still owed:** nothing on this task. The sync records each $1,000 as a paid Contractor pay bill once Gusto funds it.

## 2026-11-27 — An edited template email now sends what was written
- **Reported (Michael):** "I used an email template but made changes to it before sending. The crm reflect the changes, but the sent email was still the original template" (the proposal follow-up to Bijan, lead #108, message #2489).
- **Cause:** Compose sends only the plain text. `POST /api/email-messages` paired that text with the template's stored HTML, and mail apps show the HTML part, so the customer saw the original wording while the CRM logged the edit.
- **Fix:** Compose now sends `body_edited` (the text differs from what the template filled in). When it is set, the server builds the HTML from the text as written, in the branded letter (`letterFromText` in `_lib/email.js`, the subject as its heading, no added signature because the text has its own). An unedited template still goes out with its own HTML. A page loaded before this deploy doesn't send the flag, so the server compares the text with the template's, rendered the same way. `crm-app.js` is now `?v=ncc125`. Checked live with four sends to an address that can't receive mail (nothing went out; the CRM logs the HTML before the send): edited → the edited words, unedited → the template's HTML, both with and without the flag. The four test rows were deleted. Deployed.
- **Follow-up template heading (Michael: "Yes, fix it"):** template #3 "Proposal sent — follow up" still had "A few options for your {{interest}} — proposal inside" as its HTML heading and page title (0088 changed only its subject). Migration 0095 makes the heading "Following up on your {{interest}} proposal" and the title "Following up on your proposal", applied to the live D1. Checked with two no-delivery test sends ("Following up on your Pantry proposal"; with no interest the extra space collapses in mail apps), test rows deleted. Template #1's "design options" (choices at the visit) stays.

## 2026-11-27 — Lead saves no longer 500 on a lead with no email
- **Reported (Michael):** "HTTP 500 when trying to save address in crm".
- **Cause:** `leads.email` (and `name`, `phone`) are NOT NULL, and the lead page sends `null` for an empty box. A lead from the two-field form has no email, so every save on it, address included, failed the constraint. Two leads were affected: #105 Victoria McMahon and #112 Jordan Delaney.
- **Fix:** `PATCH /api/leads/:id` stores an empty email as `""`, refuses an empty name or phone with a 400 ("Phone is required.") instead of saving it, and returns the database's message if an update still fails. Checked live: a no-email save is 200, a blank phone is 400. Deployed.
- **Test slip, fixed:** while testing, a save on #112 Jordan Delaney went out before the phone check and blanked that lead's phone; Michael read it back from the hello@ new-lead alert and it is restored (3157083201).

## 2026-11-27 — Alexander Paul Baker added as an installer and sales rep; pay notes on the roster
- **Asked (Michael):** "add Alexander Paul Baker - Alexbaker.tx@gmail.com - +1 (972) 898-1791 as an installer and as a sales rep. Make a note that his pay is $35 an hour for installs and only commission of 10% for sales in NCC and 20% of margin in NLCC. Add to CRM and to Gusto".
- **CRM:** team member #10 "Alexander Paul Baker", title "Installer & Sales Rep", alexbaker.tx@gmail.com, 972-898-1791, with its activity-log entry, and a `sales` login (`crm/setup-admin.mjs --role sales`). One login holds one role; sales sees every lead and job, so it covers the installs he is assigned to as well. The password went to Michael to hand over and is not kept in `~/.env`.
- **Pay note (new):** migration 0094 adds `team_members.pay_notes`, a Pay field on the team member's Edit dialog, shown under the title on `/crm/team`. `/api/team` returns it to admin logins only (sales logins read the roster for the pickers); checked live: an admin sees it, Alex's sales login does not. His reads: "Installs: $35 an hour. Sales: commission only. 10% on NCC sales; 20% of margin on NLC (Nashville Luxury Closets & Cabinets) sales." Nothing calculates pay from it. Deployed.
- **Gusto:** checked first: no contractor named Baker. The connector refuses to add contractors ("cannot use manage_company_members with worker_type=CONTRACTOR"), so he was added on gusto.com in Michael's Chrome after Michael signed in: Contractor (Individual), Alexander P. Baker, start 2026-11-27, department Installation, new job title "Installer & Sales Representative", hourly rate $35 (flat payments, for commissions, need no setup), no contractor agreement, W-9 requested. uuid `5f41a0d5-e97a-4959-9618-9e24189803bb`, linked on roster row #10 (`gusto_contractor_uuid`). The self-onboarding invite went to alexbaker.tx@gmail.com; until he enters his W-9, address and bank, Gusto can pay him only by check.
- **Still owed:** Alex finishes onboarding in Gusto; Michael hands him his CRM password.

## 2026-11-25 — Crew pay on Helena Kirkendall's job: $600 to Mike Cornwell, $450 to Jeremy Hale
- **Asked (Michael):** "pay Mike Cornwell $600 for Helena Kirkendall 11/25/2026 in the crm and in Gusto. Also pay Jeremy Hale $450 for Helena Kirkendall 11/25/2026 in the crm and in Gusto."
- **CRM:** bill #17, Crew pay, Mike Cornwell (team member #5), $600, and bill #18, Crew pay, Jeremy Hale (team member #9), $450, both on job #79 "Walk-In Closet — Helena Kirkendall", dated 11/25/2026, note "Installation 11/25/2026", each with its activity-log entry. Written straight into the D1 the way `POST /api/payouts` writes it, then marked prepared.
- **Gusto:** checked first: neither had a payment for this job (Mike's 11/25 payments are Lesia Wood's $810 and $40; Jeremy's is Lesia Wood's $810). The connector still has no `pay_contractors`, so the draft was made on gusto.com in Michael's Chrome (Pay → Pay US contractors): flat amounts $600 and $450, note "Installation - Helena Kirkendall 11/25/2026" on each. 11/25 is the work date, not the payday: Gusto's earliest payday is now Fri 11/27 (Thursday is the Thanksgiving bank holiday). Review shows $1,050 from Firstbank checking (…8451), withdrawal Wed Nov 25, payday Fri Nov 27, next-day speed (Instant offered). Not submitted.
- **Still owed:** Michael submits the $1,050 on Gusto's review page (Submit payments). If the draft is discarded, `node tools/crm/gusto.mjs unprepare 17,18`. The daily sync closes bills #17 and #18 once Gusto funds them.

## 2026-11-24 — Mike Cornwell's pay on Lesia Wood's job raised from $810 to $850
- **Asked (Michael):** "can we adjust the pay for Mike Cornwell from $810 to $850 on the Leisa Wood job?", then "in gusto too". His $810 (bill #13) was already submitted in Gusto (Unfunded, payday 11/25, cancellable). Michael picked a $40 top-up over cancelling and redoing it, so nothing was cancelled.
- **CRM:** bill #16, Crew pay, Mike Cornwell (team member #5), $40, job #44, note "Adjustment: installation 11/23/2026 and 11/24/2026 raised from $810 to $850 (bill #13 is the $810)", with its activity-log entry (`adjusts: 13`); marked prepared. Bill #13 stays at $810, so the sync matches each Gusto payment to its own bill by amount.
- **Gusto:** Nashville Paint Co's $450 (bill #15) had been submitted by Michael in the meantime. Mike's $40 is a new contractor-payment draft: flat amount $40, note "Lesia Wood install 11/23-11/24/2026 - adjustment $810 to $850". Review shows $40 from Firstbank checking (…8451), withdrawal Tue Nov 24, payday Wed Nov 25, next-day speed offered by default (an Instant option is on the page). Not submitted.
- **Still owed:** Michael submits the $40 on Gusto's review page. The daily sync closes bills #13 and #16 once Gusto funds them.

## 2026-11-24 — $450 to Nashville Paint Co (Johnny Bowling) on Helena Kirkendall's job
- **Asked (Michael):** "pay Johnny Bowling $450 for Helena Kirkendall job 11/24/2026 in crm and in gusto." Johnny Bowling is the contact for Nashville Paint Co (team member #7, Gusto business contractor `3dc12f0a-…`).
- **CRM:** bill #15, Crew pay, Nashville Paint Co, $450, job #79 "Walk-In Closet — Helena Kirkendall" (install 11/25), note "Johnny Bowling, 11/24/2026", with its activity-log entry. Written straight into the D1 the way `POST /api/payouts` writes it, then marked prepared.
- **Gusto:** checked first: the only payment to Nashville Paint Co this month is the $450 funded on 11/23 (bill #6, Lesia Wood's job), so this is not a duplicate. The $1,620 for Mike Cornwell and Jeremy Hale and the $108 reimbursement were already submitted (Unfunded, payday 11/25), so the draft was empty. Nashville Paint Co's $450 went into it on Gusto's page (Pay → Pay US contractors): flat amount $450, note "Helena Kirkendall job 11/24/2026 - Johnny Bowling". Review shows $450 from Firstbank checking (…8451), withdrawal Tue Nov 24, payday Wed Nov 25. Not submitted.
- **Still owed:** Michael submits it on Gusto's review page (Submit payments). The daily sync closes bill #15 once Gusto funds it.

## 2026-11-24 — Jeremy Hale's $810 crew pay on Lesia Wood's job
- **Asked (Michael):** "pay Jeremy Hale $810 for Leisa Wood Job 11/23/2026 and 11/24/2026. do this in crm and gusto." Asked whether Mike Cornwell's $810 on the same job (bill #13, entered from hello@ minutes earlier and already put in a Gusto draft) was meant to be Jeremy's: "No, both get $810".
- **CRM:** bill #14, Crew pay, Jeremy Hale (team member #9), $810, job #44 "Walk-In Closet — Lesia Wood", note "Installation 11/23/2026 and 11/24/2026", `gusto_status` owed, with its activity-log entry. It was written straight into the D1 the way `POST /api/payouts` writes it. Bill #13 (Mike Cornwell, $810, prepared) is left as it was.
- **Gusto:** Jeremy is onboarded (direct deposit). The connector in this session had no `pay_contractors`, so on Michael's "Do it in Chrome" his $810 went into the open contractor-payment draft on Gusto's own page (Pay → Pay US contractors): flat amount $810, note "Installation - Lesia Wood 11/23/2026 and 11/24/2026", beside Mike Cornwell's $810. Payday 11/25/2026, debit Tue Nov 24, 2 contractors, $1,620. Not submitted. Bill #14 marked prepared.
- **Bill #8 — a mistake, undone:** Michael Blair's row in that draft was $0.00, so I took bill #8's $108 to be missing and, on Michael's "Yes, add the $108", added it as a reimbursement. Gusto refused it at review ("Identical payment can't be sent"): the $108 was already submitted as its own contractor payment (reimbursement $108, payday 11/25/2026, Unfunded, cancellable), which the draft page does not show. The duplicate $108 and its note were cleared from the draft; review now shows only Mike Cornwell and Jeremy Hale, $1,620 from Firstbank checking (…8451), withdrawal Tue Nov 24, payday Wed Nov 25. Bill #8 is correctly prepared. Lesson: before calling a prepared bill missing, read `get_contractor_payments` for the dates — a submitted payment leaves the draft.
- **Still owed:** Michael submits the $1,620 on Gusto's review page (Submit payments). The daily sync closes bills #8, #13 and #14 once Gusto funds them.

## 2026-11-24 — $810 install pay to Mike Cornwell on Lesia Wood's job, prepared in Gusto
- **Asked (Michael):** "pay Mike Cornwell $810 for Leisa Wood Job 11/23/2026 and 11/24/2026. do this in crm and gusto." (The CRM spells her Lesia.)
- **CRM:** crew pay bill #13 on job #44 (Walk-In Closet — Lesia Wood), Mike Cornwell (team member #5, Gusto `aebb6c6f-…`), $810.00, note "Installation 11/23/2026 and 11/24/2026", through `/api/payouts`; marked prepared (`gusto.mjs mark-prepared 13`).
- **Gusto (gusto.com in Michael's Chrome):** Pay → Pay US contractors, Cornwell, Michael (Mike), flat amount $810.00, note "Installation - Lesia Wood 11/23/2026 and 11/24/2026", direct deposit, next-day speed, payday Wed 11/25, withdrawal Tue 11/24 from Firstbank checking …8451. Stopped at the review step, **not submitted**. Michael's $108 reimbursement (bill #8) had already been submitted (Gusto: confirmed for 11/25).
- **Still owed:** Michael presses Submit payments in Gusto. If the draft is discarded, `node tools/crm/gusto.mjs unprepare 13`. The daily sync closes bill #13 once Gusto shows it Funded.

## 2026-11-24 — Brad Lay's job marked complete, no mail to him
- **Asked (Michael):** "set Brad Lay job as complete without emailing him."
- **CRM:** job #72 (Multiple Spaces — Brad Lay) set from installing to completed straight in the D1, not through the CRM's Complete, which sends the "completed" stage email, runs `billOnCompletion` and lets the review sweep send the Google review request 12 hours later. `review_requested_at` is stamped so that sweep skips him; an activity-log entry on the job records the change. Nothing was owed: the deposit INV-2026-0033 ($10,012.44) and final INV-2026-0043 ($9,415.69) are both paid.
- **Still owed:** nothing. If Michael wants the review request after all, clear `review_requested_at` on job #72.

## 2026-11-24 — November P&L pieced together; four November bills added to Expenses
- **Asked (Michael):** "can you give me a profit and loss for November so far?", then "yes search the email from closet parts", then "Yes, add them" (the expenses from Anthony's tracker). Terry asked for the November report on 2026-11-22 ("Monthly P&L Reports", to michael@leadgendigitalmarketing.com) and attached Anthony Potts's `Expense Tracker.xlsx`.
- **Sources:** NCC keeps its books in Gusto, Stripe and the CRM (Michael: "we dont use quickbooks"). November 1–24, cash basis: $13,890.18 collected (INV-2026-0043 Brad Lay $9,415.69, INV-2026-0047 Steve Studzinski $4,474.49, both card); costs recorded in the CRM and Gusto $6,091.13 (crew pay $1,450, Riley Woodhouse/RAWDAWGS $750, two W-2 payrolls $3,379.71, Stripe fees $403.42, Michael's $108 reimbursement); the tracker's November rows $3,560.75. Net before materials $4,238.30. Reported in the session; no report was written to a file.
- **Expenses #9–#12, added through `/api/expenses` and marked paid on the tracker's dates, method "Other · per expense tracker":** Best Buy iPads for sales $2,136.81 (Tools & Equipment, 11/02); Red River Warehouse rent $600 (Rent / Overhead, 11/02); 4imprint sales and install shirts $763.94 (Marketing, 11/02); Red River Warehouse vehicle storage $60 (Vehicle / Fuel, 11/12). The tracker's October rows (Home Depot 10/28 with no amount, Red River $300 10/29) were not added.
- **Closet Parts:** no invoice amounts reach hello@ or Michael's Gmail; Closet Parts charges the card ending 8162 when an order is placed (hello@ has only shipping notices: Brad Lay #37918 shipped 11/04; Kirkendall #38090 and Marquart #38282 shipped 11/16, the $836.38 freight waived, a balance on #38282 to be charged; another order ready 11/25). The inbound sync keeps no attachments.
- **Still owed for a full November P&L:** the card 8162 statement (materials) and the bank account's November CSV for what the tracker leaves out (Terry: the van, the business's monthly payment, the $10,000 Nashville Home Pros Magazine investment).

## 2026-11-24 — Jeremy Hale added to Gusto as an installer
- **Asked (Michael):** "add Jeremy Hale as a 1099 sub contractor. +1 (931) 629-5988 Spiralhcustoms@gmail.com. send him the email to be onboarded", then "he is an installer".
- **Gusto:** added on gusto.com in Michael's Chrome (the connector can't add people): Contractor (Individual), so his 1099 goes under his SSN, not a business EIN; start 2026-11-24, department Installation, job title Installer, no hourly rate (flat payments per job), no contractor agreement. uuid `bfb31c5d-2367-4016-bb44-6ec3d2873d17`. The self-onboarding invite went to spiralhcustoms@gmail.com. Until he enters his W-9, address and bank, Gusto can pay him only by check.
- **CRM:** team member #9 "Jeremy Hale", role Installer, email and phone as given, linked to the Gusto uuid, so crew pay can go on a job for him. No CRM sign-in was made.
- **Still owed:** Jeremy finishes onboarding in Gusto. If he works as a business (the email reads "Spiral H Customs") and wants the 1099 under an EIN, he would have to be re-added in Gusto as a business contractor.

## 2026-11-24 — $108 reimbursement to Michael Blair for two laser tape measures
- **Asked (Michael):** "reimburse Michael Blair $108 for two digital laser tape measures purchased from Lowes."
- **CRM:** bill #8, Michael Blair (team member #1, Gusto contractor `7c7de7a0-…`, direct deposit), category Reimbursement, no job, $108.00, dated 11-24, `gusto_status` owed. It shows on `/crm/payouts` and in Payables. `/api/payouts` requires a job, so the bill went into the D1 directly; `docs/crm.md` → Crew pay and Gusto now says how reimbursements are recorded. `gusto.mjs owed` printed "null" for a bill with no job; it now shows the bill's description.
- **Gusto:** the connector here has no `pay_contractors`, so the draft was made on gusto.com in Michael's Chrome after he signed in (Michael: "do it in gusto"). Pay → Pay US contractors: Blair, Michael, Reimbursements $108.00 (no wages), note "Reimbursement - 2 digital laser tape measures (Lowe's)", direct deposit, payday Wed 11/25, withdrawal Tue 11/24 from Firstbank checking …8451. Stopped at the review step, **not submitted**. Bill #8 marked prepared (`gusto.mjs mark-prepared 8`).
- **Still owed:** Michael presses Submit payments in Gusto. If the draft is discarded, `node tools/crm/gusto.mjs unprepare 8`. The daily sync closes bill #8 once Gusto shows it Funded. The Lowe's receipt isn't on file; it belongs with the bill.

## 2026-11-20 — Blair Custom Interiors added to Gusto; $1,000 install pay on Brad Lay's job
- **Asked (Michael):** "Setup Blair Custom Interior as a vendor to pay", contact Noah Blair, (615) 982-0074; then "pay noah $1,000.00 for installation on Brad Lay Job. 11/20/2026".
- **Name and email:** Michael wrote "Blair Custom Interior" and blaircustominterior@gmail.com. The CRM's vendor #11 (Noah Blair, since 2026-10-13) has "Blair Custom Interiors" and blaircustominteriors@gmail.com, and Michael confirmed the "s" spelling for both.
- **Gusto:** a business contractor in National Closet Company (`af5d38c7-…`), uuid `a3f0b778-6d4a-4aed-a38d-3603cf1b5836`, fixed pay, start 2026-11-20. The self-onboarding invite went to blaircustominteriors@gmail.com on Michael's yes. Until Noah enters the W-9, EIN, address and bank, Gusto shows him as invited and can pay him only by check.
- **CRM:** team member #8 "Blair Custom Interiors" (role Installer, linked to the Gusto uuid) and a note on vendor #11. Crew pay bill #7 on job #72 (Multiple Spaces — Brad Lay), $1,000, note "Installation 11/20/2026", through `/api/payouts`, status **owed**.
- **Gusto, the painter's $450 (bill #6):** submitted, payday 11/23, by direct deposit (Unfunded on 11-20). The daily sync closes bill #6 once Gusto shows it Funded.
- **Noah onboarded** the same afternoon (EIN, direct deposit). Gusto turned down a payday of 11/20 (the earliest direct deposit was Tue 11/24), and Michael picked 11/24. The ad-hoc draft is Blair Custom Interiors, $1,000.00 by direct deposit, note "Installation - Brad Lay 11/20/2026", payday Tue 11/24, debit Mon 11/23, one-day ACH, $1,000.00 for Gusto to withdraw. Bill #7 marked prepared (`gusto.mjs mark-prepared 7`).
- **Still owed:** Michael submits the draft in Gusto (the secure panel couldn't open here). If it's discarded, run `node tools/crm/gusto.mjs unprepare 7`. The daily sync closes bill #7 once Gusto shows it Funded.

## 2026-11-20 — $450 to Nashville Paint Co for Lesia Wood's paint and repair, prepared in Gusto
- **Asked (Michael):** "pay Johnny - Nashville Paint Co. - $450 for Lesia Wood 11/20/2026 Paint and Repair", soonest possible.
- **CRM:** crew pay bill #6 on job #44 (Walk-In Closet — Lesia Wood), Nashville Paint Co, $450, note "Paint and repair 11/20/2026", through `/api/payouts`; marked prepared (`gusto.mjs mark-prepared 6`).
- **Gusto:** Johnny finished onboarding (EIN, direct deposit). The open, empty ad-hoc draft (payday Mon 11/23, debit Fri 11/20, one-day ACH) now carries Nashville Paint Co $450.00 by direct deposit. It is **not submitted**: Michael approves it in Gusto (the panel couldn't open here). The daily sync closes bill #6 when Gusto shows it Funded.
- **Still owed:** the submit in Gusto. If the draft is discarded, `node tools/crm/gusto.mjs unprepare 6`.

## 2026-11-20 — Nashville Paint Co added to Gusto as a contractor
- **Asked (Michael):** "add Nashville Paint Co as a vendor to be paid to the gusto account", contact Johnny Bowling, nashpaintco@gmail.com, (615) 572-9350.
- **Gusto:** a business contractor in National Closet Company (`af5d38c7-…`), uuid `3dc12f0a-b0b0-4ec7-8cc6-0551bf2aab76`, fixed pay, start 2026-11-20. Gusto's self-onboarding invite went to nashpaintco@gmail.com on Michael's yes. They enter the W-9 (legal name, EIN), address and bank there. Until they finish, Gusto shows them as invited and paid by check, and they can't be paid by direct deposit.
- **CRM:** team member #7 "Nashville Paint Co" (role Painter, linked to the Gusto uuid), so crew pay can be put on a job for them and the daily sync matches what Gusto pays. Vendor #9 (Johnny Bowling, Nashville Paint Co, already in Vendors) got a note saying so. Gusto has no contact or phone field for a business contractor, so the contact and phone live in the CRM.
- **Still owed:** the painter finishes Gusto onboarding.

## 2026-11-20 — 50/25/25 held on every job: the 25% scheduling invoice before the final one

- **Asked (Michael):** "make sure the invoices are still set for 50/25/25, the most recent ones did not ask for 25% on schedule."
- **Found:** jobs 44 (Lesia Wood) and 72 (Brad Lay) were moved straight to Installing on 2026-11-16 from the stage bar, without going through Scheduled. The scheduling invoice was only raised when an install date was first picked, so each got one "Final payment" invoice for the whole remaining half: INV-2026-0044 ($5,528.60, 50%, open; install 11-23) and INV-2026-0043 ($9,415.69, 48% after the $596.75 wall-mount discount, open; install 11-18). Job 79 (Kirkendall), scheduled the normal way on 11-17, got its 25% (INV-2026-0045). Jobs 52 and 69 in October billed 50% at scheduling because the "Invoice the full remaining balance" box was ticked, which is by design.
- **Fixed:** `createInvoice` (`functions/_lib/invoices.js`) now raises the 25% scheduling invoice before any balance invoice on a job that has none, whatever moved the job (the stage button, "Start install now", the install-day cron, completion, an install date of today, which used to bill 50% in one invoice too). Only the full-balance box skips it; a scheduling invoice someone voided is not raised again. Tested on a copy of the local test D1: straight to Installing → 50% paid, 25% scheduling, 25% final; the normal path unchanged; the box → one 50% invoice; a second balance call adds nothing.
- **Decided (Michael, same day: "Leave them"):** the two open invoices above stay as they are, each for the whole remaining balance. Nothing more is owed.

## 2026-11-20 — Checks payable to National Closet Company

- **Asked (Michael):** "Checks should be made payable to National Closet Company," after the Stripe account itself was changed over to the new company under Terry McCarthy with payouts to the new bank (done by Michael in the Stripe Dashboard).
- **Done:** "James Blair" → "National Closet Company" as the check payee everywhere it appeared: the invoice page's Pay by check panel, the invoice email and the part-payment receipt (`functions/_lib/invoices.js`), the CRM's printed invoice, the proposal's payment note, the contract's payment schedule (`_lib/lifecycle.js`, `api/contracts/index.js`) and the contract email (`api/contracts/[id]/send.js`), `calc.html`, `docs/content.md`, `docs/crm.md` and `CLAUDE.md`. No email or document template in the D1 and no stored contract carried the old name, so nothing in the database changed; contracts already signed keep their own text.
- **Stripe, read-only check:** the account the CRM uses (`acct_1TdEjnFwmijYgch1`) reads National Closet Company, descriptor NATIONAL CLOSET CO, charges and payouts on, nothing due; webhook `we_1TdHFBFwmijYgch1BjjjYtxE` enabled; the 11-19 payment went through after the change. The keys and webhook secret are unchanged, so nothing to swap.
- **Checked:** the check panel at 375px (fits, no overflow); deployed, and the live invoice page and `calc.html` carry the new payee.
- **Still owed:** every payout so far went to SoFi …6141; Stripe's API can't show the new default bank until the next payout ($8,208.65 pending), so confirm in the Dashboard (Settings → Payouts) that the new account is the USD default. The payee's color on the check panel (clay on fog, about 4.1:1 at 18px bold) is under 4.5:1, unchanged by this edit.

## 2026-11-20 — Property records removed from the CRM

- **Asked (Michael):** "remove property record, it doesn't work."
- **Done:** the Property record card is off the lead and job pages; `/api/property`, `functions/_lib/property.js`, its sales permission and styles are deleted; migration 0093 dropped `property_records` (two cached lookups) from the live D1. Migration 0092 stays in the folder as the record of what was applied. Metricool and the Gusto work are unchanged.

## 2026-11-20 — The National Closet Company brand in Metricool

- **Asked (Michael):** "Set up the National Closet Company brand in Metricool."
- **Done:** brand "National Closet Company", blogId `8254615`, America/Chicago, made over the API. `site.json → social` added (Facebook, Instagram and Business Profile; drafts, 2 a week; feeds the blog and `/our-work`; the existing Facebook, Instagram and Pinterest profiles noted). `social status nationalcloset` reads it, and the CRM sync now reads the brand ("no networks connected"); `/crm/social` says the brand is set up with nothing connected yet.
- **Still owed:** the connect link to the owner, so the Business Profile, Facebook and Instagram are connected (a new link voids the last, so it is made when it is sent). No posts go out until then, and then as drafts for Michael to approve.

## 2026-11-20 — County property records and Metricool in the CRM

- **Asked (Michael):** "include County property records and metricool", alongside the Gusto link.
- **Property records:** a Property record card on every lead's and job's Overview (admin and sales): owner of record, parcel, year built, living area, rooms, lot, appraisal, last recorded sale, and the county's own page. `functions/_lib/property.js` (Census geocoder for the county, then Metro Nashville's parcel layer and Assessor record card, the state's Sumner copy dated Dec 2023, or the Williamson parcels Brentwood hosts), `/api/property`, migration 0092 `property_records` (applied live). The other counties in the area have no open parcel service, so the card links TPAD to look by hand.
- **Metricool:** `/crm/social` (admin, Insights → Social & Google), `/api/social`, migration 0091 (`metricool_*`, applied live), `tools/crm/metricool.mjs sync|status`, launchd `com.zorvalabs.ncc-metricool-sync` daily 7:25 CT (recorded in `~/fleet/cron`, with the `ncc-gusto-sync` task). NCC has no Metricool brand, so the first live sync recorded "no brand" and the page says the company isn't in Metricool yet.
- **Checked:** lookups for 617 Wedgewood Ave (Davidson: 1930, 1,522 sq ft, 3 bed, $627,000), 513 Red River Rd (Sumner) and 201 Century Ct (Williamson); Mt. Juliet answers "no open data, TPAD"; a street-name bug (Red River matched Redstone) fixed to whole words; a sales login gets the card, an installer 403. The Metricool sync dry-run against the Best Pros and NWD brands (nothing written). Both social page states and the property card at 375px with no overflow.
- **Still owed:** Michael's yes to set up the National Closet Company brand in Metricool and send the owner the connect link (`/social`); then its blogId goes in `site.json → social.metricool.blogId`.

## 2026-11-20 — Crew pay and Gusto in the CRM

- **Asked (Michael):** link Gusto's payments, contractors and the rest to the CRM ("build out everything you can"), after moving NCC to per-job contractor pay with no more W-2 payroll.
- **Built:** migration 0090 (crew pay columns on `expenses`, `team_members.gusto_contractor_uuid` with Mike, Riley and Michael linked, and the `gusto_*` tables; applied to the live D1). `/api/payouts` (admin only). A Crew pay card on each job's Overview, a new `/crm/payouts` page (Crew pay & Gusto, in the menu under Sales for admins), a dashboard card when something is owed or a Gusto to-do is due, Gusto tags and four new categories on Expenses. `tools/crm/gusto.mjs` (`status`, `owed`, `mark-prepared`, `unprepare`, `ingest`), and the scheduled task `ncc-gusto-sync`, daily at 7:10 CT.
- **First sync (live):** the three contractors, Riley's $750 payment of Nov 13 (now a paid Contractor pay bill), the two W-2 payrolls ($1,536.24 on Nov 13 and $1,843.47 on Nov 27, paid Payroll bills, so Cash flow has them) and Gusto's seven to-dos. Ran twice to confirm it adds nothing twice.
- **Checked:** at 375px in a local CRM with test data, no overflow and no text under 4.5:1; a sales login gets 403 from `/api/payouts`; the bill matching on a single bill, two prepared bills and no match. Deployed; `/crm/payouts` serves.
- **Still owed:** Michael's standing pay-date rule for contractor payments; until then the daily task reports what is owed and prepares nothing. Gusto: the duplicate company to close, the bank descriptor "McCarthy Enterprises", the 1099 review due Dec 18, the workers' comp quote.

## 2026-11-19 — Proposal check-in to Steve Studzinski

- **Asked (Michael):** email Steve Studzinski from National Closet Company to see if he received the proposal and has any questions.
- **Sent (live data, no code change):** a check-in from hello@ through the CRM (`tools/crm/mail.mjs new`, email_messages #2329, logged on job #82), with the link to PROP-2026-0061 (lead #95, sent 2026-11-18, $8,948.97). The proposal shows one view, 12 seconds after it was sent, which is most likely Yahoo's link scanner rather than Steve.
- **Still owed:** PROP-2026-0061 expires 2026-11-20 (`valid_until`); extend it from the job page if Steve needs more time. Answer his reply when it arrives.

## 2026-11-19 — DMARC reports to hello@ stopped

- **Asked (Michael):** "stop the dmarc emails to national closet."
- **What:** `_dmarc.nationalclosetco.com` (zone `1d51a379…`, record `b77041d0…`) changed from `v=DMARC1; p=reject; rua=mailto:hello@nationalclosetco.com; fo=1` to `v=DMARC1; p=reject`, over the API. The policy is unchanged (spoofed mail is still rejected). Only the daily aggregate reports from Google, Microsoft and others stop going to hello@ and into the CRM's `email_messages`. `fo=1` went too, since it only applies to forensic reports and none were requested. Checked at 1.1.1.1 right after. Receivers cache the record for up to an hour, and Google sends yesterday's report once a day, so one or two more may still come.
- **Still owed:** nothing.

## 2026-11-18 — Terry's three bookings in the CRM

- **Asked (Michael):** add the appointments in Terry's email ("Appointments from yesterday", to michael@leadgendigitalmarketing.com) to the CRM and calendar.
- **In the CRM (live data, no code change):** lead #109 Kristi Kopriva (5436 Old 96, Franklin) and lead #110 Kyle and Scott Stevens (387 Arrow Court, Hendersonville; Kyle's wish list from her email to Terry is on the lead) made by hand; Bijan Jabbari's lead #108 (NLC) given his address, 519 Rochester Close, Franklin. Consultations: #65 Kopriva Mon Nov 23 10:00 (Terry moved it from 9:30 so Michael can make it), #66 Jabbari Mon Nov 23 12:00, both Terry + Michael; #67 Stevens Thu Dec 10 10:00, Terry (Scott meets him; Kyle won't be there). All three leads moved to consult.
- **Sent, on Michael's yes:** the CRM's confirmation with the calendar invite to each customer (email_messages #2289–2291, all sent). The Stevens time, 10:00, is Michael's call: neither email from Terry gave one.
- **Checked:** the three show in `/api/appointments` (the calendar page) and in the subscription feed.
- Still owed: confirm the Dec 10 time with Terry and Scott; if it differs, move #67 (the customer gets a new confirmation from the appointment's page).

## 2026-11-18 — Answering the hello@ mailbox from this Mac

- **Asked (Michael):** "connect to hello@ … gmail to be able to respond to clients."
- **Now:** `node tools/crm/mail.mjs` lists hello@'s inbox (answered or open, newsletters and notifications hidden), shows a message and its thread, and sends a reply or a new letter as hello@ through the CRM's own `POST /api/email-messages`: threaded under the original, in hello@'s Sent folder, logged on the lead or job. Nothing needs `--send` to preview. No new Google access was needed: it reads the D1 the inbound sync fills and signs in to the CRM with `NCC_CRM_PASSWORD`.
- **Checked:** the inbox and `show` read live mail; a reply preview threads under #2268 with the right To and Cc; the CRM sign-in as hello@ (admin) and sign-out work. No test letter was sent.
- **Not possible yet:** marking hello@ mail read in Gmail (the service account holds gmail.readonly and gmail.send; gmail.modify needs the Workspace admin's yes in Admin ▸ Security ▸ API controls first) and opening inbound attachments (the sync keeps none).
- Still owed: nothing.

## 2026-11-18 — The proposal's option reads warmer

- **Asked (Michael):** "in the proposal, make this sentence more pleasant", the option description written earlier today.
- **Now:** "We design, build and professionally install your new custom system. To get ready for install day, please clear out the space and remove the existing shelving. If you'd like any patching or fresh paint, it's best done beforehand, since wall repair and painting aren't part of our service." Same facts as before, in `functions/_lib/proposal-tiers.js` for every new closet proposal.
- **Live data (migration 0089):** the three unsent drafts that carried the old sentence, PROP-2026-0057, -0058 and -0061, have the new one. No sent proposal had it.
- **Deployed.** Still owed: nothing.

## 2026-11-18 — One proposal, one option: no more wall repair and painting

- **Asked (Michael):** "remove the second option on proposals, we no longer offer wall repair and painting. set everything as one proposal, fix contracts and change wording on the site."
- **Proposals (CRM):** `functions/_lib/proposal-tiers.js` now gives every new proposal one option. A closet proposal is "Custom Closet — Design, Build & Professional Install" on the walls-as-is contract (`custom_order`), and its description tells the customer the prep is theirs and that we don't repair or paint walls. Install-only and repair proposals now get their own contract type (they used to get the closet's two options). Gone from the editor: the proposal-type picker, "Rebuild options" and "⧉ Copy Option 1 + Wall Finishing". Gone from the server: the auto-mirrored Option 2 (`autoMirrorOption2`). Templates → Proposal has one option title. The new-proposal dialog on a job reads "Custom closet — design, build & install".
- **Contracts:** no new `wallprep` contract can be made (`/api/contracts`). The walls-as-is contract (D1 row 1) and the code's fallback no longer say "schedule any repairs", only the installation. The wallprep template (row 6) is renamed RETIRED and is no longer a default. While there, the job page's contract-type dialog lost its old blinds wording (custom order, install only, repair now describe closets, cabinets and storage, with this contract's real warranty and payments).
- **Live data (migration 0088, applied to the live D1):** proposal template row 4 is the one-option proposal with the new intro; the "Proposal sent — follow up" mail's subject no longer says "A few options"; the two unsent, unpriced drafts PROP-2026-0057 (Catherine O'Mara) and PROP-2026-0058 (Scott Schroeder) lost their Option 2.
- **Left as they are:** every accepted or expired proposal and every signed contract. Five jobs were signed on Option 2. Three are completed; **Lesia Wood (installing) and Helena Kirkendall (install scheduled) were sold wall repair and paint, and their contracts still promise it**, so their "🎨 Book painter" flags stay. Two old wallprep contract drafts from July (C-2026-0017, C-2026-0019) sit unsent and were left alone.
- **The site:** the home page's "Two quotes, always" block is now "One proposal, one price" with one who-does-what card (you empty the space, remove the old shelving and do any patching or paint; we design, build and install). The FAQ answer to "Do I have to remove my old shelving and paint first?" is now yes, and says we don't patch or paint walls (the FAQPage follows it). `/about` (three places), the Fraley post's FAQ and the "Quotes" row in the comparison table on the seven alternative pages changed to match (the row is gone; `chrome.py` too). Michael's note on the home page says "one honest price" instead of "two quotes". `stage4.py`'s retired /about text is kept in step.
- **Cloe:** a new rule in `site.json → assistant.rules`: no wall repair or painting, one proposal, the customer clears the space first.
- **Checked:** the home block at 375 and 1280 (no sideways scroll), the FAQ schema in `dist/`, and on a local CRM: a new proposal has one option and the new intro, the editor has no picker or copy button, and the customer page shows the one option with "Accept & sign". Deployed with `fleet deploy`; IndexNow took the 11 changed URLs.
- **Assumed:** the customer takes out the old shelving (that was Option 1). The contract still allows a removal or haul-away line if one is quoted.
- **Decided (Michael, same day: "Yes, honor them"):** Lesia Wood's and Helena Kirkendall's wall repair and paint go ahead as signed. Their "🎨 Book painter" flags stay until the painter is booked on each job.
- **Still owed:** book the painter on those two jobs.

## 2026-11-18 — The phone rings Michael Blair, not Anthony

- **Asked (Michael):** "change the phone to ring to 629-298-8241 (Michael)".
- **Found first:** the flow on (615) 488-3575 and (615) 857-5668 no longer rang Anthony. Someone had renamed it "Nashville Home Pros Magazine Default Call Flow" in CallRail and pointed its ring at the saved contact "Terry" (314-809-6297). Michael confirmed the change anyway ("Yes, ring me").
- **Done** through CallRail's web-app endpoints, signed in as Terry in Chrome (v3 can't edit an advanced flow): a new saved contact "Michael Blair" +1 629-298-8241 (`29025`), and the flow's dial step (`186555732`) now points at it (`dest:29025`). Nothing else moved: recording notice, Open schedule, 20 s, screening on (press 1 to take the call), Voice Assist on no answer and after hours. Terry's contact still serves both companies' "Default Call Flow", untouched.
- **Checked:** v3 reads both trackers back on the flow with `dest:29025`.
- **Still owed:** one test call to 488-3575 in open hours (press 1 to answer; let one ring out to hear the agent).

## 2026-11-18 — Anthony Potts removed from the CRM; hello@ is Michael Blair

- **Asked (Michael):** "remove Anthony Potts from the crm. hello@nationalclosetco.com is now Michael Blair." and a new CRM password for that login.
- **Done in the live D1:** Anthony's team row (#4) deactivated the way `/crm/team` does it, and taken off any future visit; his 4 jobs and past visits keep him as history. His row's email is now `anthony.potts.removed@nationalclosetco.invalid`, because `auth.js` ties a login to the team member with the same email and hello@ would otherwise still resolve to him. The hello@ login (`admin_users` #1, admin) is named Michael Blair, has the new password (`setup-admin.mjs`), and all 248 open sessions on it were signed out, so no device still signed in as Anthony stays in. `NCC_CRM_PASSWORD` in `~/.env` holds the new password.
- **Checked:** the new password signs in on nationalclosetco.com (200), a wrong one gets 401, and `/api/team` lists Michael Blair, Mike Cornwell, Riley Woodhouse and Terry McCarthy. Docs (`CLAUDE.md`, `docs/crm.md`) and a comment in `functions/api/team/index.js` updated; nothing deployed (no page or behavior changed).
- **Still owed:** CallRail's flow "NCC Ring Anthony then Agent" still rings Anthony's cell (615-706-7701) for 20 s in open hours. Change who it rings only on Michael's word.

## 2026-11-18 — Exempt from the page per city and per service

- **Asked (Michael):** record the exemption for our agency sites and the apps.
- **What:** `site.json` → `"serviceArea": false` with `serviceAreaWhy` giving the reason. `fleet audit` now checks every live site for a page per city within 30 miles and a page per service (seo-standards §19, `~/fleet/bin/service-area.mjs`), and it no longer asks this site. Nothing on the site changed, so there was no deploy.
- **Still owed:** nothing.

## 2026-11-18 — US federal holidays on the CRM calendar

- **Asked:** Michael, 2026-11-18: "show US national holidays on the calendar."
- **Done (`crm/calendar.html`, `crm/crm-app.css`):** the eleven federal holidays (New Year's Day, Martin Luther King Jr. Day, Presidents Day, Memorial Day, Juneteenth, Independence Day, Labor Day, Columbus Day, Veterans Day, Thanksgiving, Christmas) are worked out in the page for any year (`holidaysOn` / `holidaysOfYear`), so there is no list to keep up. A fixed-date holiday on a weekend also marks the weekday it is observed ("Christmas Day (observed)"), including New Year's observed on December 31. On a desktop each holiday is a red ★ line under the day number, not an event: it takes none of the three event slots and blocks nothing. On a phone the day number turns red with a star. The day view names it ("★ Thanksgiving Day, a US federal holiday"), and the legend has "★ US holiday". Nothing is stored, nothing goes to the phone feed (`.ics`), and install slots are unchanged. The red is the existing `--danger-text`: 5.74:1 on a plain day, 5.46 on another month's day, 4.73 on today. Stylesheet pin on the calendar ncc126 → ncc128.
- **Checked** on the local D1 at 1280 and 375 (November 2026 shows Veterans Day and Thanksgiving; no sideways scroll at 375), and the 2026–2028 dates against the federal schedule. Deployed.
- **Still owed:** nothing.

## 2026-11-18 — The check failures cleared; breadcrumbs, call sources and CRM contrast live

- **Asked:** Michael, 2026-11-18: "Yes, fix them". This clears the `site-kit check` failures that held back the breadcrumb deploy below.
- **Call leads carry their source** (`functions/_lib/calls.js`, `functions/api/callrail.js`). `callVisit()` reads CallRail's call object (source and medium mapped onto the /traffic channel names, ad click, landing page, device, the caller's area). The mapping is the same one charlotteslandscapers' `/api/callrail` uses. `leadFromCall` puts it on the lead row through `saveVisit`, for the webhook and for the CRM's "make a lead" button. The phones alert gets the "Where this lead came from" block, with the channel on the subject. A call with no website session behind it reads "Phone call, no website visit on record" in the alert, not the form-cookie note.
- **`/api/inbound/lead` and `/api/intake/lead` were already right.** They are server to server, with no browser behind them. GoHighLevel's source fields go on the row and into the mail, and the sister site's `visit` is saved from the payload. The check misread them as blind, so site-kit's check was fixed to recognize them (site-kit CHANGELOG, 2026-11-18).
- **Assistant:** Cloe was complete, but the check looked for `public/assets/js/` and `migrations/`, and this repo keeps them in `assets/js/` and `crm/migrations/`. Also fixed in site-kit's check.
- **CRM contrast** (`crm/admin.css`): a new `--color-brass-ink` (#A34927, Cloe's accent) for the table headers and the calendar day heads (5.0:1 on bg-2) and for the calendar events' background (white on it is 5.9:1). Before, they were 3.07:1 and 3.63:1. The pending event's gold (#c9a158) is unchanged. Not looked at in the signed-in CRM; the ratios are computed.
- **Meta pixel `<noscript>` images:** `alt=""` on the 19 city pages that lacked it. They are tracking pixels, not content.
- **sameAs:** the 19 city pages and `tools/site-build/sections/head.html` now name the Business Profile as `https://maps.google.com/?cid=4722376017013072809`, the URL the home page uses, instead of a `place_id` search URL.
- **Deployed** with `fleet deploy nationalcloset`, and IndexNow accepted 69 URLs. The check passes with warnings only. The edge served the old Franklin page for a few minutes after the deploy; with a cache-buster it showed the keyword crumb at once.
- **Still owed:** nothing from this change.

## 2026-11-18 — Breadcrumbs rooted at a keyword, not "Home" (deployed later the same day)

- **Asked (Michael):** "all sites present and future should use bread crumbs and never use Home for the homepage it should be a keyword that makes sense."
- **What:** the root crumb on all 69 indexable inner pages (about, reviews, faq, gallery, our-work, privacy, service-areas, the 21 city and cabinet/pantry pages, the 8 alternative pages, closet-cases, warranty, work-with-us and the posts) is **Custom Closets in Nashville**, in the visible crumb and in the BreadcrumbList. The visible crumb is now `<nav class="crumb" aria-label="Breadcrumb"><ol>` (was a `<p>` with "Home /"), styled in `css/styles.css` and `tools/site-build/sections/head.html` with the existing muted color, clay hover, a "/" separator, wrapping on a phone and a 44px tap row. `tools/site-build/chrome.py` (`phero`, `breadcrumb`, `CRUMB_ROOT`) now writes it for every page the factory builds, so a new page gets it. The stylesheet pin moved ncc133 → ncc134. Home page, 404, thank-you, calc, book, free-design and the CRM are untouched. `site-kit check` Breadcrumbs: green.
- **Not deployed:** `site-kit check .` fails older, unrelated items (lead source in three CRM functions, the assistant widget and migration, CRM contrast, 19 images without alt, sameAs on the 19 city pages carrying a Maps search URL); none touched here. This goes live with the next deploy.
- **Still owed:** those check items; then deploy.

## 2026-11-17 — The install date opens a calendar and saves only on Save

- **Asked:** Michael, 2026-11-17: "when clicking the install date field it should bring up a calendar to choose a date. Also when scheduling the install date in the mobile version it just chooses today and books it."
- **Why it happened:** the field on a job's action card was a bare date input that saved on its first `change` event. On a phone, opening the picker fills in today and fires that event, so the job was saved for today, moved to Installing, and could raise the 25% scheduling invoice before anyone had picked a date. On a desktop, Chrome opens the calendar only from the small icon, not the field.
- **Done (`crm/project.html`):** the field is now a button showing the date (or "Pick a date"). Clicking it opens a dialog whose calendar opens at once on a desktop (`showPicker()`) and on tap on a phone; nothing saves until **Schedule** / **Save date**, and Cancel or tapping outside leaves the job as it was. The "Invoice the full remaining balance" checkbox moved into the dialog. Before a job is installing the earliest date is today; on an installing or completed job any date can be corrected. Checked on a local D1 at 1280 and 375: a change event alone saves nothing, Schedule saves and moves the job to Scheduled, Cancel saves nothing. Deployed. `docs/crm.md` updated.
- **Owed:** nothing. Any job booked for the wrong day from a phone before today needs its date set again by hand.

## 2026-11-16 — Terry's address is his Yahoo

- **Asked:** Michael, 2026-11-16: "replace terry@nationalcloset with Terry McCarthy's yaho email."
- **Done:** tmccarthy33@yahoo.com (his address in `~/fleet/docs/reference/billing.md` and `email.md`) replaces terry@nationalclosetco.com in three places: `CALL_ALERT_CC` in `wrangler.toml` (the copy on the voicemail and missed-call mail; deployed), his `team_members` row (#3, so assignment and consult-brief mail reach him) and his CRM sign-in (`admin_users` #2, admin). The two had to change together: `auth.js` matches a login to its roster row by email. His password is unchanged; he now signs in with the Yahoo address. Manuals updated (`CLAUDE.md`, `docs/crm.md`, fleet `callrail.md`).
- **Owed:** tell Terry he signs in to `/crm` with his Yahoo address now (last sign-in was 2026-10-05).

## 2026-11-16 — Three jobs marked Completed with no mail to the client

- **Asked:** Michael, 2026-11-16: "mark wanda askew, derek smith and tyler marlowe complete without sending the client an email."
- **Done in D1, not through the CRM's Complete:** the CRM's status change sends the "Completed" stage email and runs `billOnCompletion`, and the review-request sweep mails a completed job 12 h later. So jobs 52 (Tyler Marlowe), 66 (Wonda Askew, "Wonda" in the CRM) and 69 (Derek Smith), all at Installing since their October installs, were set `status='completed'` with `review_requested_at` stamped, so no review request goes either. Every invoice on the three is paid, so nothing was owed. Each has an `activity_log` row `status-completed` saying it went without mail.
- **Owed:** nothing. If Michael wants their reviews asked for later, clear `review_requested_at` on those jobs (the sweep only takes jobs completed within 45 days).

## 2026-11-16 — Scott Schroeder's deposit check recorded on his invoice

- **Asked:** Michael, 2026-11-16: "Did Scott book?" then "He paid by check. Mark it".
- **Found:** Scott Schroeder (job 77) signed C-2026-0035 on 10-23 and paid the deposit by check #1095 on 10-26, but the check was recorded on the contract only (`deposit_paid_method` "ck#1095"). His deposit invoice INV-2026-0042 ($1,539.50) stayed open and the job stayed Proposed. With Stripe back the same day, that invoice could have been paid online a second time.
- **Done:** canceled the invoice's live PaymentIntent (made earlier today when the invoice API was checked; never paid). Recorded Check · #1095, dated 2026-10-26, through the CRM's own Record payment (`mark_paid`, `send_receipt: false`): the invoice is paid, the contract reads Check · #1095, and the job is booked (`contracted`). Scott got no email; the office got the usual "deposit received" alert at hello@. The 50¢ gap between the contract's deposit ($1,540.00) and the invoice ($1,539.50) is rounding; the invoice is settled in full.

## 2026-11-16 — Stripe reconnected: invoices can be paid online again, or by check

- **Asked:** Michael, 2026-11-16: "reconnect the stripe account and make the incloicing work again" (then "you have an api").
- **What was off:** on 2026-10-21 (Michael: "remove the connection to stripe and just set invoices to accept a check") Stripe was taken out: `_lib/stripe.js` and `/api/stripe/webhook` deleted, the Pages secrets and the publishable key removed, Stripe's hosts out of the CSP, the live webhook `we_1TdHFBFwmijYgch1BjjjYtxE` disabled. Invoices could only be paid by check.
- **Restored from that commit (d57ee0d), on top of everything since:** `_lib/stripe.js`, `/api/stripe/webhook`, the Payment Element on `/invoice/` (card, Link, bank transfer (ACH)) with "I'll pay by check instead" kept under it, the processing/failed paths for ACH, the CRM's Resend bank verification, the pay link and the Record payment methods (Check first among cash, card in person, Venmo/Zelle, ACH, other), the CSP, `STRIPE_PUBLISHABLE_KEY` (live) in `wrangler.toml`. Kept from later work: the deposit at 50% with no materials floor and no cost math (`financials.js`, the contract terms in `lifecycle.js` and `contracts/index.js`), the Red River Road address and (615) 488-3575 (also put into the restored bank-verification mail and invoice page).
- **Wording, everywhere it said check-only:** the invoice email, the part-payment receipt, the CRM invoice footer, the contract email and contract terms, the proposal page, the FAQ on the home page and `/faq` (and the factory: `7-faq.html`, `head.html`), `/privacy` (the Stripe paragraph back, dated November 16, 2026), `calc.html`, the job's Invoices tab, and Cloe's payment rule (`site.json → assistant.rules`): online by card, bank transfer or digital wallet, or by check payable to James Blair. No prices added.
- **Keys:** Pages secrets `STRIPE_SECRET_KEY` = `NCC_STRIPE_SECRET_KEY_LIVE` and `STRIPE_WEBHOOK_SECRET` = `NCC_STRIPE_WEBHOOK_SECRET_LIVE`, production and preview. Webhook `we_1TdHFBFwmijYgch1BjjjYtxE` re-enabled (`payment_intent.succeeded`, `.processing`, `.payment_failed`). Account `acct_1TdEjnFwmijYgch1` (National Closet Company): charges and payouts enabled.
- **Checked:** on the local CRM with the sandbox keys, a test invoice ($123.45) loaded the Payment Element; confirmed with Stripe's test card, the page came back "Payment received" and the invoice was paid, `card`, Stripe's fee in `fee_cents`; the local webhook took a correctly signed event (200) and refused a bad signature (400). Test rows removed. Live: deployed 5caeba75, then 80330db1 with Cloe's rule; `/api/public/invoice/<token>` 200, the unsigned webhook 400, `js.stripe.com` in the CSP, `/privacy` reads the Stripe paragraph. Opening Scott Schroeder's open deposit INV-2026-0042 ($1,539.50) through the API made its live PaymentIntent (`requires_payment_method`, card / link / us_bank_account), which is what his first visit would have done; nothing was charged or sent. Submitted (3 URLs).
- **Not verified:** a real live payment, and a live webhook delivery from Stripe. The webhook secret in `~/.env` is the one saved with that endpoint, but Stripe cannot show it again to compare; if the first live payment's webhook fails, the invoice page's own sync still marks it paid on return, and rolling the secret in the Stripe dashboard and putting the new one in fixes it.

## 2026-11-16 — Lead check: Steve Reed was there; Kelly Jordan added

- **Asked:** Michael, 2026-11-16: "check that all leads made it to the CRM. I don't see Steve Reed listed".
- **Steve Reed** is lead 106 (website form, 2026-11-10, Home Office). Anthony set him to Lost on 11-11 with the note "customer cancelled appointment via email". The Leads page hides Lost, Booked and Installed unless the status filter asks for them, so he drops off the default list.
- **Checked against the sources:** every website lead since 10-31 got its acknowledgment mail and is in `leads`. `lead_drops` is empty since 10-15. Every call CallRail logged on 488-3575 and 857-5668 since the webhook went in is in `calls`. Missing ids: 98 was the NLC test (deleted, logged 10-28); 101 and 103 have no acknowledgment mail, contact or activity, so they were not website leads.
- **Added:** Kelly Jordan, lead 107 (`crm-manual`, status New): master closet, Lebanon. He called Michael's cell on 11-11 because the magazine number said disconnected; Michael emailed it to hello@ and Terry, and it never reached the CRM. No mail went to him.
- **Found:** on 2026-11-12 at about 9:40 CT someone on Terry's account disabled the tracker that held (615) 392-1316 (no number on it since). The same morning they switched the old (615) 857-5668 back on, which rang Anthony for 10 s and then went to voicemail. Nothing in our records did either.
- **Phones (Michael, 2026-11-16: "both the old number and new number from callrail should point to NCC"; "The number on the site stays as the main number"):** (615) 857-5668 now runs "NCC Ring Anthony then Agent", the same flow as (615) 488-3575. This was done over v3 with `PUT /trackers/TRK01a1598b8c95750fb93e519c5db8e758.json` and `{"call_flow":{"type":"advanced","uuid":"8cc975a5-…"}}`; `id` is refused with "Advanced call flows can only be set by UUID". Both trackers read back the flow's first step `CRS01a1cc048d…`, and no extra fallback tracker appeared. 488-3575 stays the site's number, so the site is unchanged. The webhook doesn't filter by number, so the agent's intake from either number becomes a lead. `CLAUDE.md`, `docs/crm.md` and `~/fleet/docs/reference/callrail.md` updated.
- **Owed:** a test call to 857-5668, letting it ring out to the agent. Ask Terry whether dropping 392-1316 was on purpose.

## 2026-11-11 — The phone agent goes live on 488-3575

- **Asked:** Michael, 2026-11-11: "Only 488-3575".
- **Changed:** "NCC Ring Anthony then Agent" was assigned to (615) 488-3575 in CallRail. Its tracker now runs the five steps: greeting → schedule → dial Anthony 20 s → agent, and the agent at once after hours.
  - (615) 392-1316 stays on "NCC Phone Menu".
  - Assigning it made CallRail add a tracker of its own, "Voice Assist Fallback" (615) 469-2734, which runs only the agent. It was left as is. It may count as one more number on the plan.
- **Told:** email to hello@ and Terry (Michael: "send an email to terry mccarthy and anthony … explaining the system and how it works and how anthony should answer"), sent from michael@nashvilleswebdesign.com, message `1a1cc13fc3ebf7ad`; the same letter to Terry's tmccarthy33@yahoo.com on Michael's word, message `1a1cc149c3e01295`. It covers:
  - open and after hours;
  - press 1 to take a call;
  - what the assistant asks and never says;
  - the email and the CRM lead;
  - calling back the same day;
  - the magazine number keeps the menu.
- **Owed:** a test call. Ring 488-3575 and let it ring out, then check `/crm/calls` and hello@.

## 2026-11-11 — The phone agent: ring Anthony, then the agent

- **Asked:** Michael, 2026-11-11: "also add the ai agent like we did for the lead gen sites, but make it the number ring to anthony first, then the agent picks up if there's no answer." He chose:
  - drop the menu;
  - after hours, the agent answers at once.
- **In CallRail (Terry's account, as Terry):**
  - **The new advanced flow:** "NCC Ring Anthony then Agent" (`8cc975a5-3ff5-4a96-a9b0-0ef43dfdb40f`).
    - It plays "This call may be recorded".
    - In open hours (weekdays 8–6, Saturday 9–4) it rings Anthony's cell for 20 s with "Prevent voicemails" on.
    - Then, and at any hour outside those, Voice Assist takes the call.
  - **What the agent knows and says:** its business profile, greeting, instructions and intake questions were rewritten from the site's facts. It replaced an older "Ashley" greeting.
    - It keeps the standing calls: no prices, no visit times, no financing, a designer calls or texts to set the visit, and it says it is a virtual assistant when asked.
    - It asks: name, callback number, existing job or new, what space, address, email, how soon.
    - The record is `callrail/voice-assist.json`.
- **In the CRM:**
  - **Migration 0087 (applied):** `calls.agent` and `calls.intake`.
  - **`/api/callrail`** reads the agent's answers (`voice_assist_message`) and adds them to what earlier webhooks saved, never wiping them.
  - **A new project from a new number** becomes a lead (`source_page` "phone agent", with the caller's own name, number, email, address and space). An existing job is marked service.
  - **One mail:** "Phone agent took a call" goes to hello@ with a copy to Terry.
  - **`/crm/calls` and the lead page** show "Phone agent" and the answers. The "Menu" column is now "Reason".
  - Pin `ncc120`. Deployed.
- **Checked:** locally, with signed sample webhooks:
  - A post-call without answers sends nothing.
  - A later call-modified with answers makes the lead and the mail, once.
  - A call Anthony answers makes neither.
  - Live: the columns exist, and an unsigned webhook gets 401.
- **Owed:**
  - **Assign the flow to the numbers:** (615) 488-3575 (on "Default Call Flow", which was already off the menu) and (615) 392-1316 (still on "NCC Phone Menu"). This waits for Michael's word, then a test call.
  - **Tell Anthony** he presses 1 to take a call, or it goes to the agent.
  - **Confirm the webhook shape** from the first real intake.

## 2026-11-11 — Cloe's call-backs count as leads

- **Asked:** Michael, 2026-11-11: "Yes, add it" (count Cloe's call-backs as a lead in GA4).
- **Changed:**
  - Once `/api/contact` saves a call-back (`success:true`), the widget sends the window event `ask:lead`. `js/main.js` takes it and fires what a form lead fires:
    - enhanced `user_data`;
    - GA4 `generate_lead` (value 1 USD, `form_location` "chat: Cloe");
    - the Ads "Submit lead form" label;
    - Meta `Lead`.
  - The form's enhanced-data code moved into `setUserData()`, shared by both paths.
  - The widget used to show "Sent" on any HTTP 200. A bot drop (`{ok:true}` without `success`) now shows the phone number instead, and fires nothing.
  - The call-back card names the business even before the search index loads.
  - Pin `ncc133`.
  - Both widget changes went into site-kit too.
- **Checked:** local, with the functions over a local D1 and the tags stubbed:
  - A saved call-back fired `user_data`, `generate_lead`, the Ads conversion and Meta `Lead`, once each.
  - A stubbed `{ok:true}` reply fired nothing and showed "Sorry, that didn't go through" with the phone number.
- **Owed:** `/api/pv-event` (the widget's beacon still 404s, harmlessly). Cloe's own Anthropic key.

## 2026-11-11 — Cloe, the chat assistant; the forms down to name and phone; the hero tightened

- **Asked:** Michael, 2026-11-11: "add the ai chat bot to the site with the new instructions for popup. name her Cloe. also shorten the form to generate more leads and Keep site branding and headline; only tighten spacing so the call to action is clear and above the fold, especially on mobile."
- **Cloe** (`docs/assistant.md`):
  - What it is: site-kit's assistant, copied in as `assets/js/assistant.js`, `functions/api/ask.js` and `scripts/assistant-index.mjs`. `build.mjs` injects it on 70 public pages; not on `/free-design`, the CRM or the customer's pages.
  - The chat standard: the card "Hi, I'm Cloe. Any questions?" appears 3 s after the first scroll and once a visit, and × hides it for 7 days. It has the voice block and keeps the focus in the box.
  - Her rules: no prices, no online booking, no financing, no Murphy or wall beds.
  - Infrastructure: model `claude-sonnet-5` (`ASSISTANT_MODEL`). The Pages secret `ANTHROPIC_API_KEY` holds the estate's shared key for now. D1 `assistant_log` (migration 0086, applied).
  - Call-backs from the chat post to `/api/contact` with `source_page` "chat: Cloe".
  - On phones the launcher sits above the call bar.
  - site-kit gained the `assistant.persona` option for the name (site-kit e457355).
- **Forms:**
  - Every lead form (37 pages and the home hero) now asks for name and phone only; "What space?" is optional. The email field is gone (the 2026-10-05 four-field rule is reversed), and the optional thank-you step still offers email and address.
  - `/api/contact` requires name and phone, and checks an email only when one is sent. It also accepts the chat's call-back fields.
  - The partner form (`work-with-us.html`) is unchanged.
- **Home hero:**
  - Same branding, headline and slogan; the margins and padding are tightened.
  - The form card reads "Start your free closet design", with name and phone side by side and the button "Request my free design →".
  - At 375×812 "Book my free design visit" sits at 555–605 px (was 604–660). At 1280×800 the hero buttons end at 792 px (were 833) and the form button at 740.
- **Found and fixed:**
  - **A stylesheet bug since 2026-09-17:** `css/styles.css` line 798 opened `@media (min-width: 940px) { @media (prefers-reduced-motion: reduce) {` and never closed it. Every rule after it applied only on desktops with reduced motion. That broke `/about`: its grids and area chips never applied, and the page scrolled sideways at 375 (597 px wide). It is closed now, and `/about` fits.
  - **`_lib/lead-alert.js` from this morning's API-key work (c4d3f9f):** `via` was read before it was declared, so every `/api/contact` lead returned 500 after saving and sent no alert. It was never deployed (production was 178accd until this deploy; the live D1 has no lead since 2026-11-10). Fixed before this deploy.
  - Asset pin `ncc131` → `ncc132` on every page and in `chrome.py`.
- **Checked:**
  - Local, with the functions over a local D1: the card shows after a scroll; its button opens the chat with the focus in the box; the chat call-back and the short form both save (`success:true`); a missing phone gets 400. No horizontal scroll at 375 on the home page or `/about`.
  - Live after the deploy: the widget is on the home page and not on `/free-design`, and the card shows at 375. Cloe answered the five standard questions in a warm voice with no prices, said she is the site's assistant when asked, declined the pizza question and confirmed Hendersonville. No live form or call-back was sent.
  - Submitted: 36 URLs to IndexNow; the sitemap was resubmitted to Search Console and Bing.
- **Owed:**
  - Cloe's own Anthropic workspace and key (one per client).
  - GA4 `generate_lead` for chat call-backs.
  - `/api/pv-event` for the widget's beacon, which 404s harmlessly.

## 2026-11-11 — API keys for outside programs to post leads (GoHighLevel)

- **Asked:** Michael, 2026-11-11: "is there a way for another program to insert leads into our crm? Like an API Key from us?", then "leads would be from gohighlevel".
- **Added:**
  - `POST /api/inbound/lead` (`functions/api/inbound/lead.js`): takes our field names or GoHighLevel's Webhook payload (`full_name`, `address1`, `customData`, `attributionSource`), saves the contact and the lead (brand NCC, `source_page` = the key's source), then sends the staff alert "New lead from GoHighLevel — name". No customer acknowledgment, no spam checks (the key is the gate). A resend of the same GoHighLevel `contact_id` answers with the saved lead.
  - Per-program API keys: table `api_keys` (migration 0085, applied to the live D1), only the SHA-256 stored; `functions/_lib/api-keys.js` reads the key from `Authorization: Bearer`, `X-API-Key` or `api_key` in the body/`customData`. `tools/crm/api-key.mjs create|list|revoke`.
  - Key #1 "GoHighLevel" (source `gohighlevel`), in `~/.env` as `NCC_GOHIGHLEVEL_API_KEY`.
  - `_lib/lead-alert.js` takes `lead.via` for the outside program's subject, heading and intro; website alerts are unchanged.
- **Unchanged:** `/api/intake/lead` (the NLC site's shared secret) and the website forms.
- **Checks:** against a local D1 loaded with the schema and every migration: no key 401, GoHighLevel payload with the key in `customData` saved with every field mapped, resend `duplicate: true`, Bearer + JSON and `X-API-Key` + form-encoded saved, no name 400, wrong key 401, GET 405. Live after deploy: a wrong key 401; the real key passed to validation (400 on an empty body), so no test lead or alert went out.
- **Owed:** the GoHighLevel workflow (trigger → Webhook action to the URL above with Custom Data `api_key`, `interest`, `message`), set up by whoever runs that account, then one real lead watched into the CRM. `docs/crm.md` → Inbound leads has the steps.

## 2026-11-09 — Google Ads readied for a relaunch (still paused)

- **Asked:** Michael, 2026-11-09: "go ahead and make all recommended changes to the ad", after the plan drafted for Terry (prices out, call number, broad match in fewer groups, a cabinets group).
- **Changed in customer 8968122786** (`scripts/ads-relaunch-prep-2026-11-09.mjs`, validated, then `--apply`, one atomic batch of 61 operations):
  - Four new ad groups, all broad match, one RSA each with no price and no phone number: **Closets** (18 keywords → `/free-design`), **Pantries** (7 → `/custom-pantry-nashville`), **Garage, Laundry & Wardrobes** (6 → `/free-design`, the old group's ad text, which carried no price) and the new **Custom Cabinets** (8 → `/custom-cabinets-nashville`). No city-name keywords: the five-county presence targeting covers them.
  - The six phrase-match groups are paused and renamed "(old, phrase)", intact as history. Their ads still say "Walk-Ins From $2,500", "Walk-In for $6,700, Not $17K" and the like, so never re-enable them as they stand. "Ad group 1" stays paused.
  - The price asset "NCC starting prices" is unlinked from the campaign (the site has carried no prices since 2026-11-08).
  - The call asset is (615) 488-3575 (asset 437809197683, counted by "Calls from ads (30s+)") at campaign and account level. The agency line (629) 298-8241 (asset 387791012088) is unlinked from both. This settles the call-asset item of 2026-10-29.
  - The WhatsApp message asset, which pointed at the agency line, is unlinked.
  - The campaign negative "kitchen cabinets" (broad) is removed so the cabinets group can serve; 186 negatives remain.
- **Unchanged:** the campaign is still **paused**; $130/day, Maximize Clicks with the $14 ceiling, Search only, the five counties, 6 a.m. to midnight, the sitelinks, callouts and snippet, the conversions. The daily guard and cutover scripts touch none of this.
- **Checked:** read back over GAQL: campaign PAUSED with the $14 cap; the four new groups ENABLED with 39 broad keywords and their ads in review (`REVIEW_IN_PROGRESS`); the only call asset at either level is (615) 488-3575; no price or message asset on the campaign.
- **Owed:** the relaunch itself, only on Michael's word and after the terms are split with BCI (`docs/google-ads.md`). Watch the four new ads clear review. After the first weeks, read the search terms the broad keywords match and add negatives.

## 2026-11-09 — "Text a photo" removed from the site

- **Asked:** Michael, 2026-11-09: "remove the text us a photo from the site".
- **Removed:**
  - The "📷 Text a photo" button in the phone action bar on all 72 pages. The bar is back to two buttons, Call and Book a visit (`mobicta--3` dropped).
  - The floating "Text us a photo of your closet" pill on desktop, and the code in `js/main.js` that added both to any page missing them (`?v=ncc131`, `PIN` in `chrome.py`).
  - The "Text us a photo of your closet" button beside "Book my free design visit" on the home page and `/free-design`, and in the retired estimator in `chrome.py`.
  - The privacy page's line about "Text a photo" (`privacy.html` and `stage5_privacy.py`).
  - The CSS for the pill and the photo button (`styles.css`, re-synced into `index.html`).
- **Kept:** the `sms:` click event in `main.js` (no sms link on the public pages now, so it is idle) and the call button.
- **Checks:** no "Text a photo" or "photo of your closet" left in `dist/`; browser pane at 375 (two-column bar, 187px each, no horizontal scroll) and desktop (no pill). Deployed and submitted (IndexNow 2 URLs).
- **Also:** emailed Terry McCarthy (tmccarthy33@yahoo.com) the two logos, `img/ncc-logo.png` (full) and `img/ncc-logo-nc.png` (NC mark), on Michael's word. Both are web files (652px and 240px); there is no larger source in the repo.

## 2026-11-08 — No prices anywhere on the public site

- **Asked:** Michael, 2026-11-08: "remove pricing". Asked which prices, he picked "All prices sitewide": the pricing guide tables, the home page estimator, the city and competitor pages, and the posts with their short answers. The $6,700 walk-in and the national brands' $12,000–$17,000 quotes go too.
- **Home page:**
  - The hero "ballpark" form is now "Start your free closet design". The space and size taps still fill `project` and `msg` (now "Design request from the homepage: Pantry, large."), and the name, phone and email are still required.
  - Saving, `success:true` and the tags are unchanged. The success panel thanks the customer instead of showing a range.
  - The price tiles and the estimator gave way to "How we price a custom closet": what sets the price, the 50/25/25 terms, and the two buttons.
  - Also changed: the "from $1,000/$2,000" hero chips, the $2,290 reach-in caption, the $6,700 post card, and the FAQ ranges. "Real homes · real prices" is now "Real homes · designed in 3D first".
- **`js/main.js`** (`?v=ncc130`, and `PIN` in `chrome.py`):
  - The estimator code is gone, along with the hero's `RANGES` and `money()` and the success handler's range output. `ballpark_space` still fires.
  - The texting pill says "a designer texts you back". The prefilled text on every page now reads "can you help?" instead of "what would it run?".
- **Pricing guide** (`/custom-closet-cost-nashville`):
  - Retitled "Custom Closet Cost in Nashville: What Sets the Price" (title, h1, og, headline, description).
  - The price table, the figure captions' ranges and the estimator section are gone.
  - New sections: "Why don't we publish a price chart?" and "Where does the money go in a closet?". Its four FAQ answers about cost were rewritten.
- **Other pages:**
  - `/faq`: eight answers rewritten, including Home Depot's published ranges and the "$2,000 walk-in" payment example.
  - `/about`, `/our-work` (description, eyebrow, captions) and `/gallery` (two alt texts and captions).
  - `/custom-pantry-nashville`, `/custom-cabinets-nashville` (the "we publish starting prices" lines), `/privacy` (the ballpark mention) and `llms.txt` (a Pricing section that says we don't publish prices).
  - The 19 city FAQs (both cost answers).
  - All 8 competitor pages: the "starting prices published" row, the $6,700 figure card with its alt text, and a separate FAQ answer on each. `/california-closets-alternative` also lost its range table and the "price ranges" in its descriptions.
- **`/free-design`:** the tiles, the estimator, the "$6,700" lead and the "Walk-in closets from $2,000" check are gone, and so is the JSON-LD `Offer` with `"price": "1000"`.
- **Posts:** 24 posts edited, with the slugs unchanged.
  - Six retitled (title, h1, og, headline, breadcrumb, and the `/closet-cases` card and Blog node): large-walk-in-closet-6700, fake-discounts-65-percent-off, california-closets-cost, custom-closet-cost, contractor-cost-to-build-a-closet and closet-installation-cost.
  - 20 short answers in `short-answers.json` rewritten without figures.
  - The TL;DRs in `tldr.json` too (19 cities, California Closets, cost guide, pantry, closet-cases).
  - `contractor-cost-to-build-a-closet` also lost the Tennessee license dollar thresholds; it now points to the state board.
  - `affordable-custom-closet-company` gives the FTC Cooling-Off Rule as "a qualifying sale".
- **Pictures:** `blog-no-fake-discounts` was a "$12,800 vs $5,350" comparison graphic, used as the fake-discounts post's OG image and its `/closet-cases` card. It is now cropped to the closets: both rooms with "VS" for the OG, ours alone for the card (with new alt text). The other cost-page OG images carry no figures.
- **Kept:** percentages (a competitor's "40% off", the 65%→54% arithmetic, 50/25/25), the FTC "$25 or more" in three posts, `"priceRange": "$$"`, `calc.html` and the customer's token pages. The rule is now in `CLAUDE.md` and `docs/content.md`.
- **Checks:** `dist/` holds no dollar figure outside `crm/`, `calc.html` and the Cooling-Off threshold. `chunks.mjs` 61/61 clean; `blog-post answers` 29/29; `blog-post check` passes on three edited posts. The site-kit repeated-sentence count went from 63 to 61, and its ✗ items are all older ones.
  - Browser pane: the home form at 375 (taps reveal the steps and fill the fields; not submitted, the D1 is live), the pricing section at 1280 and the cost guide at 375 (no horizontal scroll).
  - Deployed twice (the second for the cropped pictures) and submitted: IndexNow took 61 URLs, then 1.
- **Still owed / follow-ups:**
  - `/blog/large-walk-in-closet-6700` still has "6700" in its URL. A 301 to a new slug is Michael's call.
  - The text OG cards for `contractor-cost-to-build-a-closet`, `closet-installation-cost` and `what-closet-company-does-costco-use` still print the old titles and the phone number 629-298-8241, not 615-488-3575.
  - The lead mail and the cron Worker's mail carry no price range (checked); the CRM's quotes, invoices and contracts show real money by design.

## 2026-11-08 — TL;DR and chunks on every content page

- **Asked:** Michael, 2026-11-08: "make sure that all posts and content going forward have TLDR and we are using content chunking. this is the new standard for SEO, AIO, AEO, GEO", with our own sites retrofitted first (`~/fleet/docs/content-standards.md` §5a).
- **TL;DR on 32 pages:** the 19 city pages, the 8 competitor pages, `/custom-cabinets-nashville`, `/custom-pantry-nashville`, `/warranty`, the pricing guide (`/custom-closet-cost-nashville`) and `/closet-cases`. Each is two to four sentences, 61–87 words, written from that page's own text with nothing added. The 19 city TL;DRs share no sentence with each other, even with the town names swapped. The 29 posts already had theirs (2026-10-14) and keep the label "The measured answer".
  - The text lives in `tools/site-build/tldr.json`; `stage4.py → sweep_page_tldrs()` renders the box labeled TL;DR as the first thing in `.prose` (above the filters on `/closet-cases`), marks the text `data-short-answer`, sets `speakable` on the page's WebPage node, and makes the TL;DR the Article `abstract` on the pricing guide. The 21 pages with no WebPage node got one, with `dateModified`.
  - CSS: the label and text rules for `.answer-box` no longer need `.prose` (the index's box sits outside it); `.answer-box .answer-box__label` keeps the label's clay color against `.prose p`.
- **Chunks:** 17 pages fixed and nothing padded. Facts, URLs, titles and meta are unchanged.
  - Seven sections over 300 words, in six posts, were split at the next question they answer: `best-closet-company` (two new h2s), `closet-shelf-depth-12-vs-14`, `closet-systems-compared` (two h3s), `custom-pantry-design`, `fake-discounts-65-percent-off` and `see-your-closet-in-3d`.
  - Twelve paragraphs over 120 words were broken at a sentence. One of them is the fake-discounts hero lead, now two lead paragraphs. Another is the limited-warranty clause on `/warranty`, whose words are unchanged.
  - Seven openers that leaned on the section before now name their subject. "The bottom line" on the small reach-in post is now "Do you need a bigger closet or a smarter one?"
- **Checked:** `node ~/fleet/bin/chunks.mjs nationalcloset`: 61 content pages, 61 clean (was 44). `site-kit check`: the same 6 problems and the same 63 repeated sentences as before the change (all pre-existing: lead source on `calls.js`/`intake/lead.js`, CRM contrast, missing alt text, sameAs search URL), plus "TL;DR and chunks ✓". `blog-post check` on `closet-systems-compared` and `fake-discounts-65-percent-off`: ready, original. `blog-post answers`: 29 of 29 complete. No TL;DR sentence appears on nashvilleluxuryclosets.com or whoismichaelblair.com (no Blair Custom Interiors checkout is on this Mac to compare). Franklin and `/closet-cases` were seen in the browser at 375 and 1280, with no overflow and the label in clay on both, and a post's label was unchanged. Deployed; IndexNow took 44 URLs, and Search Console and Bing got the sitemap.
- **Found, not fixed:** the site gives three sets of installed prices. The pricing guide says reach-in $500–$3,800, walk-in $1,500–$8,000 and pantry $1,000–$4,000. `/california-closets-alternative` says reach-in $1,000–$3,000 and walk-in $2,000–$8,000. `/custom-pantry-nashville` says pantry $1,000–$5,000. Each TL;DR quotes its own page; the owner's numbers should settle one set.
- **Owed:** nothing for this task. A new content page needs a `tldr.json` entry the day it is built.

## 2026-11-05 — Geo gate opened to Canada and the UK

- **What:** `GEO_ALLOW` went from `US` to `US,CA,GB` (GB is Cloudflare's code for the UK). The middleware and the lead endpoint read it, so both opened together. The privacy page's gate sentence and the /traffic country help follow it, and the block page's title now says "Not available in your region".
- **Why:** Michael, 2026-11-05: "open up all sites to USA, Canada and UK." It is the estate default now (rulebook rule 44).
- **Owed:** nothing.

## 2026-11-04 — Call alerts copy Terry; Anthony's number and David's meeting

- **Asked:** Michael, 2026-11-04: "hello@ is the correct email to get the voicemails and cc terry@nationalclosetco.com. 615-706-7701 is Anthony's number. We have a meeting with David on Monday but his system will have it's own number."
- **What:** the voicemail and missed-call mail from `/api/callrail` now goes to hello@ with a copy to terry@. `sendStaffAlert` takes `cc`, and the address is the new var `CALL_ALERT_CC` in `wrangler.toml`. Other staff alerts (leads, contracts, payments) are unchanged and go to hello@ alone. The menu needs no change: option 2 rings Anthony as Terry asked.
- **Checked:** the real webhook code, with a stub database and stub mail transport, writes `To: hello@` and `Cc: terry@`. After the deploy the variable reads as set on the live project, and an unsigned post still gets a 401. No real alert has been sent yet, so terry@ receiving one is still to confirm on the first voicemail.
- **Still owed:** the meeting with David Bruce is Monday 2026-11-09. His system has its own number, which goes on option 1's spillover and after-hours steps in place of voicemail. Still to settle with him: where the agent sends what it collects, and what it says to a caller who presses 1 with a service question. The sales person's number is still owed too; option 1 rings Anthony until then.

## 2026-11-04 — Phone menu on (615) 488-3575, and every call in the CRM

- **Asked:** Terry McCarthy, email "NCC phone system question", 2026-11-04: press 1 to schedule a free estimate, press 2 for service, press 3 to leave a message. Option 1 rings the sales person, then spills over to David Bruce's voice agent, and after hours goes straight to the agent ("We don't need the voice agent trying to sort out service calls"). "Anthony will be service for now." He also asked whether CallRail works with the CRM. Michael: "build it all out like terry wants."
- **The menu (CallRail, Terry's account):** the advanced flow "NCC Phone Menu" (`e4d1ca26-f34a-4c1c-9dd5-4d8dacd43e63`), live on (615) 488-3575 and (615) 392-1316. NLC's number and flow are untouched. "Default Call Flow" stays with no numbers as the way back.
  - Press 1: tag Menu - Estimate, then in the hours below rings 615-706-7701 for 20 seconds, then voicemail. After hours: voicemail.
  - Press 2: tag Menu - Service, then the same hours, dial and voicemail. The voice agent is never on this branch.
  - Press 3: tag Menu - Message, then voicemail. Press nothing: voicemail.
  - Hours are the website's: weekdays 8 to 6, Saturday 9 to 4, Central.
  - The person answering hears a prompt and presses 1 to take the call. That is CallRail's "Prevent voicemails and automated systems from answering", so a cell phone's own voicemail can't swallow the call. The caller doesn't hear it. The old whisper ("Call from National Closet Company Website") isn't on the new flow.
- **The CRM:** `/crm/calls` lists every call with the option chosen, the result and the recording, with a filter by option and a Calls tab on the lead page (`docs/crm.md` → Phone calls).
  - `POST /api/callrail` is a signed CallRail webhook (integration 2720607, post-call and call-modified). It stores the call first, links a known number to its lead and client, and makes a lead for a press-1 caller who has none.
  - A voicemail, or a caller who chose an option and got no one, emails `STAFF_EMAIL` once. Nothing goes to the caller and no text is sent.
  - Migration 0084 (`calls`), applied to the live D1. Secret `CALLRAIL_SIGNING_KEY` (`~/.env` `CALLRAIL_SIGNING_KEY_NATIONALCLOSET`). Sales sees Calls; an installer gets a 403. Asset version js ncc119.
- **Checked:** signed payloads against the local functions: bad signature refused, press-1 voicemail makes one lead and a resend makes no second, a known number links, an answered service call makes no lead and no mail, a hang-up is only stored, spam makes no lead, Make a lead is idempotent, installer 403, sales 200, no overflow at 375px. On live: unsigned post 401, signed outbound call skipped, no call id 400, `/api/calls` without a login 401. The flow was read back branch by branch in the builder and through the API. `calls` holds 0 rows on live.
- **Not checked:** no real call has been placed. The first one confirms the shape of `tags` in CallRail's payload and the alert mail on live.
- **Still owed:**
  - David Bruce's phone number or SIP address, and where the agent sends what it collects. Until then option 1's spillover and after-hours calls go to voicemail.
  - The sales person's number (Terry is hiring). Option 1 rings 615-706-7701 until then.
  - Confirmation that 615-706-7701 is Anthony's phone, and that hello@ is the right place for the voicemail mail (both answered the same day, in the entry above). CallRail's own notifications reach no one at NCC.
  - Voicemail transcripts: off since Premium Conversation Intelligence was removed on 2026-11-02, so a voicemail is a recording to play.
- **Found, not fixed:** the disabled 615-857-5668 tracker took 35 of NCC's last 37 calls, so wherever that number is still printed, calls go nowhere; the Business Profile and directories weren't checked. `POST /api/leads` binds a missing phone or email as NULL into NOT NULL columns, so "+ New lead" without both looks like it fails. Opening a lead may create a job through `/api/leads/:id/project` (seen locally as a Jobs breadcrumb); worth a look now that press-1 leads are made automatically.

## 2026-11-02 — CRM calendar: eight event types, all-day and multi-day events

- **Asked:** Michael, 2026-11-02: "we need to be able to add different types of events to the calendar. Vacation, Phone Call, Meeting, Consultation, Install, Repair, Follow Up, Unavailable."
- **What:**
  - "+ Add event" on the calendar opens one form for all eight types. Each type shows the fields it uses. A customer type has the address book, email, phone, address and rooms. A Meeting has a title and a place. Vacation and Unavailable have a title, all day, From/Through dates and who is off.
  - Clicking a day and then "+ Add event" starts the form on that day. The edit form can change the type and switch between all day and timed. Cancel says "Cancel Vacation", "Cancel Repair" and so on.
  - Each type has its own color on the grid, the legend, the day list and the event card. On a phone, the month dots now show the type's strong color; before, they were the pale fill.
  - The list is `EVENT_TYPES` in `crm/crm-app.js`, and the colors are the `[data-type]` rules in `crm-app.css` (`docs/crm.md` → Getting around). Asset versions are now ncc126 (css) and ncc118 (js).
- **Server:**
  - Only a consultation needs a customer email now; the other types can be saved without one.
  - `appointments.all_day` (migration 0083, applied to the live D1 before the deploy; all 57 existing rows are 0). The API returns any event that overlaps the window, so a week's vacation shows on each of its days.
  - The phone feed sends all-day events as date-only events through their last day, with labels for the new types.
  - Repair gets the customer's day-before and morning-of reminders and the crew brief, the same as install. Phone Call, Meeting, Follow Up, Vacation and Unavailable send no mail.
  - The dashboard's "upcoming visits" leaves out Vacation and Unavailable.
  - A customer picking an install slot is now blocked only by another customer visit, not by a phone call or someone's time off. Before, any event at that hour turned the slot down at submit, even though the slot list had offered it.
- **Checked:** on the local CRM (wrangler pages dev over the local D1), every type saved through the API; a consultation with no email was refused; a vacation added and then extended through the form showed on each day; the feed was right for each type; nothing was wider than the screen at 375px. Live: the calendar serves the new assets and `/api/appointments` answers 401 signed out. No public page changed, so nothing was submitted.
- **Decided:** Vacation and Unavailable leave the install dates open to customers (`public/install-slots` counts only installs). Michael, 2026-11-02: "Leave them open".
- **Owed:** nothing.

## 2026-10-29 — New business number: 615-488-3575

- **Asked:** Michael, 2026-10-29: "Change the phone number for NCC in all locations to 615-488-3575".
- **What:** 615-857-5668 (set 2026-10-20) is replaced everywhere it stood for the business, in its three forms: `(615) 488-3575`, `615-488-3575`, and `tel:`/`sms:` `+16154883575` (schema `+1-615-488-3575`). That covers 105 files:
  - all 70 pages, the blog, the 404 and geo-block pages (`functions/_middleware.js`), and `js/main.js`;
  - the customer pages (`estimate/`, `proposal/`, `contract/`, `invoice/`, `book/`, `thanks/`) and every mail the functions send;
  - the CRM letterheads (contract, invoice, worksheet, reports) and the page factory (`tools/site-build/`);
  - `llms.txt` and `site.json → client.phone`;
  - the printed review card (`tools/review-card/review-card.pdf`, re-rendered).
- **Live D1:** migration 0082 moved the number in the 16 email templates and the 1 document template that carried it. A recount found none left. Mail already sent, proposals and contracts, and the team roster are untouched. Migration 0076 and the CHANGELOG keep the old number as history.
- **Checked:** `dist/` has no copy of the old number. The live home page, the Franklin page, `llms.txt` and a booking link read only the new one. Submitted: IndexNow (34 URLs), Search Console and Bing.
- **Still owed, outside the repo:**
  - the Google Business Profile, Bing Places, Apple Business Connect, Facebook and the other directory listings;
  - the Meta page.
  - The call asset in Google Ads 8968122786 (asset 387791012088) still reads (629) 298-8241, the agency line. Michael, 2026-10-29: leave it while the campaign is paused. Swap it before the campaign runs again.
  - The site invites customers to text photos, so 615-488-3575 needs to take texts.

## 2026-10-28 — Nashville Luxury Closets & Cabinets shares the CRM, tagged NLC

- **What:** leads from nashvilleluxuryclosets.com now arrive in this CRM through `POST /api/intake/lead`, which checks a shared secret (`INTAKE_SECRET`). Each one is marked NLC.
  - The tag is `leads.brand` and `projects.brand` (migration 0081, applied; the 52 existing leads are NCC). A job made from an NLC lead is NLC.
  - The NLC badge (`SSCrm.brandTag`) shows on Leads, Pipeline, the lead page (with a Company row), Jobs and the job page. Leads has a company filter (`?brand=`).
  - The CRM asset versions moved to ncc125 (css) and ncc117 (js).
- **Why:** Terry McCarthy, email 2026-10-28: "We could probably use the same CRM. Just need to do something to delineate whether it's a NCC or NLC lead, sale, service job, etc." Michael, 2026-10-28: "this site will share the crm with ncc but needs to be identifiable as being from this site".
- **Tested:** a test lead from the NLC form came in as lead 98: brand NLC, interest Pantry, source `nlc /contact/`. It was deleted afterward. The intake refuses no key, a wrong key and brand NCC (401, 401, 400).
- **Still owed:** proposals, contracts, invoices, the reminder emails and the customer pages still say National Closet Company for an NLC job. The reports don't split by company yet (`docs/crm.md` → Two companies).

## 2026-10-26 — CRM sign-in: a Show button in the password box

- **What:** the CRM sign-in (`crm/login.html`) has a Show / Hide button inside the password box, so a password typed on a phone can be read back before it is sent. The page loads `js/show-password.js`, a copy of traffic-kit's `extras/show-password.js` (7b52481). Change it there and copy it out.
- **Why:** Michael, 2026-10-26: "Show the password on all login screens".
- **Checked:** in the browser pane at 375px, the button sat inside the box's right edge and flipped the box to text and back. Nothing was wider than the viewport.
- **Owed:** nothing.

## 2026-10-26 — /traffic sign-in: stray spaces ignored, a blocked sign-in says so

- **Why:** Michael, 2026-10-26: Terry's password was not opening Noctis Aurora's `/traffic`, yet that live sign-in accepted both agency passwords and the site's own. Two ways a right password reads as wrong were closed on every site: a space or line break pasted in with it, and a request refused before the password was checked (the US-only gate, a Cloudflare block), which the form reported as "That password is not right."
- **What:** `functions/api/auth/login.js` (`login-trim` block): the agency check takes the trimmed password; an admin user's password, stored hashed, is tried as typed first and trimmed second, so no existing password can be refused. `crm/login.html` (`login-error` block): a non-JSON answer used to surface as a JSON parse error, and now names the HTTP status and says the password was not checked.
- **Owed:** nothing.

## 2026-10-26 — billing: $1,000 → $1,150/mo

- **Asked:** Michael, "add $40 a month to the existing the national closet subscription for Terry McCarthy", then "change it to $1150 total."
- **What (Stripe, cus_V3p3PeXrdvb9C2):** `sub_1UNuYDDmvNoGaAxPcTX1mu3H` went to $1,040/mo (`price_1UUpghDmvNoGaAxPhN97FJAM`), then the same day to **$1,150/mo** (`price_1UUpiJDmvNoGaAxPWQoIK7io`, same product, `proration_behavior=none`); the $1,000 and $1,040 prices are archived. Still one line on the invoice. Both changes were before the first charge (trialing to 10/28/2026 20:00 UTC), so nothing was prorated; the invoice preview reads $1,150.00 on 10/28, then the 28th of every month, on Terry's Mastercard 6830. `site.json → billing` updated.

## 2026-10-25 — the team: Riley Woodhouse, Anthony's and Terry's titles, Terry's address

- **Asked:** Michael: add Riley Woodhouse (riley@nationalclosetco.com, 615-517-0063) as a sales rep with sales access; Anthony Potts is General Manager with admin access; Terry McCarthy is the owner with admin access, on terry@nationalclosetco.com.
- **What (live D1, no code change):** `team_members` #6 Riley Woodhouse, Sales Rep, and a `sales` login (`admin_users` #6, made with `crm/setup-admin.mjs --role sales`; the password went to Michael to hand over and is not kept in `~/.env`). Anthony's roster title `manager` → `General Manager`; his login (hello@, #1) was already admin. Terry's roster row (#3) and his login (#2) moved from tmccarthy33@yahoo.com to terry@nationalclosetco.com, title `Owner`, still admin; his password and his job assignments are unchanged (assignments key on the roster id).
- **Still owed:** Terry signs in with the new address from now on. The consult brief goes to each assignee's roster address, and to the whole active roster when nobody is assigned, so terry@ and riley@ get it from now on (Riley included on unassigned visits): those Workspace mailboxes have to exist.

## 2026-10-24 — every lead carries where it came from

- **Asked:** Michael, across the estate: "all forms are supposed to send the traffic info with the lead form info." On the stored lead row and in the lead alert.
- **Why this site was blind:** `functions/_middleware.js` logged page views but never set the first-touch `ts_src` cookie, so nothing downstream could know the visit behind a form post.
- **What:** `_middleware.js` `sourceCookie()` (same payload as traffic-kit's, this file's `classifyChannel` so a lead and its `/crm/traffic` row agree; people only, first touch wins). `_lib/visit.js` is the kit's copy. `_lib/lead-visit.js` saves the visit on the row after the insert in `/api/contact`, leaving `utm_source`, `utm_medium` and `gclid` as the form sent them (the kit's own save would have overwritten the click id with 0/1). `_lib/lead-alert.js` and `/api/lead` add the "Where this lead came from" block to the staff alert's text and HTML and the channel to the subject (`· Google Ads`); the `/api/contact-address` follow-up carries the row's channel so the thread subject still matches. The customer's acknowledgment is unchanged.
- **Migration 0080 `crm/migrations/0080_lead_source.sql`, applied to `nationalcloset-crm`:** 15 columns on `leads` (channel, referrer_host, landing, device, first_seen, browser, os, language, geo_city, geo_region, geo_postal, metro, timezone, isp, asn); the kit's list minus `utm_source`, `utm_medium` and `gclid`, which already existed.
- **Checked:** the real endpoints against a mocked request (cookie plus `request.cf`), D1 and mail — the UPDATE, the block in text and HTML, the subject, "Unknown" without a cookie, a lead kept when the columns are missing, the follow-up's subject; the cookie's rules against bots, internal navigation, `/api/`, `/crm/`, static files and token pages. Live: the home page answers with `ts_src`, a stylesheet does not. No real lead was submitted. One test page view (`utm_source=nwdcheck`) is in the `pageviews` log.
- **Owed:** `site-kit check` still fails on `functions/api/leads/index.js` and `leads/import.js` (the CRM's manual add and import, behind sign-in, with no visit to carry); left alone as asked, the check needs to skip authenticated endpoints. Leads before today have no source. The CRM lead card does not show the new columns yet.

## 2026-10-24 — billing: $1,011 → $1,000/mo

- **Why:** Michael's list of Terry McCarthy's subscriptions (2026-10-24), every one billing monthly from 10/28/2026.
- **What (Stripe, cus_V3p3PeXrdvb9C2):** `sub_1UNuYDDmvNoGaAxPcTX1mu3H`, $1,011 → $1,000/mo; first charge 10/28/2026, then the 28th of every month, on Terry's Mastercard 6830. `site.json → billing` updated.

## 2026-10-23 — Direct is called Direct/ChatGPT on /traffic

- **Why:** Michael, across the estate ("every site present and in the future"). A visit with no referrer is most often an AI assistant now — ChatGPT and the rest send none when a link is opened inside their app or pasted — so that traffic has always landed in Direct, while `/traffic` explained Direct as "someone who typed the address or used a bookmark". Wrong, and read as "they already knew us".
- **What (`crm/traffic.html`), the four edits `~/traffic-kit/bin/add-direct-chatgpt.mjs` makes:** the legend and `chName` say **Direct/ChatGPT** wherever a channel is printed — the rows, the chips, the summary line; the channels card now says no referrer was sent at all, that most of that is an AI assistant, and that the **AI assistants** channel is therefore the floor and not the total; the leads card says what **Unknown** means — no visit cookie came back, so the edge never saw that visit begin (a page left open since the browser last closed, or a browser that keeps none).
- **Display only.** The classifier and the stored channel stay `Direct`, so the edge log, the rows and every figure already recorded still line up; nothing was backfilled (Michael's standing rule: leave the data alone, fix it for future).
- The wording and the patcher are the kit's (`~/traffic-kit/CHANGELOG.md`, 2026-10-23), so a new site gets it from the template.

## 2026-10-22 (Company address: 513 Red River Road, Gallatin, TN 37066)
- Asked: Michael, "change the address to 513 Red River Road Gallatin, TN 37066."
- The site carried no street address before, only "Gallatin, TN". Now: the Organization schema on the home page (`streetAddress`, `postalCode`, and `geo` moved from the Gallatin centroid to the building, 36.3888 / -86.4570, geocoded from the address) in `index.html` and `tools/site-build/sections/head.html`; the footer's contact column on all 74 pages (above the hours); the letterhead and footer of the customer contract page (`contract/index.html`), the CRM contract and invoice prints (`crm/contract.html`, `crm/invoice.html`), the branded email footer (`_lib/email.js`), the report letterhead (`crm/reports.html`), the contract intros in `_lib/lifecycle.js` and `api/contracts/index.js` ("National Closet Company (513 Red River Road, Gallatin, TN 37066)"), and the one live contract template that named where the company is based (migration 0079, applied). `llms.txt` gets an Address line; `site.json → client.address`.
- Left as they were: the copyright line ("· Gallatin, TN."), the about page's "Based in Gallatin, TN", and the service-area copy ("within about 90 miles of Gallatin, TN"). Contracts already sent or signed keep their terms.
- Deployed 855d389b, checked live (footer, schema, llms.txt, contract page), submitted.
- Still owed: the same address on the Google Business Profile and anywhere else outside the site (Bing Places, directories), which this change does not touch.

## 2026-10-21 (Subscription to $1,011/mo)
- Asked: Michael, "adjust the national closet subscription for terry mccarthy to $1011 monthly on the 28th of every month starting 10/28/2026."
- Stripe `sub_1UNuYDDmvNoGaAxPcTX1mu3H` (Terry's customer `cus_V3p3PeXrdvb9C2`) now bills a new $1,011/mo price `price_1UTBRqDmvNoGaAxP9JhOyIf9` on the same product, swapped with `proration_behavior=none` while still in its trial, so nothing was billed for the change; the $495 price is archived. The anchor was already 10/28/2026 20:00 UTC, so the first charge previews at $1,011 on 10/28 and then the 28th of every month. `site.json → billing` updated. No site change, no deploy.

## 2026-10-21 (no profit or labor math; deposit always 50%)
- **Asked (Michael):** "remove all calculations for profit, labor etc..." Asked where, he chose **remove for everyone**; asked about the deposit, which had a materials floor, he chose **always 50%**.
- **Removed:** the job card's "Expenses & profit" card; the Jobs list's Net profit and Labor columns and profit tiles (now Open jobs, Completed jobs and All jobs by value); the proposals list's Profit column; the Reports P&L view with its PDF, CSV and API (`functions/api/reports/index.js`); estimated installer labor on Payables (its KPIs are now total, overdue, not yet due and oldest); modeled job costs on Cash flow; `functions/api/projects/[id]/financials.js`; the cost formula, `resolveFinancials` and `costBasis`; the wallprep and option-change writes to `job_financials`. Reports opens on Leads.
- **Deposit:** `depositForTotal` is now 50% of what the customer pays, no materials floor and no pre-discount basis (contracts, invoices, proposal acceptance, `/proposal/` and the calculator). The contract terms in `functions/api/contracts/index.js`, `_lib/lifecycle.js` and the two live templates (migration 0078, applied) lost "or, if greater, the amount required to cover the materials and shipping". Contracts already sent or signed keep their terms. CRM labels read "50% deposit at signing".
- **`calc.html`** is now a plain payment schedule: total, optional discount, pay in full, then the three payments.
- **Kept:** the D1 rows in `job_financials` and `proposals.cost_rates` (unread), bills under Expenses (real payables), the installer vendor role.
- Checked locally at 1280 and 375 px (Reports tabs, Jobs list, job page, calculator: $10,001 → $5,000.50 / $2,500.25 / $2,500.25) and live (the removed APIs 404, the others carry no cost fields). Deployed b7019fd6. `crm-app.js` → `?v=ncc116`.

## 2026-10-21 (Mike Cornwell's CRM login)
- Asked: Michael, "Yes, create Mike Cornwell's installer login and give me the password."
- Login #5, cornwellmike98@gmail.com, role installer, made through `/api/logins` on the live CRM; the password went to Michael in the session and is not kept anywhere. His email matches team member #5, so the jobs he is assigned to show on his My jobs page. Checked live: he signs in as an installer, leads answer 403, and he has no jobs assigned yet.
- Still owed: assign him to his jobs (the job's Overview → crew).

## 2026-10-21 (CRM roles; invoices paid by check, Stripe removed)
- Asked: Michael, "I need to create roles for sales, installers and admin. Admin has access to everything and would be the hello@ account. Sales role needs access to leads, jobs, calendar, scheduling, proposals, contracts and invoices. Installers only neead to see the job details they are assigned to and schedule/calendar for those jobs." Then "also remove the connection to stripe and just set invoices to accept a check" and "remove the wording in the footer of the invoice about the payment /stripe".
- **Roles.** Migration 0077 adds `admin_users.role` (applied to the live D1 before the deploy): hello@ and Terry McCarthy are admin. `functions/_lib/roles.js` holds the rules and `requireAuth` enforces them with a 403 on every CRM endpoint, so anything not listed is admin-only. Sales: leads, clients, jobs, the calendar and scheduling, proposals, contracts, invoices, estimates. Installer: `/crm/my-jobs.html` and `/crm/my-job.html` (new), the install worksheet and a read-only calendar of their own jobs, all from `/api/crew/jobs`, which carries no prices. The CRM nav follows the role (`crm-app.js?v=ncc115`). Logins are managed on `/crm/team.html` → CRM access (`/api/logins`, admin only): give a login, change the role, reset the password, remove. `setup-admin.mjs` takes `--role`.
- Defaults I chose, because the questions went unanswered: Terry is admin (he owns the business); installers see no money at all; sales does see the job card's cost and profit (it is on the job); Mike Cornwell has no login yet.
- **Stripe removed.** `/invoice/` now shows the amount due and "Make your check payable to James Blair", handed to the Project Manager (the payee already on the old page's check option). The deposit / pay-in-full chooser stays. Same wording in the invoice email, the part-payment receipt, the CRM invoice footer (the card/ACH line is gone), the contract terms (`contracts/index.js`, `send.js`, `lifecycle.js` — "payment-processing fees" out of the deposit clause) and the proposal page. Record payment offers Check, Cash, Other. Deleted `_lib/stripe.js` and `/api/stripe/webhook`; the bank-verification resend and the processing/failed paths are gone; option switching reads D1 only. `DEPOSIT_FEE_RATE` 0.03 → 0 (no card-fee buffer on the deposit floor). CSP without Stripe's hosts; `STRIPE_PUBLISHABLE_KEY` out of `wrangler.toml`; Pages secrets `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` deleted (production and preview) and redeployed; both Stripe webhook endpoints (live `we_1TdHFBFwmijYgch1BjjjYtxE`, sandbox) disabled, not deleted. Nothing was open or in flight: all 35 invoices were paid or void. Past card payments keep their fees in the P&L.
- Public copy: the payment FAQ on the home page and `/faq` (and the factory section) now says payment is by check; `/privacy` drops the Stripe paragraph (dated October 21, 2026).
- Checked on the local CRM: sales and installer logins made through the Team page's API; sales gets 403 on expenses, reports and logins and no 403 anywhere on a job; the installer sees only the assigned job (another job 404s, `project.html` redirects to `my-job.html`), and the calendar shows only that install; the invoice page and a recorded check (`Check · #1042`). Deployed 1baa2ae9, then 6991b6c5 after the secrets came out; live `/api/stripe/webhook` 404s, the agency sign-in is admin. Submitted (3 URLs).
- Still owed: a login for Mike Cornwell (installer) and for any salesperson, on Michael's word; the payee "James Blair" to be confirmed by Michael.

## 2026-10-21 (Proposal: Save & open for customer)
- Asked: Michael, "on the proposal screen add a button to open the proposal next to the send and save button. make it save and open link so that the customer can complete the booking on a tablet that the salesman hands them."
- `crm/proposal.html`: "📲 Save & open for customer ↗" beside Save proposal and Save & Send on a draft ("Open for customer ↗" once sent). It saves, then opens `/proposal/?t=<token>` in a new tab; no email is sent. The tab is opened before the save because iPad Safari blocks a popup after an await; if it is blocked anyway the CRM tab goes to the customer page. `saveAll()` now returns true/false so a failed save never opens the page.
- A draft is never expired on the customer page (`proposal/index.html`) or in `/api/public/proposal` — a re-opened draft kept its old `valid_until` and showed "Proposal expired" on the tablet. The expiry sweep already skipped drafts.
- Checked on the local CRM (`nationalcloset-local-crm`): the button saves and lands on the proposal with Accept & sign. Deployed c089d12b. Nothing public changed, so no submit.

## 2026-10-21 (Subscription to $495/mo)
- Asked: Michael, "change the national closet subscription for Terry McCarthy to $495 instead of $1,024."
- Stripe `sub_1UNuYDDmvNoGaAxPcTX1mu3H` (on Terry's customer `cus_V3p3PeXrdvb9C2`) now bills a new $495/mo price `price_1USrlNDmvNoGaAxPKwnkImp0` on the same product; swapped with `proration_behavior=none` while still in its trial, so nothing was billed for the change. The $1,024 price is archived. The first charge on 10/28 previews at $495. `site.json → billing` filled in (it was empty). No site change, no deploy.

## 2026-10-20 (New business number: 615-857-5668)
- Asked: Terry McCarthy's email "National Closet Company - phone number" (2026-10-20): 615-857-5668 is the number for the directories (Google Business Profile and the others), the website and all digital advertising.
- 629-298-8241 is Nashville's Web Design's own line, so every place it stood for the business now says 615-857-5668 (`tel:`/`sms:` +16158575668, schema `+1-615-857-5668`): all 70 pages, the 404 and geo-block pages, `js/main.js` (the text-a-photo pill and the form's error), the customer pages (`estimate/`, `proposal/`, `contract/`, `invoice/`, `book/`, `thanks/`), every mail and calendar invite the functions send, the CRM's contract, invoice, worksheet and report letterhead, the page factory (`chrome.py`, `stage1.py`, `stage4.py`, `stage5_privacy.py`, sections), `llms.txt`, `site.json → client.phone`, and the printed review card (PDF re-rendered). The `AGENCY` block in `crm/traffic.html` (the Ads tab's offer) keeps 629-298-8241 on purpose: that one is the agency.
- Live D1: migration 0076 moved the number in the 16 email templates and the 1 document template that carried it. Mail already sent, proposals and contracts (signed ones are hashed) and the team roster (Michael's own phone) are untouched. The old migrations keep the old number as history.
- `stage4.py` re-run: no further change, so the factory and the pages agree. Built, checked in the browser pane (every call and text link, the schema and the visible number on the home page), deployed, live pages confirmed, submitted (34 URLs).
- Still owed, outside the repo: the number on the Google Business Profile, Bing Places, Apple Business Connect, Facebook and the other directory listings; the call asset in Google Ads 8968122786 (the campaign is paused) and the Meta page. The site invites customers to text photos, so 615-857-5668 needs to take texts.

## 2026-10-17 (Option 2 jobs: book the painter)
- Asked: "I need a way for jobs that booked option 2 to stand out so we know to book the painter."
- Option 2 is the `wallprep` contract (closet plus wall repair and paint). A job with one signed now shows "🎨 Book painter" in four places: on its page, as a banner with a "✓ Painter booked" button; on the Jobs list, as a badge, an amber edge and a banner naming the jobs; on the dashboard, under "Needs your attention" (→ `/crm/projects.html?painter=1`); and on the calendar, on its install day. Ticking it stamps `projects.painter_booked_at` (migration 0075, applied to the live D1), and the flag turns into a quiet "Painter booked" with an undo.
- Flagged at launch: Lesia Wood, Wonda Askew, Derek Smith, Helena Kirkendall. Amy Hill's Option 2 job is completed, so it isn't flagged.
- `crm-app.css?v=ncc125`, `crm-app.js?v=ncc114`. Checked on a local D1 at 375px and desktop: banner, badge, tick and undo, the dashboard count, the calendar mark. Contrast 6.4:1 and better, taps 44px, no sideways scroll.

## 2026-10-17 (Mike Cornwell on the team)
- Asked: "add mike cornwell from vendors as a team member to be added to jobs."
- Added as team member #5 through `POST /api/team` (name, email and phone copied from vendor #1, role Installer), so he is in the assignee picker on jobs and visits. It is a data change only: no deploy, and no CRM sign-in for him. He gets the crew emails only for the visits and jobs he is assigned to. Vendor #1 stays as it is.

## 2026-10-17 (Breadcrumbs to the job; upcoming visits open the job)
- Asked: "make sure there are bread crumbs leading back to the main job page on every page to do with a job" and "when clicking a link in upcoming events it should go to the job, not the calendar event."
- Breadcrumbs: the install worksheet now shows Jobs › job › Install worksheet (not in print); a lead with a job shows Jobs › job › Lead (Leads › name without one); a proposal, contract, invoice or estimate with no job falls back to its list. The four job documents already led back to the job.
- Upcoming visits on the dashboard open the job. Appointments carry the lead, not the job (every live one has `project_id` null), so `/api/dashboard` and `GET /api/appointments/:id` resolve `job_id` through the lead. No job → the lead; neither → the calendar. The calendar's event card gained "Open job →".
- Fixed in passing: the dashboard and activity links to an appointment used `?focus=`, which the calendar never read (it reads `?appt=`), so they opened a bare month.
- `crm-app.js?v=ncc113`. Checked on a local D1 at 375px and desktop: rows route job/lead/calendar correctly, crumbs link to the job, no sideways scroll, taps 44px+.

## 2026-10-17 (Switching options after signing)
- **Why:** Michael: "clients want to change their mind after selecting option one in the proposal. They need to be able to go back and select option 2 and sign that contract and pay the new amount." The case was Helena Kirkendall (PROP-2026-0056, job 79). On 2026-10-16 she chose Option 1 ($5,746.60) and signed C-2026-0033. Then she emailed that she wanted Option 2 ($6,396.60) and hadn't paid anything. Her proposal answered "Your contract is already signed. Call or text…". The option switch existed only before signing. It also had a bug: an unsigned switch voided the old contract, but the deposit invoice was deduplicated by proposal, so the customer was still billed the first option's deposit.
- **Now:** until money moves on the deal, "Switch to this option" works signed or not. New `functions/_lib/option-change.js` voids the live contract and every unpaid invoice of the deal, and cancels their Stripe PaymentIntents (new `cancelPaymentIntent` in `_lib/stripe.js`), so the old amount can't be charged. The proposal endpoint's `continue` then makes the new contract and deposit as before, and logs `option-changed`. When a signed contract was replaced, the office gets an "Option changed after signing" alert. A payment that is paid, processing, partly recorded, or whose Stripe intent succeeded, is processing or is waiting on micro-deposits locks the options, and the customer is told to call. Leaving Option 2 resets the job card's price to the contracts, unless it was set by hand. `select_tier` no longer moves the selection under a live contract.
- **The pages:** the proposal page, signed but unpaid, says "Your contract is signed. Your deposit is next." with a pay button. Switching asks first ("The contract you signed for Option 1 will be canceled…"). The contract page and the deposit's pay page carry "Want a different option? … Change my option →" while nothing is paid. A replaced contract or invoice link says so and links to the current one. The contract page also stops saying "Your job is booked! 🎉" while the deposit is unpaid (Helena: "Also, I have not made a down payment?"). It shows the pay-deposit box instead.
- **Verified** on a local D1 seeded with PROP-2026-0056's real options (`wrangler pages dev`, Stripe not configured locally). Choose Option 1 → sign → switch to Option 2 (the browser confirm, C1 and its $2,873.30 deposit voided, C2 and a $3,198.30 deposit created) → sign → resume the same option (same contract) → back to Option 1 (the job price handed back) → pay → a switch refused with 409 and the options locked. The contract, replaced and proposal states were checked at 375px.
- **Helena:** her proposal was re-opened as a draft in the CRM at 07:18 CT today. From her proposal link she can now choose Option 2, sign, and pay the new deposit. C-2026-0033 and INV-2026-0040 are voided automatically. The link stays valid until 2026-10-18 17:09 CT. After that it shows "expired", and resending the proposal stamps a new window.

## 2026-10-17 (Reminders the day before and the morning of every visit)
- **Why:** Michael asked for every scheduled visit's notification emails to go out twice: the day before and the morning of. Until now the customer got one reminder at 7am on the day, and the crew got one brief at 7am on the day. Both covered consultations and measures only. The stamp columns were never cleared on a reschedule, so a visit moved after its reminder got none for the new time. An install's only notice was the "installing today" stage email, which went out at midnight.
- **Now (`docs/automations.md` → Day-before and morning-of notices):** every appointment of any customer type (consultation, measure, install, service) gets a customer reminder and a crew brief **the day before, 9am–8pm Central**, and again **the morning of, from 7am Central**. A job's install date gets a new "your install is tomorrow, clear the space" email the day before. Its morning-of notice is the `job_installing` stage email, now sent at 7am: `advance-jobs` no longer moves a job before 7am Central on its install day. A date already past still moves at any hour. What the balance invoice bills is unchanged. It now goes out at 7am, not at midnight.
- **Once each:** new table `event_notices` (migration 0074, applied to the live D1; it backfilled the 22 customer and 10 crew morning-of sends already made). One row per send, keyed on the start time it was for, inserted before the email goes. The 3-minute cron cannot double-send, and a rescheduled visit gets fresh reminders. A customer reminder is skipped and recorded when the booking (or the "install scheduled" email) is under 6 hours old. The crew brief is never skipped. All Central math goes through `centralNow()` / `addDays()` in `_lib/dates.js`. New `_lib/event-notices.js` holds the windows and the guard.
- **Verified:** a dry run against an in-memory copy of the live D1 schema. It had 7 appointments (all four types, one cancelled, one booked an hour earlier, one rescheduled mid-run), one install job, the two-person roster and Gmail mocked. The Central clock was stepped through 13 ticks over two days. Each visit got exactly one day-before and one morning-of email to the customer and to its crew. Repeat ticks sent nothing; nothing went before 9am, after 8pm or before 7am. The rescheduled visit was reminded again for its new time. The install job stayed put at 6:59 and moved, with its stage email, at 7:00.
- **Deployed** 00bcac4 as `b1be1700`, from a clean worktree of origin/main: another session's uncommitted Stripe/option-change work was in this checkout and stayed out. A live POST of both internal endpoints answered in the new shape with nothing due. The first real sends are the day-before reminder and briefs for consult #47 (Oct 22), on Oct 21 at 9am. No page changed, so there was no `site-kit submit`.
- **Cron Worker:** unchanged. It already POSTs `/api/internal/advance-jobs` every 3 minutes, and that endpoint runs all of this.
- **Owed / not done:** there is no crew brief for a job's install date. Jobs carry a date, not a time, and the brief needs a time. If Michael wants one, it needs an install arrival time on the job first.

## 2026-10-14 (Every post opens with its short answer)
- **Why:** Michael, 2026-10-14: optimize every current and future post for AI answer engines. The estate standard (`~/fleet/docs/content-standards.md` §7, fleet 542431f) puts a 40–120-word short answer under each post's title, carried as the BlogPosting `abstract` and in `speakable`, with at least two section headings that are the question their section answers and a FAQ of four or more. Answer engines quote passages that stand on their own and read the HTML, not the layout.
- **The template:** each post's short answer is a field, its slug's entry in `tools/site-build/short-answers.json`. The new `stage4.py → sweep_short_answers()` renders it as the first thing in the post's `.prose` (an `aside.answer-box` labeled "The measured answer", the text on `p[data-short-answer]`), writes it as the BlogPosting `abstract` with `speakable.cssSelector: ["[data-short-answer]"]`, and stops the run on a post with no entry or one outside 40–120 words. The `.answer-box` styles are in `css/styles.css` (clay-deep label on clay-wash, ink text). The sweep also moves the accordion FAQ inside each post's `<article>`, so the post's text is one unit. The FAQ had sat after `</article>`, and the answers report could not see it ("FAQ n not on the page" on 17 posts).
- **The 29 short answers** were drafted from each post's own text and sources. They make no new claims. The only big-brand comparison in them is the $6,700 walk-in, in the posts that already tell that job. 66–79 words each.
- **Question headings:** 26 posts had fewer than two real ones. Headings were rewritten as the question their section answers ("The math: how much storage you lose" → "How much storage do you lose at 12 inches?"). Where needed, that section's first sentence was adjusted so it answers the question: affordable-custom-closet-systems, closet-installation-cost, closet-shelf-depth-12-vs-14, custom-pantry-design, fraley-pantry-master-closet-makeover. On large-walk-in-closet-6700, "So how is the price barely half?" went with its heading's rewrite. Posts that reached two only through a closing call-to-action ("Ready to…?") each got a real one. No post's FAQ was under four, so no new FAQ question was needed.
- **Result:** `blog-post answers nationalcloset` reports 29 of 29 complete, and `blog-post check` reports Ready with no warnings on all 29. Checked in the browser pane at 375 (20px gutters, no overflow) and 1280. Deployed (247763cf), and `site-kit submit` sent 29 URLs to IndexNow, Search Console and Bing.
- **Left, not in scope:** `/blog/affordable-custom-closet-systems` still says "we routinely come in 20–40% below the national-brand quotes", the kind of percentage claim the 2026-10-13 narrowing removed elsewhere. `/blog/large-walk-in-closet-6700` still says "roughly half" and has a "Half the price" pull quote. Both are about that one job, so they are true, but Michael may want them reworded to match.

## 2026-10-13 (Google Ads: "half the price" out of every ad)
- **Why:** Michael, 2026-10-13: "update the ads too", after the site's "often lands around half" claim was narrowed to the one real job (the "price claim narrowed" entry below). This settles its owed Ads item.
- **Read first:** every ad and asset in customer 8968122786 over GAQL — 4 campaigns (3 removed, NCC Search Campaign 24052252978 paused), 14 RSAs, 360 assets (sitelinks, callouts, structured snippet, price, call, message, images, PMax asset groups). Only the RSAs of the paused campaign carried the claim; no sitelink, callout, snippet, price or PMax asset did.
- **Changed (`scripts/ads-copy-2026-10-13.mjs`, validateOnly then `--apply`, 13 RSAs):**
  - Headline "Half the Price of the Big Guys" → "Walk-In for $6,700, Not $17K" in the closet ads (Custom Closets – Nashville, Closet Company Near Me, Closet Design & Installation, Walk-In & Reach-In Closets, both ads of each; both ads of the paused "Ad group 1"); → "One Honest Price, Upfront" in Custom Pantry; → "No Pressure, No Obligation" in both Garage, Laundry & Wardrobes ads.
  - Headline "Save Thousands on Your Closet" (paused "Ad group 1") → "One Honest Price, Upfront" (ad 817555925977) and "Most Closets Done in One Day" (823801473319).
  - "Same custom-built quality as the big brands at about half the price. No 40%-off games." → "National brands quoted one walk-in at $12K–$17K. We built it for $6,700. No 40%-off games." (Closet Company Near Me)
  - "Walk-in and reach-in closets designed free in your home, installed at half the price." → "A walk-in the national brands quoted at $12K–$17K, we built for $6,700. Free 3D design." (Walk-In & Reach-In)
  - "Custom closets designed free in your home, installed at half the big brands' price." → "Designed free in your home. A walk-in quoted $12K–$17K elsewhere, we built for $6,700." (Custom Closets – Nashville)
  - "Custom closet design and installation in Nashville at half the big brands' price." → "Design and installation in Nashville: a walk-in quoted $12K–$17K, built by us for $6,700." (Closet Design & Installation)
  - "Custom closets at half the price of the national brands — one honest quote, no games." → "National brands quoted a walk-in at $12K–$17K. We built it for $6,700. One honest quote." (paused "Ad group 1")
- **Unchanged:** every other headline and description and their order, the one pin (HEADLINE_1), paths, ad and ad-group statuses, the campaign (still paused), budgets, bids, keywords. Nothing on the site changed, so no deploy.
- **Checked:** a rerun finds 0 of 13 ads to change; a full re-query of the account finds no ad text with the claim. The seven old lines remain in the asset library as unlinked text assets — the API refuses to edit one (`IMMUTABLE_FIELD`) and has no remove — and nothing serves them.
- **Source of truth:** `docs/google-ads.md` → "What the ads say"; `scripts/ads-optimize-2026-09-12.mjs` now says it is superseded and must not be rerun as is.
- **Owed:** Google re-reviews the edited ads when the campaign runs again; it stays paused until the terms are split with BCI (`docs/google-ads.md`).

## 2026-10-13 (the fake-discounts post reworked around the $6,700 walk-in)
- **Why:** Michael, 2026-10-13: "rework it around the $6,700 job." The post's story of two families quoted $12,800 by a national brand and $5,350 by us has no record outside the post.
- **What:** `blog/fake-discounts-65-percent-off` (slug unchanged) is retitled **"Fake Closet Discounts and the $6,700 Walk-In"**, in the title, H1, OG, BlogPosting headline and description, and the `/closet-cases` card and its `blogPost` headline. The lead and a new opening section, "The walk-in quoted at $12,000 to $17,000", tell the real job: three-wall primary walk-in; quotes from the national brands; what we built; $6,700 installed; 14-inch vs 12-inch shelves; $5,300–$10,300 kept. All of it comes from `large-walk-in-closet-6700`, which the post links. It says plainly that we don't know how each of those quotes was built. The "two homeowners" section is gone. "We've watched quotes come back at roughly double" is now the measured 1.8–2.5× on this job. The figure is the real walk-in photo (`blog-large-walkin`) with a new alt and caption, in place of the $12,800/$5,350 comparison picture. The arithmetic, the FTC sections and the sources are unchanged.
- **Checked:** `stage4.py` reverted nothing; `node build.mjs`; `blog-post check` is Ready (3 sources; 8 links out, 10 in); `site-kit check` shows only the 5 problems it had before; `fleet audit` has no finding. Deployed `028349e8`, submitted.
- **Owed:** the Writing page on whoismichaelblair.com, refreshed in that repo.

## 2026-10-13 (the price claim narrowed to the $6,700 walk-in; the Costco answer fixed)
- **Why:** Michael, 2026-10-13: "soften it to the $6,700 example and fix the Costco answer." Only one job backs a national-brand comparison: the large walk-in that was quoted $12,000–$17,000 by the national brands and built for $6,700 (`/blog/large-walk-in-closet-6700`). The general claim that our price "often lands around half" of a national brand's quote is gone from every page.
- **Replaced with that one job, linked to its post:** the 19 city pages (the "cheaper than the national brands?" FAQ), the six `*-alternative` pages, the home and `/faq` answer on discounts, `/faq` "best closet company" and "cheapest", `custom-closet-cost-nashville`, and the posts `best-closet-company`, `california-closets-vs-local`, `closet-installation-cost`, `contractor-cost-to-build-a-closet`, `home-depot-lowes-closet-installation`, `what-closet-company-does-costco-use` and `fake-discounts-65-percent-off` (its general lines only).
- **Dropped where no example fit:** `custom-pantry-design` (twice), `maximize-small-reach-in-closet`, a second line in `custom-closet-cost-nashville`, and the `california-closets-alternative` installments answer.
- **`/free-design` (the ad landing page):** the description, OG and WebPage description (153 characters now), the lead (it now names the $6,700 walk-in), the H2 ("Same custom quality. An honest price."), the "One honest price" card and the FAQ question ("How can you cost less than the big brands?").
- **`/faq` Costco answer:** now matches the Costco post. Costco's closet page sends members to Closet Factory; the perk is a 10% Costco Shop Card, which is store credit, not money off; you still pay Closet Factory's price; we have no club tie-in; partners change. The "franchise pricing through a middleman" claim is gone. Also fixed in `tools/site-build/sections/7-faq.html` and `head.html`, so a rerun keeps it.
- **Kept:** the $6,700 post's own "roughly half", which is true for that job.
- **Checked:** `stage4.py` reverted nothing; `node build.mjs` (FAQPage rebuilt from the visible FAQs); `site-kit check` shows only the 5 problems it had before; `blog-post check` passes all 9 edited posts; `fleet audit` has no finding. Deployed `0bebab4e`, submitted (38 URLs to IndexNow; sitemaps to Search Console and Bing).
- **Owed:**
  - `fake-discounts-65-percent-off` still tells the story of two families quoted $12,800 by a national brand and $5,350 by us ("less than half"). No record backs it outside the post: Michael to confirm the job or cut it.
  - The Google Ads copy (`scripts/ads-optimize-2026-09-12.mjs`) still says "Half the Price of the Big Guys", "installed at half the big brands' price" and "about half the price". It was not changed; Michael to say.

## 2026-10-13 (the four claims left open: California Closets prices, Home Depot/Lowe's, rail cost, the walk-in listicle)
- **Why:** the four items the 2026-10-12 entry left owed (Michael: fix them all). Nothing new was invented: every number below is already on the site or on a cited primary page.
- **`california-closets-alternative.html`:** the "California Closets (reported)" column ($2,000–$5,000 reach-in up to $15,000–$40,000+ premium) and the FAQ answer repeating it are gone; no primary source supports them, and californiaclosets.com publishes no range (it books a free design consultation, now linked). The section now says so, gives the one comparison we can vouch for (national-brand quotes of $12,000–$17,000, our $6,700, linked to the post) and keeps our own installed ranges unchanged. Meta and OG descriptions no longer promise "reported costs".
- **Home Depot and Lowe's "mostly sell DIY kits":** the one remaining instance was the `/faq` answer "How much does Home Depot or Lowe's charge to install a closet?". It now matches the Home Depot/Lowe's post: kits in the aisle plus in-home custom programs, Home Depot's published installed ranges ($1,000–$4,000 / $4,000–$8,000 / $8,000+, linked to homedepot.com), Lowe's custom closets by Closet Factory (linked to lowes.com), installed by outside providers; the "half of a national brand's quote" line dropped from this answer. Same text in `tools/site-build/sections/7-faq.html` and the FAQPage text in `sections/head.html`, so a `stage1.py` rerun writes the corrected answer. Every other big-box mention in the source is about kits themselves and stays.
- **Rail cost (`closet-systems-compared` vs `affordable-custom-closet-systems`):** no cited source prices Elfa or freedomRail; the site's own numbers are a rail reach-in from about $700 installed (`rail-closet-systems`) against our custom reach-ins from about $1,000 (home page), with the ranges overlapping at the top. Both posts now say the same conditional thing: rail has the lowest starting price on a simple layout; loaded with drawers and accessories it comes close to custom. The compare post's "usually more expensive than our custom cabinetry" (summary, table, the "Custom doesn't have to cost more" section, the blockquote and its FAQ) is gone, rail is no longer "the big-box option", and its FAQ no longer calls rail a DIY-only system (we install it, per the rail post). The affordable post's modular line now agrees with the compare post (about what custom costs for a comparable design), and "all three are made in our shop" became "we design and install all three" (the rail post's claim).
- **Walk-in post retitled and restructured (slug unchanged):** "9 Walk-In Closet Design Ideas That Feel Like a Boutique" → **"Walk-In Closet Design: What Makes One Feel Like a Boutique?"** (title, H1, OG, BlogPosting headline, description, `/closet-cases` card and its `blogPost` headline; 5 min read). No numbered list: an answer-first lead and question headings, worked through the real $6,700 walk-in (its double-hang, long-hang, drawer banks, shoe wall and full-height shelving, from that post), with the island, lighting, glass fronts, finishes and finishing touches as conditional additions. Kept: the ENERGY STAR and DOE citations, the FAQ, the internal links (plus links to the $6,700 post, the Fraley post, the shelf-depth post and the cost guide); added the Composite Panel Association as a third source (inline, Sources list, `citation`). **The Writing page on whoismichaelblair.com lists this post by title: refresh it there (`node scripts/writing.mjs`).**
- **Deployed** `07a161d8`, submitted (6 URLs to IndexNow; Search Console and Bing sitemaps).
- **Checked:** `stage4.py` (0 pages swept, nothing reverted), `apply-alt.mjs`, `node build.mjs`; `site-kit check` shows the same 5 pre-existing problems; `blog-post check` on all 29 posts: no ✗; `fleet audit`: no copy shared, no new finding; the five changed pages at 375 px with nothing wider than the viewport. `site.json → build.check` is null.
- **Owed:** the home page and several FAQs still say our price "often lands around half of a national brand's discounted quote" (one job behind it, the $6,700 one); the `/faq` Costco answer still says a warehouse club adds "a middleman" markup, which the Costco post no longer claims. Both are untouched here.

## 2026-10-12 (open items: stage4 fixed, every post cites its sources, orphans linked, pantry retitled)
- **Why:** Michael, 2026-10-12: "fix all open items." `blog-post check` failed posts with fewer than two outside sources (the standard: two or more primary sources on distinct hosts, linked inline where each fact is stated, `~/fleet/skills/blog-post/SKILL.md`); four posts had no inbound link from a page; the pantry post's title read as a listicle; and `stage4.py` overwrote the cabinets page (the note in the entry below).
- **stage4.py:** cause: Parts 2 and 3 rebuilt `custom-cabinets-nashville.html` and `/about` from their September copy, though both had been edited in place since (fonts, schema, srcsets, copy), then stopped in `update_homepage()` on the old home title. Fix: Parts 2 and 3 are retired and not called; a run now does Part 1 only (chrome, credit and post sweeps, homepage CSS). The two pages are their own source. `CLAUDE.md`, `site.json → deploy.notes`, `docs/content.md` and `tools/site-build/README.md` say so. This supersedes the note below.
- **Citations, all 29 posts:** each cites two to five primary sources on distinct hosts, linked inline at the sentence, a Sources list at the end of the article and the same list as the BlogPosting `citation`; `dateModified` 2026-10-12. Every page cited was fetched and read (government and retailer pages that refuse curl were read in a browser). Most used: compositepanel.org (TFL, 9 posts), ftc.gov and consumer.ftc.gov (franchise guide, Cooling-Off Rule), eyeonhousing.org (NAHB buyer surveys), ecfr.gov (16 CFR 233.1), ikea.com, containerstore.com, lowes.com, homedepot.com, energy.gov/energystar.gov, fsis.usda.gov, cpsc.gov; also the Census Bureau, tn.gov, nashville.gov, the USDA Wood Handbook, NPS Preservation Brief 21, the Carpet and Rug Institute, Costco, California Closets, FirstService, ClosetMaid, Organized Living, Blum, Brannock, the Met and Tversky and Kahneman (1974).
- **Claims fixed or cut where no source held them:** the franchise royalty percentage (cut); California Closets' "reported" price ranges (cut from the cost post; its table shows only our installed ranges, new description); Home Depot and Lowe's as kit-only or hourly subcontracted installs (rewritten: both run in-home custom programs, Home Depot's with its published ranges and lead times, Lowe's through Closet Factory); Costco's partner ("we're not naming" became Closet Factory, from Costco's own page, with its 10% Shop Card, and "takes its cut" is gone); the stacked-discount math (40/15/10 is about 54% off); the velvet-hanger 30%; the shoe-size and fabric-cube shelf-depth claims; "triple the storage"; resale "time on market"; "makes colors true"; "thousands of dollars" in the garage post; "settle unevenly" on carpet; thinner-shelf sag now cube-law math from the Wood Handbook.
- **Inbound links (the orphans):** `/faq` → the Costco post and the Home Depot/Lowe's post; `/service-areas` → `custom-closets-middle-tennessee`; `/custom-pantry-nashville` → `custom-pantry-design`.
- **Pantry retitle:** "15 Pantry Organization Ideas That Actually Last" → "Which Pantry Organization Ideas Still Work a Year Later?" (title, H1, schema and the `/closet-cases` listing).
- **Checked:** `stage4.py`, `apply-alt.mjs`, `node build.mjs`; `site-kit check` shows only the 5 problems it had before (3 brass contrast pairs, 19 city-page images with no alt, the Maps `sameAs`); `blog-post check` on all 29 posts: no ✗, no warning; `fleet audit` adds no finding. Checked at 375px in the browser pane. Deployed `7f5decea`, submitted (33 URLs to IndexNow, Search Console, Bing); the live Costco post carries its Sources list, inline Costco link and `citation`.
- **Owed:** `california-closets-alternative.html` still carries the unsourced California Closets ranges ($15,000–$40,000 and the like); other pages may still call Home Depot and Lowe's kit-only; `affordable-custom-closet-systems` and `closet-systems-compared` disagree on whether rail costs more; "9 Walk-In Closet Design Ideas" still reads as a numbered list. The three brass contrast pairs, the 19 missing alts and the Maps `sameAs` predate this.

## 2026-10-12 (posts linked to Michael's author site)
- **Why:** E-E-A-T, one author entity across his sites (Michael, 2026-10-12): his author site https://whoismichaelblair.com/ went live today, and `fleet audit` warned that 30 posts signed by Michael Blair had no `sameAs` to it.
- **What:** `tools/site-build/stage4.py` → `AUTHOR` (the Person node on every BlogPosting and Article, the blog index's `blogPost` list and the pricing guide) names `https://whoismichaelblair.com/` first in `sameAs`, ahead of the two it had; `url` unchanged (the node has no `@id`). `sweep_posts()` ends every byline with a plain followed link, "More about Michael" → https://whoismichaelblair.com/, in the byline's existing style, and adds it to an existing byline that lacks it. 29 posts, `closet-cases.html` (schema only, no byline) and `custom-closet-cost-nashville.html`. Nothing in the header, nav or footer.
- **Checked:** `node build.mjs`; `blog-post check nationalcloset dist/blog/california-closets-cost.html` shows the author identity line (its one failure, no outside sources cited, predates this change); `fleet audit` has no nationalcloset finding. Deployed `fdc0bf2e`, submitted (31 URLs to IndexNow); the live post carries the link and the `sameAs`.
- **Note for the next session:** `stage4.py`'s Part 2 (the custom-cabinets build) is stale: running the file rebuilds `custom-cabinets-nashville.html` from old copy and then stops on an assertion in `update_homepage()`. Part 1 (the sweeps) completes first. Revert the cabinets page with `git checkout custom-cabinets-nashville.html` after a run, until Part 2 is retired or guarded. (Retired the same day; see the entry above.)
- **Owed:** nothing from this change.

## 2026-10-11 (geo gate moved into the code)
- **Why:** Lighthouse SEO scores of 40 across the estate (the monitor's findings; Springhaven's #285 tonight): Cloudflare zone WAF country rules, set up in the dashboard before the fleet and never in a repo, answered PageSpeed's Lighthouse run from Google's Taiwan data center with a 403. Michael, 2026-10-11: one gate for every site, in the code — "US only everywhere except Elopements Inc".
- **What:** `functions/_middleware.js` reads the allowed countries from `GEO_ALLOW` in `wrangler.toml [vars]` (`"US"`) instead of a hard-coded set, so this site's gate is set the same way as every other site's; behavior unchanged (US only; crawlers, Lighthouse and PageSpeed, the CRM, its APIs and static files never gated). CLAUDE.md → Infrastructure notes it.
- **Checked:** `node build.mjs`; deployed `e899dd61`; live `/`, `/robots.txt`, `/crm/` and a Lighthouse user agent answer 200; PageSpeed mobile SEO 100.

## 2026-10-11 (image rights: all six fields on every ImageObject)

- **Why:** Search Console's Image metadata report lists `creditText` and `copyrightNotice` as missing (non-critical) on an ImageObject that carries only a creator and a license (dropzonepainting.com's logo, elopementsinc.com's images, emails of 2026-10-10 and 2026-10-11). `site-kit check` now warns on an ImageObject missing any of `creditText`, `copyrightNotice` or `copyrightHolder` and `--strict` fails it (site-kit, 2026-10-11); the estate standard (`~/fleet/docs/seo-standards.md` → ImageObject) names all six fields.
- **What:** `copyrightNotice` ("© 2026 National Closet Company") and `copyrightHolder` (the Organization, the same node as `creator`) on the logo ImageObject in every page's inline JSON-LD (42 files); the check had warned on both. Built, checked, deployed and submitted.
- **Owed:** nothing; Search Console's next crawl of the pages clears the report.

## 2026-10-11 (monitor triage: Lighthouse and PageSpeed pass the geo gate)
- **Why:** the estate monitor reported "Lighthouse SEO score 50" twice in a row (failing audits: http-status-code, is-crawlable, meta-description). PageSpeed ran Lighthouse from Google's Taiwan data center on 2026-10-10 (the same minute, four sister zones' firewall logs show the identical Lighthouse user agent from TW), and this site's middleware gate answers a non-US request with its 403 — Lighthouse was not in `BOT_UA`, so the gate treated it as a visitor. The 10-09 note that the 50 "did not reproduce" was a run from a US data center.
- **What:** `functions/_middleware.js` → `BOT_UA` gains `chrome-lighthouse`, `lighthouse` and `pagespeed` (the needles the network's middleware already carries), so a PageSpeed run from anywhere sees the page a US visitor sees. Nothing else changed.
- **Checked:** `node build.mjs` (312 files); `site-kit check` reports the same five pre-existing problems as before (sameAs map search URL, image dimensions, hero srcset — none from this change; `site.json → build.check` is unset on this repo). Deployed `ceb33e45`; live, a Lighthouse user agent gets 200 on `/` and `/robots.txt`.
- **Owed:** nothing on this site from this change.

## 2026-10-09 (monitor: Ads check off)
- **Why:** the estate monitor reported "Google Ads account could not be read" (the account is not under our manager). Michael: "ignore national closets ad access."
- **What:** `site.json → monitor.ads: false`, roster re-synced, finding 152 closed with the reason. If the account is ever linked, remove the switch.

## 2026-10-09 (the agency passwords open the CRM; monitor login path)
- **Why:** the estate monitor found `/api/traffic/auth` answering 401 to the agency passwords — this site's dashboard lives inside the CRM behind its user login, which took only email + password, so the rule that the two agency passwords open every `/traffic` (Michael, 2026-09-29) did not hold here.
- **What:** `functions/_lib/auth.js` gained `agencyPasswords` (the `TRAFFIC_AGENCY_PASSWORDS` secret, one per line) and a constant-time `safeEqual`; `functions/api/auth/login.js` accepts an agency password with no email and signs in as the first admin user (Anthony's). Email + password login is unchanged; a wrong password with no email still gets a 400. Secret stored, built, deployed, both passwords verified live. `site.json → monitor.loginApi` is `/api/auth/login` so the monitor checks the right door; `cloudflare.secrets` lists the new secret.
- **Also found by the monitor, not fixed here:** the Google Ads account 8968122786 is not under the NWD manager (API 403) — `/client-access` when Michael says so; the monitor's "Lighthouse SEO 50" did not reproduce (PageSpeed gives 100 on the same URL).
- **Owed:** nothing on this site.

## 2026-10-09 (SEO scan, Phase 4: contrast, LCP, schema, titles, the California Closets cost post)
- **Why:** the 2026-10-09 estate scan (`~/fleet/reports/seo/estate/2026-10-09/F.md` → nationalclosetco.com, plan row 4.5): scanner 92, the primary button at 3.62:1, a 14.3 s lab LCP, a dead `SearchAction`, titles Google truncates, and a cost post stuck at positions 8-14. Michael's three constraints held: no form changes, no phone added, no claim removed or softened.
- **Contrast:** `--clay-deep` is #a34927 (was #b9542f, 4.06:1 on fog); `.btn--primary` and the mobile bar's "Book a visit" are white on `--clay-deep` (5.93:1, was 3.62:1); the stars, value numerals, drawer numbers, the stamp, the service arrows, `::selection`, the "Only National Closet Co." badge and the review initials (painted `--muted` on `--ink` by a stray selector) are fixed. Measured as rendered on 20 pages at 375 and 1280 px: no text under 4.5:1 (3:1 large).
- **LCP:** the home page's LCP element was the "organized by <month>" line, rewritten late by `js/main.js`; it is now filled inline as the hero paints and main.js leaves it alone. The hero picture is `srcset` 480/800/1280 with a preload and `decoding="async"`. Montserrat is self-hosted on every page (declared in `styles.css`, preloaded) instead of the Google Fonts swap that was the posts' LCP. GA4 and the Meta pixel load on the first interaction or 3.5 s after load. Header logo is a 4.7 KB WebP (was a 28 KB PNG). 38 pages' lead pictures got 480/800 `srcset` variants; 132 images got `width`/`height`. Four unreferenced originals (1.2 MB) are kept out of `dist/` (`build.mjs → ORIGINALS`). Mobile PageSpeed, live, before → after (after = six home runs and three post runs once the edge's stale `main.js` was purged): home 54 → 52–98, mostly 78–97 (LCP 15.3 s → 2.1–7.7 s); `/blog/california-closets-cost` 58 → 77–85 (LCP 8.0 s → 2.0–2.1 s). The home score still swings: in the slow runs the tags' 3.5 s fallback lands inside the measured window (TBT up to 630 ms), and the LCP is still the capacity line. Next step if it matters: tags on interaction only, or a later fallback. That is a tracking decision, so it was left.
- **Schema:** `potentialAction` SearchAction removed from the WebSite node (the `?q=` page ignored the query); `dateModified` on the 20 WebPage/AboutPage nodes that lacked it (site-kit lastmod dates them); a `Service` node on the eight comparison pages; `license` and `acquireLicensePage` on the 41 logo ImageObjects; `sameAs` points at the Business Profile (`maps.google.com/?cid=…`) instead of a place-id search URL; the home WebPage `name` matches its title.
- **Titles and descriptions:** home "Custom Closets in Nashville, TN | National Closet Company"; shelf-depth post "Closet Shelf Depth: 12 vs 14 Inches and Which to Choose"; cost post "California Closets Cost in 2026: Price Ranges by Project"; `/our-work`, `/gallery`, `/reviews`, `/faq`, `/closet-cases`, the Fraley post and `/free-design` cut to 42-56 characters; every description over 160 (19 pages) brought inside 120-160, and a description on `/404`. The two "A Local The … Alternative" H1s now read "A Local Alternative to The Tailored Closet / The Closet Company" (grammar only; same claim, same wording otherwise).
- **The cost post:** opens with the real job (the $6,700 walk-in the national franchises quoted at $12,000-$17,000, and the $2,290 reach-in), linked both ways with `/blog/large-walk-in-closet-6700` and `/our-work`; three FAQ answers now lead with those numbers. Linked into it from the home FAQ, `/our-work`, `/custom-closet-cost-nashville`, `/blog/custom-closet-cost`, the $6,700 post and the fake-discounts post ("California Closets sale").
- **Robots and markup:** `/contract/`, `/estimate/` and `/traffic` disallowed in both robots groups; page content wrapped in `<main>` (and in `chrome.py`'s `page()`); `alt=""` on the Meta noscript pixel; llms.txt says "5.0 from 6 Google reviews"; "seamless", "isn't just" and "say goodbye to" rephrased on six posts.
- **Not touched:** the 19 town pages (held for Phase 5; they keep the Google Fonts link, the old tag loader, the pixel without `alt` and no `<main>`), the comparison pages' competitor claims, tables and H1 wording, every price and claim (the cost post's reported-range table and franchise-fee paragraph stand as they were).
- **Still owed by the owner** (F.md): the towns with real installed jobs; which national brands quoted the $6,700 job and whether he has the paper; a source for each reported California Closets range; which comparison pages he stands behind and a source per competitor claim; today's Google review count and the last 30 customers to ask; typical weeks from signing to install for a reach-in versus a walk-in.
- **Not done here:** merging the six overlapping cost posts and the two listicles (item 7) and the town/comparison consolidation (items 2-3) are later phases; no new FAQs (no page under four has questions supplied by the scan); the CRM's own contrast (`--c-brass` table heads and calendar) and site-kit's `GEO_ALLOW` note (the gate is hard-coded to US in `_middleware.js`) are unchanged.

## 2026-10-07 (CRM: Noah removed, Anthony Potts added)
- **What the client asked for:** Michael: "remove noah from the crm and add Anthony Potts his email will be the hello@nationalclosetco.com with the password … to login to the crm."
- **Noah Blair** (team member 2, inactive since 2026-10-01) is deleted from `team_members`, with his three assignments (consult 40, jobs 48 and 49). Nobody else is assigned to those in his place.
- **Anthony Potts** is team member 4, `hello@nationalclosetco.com`, no role set yet (edit it at `/crm/team.html`). The CRM sign-in `hello@nationalclosetco.com` now shows as Anthony Potts, and its password was reset with `crm/setup-admin.mjs`; the new one is `NCC_CRM_PASSWORD` in `~/.env`. Anyone else who signed in as hello@ needs the new password. A live sign-in was checked (200, `ok:true`).
- Data change only, in the live D1; the code change is comments. No deploy.
- **Later the same day:** Michael: "Anthony is a manager." His role is now `manager`, and the Team screen's role list offers manager (`crm/team.html`). The role is a label only; nothing in the CRM keys off it. Deployed 5490e950.

## 2026-10-06 (CRM: invoice the full remaining balance when the install is scheduled)
- **What the client asked for:** Michael: "I need a button to check to invoice for the remaining balance on install schedule instead of just the 25%."
- **The checkbox:** "Invoice the full remaining balance, not 25%" sits beside the install date. It shows on the job's action card and in the Schedule modal (the pipeline's Scheduled step), and only while the job has no install date, because that first date is what raises the invoice. Ticked, the PATCH carries `bill_balance: true`. `functions/api/projects/[id]/index.js` then raises the balance invoice at once instead of the scheduling one, through `createInvoice`'s new `early` option.
- **What the customer sees:** "Remaining balance (N%) — your installation is scheduled". The email note says it is the last N% of the project and nothing else is due after it. A final-payment discount rides on it as it would on install day.
- **Nothing is billed twice:** the install-day hop (installing/completed) dedups against that balance invoice. Unticked, nothing changes: 25% at scheduling, the rest on install day.
- **Tested** on the local CRM (4119) with a $10,000 job, a $5,000 deposit and a $300 discount. Ticked, both the card and the modal raised one $4,700 balance invoice, and Start install added nothing. Unticked, it raised the usual $2,500 scheduling invoice. At 375px the checkbox row is 44px tall with no overflow. `docs/crm.md` is updated. Deployed d9f959dc.

## 2026-10-06 (/crm/traffic: traffic-kit's tabbed page)
- **What the client asked for:** Michael: "change the traffic page to the new version."
- **The page:** `/crm/traffic` is now traffic-kit's tabbed dashboard (Edge, Search Console, Analytics, Google Ads, Bing). It replaces the bespoke page, stays behind the CRM sign-in and has a CRM link in its top bar. `crm/traffic.html` is built by `tools/traffic/port.py` from `~/traffic-kit/template/public/traffic/index.html` with anchored edits, so a later kit version goes in the same way (`docs/traffic.md`). The edits:
  - the brand;
  - the CRM sign-in and sign-out;
  - an All visitors / Tennessee switch (`?tn=1`);
  - forms in place of the kit's calls;
  - a "Which state" card in place of devices;
  - no crawler card.
- **The endpoints:** `functions/api/traffic/` holds `data`, `ads`, `watch` and `bing`, behind a folder middleware with the CRM's `requireAuth`. `watch` and `bing` are the kit's files unchanged. `data` and `ads` are ported to this site's tables:
  - visits come from the beacon's `page_engagement` (rows with a channel, since 2026-09-13);
  - forms come from the website's `leads` rows (`functions/_lib/traffic-leads.js`).
  The old `/api/traffic-channels`, `-rankings`, `-ga4`, `-watch` and `-bing` are removed. `/api/traffic` stays for the CRM home page.
- **Google Ads tab:** `site.json → traffic.kit` is now `traffic-kit`, so the nightly ads-report sync (`com.zorvalabs.ads-sync`) writes this account's `ads_*` tables into the live D1. It was run once by hand with `--apply`. The tab shows the paused campaign's last run: Aug 17–Sep 15, $2,398, 131 clicks, 4 conversions.
- **How it was checked:** on a local CRM over copies of the live tables, then on the live site signed in.
  - Over 30 days: 569 visits, 4 forms, 26 ad visits. With the Tennessee switch on: 110 visits, 25 of the 26 ad visits.
  - Every tab drew without errors, and nothing was wider than the viewport at 375 px.
  - A signed-out visit goes to the CRM login, and the endpoints answer 401.
- **Noticed:** only 19% of the beacon's visits in the last 30 days came from Tennessee. Virginia, Washington, Oregon and New York send many, most likely headless browsers on hosting networks.
- **Not done:** taps to call are not logged on this site, so the page counts forms only. A first-party call beacon would add calls.
- Deployed e16395aa.

## 2026-10-06 (CRM: a discount on the final payment, breadcrumbs, no costs on the proposal)
- **What the client asked for:** Michael: "a way to add a discount for the final invoice after the booking is set in the crm, there should also be bread crumbs for going back to the previous job screen when clicking on proposals or messages, etc... Remove the calculations from the proposal screen and only show them on the job screen."
- **Discount on the final payment:** a booked job (contracted → completed) gets a "🏷 Discount on final payment" button on its Invoices tab and its action card. It takes $ or % of the job total, a reason the customer sees, and Remove. Migration **0073** (applied to the live D1) adds `projects.final_discount_cents` / `final_discount_note` and `invoices.discount_cents`. The new `POST /api/projects/:id/discount` sets the discount and moves any money already billed and unpaid. It refuses more than is still owed, since collected money would need a refund. The job total in billing, the jobs list, the P&L (with `costBasis`), Receivables and the job card are all net of it. The scheduling payment ignores it, so the whole discount comes off the final invoice. The CRM invoice sheet, the invoice email and `/invoice/` show it as a discount line. Setting it emails nothing. How it works: `docs/crm.md` → Invoices and Stripe.
- **Breadcrumbs:** Jobs › job › Proposals/Contracts/Invoices › document on the proposal, contract, invoice and estimate pages. Their back link is now "← Back to job" and goes to the tab you came from (`SSCrm.jobCrumbs`; `docs/crm.md` → Getting around). Messages already open inside the job.
- **Proposal page:** the cost-rate bar and the per-option cost/profit boxes are gone. "Expenses & profit" on the job is the one place for those figures. `proposals.cost_rates` stays in the D1, unused.
- CRM assets pinned `crm-app.css?v=ncc123`, `crm-app.js?v=ncc112`.
- **How it was checked:** a local CRM (`wrangler pages dev dist` over a seeded local D1, `docs/tracking.md`) with a $10,000 job, $7,500 paid and a $2,500 final invoice open:
  - A $250 discount took the invoice to $2,250 and the job to $9,750. The sheet showed Subtotal $2,500, the discount line and Total due $2,250.
  - Removing it put back $2,500.
  - A $300 discount set before the final invoice existed gave a $2,200 balance invoice carrying it.
  - $10,000 was refused ("$2,500.00 can come off").
  - The breadcrumbs and back links were correct on all four pages, and the proposal showed no cost figures.
  - At 375px nothing was wider than the viewport, the dialog fit, taps were ≥44px and the discount text measured 5.02:1.
- Nothing on the live site was discounted or emailed.

## 2026-10-05 (lead forms: email and the space required)
- **What the client asked for:** Michael, after lead #86 (Stacia Graffia, Google organic, home page) came in with a name and a phone only: "make email and what they want required."
- **Every lead form** (36 pages' `form[data-lead]`, the homepage's bottom form) now has a required **Email** and a required **What space?** select after Name and Phone; the select's options are the CRM's `SERVICES` (so Kitchen Cabinets and Bathroom Vanity, missing from the public picker, are back in step). The homepage ballpark takes its space from its chips as before and gains a required Email. The trade-partner form already required both.
- **`/api/contact`** answers 400 "Name, phone, email and the space are required." without all four (and checks the email's shape), before anything is saved. The bot and spam gates still run first.
- **The follow-up step** (`js/main.js → mountDetailsStep`) now offers the address and a note; it shows the email or the space only if the form didn't send them. Assets pinned `ncc129` (`chrome.py PIN` and every page). `/privacy`'s form paragraph rewritten (`stage5_privacy.py`), `docs/tracking.md` and `docs/content.md` updated.
- Checked in the browser pane at 375 px (four full-width fields, nothing wider than the viewport, the form refuses name + phone alone) and 1024 px (two by two), and the ballpark (space set from the chip, email required). Deployed 1c9dd4fd; on the live site name + phone alone gets the 400.
- **Test lead #87 "Form Check"** (615-555-0100): my first live check reached the edge before the new deploy had propagated, so it saved and sent the team the usual new-lead alert. Archived (`archived_at`), not deleted.
- **Trade-off to watch:** the two-field form was cut down on 2026-09 because most visitors who started the four-field one left it. Watch the lead count over the next weeks.

## 2026-10-03 (Don Bruce: one job, one invoice)
- **What the client asked for:** Michael: "combine all into one job and one invoice" (after confirming the record: $284.20 paid on the shoe tower, nothing on the laundry). No email to Don.
- **Live D1:** project #57 renamed "Shoe Tower & Laundry — Don Bruce"; INV-2026-0034 ($320 laundry deposit, never sent) voided; **INV-2026-0035, $924.20, "Shoe tower and laundry shelving — remaining balance"**, type `custom`, tied to C-2026-0029, open and not emailed. That is the whole job ($1,208.40) less the $284.20 paid, so the scheduling and install-day milestones bill nothing (what is left to invoice is $0). The two signed contracts stay as signed. Checked on the live CRM: booked, $1,208.40, $284.20 paid, $924.20 balance; no email to Don today.
- **Code (deployed 2e46a9a7):** `markInvoicePaid` marks a contract's deposit received when any invoice tied to it is paid and covers the deposit, not only a `deposit`/`full` invoice, so C-2026-0029 shows its deposit paid once INV-2026-0035 is. A `custom` invoice offers no deposit/full choice on `/invoice/`, so Don sees one amount.
- **Still owed:** sending INV-2026-0035 is Michael's call (Send on the invoice in the CRM).

## 2026-10-03 (Don Bruce's laundry deposit; online accepts lost pay-in-full)
- **What the client asked for:** Michael: "Don didn't make a full payment on the first invoice", then "the second invoice is for $640 and it didn't ask him to pay anything."
- **The record:** INV-2026-0024, the shoe tower deposit (C-2026-0028, $568.40), $284.20, paid by card 2026-08-28; Stripe live agrees (pi_3U9QOKFwmijYgch10XgVBrPK, $284.20 received, no refund or dispute), and it is the only Stripe payment on the job. The laundry contract C-2026-0029 ($640) was never billed: signing it showed Don the shoe tower's paid deposit (the dedup bug fixed earlier today).
- **INV-2026-0034 corrected to $320**, "Laundry shelving — deposit (50%)": C-2026-0029 as signed is 50/25/25 with a $320 deposit, not the $640 pay-in-full this session first raised from the proposal's setting. Still open and not emailed.
- **Bug: an online accept dropped pay-in-full.** The customer's accept passed `createContractFromProposalTier` only the proposal's id, project, number and tier, so `payment_plan` and `default_contract_type` were never read and every online accept made a 50/25/25 contract. It now reads the stored proposal first (deployed 7eeb0d87). Only Don's contract was affected (PROP-2026-0050 pay in full → C-2026-0029 installments).

## 2026-10-03 (hello@ CRM password)
- **What the client asked for:** Michael gave the hello@ password and asked for it to be set and noted in `~/.env`.
- Set with `node crm/setup-admin.mjs`, and `NCC_CRM_PASSWORD` in `~/.env` updated (single-quoted: the value has a `$`). Signed in on the live site with the value read from `~/.env`, read Don Bruce's job card (booked, $1,208.40, $284.20 paid — the fix above, confirmed on the live CRM), signed out. The open item about the stale password is closed in `CLAUDE.md`.

## 2026-10-03 (Don Bruce's job, and jobs with two contracts)
- **What the client asked for:** Michael: "where is the don bruce job?", then "same job, create the invoice and fix the bugs", and "do not send any emails to the client."
- **What had happened:** project #57 (Shoe Tower — Don Bruce) was booked on 2026-08-28 (C-2026-0028, $568.40, deposit INV-2026-0024 $284.20 paid). A second proposal on the same project, PROP-2026-0050 (laundry shelving, $640, pay in full), was accepted and C-2026-0029 signed on 2026-09-01. Accepting it set the project back to `proposed`, so it vanished from Jobs; signing found the shoe tower's paid deposit (the deposit dedup was per project), so the laundry was never invoiced; and every total read the newest contract alone, so the job read $640.
- **Fixed in code** (deployed 42d15192): `_lib/job-total.js` totals a job as every signed contract once (a revision of the same proposal once), with the accepted tiers on the same rule, and the jobs list, job card, vendors, P&L, cash flow, payables, receivables and `getProjectBilling` use it. A deposit is per deal: `getProjectBilling(db, id, { contractId, proposalId })` and `existingInvoice` match the contract or its proposal; the `/invoice/` pay-in-full choice reads the invoice's own deal. `createContractFromProposalTier` and contract signing never move a booked job back to `proposed`, and signing a no-deposit contract on a booked job doesn't re-book it or resend the Booked email. Checked against the live D1 before deploy: of 41 projects only #57 changes total.
- **Don's job, in the live D1:** #57 back to `contracted` (booked); INV-2026-0034, $640, "Laundry shelving — payment in full", tied to C-2026-0029, **open and not emailed**. The job now reads $1,208.40: $284.20 collected, $640 invoiced and open, $284.20 still to bill (the shoe tower's 25% + 25%, billed as usual at scheduling and on install day). Nothing was emailed to Don; booking a job with no install date sends nothing automatic, and no sweep reminds about open invoices.
- **Still owed:** sending INV-2026-0034 to Don is Michael's call (the invoice's Send in the CRM emails it). A manual price on a job card still overrides the sum of contracts.

## 2026-10-03 (CRM login for Terry McCarthy)
- **What the client asked for:** Michael: set Terry McCarthy's CRM login, tmccarthy33@yahoo.com, with the password he gave.
- `node crm/setup-admin.mjs` wrote the login to the live D1 (`admin_users`), display name "Terry McCarthy" (Terry was already on the team roster). Signed in on the live site, read an authenticated endpoint (200) and signed out. The password is not in the repo or `~/.env`.
- The CRM has no roles, so Terry's login has the same full access as hello@. `docs/crm.md` → Sign-in updated.

## 2026-10-03 (/crm/traffic blank)
- **What the client asked for:** Michael: "the traffic page is blank."
- **Cause:** the Bing block ported from traffic-kit on 2026-09-24 (7571498) sits inside the page's `innerHTML` template string, and its CSS `content:"\2212"` (the minus on the open "Show all" toggle) is an octal escape, which JavaScript refuses inside a template literal. The whole render script failed to parse, so the page showed the CRM chrome and nothing else from then on. Now `"\\2212"`, which writes the same CSS. Checked: every inline script in `crm/traffic.html` parses, and the page renders all four sections locally; deployed 80aa3a74.
- **For the next port:** a traffic-kit block pasted into a JS template needs its backslashes doubled. NWD's and the network's traffic pages carry the block as plain HTML and parse clean.

## 2026-10-03 (receivables PDF and P&L show all income)
- **What the client asked for:** Michael: "the receivables report in the crm isn't showing all receivables on the pdf download", then "make sure all P&L and receivables show all income."
- **Receivables PDF (and CSV):** the screen showed open invoices *and* the Remaining balances (booked job value not yet invoiced), with Total owed = both; the PDF and CSV printed only the open invoices. Live on 2026-10-03 that meant $1,423.05 of $22,898.71. `crm/reports.html → brandedReceivablesHTML()` now carries Total owed / Billed / Overdue / Remaining balance, the Remaining balances table with its total, and a note on what each figure is; the CSV adds the same table and Total owed.
- **Wall-finishing income was missing from the P&L and the job card:** accepting a `wallprep` proposal (`_lib/lifecycle.js`) wrote the closet alone as the job price and parked the wall amount in `job_financials.wall_total_cents`, which nothing has read since the wall became a line inside the gross. Wonda Askew (#66) was short $850 and Derek Smith (#69) $750. `resolveFinancials` now folds a legacy `wall_total_cents` back in as the wall-charged line (no D1 change; saving the card itemizes it), and new wallprep contracts write the whole price with closet and wall as the charged lines. `wall_total_cents` added to the P&L, jobs list, payables and cash-flow queries.
- **Jobs invoiced outside the won stages:** Shoe Tower — Don Bruce (#57) has an accepted $640 proposal and a paid $284.20 deposit but its card is still "proposed", so the P&L left it out and receivables skipped its $355.80 balance. Both reports now count any job with a non-void invoice, and the P&L never reports a job's revenue below what was invoiced on it.
- **Checked against the live D1:** 26 paid invoices, $72,148.80, every payment tied to an invoice and every invoice to a job; the P&L (all time) now $95,132.29 across 15 jobs (was $92,892.29 across 14). Lesia Wood (#44) stays as itemized on her card ($11,141.98, $84.78 over the contract). The rendered receivables PDF checked in the browser pane with the live figures. Deployed b3ba0a60.
- **For Michael:** move the Shoe Tower job (#57) to Booked if the work is going ahead; it reports correctly either way now.

## 2026-10-02 (Klarna removed from Stripe and the site)
- **What the client asked for:** Michael: "remove Klarna from stripe options and from the website. Don't use or offer klarna any where on the site or in stripe."
- **Stripe:** Klarna's display preference set to `off` in the default payment method configuration on the live account (`pmc_1TdEkIFwmijYgch11rn42XgR`) and the sandbox (`pmc_1TdEkcFp54lWWmFAsyQaE1wV`), over the API. This closes the "turn off Klarna" open item.
- **Code, so it can't come back from the Dashboard:** `_lib/stripe.js` exports `EXCLUDED_PAYMENT_METHODS = ["klarna"]` and sends it as `excluded_payment_method_types` on every PaymentIntent (tested on the sandbox with API version 2024-06-20: the parameter is accepted and Klarna is left off the intent). The invoice endpoint's `piAcceptable` now recreates a stored intent that still lists Klarna, and the idempotency key went from `_v3` to `_v4` so a recreated intent isn't the cached old one. The one open invoice with an intent (INV-2026-0032) is processing and isn't touched. `/invoice` dropped `klarna` from `paymentMethodOrder`. In the CRM, "Klarna" is gone from the record-a-payment method picker and from the method labels. The live D1 had no Klarna text in templates, contracts or email templates and no Klarna payments.
- **Copy:** `/proposal` no longer offers Klarna ("card, bank transfer (ACH) or digital wallet"). `/faq`'s "Do you require a deposit, and do you offer financing or buy now, pay later?" (answered "Yes to both") is now "Do you require a deposit, and how do payments work?", answered "Yes." The FAQPage schema follows from the build. `/custom-closet-cost-nashville`'s "Use financing wisely — flexible payments" tip is now the three-step payments. The page-factory sources (`sections/7-faq.html`, `sections/head.html`) and the seed contract template in migration 0006 no longer carry the old Klarna paragraph, so a rebuild can't bring it back.
- Deployed 98c42fd6; no page on nationalclosetco.com contains "Klarna" or "pay later"; submitted (IndexNow 2 URLs, Search Console, Bing).
- **Affirm too (Michael: "remove affirm as well"):** its display preference was "on" in both configurations, though Stripe had it unavailable, so it was never offered. It is now `off` on live and sandbox, and `EXCLUDED_PAYMENT_METHODS` is `["klarna", "affirm"]` (sandbox test: both left off the intent). No page ever named Affirm. Deployed 25e8e096; no page content changed, so nothing to submit.

## 2026-10-01 (honeypot hidden from autofill; every dropped submission kept)
- **Why:** on 2026-10-01 cabinetmakerpro.com dropped a real contact-form submission: Chrome autofilled the honeypot `zq7x`, which was only positioned off-screen, so the endpoint treated the visitor as a bot, answered `{ok:true}` without saving, and left nothing but a console line. Michael asked for the same fix on every site with the same code. This site's honeypot is `hp_url`, injected into each `form[data-lead]` by `js/main.js`.
- **What changed:**
  - `js/main.js`: the `hp_url` input is `display:none!important` (was off-screen at `left:-9999px`). Browsers don't autofill a field they can't focus; a script reading the HTML still fills it. The field's name, `tabIndex`, `autocomplete="off"` and `aria-hidden` are unchanged, and `FormData` still carries it.
  - `functions/_lib/spam.js` → `botReason`: an `hp_url` value that is contained in, or contains, the submitted `name`, `email`, `phone`, `address_street`, `address_city`, `address_zip` or `zip` is autofill and no longer a drop. A real drop's reason now carries the value (`honeypot: …`, first 60 characters).
  - `functions/api/contact.js` and `functions/api/lead.js`: a `botReason`/Turnstile drop is inserted into D1 `lead_drops` (reason, name, email, phone, message, page, country, hp_ms, ua) inside try/catch before the `{ok:true}` answer, so a failure can never change the response. Never emailed, never put in `leads`. The `spamReason` paths are unchanged (`contact.js` still emails a "[Filtered — please review]" alert; `lead.js` still drops those without a record, as before).
  - `crm/migrations/0072_lead_drops.sql` (site-kit's `lead_drops` SQL), applied the way this repo applies its migrations: `npx wrangler d1 execute nationalcloset-crm --remote --file=crm/migrations/0072_lead_drops.sql`. `docs/crm.md`, `docs/tracking.md` and `site.json` say so.
- **Verified:** `node build.mjs` (`build.check` is null; `site-kit check` has nothing to see here since the honeypot is injected by script). `botReason` in node: honeypot equal to the name or phone → null, `http://bot.example` → `honeypot: http://bot.example`. Deployed `5a0eda0e`; the live `/js/main.js` carries `display:none!important`; bot-shaped JSON POSTs to `/api/contact` and `/api/lead` both answered `{"ok":true}`, left no lead, and each left one `lead_drops` row, which were then deleted. The `main.js?v=ncc128` pin is unchanged: `.js` is served `max-age=600, must-revalidate`, so visitors have the new file within ten minutes.
- **Lost leads, read-only look:** `leads` per month: June 4, July 15, August 12, September 10 (41 in all). Page views (pageviews table starts 2026-07-26): July 1,971, August 9,076, September 3,320. This D1 keeps no form-start or submit events, so there is nothing to compare the leads against. The lead count held steady through the months, which doesn't suggest a stretch of dropped leads, but drops before today left no trace and can't be checked.
- **Still owed:** read `lead_drops` after a few weeks.

## 2026-10-01 (Noah Blair removed from the CRM)
- **Why:** Michael: "yes remove noah from the crm" (the open item from the owner change above).
- **Live D1:** `team_members` #2, Noah Blair (noah@blaircustominteriors.com), set `active = 0`, exactly what the Team page's Remove does (`DELETE /api/team/[id]`). He had no upcoming consult assignments to drop, and an `activity_log` row records the change. He no longer appears in the assign pickers or the roster. He no longer gets the morning consult brief, including the "nobody assigned → the whole active roster" fallback, which is now Michael alone.
- **Kept as history:** his past assignments, the 2026-09-23 consult (appointment #40) and jobs #48 (installing, install 2026-10-01) and #49 (completed). They only display; nothing sends on a job assignment. Never a hard delete: assignments cascade on delete.
- `docs/crm.md` and a comment in `functions/api/team/index.js` updated. No deploy needed: data only.

## 2026-10-01 (the Bible verse removed)
- **Why:** Michael: "remove the bible quote from national closet."
- **/about** foundation paragraph (`stage4.py → FAITH_P`): the Colossians 3:23 sentence and the verse are removed. The sentence after it, which explained the verse, now stands alone: "We are dedicated to excellence, to treating others with respect and fairness, and to the belief that a job worth doing is worth doing right." The rest of the paragraph and the "A faith-based business, built on integrity" heading are unchanged. No other page quoted scripture.
- `css/styles.css`: the now-unused `.faith__p q.verse` rule is removed, and the homepage's inline copy re-synced by the sweep. Deployed `7378f1ff`, submitted (1 URL).

## 2026-10-01 (Michael Blair the only owner)
- **Why:** Michael: "remove noah blair, only michael blair is the owner."
- **/about** (built by `stage4.py → build_about_page`): Noah Blair's card and his Person schema node are removed. Michael is "Founder & Owner" on the card and in the schema (was "Co-Owner"), and the Organization's `employee` lists only him. The note reads "One owner, one crew, every project." The foundation paragraph now opens "Michael Blair built National Closet Company on a simple foundation…" and continues in the company's "we" (same values, same verse). No other public page named Noah.
- **Kept as written:** the Google review quoted on /about, /reviews and the cabinets page ("The owners are wonderful people…"); it is the customer's own words.
- **Not changed, waiting on Michael:** the CRM roster still has Noah Blair (noah@blaircustominteriors.com, role `owner`). He is assigned to consults and receives the morning consult brief. Removing him or changing his role there changes who gets the briefs.
- `CLAUDE.md`, `site.json → client.contact` and a comment in `functions/api/team/index.js` updated. Deployed `a53b89c8`, submitted (1 URL).

## 2026-10-01 (readable lead alerts; Blair Custom Interiors removed from the site)
- **Why (alerts):** Michael said the contact forms were "sending garbled messages" that looked like spam. They were real leads. The form asks for a name and phone only, and the alert went out at that moment printing every other field empty: "Email (not given — ask on the call)", "Address ,", a Maps link to ", ,", "Considering (not specified)", "(no message)". Whatever the customer then added on the details step was saved to the CRM with no email at all. The example he forwarded: Catherine O'Mara (lead #85, 2026-09-30) added her email, Reach-In Closet, 1706 Stewart Place and a note, and none of it reached the inbox.
- **`functions/_lib/lead-alert.js` → `sendLeadAlert()`**, used by `/api/contact` and `/api/contact-address`: lists only the fields given (Name, Phone, Email, Space, Address on one line, the page the form was on, the customer's note), plus Text and Open-in-CRM buttons. The details step now sends a second alert, "<name> added details…", with everything known, Reply-To the customer, in the same Gmail thread (the first alert's Message-ID is `<lead-<id>.alert@nationalclosetco.com>`; `sendStaffAlert` now passes `inReplyTo`/`references`). The spam-filtered "[Filtered — please review]" alert is unchanged.
- **Checked:** both alerts rendered with a stubbed sender for lead #85's data (name + phone only; then everything). Not tested with a live submission: a preview shares the live D1, so a test would be a real lead and a real email. The next real lead is the test.
- **Why (Blair Custom Interiors):** Michael asked to remove every mention. Gone from all 70 public pages, `llms.txt` and the privacy page: the top bar is back to "Family-owned · Serving Nashville & all of Middle TN"; the drawer line, the footer parent block and the copyright mention are removed; `parentOrganization` is out of every schema block; the copy sentences that named it are cut. The "parent company coordinates the licensed plumbing and electrical trades" claim went too (cabinets FAQ and the cabinets page), and so did the About FAQ "Are you part of Blair Custom Interiors?". About's description is now "Meet the family behind National Closet Company in Gallatin, TN: …".
- **`tools/site-build/stage4.py`:** the sweep now *removes* the parent company (`PARENT_SUBS`, `strip_parent()`) instead of adding it, so a re-run can never put it back; the About and Cabinets pages are rebuilt from cleaned text. `stage5_privacy.py`, `css/styles.css` (a comment), the site-build README, `site.json → client.name`, two `_middleware.js` comments, `CLAUDE.md` (a standing call) and `docs/design.md` are updated to match.
- **Left on purpose (internal, never served):** the team's @blaircustominteriors.com mailboxes (the roster, migration 0070, the consult brief), the history in this CHANGELOG, and `docs/google-ads.md`'s note that BCI runs its own closet ads.
- Deployed `ad827c39`, submitted (70 URLs: IndexNow 200, Search Console, Bing).

## 2026-09-30 (completing a job sends the final invoice; Send on a phone)
- **Why:** Michael marked the Marquart job (#49) Completed today and no final invoice went out. The job had been moved to Installing on 2026-09-26, four days before its install date (2026-09-30), and that raised and emailed the balance, INV-2026-0031, $4,536.51 (the last 50%, no scheduling invoice having been raised), with the "we're installing today" email. Completion then asked for the balance again, `createInvoice` found it and returned without a word. Still unpaid today.
- **`_lib/invoices.js → billOnCompletion()`**, called by `PATCH /api/projects/[id]` on a move to `completed` instead of the bare balance: raises the balance if it never was; bills any money still uninvoiced as one `custom` invoice, "Final payment — remaining project balance"; re-sends the balance invoice if it is open and not fully paid, unless it was raised in the last 12 hours; logs `invoice-resent`. `sendInvoiceEmail` now shows what is left on an invoice (amount − paid), which is all the pay page charges, so a re-send after a partial payment asks for the rest.
- **Checked:** the function against an in-memory copy of the schema and migrations: never billed → one balance invoice; balance unpaid 4 days → re-sent; balance raised 3 hours ago → nothing; balance paid → nothing; contract $1,000 above what was invoiced → a $1,000 invoice plus the re-send.
- **Sending an invoice from a phone** (Michael: "there's no way to send the invoice from the CRM mobile"). The job's Invoices tab had no Send at all (`resendInvoice()` in `project.html` was never called), and at 375px each invoice row's pinned first cell filled the screen, leaving the amount and the buttons out of reach. Now each outstanding invoice has **✉️ Send** (asks first, then emails it with its pay link), and at ≤700px `.inv-tbl` lays each invoice out as a card with its buttons wrapped underneath (`crm-app.css`). CSS pin `ncc122` on the 27 CRM pages. Checked in the browser at 375px (every button on screen, no sideways scroll) and 1280px (one row, as before).
- **Owed:** deploy (not done from the cloud session: no credentials there). The Marquarts' INV-2026-0031 was not re-sent by this change: after the deploy, Send on it (the job's Invoices tab, or the invoice itself) does it.

## 2026-09-29 (self-booking removed: customers ask, a designer texts to set the visit)
- **Why:** Michael asked to remove the feature where visitors schedule their own appointments on the site. Two consults were ever self-booked (source `web`, the last on 2026-09-27); 31 were booked by staff in the CRM.
- **Every CTA → `/#consult`** (the request form), about 500 links on 73 pages and in the factory (`stage4.py`): the header "Free Design", the drawer, the mobile bar, the footer, the in-page buttons, the home page's service cards. Labels kept. The "— or pick your time now →" / "book it now →" clauses after the forms are gone. `js/main.js`: a page with its own `id="consult"` form scrolls to it and focuses the name field instead of leaving for the home page; `consult_cta_click` counts `/#consult` too.
- **The form's second step** no longer offers "Pick my visit time now"; it says a designer texts within one business day, then the optional details. `ncc_lead` (sessionStorage, only for prefilling the booking page) is gone. The welcome email (`_lib/lead-ack.js`) no longer links to a booking page.
- **`/book/` is cancel-only:** `/book/?cancel=<token>` (the link in confirmation and reminder emails, staff-booked visits included, and the install invite) still cancels through `/api/public/cancel`, with "call/text to reschedule". The bare `/book/` 301s to `/#consult` (`_middleware.js`). The page stays noindex and out of the sitemap.
- **Deleted:** `functions/api/public/book.js`, `public/slots.js`, `functions/api/availability/`, `crm/availability.html` (its only use was the public slot grid), its CRM nav entries and the calendar's "Edit availability" button, the unused `.slot` CSS. The `availability_rules` / `availability_blocks` tables stay in D1, unused. The contract page's install picker was already never called; untouched.
- **Privacy page** (`stage5_privacy.py`, regenerated): no booking page, no `ncc_lead`; visit confirmations and the offline `booked_consultation` are for visits we set up. Thank-you meta: "requesting", not "booking". Cache pins: pages `ncc128`, CRM `crm-app.js` `ncc111`.
- **Manual:** standing call "no self-booking" in `CLAUDE.md`; `docs/tracking.md` and `docs/crm.md` updated.

## 2026-09-28 (the new-post steps are in the manual)
- `CLAUDE.md` and `docs/content.md` now give the full order for a new post: `stage4.py`, then `apply-alt.mjs`, then `node build.mjs`. The byline entry below found that order (the sweep rewrites some alt text), but until now it was only in its "Owed" line. `/blog-post` in fleet sends every post through the site's own steps from this manual.

## 2026-09-28 (every post signed by Michael Blair, with a byline under the title)
- **Why:** the estate rule since today (`~/fleet/docs/content-standards.md` §7, `~/fleet/skills/blog-post/SKILL.md`): posts on our own sites are signed by Michael Blair. This is one of ours (`site.json → client.contact` "Michael Blair & Noah Blair"), and `fleet audit` failed it: "30 post(s) not signed by Michael Blair", every BlogPosting's `author` being the Organization. Michael asked for the author to be his Person node and a visible byline on each post, made by the generator so the next build keeps it.
- **The generator:** `tools/site-build/stage4.py` gains `AUTHOR` (Person: "Michael Blair", url `https://nashvilleswebdesign.com/about/`, sameAs that and `https://zorvalabs.com/team/michael-blair`) and `sweep_posts()`, run in part 1 after the credit sweep. It sets `author` on every BlogPosting (the 29 posts' own nodes and the 29 in `/closet-cases`' `blogPost` list) and on the pricing guide's `Article` (`/custom-closet-cost-nashville`, which the first run missed and `blog-post byline` then named; the `publisher` stays National Closet Company, untouched) and puts on those 30 pages `<p class="byline">By <a href="/about#michael-blair">Michael Blair</a> · <time datetime="…">…</time></p>` under each post's h1, dated by its `datePublished`. Idempotent: a second run changes nothing. The byline links to his bio on `/about`, not off the site.
- **`css/styles.css`:** `.phero .byline` (0.95rem, 600, `--muted` on `--fog`, 4.8:1, the breadcrumb's pair; the name in `--ink`, underlined), re-synced into `index.html`'s inline stylesheet. No pin bump: the CSS is cached 10 minutes.
- **`ROOT` in `chrome.py` and `stage4.py`** is now the checkout the script sits in, not the main clone's path, so a run from a worktree edits the worktree (it used to edit `~/nationalcloset-site`). `tools/site-build/README.md`, `docs/content.md` and `CLAUDE.md` say how posts are signed.
- **Checked:** `stage4.py` then `tools/images/apply-alt.mjs`: 29 posts and `closet-cases.html` changed, nothing else but the CSS; `node build.mjs` (lastmod: the 30 changed pages dated today, 40 kept). In the browser pane at 375px: the byline under the title, 20px gutters, no sideways scroll.
- **Deployed** `c63f13d2` (the posts), then `dbab1f23` (the pricing guide); live pages serve the Person author and the byline; submitted (IndexNow 30 URLs then 1, 200; Search Console; Bing).
- **Held:** `node ~/fleet/skills/blog-post/bin/blog-post.mjs byline nationalcloset` → "every post on the built site is signed right" (exit 0); `fleet audit` exit 0, nothing on nationalcloset.
- **Owed:** nothing. A new post: run `stage4.py` (and `apply-alt.mjs`) before building, or write the byline and author as the sweep does.

## 2026-09-28 (the privacy page names the tags' ids and cookies, the geo-gate and Cloudflare's beacon)
- **Why:** site-kit `check` has a Privacy step since `3893e37` (rulebook 8, `~/fleet/docs/content-standards.md` §5). Over every live site it found yesterday's page naming Google Analytics without the id the pages load, `G-EJEDXZZWJN`. Michael asked for each flagged page to say what the site's code does.
- **`tools/site-build/stage5_privacy.py` → `privacy.html`** (the factory, then the page it writes), three additions and the date:
  - "Each of them sets cookies of its own" now names them: GA4 `G-EJEDXZZWJN` → `_ga`, `_ga_EJEDXZZWJN`; the Ads tag `AW-18306256681` (`js/main.js → GADS_ID`, still configured though the ads stopped 2026-09-22) → `_gcl_au`, and `_gcl_aw` after an ad click; the Meta Pixel → `_fbp`, and `_fbc` after a Facebook or Instagram ad click;
  - the visit log paragraph says what it implied: visits from outside the United States are turned away (`ALLOWED_COUNTRIES` in the middleware);
  - Cloudflare's own Web Analytics script: Cloudflare injects it into every page on the live domain (not in the repo, so the build and `check` never see it) and `_headers`' CSP allows `static.cloudflareinsights.com`. It reports load speed and the page, and sets no cookies;
  - "Last updated September 28, 2026". The factory's docstring lists where the ids and the beacon come from.
- **Checked:** `python3 tools/site-build/stage5_privacy.py` (only these lines changed), `node build.mjs` (lastmod: `/privacy` only); `site-kit check .` → Privacy "✓ /privacy is linked from every page and names what they load: G-EJEDXZZWJN, Cloudflare Turnstile, Google Fonts, the Google Ads tag, the Meta Pixel, Stripe". In the browser pane at 375px: no overflow, the new lines, the date.
- **Deployed** `97e28440`; submitted (IndexNow 1 URL, 200; Search Console; Bing).
- **Owed:** as before, the page changes with the code (a new tag, a form field, the ads coming back, `ncc_attr`'s rules).

## 2026-09-27 (a privacy page, linked from every page's footer)
- **Why:** the estate's scanner (core 4.0, check `about-privacy`, rulebook rule 8) found no privacy policy linked from the home page, and `/privacy` answered 404. Michael asked for one on every site that lacked it: what the site's own forms and analytics keep, read from the repo, in the business's name.
- **`/privacy` (`privacy.html`)**, built with the page factory (`tools/site-build/stage5_privacy.py`, which writes that page and nothing else; its docstring names the code each paragraph comes from). The phero, then the warranty page's `.prose`. What it says:
  - the forms: name and phone, then optional email, space, address and note (`js/main.js`, `/api/contact-address`); the booking page's fields (`functions/api/public/book.js`); what a lead row keeps besides (source page, landing page, referrer, click id and UTM tags, user agent, the truncated SHA-256 of the IP, the GA4 client and session ids; `functions/api/contact.js`);
  - the mail: from hello@ over Google Workspace (welcome, booking confirmation, the morning reminder, proposal, contract, invoices, review requests), the inbox sync that files mail to hello@ with the contact, and the team's consult brief (`docs/automations.md`);
  - proposals, contracts, invoices: private links; what a signature records (name, email, drawn signature, time, user agent, IP hash); Stripe on the invoice page; project files on Cloudflare (R2);
  - Google Analytics, the Google Ads tag and the Meta Pixel: what they're told (`track()`), the `user_data` handed to the Google tag on a saved request, and the booked consults sent to GA4 by `scripts/ads-offline-conversions.mjs`;
  - the edge log (US page views: page, referrer, UTM, click id flag, state and country; no IP) and the seconds-on-page beacon;
  - `ncc_attr` (localStorage, until cleared) and `ncc_lead` (sessionStorage, removed on booking);
  - Cloudflare and Turnstile, Google Fonts (76 of 78 public pages load it), the "Text a photo" link;
  - how to ask what we hold or have it corrected or deleted: hello@ or 629-298-8241.
  No retention period is stated, since none is set.
- Title "Privacy Policy | National Closet Company" (40), description 146, canonical, OG and Twitter image (`/img/hero-closet-og.jpg`, the factory's head), `WebPage` + `BreadcrumbList`. In `sitemap.xml` (yearly, 0.3).
- **The footer link:** `stage4.py`'s chrome sweep gains one idempotent step, Privacy after FAQ in the footer's Company column, and was run over every page: 72 pages, one line each, nothing else changed. The pages with no footer: `404.html` gets it in its links row, the proposal's two footers and the invoice's footer line get it. The estimate and contract pages (no footer on screen), `/thanks/` and `calc.html` don't.
- **Checked:** `node build.mjs` (272 files; lastmod: only `/privacy` new); `site-kit check` finds nothing on the new page (its 42 problems are the earlier titles, descriptions and schema items). In the browser pane at 375px: no sideways scroll, 20px gutters, one h1, the footer link.
- **Deployed** `a2dcf4cb`; submitted (IndexNow 1 URL, 200; Search Console; Bing). Live `/privacy` 200.
- **Scanner** (`--no-psi`): 96, `about-privacy` **pass**: "The home page links an About page (/about) and a privacy policy (/privacy)."
- **Owed:** change the page with the code: a new tag, a form field, the ads coming back, `ncc_attr`'s rules.

## 2026-09-26 (the FAQ schema is the visible FAQ: one list, written by the build)
- **The finding** (Michael): the live site served FAQPage JSON-LD its pages don't show. Every sitemap URL was fetched, and each Question's name and answer were looked for in the page's visible text. 64 pages carried a FAQPage, with 453 questions, and 52 didn't match:
  - `/faq`: 1 question not on the page ("Does National Closet Company have reviews?") and 32 answers not the page's;
  - `/`: 6 answers;
  - `/blog/closet-shelf-depth-12-vs-14`: 2 questions and 3 answers;
  - `/blog/fake-discounts-65-percent-off`: 1 question and 4 answers;
  - `/custom-pantry-nashville`: 1 question, whose name carried `&ldquo;`/`&rdquo;` as text;
  - `/warranty` and `/work-with-us`: 1 answer each.

  Google's FAQ rules want the markup to describe what the page shows, and ours say the visible FAQ and the schema come from one source.
- **Where it came from.** Every page kept its own copy of its questions in its JSON-LD (64 standalone blocks, and one node in `/work-with-us`'s `@graph`), written apart from the accordion:
  - The home page's copy has been a third-person, no-contraction version of its answers for as far back as this repo goes (2026-08-01). `/faq` was built on 2026-09-10 (`stage1.py`), with its accordion taken from the home page's FAQ section and its FAQPage from the old home page's head: that same copy. So it never matched, and it asked "Does National Closet Company have reviews?" over a visible "Do you have reviews I can read?".
  - Both posts have carried a different FAQ in their schema from the one they show since they were published (2026-08-01 and 2026-08-02).
  - The pantry question: the 2026-08-26 script that added the accordions escaped its quote marks twice, so since then the page itself has shown "&ldquo;custom&rdquo;" as text.
  - `/warranty` and `/work-with-us` matched in the repo. Live, Cloudflare's Email Address Obfuscation (on for the zone, as on every estate zone) served the address in each answer as "[email protected]", while the schema carried it. `/faq`'s "How do I get started?" was the same.
  - 25 more pages (the 19 city pages and six of the competitor pages) had `&ldquo;`/`&rdquo;` as text in 27 answers, where the page shows quote marks. Both checks drop entities, so they counted these as matching.
- **The fix: the visible FAQ is the list** (the Harmony Tax and Nittany Tax fix of the same day).
  - The FAQPage is gone from all 65 pages that had one (`/free-design` too). It was cut by its text span: every other JSON-LD block is byte-identical, and `/work-with-us`'s graph parses back to itself minus the node. The home page's `JSON-LD: FAQ` comment now says where the FAQPage comes from.
  - `build.mjs` writes each page's FAQPage into `dist/` from what the page shows, word for word (`@id` = canonical + `#faq`). It reads the `.faq__item` accordion, or, on the 8 posts without one, the `<p><strong>Question?</strong><br>Answer</p>` paragraphs under "Frequently asked questions". Entity names are matched with their case (`&Prime;` is ″, `&prime;` is ′), because the discounts answer on `/` and three answers on `/faq` write 14″ as `14&Prime;`.
  - The build stops on a page that carries its own FAQPage, an item it can't read, an entity it can't decode, or an email address in an answer outside `<!--email_off-->…<!--/email_off-->`. On a throwaway copy, each case stopped it (exit 1, no dated sitemap): a FAQPage put back on the home page, the warranty address unfenced, the pantry question escaped twice again, a post's list unreadable, a `<div>` in an answer, and an item the reader misses.
  - `stage4.py`'s two builders (`/custom-cabinets-nashville`, `/about`) now write the accordion from their lists and no FAQPage.
- **What visitors see changed in two places only:**
  - The pantry question reads “custom” in quote marks.
  - The three addresses are fenced with `<!--email_off-->`, so Cloudflare serves them as written. The fence closes after the punctuation that follows the address, so the words site-kit hashes don't move.

  No wording changed. The two schema questions with nothing on their page were dropped rather than shown, because a visible item already answers each:
  - the shelf-depth post's "Is 12-inch depth ever the right choice for a closet?": its visible "Does National Closet Company build 12-inch or 14-inch closets?" says when 12 inches is right;
  - the fake-discounts post's "Are stacked closet discounts real?": its first answer and its FTC answer.

  The schema now asks what the pages ask: "Do you have reviews I can read?", "Why do closet companies use 12-inch shelves?", "What does the FTC say about "regular price" claims?".
- **Found on the way, in the page factory:** re-running `stage4.py` would have undone two live changes. Its credit sweep wrote the footer credit as a followed link on 72 pages (every credit is nofollow since 2026-09-19). It also put back "a walnut island" in the cabinets page's hero caption, under the 2026-09-22 picture of a paneled range hood. Both are fixed. Run on a scratch copy of this checkout, `stage4.py` and then `apply-alt.mjs` now rebuild every committed page byte for byte.
- **The dates.** Moving the FAQPage out of the pages changed every page's structured data, so `site-kit lastmod` would have dated 64 pages today.
  - 34 of them say exactly what they said. They have the same questions and answers, and the block is only re-serialized: at the end of `<head>`, with an `@id` and `upvoteCount`. Their new hashes went into `.indexnow.json` with their dates kept.
  - The hashes came from site-kit's own `hashHtml`, lifted from its source at run time. It first reproduced all 69 recorded hashes from the pre-change build.
  - The 30 whose schema text changed are dated today: the 4 with drifted words, and the 26 with entities as text (the pantry page among them).
- **Checked:**
  - `node build.mjs`: FAQPage written on 65 pages, 456 questions. `lastmod`: 39 dates kept, 30 dated 2026-09-26.
  - `site-kit check .`: "every FAQPage question and answer is on its page (452 question(s) on 64 page(s))", down from 5 questions and 45 answers. The shelf-depth post's "fewer than four questions" warning is gone. It reports 43 problems, down from 51; the other 43 are the ones it reported before (titles and descriptions, the SearchAction, image licenses, robots groups, contrast, alt text, two stock phrases, a /traffic under another path).
  - A strict audit of `dist/` (each schema item equal to the page's item): 456 of 456.
  - In the browser pane, on `dist/` served locally (`nationalcloset-dist`, new in `.claude/launch.json`):
    - the browser's own parser, on all 65 pages: schema = the rendered FAQ text, 456 of 456;
    - the pantry question at 1280 and 375 wide, with no overflow;
    - the three fenced answers read as before.
- **Deployed** `53889979` (production).
- **Submitted:** IndexNow took the 30 changed URLs (200), the sitemap was resubmitted to Search Console, and Bing has it.
- **Verified live:**
  - All 69 sitemap URLs fetched (200). 64 pages carry a FAQPage, with 452 questions; every question and answer is in the page's visible text, and each page's FAQ equals its schema, item for item.
  - No answer shows "[email protected]".
  - The sitemap dates 30 URLs 2026-09-26 and keeps the other 39 dates.
  - nationalcloset.pages.dev is still `noindex, nofollow`.
- `CLAUDE.md` (a rule), `docs/content.md` (The FAQs), `docs/tracking.md` (the two previews) and `tools/site-build/README.md` say so.
- **Owed:** nothing for this. To add or change a question, edit it on the page; on `/custom-cabinets-nashville` and `/about`, edit it in `stage4.py` too. `chrome.py` and `stage4.py` still name the main checkout as `ROOT`, so run from a worktree they edit `~/nationalcloset-site`.

## 2026-09-26 (/traffic: Lead Gen Digital Marketing's scanner is ours, never a visit)
- leadgendigitalmarketing.com now runs a free scan. Its fetches carry `LeadGenDigitalScanner` in a Chrome user agent, and nothing here named it, so the middleware took the scanner for a person and logged a scan's first page as a visit. Michael asked for it on every site's own-checks list, beside our other two scanners.
- `functions/_middleware.js`: the token joins the `// our-checks:` needles in `BOT_UA` (traffic-kit `bin/add-our-checks.mjs`, `ccf9c82`). This site drops bots unlogged, so a scan is now neither logged nor counted, and like any bot here it passes the geo gate.
- Built, deployed (`218f0ad3`, production confirmed through the Pages API), submitted (nothing had changed). `traffic-kit check`: our checks ✓; its warning about opened prefetches was there before and is unrelated. Live: a request with the scanner's user agent to the new deployment got a 200 and left no page view, where a person's is logged on any host.
- **Owed:** nothing.

## 2026-09-25 (Central time from the zone in every sweep; the six missing posts in the sitemap)
- Michael: "yes, fix the daylight saving bug and the sitemap". Both were owed in the manual-split entry below.
- **Daylight saving.** The DB stores naive Central wall-clock strings, and four things read Central as a flat UTC-5, which is right only in daylight time. From 2026-11-01 (standard time, UTC-6) they would have been an hour off:
  - the customer's reminder would have gone at 6am, not 7am;
  - review requests would have run 8am–7pm instead of 9am–8pm;
  - a job would have flipped to installing, and its balance would have been billed, at 11pm the evening before the install date;
  - the traffic page's "today" would have started at 11pm the evening before, and its hour-of-day chart would have run an hour late.
- **The fix:**
  - `functions/_lib/dates.js` gains `centralAt(ms)`, `centralNow()` and `centralMidnightUtc(date)`, all through the IANA zone like `todayCentral()`. `centralNow()` moved from `consult-brief.js`, which re-exports it.
  - `appointment-reminders.js` and `review-requests.js` bind Central "now" into their SQL. `internal/advance-jobs.js` binds `todayCentral()`. `traffic.js` dates "today" and each hour bucket through the zone.
  - `traffic-channels.js` starts "today" at Central midnight in UTC (05:00 or 06:00), written into the SQL because that endpoint's last query takes no parameter.
  - No flat offset is left in `functions/`.
- **Checked:**
  - The helpers at 14 instants: daylight time; the 2026-11-01 fall-back, including the 1:30am that happens twice; standard time; midnight on both changeover days of 2026–27.
  - The real sweep code against a fake D1 with the clock pinned (10 checks):
    - reminders: none at 6:30am CST, and at 7:30am CST the query carries `2026-11-02T07:30:00`;
    - reviews: they run at 7:30pm CST, and not at 8:30pm or 8:30am;
    - install day: at 11:30pm CST on Nov 2 the query asks for jobs due by 2026-11-02 (the old code said 11-03), and at midnight by 11-03;
    - in daylight time, as today, every answer is the old code's.
  - The two traffic endpoints the same way (7 checks), across the change too.
  - SQLite reads the bound `YYYY-MM-DDTHH:MM:SS` form the same way as the stored datetimes.
  - After the deploy, one run of `/api/internal/advance-jobs` on production, the cron's own sweep: HTTP 200, `ok:true`, nothing due.
- **The sitemap.** Six posts had been live, indexable and linked from `/closet-cases` since 2026-08-19, but were never in `sitemap.xml`, so `site-kit submit` had never sent them: `best-closet-company`, `closet-installation-cost`, `contractor-cost-to-build-a-closet`, `custom-pantry-design`, `home-depot-lowes-closet-installation` and `what-closet-company-does-costco-use`. They're in it now (monthly, 0.7, like the other posts), for 69 URLs.
- **Their dates.** `site-kit lastmod` dates a page new to the sitemap today, and none of the six changed today.
  - First deploy (`8a226e1b`): IndexNow accepted the six, Search Console got the sitemap again, and Bing has it.
  - Then each post's `changed` in `.indexnow.json` was set to 2026-09-17, the last commit that changed what it says. That came from `site-kit lastmod --history` into a scratch state; the later commits were header and footer sweeps. The same method gives the recorded date for all 63 pages already listed.
  - Rebuilt and deployed again (`c8068a8f`). The live sitemap carries 2026-09-17 for the six, and `submit` found nothing new.
- `docs/automations.md` and `docs/content.md` say so, and `CLAUDE.md` gains two rules: Central time comes from `_lib/dates.js`, and a new page or post goes into `sitemap.xml` the day it goes live.
- **Owed:** nothing from this change. The other items owed in the entry below stand.

## 2026-09-25 (the manual split: CLAUDE.md under 14,000)
- **`CLAUDE.md` went from 17,217 to 10,964 characters, under `fleet audit`'s 14,000** (Michael: "trim those five too"). It loads into every session, so it now keeps only what the site is, the rules for every change, build and deploy, a map, the accounts and the open items. The detail moved to `docs/`, one file per part, the way Blair Custom Interiors', Nittany Tax's and Zorva's manuals were split today:
  - `docs/content.md`: the pages, the page factory, the payment terms and the services, the service vocabulary.
  - `docs/design.md`: the look, the header, the components, the home page's inline stylesheet, the landing page, the generated pictures and their alt text.
  - `docs/crm.md`: sign-in, the pipeline and the contracts, invoices and Stripe, the customer's pages, the team and assignment, the CRM on a phone and its contrast, mail templates and times, the D1 and its migrations.
  - `docs/automations.md`: mail, and the cron Worker's sweeps: install day, the customer's reminder, the consult brief, review requests, proposal expiry, the inbound sync.
  - `docs/tracking.md`: the lead forms, GA4, the Ads tag and the Meta pixel, the CSP, the local preview.
  - `docs/traffic.md`: `/crm/traffic`, meaning what the edge logs and drops, the views, and the panels and their sources.
  - `docs/google-ads.md`: the stopped campaign as it ran, the conversions, the daily launchd job and its scripts, what Google refuses.

  `build.mjs` copies into `dist/` only the root `.html` pages, its named files, the IndexNow key and the folders in `DIRS` (`blog`, `book`, `contract`, `crm`, `css`, `estimate`, `fonts`, `img`, `invoice`, `js`, `proposal`, `thanks`), skipping any `.md` inside them, and `site.json → deploy.command` deploys `dist/`. So `docs/` never reaches the site.
- **Deleted, because this log already records it:** when custom cabinets became a service (2026-09-17); which repo files a root deploy served until 2026-09-23; the date of the owner's ballpark ranges (2026-09-13); the dates of the CRM's phone and contrast passes, the amber pill's old ratio and `--crew-deep` folded into `--accent-text` (2026-09-22); every place Murphy beds and wall beds were removed from (2026-09-22).
- **Moved here, because the log lacked it:** nothing. The one date the log lacks, the landing-page test's decision about 2026-10-04, stays in `docs/google-ads.md`.
- **Corrected along the way, each checked against the code or the accounts:**
  - The secrets. `wrangler pages secret list` shows nine on production. The manual listed "Edge analytics secrets `CF_ANALYTICS_EMAIL/KEY`", which are no longer set (the edge panel reads `CF_ANALYTICS_TOKEN`, which the manual left out; the code's fallback to the pair is dead), and "`STRIPE keys`" for `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. The manual and `site.json → cloudflare.secrets` now list the nine, names only. `updated` is unchanged, because only the secrets were verified.
  - The vars. `wrangler.toml [vars]` and the Pages project hold nine; the manual named five. Added `STRIPE_PUBLISHABLE_KEY` (public, name only) and the Purelymail leftovers `PURELYMAIL_USER`, `IMAP_HOST` and `IMAP_PORT`, which no code reads.
  - The D1. The manual named a dozen tables; the 59 in `sqlite_master` (besides `_cf_KV` and `sqlite_sequence`) are now listed by group. `email_sync_state` has its INBOX row (the Gmail cursor; last run today, `ok`). Production and preview share the D1 and the R2 bucket (the Pages project's bindings), so that is now a rule.
  - The contract templates. The manual said "custom_order / install_only / repair templates, D1 `document_templates` rows 1/5/6 hold the live wording". The live contract rows are 1 (`custom_order`) and 6 (`wallprep`); row 5 is the estimate's standard notes and row 4 the proposal. `install_only` and `repair` run on the code's fallbacks (`validTypes` in `_lib/lifecycle.js`; migration 0069's header).
  - The portal. There is no `portal/` page, and there never was one in this repo's history: `/portal/` answers 404, and the `contacts.portal_token` column from migration 0004 is unused. The customer's pages are `book/`, `estimate/`, `proposal/`, `contract/`, `invoice/` and `thanks/`.
  - The competitor pages: eight "alternative" pages, all in the sitemap. The manual said four.
  - The endpoints: `functions/api/` has 84. The manual said ~60.
  - `scripts/adsapi.py` does not exist and was never in this repo. The pattern the manual named after it (assert the customer name, validateOnly, then apply) is what `scripts/ads-*.mjs` do.
  - `apply-alt.mjs` also maps the `-560`, `-840` and `-1200` sizes back to the base image.
  - "Enhanced conversions (hashed email/phone) not wired". `js/main.js` already sets `user_data` with each saved lead, and the account has accepted the customer data terms (read through the API); what the API can't show is the switch for the action in the Ads UI. The open item says so now, and applies only if the ads run again.
  - US spelling: color.
  - **Open items:**
    - Still open, each checked: the CRM password (no entry since 2026-09-22 says otherwise); the portrait, crew photo and video (none in `img/`); the Postmaster Tools TXT (the zone's newest TXT record is from 2026-08-01, and the 2026-09-10 deliverability note in `~/fleet/docs/archive` says Postmaster was not set up); Klarna (on in the live Stripe account's default payment-method configuration today, read only).
    - Added from this log: the two "Real project" captions on generated pictures (2026-09-22, still captioned so), and unloading the launchd job once the stop is known to be permanent (2026-09-22, night; it is still loaded and ran this morning).
    - The ads, read in the account: campaign 24052252978 is paused (Maximize Clicks, $14 cap, $130/day), with no clicks in the last seven days.
- **Added:** what each cron sweep does, and that all but the brief read Central as a flat UTC-5 (`functions/api/internal/*`, `functions/_lib/*`); the invoice types and how Stripe marks one paid; the two-day proposal validity; how `setup-admin.mjs` sets a password; the look and the type, read from `styles.css`; that the daily Ads job runs `git pull --ff-only` in this checkout (`~/bin/ncc-ads-conversions.sh`); that the preview in `.claude/launch.json` sends no `_headers` and runs no functions; the not-people block from the entry below.
- **Checked:** all 224 backticked names in the old manual are in the new manual or `docs/`, except `--crew-deep` (history in the 2026-09-22 entry) and `CF_ANALYTICS_EMAIL/KEY`, `STRIPE keys` and `scripts/adsapi.py` (the corrections above). So are its 16 ids and figures (the ballpark ranges, the CPC ceiling, the budget and the CPC baseline, the campaign, the GA4 property and tag, the Ads account and tag, the calls-from-ads action, the Meta pixel, the two addresses). The 12 clauses with less than 85% of their words in the new files were read by hand; each is reworded, history already in this log, or one of the corrections above. The build-and-deploy block is unchanged. Read only against the live systems: the Pages project, the D1, the cron Worker's secret names, the zone's DNS, the Ads account and Stripe. `fleet audit` no longer warns about this manual.
- **Owed** (noticed, not changed in this pass, for Michael or the next change to each file):
  - `site.json`: `crm.notes` still says "~60 endpoints" and lists `portal/`; `cloudflare.vars` lacks four of the nine vars; `notes` names Archivo + Hanken Grotesk, as `css/styles.css`'s header comment does, but the tokens are Montserrat (and Caveat).
  - `wrangler.toml`: the three Purelymail vars nothing reads, and a comment naming `RESEND_API_KEY` and `PURELYMAIL_PASSWORD` as secrets. Those two are set only on the preview environment, and nothing reads them. The CSP's `connect-src` still allows `https://purelymail.com`.
  - The customer's reminder, the review requests, the install-day flip and the traffic page's "today" use a flat UTC-5. From 2026-11-01 (standard time) the reminder goes at 6am, review requests run 8am–7pm, and a job flips to installing, and bills its balance, at 11pm the evening before.
  - The middleware's `REPO_INTERNAL` guard names `CLAUDE.md` and `CHANGELOG.md` but not `docs/`. Add it with the next middleware change, so a root deploy couldn't publish it either; `build.mjs` already keeps it out of `dist/`.
  - Six posts are live, indexable and linked from `/closet-cases` but missing from `sitemap.xml`, so `site-kit submit` has never sent them: `best-closet-company`, `closet-installation-cost`, `contractor-cost-to-build-a-closet`, `custom-pantry-design`, `home-depot-lowes-closet-installation`, `what-closet-company-does-costco-use`.
  - Ten migrations' apply comments (0003–0006, 0014–0016, 0067–0069) use the removed key pair; `docs/crm.md` gives the command with the account token.

## 2026-09-25 (/traffic: scripts and hosting networks are not counted)
- Michael, on the traffic audit's options: "go with your recommendation for the hosting networks" (traffic-kit CHANGELOG, 2026-09-25).
- `functions/_middleware.js` (traffic-kit `bin/add-not-people.mjs`, `82b6a28`): a user agent with no browser engine (a script) or a request from a data-center network (741 networks, less the ones people browse through: iCloud Private Relay, WARP, office proxies, Google's own, Meta's) is not logged, since this middleware logs no bots. Those requests still pass the geo gate like anyone else. This table keeps no network number or user agent, so nothing was added to it.
- Built, checked, deployed (`96417904`, production confirmed through the Pages API), submitted. A request with no browser engine to the new deployment: HTTP 200, not logged (this middleware logs no bots, and now none of these either).
- Past rows are left as they are.
- **Owed:** nothing.

## 2026-09-25 (/traffic: our own tools and Google's quiet fetchers are no longer visitors)
- Michael asked for an audit of what `/traffic` counts as people (the full audit is in traffic-kit's CHANGELOG, 2026-09-25). Its middleware drops bots unlogged, so the needles went into `BOT_UA` and the "Google" check into `isBot()`: our tools and Google's fetchers are now simply not counted. Its `pageviews` keeps no bot columns, so there was nothing to count past rows by.
- `functions/_middleware.js` (traffic-kit `bin/add-our-checks.mjs`, `467fe81`) now drops these unlogged, like every other bot here, so none of them is ever a visit:
  - our own tools, which have carried `NashvillesWebDesignCheck` in their user agent since today;
  - our scanners;
  - the desktop app's preview browser;
  - Google's fetchers that don't say "bot": AdWords-Express and AdWords-Instant, Read-Aloud, BusinessLinkVerification, NotebookLM, Apps Script, a bare "Google", and the rest of Google's list.
- Built, checked (`traffic-kit check` Classification ✓), deployed (`4c6779ed`, production confirmed through the Pages API), submitted. A request with the token to the new deployment: HTTP 200, not logged (this middleware drops bots).
- Past rows are left as they are (Michael: "leave the current data alone and just fix for future").
- **Owed:** nothing.

## 2026-09-25 (CSP: the rest of Google's hosts for the Ads tag)
- Michael: add what the CSP was missing from Google's list for the Ads tag. This came out of a check of the Ads CSP on every site that runs Google Ads. The tag (`AW-18306256681`, loaded by `js/main.js` on every page) still runs, although the ads stopped on 9/22.
- `_headers` (the `/*` policy), from Google's CSP guide for the Google tag (developers.google.com/tag-platform/security/guides/csp): `https://www.google.com` added to `script-src`, `https://pagead2.googlesyndication.com` to `connect-src` and `https://www.googletagmanager.com` to `frame-src`. Nothing else in the policy changed.
- Nothing was being blocked. The check ran `/free-design` under the live policy and every Ads hit went through. Google lists these three hosts for the Ads tag but the tag didn't request them, so they are added in advance.
- Checked locally before deploying. `dist/` was served with its `_headers`, with GA4 hits dropped and the Meta pixel stubbed, so nothing reached the site's accounts. The home page had no CSP violations and every Ads hit went through. Built (`node build.mjs`; this site has no check command), deployed (`e27c1ef9`), submitted (nothing changed). The live header has all three.
- **Owed:** nothing.

## 2026-09-24 (Turnstile: a wrong secret no longer drops the lead)
- `functions/_lib/spam.js` → `turnstileReason`: only a rejected token (`invalid-input-response`) counts as a bot now. Every other siteverify failure (`invalid-input-secret`, `missing-input-secret`, `bad-request`, `internal-error`, or no code at all) fails open and is logged as `[turnstile] siteverify error, not counted as a bot (check TURNSTILE_SECRET)`. Until today each of those dropped the lead silently with `{ok:true}`: no row, no email. So a mistyped or rotated `TURNSTILE_SECRET` would have lost every visitor who got a token, and a test without a token (the browser pane's) could never show it. `timeout-or-duplicate` still fails open; the honeypot and the time-trap are unchanged.
- This site has `TURNSTILE_SECRET` set, so the fix protects its forms today. This `spam.js` carries its own comments, so the same logic as the model's (`~/nittanytax-site`) went in under them (`~/fleet/docs/gotchas.md` → Forms and leads).
- Tested: 14 cases against a mocked siteverify, the old function beside the new, and the new one against the real siteverify (a valid secret with a dummy token is still rejected as a bot; a bogus secret fails open and logs `invalid-input-secret`). Built, no check in `site.json`, deployed (`c3cd9ce5`), submitted (nothing changed for IndexNow or Search Console; Bing has the sitemap).
- Why: Michael's call, 2026-09-24 — a lead form never silently drops a submission, and a wrong secret was a way this one could. Not a client request.
- **Owed:** nothing.

## 2026-09-24 (/traffic: a Chrome prefetch is not Google's ad review)
- Michael: roll out to every dashboard the fix first made on Blair Custom Interiors, where a lead from a Google ad came out "Unknown". Chrome fetches Google's results and ads before the click through Google's own proxy, so the fetch comes from Google's network with the ad's gclid on it. This morning's ad-review rule filed those fetches as "Google ad review", which gets no source cookie. An opened one was never counted as a visit, and its call or form lost where it came from.
- **By hand** (this middleware skips bots before logging and has no source cookie, so `add-ad-review.mjs` cannot patch it): the `// ad-review:` block was refreshed from the template, so a prefetch is never ad review. A prefetch is also not logged (`&& !isPrefetch(request)` on the `logPageview` call), but it stays behind the country gate. There is no `pv-view.js` here: the default traffic view is `page_engagement`, written by `js/main.js`'s own beacon, which already counts an opened prefetch. `pageviews` also has no bot or device columns.
- Deployed (`a73f830b`). Live test: a request with `Sec-Purpose: prefetch` was not logged, while an ordinary one was (the control row, 14133, was deleted).
- No Google ads run here since 2026-09-22, and bots are never logged, so there was nothing to correct.
- **Owed:** nothing.

## 2026-09-24 (/traffic section 4: what Bing holds now)
- Michael: add four things from Bing to the traffic page on every dashboard: which of the site's pages Bing has found and when it last read each, the pages it couldn't read, pages in its index over time, and the sitemap's status. `add-bing.mjs --apply` (traffic-kit `cf8ef48`) refreshed section 4 and the page (the endpoint is ported by hand). The figures come from gsc-ingest's nightly Bing pull (`66f863c`). "What Bing has read" and the two new panels show even while Bing has no search figures.
- What Bing holds for nationalclosetco.com today: two sitemaps: `/sitemap.xml` read 24 Sept, 63 pages, no errors; `www.nationalclosetco.com/sitemap.xml` read 23 Sept, 63 pages, no errors; no problem pages; its pages are asked about over the next nights. This evening's catch-up stopped before reaching it, when Bing throttled the account's page lookups.
- The CRM page's block was refreshed with `add-bing --no-endpoint` (its section points at `/api/traffic` and `/api/traffic-bing`). The endpoint `functions/api/traffic-bing.js` is the template's, ported by hand as before: the header, `requireAuth` from `../_lib/auth.js`, and `context.env.DB`, since `/api` here has no directory middleware.
- The page names the www sitemap with its host, so its two sitemap lines don't read the same.
- Built, deployed (`4a5aa8f1`), submitted (nothing new to send).
- **Owed:** nothing. The nightly pull keeps asking Bing about the site's pages: never asked first, then pages it hasn't found every three days, and the rest every ten.

## 2026-09-24 (ad-review visits)
- **Google's own ad-review visits are no longer counted as visitors.** Google loads ad landing pages from its own network with an ordinary browser user agent and a gclid, so this site's edge log counted each one as a person arriving from an ad. On Blair Custom Interiors, where it was found, that was 18 of the first 40 ad visits. `functions/_middleware.js` now carries traffic-kit's `adReviewBot()` block (the template's code, placed by hand because this middleware predates the kit). A request from Google's networks (AS15169, AS396982) with a click id is treated like the crawlers already are: served, never geo-blocked, and not logged. It matches by network number, so Google Fiber customers still count.
- No backfill here. `pageviews` stores neither the ISP nor the network, so the earlier review visits cannot be told apart from people. National Closet stopped advertising on 2026-09-22, so few were logged.
- Built, deployed, submitted (nothing changed).

## 2026-09-24
- **Edge panel restored.** The /traffic edge panel (Cloudflare zone analytics over GraphQL) now authenticates with `CF_ANALYTICS_TOKEN` — the read-only account token "Traffic-API" (Zone Analytics: Read), `CF_ANALYTICS_TOKEN` in `~/.env` — and falls back to the old `CF_ANALYTICS_EMAIL` + `CF_ANALYTICS_KEY` pair, which held the global API key that stopped authenticating estate-wide on 2026-09-23 (traffic-kit, same change in every copy). This site's panel had been failing since 2026-09-23; the secret `CF_ANALYTICS_TOKEN` is set on the Pages project and this deploy binds it.

## 2026-09-23 (nationalcloset.pages.dev noindex — deploy pending)
- **`nationalcloset.pages.dev` gets noindex.** Found in the estate sweep that followed a Search Console notice about harmonytax.pages.dev: this site's preview host answered 200 with `index, follow` and no header — an indexable copy of nationalclosetco.com, held back only by the canonical tag. `functions/_middleware.js` now sets `x-robots-tag: noindex, nofollow` on every response whose host ends in `.pages.dev` (deployment aliases included) — the exported handler now wraps the old one, so every return path (bypass paths, crawlers, allowed visitors, the geo-block page, the repo-file 404, the /review redirect) leaves with it — and never on nationalclosetco.com. Checked first that nationalclosetco.com (apex and www) serves the site itself and does not redirect to the pages.dev host, and that the pages.dev canonical points at nationalclosetco.com. Tested with a fake context (on pages.dev the page, a stylesheet, a 404 and a deployment alias carry the header; on nationalclosetco.com nothing does); built.
- **Not deployed yet.** The Cloudflare Global API Key in `~/.env` stopped authenticating at 22:10 UTC — a change of the Cloudflare account's email was requested at 22:09 — so `wrangler pages deploy` answered `Unknown X-Auth-Key or X-Auth-Email`. Owed: run `site.json → deploy.command` once `~/.env` works, then check `curl -sI https://nationalcloset.pages.dev/` shows the header and `https://nationalclosetco.com/` does not. `fleet audit` fails this site until then.

## 2026-09-23 (build check, icons)
- `build.mjs`'s link check no longer reports an encoded fragment (`%23…`, from an inline SVG data URI) as a missing file, so a build that warns is a build with a real broken link.
- **The customer estimate page and `/thanks/` render as designed again** (Michael: "fix all with your best recommendations"). Both linked `/styles.css` and `/assets/images/…`, which were never in this repo (404 since at least 2026-08-01), so they lost the design tokens their inline styles use (`--color-*`, `--font-*`): the estimate a customer opens from the CRM's email (`/estimate/?t=…`) rendered in a default serif on white. Each now carries NCC's tokens inline, as `/contract/` does, loads Montserrat and uses `/img/favicon-ncc.png`; the estimate gains the base body rules (cream ground, ink text, Montserrat) the missing sheet used to give. Its letterhead also said "Blinds, Shutters & Shades" — not this business — and now reads "Custom Closets & Closet Systems", as the contract and proposal do. Checked in the browser pane: `/thanks/` as designed, and the estimate rendered with sample figures (the page's own template, nothing saved). Deployed.

## 2026-09-23 (stop publishing the repo)
- **The site no longer publishes its internal files.** It was deployed from the repo root (`wrangler pages deploy .`), and Pages uploads everything there except `functions/`, `node_modules` and `.git` — the `.assetsignore` meant to prevent that is a Workers static-assets file Pages never reads. So `/CLAUDE.md`, `/CHANGELOG.md`, `/site.json` (client contact details), `/wrangler.toml`, `/.indexnow.json`, `/.gitignore`, `/.claude/launch.json` and every `/migrations/*.sql` answered 200. Also `tools/` and `scripts/`. The CRM's `schema.sql`, `setup-admin.mjs` and its 70 migrations, and `wrangler.toml`, were already refused by the middleware's guard, which only missed the manual, changelog, manifest and state files; the guard now covers those too, and `build.mjs` keeps all of them out of the upload. New `build.mjs` copies an allow-list into `dist/` — every root `.html` page (404 and `/traffic` included), the named files and folders, the IndexNow key; inside the folders nothing for the repo (`.md`, `.sql`, `.py`, `.sh`, `.log`, `.toml`, dotfiles, `migrations/`) — names any file a page links to that it did not copy, and ends with `site-kit lastmod` (the sitemap's real dates now go into `dist/sitemap.xml`; the root `sitemap.xml` carries none). `site.json → deploy.command` is `npx wrangler pages deploy dist …`; `site.json → build` is `node build.mjs` → `dist`; `wrangler.toml` `pages_build_output_dir = "dist"`; `.assetsignore` removed. Functions ship as before (wrangler reads `./functions` from the repo root).
- **The middleware refuses repo files** (`isRepoFile` → the site's own 404, `no-store`), whatever a deploy uploads. It was needed at once: after the first `dist/` deploy the domain still answered 200 for the exact URLs fetched during the before-check — copies held by Pages' edge (`s-maxage=604800`, a growing `age`, `cf-cache-status: DYNAMIC`; a zone purge did not reach them) while any other path, or the same one with a query string, was already 404. The middleware answers before that cache, so they went 404 on the next deploy.
- Checked: of the 395 files the root deploy published, the 271 in `dist/` are exactly the public ones, byte for byte — everything dropped is internal. A preview deployment (`--branch=allowlist-check`) served every `dist/` file and none of the internal ones, in the browser pane the pages rendered and the forms were intact (not submitted — a test would reach the client), and `/traffic` rendered its sign-in with the API answering as a function. After the production deploy the live domain serves every public file (200), `/CLAUDE.md`, `/CHANGELOG.md`, `/site.json`, `/wrangler.toml` and `/.indexnow.json` answer 404, `/traffic` shows its sign-in and `/api/traffic/data` answers 401 without a session (this site's dashboard is `/crm/traffic`, unchanged).

## 2026-09-23 (real sitemap dates)
- **Every sitemap date is now the day that page last changed** (Michael: "Switch [sitemaps] to real change dates"). `site.json → deploy.command` and the manual's deploy block start with `node ~/site-kit/bin/site-kit.mjs lastmod`: each `<lastmod>` is the day the page's own content last changed (the words, links and structured data of the page itself — not the header or footer), read from `.indexnow.json`, where `submit` records the day a page's content changes. A changed page gets that day; an unchanged one keeps its date. Google trusts lastmod only from sites whose dates prove accurate, and Bing leans on it.
- Dates seeded once from git history (`site-kit lastmod --history`): 2026-09-22 (38), 2026-09-17 (25). The old sitemap carried hand-set dates (2026-09-17, 2026-09-10, 2026-08-02, 2026-08-01, …). Deployed; the sitemap resubmitted to Search Console (`submit --resubmit`). The step rewrites `sitemap.xml` — commit it with each deploy, as `.indexnow.json`.

## 2026-09-23 (submit on every deploy)
- **Every deploy now submits to IndexNow, Google Search Console and Bing** (Michael: "when a site is created or updated it needs to be submitted to indexnow, google search console and bing"). An IndexNow key file at the site root (a 32-hex `.txt`; not a secret — it can only submit this site's URLs), and `site.json → deploy.command` plus the manual's deploy block end with `node ~/site-kit/bin/site-kit.mjs submit`: IndexNow for the pages that changed, the sitemap resubmitted to Search Console when anything changed, the sitemap to Bing when Bing lacks it — only once the real domain serves the deploy; state in `.indexnow.json` (commit it with each deploy). Deployed: IndexNow's first submission sent all 63 URL(s) (202), Search Console took the sitemap; Bing's daily sitemap cap was used up tonight, so its sitemap goes to Bing tomorrow (`node ~/fleet/bin/bing.mjs sitemaps --apply`); IndexNow already carries every change to Bing.
- Found while doing this, not changed here: this site is deployed from the repo root, so `/CLAUDE.md`, `/CHANGELOG.md`, `/site.json` and `/wrangler.toml` are served publicly (`.assetsignore` does nothing for Pages) — flagged as its own task (an allow-list build into `dist/`).

## 2026-09-22 (Bing on /crm/traffic)
- **The traffic page has a fourth section, Bing Webmaster Tools** (Michael: add Bing's report info to the traffic page on all sites). `functions/api/traffic-bing.js` is traffic-kit's `/api/traffic/bing` behind this CRM's own `requireAuth` (here `/api` has no directory middleware); `crm/traffic.html` gained the nav link, the section inside the page's template string after `<!-- /src-ga -->` (`data-watch="/api/traffic"`, `data-api="/api/traffic-bing"`), and traffic-kit's self-contained script ahead of the page's own inline script — it follows the page's `/api/traffic?…` request and asks for Bing's last 30 days (the page's Today view included). Checked in the browser pane against fixtures: the section renders in this CRM's styles (plain tiles, as this page has no `window.chart`), both inline scripts parse. The numbers come from gsc-ingest's daily Bing push (09:40 UTC); nationalclosetco.com is in Bing since today, so the section reads "connected, nothing yet" until Bing's first data lands. Deployed; `/api/traffic-bing` answers 401 without a session.

## 2026-09-22 (night)
- **Google Ads stopped** (Michael: "NCC will no longer be advertising"). Campaign 24052252978 "NCC Search Campaign" paused through the API. Closets, pantries, garage and laundry are now advertised from Blair Custom Interiors' account (390-380-7644, landing pages on blaircustominteriors.com/free-design/) — the two are affiliated and must never bid on the same terms at once. The daily launchd job `com.zorvalabs.ncc-ads-conversions` is left running: it still uploads booked consultations for past ad clicks, and its guard only pauses things, so it cannot restart the campaign. Unload it once the last clicks are past the conversion window if Michael confirms the stop is permanent.

## 2026-09-22 (evening)
- **Crew can be assigned where consults are actually booked, and the brief no longer says "Today" for a Friday visit.** Michael: there was no way to assign a crew member to Brad Lay's consult, and the brief he sent said "Today 11:00 AM" though the visit is Friday the 25th.
  - **Assigning:** the consult had been booked from the lead page's **Book consultation** form, which had no crew picker (only the calendar's Edit form and quick-add did), so nobody was assigned and the brief went to the whole team. That form now has the "Who's going" picker, and the calendar's consult view has an **Assign / Change** button beside "Going" that saves the crew without opening Edit.
  - **The day:** the wording was hard-coded "Today" / "Morning" — right for the 7am sweep, wrong for **Send crew brief** pressed days early. The brief now takes `{{day_word}}` (Today / Tomorrow / Friday / Friday, October 2), `{{day_relative}}` (today / tomorrow / on Friday) and `{{greeting}}` (Morning / Afternoon / Evening by the Central clock) in the subject, the heading and the first line. Migration `0071_consult_brief_day_words.sql` rewrote only those phrases in the live `consult_brief` template (applied remotely); `FALLBACK` in `_lib/consult-brief.js` matches it; the Templates page lists the new tokens.
  - **Still owed:** Brad Lay's consult (appointment 41, Fri 25 Sep 11:00) has nobody assigned — pick the crew in the calendar and the 7am brief on Friday will go to them only. Not clicked through in the browser pane: the CRM password in `~/.env` still 401s.

## 2026-09-22 (later still)
- **Murphy beds and wall beds are off the site.** Michael: drop the service. Every mention is gone — the word does not appear anywhere in the repo any more.
  - **Removed:** the home page service tile (and its picture, `img/svc-murphy.webp`, plus its entry in the image manifest); the "Murphy & Wall Beds" link in the footer services column on all 72 pages; the "Wall Beds & Murphy Beds" bullet in the service list on all 19 city pages; the two home page marquee items; the `Wall Beds & Murphy Beds` Offer in the Service schema (home page and the `head.html` source); the `Murphy Beds / Wall Beds` line and the FAQ answer in `llms.txt`; the "Murphy / Wall Bed" option in the site's lead-form space picker (`js/main.js`) and in the CRM's service vocabulary (`crm/crm-app.js`).
  - **Reworded** rather than deleted, so the sentences still read: three FAQ answers (visible copy **and** the FAQPage schema, on `/faq`, the home page, `/about` and the competitor pages), two schema/meta descriptions, and the service list on the competitor pages.
  - **The truck photo alt** on `/service-areas` used to transcribe the whole wrap, wall beds included. It now describes the truck without the service list. **The wrap on the actual truck still says "Well Beds & Murphy Beds"** — which is also a typo for "Wall" — so that is a physical item for the owner to decide about.
  - **CRM records are unaffected.** The CRM's service field is a `<datalist>`, not a `<select>`, so removing the option only removes the suggestion; a query of the live D1 found **no lead or project** referencing a Murphy or wall bed, so nothing historical loses its label.
  - **One layout fix came with it.** The services grid paints its own hairline borders, so dropping a tile left 8 in a 3-column grid and the empty cell rendered as a 393px grey block. `.svc-grid > .svc:last-child:nth-child(3n + 2)` now spans the last tile across the rest of its row, with the image at `32/10` instead of `16/10` so the row keeps its height. Re-synced into the home page's inline stylesheet with `stage4.py sync_inline_css()` — the diff was the new rule and nothing else.
  - Checked after the edits: 217 JSON-LD blocks across 72 pages all still parse (entries were removed from inside JSON, so this was the thing most likely to break), no page has a dangling image reference, all 375 content images still have alt text, `js/main.js`, `crm/crm-app.js` and the build scripts all parse, and the home page, `/faq` and a city page were read at 1280px, 800px and 375px with no horizontal overflow and no mention of the service in the rendered text.

## 2026-09-22 (later)
- **Every look image on the site is new.** Michael: the hero and the inspiration shots needed to be nicer — walk-in closets, cabinets, built-ins and pantries — with **no islands, no windows, no flat slab doors or drawer fronts, no glass doors or shelving, no carpet, proper handles and pulls, and a mix of white, dark wood and light wood**. 63 pictures were made to that brief and dropped in at the same paths and the same dimensions, so no layout moved.
  - **What changed:** the home page hero (`hero-closet` + its 480/800/OG sizes), all 34 `insp-*` inspiration shots (walk-in, reach-in, pantry, garage, laundry), all 9 `svc-*` service tiles, all 11 `cab-*` cabinet shots on `/custom-cabinets-nashville`, and the 8 photographic blog headers. Every OG card that crops one of those was rebuilt from the new source.
  - **What was deliberately left alone:** the real work — the Fraleys' closet and pantry, Keith & Irena's office wall, the `pantry-before/after` slider, `blog-closet-organization-before/after` — the 3D design renders, the wall-mounted vs floor-based comparison diagrams, the branded blog title cards, the truck and the logos. Generated pictures set the mood; they never stand as proof of a job.
  - **Two files were renamed** because their names described something that is no longer in the picture: `feat-island.webp` was never an island (its alt always said "reach-in closet") and is now `insp-reachin-9.webp`; `cab-island.webp` is now `cab-kitchen-run.webp` and shows a full walnut kitchen run with a coffee bar and tall pantry cabinets instead of an island. The "Kitchen cabinets & islands" card keeps its title and copy — islands are still a service, the picture just leads with the cabinet run.
  - **Alt text was rewritten for all 162 `<img>` tags** that point at a new picture, because the old text described white melamine and carpet that is no longer there. One accurate description per image, wherever that image appears. Two captions that named an island were corrected: the gallery tile and the cabinets-page hero caption (now "a paneled range hood").
  - **The prompts are committed**, in `tools/images/` — `rules.js` (the eight rules every picture obeys), `manifest.js` (one entry per image: subject, aspect, output size, alt), `generate.mjs` (Venice, reads the balance first and stops on the first 402, concurrency 5) and `convert.mjs` (PNG → the exact WebP and OG sizes the site serves). Re-running `generate.mjs` only makes what is missing, so a single picture can be redone by name.
  - Made with Venice: `flux-2-max` for the first pass after a four-model bake-off, `nano-banana-pro` for the ten that needed a second take — nine that came back weak (an empty walk-in, a pantry with fake brand names legible on the packaging, a vanity where a mirror swallowed the cabinetry, a "floor-based" shot that did not show a toe kick, a "rail" shot with nothing hanging in it) plus the new kitchen run. About $8.30 in all.
  - Checked as delivered: no page has a dangling image reference, nothing 404s, every content image has alt text (only the Meta pixel beacons have none, correctly), and the home page, gallery and cabinets page were read at 1280px and 375px in the browser.
- Still owed: `blog-large-walkin.webp` and `blog-3d-design-result.webp` are captioned "Real project" in the gallery but are generated pictures, not photographs of a job. That predates this session and was left alone rather than swapped for another generated picture. **They should be replaced with real photos of those two installs, or the captions changed** — under our own content standard a generated picture can never stand as proof of work.

## 2026-09-22
- **Team members, assignment, and the morning-of consult brief.** Michael asked for a way to put a name on a consult and on a job, and for the assigned people to be emailed everything they need on the morning of the visit.
  - New `team_members` roster (migration 0070), seeded with Michael Blair <michael@blaircustominteriors.com> and Noah Blair <noah@blaircustominteriors.com>, managed at `/crm/team.html`. A third installer can be added there without a migration.
  - New `assignments` join table — a consult or a job can carry more than one person, because both owners go out together often enough that one-assignee-per-row would have been wrong on day one. Assign from the Calendar (book + edit) and from a job's Overview tab; the crew shows as initials on the month grid and as chips on the job header and visit list.
  - New `consult_brief` email: client name, phone, email, the date and time, the address linked to Google Maps (plus an "Open in Google Maps" button), rooms, notes, who else is going, and a link back to the consult in the CRM. One email per assignee, sent as crm@ so a reply lands in the office inbox, never to the client. The wording is an editable `email_templates` row (Templates → Email); `_lib/consult-brief.js` carries a byte-identical fallback so deleting or deactivating the row cannot silence the morning email — a check in this session confirmed the two are identical.
  - It goes out on the morning of the visit, from the same cron tick as the customer reminder: after 7am Central, for consults and measures happening later today, stamped in `appointments.team_brief_sent_at` so it sends once. **Nobody assigned falls back to the whole active team** and the email says so — a visit three hours out that nobody was assigned to is exactly the one that must not go out unannounced. There is also a "Send crew brief" button on the appointment for sending it early; that one does not stamp, so the automatic brief still lands.
  - Templates → Email now exposes the HTML body. Every automated email prefers `body_html` at send time, so editing only the plain text used to change nothing in the recipient's inbox; the kind list also gained `consult_brief` and `review_request_visit`, which were sending but not editable.
  - Fixed while building: `assignments` rows are removed by `_lib/cascade.js` when a job or lead is purged (D1 never fires `ON DELETE CASCADE`); the brief's city-in-the-subject now survives all three address shapes we store; any template token we don't supply is blanked rather than delivered as a literal `{{token}}`; and the crew chips use a deeper terracotta (`--crew-deep`) because `--accent-ink` on `--accent-soft` measures 3.96:1, under WCAG AA — every crew element now clears 4.5:1 as painted at 375px.
- **Every word in the CRM now clears WCAG AA, measured as painted.** The 2026-09-22 mobile pass noted the shared accent tokens were below the line and worked around them locally; this fixes them at the source and folds the workaround back in.
  - **The accent is three tokens, not one.** A colour that fills well is too light to write with: the brand terracotta `--accent` (#D2683F) carried white at 3.63:1 and read as text at 3.44:1 — so *every link in the CRM* was failing, not just `.pill`. `--accent` is now fills, borders and focus rings only and is **unchanged**; `--accent-fill` (#B9542F, white on it 4.80) is a filled control with a white label; `--accent-text` (#A8481F) is the accent as text and clears 4.5:1 on every surface the CRM paints on — white 5.81, `--bg-alt` 5.52, `--bg-soft` 5.10, `--bg-hover` 4.92, `--accent-soft` 4.79. Each has a hover step. `--accent-ink` and `--accent-hover` are now aliases into the scale, so the inline `style=` attributes on the pages were fixed without touching them.
  - **`--crew-deep` is gone**, folded into `--accent-text` — it was the same #A8481F, scoped to the crew chips because fixing the shared tokens was out of scope then. One answer now, not two.
  - **The primary button.** Michael's call: the fill moves to `--accent-fill`, the shade it already turned on hover, so white passes at 4.80 and the button still reads as the same terracotta. Same for `.btn.success` (3.77 → 5.48), the quick-add button, the pipeline step dots and the Traffic toggles.
  - **Status pills, on Michael's call as well.** Their `--s-*` tokens are only ever pill text, so each moved down its own hue to ≥4.7:1 on its own tint, keeping the colour-coding: amber 2.00 → 4.70 (the "proposal" pill was the hardest word in the CRM to read), teal 2.39 → 4.74, emerald 2.41 → 4.75, slate 2.34 → 4.75, violet 3.86 → 4.70, indigo 3.99 → 4.70, cyan 2.33 → 4.70. `--danger` split into a fill (the error toast) and `--danger-text` (3.95 → 4.70 on its own tint).
  - Also caught while sweeping: the message-direction arrows (emerald at 2.54:1), the invoice sheet's uppercase labels (3.01:1), the Traffic page's muted grey (4.29:1), and the login page — which uses its own `admin.css` and needed the same fill/text split (`--color-brass-fill` / `--color-brass-text`).
  - Verified by walking every element on all 30 CRM pages, resolving the real painted background rather than the declared one, at 1280px and 375px, plus every hover and active state resolved by hand. Nothing is below 4.5:1 for text or 3:1 for a meaningful mark. The brand terracotta is untouched wherever it fills, borders or rings.

- **The CRM is usable on a phone.** Michael: some pages were too wide with no way to scroll. Every one of the 30 CRM pages was measured in a 375px viewport; 22 had content running off the side that could not be reached. Three causes, all fixed:
  - **The data-table card had `overflow: hidden`.** The Jobs list is 1,607px wide and the Leads list 1,019px — everything past the card edge was simply swallowed, on desktop as well as on a phone. It scrolls sideways now, and on a phone the first column (the client's name) is pinned so you never lose track of the row you are reading.
  - **`1fr` grid tracks.** A bare `1fr` is `minmax(auto, 1fr)` and refuses to shrink below its content's min-content width, so one long email address could push a whole column off the screen. Every track that holds free content is `minmax(0, 1fr)` now — the dashboard, the calendar grid, the job header, the lead/job two-column layouts, the reports cards.
  - **Inline `grid-template-columns`.** Reports and Templates set their columns in a `style=` attribute, which beats the stylesheet's own media query, so they stayed two-column on a phone regardless. Those now collapse.
  - Also: the month calendar shows a coloured dot per visit instead of a chip squashed to "2:3…" (tap the day for the full list, which already existed); the line-item editors on estimates, proposals, contracts and availability scroll in their own wrapper with 38px-tall inputs instead of 32px number boxes; page headers and button rows wrap; long unbreakable values (an email address, a URL) break rather than push a card off-screen; form inputs are 16px so iOS stops zooming on focus.
  - Verified by re-measuring all 30 pages at 375px: no page has content off-screen and unreachable. Desktop is unchanged — the dashboard is still two columns, the calendar still shows text chips — except that the wide tables now scroll there too, where they used to be clipped.

- Still owed: the owner should assign the Sep 23 consult (Brian Schaaf, 2:00 PM) — unassigned, so both owners will get the brief. `NCC_CRM_PASSWORD` in `~/.env` is stale and no longer logs in.

## 2026-09-19
- Footer credit link to nashvilleswebdesign.com is now `rel="nofollow noopener"` (was followed). Michael's call, estate-wide: every credit on every site, ours and clients', is nofollow from today — a credit, not a link signal; the WebSite schema creator/provider is unchanged. No other change; redeployed.

## 2026-09-17
- Operating manual added: `CLAUDE.md` (how it works), `site.json` (the manifest `fleet` reads) and this log. The old `CLAUDE.md`, where one existed, is replaced.
- Footer credit: Web Design, SEO and Hosting by Nashville's Web Design, followed link; creator/provider/maintainer on the WebSite schema
- Lifetime warranty covers custom cabinets
- Blair Custom Interiors as the parent company, custom cabinets as a service, About page rebuilt

## 2026-09-13
- Drop the SMS path from review requests
- Lower the walk-in and pantry floors, replace Klarna with the 50/25/25 payment terms
- Keep the price and label on one line in the price tiles
- Lifetime system warranty, monthly Klarna figures, SMS-ready review requests
- Sync the homepage's inline stylesheet, class-based three-button bar, prose form note
- Lead conversion: two-field forms, booking everywhere, ballpark hero, review requests

## 2026-09-12
- Ads: negatives, ad rewrites, schedule, a settings watchdog, faster landing pages

## 2026-09-10
- Staff alerts are sent as crm@ to hello@, never self-addressed
- Route staff alerts to crm@nationalclosetco.com
- CRM mail: no sends to dead domains, no self-addressed alerts with a foreign Reply-To
- Remove the 'Free · No obligation / Flexible payment options' pill above the lead form
- Never serve repo internals: build tools, ops scripts, migrations, wrangler.toml, admin setup
- Hero tagline: 'Saving marriages one closet at a time.'
- Keep the page factory and rebuild scripts with the site
- Site rebuild stage 3: blog index, competitor pages, pricing page
- Site rebuild stage 2: the homepage, halved and reordered around proof
- Site rebuild stage 1: Gallery, Our Work, About, Reviews and FAQ pages; new site navigation

## 2026-09-09
- Apply the eyebrow-contrast and CTA-bar clearance fixes to index.html's inline stylesheet too
- Landing page audit fixes: anchor the CTAs at the form, stop bots booking conversions
- Landing page: clear the fixed nav in the hero

## 2026-09-08
- Daily Ads housekeeping: also attach the 30s call conversion once the call terms are accepted
- CSP: allow analytics.google.com, stats.g/ad.doubleclick.net, Meta pixel fallback and the Cloudflare insights beacon
- CSP: allow the GA4/Ads measurement endpoints the tag actually uses; daily ad-group cutover check
- Capture GA4 client/session ids on leads; send booked consults to GA4 by Measurement Protocol
- Google Ads: free-design landing page, click-to-call conversion label, booked-consult offline upload

## 2026-09-02
- Show the rest of the Analytics the ingest was already storing
- Bill the whole remainder when the install date is already here

## 2026-09-01
- Serve the Analytics panel its figures, and say so when there are none
- Commit a portable dev-server config
- Ignore .wrangler/

## 2026-08-30
- Traffic dashboard: masonry panels, real space between sections

## 2026-08-29
- Give every ImageObject a typed creator, and every page a breadcrumb

## 2026-08-28
- Let the target keyword list be edited on the traffic page
- Add searches-that-brought-visitors, sortable columns, and keyword search
- Add a watched-keyword list to the rankings panel
- Proposals: persist internal cost rates + pay-in-full option
- Add the Google rankings panel to the CRM traffic page
- CRM: address-book picker in Book Appointment + Book links on contact/job/lead

## 2026-08-27
- Anti-spam on lead forms: Turnstile + honeypot + time-trap (fail-open)
- Scheduling invoice: state it's 25% + auto-bill balance on install day

## 2026-08-26
- Fix lead location not showing: capture Address in quick-add, store structured
- Add visible FAQ accordions + most-searched Q&A across all page categories
- Change footer design credit from Zorva Labs to Nashville's Web Design

## 2026-08-21
- Add Labor cost column to CRM Jobs list

## 2026-08-19
- Add 6 SEO blog posts (cost/comparison/buyer-guide) + Closet Cases registration
- FAQ: add People-Also-Ask questions (best/cheapest/Costco/design cost/reviews/install cost/Home Depot-Lowe's/contractor) with NCC positioned as the obvious choice

## 2026-08-17
- Fix consult reminder time: start_at is Central wall-clock, not UTC (noon was showing as 7am)

## 2026-08-16
- CRM calendar + dashboard: link appointment site address to Google Maps

## 2026-08-15
- Add automated morning-of consultation reminder email (cron sweep on advance-jobs)

## 2026-08-07
- P&L: fetch accessories/wall/mfr-discount columns in the report query (were undefined -> zeroed)
- P&L: show all expense lines (accessories, wall repair) + wall repair income, in screen and print views
- P&L/financials: default Materials expense to charged/gross ÷ 2.10 when no row saved (was showing $0)
- Job financials: derive Materials expense = Materials charged ÷ 2.10 (was backwards, zeroed gross on toggle)

## 2026-08-06
- Proposal builder: materials markup default 2.0 -> 2.10 (match calculator/financials)
- calc: enter the TOTAL client pays; list = total + discount; materials = list ÷ 2.1 (matches proposal math)
- Job financials: Materials charged auto-derives from Materials expense at a 2.10 markup (editable toggle)
- Consultation emails: '3D design' wording; drop stale window-company copy from booking confirmation

## 2026-08-05
- Fix: appointment_date/time is Central wall-clock (was shifted 5h by treating naive start_at as UTC)
- Email templates: auto-fill appointment_date/time from the appointment; strip unresolved {{tokens}} before sending to a customer
- Email: text-only sends now generate an HTML part (empty text/html rendered blank in HTML clients)

## 2026-08-04
- Traffic 'today' now Central-time across all sections: channels/pages (D1) + countries/edge-split (hourly countryMap), not just the headline number
- Traffic page: compute 'today' in Central time (was UTC — reset at 7pm CT and showed ~0)

## 2026-08-03
- Job financials: gross amount is now the calculated sum of the charged lines (section reconciles to net client)
- Manufacturer discount now supports $ or % (of materials) on job page and /calc
- Job page: install expense overridable again; parse $ and , in amount fields. Rewrite /calc to the manual model (accessories, mfr disc off materials, install auto/override, processing %/$)
- CRM financials: itemized Charged breakdown + Manufacturer discount (off materials); install calculated-only; reorder layout to match spec
- CRM financials: manual line items + accessories field; only labor auto (10%/$350); processing fee %-or-$; wall repair now a plain expense; simpler job-page layout
- contact.js: email team on filtered submissions instead of dropping them silently
- Remove company honeypot from all lead forms (browser autofill was silently dropping real leads)
- contact.js: never fake success when a lead fails to save (surface DB-unbound as 503)
- CSP: allow Google Ads conversion endpoints (googleadservices/google.com/doubleclick) so lead-form conversions can fire
- CRM: gross up deposit floor to cover materials + processing fees

## 2026-08-02
- CRM: exclude lost leads from the active Leads total badge
- Homepage: refocus 'works as hard as you do' on closets, pantries & laundry (drop garage/office lead)
- Depth image: relabel 12-inch side 'Shallow' (14-inch is the standard)
- Depth image: subtler realistic 12-inch overhang (fix broken/exaggerated version)
- Depth image: derive 12-inch from same 14-inch photo (identical items, shelf, camera)

_Only the 80 most recent commits are listed; `git log` has the rest._

## 2026-12-29 — Photo-assisted homeowner closet planner
- Shared Cabinet Maker Pro photo-assisted planner; optional Cloudflare visual analysis, verified measurements and openings before automatic fit, editable 3D layout, no stored photos, 100 daily site scans and 3 per visitor. Added transient quota migration 0105 and privacy disclosure.

## 2026-12-29 — Temporary private photo testing
- Shared unlimited owner test credential through Dec 30, 8:30 PM Central; public quota unchanged. Fix visual obstacle signals.

## 2026-12-29 — Improved photo design
- Two-step photo workflow, immediate visual storage concept, ordered AI recommendations from photos, verified measurements then direct editable 3D, wall mapping and fit checks. Private test links continue to work.

## 2026-12-29 — Photo estimated geometry
- Rough estimates from visible scale objects, detected bump-outs as editable physical obstructions, fitted storage runs around openings, explicit not-for-fabrication warning until field verification.

## 2026-12-29 — Photo geometry plausibility safeguards
- Shared photo geometry guard, original-photo and estimated-plan comparison, adjustable protrusion sliders, better room-shape inference and explicit review of suspect details.

- Added focused structural vision review for missed or implausibly sized bump-outs, with explicit homeowner confirmation of discrepancies.

## 2026-12-29 — Perspective-first photo walk-in topology
- Separate architecture and storage recognition; correct long side-wall dimensions, rear-edge bump-out position, adjacent-wall fit and entrance-oriented preview. Exact publicly credited test image verified.
