import urllib.request

headers = {'User-Agent': 'Mozilla/5.0'}
# Apollo 11 coordinates: ~23.47° E, 0.67° N
test_url = (
    "https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
    "&LAYERS=luna_apollo_11_high_resolution_nac_mosaic&STYLES=&SRS=EPSG:4326&BBOX=23.37,0.57,23.57,0.77"
    "&WIDTH=512&HEIGHT=512&FORMAT=image/png"
)

try:
    req = urllib.request.Request(test_url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as res:
        data = res.read()
        print(f"Apollo 11 NAC GetMap SUCCESS! Status: {res.status}, Type: {res.headers.get('Content-Type')}, Size: {len(data)}")
        with open('scripts/test_apollo11_nac.png', 'wb') as f:
            f.write(data)
except Exception as e:
    print(f"Apollo 11 NAC GetMap FAIL: {e}")
