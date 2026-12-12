import urllib.request
import xml.etree.ElementTree as ET

url = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/WMTSCapabilities.xml'
headers = {'User-Agent': 'Mozilla/5.0'}
req = urllib.request.Request(url, headers=headers)
with urllib.request.urlopen(req, timeout=10) as res:
    xml_data = res.read().decode('utf-8')

with open('scripts/capabilities.xml', 'w', encoding='utf-8') as f:
    f.write(xml_data)

root = ET.fromstring(xml_data)
print("Root tag:", root.tag)

# Find all namespaces
namespaces = {'wmts': 'http://www.opengis.net/wmts/1.0',
              'ows': 'http://www.opengis.net/ows/1.1'}

for layer in root.iter('{http://www.opengis.net/wmts/1.0}Layer'):
    title = layer.find('{http://www.opengis.net/ows/1.1}Title')
    ident = layer.find('{http://www.opengis.net/ows/1.1}Identifier')
    print("Layer Title:", title.text if title is not None else "")
    print("Layer Identifier:", ident.text if ident is not None else "")
    for res_url in layer.iter('{http://www.opengis.net/wmts/1.0}ResourceURL'):
        print("ResourceURL template:", res_url.attrib)

for tms in root.iter('{http://www.opengis.net/wmts/1.0}TileMatrixSet'):
    ident = tms.find('{http://www.opengis.net/ows/1.1}Identifier')
    crs = tms.find('{http://www.opengis.net/ows/1.1}SupportedCRS')
    print("TileMatrixSet:", ident.text if ident is not None else "", "CRS:", crs.text if crs is not None else "")
    for tm in tms.iter('{http://www.opengis.net/wmts/1.0}TileMatrix'):
        mid = tm.find('{http://www.opengis.net/ows/1.1}Identifier').text
        mw = tm.find('{http://www.opengis.net/wmts/1.0}MatrixWidth').text
        mh = tm.find('{http://www.opengis.net/wmts/1.0}MatrixHeight').text
        tw = tm.find('{http://www.opengis.net/wmts/1.0}TileWidth').text
        th = tm.find('{http://www.opengis.net/wmts/1.0}TileHeight').text
        scale = tm.find('{http://www.opengis.net/wmts/1.0}ScaleDenominator').text
        print(f"Level {mid}: Matrix {mw}x{mh}, TileSize {tw}x{th}, Scale {scale}")
