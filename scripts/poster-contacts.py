"""Rewrite the contact line on the course posters.

Usage: python3 scripts/poster-contacts.py <graphics dir> <email> <phone>
Writes public/img/posters/<slug>.webp and .jpg. The source PNGs carry a
contact line "email | phone" in Barlow Condensed Bold, found by its gold bar.
"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

SRC, EMAIL, PHONE = sys.argv[1:4]
FONT = ImageFont.truetype('node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff', 42)
NAMES = {
    '01 Course range': 'course-range', '02 Drone Intro': 'drone-intro', '03 Film and Media': 'film-and-media',
    '04 Survey Mapping Inspections': 'survey-mapping-inspections', '05 Drone Dock Operations': 'drone-dock-operations',
    '06 Drone Care': 'drone-care-maintenance', '07 Basic or Advanced': 'basic-or-advanced',
}
BG, WHITE, GOLD = (16, 27, 51), (255, 255, 255), (245, 166, 35)

def care_prices(im):
    """Drone Care was 1 day R2,500; it is now Basic 2 days R7,500 / Advanced 5 days (R9,750 then; R14,500 from 2026-12-18).
    Swap its single price box for the two boxes from the Film and Media poster (same prices)."""
    film = Image.open(f'{SRC}/03 Film and Media.png').convert('RGB')
    a = np.array(im)
    a[844:1042, 78:1002] = BG                      # old box (848-1037) and its border
    f = np.array(film)
    a[812:1042, 78:1002] = np.where((np.abs(f[812:1042, 78:1002].astype(int) - BG).sum(axis=2) > 12)[..., None],
                                    f[812:1042, 78:1002], a[812:1042, 78:1002])
    # Eyebrow "ONE-DAY SHORT COURSE" -> "SHORT COURSE", copied from the Film poster.
    def ink(arr):
        r = arr[84:124, 60:700].astype(int)
        return (r[..., 2] > 150) & (np.abs(r - BG).sum(axis=2) > 120)
    old = np.array(Image.fromarray((ink(a) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
    a[84:124, 60:700][old] = BG
    m = np.array(Image.fromarray((ink(f) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))) > 0
    a[84:124, 60:700][m] = f[84:124, 60:700][m]
    return Image.fromarray(a)


def range_prices(im):
    """On the course range poster, give Drone Care the same price line as Drone Dock Operations."""
    a = np.array(im).astype(int)
    def ink(y0, y1):
        r = a[y0:y1, 60:760]
        return (r[..., 2] > 150) & (np.abs(r - BG).sum(axis=2) > 120)
    old = Image.fromarray((ink(936, 972) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))
    a[936:972, 60:760][np.array(old) > 0] = BG
    src = Image.fromarray((ink(824, 860) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))
    m = np.array(src) > 0
    a[936:972, 60:760][m] = a[824:860, 60:760][m]
    return Image.fromarray(a.astype('uint8'))


FIXUPS = {'drone-care-maintenance': care_prices, 'course-range': range_prices}

for name, slug in NAMES.items():
    im = Image.open(f'{SRC}/{name}.png').convert('RGB')
    if slug in FIXUPS:
        im = FIXUPS[slug](im)
    a = np.array(im).astype(int)
    # Find the contact line by its gold divider bar.
    band = a[950:1200, 40:1040]
    gold = (band[..., 0] > 200) & (band[..., 1] > 120) & (band[..., 1] < 200) & (band[..., 2] < 90)
    rows = np.nonzero(gold.any(axis=1))[0]
    # The contact line is the lowest gold run (prices above it can be gold too).
    end = rows.max()
    start = end
    while start - 1 in rows: start -= 1
    y0 = start + 950
    assert end - start in range(28, 38), (name, start, end)
    Y0, Y1 = y0 - 8, y0 + 42
    box = a[Y0:Y1, 40:1040]
    text = (box.min(axis=2) > 150) | ((box[..., 0] > 200) & (box[..., 2] < 90))  # white letters + gold bar, not the blue waves
    mask = Image.fromarray((text * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7))
    m = np.array(mask) > 0
    box[m] = BG
    a[Y0:Y1, 40:1040] = box
    out = Image.fromarray(a.astype('uint8'))
    d = ImageDraw.Draw(out)
    top = y0 + 1 - FONT.getbbox('0')[1]  # line the digits up with the original
    x = 82
    d.text((x, top), EMAIL, font=FONT, fill=WHITE)
    x += FONT.getbbox(EMAIL)[2] + 23
    d.rectangle((x, y0, x + 4, y0 + 32), fill=GOLD)
    d.text((x + 28, top), PHONE, font=FONT, fill=WHITE)
    out.save(f'public/img/posters/{slug}.webp', quality=86, method=6)
    out.save(f'public/img/posters/{slug}.jpg', quality=88, optimize=True, progressive=True)
    print('ok', slug)
