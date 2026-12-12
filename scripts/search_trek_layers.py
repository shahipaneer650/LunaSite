import urllib.request
import json
import re

# Trek has an API or endpoint for listing layers:
# Let's check trek.nasa.gov layer list or query
urls = [
    'https://trek.nasa.gov/tiles/Moon/EQ/layers.json',
    'https://trek.nasa.gov/moon/api/layers',
    'https://trek.nasa.gov/tiles/apidoc/parameterProfiles/Moon_EQ_Layers.json',
    'https://trek.nasa.gov/tiles/Moon/EQ/WMTSCapabilities.xml'
]

headers = {'User-Agent': 'Mozilla/5.0'}
for u in urls:
    try:
        req = urllib.request.Request(u, headers=headers)
        with urllib.request.urlopen(req, timeout=8) as res:
            content = res.read()
            print(f"FOUND: {u} -> Status {res.status}, Type: {res.headers.get('Content-Type')}, Size: {len(content)}")
            if 'json' in u or 'json' in res.headers.get('Content-Type', ''):
                data = json.loads(content)
                if isinstance(data, list):
                    print("Layer count:", len(data))
                    for item in data[:5]:
                        print("Sample layer:", item)
                elif isinstance(data, dict):
                    print("Keys:", list(data.keys())[:5])
    except Exception as e:
        print(f"FAILED: {u} -> {e}")
