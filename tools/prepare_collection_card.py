"""Assemble the public PNG function with the same fonts, portraits and badges as the course.

Run with fonttools and brotli installed. Output contains no settings or account data.
"""
from pathlib import Path
from base64 import b64encode
from io import BytesIO
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parents[1]
DESIGN = ROOT / 'engine/design'
EDGE = ROOT / 'supabase/functions'
OUT = EDGE / 'collection-card'


def onest(script):
    font = TTFont(DESIGN / f'onest-{script}-wght-normal.woff2', recalcTimestamp=False)
    instantiateVariableFont(font, {'wght': 670}, inplace=True)
    font.flavor = None
    data = BytesIO()
    font.save(data)
    return b64encode(data.getvalue()).decode('ascii')


def prepare():
    # Keep both font subsets in the deployment. resvg cannot read WOFF2.
    fonts = [onest('latin'), onest('cyrillic')]
    license_text = (DESIGN / 'Onest-LICENSE.txt').read_text('utf8')
    (OUT / 'fonts.js').write_text('/*\n' + license_text + '\n*/\nexport const fonts = ' + repr(fonts) + ';\n', 'utf8')
    # The only SVG inputs are the eight bundled portraits. The owner's text is escaped in the template.
    avatar = (DESIGN / 'avatars.js').read_text('utf8')
    avatar = avatar.replace('window.CourseAvatars = Object.freeze({names,icon});', 'return Object.freeze({names,icon});')
    if 'window.' in avatar or 'return Object.freeze({names,icon});' not in avatar:
        raise ValueError('Check the course portrait catalog')
    renderer = (DESIGN / 'collection-card.js').read_text('utf8')
    (OUT / 'art.js').write_text('export const portraits = ' + avatar + '\n' + renderer, 'utf8')
    awards = (EDGE / 'course-sync/awards.js').read_text('utf8')
    (OUT / 'catalog.js').write_text(awards.split('export function awardKey(')[0] + 'export { badgeCodes };\n', 'utf8')


if __name__ == '__main__':
    prepare()
