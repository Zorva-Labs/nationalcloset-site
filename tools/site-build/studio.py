"""The design studio's calls to action (Michael, 2026-12-31: "make the build your own design 3d
more prominent and more attention. add cta to it all over the site"), and what it is for: people design,
then send the design to a designer ("the main goal is to send it to the designer not download"), so the
copy points at sending, never at saving a PDF.

/planner/ is the free 3D studio. stage4.py calls sweep_studio() after the chrome sweep, and every
piece is written between markers or replaced whole, so the sweep can be re-run:
  * header    a "Design in 3D" button beside Free Design (from 1240px; a top-bar link 1100-1239px)
  * drawer    the first link, highlighted
  * phone bar Call · Design in 3D · Free design
  * footer    first line of the Services column
  * home      the big section above the services, with the finish picker (js/main.js → [data-finish])
  * pages     one band per page, after the article or above the FAQ / form
  * posts     one card in the middle of the article
Left out: /free-design (the paid landing page keeps its one goal and its own text link), and the
band on /privacy and /work-with-us. The free design visit stays the primary button everywhere.
The pictures (img/studio-*.webp) are renders exported from the studio, never generated ones.
"""
import glob, re

SKIP = {'free-design.html'}
NO_BAND = SKIP | {'privacy.html', 'work-with-us.html', 'index.html'}
CUBE = ('<svg class="cube" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5 20.5 7v10L12 21.5 3.5 17V7z"/><path d="M3.5 7 12 11.7 20.5 7M12 11.7v9.8"/></svg>')

def link(cls, place, label): return f'<a class="{cls}" href="/planner/" data-studio="{place}">{label}</a>'

ALT = {
  'closet-white': '3D design of a white L-shaped walk-in closet with drawers, shelves and hanging, drawn in the design studio',
  'closet-oak': '3D design of a natural oak L-shaped walk-in closet drawn in the design studio',
  'closet-sage': '3D design of a sage green L-shaped walk-in closet drawn in the design studio',
  'closet-navy': '3D design of a navy L-shaped walk-in closet drawn in the design studio',
  'closet-walnut': '3D design of a walnut L-shaped walk-in closet drawn in the design studio',
  'pantry': '3D design of a pantry with tall shelves, a wood counter and drawers, drawn in the design studio',
  'kitchen': '3D design of a kitchen with sage green cabinets, a range and a refrigerator, drawn in the design studio',
}
def pic(name, sizes):
    return (f'<img src="/img/studio-{name}-640.webp" srcset="/img/studio-{name}-640.webp 640w, /img/studio-{name}.webp 1200w" '
            f'sizes="{sizes}" alt="{ALT[name]}" width="1200" height="800" loading="lazy" decoding="async" />')

FINISHES = [('white', 'Bright white', '#f1f0ec'), ('oak', 'White oak', '#cfac7c'), ('sage', 'Sage', '#9ba58a'), ('navy', 'Navy', '#2b3c55'), ('walnut', 'Walnut', '#6b3f28')]

def home_section():
    sw = ''.join(f'<button type="button" class="finish" data-finish="{k}" data-alt="{ALT["closet-" + k]}" aria-pressed="{"true" if k == "white" else "false"}">'
                 f'<span class="finish__dot" style="background:{c}"></span>{n}</button>' for k, n, c in FINISHES)
    return f'''<!-- studio -->
<section class="section studio-home" id="design-in-3d">
  <div class="wrap studio-home__grid">
    <div class="studio-home__head">
      <span class="eyebrow">Free 3D design studio</span>
      <h2 class="h2">Build your own closet in&nbsp;3D.</h2>
      <p class="lead">Type in your wall measurements, drop in hanging, shelves and drawers, then look at the room from every side. When you like it, send it to one of our designers. Pantries and kitchens work too.</p>
    </div>
    <div class="studio-home__stage" data-finishes>
      <a class="studio-shot" href="/planner/" data-studio="home-picture" aria-label="Open the 3D design studio">{pic('closet-white', '(min-width: 940px) 640px, 92vw')}<span class="studio-shot__tag">{CUBE} Open the studio</span></a>
      <div class="finishes" role="group" aria-label="Try a finish on this closet"><span class="finishes__label">Try a finish:</span>{sw}</div>
      <p class="studio-home__cap">Drawn in the studio itself. Finishes are a preview, not a sample.</p>
    </div>
    <div class="studio-home__body">
      <ol class="studio-steps"><li><b>Measure</b> your walls, or start from a photo</li><li><b>Add</b> the storage you want</li><li><b>Pick</b> a finish and see it in 3D</li><li><b>Send</b> it to a designer from the last step</li></ol>
      <div class="studio-home__go">{link('btn btn--primary btn--xl', 'home', CUBE + ' Start my 3D design <span class="arr">→</span>')}
      <p class="studio-home__note">Free, with no account to make. Prefer that we draw it? <a href="/#consult">Request a design visit</a>.</p></div>
    </div>
  </div>
</section>
<!-- /studio -->'''

