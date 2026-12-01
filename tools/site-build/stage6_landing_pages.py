"""Two paid-search landing pages with their own lead form (2026-11-30), so the Google Ads groups
"Garage, Laundry & Wardrobes" and "Luxury Closets" land on a page about what they advertise instead of /free-design:

  /custom-garage-storage-nashville   garage cabinets, overhead racks, slatwall and workbenches; laundry rooms,
                                     mudrooms and built-in wardrobes as the second half
  /luxury-closets-nashville          islands, glass fronts, lighting, finishes and hardware, jewelry and valet
                                     drawers, shoe walls

Built with the page factory (chrome.page()) so the header, drawer, footer and mobile bar match the site. The head
is the /custom-pantry-nashville head (the current fonts and the deferred tag loaders), normalized to the shape
chrome.head() rewrites. The form is that page's form, word for word, with the space preselected.
Run once from anywhere: python3 tools/site-build/stage6_landing_pages.py (it ends with stage7's form-on-top hero), then stage4.py (it renders each page's
TL;DR from tldr.json), apply-alt.mjs and build.mjs. After that, edit the two pages in place or re-run this.

Every claim comes from a page or post already on the site:
  garage zones, slatwall, racks, fuel     blog/garage-storage-systems-guide.html (USFA link kept from it)
  garage, laundry and mudroom cabinets    custom-cabinets-nashville.html, index.html (services)
  the built-in wardrobe                   blog/keith-irena-office-storage-wall.html
  islands, glass fronts, lighting,
    finishes, valet rod, shoe walls       blog/walk-in-closet-design-ideas.html, faq.html (lighting, samples)
  floor-based, same panel                 blog/floor-based-closet-systems.html
  14-inch depth and jewelry drawers       blog/closet-shelf-depth-12-vs-14.html
  the Fraleys' walk-in (real photos)      blog/fraley-pantry-master-closet-makeover.html, img/blog-fraley-closet.jpg
  3D, in-person measuring, own crew       about.html, faq.html, blog/see-your-closet-in-3d.html
  timeline, one-day install               faq.html, blog/garage-storage-systems-guide.html
  warranty                                warranty.html, about.html
  price drivers, 50/25/25, walls as-is    custom-closet-cost-nashville.html, custom-cabinets-nashville.html, index.html
No prices, no financing, no self-booking, no Murphy or wall beds, no wall repair or paint.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chrome
from chrome import ROOT, SITE, page, phero, webpage, breadcrumb, faq_item

os.chdir(ROOT)

# ---- the head: the pantry page's, put back into the shape chrome.head() edits ----
_p = open('custom-pantry-nashville.html', encoding='utf-8').read()
_h = _p[:_p.find('<body')]
_h = _h.replace(f'{SITE}/custom-pantry-nashville', f'{SITE}/custom-closets-nashville')
_h = _h.replace('/img/custom-pantry-og.jpg', '/img/hero-closet-og.jpg')
_h = re.sub(r'<meta name="keywords" content="[^"]*" />\n?', '', _h)
chrome.HEAD_SRC = _h

# ---- the form: the pantry page's consult section, the space preselected ----
_m = re.search(r'<section class="section section--fog" id="consult">.*?</section>', _p, re.S)
if _m:
    FORM = _m.group(0)
else:  # since stage7 the pantry page's form sits in its hero; put it back in the bottom-section shape stage7 expects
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
EXT = 'class="inline" target="_blank" rel="noopener"'
EXTRA_CSS = ('.pair--tall img { aspect-ratio: 4/5; }\n'
             '.pair figcaption b { display: block; margin-bottom: .15rem; }\n'
             '.fig-wide img { width: 100%; aspect-ratio: 3/2; object-fit: cover; }')

def img(src, alt, w, h):
    return f'<img src="{src}" alt="{alt}" loading="lazy" width="{w}" height="{h}" />'

def fig(src, alt, w, h, head, text):
    return f'<figure>{img(src, alt, w, h)}<figcaption><b>{head}</b> {text}</figcaption></figure>'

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

def service(slug, name, desc, keywords, image):
    return {"@context": "https://schema.org", "@type": "Service", "@id": f"{SITE}/{slug}#service", "serviceType": name,
            "provider": {"@type": "Organization", "@id": SITE + "/#org", "name": "National Closet Company", "url": SITE + "/"},
            "areaServed": {"@type": "GeoCircle", "geoMidpoint": {"@type": "GeoCoordinates", "latitude": 36.3884, "longitude": -86.4467}, "geoRadius": "144840"},
            "url": f"{SITE}/{slug}", "image": SITE + image, "description": desc, "keywords": keywords}

def build(slug, title, desc, og, crumb, body, svc):
    assert 30 <= len(title.replace('&amp;', '&')) <= 60, (slug, 'title', len(title))
    assert 120 <= len(desc) <= 160, (slug, 'description', len(desc))
    url = f'{SITE}/{slug}'
    wp = webpage(slug, title.replace('&amp;', '&'), desc, og); wp['dateModified'] = '2026-11-30'
    schemas = [svc, breadcrumb([('', SITE + '/'), (crumb, url)]), wp]
    out = page(slug, title, desc, og, body, schemas, extra_css=EXTRA_CSS)
    for p in re.findall(r'<p>(.*?)</p>', body, re.S):
        n = len(re.sub(r'<[^>]+>', '', p).split())
        assert n < 120, (slug, n, p[:80])
    open(f'{slug}.html', 'w', encoding='utf-8').write(out)
    print(f'{slug}.html written ({len(out)//1024} KB)')


# =====================================================================================
# /custom-garage-storage-nashville
# =====================================================================================
G = 'custom-garage-storage-nashville'
G_TITLE = 'Custom Garage Storage in Nashville | Cabinets &amp; Racks'
G_DESC = ('Garage cabinets, overhead racks, slatwall and workbenches, plus laundry rooms, mudrooms and built-in '
          'wardrobes. Free in-home design in Nashville, shown in 3D.')

g_body = '<article>\n' + phero(
    [('', '/'), ('Garage Storage', None)],
    'Garage, Laundry &amp; Wardrobes · Nashville &amp; Middle TN',
    'Custom Garage Storage in Nashville',
    'Get the bins, bikes and tools off the floor and park inside again. We design <strong>garage cabinets</strong>, '
    '<strong>overhead racks</strong>, <strong>slatwall</strong> and a <strong>workbench</strong> around what you own, and do the '
    'same for laundry rooms, mudrooms and built-in wardrobes. Designed free in your home, shown in 3D, installed by our own team.') + f'''

<section class="section section--tight">
  <div class="wrap">
    <div class="prose">

      <p class="proof-chips" style="margin-bottom:1.6rem"><span>Free in-home design</span><span>Shown in 3D first</span><span>Our own installers</span><span>Lifetime warranty</span></p>

      <h2>What goes into a custom garage storage system?</h2>
      <p>Three zones and a work surface. Cabinets run along the floor for the heavy, messy or valuable things that belong behind a door. Slatwall covers the open wall for the rakes, power tools and bikes you reach for every week. Racks hang from the ceiling for the totes you open a few times a year. A workbench countertop ties the cabinet run together and gives you a place to work on projects that isn't the hood of the car.</p>
      <p>How much of each you need depends on who uses the garage. A woodworker, a gardener and a family hauling three kids' sports bags want very different walls, so the design starts from what you actually own, then fits it to your ceiling height and the swing of every door. Our <a {A} href="/blog/garage-storage-systems-guide">guide to planning a garage storage system</a> walks through the three zones one at a time.</p>

      <div class="pair" style="margin:1.4rem 0">
        {fig('/img/insp-garage-2.webp', 'Tall graphite shaker-front garage cabinets with steel pulls, overhead racks of bins and a butcher block workbench', 1024, 1024, 'Cabinets, racks and a bench', 'A design idea in graphite: tall cabinets, a butcher-block workbench and bins overhead.')}
        {fig('/img/insp-garage-4.webp', 'Garage in light oak shaker-front cabinets with steel pulls, wall-hung bicycles, stacked bins and tall closed cabinets', 1024, 1024, 'Bikes on the wall', 'A design idea in light oak, with the bikes hung up and the floor left clear.')}
      </div>

      <h2>Which garage cabinets do you build?</h2>
      <p>Tall cabinets, wall cabinets and workbench bases, each one sized to the wall it stands on instead of chosen from a list of stock widths. The tall ones swallow the long and bulky things. Wall cabinets hang over the workbench and keep small supplies off the counter. The bases under the countertop hold the heaviest things low, where they're easiest to lift. Doors close on soft-close hinges, and the boxes come from the same 3/4-inch furniture board that goes into our closets and pantries.</p>
      <p>One thing a garage cabinet should never hold is fuel. The U.S. Fire Administration's <a {EXT} href="https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/basement-and-garage/">garage fire-safety advice</a> is to keep gasoline, oil, paint, propane and varnish in a shed away from the house, so plan for those to live somewhere else.</p>

      <h2>What belongs on slatwall, and what goes overhead?</h2>
      <p>Anything you grab often goes on the slatwall. Hooks, baskets and brackets slot into the panels, so a rake, a leaf blower or a bike hangs in plain sight, and when your gear changes you move the hooks rather than drilling new holes. That flexibility is the reason to choose slatwall over a row of fixed shelves on a wall you use every day.</p>
      <p>Overhead racks are for what you touch a handful of times a year: holiday decorations, camping gear, luggage and seasonal totes. Up along the ceiling they free the floor without taking a shelf away from the wall below. Where they can go depends on the ceiling height and on the garage door, and we measure both at the design visit.</p>

      <h2>Can the laundry room and mudroom be designed at the same visit?</h2>
      <p>Yes. The designer is already in the house with a tape measure, so a laundry room or a mudroom can go into the same drawing. In a laundry room that tends to mean upper cabinets over the washer and dryer, a counter for folding, a rod for shirts straight out of the dryer and a tall cabinet for the vacuum. A mudroom gets a locker for each person, a bench with a drawer under the seat, hooks low enough for the kids to use and cubbies for shoes.</p>
      <figure class="fig-wide">{img('/img/insp-laundry-2.webp', 'L-shaped laundry and mudroom in sage beaded-inset cabinetry with brass cup pulls, a utility sink and an oak bench', 1024, 1024)}<figcaption>A design idea for a laundry room and mudroom in one: sage cabinetry, a utility sink and an oak bench.</figcaption></figure>
      <p>Both are built in painted or wood-grain finishes with soft-close doors, and both carry the lifetime warranty that covers our closets. If the garage, the laundry room and the mudroom all need work, you get one design, one price and one crew instead of three separate projects. Our <a {A} href="/custom-cabinets-nashville">custom cabinets page</a> shows what else we build beyond closets.</p>

      <h2>Can you build a wardrobe where a room has no closet?</h2>
      <p>Yes. A built-in storage wall turns a spare wall in an office, a bedroom, a hallway or a bonus room into closet space from the floor to the ceiling. For Keith and Irena we built one across their home office. Towers 22 inches deep stand at each end for clothes on a rod. Between them, a 14-inch run holds folded things, bins and files, with upper cabinets across the top, and the Shaker doors close on soft-close hinges, painted to match the trim.</p>
      <p>The whole job, from the empty wall to the finished room, is in <a {A} href="/blog/keith-irena-office-storage-wall">the story of Keith and Irena's office storage wall</a>. A built-in wardrobe is designed and installed the same way as a closet: free design at home, a 3D drawing, one written price and our own installers.</p>

      <h2>How is a garage designed, priced and installed?</h2>
      <p>A designer measures the garage in person and draws it in 3D, so you see the cabinets, slatwall and racks on your own walls before you commit to anything. The price is set by the mix of those pieces and the countertop, and by how much of the garage you build out. A single wall of slatwall is a far smaller job than cabinets down the full length of a bay with a counter on top. Either way, you leave the visit with the exact figure.</p>
      <p>If you go ahead, payment comes in three parts: 50% when you sign, 25% when the install is scheduled and 25% on install day. Most garages are installed by our own crew in about a day, depending on size. We build on the walls as they are, so clear the floor along those walls before we arrive and do any patching or paint ahead of time. See <a {A} href="/custom-closet-cost-nashville">what sets the price of custom storage</a> for the rest.</p>

      {cta_box('Park inside again.', 'Garage cabinets, racks, slatwall and workbenches, designed free in your home.', 'Book my free garage design')}

      <p style="margin-top:1.6rem">We build garage storage, laundry rooms, mudrooms and built-in wardrobes across <a {A} href="/service-areas">Nashville and Middle Tennessee</a>, including <a {A} href="/custom-closets-gallatin">Gallatin</a>, <a {A} href="/custom-closets-hendersonville">Hendersonville</a>, <a {A} href="/custom-closets-mt-juliet">Mt. Juliet</a>, <a {A} href="/custom-closets-lebanon">Lebanon</a>, <a {A} href="/custom-closets-spring-hill">Spring Hill</a> and <a {A} href="/custom-closets-murfreesboro">Murfreesboro</a>.</p>
    </div>
  </div>
</section>
</article>

''' + faq_section('Garage questions', 'Before you book a garage design',
    'Short answers on garage cabinets, racks, the warranty and what install day asks of you.', [
    ('How much do custom garage cabinets cost?',
     '<p>It depends on how many cabinets the wall needs, whether a workbench countertop runs over them, and what else goes in with them, such as slatwall and overhead racks. A few cabinets and a single wall of slatwall price very differently from a fully built-out garage, so we don\'t quote from a range. You get an exact, written price at the free in-home design, with no obligation to go ahead.</p>'),
    ('Can I keep gasoline or paint in my garage cabinets?',
     '<p>It isn\'t a good idea. The U.S. Fire Administration advises keeping gasoline, oil, paint, propane and varnish in a shed away from the house, and keeping anything that burns on shelves well away from appliances. Garage cabinets are best for tools, sports gear, car supplies and everything else that isn\'t fuel.</p>'),
    ('Do overhead racks work with any garage ceiling?',
     '<p>That depends on two things in your garage: how high the ceiling is, and where the garage door travels when it opens. Your designer measures both at the visit and places the racks where they clear the door and still leave room below. If a ceiling won\'t take them, the design moves that storage to tall cabinets or the slatwall instead.</p>'),
    ('Does the lifetime warranty cover garage cabinets?',
     '<p>Yes. The components of every system we install, including the hinges and drawer slides, are covered for as long as you own the home, and the installation itself carries a one-year guarantee. Like any warranty it excludes damage from water or fire and from overloading. The <a class="inline" href="/warranty">warranty page</a> has the full terms.</p>'),
    ('Do I need to empty the garage before install day?',
     '<p>Clear the floor and the walls where the new storage goes, and take down any old shelving there. The rest of the garage can stay as it is. We install on the existing walls, so any patching or painting should be finished before the crew arrives.</p>'),
    ('Can you build a mudroom or laundry room without doing the garage?',
     '<p>Yes. A mudroom with lockers and a bench, or a laundry room with upper cabinets and a folding counter, can be designed and installed as a project on its own. It gets the same free in-home design, the same 3D drawing and the same installers as a full garage.</p>'),
]) + '\n' + consult('Garage Storage')

G_SVC = service(G, 'Custom Garage Storage, Laundry Room, Mudroom and Built-In Wardrobe Design & Installation',
    'Garage cabinets, workbenches, slatwall and overhead racks, plus laundry room and mudroom cabinetry and built-in '
    'wardrobes, designed free in the home and installed by our own team across Nashville and Middle Tennessee.',
    'garage storage, garage cabinets, overhead garage racks, slatwall, garage workbench, laundry room cabinets, mudroom lockers, built-in wardrobe',
    '/img/custom-garage-storage-og.jpg')


# =====================================================================================
# /luxury-closets-nashville
# =====================================================================================
L = 'luxury-closets-nashville'
L_TITLE = 'Luxury Walk-In Closets in Nashville | Islands &amp; Lighting'
L_DESC = ('Luxury walk-in closets in Nashville with islands, glass fronts, LED lighting, wood-grain finishes, '
          'jewelry drawers and shoe walls. Free in-home 3D design.')

l_body = '<article>\n' + phero(
    [('', '/'), ('Luxury Closets', None)],
    'Luxury Closets · Nashville &amp; Middle TN',
    'Luxury Walk-In Closets in Nashville',
    'An <strong>island with drawers</strong>, <strong>glass-front doors</strong>, layered <strong>lighting</strong>, '
    '<strong>wood-grain finishes</strong>, brass or bronze pulls and a wall for every pair of shoes. We design your walk-in '
    'in your home, show it to you in 3D, and our own crew installs it.') + f'''

<section class="section section--tight">
  <div class="wrap">
    <div class="prose">

      <p class="proof-chips" style="margin-bottom:1.6rem"><span>3/4-inch furniture board</span><span>Soft-close throughout</span><span>Free in-home 3D design</span><span>Lifetime warranty</span></p>

      <h2>What turns a walk-in into a luxury closet?</h2>
      <p>The build first, then the details. Our most luxurious closets are floor-based: every tower stands on the floor and is fixed to the wall, which is what lets a room carry heavy drawer banks, towers that run to the ceiling and an island in the middle. The panels are the same thermally fused melamine over engineered wood that goes into every system we make. A luxury closet doesn't get a better box. What changes is the design, how much cabinetry the room holds, and the finishes and fittings you choose.</p>
      <p>Before any of that, the room has to work. Hanging is sorted by length into double-hang and long-hang, drawers take over the dresser's job, shoes sit where you can see them and shelving runs to the ceiling. With those in place, the extras read as luxury. Without them, an island is furniture in a cramped room. The <a {A} href="/blog/floor-based-closet-systems">floor-based closet systems guide</a> explains how the towers are built.</p>

      <h2>Should your walk-in have an island?</h2>
      <p>If the room is big enough, yes. An island gives you a folding surface on top and drawers below it, and those drawers are where watches, belts and folded denim end up. Top it with stone or butcher block and it becomes the first thing you notice when the door opens. It also changes how the room feels: you're standing in a dressing room instead of walking down an aisle of rods.</p>
      <p>The limit is floor space. You need to be able to walk around an island on every side, so in a narrow walk-in another bank of drawers on the wall may serve you better. The 3D drawing makes the difference easy to judge before anything is built, which is a better time to find out than install day.</p>

      <h2>Where do glass-front doors and lighting belong?</h2>
      <p>Glass belongs on the few things you want to look at. Glass- or acrylic-front doors and drawers keep handbags, sweaters and jewelry on view and the dust off them. Put everything behind glass and the room starts to feel like a shop, so keep the everyday things in closed drawers and use open shelves to show a few pieces and break up a long run of cabinetry.</p>
      <p>Lighting works best in layers, because a single ceiling fixture throws your own shadow over whatever you're reaching for. Recessed lights overhead, LED strips under the shelves and puck lights inside the glass-front cabinets each take a share of the work. We build in shelf, rod and cabinet lighting, and in walk-ins it is one of the upgrades people ask about most.</p>

      <h2>Which finishes and hardware can you choose?</h2>
      <p>Classic white, wood grains and premium finishes, with pulls in brass, black, nickel or bronze. White keeps a closet bright. Warm wood grains and soft greiges hold their looks for years without dating the room. Hardware is the place to be bold, since pulls are the easiest part of a closet to swap later. Your designer brings finish, color and hardware samples to the visit so you can judge them in your own light, because a finish on a screen rarely matches the same finish beside your trim.</p>
      <div class="pair" style="margin:1.4rem 0">
        {fig('/img/insp-closet-2.webp', 'Walnut walk-in closet with a full wall of angled shoe shelves, double-hang rods and antique brass bar pulls', 1024, 1024, 'Walnut and antique brass', 'A design idea: a wood-grain walk-in with angled shoe shelves and brass bar pulls.')}
        {fig('/img/insp-walkin-7.webp', 'U-shaped white oak walk-in closet with beaded inset fronts, satin brass pulls, folded knits, shirts and handbags', 1024, 1024, 'White oak and satin brass', 'A design idea: a U-shaped walk-in with inset fronts and room for handbags.')}
      </div>

      <h2>Where do jewelry, tomorrow's outfit and the shoes go?</h2>
      <p>Jewelry gets a drawer of its own, lined and divided so nothing tangles. It is one reason we build cabinets 14 inches deep as standard: drawer boxes and accessory inserts are made for a 14-inch cabinet, and a lined jewelry drawer squeezed into a 12-inch system loses a whole row. A pull-out valet rod holds tomorrow's outfit or the dry cleaning on its way out, then slides back out of sight. The <a {A} href="/blog/closet-shelf-depth-12-vs-14">12-inch vs. 14-inch depth guide</a> covers the rest.</p>
      <p>Shoes go on a wall you can read at a glance, either a full wall or a narrow column, with the shelf heights set for what you own, because boots, heels and sneakers need different clearances. The Fraleys' master walk-in in Middle Tennessee, below, went from crowded wire rods to double-hang, a drawer tower and a full shoe wall. <a {A} href="/blog/fraley-pantry-master-closet-makeover">Their before-and-after</a> shows where it started.</p>
      <div class="pair pair--tall" style="margin:1.4rem 0">
        {fig('/img/fraley-walk-in-drawer-tower.webp', "The Fraleys' walk-in closet: a white drawer tower with open shelves above, between double-hang rods of shirts", 800, 1000, 'A drawer tower in the middle', "Five drawers and open shelves between two double-hang sections, in the Fraleys' walk-in.")}
        {fig('/img/fraley-walk-in-shoe-wall.webp', "The Fraleys' walk-in closet: a floor-to-ceiling white shoe wall beside double-hang sections of clothes", 800, 1000, 'A full shoe wall', 'Shoe shelves from the floor to the ceiling, beside more double-hang, in the same closet.')}
      </div>

      <h2>Why is your closet drawn in 3D first?</h2>
      <p>Because a luxury closet means a lot of choices, and they're easier to make looking at your own room than at a catalog. A designer measures the walls in person, never over a video call, and builds a photorealistic 3D design to those measurements. You can see where the island lands, how the lit shelves look against the finish you picked, and whether the shoe wall leaves room to turn around. Then you get the exact price, option by option, before you decide anything. <a {A} href="/blog/see-your-closet-in-3d">How the 3D design works</a> walks through the visit.</p>

      <h2>What sets the price of a luxury walk-in?</h2>
      <p>Its size, and how much of it is drawers, shoe storage and island rather than hanging and open shelves. After that, the finish, the lighting and accessories such as jewelry drawers, valet rods and specialty inserts each add to the total. A walk-in with double-hang and shelving and a dressing room with an island and lit glass fronts are different projects, which is why we don't publish a number.</p>
      <p>You get one exact, written price at the free in-home design, and it doesn't creep up afterward. If you go ahead, it's paid in three parts: half when you sign, a quarter when the install is scheduled and the last quarter on install day. The <a {A} href="/custom-closet-cost-nashville">custom closet cost guide</a> goes through each thing that moves the price.</p>

      <h2>Who installs it, and how long does the warranty last?</h2>
      <p>Our own installers, never subcontractors. The team that measured the room has the system manufactured to the half inch and stands it up on install day. From the design visit to installation usually takes three to six weeks, most of it manufacturing, and a standard closet is usually installed in a single day. The components, soft-close hinges and drawer slides included, carry a lifetime warranty for as long as you own the home, and the workmanship has a one-year guarantee.</p>
      <p>One thing to plan for: we install on the walls as they are. You empty the closet and take out the old shelving, and any patching or paint is done before we arrive. The <a {A} href="/warranty">warranty page</a> has the details.</p>

      {cta_box('See your walk-in before it is built.', 'Islands, glass fronts, lighting and finishes, drawn in 3D at a free design visit.', 'Book my free closet design')}

      <p style="margin-top:1.6rem">We design luxury walk-in closets across <a {A} href="/service-areas">Nashville and Middle Tennessee</a>, including <a {A} href="/custom-closets-brentwood">Brentwood</a>, <a {A} href="/custom-closets-franklin">Franklin</a>, <a {A} href="/custom-closets-belle-meade">Belle Meade</a>, <a {A} href="/custom-closets-green-hills">Green Hills</a>, <a {A} href="/custom-closets-nolensville">Nolensville</a> and <a {A} href="/custom-closets-hendersonville">Hendersonville</a>. For more layouts, browse the <a {A} href="/gallery">gallery</a>.</p>
    </div>
  </div>
</section>
</article>

''' + faq_section('Luxury closet questions', 'Before you book a walk-in design',
    'Straight answers on islands, glass, lighting, jewelry drawers and timing.', [
    ('How much does a luxury walk-in closet cost?',
     '<p>There isn\'t one figure, because the price follows the room: its size, how much of it is drawers, shoe storage and an island, the finish, and extras like lighting and jewelry drawers. We price each closet option by option at a free in-home design, so you can see what each choice adds and keep or drop it before you sign.</p>'),
    ('How much floor space does a closet island need?',
     '<p>Enough to walk all the way around it comfortably while drawers are open. That rules an island out of many narrow walk-ins, where an extra drawer bank on the wall gives you the same storage without blocking the aisle. Your designer measures the room and shows both options in 3D, so you can see the clearance before deciding.</p>'),
    ('Is a luxury closet made from better material than a standard one?',
     '<p>No. Every system we build uses the same thermally fused melamine over engineered wood, in 3/4-inch furniture board. A luxury closet costs more because it holds more cabinetry, usually stands on the floor as a floor-based system, and carries upgrades such as islands, glass fronts, lighting and premium finishes.</p>'),
    ('What lighting goes in a luxury walk-in?',
     '<p>Layers of LED: recessed lights in the ceiling, strips under the shelves and along the rods, and puck lights inside any glass-front cabinets. Together they light the clothes rather than the top of your head. Your designer plans the lighting with the cabinetry, so the fixtures are part of the build rather than added afterward.</p>'),
    ('Will jewelry drawers fit in my closet?',
     '<p>In a closet built 14 inches deep, yes, because that is the depth jewelry drawers and divided accessory inserts are made for. We build to that depth as standard and drop to 12 inches only where a shallow reach-in, a door swing or a tight walkway needs it.</p>'),
    ('Should every door in a walk-in be glass?',
     '<p>Usually not. Glass fronts work best on a few cabinets that hold things worth seeing, such as handbags, sweaters or jewelry, ideally with a puck light inside. Closed drawers and doors keep the everyday things out of sight, and that mix is what stops the room from looking like a display case.</p>'),
    ('How long does a luxury walk-in take from design to install?',
     '<p>Usually three to six weeks from the design visit, most of it in manufacturing, which takes two to four weeks. Install day is scheduled once the system is ready, and you get the date ahead of time so the closet can be emptied first.</p>'),
]) + '\n' + consult('Walk-In Closet')

L_SVC = service(L, 'Luxury Walk-In Closet Design & Installation',
    'Luxury walk-in closets with islands, glass-front doors, layered LED lighting, wood-grain and premium finishes, '
    'jewelry and valet drawers and shoe walls, designed free in the home and installed by our own team across Nashville and Middle Tennessee.',
    'luxury closets, luxury walk-in closet, closet island, glass-front closet doors, closet lighting, jewelry drawers, shoe wall, custom walk-in closet Nashville',
    '/img/luxury-closets-og.jpg')

build(G, G_TITLE, G_DESC, '/img/custom-garage-storage-og.jpg', 'Garage Storage', g_body, G_SVC)
build(L, L_TITLE, L_DESC, '/img/luxury-closets-og.jpg', 'Luxury Closets', l_body, L_SVC)

# the title and the form on top (stage7)
import stage7_lead_heroes
for _slug in (G, L):
    stage7_lead_heroes.convert(_slug)
