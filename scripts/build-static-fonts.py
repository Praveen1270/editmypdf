"""Build regular static font instances from the bundled OFL variable fonts.
Run with Python and fonttools: uv run --with fonttools scripts/build-static-fonts.py
"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
root = Path(__file__).resolve().parents[1] / 'public/fonts/edit-pdf'
for family in ('NotoSans', 'NotoSansDevanagari', 'NotoSansTelugu'):
    font = TTFont(root / f'{family}-Variable.ttf')
    axes = {axis.axisTag: axis.defaultValue for axis in font['fvar'].axes}
    if 'wght' in axes:
        axes['wght'] = 400
    output = instantiateVariableFont(font, axes, inplace=False)
    output.save(root / f'{family}-Regular.ttf')
    print(f'Created {family}-Regular.ttf')