# --- the band: (picture, heading, line, button) by page ------------------------------------------
PANTRY = ('pantry', 'Lay out your pantry in 3D', 'Set the wall sizes, stand up tall shelves, add a counter and drawers, and see whether it all fits. Send it over and a designer will have it before the visit.', 'Design my pantry')
BAND = {
  'custom-closets-nashville': ('closet-oak', 'Build your own closet in 3D', 'Enter your wall lengths, add hanging, shelves and drawers, and turn the room around on screen. Then send it to us and a designer takes it from there.', 'Design my closet'),
  'luxury-closets-nashville': ('closet-walnut', 'See your dressing room in walnut, navy or white', 'Draw the room to your measurements, then switch finishes until one looks like home. Send us the one you settle on.', 'Try the finishes'),
  'custom-pantry-nashville': PANTRY,
  'custom-cabinets-nashville': ('kitchen', 'Arrange your cabinets in 3D', 'Place base cabinets, uppers and appliances on your own walls. The studio flags a door that would hit something, and one button sends the layout to a designer.', 'Design my cabinets'),
  'custom-kitchen-cabinets-nashville': ('kitchen', 'Try your kitchen layout in 3D', 'Move the sink, range and refrigerator along your real wall lengths see what is left for cabinets, and send the layout to a designer.', 'Design my kitchen'),
  'custom-bathroom-vanities-nashville': ('kitchen', 'Sketch your vanity wall in 3D', 'Choose the kitchen and cabinets option, set your wall, drop in a sink base and drawers, and send us the drawing.', 'Design my vanity'),
  'custom-built-ins-nashville': ('kitchen', 'Rough out your built-ins in 3D', 'Start with one wall, line up base cabinets and open uppers, and send it to a designer once the proportions look right.', 'Design my built-ins'),
  'custom-garage-storage-nashville': ('kitchen', 'Plan the cabinet wall before the garage visit', 'Use the cabinets option to line up base, upper and tall cabinets on your longest garage wall, then send us the plan.', 'Design my cabinet wall'),
  'custom-closet-cost-nashville': ('closet-white', 'Draw it first, then get your exact price', 'What goes in the closet sets the price. Work out the hanging, shelves and drawers you want, then send the drawing to a designer.', 'Draw my closet'),
  'gallery': ('closet-sage', 'Seen something you like? Try it in your room', 'Put the same mix of shelves, drawers and hanging on your own walls, look at it in 3D, and send it to a designer.', 'Build my version'),
  'our-work': ('closet-oak', 'Yours could start as a drawing tonight', 'Make a first layout yourself, to your own measurements, and send it to us before we visit.', 'Start my layout'),
  'reviews': ('closet-white', 'Picture your own closet next', 'Give the studio your wall sizes and it draws the closet in 3D while you choose what goes in it. A designer picks it up from there.', 'Design my closet'),
  'about': ('closet-oak', 'Send us your own drawing', 'Sketch the closet you have in mind, send it from the studio, and we will go over it with you at the visit.', 'Draw my idea'),
  'faq': ('closet-navy', 'Can I design my closet myself?', 'Yes. The studio is free, runs in your browser and asks for no account. When it looks right, send it to a designer from the last step.', 'Open the 3D studio'),
  'closet-cases': ('closet-sage', 'Read enough? Try it on your own walls', 'Take an idea from these posts see it in 3D at your measurements, and send it to a designer.', 'Open the 3D studio'),
  'service-areas': ('closet-white', 'Start your design from any town', 'The studio works wherever you are: measure a wall, add storage, and send the 3D layout to a designer.', 'Start my 3D design'),
  'warranty': ('closet-walnut', 'Design the closet the warranty will cover', 'Make a first layout in 3D, then send it to a designer, who checks every measurement.', 'Start my 3D design'),
  'thank-you': ('closet-navy', 'While you wait, try your closet in 3D', 'A rough layout gives your designer a head start. Draw one and send it from the last step.', 'Start my 3D design'),
}
TOWN_LINES = [
  'Measure the walls, choose the storage, and look at the finished room from every side. Then send it to a designer.',
  'Give it your wall lengths and ceiling height, then add shelves, drawers and hanging one section at a time. Send it when it looks right.',
  'Start from a photo or a tape measure and send the 3D layout to a designer.',
  'Swap a hanging section for drawers, change the finish, and send your favorite to a designer.',
]
TOWN_PICS = ['closet-white', 'closet-oak', 'closet-sage', 'closet-navy', 'closet-walnut']

def band_for(slug, page, i):
    if slug in BAND: return BAND[slug]
    if slug.endswith('-alternative'):
        return (TOWN_PICS[i % 5], 'Draw your closet before you compare quotes', 'Work out what you want in 3D, then send it to our designers and compare our plan with the others.', 'Draw my closet')
    m = re.search(r'<h1[^>]*>\s*Custom Closets in ([^<,]+)', page)
    town = m.group(1).strip() if m else ' '.join(w.capitalize() for w in slug.replace('custom-closets-', '').split('-'))
    return (TOWN_PICS[i % 5], f'Design your {town} closet in 3D', TOWN_LINES[i % 4], 'Design my closet')

