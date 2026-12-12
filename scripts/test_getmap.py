import urllib.request
import xml.etree.ElementTree as ET

url = 'https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&REQUEST=GetCapabilities'
headers = {'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, timeout=15) as res:
    xml_data = res.read()

root = ET.fromstring(xml_data)

for cap in root.iter('Capability'):
    for layer in cap.findall('Layer'):
        print("Root Layer SRS:", [s.text for s in layer.findall('SRS')][:10])

# Now test a GetMap request:
# In WMS 1.1.1: SRS=EPSG:4326 or similar, BBOX=minx,miny,maxx,maxy
test_url = (
    "https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap"
    "&LAYERS=luna_wac_global&STYLES=&SRS=EPSG:4326&BBOX=-180,-90,180,90"
    "&WIDTH=512&HEIGHT=256&FORMAT=image/jpeg"
)

try:
    req = urllib.request.Request(test_url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as res:
        data = res.read()
        print(f"GetMap SUCCESS! Status: {res.status}, Type: {res.headers.get('Content-Type')}, Size: {len(data)}")
        with open('scripts/test_wac_global.jpg', 'wb') as f:
            f.write(data)
except Exception as e:
    print(f"GetMap FAIL: {e}")
