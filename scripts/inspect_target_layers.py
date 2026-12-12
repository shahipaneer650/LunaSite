import urllib.request
import xml.etree.ElementTree as ET

url = 'https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&REQUEST=GetCapabilities'
headers = {'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, timeout=15) as res:
    xml_data = res.read()

root = ET.fromstring(xml_data)

target_layers = ['luna_wac_global', 'luna_apollo_11_high_resolution_nac_mosaic', 'luna_nac_2m_south_pole']

for layer in root.iter('Layer'):
    name = layer.find('Name')
    if name is not None and name.text in target_layers:
        print(f"\n--- LAYER: {name.text} ---")
        title = layer.find('Title')
        print("Title:", title.text if title is not None else "")
        srs_list = [s.text for s in layer.findall('SRS')]
        print("SRS:", srs_list)
        for bbox in layer.findall('BoundingBox'):
            print("BoundingBox:", bbox.attrib)
        for lbox in layer.findall('LatLonBoundingBox'):
            print("LatLonBoundingBox:", lbox.attrib)
