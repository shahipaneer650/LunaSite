import urllib.request
import os

os.makedirs('public/textures', exist_ok=True)

url = (
    "https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
    "&LAYERS=luna_wac_global&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90"
    "&WIDTH=2048&HEIGHT=1024&FORMAT=image/jpeg"
)

headers = {'User-Agent': 'Mozilla/5.0'}
print("Requesting 2048x1024 LROC WAC global texture from NASA LROC WMS...")
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, timeout=30) as res:
    data = res.read()
    with open('public/textures/lroc_wac_global.jpg', 'wb') as f:
        f.write(data)
    print(f"Saved public/textures/lroc_wac_global.jpg ({len(data)} bytes)")
