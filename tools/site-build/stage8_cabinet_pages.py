"""Three cabinet service pages under /custom-cabinets-nashville (2026-12-02), from the outside conversion audit's
"separate cabinetry pages" item, so a homeowner shopping for a cabinet project sees a page about that room:

  /custom-kitchen-cabinets-nashville   kitchens: full replacements, runs, islands, pantry walls, coffee bars
  /custom-bathroom-vanities-nashville  vanities, linen towers, medicine cabinets
  /custom-built-ins-nashville          built-ins, media walls, home offices, dry bars and dining hutches

The set follows Keyword Planner demand in Nashville (2026-12-02): "custom kitchen cabinets nashville" 90/mo (210 in the
last three months), "kitchen cabinets nashville" 70, "bathroom vanity nashville" 40; built-ins, media walls, desks,
bars and hutches are 10-20 each, so they share one page. Laundry and mudroom stay on /custom-garage-storage-nashville
(it targets "laundry room cabinets" and is that ad group's landing page). "dry bar nashville" (880) is the salon and
"hutch" (260) is furniture shopping, so neither gets a page.

The facts, and where each comes from:
  our own builders, every construction    Michael, 2026-12-02: "We build them with an internal team of professional
    type, 2-4 weeks, licensed & insured     cabinet and closet builders"; "solid wood, frameless, face frame, melamine.
                                            All types"; "2 to 4 weeks is most common, but during busy times can be
                                            longer"; "We are licensed and insured, that's all to mention"
  tear-out, countertops                   Michael, 2026-12-02: "we do it all"; "We work with a countertop company, but
                                            we still do it all. Do not mention specifics" (so the pages say the
                                            countertops are part of the job, and name no partner, stone or process)
  vanities                                Michael, 2026-12-02: "Yes" (we build them and handle the whole vanity)
  no electrical                           Michael, 2026-12-02: "No electrical" (media walls: power, wiring and the TV
                                            mount are the homeowner's electrician's)
  rooms, door styles, finishes, fittings  custom-cabinets-nashville.html
  Keith & Irena's storage wall (real)     blog/keith-irena-office-storage-wall.html, its photo, Keith's review
  3D design, in-person measure, own crew  about.html, faq.html
  warranty                                warranty.html
  50/25/25, one proposal, no wall repair  custom-closet-cost-nashville.html, CLAUDE.md (2026-11-18)
No prices, no financing, no self-booking, no Murphy or wall beds, no parent company. The cab-* pictures are generated
and every caption calls them a design idea; the only real job shown is Keith & Irena's wall.

Run from anywhere: python3 tools/site-build/stage8_cabinet_pages.py (it ends with stage7's form-on-top hero), then
stage4.py (the chrome sweep and each page's TL;DR from tldr.json), node tools/images/apply-alt.mjs, node build.mjs.
After that, edit the pages here and re-run, or in place.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chrome
from chrome import ROOT, SITE, page, phero, webpage, breadcrumb, faq_item, review_card, REVIEWS

os.chdir(ROOT)

# ---- the head: the pantry page's, put back into the shape chrome.head() edits (as stage6 does) ----
_p = open('custom-pantry-nashville.html', encoding='utf-8').read()
_h = _p[:_p.find('<body')]
_h = _h.replace(f'{SITE}/custom-pantry-nashville', f'{SITE}/custom-closets-nashville')
_h = _h.replace('/img/custom-pantry-og.jpg', '/img/hero-closet-og.jpg')
_h = re.sub(r'<meta name="keywords" content="[^"]*" />\n?', '', _h)
chrome.HEAD_SRC = _h

# ---- the form: the pantry page's form card, in the bottom-section shape stage7 expects ----
_c = re.search(r'<div class="phero-lp__form" id="consult"><div class="form-card">\n(.*?)\n      </div></div>', _p, re.S)
_card = re.sub(r'<p class="h3 form-card__title" id="consult-title"( style="[^"]*")?>(.*?)</p>', r'<h2 class="h3"\1>\2</h2>', _c.group(1), count=1)
_card = _card.replace('<form data-lead aria-labelledby="consult-title">', '<form data-lead>', 1)
_card = re.sub(r'<p class="h3 form-success__title">(.*?)</p>', r'<h3 class="h3">\1</h3>', _card, count=1)
FORM = ('<section class="section section--fog" id="consult">\n  <div class="wrap">\n'
        '    <div class="form-card" style="max-width:700px;margin:0 auto">\n' + _card + '\n    </div>\n  </div>\n</section>')
FORM = FORM.replace('<option selected>Pantry</option>', '<option>Pantry</option>')
assert '<option selected>' not in FORM and 'data-lead' in FORM and 'type="email"' not in FORM

def consult(space):
    f = FORM.replace(f'<option>{space}</option>', f'<option selected>{space}</option>', 1)
    assert f'<option selected>{space}</option>' in f, space
    return f

A = 'class="inline"'
EXTRA_CSS = ('.pair figcaption b { display: block; margin-bottom: .15rem; }\n'
             '.fig-wide img { width: 100%; aspect-ratio: 3/2; object-fit: cover; }\n'
             '.fig-real img { width: 100%; height: auto; }')

def img(src, alt, w, h):
    return f'<img src="{src}" alt="{alt}" loading="lazy" width="{w}" height="{h}" />'

def fig(src, alt, w, h, head, text):
    return f'<figure>{img(src, alt, w, h)}<figcaption><b>{head}</b> {text}</figcaption></figure>'

def wide(src, alt, w, h, cap):
    return f'<figure class="fig-wide">{img(src, alt, w, h)}<figcaption>{cap}</figcaption></figure>'

def faq_section(eyebrow, h2, lead, items):
    return f'''<section class="section" id="faq">
  <div class="wrap">
    <div style="max-width:820px;margin:0 auto">
      <span class="eyebrow">{eyebrow}</span>
      <h2 class="h2" style="margin:1rem 0 1.2rem">{h2}</h2>
      <p class="lead" style="margin-bottom:1.6rem">{lead}</p>
      <div class="faq">
''' + '\n'.join('        ' + faq_item(q, a) for q, a in items) + '''
      </div>
    </div>
  </div>
</section>'''

def cta_box(strong, small, button):
    return f'''<div style="margin-top:2rem;padding:1.6rem;background:var(--fog);border-radius:var(--radius);display:flex;flex-wrap:wrap;gap:1rem;align-items:center;justify-content:space-between">
        <div><strong style="font-family:var(--display);font-size:1.3rem">{strong}</strong><br><span class="muted">{small}</span></div>
        <a class="btn btn--primary" href="#consult">{button} <span class="arr">→</span></a>
      </div>'''

def others(here):
    """The sibling cabinet pages, as one closing line (each page links the hub and the other two)."""
    pages = [('/custom-kitchen-cabinets-nashville', 'kitchen cabinets'), ('/custom-bathroom-vanities-nashville', 'bathroom vanities'),
             ('/custom-built-ins-nashville', 'built-ins, media walls and home offices')]
    links = [f'<a {A} href="{u}">{n}</a>' for u, n in pages if u != here]
    return links

def service(slug, name, desc, keywords, image):
    return {"@context": "https://schema.org", "@type": "Service", "@id": f"{SITE}/{slug}#service", "serviceType": name,
            "provider": {"@type": "Organization", "@id": SITE + "/#org", "name": "National Closet Company", "url": SITE + "/"},
            "areaServed": {"@type": "GeoCircle", "geoMidpoint": {"@type": "GeoCoordinates", "latitude": 36.3884, "longitude": -86.4467}, "geoRadius": "144840"},
            "isRelatedTo": {"@type": "Service", "@id": SITE + "/custom-cabinets-nashville#service"},
            "url": f"{SITE}/{slug}", "image": SITE + image, "description": desc, "keywords": keywords}

HUB = ('Custom Cabinets', '/custom-cabinets-nashville')

def build(slug, title, desc, og, crumb, body, svc):
    assert 30 <= len(title.replace('&amp;', '&')) <= 60, (slug, 'title', len(title.replace('&amp;', '&')))
    assert 120 <= len(desc) <= 160, (slug, 'description', len(desc))
    assert not re.search(r'\$\s?\d', body), (slug, 'a price')
    assert not re.search(r'\b(financ|klarna|affirm|murphy|wall bed)', body, re.I), (slug, 'a standing call')
    assert not re.search(r'class="btn[^"]*"[^>]*>\s*Book ', body), (slug, 'a Book button')
    url = f'{SITE}/{slug}'
    wp = webpage(slug, title.replace('&amp;', '&'), desc, og); wp['dateModified'] = '2026-12-02'
    schemas = [svc, breadcrumb([('', SITE + '/'), (HUB[0], SITE + HUB[1]), (crumb, url)]), wp]
    out = page(slug, title, desc, og, body, schemas, extra_css=EXTRA_CSS)
    for p in re.findall(r'<p>(.*?)</p>', body, re.S):
        n = len(re.sub(r'<[^>]+>', '', p).split())
        assert n < 120, (slug, n, p[:80])
    open(f'{slug}.html', 'w', encoding='utf-8').write(out)
    print(f'{slug}.html written ({len(out)//1024} KB)')


# =====================================================================================
# /custom-kitchen-cabinets-nashville
# =====================================================================================
K = 'custom-kitchen-cabinets-nashville'
K_TITLE = 'Custom Kitchen Cabinets in Nashville | Built In-House'
K_DESC = ('Custom kitchen cabinets built by our own Nashville team in solid wood, frameless, face-frame or melamine, '
          'with tear-out and countertops handled. Free 3D design.')

k_body = '<article>\n' + phero(
    [('', '/'), HUB, ('Kitchen Cabinets', None)],
    'Kitchen Cabinets · Nashville &amp; Middle TN',
    'Custom Kitchen Cabinets in Nashville',
    'Your kitchen measured in person, drawn in 3D and built by <strong>our own team of cabinet and closet builders</strong>. '
    'We take the old cabinets out, put the new ones in and see the <strong>countertops</strong> through, so one company '
    'answers for the whole job.') + f'''

<section class="section section--tight">
  <div class="wrap">
    <div class="prose">

      <p class="proof-chips" style="margin-bottom:1.6rem"><span>Built by our own team</span><span>Tear-out to countertops</span><span>Licensed &amp; insured</span><span>Lifetime warranty</span></p>

      <h2>What makes kitchen cabinets custom?</h2>
      <p>They start from your kitchen's measurements instead of a catalog's sizes. Ready-made lines come in a fixed set of widths, so a run rarely lands exactly on the wall and the leftover inches are hidden behind filler panels. A custom run is sized to the room, so the drawer stack beside the range, the upper over the refrigerator and the end panel by the doorway each take the space that is really there.</p>
      <p>The other half is who makes them. Our cabinets are built by an in-house team of professional cabinet and closet builders, not ordered from a manufacturer's line and resold. The people drawing your kitchen can ask the people building it how a detail will come out, before anything is cut.</p>
      {wide('/img/cab-kitchen-run.webp', 'Walnut kitchen cabinet run with raised-panel doors, brass pulls, a built-in coffee bar and tall pantry cabinets', 1200, 799, 'A design idea for a full wall: raised-panel doors, a coffee niche and tall pantry cabinets at the end.')}

      <h2>Which cabinet construction should you choose?</h2>
      <p>We build every kind, so the choice is yours rather than whatever one factory makes. <strong>Face-frame</strong> cabinets have a solid frame around the front of each box, the traditional look, with the doors hung on it. <strong>Frameless</strong> cabinets drop the frame, so the doors cover the whole box and the drawers get a little more width inside, which suits a cleaner, modern kitchen.</p>
      <p>For the material, <strong>solid wood</strong> is what most people picture for a painted or stained kitchen with traditional doors. <strong>Melamine</strong> gives a hard, wipeable surface in solid colors and wood grains. Plenty of kitchens mix them: a melamine interior behind solid wood doors, or frameless uppers over a framed island. Your designer brings samples of each to the visit, so you can compare them in your own kitchen's light.</p>

      <h2>What do we handle on a kitchen project?</h2>
      <p>All of it, from the first measurement to the last hinge adjustment. A designer measures the kitchen in person and draws it in 3D. Our crew takes out the old cabinets and countertops, our builders make the new cabinets, and our installers set them, level them and fit the doors and drawers. The countertops are part of the same job, so there is no second company for you to find, schedule and chase.</p>
      <p>The one thing we leave out is wall repair, painting and electrical work. If the wall behind the old cabinets needs patching or a fresh coat, or you want an outlet moved, line that up with your own painter or electrician, and your designer will tell you at the visit when in the schedule it fits.</p>

      <h2>Islands, pantry walls and coffee bars</h2>
      <p>A kitchen job does not have to be the whole room. An island with seating on one side and deep drawers on the other, a wall of tall pantry cabinets beside the refrigerator, or a coffee bar with an appliance garage can each be a project of its own, and each is designed to sit beside the cabinets you are keeping.</p>
      <p>Inside the boxes, the fittings do the organizing: deep drawers for pots, a pull-out for the trash and recycling, spice pull-outs by the range, upright dividers for trays and sheet pans, and organizers in the top drawers. If the pantry is what is not working, our <a {A} href="/custom-pantry-nashville">pantry page</a> covers walk-in and cabinet pantries in detail.</p>
      <div class="pair" style="margin:1.4rem 0">
        {fig('/img/cab-kitchen-800.webp', 'Cream shaker kitchen cabinets with brass cup pulls, a paneled range hood, tall pantry cabinets and honed marble counters', 800, 533, 'Painted shaker', 'A design idea: cream framed doors, a paneled hood and tall pantry cabinets.')}
        {fig('/img/cab-detail.webp', 'Sage green inset cabinets with beaded face frames, brass cup pulls and an open dovetailed drawer with walnut dividers', 1200, 800, 'Inset and beaded', 'A design idea: inset doors on a face frame, and a drawer fitted with dividers.')}
      </div>

      <h2>How long do custom kitchen cabinets take?</h2>
      <p>Building usually takes two to four weeks once you approve the drawings, and it can run longer in our busiest stretches of the year. Before that comes the design visit and your choices of construction, door style, finish and fittings, which move as fast as you decide.</p>
      <p>When the cabinets are ready we set the install dates with you, and you get the schedule in writing. A kitchen takes more than a day to install, so ask your designer how many days yours will need and plan meals around it.</p>

      <h2>What sets the price of a custom kitchen?</h2>
      <p>How many cabinets the room takes, the construction and material, the door style and finish, the fittings inside, an island if there is one, and the countertops. A run of new uppers and a full kitchen with an island are very different projects, so we don't put a number on this page. The free in-home design ends with one exact, written price for your kitchen, and that is the figure you pay.</p>
      <p>If you go ahead, it is paid in three parts: half when you sign, a quarter when the materials are in and installation is scheduled, and the last quarter on install day. <a {A} href="/custom-closet-cost-nashville">How we price a project</a> explains the rest.</p>

      <h2>Who stands behind the cabinets?</h2>
      <p>We do, for as long as you own the home. The cabinet boxes, doors, drawer boxes and fronts, shelving, hinges, slides and hardware carry a lifetime warranty against defects, and our installation work is guaranteed for a year. National Closet Company is licensed and insured, and the same crew that installs the cabinets is the one you call if a door ever needs adjusting. The <a {A} href="/warranty">warranty page</a> has the full terms.</p>

      {cta_box('Start with a free kitchen design.', 'Measured in your home, drawn in 3D, priced once in writing.', 'Request my free kitchen design')}

      <p style="margin-top:1.6rem">We build kitchens across <a {A} href="/service-areas">Nashville and Middle Tennessee</a>, from our base in Gallatin to <a {A} href="/custom-closets-hendersonville">Hendersonville</a>, <a {A} href="/custom-closets-franklin">Franklin</a>, <a {A} href="/custom-closets-brentwood">Brentwood</a>, <a {A} href="/custom-closets-mt-juliet">Mt. Juliet</a> and <a {A} href="/custom-closets-murfreesboro">Murfreesboro</a>. For the rest of the house, see <a {A} href="/custom-cabinets-nashville">every room we build cabinets for</a>, {' and '.join(others('/' + K))}.</p>
    </div>
  </div>
</section>
</article>

''' + faq_section('Kitchen cabinet questions', 'Before your kitchen design visit',
    'What people ask us most about custom kitchen cabinets, answered plainly.', [
    ('How much do custom kitchen cabinets cost in Nashville?',
     '<p>We price each kitchen on its own, so there is no per-foot figure to quote here. The total follows the number of cabinets, the construction and material, the doors and finish, the fittings inside, an island and the countertops. You get an exact written price at the free in-home design, and nothing is owed unless you decide to go ahead.</p>'),
    ('How long does it take to get custom kitchen cabinets?',
     '<p>Two to four weeks of building is most common once you approve the drawings, and longer in our busiest seasons. The design visit and your selections come first. Installation is scheduled with you when the cabinets are ready, and you get the dates in writing.</p>'),
    ('Do you take out the old kitchen cabinets?',
     '<p>Yes. Removing the old cabinets and countertops is part of our job, so you don\'t need a separate demolition crew. Empty the cabinets before we arrive. We don\'t repair or paint walls, so any patching or paint behind the old cabinets is yours to arrange.</p>'),
    ('Do you handle the countertops too?',
     '<p>Yes. The countertops are part of the kitchen project, and we see them through from measuring to installation, so you deal with one company for the cabinets and the tops. Your designer goes over the countertop choices with you at the design visit.</p>'),
    ('Are custom kitchen cabinets worth it compared with stock cabinets?',
     '<p>They are when the room is not a standard shape or you want every inch to work. Stock lines come in set widths and fill the gaps with panels, while custom cabinets are sized to the wall and built in the construction and finish you choose. The 3D drawing lets you judge the difference in your own kitchen before you commit.</p>'),
    ('What is the difference between frameless and face-frame cabinets?',
     '<p>A face-frame cabinet has a solid frame on the front of the box that the doors hang on, which gives the traditional look. A frameless cabinet has no frame, so the doors cover the box edge to edge and drawers are slightly wider inside. We build both, and many kitchens mix them.</p>'),
    ('Do you build kitchen cabinets in solid wood or melamine?',
     '<p>Both, and we build frameless and face-frame cabinets in each. Solid wood suits painted and stained doors with a traditional profile, and melamine gives a tough, easy-to-clean surface in colors and wood grains. Your designer brings samples so you can choose with them in hand.</p>'),
]) + '\n' + consult('Kitchen Cabinets')

K_SVC = service(K, 'Custom Kitchen Cabinet Design, Building & Installation',
    'Custom kitchen cabinets built by our own team of cabinet and closet builders in solid wood, frameless, face-frame or '
    'melamine construction, with removal of the old cabinets and the countertops handled, designed free in the home across Nashville and Middle Tennessee.',
    'custom kitchen cabinets, kitchen cabinets Nashville, custom cabinet maker, kitchen island cabinets, frameless cabinets, face-frame cabinets, solid wood cabinets',
    '/img/custom-kitchen-cabinets-og.jpg')


# =====================================================================================
# /custom-bathroom-vanities-nashville
# =====================================================================================
V = 'custom-bathroom-vanities-nashville'
V_TITLE = 'Custom Bathroom Vanities in Nashville | Built to Fit'
V_DESC = ('Custom bathroom vanities, linen towers and medicine cabinets built by our own Nashville team, sized to '
          'your bath, with the old vanity out and the top handled.')

v_body = '<article>\n' + phero(
    [('', '/'), HUB, ('Bathroom Vanities', None)],
    'Bathroom Vanities · Nashville &amp; Middle TN',
    'Custom Bathroom Vanities in Nashville',
    'A <strong>vanity</strong> built for the width you actually have, with drawers planned around the plumbing and a '
    '<strong>linen tower</strong> or <strong>medicine cabinet</strong> to match. Our own builders make it, and we take '
    'care of the whole vanity, from the old one coming out to the top going on.') + f'''

<section class="section section--tight">
  <div class="wrap">
    <div class="prose">

      <p class="proof-chips" style="margin-bottom:1.6rem"><span>Built to the inch</span><span>The whole vanity handled</span><span>Licensed &amp; insured</span><span>Lifetime warranty</span></p>

      <h2>Why have a bathroom vanity built instead of buying one?</h2>
      <p>Because bathrooms are rarely laid out for the sizes a showroom sells. An alcove a few inches narrower than the stock sizes, a window that starts low, or a drain that comes out of the wall a few inches off center all force a store-bought vanity to compromise, usually with a gap at the side or a drawer that won't clear the pipes.</p>
      <p>A vanity we build starts from the room. It is sized to the space between the walls, the drawers are laid out around where the plumbing comes through, and the height is set for the people who use it every morning. In a primary bath with two sinks, it can run the whole wall with a tower of drawers between the basins, so nobody is sharing one cramped drawer.</p>
      {wide('/img/cab-vanity.webp', 'Floating white oak vanity with shaker drawer fronts, brass pulls, an open drawer of walnut organizers and a marble top', 1200, 800, 'A design idea for a floating vanity: shaker drawer fronts and organizers in the top drawer.')}

      <h2>Should your vanity float or stand on the floor?</h2>
      <p>A <strong>floating vanity</strong> mounts to the wall with open floor beneath it. It makes a small bathroom feel larger, because you see the tile run all the way to the wall, and it makes mopping under it easy. A <strong>furniture-style vanity</strong> stands on legs or a base like a piece of furniture, which suits an older house, a powder room with character or a bath where you want the most storage from the floor up.</p>
      <p>Either one can be built in any of our constructions: solid wood, melamine, frameless or face-frame. Your designer brings door samples and finishes to the visit, so you can hold them against your tile and fixtures instead of guessing from a photo.</p>

      <h2>What else can be built around the vanity?</h2>
      <p>A <strong>linen tower</strong> beside or between the sinks keeps towels, spare toiletries and the hair dryer behind a door, and it can share the vanity's finish so the wall reads as one piece. A <strong>medicine cabinet</strong> above the sink can be built to the same style. Inside the vanity, the top drawer is where the daily things go, so we divide it for them; the deeper drawers below take bottles standing up and the cleaning supplies.</p>
      <p>If the same house needs a kitchen or a laundry room, the designer can draw those at the same visit, in matching or contrasting finishes. Our <a {A} href="/custom-kitchen-cabinets-nashville">kitchen cabinets page</a> covers that side.</p>

      <h2>What do we take care of when we replace a vanity?</h2>
      <p>The whole vanity. We measure the bathroom in person and show you the design in 3D, take out the old vanity, build and install the new one with its top and sink, and adjust every door and drawer before we leave. You don't have to find a second company for the top.</p>
      <p>What we don't do is wall repair, painting or electrical work. If taking out the old vanity leaves a patch of bare wall, or you want a light or outlet moved, plan that with your own painter or electrician. Clear out the old vanity's drawers before install day.</p>

      <h2>How long does a custom vanity take, and what sets the price?</h2>
      <p>Building usually takes two to four weeks after you approve the drawings, a little longer in our busiest seasons, and you get the install date in writing. The price follows the width, the construction and finish, the number of drawers and doors, a linen tower or medicine cabinet, and the top. Since no two bathrooms add up the same, the free design visit ends with an exact written price for yours.</p>
      <p>Payment comes in three parts: half at signing, a quarter when the materials are in and the install is scheduled, and the rest on install day. The boxes, doors, drawers, hinges, slides and hardware carry our lifetime warranty, the installation a one-year guarantee, and we are licensed and insured. The <a {A} href="/warranty">warranty page</a> has the details.</p>

      {cta_box('A vanity that fits the room.', 'Measured in your bathroom, drawn in 3D, priced once in writing.', 'Request my free vanity design')}

      <p style="margin-top:1.6rem">We build vanities across <a {A} href="/service-areas">Nashville and Middle Tennessee</a>, including <a {A} href="/custom-closets-gallatin">Gallatin</a>, <a {A} href="/custom-closets-green-hills">Green Hills</a>, <a {A} href="/custom-closets-belle-meade">Belle Meade</a>, <a {A} href="/custom-closets-nolensville">Nolensville</a>, <a {A} href="/custom-closets-spring-hill">Spring Hill</a> and <a {A} href="/custom-closets-lebanon">Lebanon</a>. See <a {A} href="/custom-cabinets-nashville">all our custom cabinets</a>, or {' and '.join(others('/' + V))}.</p>
    </div>
  </div>
</section>
</article>

''' + faq_section('Vanity questions', 'Before your vanity design visit',
    'Short answers on custom vanities: cost, timing, what we handle and how long they last.', [
    ('How much does a custom bathroom vanity cost?',
     '<p>It depends on the width, single or double sink, the construction and finish, how many drawers it has, the top, and anything built alongside it such as a linen tower. Because those vary so much between bathrooms, we price each vanity at a free in-home design and give you one exact figure in writing.</p>'),
    ('How long does it take to replace a bathroom vanity with a custom one?',
     '<p>Most custom vanities take two to four weeks to build after the drawings are approved, longer in our busiest seasons. The swap itself happens on a scheduled install date: the old vanity comes out and the new one goes in with its top and sink.</p>'),
    ('Do I need to hire a plumber to replace my vanity?',
     '<p>You don\'t need to line one up for the vanity itself. Taking out the old vanity and installing the new one with its top and sink is part of our job. If you are also moving the plumbing to a new spot or changing lights or outlets, that is separate work for your own trades.</p>'),
    ('How long should a bathroom vanity last?',
     '<p>Ours are warranted for as long as you own the home. The lifetime warranty covers the cabinet box, doors, drawer boxes and fronts, shelves, hinges, slides and hardware against defects, and our installation is guaranteed for one year. Damage from water left standing or from misuse is not a defect, but we can order matching parts at cost.</p>'),
    ('Is a floating vanity a good idea in a small bathroom?',
     '<p>Often, yes. With the floor showing underneath, a small bathroom looks larger and is easier to clean. The trade is a little less storage than a vanity that reaches the floor, so in a bath that has to hold a lot, a furniture-style vanity or an added linen tower may suit you better.</p>'),
    ('Can a custom vanity match my kitchen cabinets?',
     '<p>Yes. Our own team builds both, so a vanity can share the kitchen\'s door style, finish and hardware, or take a contrasting one. If both rooms are in the plans, the designer can draw them at the same visit and price them together.</p>'),
]) + '\n' + consult('Bathroom Vanity')

V_SVC = service(V, 'Custom Bathroom Vanity Design, Building & Installation',
    'Custom bathroom vanities, linen towers and medicine cabinets, floating or furniture-style, built by our own team in any '
    'construction and installed with the top and sink, designed free in the home across Nashville and Middle Tennessee.',
    'custom bathroom vanity, bathroom vanities Nashville, floating vanity, double vanity, linen tower, medicine cabinet, vanity replacement',
    '/img/custom-bathroom-vanities-og.jpg')


# =====================================================================================
# /custom-built-ins-nashville
# =====================================================================================
B = 'custom-built-ins-nashville'
B_TITLE = 'Custom Built-Ins, Media Walls &amp; Home Offices in Nashville'
B_DESC = ('Built-in storage walls, bookcases, media walls, home office cabinetry, dry bars and dining hutches, built by '
          'our own Nashville team and drawn free in 3D first.')

keith = next(r for r in REVIEWS if r['name'].startswith('Keith'))

b_body = '<article>\n' + phero(
    [('', '/'), HUB, ('Built-Ins', None)],
    'Built-Ins &amp; Home Offices · Middle TN',
    'Custom Built-Ins in Nashville',
    '<strong>Storage walls</strong>, <strong>bookcases</strong>, <strong>media walls</strong>, <strong>home office</strong> '
    'desks and file drawers, <strong>dry bars</strong> and <strong>dining hutches</strong>: cabinetry that runs to the '
    'ceiling and looks as if it came with the house. Built by our own team and drawn in 3D before anything is made.') + f'''

<section class="section section--tight">
  <div class="wrap">
    <div class="prose">

      <p class="proof-chips" style="margin-bottom:1.6rem"><span>Built by our own team</span><span>Drawn in 3D first</span><span>Licensed &amp; insured</span><span>Lifetime warranty</span></p>

      <h2>What can a built-in do that furniture can't?</h2>
      <p>Use the whole wall. A bookcase or a TV stand from a store stops well short of the ceiling and leaves a gap at each side, and those gaps collect dust and cords. A built-in is measured to the room, so it fills the wall corner to corner and floor to ceiling, and the top foot or two, which furniture always wastes, becomes cabinets for the things you reach for a few times a year.</p>
      <p>It also stays put. Nothing tips, nothing slides when the kids climb on it, and because it is painted or finished to go with your trim, it reads as part of the house rather than something you moved in with. That matters most in houses built with too few closets, where one wall of cabinetry can hold what a closet would have.</p>

      <h2>A real built-in: Keith and Irena's office wall</h2>
      <p>Keith and Irena's house in Middle Tennessee was short on closets, so we turned the blank wall of their home office into storage from the floor to the ceiling. The end towers run 22 inches deep, enough for clothes on a rod and bulky things. The middle stays at 14 inches for folded things, bins and files, so the wall doesn't crowd the room, and a row of upper cabinets uses the height. Painted Shaker doors close on soft-close hinges.</p>
      <figure class="fig-real">{img('/img/blog-office-storage-after.webp', 'Finished floor-to-ceiling white Shaker-style storage wall with upper cabinets and soft-close doors in a home office, staged with a desk and seating area', 1194, 896)}<figcaption>Keith and Irena's finished storage wall, a real job we built and installed in their home office.</figcaption></figure>
      <p>The office still works as an office. <a {A} href="/blog/keith-irena-office-storage-wall">Their story</a> has the before and after, and Keith's review reads: <q>{keith['text']}</q></p>

      <h2>What goes into a home office built-in?</h2>
      <p>A desk that is part of the wall, with drawers deep enough for hanging files beside your knees, cabinets for the printer and the paper, and shelving above for the binders and books you actually open. Doors keep the clutter out of the video calls; open shelves keep the things you use in reach. A built-in office can fill a spare bedroom, a corner of the living room or a nook under the stairs, sized to the space you can give it.</p>
      <p>If the room has to do two jobs, like a guest room that doubles as an office, the cabinetry can take the overflow of both. Tell your designer how you work, and the 3D drawing will show where the desk, the files and the storage land before anything is built.</p>
      {wide('/img/cab-office.webp', 'Home office in walnut built-ins with raised-panel doors, brass pulls, floor-to-ceiling bookcases, a desk and a library ladder', 1200, 800, 'A design idea for an office in walnut: a built-in desk with bookcases to the ceiling.')}

      <h2>Can you build a media wall or entertainment center?</h2>
      <p>Yes, the cabinetry for one: a long console with doors to hide the game systems and the remotes, open shelves for books and a few things worth seeing, and closed cabinets above or at the sides. It is designed around the size of your television and where you sit, so the screen lands at a comfortable height.</p>
      <p>We don't do electrical work. If the wall needs a new outlet, wiring run behind it or the TV mounted, that is for your electrician or installer, and your designer will mark where the openings for cords go so they can do their part before or after ours.</p>
      {wide('/img/cab-media.webp', 'Media wall in walnut built-ins with fluted paneled doors, brass pulls, lit display shelves and a recessed television', 1200, 800, 'A design idea for a media wall: fluted doors on a long console with shelves on each side.')}

      <h2>Dry bars, hutches and the rest of the house</h2>
      <p>A <strong>dry bar</strong> fits in a dining room, a basement or the end of a hallway: base cabinets with a counter, glassware shelves above and a space sized for a beverage refrigerator. A <strong>dining hutch</strong> gives a serving counter at waist height with closed storage below and display above. Window seats with drawers, bookcases on either side of a fireplace and a storage wall in a bonus room are built the same way.</p>
      <p>Every built-in is made by our in-house team of cabinet and closet builders in the construction you choose: solid wood, melamine, frameless or face-frame.</p>
      <div class="pair" style="margin:1.4rem 0">
        {fig('/img/cab-bar.webp', 'Butler’s bar in walnut cabinetry with fluted paneled doors, brass pulls, a panel-front beverage fridge and a soapstone counter', 1200, 799, 'A dry bar', 'A design idea: walnut cabinets around a panel-front beverage refrigerator.')}
        {fig('/img/cab-hutch.webp', 'Built-in dining hutch in cream painted cabinetry with solid raised-panel doors, brass latches and a walnut counter', 960, 1201, 'A dining hutch', 'A design idea: a cream hutch with a walnut serving counter.')}
      </div>

      <h2>How long do built-ins take, and what sets the price?</h2>
      <p>Most built-ins take two to four weeks to build after you approve the drawings, longer in our busiest seasons, and you get the install date in writing. The price follows the length and height of the wall, how much of it is doors and drawers rather than open shelving, the construction and finish, and extras such as a desk or a counter. You get an exact written price at the free in-home design.</p>
      <p>Payment is half at signing, a quarter when the materials are in and the install is scheduled, and a quarter on install day. We build on the walls as they are, so clear the wall and do any patching or paint before we arrive. The lifetime warranty covers the cabinetry and its hardware, and we are licensed and insured; the <a {A} href="/warranty">warranty page</a> has the terms.</p>

      {cta_box('Make one wall do more.', 'Built-ins, offices and media walls, drawn free in 3D in your home.', 'Request my free built-in design')}

      <p style="margin-top:1.6rem">We build built-ins across <a {A} href="/service-areas">Nashville and Middle Tennessee</a>, including <a {A} href="/custom-closets-gallatin">Gallatin</a>, <a {A} href="/custom-closets-hendersonville">Hendersonville</a>, <a {A} href="/custom-closets-goodlettsville">Goodlettsville</a>, <a {A} href="/custom-closets-white-house">White House</a>, <a {A} href="/custom-closets-smyrna">Smyrna</a> and <a {A} href="/custom-closets-hermitage">Hermitage</a>. See <a {A} href="/custom-cabinets-nashville">all our custom cabinets</a>, or {' and '.join(others('/' + B))}.</p>
    </div>
  </div>
</section>
</article>

''' + faq_section('Built-in questions', 'Before your built-in design visit',
    'Plain answers on built-ins, media walls and home offices.', [
    ('How much do custom built-ins cost?',
     '<p>It depends on the size of the wall, how much of it is doors and drawers rather than open shelves, the construction and finish, and extras like a desk or a bar counter. A pair of bookcases and a full storage wall are different projects, so we price yours at a free in-home design and give you the exact figure in writing.</p>'),
    ('What depth do built-in cabinets need for hanging clothes versus files?',
     '<p>It depends on what it holds. On Keith and Irena\'s office wall we built the end towers 22 inches deep so clothes hang on a rod, and kept the middle at 14 inches for folded things, bins and files. Mixing depths gives hanging space where you need it without the whole wall pushing into the room.</p>'),
    ('Do you do the wiring or mount the TV on a media wall?',
     '<p>No. We build the cabinetry and leave openings where the cords need to pass, but outlets, wiring and mounting the television are for your electrician or TV installer. Your designer will show you where those openings land so the two jobs fit together.</p>'),
    ('Can you build a home office into a spare bedroom?',
     '<p>Yes. A built-in desk, file drawers and shelving can take one wall of a spare bedroom and leave the rest of the room free, or the cabinetry can be planned so the room still works for guests. We measure the room and draw it in 3D, so you can see how much space the office takes before deciding.</p>'),
    ('Will built-ins match the trim and paint in my house?',
     '<p>That is the aim. Built-ins can be painted to match your trim or finished in a wood grain, with a door style chosen to suit the house, so the cabinetry looks original to it. Your designer brings samples to compare against your trim at the visit.</p>'),
    ('Do you build dry bars with a spot for a wine or beverage refrigerator?',
     '<p>Yes. We size the opening to the refrigerator you choose and build the base cabinets, counter and glassware storage around it. Bring the model\'s measurements to the design visit, or pick one before the drawings are final, so the opening fits it exactly.</p>'),
]) + '\n' + consult('Media / Wall Unit')

B_SVC = service(B, 'Custom Built-In, Media Wall and Home Office Cabinetry',
    'Built-in storage walls, bookcases, media walls and entertainment centers, home office desks and file storage, dry bars '
    'and dining hutches, built by our own team and designed free in the home across Nashville and Middle Tennessee.',
    'custom built-ins, built-in cabinets, media wall, built-in entertainment center, home office built-ins, built-in desk, dry bar cabinets, built-in hutch',
    '/img/custom-built-ins-og.jpg')

build(K, K_TITLE, K_DESC, '/img/custom-kitchen-cabinets-og.jpg', 'Kitchen Cabinets', k_body, K_SVC)
build(V, V_TITLE, V_DESC, '/img/custom-bathroom-vanities-og.jpg', 'Bathroom Vanities', v_body, V_SVC)
build(B, B_TITLE, B_DESC, '/img/custom-built-ins-og.jpg', 'Built-Ins', b_body, B_SVC)

# the title and the form on top (stage7)
import stage7_lead_heroes
for _slug in (K, V, B):
    stage7_lead_heroes.convert(_slug)
