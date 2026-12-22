# Trims Mona Sans to the weights, widths and letters the app uses. Needs: pip install fonttools brotli. Run: python scripts/font.py
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools import subset
f = TTFont("node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-wdth-normal.woff2")
f = instantiateVariableFont(f, {"wght": (400, 400, 800), "wdth": (100, 100, 125)})
o = subset.Options(); o.layout_features = ["kern", "liga", "ccmp", "locl", "mark", "mkmk"]; o.flavor = "woff2"; o.hinting = False
s = subset.Subsetter(o); s.populate(unicodes=[*range(0x20, 0x7F), *range(0xA0, 0x100), 0x2018, 0x2019, 0x201C, 0x201D, 0x2013, 0x2014, 0x2026, 0x2022, 0x20AC, 0x2212]); s.subset(f)
f.flavor = "woff2"; f.save("src/fonts/mona-latin.woff2")
