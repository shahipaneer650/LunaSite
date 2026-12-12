import urllib.request

candidates = [
    'LRO_WAC_Mosaic_Global_303ppd_v02',
    'LOLA_GDR_20150922_shade_128ppd',
    'LDEM_64',
    'LDEM_128',
    'LRO_NAC_Apollo11',
    'Apollo11',
    'Apollo_11_LandingSite',
    'Apollo11_LandingSite',
    'LRO_NAC_Tycho',
    'Tycho',
    'LRO_NAC_Shackleton',
    'Shackleton',
    'LRO_WAC_Mosaic_Global_303ppd',
    'LRO_NAC_ROI_Apollo11',
    'LROC_NAC_Apollo11',
    'LROC_NAC_Tycho'
]

headers = {'User-Agent': 'Mozilla/5.0'}

for name in candidates:
    url = f"https://trek.nasa.gov/tiles/Moon/EQ/{name}/1.0.0/WMTSCapabilities.xml"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=4) as res:
            if res.status == 200:
                print(f"FOUND EQ: {name}")
    except Exception:
        pass

for name in ['LRO_WAC_Mosaic_NPole60_100mp', 'LRO_WAC_Mosaic_SPole60_100mp', 'LRO_NAC_Shackleton', 'Shackleton']:
    url = f"https://trek.nasa.gov/tiles/Moon/SP/{name}/1.0.0/WMTSCapabilities.xml"
    req = urllib.request.Request(url, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=4) as res:
            if res.status == 200:
                print(f"FOUND SP: {name}")
    except Exception:
        pass
