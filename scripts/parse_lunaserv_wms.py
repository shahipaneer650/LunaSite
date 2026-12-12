import urllib.request
import xml.etree.ElementTree as ET

url = 'https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&REQUEST=GetCapabilities'
headers = {'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, timeout=15) as res:
    xml_data = res.read()

root = ET.fromstring(xml_data)

print("Root:", root.tag, root.attrib)

# Extract GetMap formats
formats = []
for f in root.iter('Format'):
    formats.append(f.text)
print("Formats:", list(set(formats))[:10])

# Extract layers
layers = []
for layer in root.iter('Layer'):
    name = layer.find('Name')
    title = layer.find('Title')
    srs = [s.text for s in layer.findall('SRS')]
    if name is not None and name.text:
        layers.append((name.text, title.text if title is not None else '', srs))

print(f"Total layers: {len(layers)}")
print("\nSample layers (first 25):")
for name, title, srs in layers[:25]:
    print(f"  {name} : {title} | SRS: {srs[:3]}")

# Filter for WAC and NAC
print("\nWAC layers:")
for name, title, srs in layers:
    if 'wac' in name.lower() or 'wac' in title.lower():
        print(f"  {name} : {title}")

print("\nNAC layers:")
for name, title, srs in layers:
    if 'nac' in name.lower() or 'nac' in title.lower():
        print(f"  {name} : {title}")