def band_html(b):
    name, head, line, go = b
    return f'''<!-- studio -->
<section class="section section--tight studio-band" aria-label="Free 3D design studio">
  <div class="wrap"><div class="studio-band__card">
    <a class="studio-shot" href="/planner/" data-studio="band-picture" tabindex="-1" aria-hidden="true">{pic(name, '(min-width: 940px) 520px, 92vw')}</a>
    <div class="studio-band__copy">
      <span class="eyebrow">Free 3D design studio</span>
      <h2 class="h2">{head}</h2>
      <p>{line}</p>
      {link('btn btn--ink', 'band', CUBE + f' {go} <span class="arr">→</span>')}
    </div>
  </div></div>
</section>
<!-- /studio -->'''

def post_card(slug):
    if 'pantry' in slug: name, head = 'pantry', 'Try this on your own pantry'
    elif 'garage' in slug or 'office' in slug: name, head = 'kitchen', 'Line up the cabinets on your own wall'
    elif 'cost' in slug or 'affordable' in slug or 'discount' in slug: name, head = 'closet-white', 'Draw the closet you want priced'
    elif 'reach-in' in slug: name, head = 'closet-sage', 'Test it at your closet’s real width'
    else: name, head = 'closet-oak', 'See it in your own closet'
    return f'''<!-- studio -->
      <aside class="studio-card" aria-label="Free 3D design studio">
        {pic(name, '(min-width: 700px) 240px, 88vw')}
        <div><p class="studio-card__t">{head}</p><p>Build it in 3D with your measurements, then send it to a designer. Free, no account.</p>
        {link('btn btn--ink', 'post', CUBE + ' Design it in 3D <span class="arr">→</span>')}</div>
      </aside>
<!-- /studio -->'''

MARK = re.compile(r'\n?<!-- studio -->.*?<!-- /studio -->\n?', re.S)
OLD_BAND = re.compile(r'\n?<section class="section"><div class="wrap"><h2 class="h2">Try designing your own space</h2>.*?</section>\n?', re.S)

def one(s, pat, rep, path):
    s, n = re.subn(pat, lambda m: rep(m) if callable(rep) else rep, s, count=1, flags=re.S)
    assert n == 1, (path, pat); return s

def chrome(s, path):
    # header: the button, and the top bar's link for the widths where the button does not fit
    s = re.sub(r'\s*<a class="[^"]*" href="/planner/" data-studio="(?:header|topbar|menu|bar|footer)">.*?</a>', '', s, flags=re.S)
    s = one(s, r'<div class="nav__cta">\s*', '<div class="nav__cta">' + link('btn btn--ghost nav__studio', 'header', CUBE + ' Design in 3D') + '\n      ', path)
    s = one(s, r'<div class="nav__top-right">\s*', '<div class="nav__top-right">\n        ' + link('nav__top-studio', 'topbar', CUBE + ' Design in 3D') + '\n        ', path)
    s = one(s, r'<div class="drawer" id="drawer">\s*', '<div class="drawer" id="drawer">\n  ' + link('drawer__studio', 'menu', CUBE + ' <span>Design it yourself in 3D</span> <span class="arr">→</span>') + '\n  ', path)
    s = one(s, r'(<h4>Services</h4>)\s*', lambda m: m.group(1) + '\n          ' + link('footer__studio', 'footer', 'Design it yourself in 3D') + '\n          ', path)
    if 'class="mobicta' in s:
        s = one(s, r'(<div class="mobicta[^"]*">.*?</a>)', lambda m: m.group(1) + '\n  ' + link('studio', 'bar', CUBE + ' Design in 3D'), path)
    return s

def sweep_studio():
    n = 0; towns = 0
    for path in sorted(glob.glob('*.html')) + sorted(glob.glob('blog/*.html')):
        s = o = open(path, encoding='utf-8').read()
        if 'nav__top-msg' not in s or path in SKIP: continue
        s = chrome(OLD_BAND.sub('\n', MARK.sub('\n', s)), path)
        slug = path.split('/')[-1][:-5]
        if path == 'index.html':
            s = one(s, r'\n*(<!-- =+ SERVICES =+ -->)', lambda m: '\n' + home_section() + '\n' + m.group(1), path)
        elif path.startswith('blog/'):
            a = s.index('<div class="prose">'); heads = [m.start() for m in re.finditer(r'[ \t]*<h2\b', s[a:s.index('</article>')])]
            assert len(heads) > 1, path
            at = a + heads[len(heads) // 2]
            s = s[:at].rstrip('\n') + '\n' + post_card(slug) + '\n' + s[at:]
        elif path not in NO_BAND:
            band = band_html(band_for(slug, s, towns)); towns += 1
            for mark in ('</article>', '<section class="section" id="faq">', '<section class="section section--fog" id="consult">', '</main>'):
                if mark in s: break
            i = s.index(mark) + (len(mark) if mark == '</article>' else 0)
            s = s[:i].rstrip('\n') + '\n' + band + '\n' + s[i:].lstrip('\n')
        if s != o: open(path, 'w', encoding='utf-8').write(s); n += 1
    print('studio sweep:', n, 'pages')
