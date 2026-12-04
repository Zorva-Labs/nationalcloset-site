# Google Ads — live in the new account 122-861-0019

**2026-11-30 (Michael):** the campaign was rebuilt in a new account, **122-861-0019**, under the NWD manager 1611228190. It was switched **on 2026-11-30** (Michael: "Yes, go live"), with BCI's Campaign #1 (24272928147 in 3903807644) checked paused first. The old account 896-812-2786 stays as it was below, its campaign paused. The BCI split still holds: never run both accounts' campaigns, or this one beside a BCI campaign on the same terms, without splitting the terms first (BCI's only campaign, 3903807644, was paused on 2026-11-30).

**2026-12-04, the split (Terry: "Can we push Nashville Luxury Closets & Cabinets for the cabinet searches and NCC for closets/pantries/garages?"; Michael: "do the split and set the budget to $100 per day for both"):** the account runs two campaigns. **"NCC Search Campaign"** (24585713194) keeps closets, pantries, garage and wardrobes at **$100/day**; its Custom Cabinets ad group and the "custom laundry room cabinets" keyword are paused, 32 cabinet words are phrase negatives, and the Custom Cabinets sitelink and "Custom Cabinets Too" callout are unlinked (`scripts/ads-split-2026-12-04.mjs`). **"NLC Cabinets Search"** (24596025074) takes the cabinet searches for Nashville Luxury Closets & Cabinets (NCC's d/b/a) at **$100/day**: kitchen cabinets, vanities, built-ins and media walls, home offices, laundry and mudrooms, each on its page at nashvilleluxuryclosets.com (`~/nashvilleluxuryclosets-site/CLAUDE.md` → Google Ads, built by its `scripts/ads-cabinets-campaign-2026-12-04.mjs`). It sits in this account rather than one of its own because the d/b/a shares this account's verified advertiser and billing. It opts out of the account-level call asset (NCC's number) and NCC's Business Profile location asset, and carries NLC's (615) 551-5868. **It targets Williamson County only** (Michael, 2026-12-04: "NLCC should only advertise in Williamson county"); NCC's campaign keeps the five counties. Its conversions are "NLC lead form" (7929915505) and "NLC phone click" (7929915508) on the same tag. **The two block each other:** NLC's negatives include closet, closets, pantry, pantries, garage, wardrobe(s) and dressing room; NCC's include every cabinet word; the split script refuses to run unless every keyword of each campaign is blocked in the other. Never add a cabinet keyword to NCC or a closet, pantry or garage keyword to NLC. The guard watches both (`nlc` in `ads-guard.mjs`, found by name).

## The new account (122-861-0019)
- **API:** customer `1228610019`, login-customer-id `1611228190`, the NWD set (`~/.ads-nwd-creds.json`, `NWD_GOOGLE_ADS_*`), API v26. Named "National Closet Company". The tag is `AW-18605014154`.
- **Conversions, all primary:**
  - "Submit lead form" (7924311963, label `5eEKCJvPzcIdEIr5x6dF`).
  - "Phone call lead (website click-to-call)" (7924311966, `J-GmCJ7PzcIdEIr5x6dF`).
  - "National Closet Co (web) booked_consultation" (7924324231), imported from GA4 in the UI. GA4 property 539664920 is linked to the account (`googleAdsLinks/16450160214`), so the daily job's Measurement Protocol `booked_consultation` reaches this account too.
  - Calls from ads are counted by Google's own call action (`conversionActions/179`, the goal PHONE_CALL_LEAD / CALL_FROM_ADS). Google refuses to create an `AD_CALL` action over the API, and the UI wizard has no such option on this account.
- **The site:** `js/main.js` configures both tags (`GADS`), and each conversion fires to every account that has a label for it. The privacy page names both.
- **Campaign 24585713194 "NCC Search Campaign"** (ENABLED since 2026-11-30): $100/day since 2026-12-04 ($130 before), Maximize Clicks with a $14 CPC ceiling, Search only, the five counties by presence, 06:00–24:00, auto-apply off. Built by `scripts/ads-rebuild-1228610019.mjs campaign --apply` from `scripts/ads-snapshot-2026-11-30.json`, then reworked for affordable and luxury by `scripts/ads-affordable-luxury-2026-11-30.mjs`.
- **Six broad-match ad groups (72 keywords), one RSA each:**

| Ad group | Landing page |
|---|---|
| Closets | `/free-design` |
| Luxury Closets | `/luxury-closets-nashville` (its own page and form since 2026-11-30) |
| Affordable Closets | `/custom-closet-cost-nashville` |
| Pantries | `/custom-pantry-nashville` (it has its own form since 2026-11-30) |
| Garage, Laundry & Wardrobes | `/custom-garage-storage-nashville` (its own page and form since 2026-11-30) |
| Custom Cabinets | `/custom-cabinets-nashville` |

  Every ad line is a claim the site makes. Since 2026-11-30 the copy is product-led, in the style of the national closet brands (Michael): what goes in each space, the finishes and hardware, affordable to luxury, and the free in-home 3D design. The text is in `scripts/ads-product-copy-1228610019.mjs`, which rewrites all six RSAs in place, refuses a line over Google's length, a price, a phone number or a competitor's name, and validates unless given `--apply`. There are no prices and no phone number in the ads.
- **326 negatives (2026-12-04: +32 cabinet words for the split, `scripts/ads-split-2026-12-04.mjs`; +7 off-target searches after the 12-03 batch, `scripts/ads-negatives-2026-12-04.mjs`; 2026-12-03: +82 for the Custom Cabinets group's junk, `scripts/ads-negatives-2026-12-03.mjs`; 2026-12-02: +21 from the first search-terms review, `scripts/ads-negatives-2026-12-02.mjs`).** Before that, 184. The 2026-11-30 pass took out the ones that blocked our own keywords: island, rack, racks, free, scullery, coffee bar, heavy duty and stain. "Free" became phrase negatives (for free, free printable, free shelving) so that "free design" and "free consultation" still match. The script refuses any negative that would block a keyword or one of the searches listed in it (its `WANTED` list).
- **Images, logo and business name (2026-11-30):** the name and logo are on the campaign; the images are not.
  - **The library:** `scripts/ads-images-1228610019.mjs` cut 12 pictures from the site's real jobs into `scripts/ads-images/` and put them in the account's asset library as "NCC …". The pictures are the Fraleys' pantry and closet, Keith & Irena's office wall, a reach-in after, a pantry after and one 3D design render, landscape, square and portrait.
  - **What was left out:** the generated pictures, the before/after collages with labels on them, the old account's 13 images (mostly stock and generated) and the truck (it shows a phone number). The logo is `img/ncc-logo.png` on white ("NCC logo square").
  - **Business name and logo:** linked to campaign 24585713194 by the same script once the advertiser was verified (`CUSTOMER_NOT_VERIFIED` before). Both start in Google's review.
  - **Images:** Google refuses `AD_IMAGE` links over the API at every level (`UNSUPPORTED_FIELD_TYPE`, still after verification), and the UI's + menu offers no Image asset on this account yet; Google opens Search image assets to an account with some history behind it. Attach the library pictures once it does: Assets → + → Image → Asset library.
- **Assets on campaign 24585713194 (2026-11-30, `scripts/ads-assets-more-1228610019.mjs`):** 13 sitelinks, 14 callouts, 4 structured snippets (Service catalog, Styles, Types, Neighborhoods), the call asset, business name and logo. Sitelinks go only to live pages (gallery, our work, reviews, cabinets, the cost guide, warranty, about, FAQ, the form, the process, service areas and two posts). Google allows 20 sitelinks and 20 callouts per campaign; the copy stays to what the site says. The Garage, Laundry & Wardrobes ad's headlines were rewritten to its keywords the same day (its strength was Poor).
- **Not used, on purpose:** price and promotion assets (no prices anywhere), lead form (the site's form is the conversion), message (no SMS from the CRM).
- **Location (2026-11-30):** NCC's own listing is the account's location asset.
  - Business Profile account zorvalabs@gmail.com (owner of NCC's listing) is the account's one Business Profile link, approved in Business Profile Manager → Linked accounts.
  - Location set **9143814293** ("Business Profile", filtered to the business name "National Closet Company", so the unverified Zorva Labs listing stays out) is linked account-wide. It synced one location, place `ChIJhxwNszEGaqwRqWPjnfc_iUE`, listing 7996403520765367552.
  - The account first had michael@nashvilleswebdesign.com's link and set 9144122730, which synced Nashville's Web Design and Paich Tax. That set is removed and that link is unlinked; Ads allows one Business Profile link, so never relink michael@'s.
  - The owner invitation sent from zorvalabs@ to michael@nashvilleswebdesign.com never arrived and isn't needed.
- **Advertiser verification (2026-11-30):** done. The disclosure reads **National Closet Company, United States**.
  - The account verifies as an agency working for a client. The agency is **Zorva Labs** (360 Quarry Rd, Gallatin; its IRS EIN letter, `Zorva-EIN.pdf`), under Google's review (3–5 business days).
  - The client is a payments profile of its own, **National Closet Company** (3502-0256-1303), at the principal office on its Tennessee charter (Secretary of State control 002154096, College Grove). Google accepted it at once. The scans of the charter and the filing acknowledgment are `~/Downloads/NCC-TN-SOS-Charter.pdf` on Michael's Mac, not in the repo.
  - Never pick the Zorva Labs profile in the client step: it verifies on the spot and the ads then name Zorva Labs as the advertiser. That happened once on 2026-11-30 and was reset (Reset verification on the same page) and redone.
  - The optional "who pays for your client's ads" question is unanswered; the funded-by line follows the billing profile.
- **Enhanced conversions (2026-11-30, Michael: "Yes, accept"):** customer data terms accepted and Enhanced conversions on, managed through the Google tag (Goals → Settings: "Recording Enhanced Conversions"). The site's tag already sends `user_data` with the form conversion. Enhanced conversions *for leads* (the offline kind) stays off.
- **Terms:** Click-to-Call terms accepted, call reporting on. The "Accept Call and Messaging Ads Terms" banner stays up, but its Fix it only opens Account settings, where nothing is left to accept. Lead form ads terms also read Accepted (seen 2026-11-30; the account has no lead form asset). Pay-per-lead terms are not accepted.
- **The guard watches both accounts** (2026-11-30). `ads-guard.mjs` asserts the $14 cap, Search only and paused auto-apply on each, and logs each campaign's status. It warns, and changes nothing, if both campaigns are on at once. `ads-adgroup-cutover.mjs` is the old account's alone; it has nothing left to do there.
- **The monitor's Ads check is on** again (`site.json → monitor.ads` removed). It reads the new account through the manager.

# The old account (896-812-2786) — stopped

**Google Ads stopped 2026-09-22** (Michael): campaign 24052252978 is paused, and closets and pantries are advertised from Blair Custom Interiors' account now (`~/blaircustominteriors-site/CLAUDE.md` → Google Ads). The two companies are affiliated and must never bid on the same terms at once: never re-enable it without splitting the terms with BCI first. Checked 2026-09-25: paused, no clicks in the last seven days. The rest of this file is the account as it ran.

## The account
- Customer `8968122786`, not under the Elopements manager: API calls use the `GOOGLE_ADS_*` set in `~/.env` with login-customer-id 8968122786.
- `scripts/ads-*.mjs` each assert the account's id and name before any call, and the ones that make changes by hand (`ads-landing-test.mjs`, and `ads-optimize-2026-09-12.mjs`, the record of the 2026-09-12 pass) validate only unless given `--apply`.
- Conversions, all primary: "Submit lead form" (label `UnZvCNvcxMwcEKmejZlE`), "Phone call lead (website click-to-call)" (`rm_UCOCV2_AcEKmejZlE`, a tap on the number, not a call), "Calls from ads (30s+)" (7752567517), and "National Closet Co (web) booked_consultation", imported from GA4 (`docs/tracking.md`).

## The campaign now (2026-11-09, still paused)
- Campaign 24052252978 "NCC Search Campaign": Maximize Clicks with a **$14 CPC ceiling**, $130/day, Search only, presence-only geo on Davidson/Williamson/Rutherford/Sumner/Wilson, 06:00–24:00 every day, all auto-apply subscriptions paused.
- Four broad-match ad groups (estate rule: consolidated broad match, no city keywords), one RSA each, set up by `scripts/ads-relaunch-prep-2026-11-09.mjs`: **Closets** → `/free-design`, **Pantries** → `/custom-pantry-nashville`, **Garage, Laundry & Wardrobes** → `/free-design`, **Custom Cabinets** → `/custom-cabinets-nashville`. The keyword lists and the ad text are in that script.
- 186 campaign negatives (DIY and retail brands, browsing words, jobs, cheap/free, products not sold, out-of-area cities, competitor names); "kitchen cabinets" came out on 2026-11-09 for the cabinets group.
- **No prices and no phone number in any ad** (the site has no prices since 2026-11-08). The price asset is unlinked. The six phrase groups of September, paused and named "(old, phrase)", still carry the old prices: never re-enable them as they stand.
- Assets: six sitelinks, seven callouts, the services snippet, images, the call asset (615) 488-3575 (asset 437809197683, "Calls from ads (30s+)"). The WhatsApp asset to the agency line is unlinked.

## The campaign as it ran (until 2026-09-22)
- Six phrase-match intent ad groups → `/free-design` (pantry → `/custom-pantry-nashville`), ~190 negatives, the same bidding, budget, geo and schedule. Baselines (2026-09-13): CTR 6.8%, CPC $10.30, IS 38%.
- The landing-page test (`scripts/ads-landing-test.mjs --report/--end`: the homepage against `/free-design`, a second RSA in each closet ad group with the ads rotated evenly) was to be decided about 2026-10-04 and stopped with the campaign; its ads are in the paused old groups.

## The daily job
- launchd `com.zorvalabs.ncc-ads-conversions` (07:15 CT, `~/bin/ncc-ads-conversions.sh`, log `~/Library/Logs/ncc-ads-conversions.log`) first runs `git pull --ff-only` in this checkout (it carries on with the local copy if the pull fails), then `scripts/ads-offline-conversions.mjs` (booked consults → GA4 MP `booked_consultation` → Ads import, 70 h window, ledger `ads_conversion_uploads`), `ads-adgroup-cutover.mjs` (old account), `ads-guard.mjs` (both accounts: restores TARGET_SPEND/$14 cap, Search-only, paused auto-apply; the old account's paused old ad group).
- The guard only pauses and restores settings, so it cannot restart the campaign. The job still runs, for the booked consults of past ad clicks (`CLAUDE.md` → Open items).

## What Google refuses
- Google refuses `UploadClickConversions` for new integrations and `CREATION_NOT_SUPPORTED` for GA4-custom actions via API, hence the GA4 Measurement Protocol route (`NCC_GA4_MP_SECRET`); auto-apply once undid the bid cap, hence the guard.
