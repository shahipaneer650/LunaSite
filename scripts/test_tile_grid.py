import urllib.request
import json

base_url = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/'

# Check tile index for row and col
# In Cesium GeographicTilingScheme:
# tileX (col), tileY (row), level
# Let's verify whether TileRow is Y from top (north to south) or TMS bottom (south to north).
# Usually in WMTS: TileRow 0 is the northernmost row (top).
# In Cesium UrlTemplateImageryProvider:
# {z} = level
# {x} = col
# {y} = row (from top, north)
# Let's test level 1 tiles:
headers = {'User-Agent': 'Mozilla/5.0'}
for row in [0, 1]:
    for col in [0, 1, 2, 3]:
        url = f"{base_url}1/{row}/{col}.jpg"
        req = urllib.request.Request(url, headers=headers)
        try:
            with urllib.request.urlopen(req, timeout=5) as res:
                print(f"L1 row={row} col={col} -> status {res.status}, size={len(res.read())}")
        except Exception as e:
            print(f"L1 row={row} col={col} -> {e}")
