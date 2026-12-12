import urllib.request
import json

urls = [
    'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/0/0/0.jpg',
    'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/1/0/0.jpg',
    'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic/1.0.0/default/default028mm/0/0/0.png',
    'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic/1.0.0/default/default028mm/1/0/0.png',
    'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/WMTSCapabilities.xml'
]

headers = {'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'}
for u in urls:
    try:
        req = urllib.request.Request(u, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as res:
            data = res.read()
            print(f"SUCCESS: {u} -> Status: {res.status}, Type: {res.headers.get('Content-Type')}, Size: {len(data)}")
    except Exception as e:
        print(f"FAIL: {u} -> {e}")
