"""The ad landing pages open with the title and the short lead form (2026-11-30, Michael: "the landing pages should
have a better design, a title and a short lead form at the top. Then info").

The five pages an ad group lands on that had a text-only hero and the form at the bottom:
  /luxury-closets-nashville  /custom-closet-cost-nashville  /custom-pantry-nashville
  /custom-garage-storage-nashville  /custom-cabinets-nashville
(/free-design, the sixth, already opens with its form.)

Each page's `.phero` becomes a two-part hero: the crumbs, eyebrow, title (and the cost guide's byline) with the form
card beside them on a wide screen; on a phone the order is title, form, then the intro paragraph, so the form is on the
first screen. The form is the page's own (`id="consult"`, its space preselected, the same field ids), moved, not copied:
the bottom form section becomes a one-line band that links back up to it, so a page never carries two forms.

The section keeps `class="phero"` and the title stays inside it, so stage4's byline and TL;DR sweeps still find them.
Idempotent: a page that already has `.phero-lp` is skipped. stage6 calls `convert()` after it writes its two pages.
Run: python3 tools/site-build/stage7_lead_heroes.py, then stage4.py, apply-alt.mjs and build.mjs.
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from chrome import ROOT

PAGES = ['luxury-closets-nashville', 'custom-closet-cost-nashville', 'custom-pantry-nashville',
         'custom-garage-storage-nashville', 'custom-cabinets-nashville']

TRUST = ('<p class="phero-lp__trust"><a href="/reviews"><span class="stars" aria-hidden="true">★★★★★</span> '
         '<b>5.0 on Google</b></a><span>Free in-home 3D design</span><span>Based in Gallatin, TN</span></p>')

BAND = '''<section class="section section--fog section--tight lp-again">
  <div class="wrap lp-again__row">
    <p class="lp-again__text">Your free in-home design is one short form away.</p>
    <a class="btn btn--primary" href="#consult">Back to the form <span class="arr">↑</span></a>
  </div>
</section>'''


def convert(slug):
    path = os.path.join(ROOT, slug + '.html')
    s = open(path, encoding='utf-8').read()
    if 'phero-lp' in s:
        print(f'{slug}: already converted'); return False

    hero = re.search(r'<section class="phero">\n  <div class="wrap">\n(.*?)\n  </div>\n</section>', s, re.S)
    assert hero, slug
    inner = hero.group(1)
    lead = re.search(r'\s*<p class="lead">.*?</p>', inner, re.S)
    assert lead, slug
    head = inner[:lead.start()] + inner[lead.end():]
    head = head.replace('<h1 style="margin-top:1rem">', '<h1>')
    head = '\n'.join('  ' + ln if ln.strip() else ln for ln in head.strip('\n').split('\n'))

    form_sec = re.search(r'\n<section class="section section--fog" id="consult">\n  <div class="wrap">\n'
                         r'    <div class="form-card"[^>]*>\n(.*?)\n    </div>\n  </div>\n</section>', s, re.S)
    assert form_sec, slug
    card = form_sec.group(1)
    assert card.count('<form data-lead') == 1, slug
    # the form's title is a labeled paragraph, not an h2: the TL;DR has to be the first thing under the page title
    card, n = re.subn(r'<h2 class="h3"( style="[^"]*")?>(.*?)</h2>',
                      r'<p class="h3 form-card__title" id="consult-title"\1>\2</p>', card, count=1)
    assert n == 1, slug
    card = card.replace('<form data-lead>', '<form data-lead aria-labelledby="consult-title">', 1)
    card, n = re.subn(r'<h3 class="h3">(.*?)</h3>', r'<p class="h3 form-success__title">\1</p>', card, count=1)
    assert n == 1, slug

    new_hero = f'''<section class="phero">
  <div class="wrap">
    <div class="phero-lp">
      <div class="phero-lp__head">
{head}
      </div>
      <div class="phero-lp__form" id="consult"><div class="form-card">
{card}
      </div></div>
      <div class="phero-lp__copy">
        {lead.group(0).strip()}
        {TRUST}
      </div>
    </div>
  </div>
</section>'''
    s = s[:hero.start()] + new_hero + s[hero.end():]
    s = s.replace(form_sec.group(0), '\n' + BAND, 1)
    assert s.count('id="consult"') == 1 and s.count('<form data-lead') == 1, slug
    open(path, 'w', encoding='utf-8').write(s)
    print(f'{slug}: form moved to the top')
    return True


if __name__ == '__main__':
    for p in (sys.argv[1:] or PAGES):
        convert(p)
