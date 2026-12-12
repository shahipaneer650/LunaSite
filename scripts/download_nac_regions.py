import urllib.request
import os

headers = {'User-Agent': 'Mozilla/5.0'}

# 1. Apollo 11 High Res NAC Mosaic
url_a11 = (
    "https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
    "&LAYERS=luna_apollo_11_high_resolution_nac_mosaic&STYLES=&SRS=EPSG:4326"
    "&BBOX=23.37,0.57,23.57,0.77&WIDTH=1024&HEIGHT=1024&FORMAT=image/png"
)
try:
    print("Downloading Apollo 11 NAC High-Res...")
    req = urllib.request.Request(url_a11, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as res:
        with open('public/textures/apollo11_nac_hires.png', 'wb') as f:
            f.write(res.read())
        print("Saved public/textures/apollo11_nac_hires.png")
except Exception as e:
    print("Apollo 11 error:", e)

# 2. Apollo 17 High Res NAC Mosaic
url_a17 = (
    "https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
    "&LAYERS=luna_apollo_17_high_resolution_nac_mosaic&STYLES=&SRS=EPSG:4326"
    "&BBOX=30.67,20.09,30.87,20.29&WIDTH=1024&HEIGHT=1024&FORMAT=image/png"
)
try:
    print("Downloading Apollo 17 NAC High-Res...")
    req = urllib.request.Request(url_a17, headers=headers)
    with urllib.request.urlopen(req, timeout=30) as res:
        with open('public/textures/apollo17_nac_hires.png', 'wb') as f:
            f.write(res.read())
        print("Saved public/textures/apollo17_nac_hires.png")
except Exception as e:
    print("Apollo 17 error:", e)
