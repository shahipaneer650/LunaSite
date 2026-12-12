import urllib.request

urls = [
    'https://data.lroc.imldi.com/lroc?SERVICE=WMS&REQUEST=GetCapabilities',
    'https://data.lroc.im-ldi.com/lroc?SERVICE=WMS&REQUEST=GetCapabilities',
    'https://webmap.lroc.asu.edu/?BODY=luna&SERVICE=WMS&REQUEST=GetCapabilities',
    'https://webmap.lroc.asu.edu/?BODY=Moon&SERVICE=WMS&REQUEST=GetCapabilities'
]

headers = {'User-Agent': 'Mozilla/5.0'}

for u in urls:
    try:
        req = urllib.request.Request(u, headers=headers)
        with urllib.request.urlopen(req, timeout=8) as res:
            content = res.read()
            print(f"SUCCESS: {u} -> Status {res.status}, Type {res.headers.get('Content-Type')}, Size {len(content)}")
            # print first 500 chars
            print("Preview:", content[:400].decode('utf-8', errors='ignore'))
    except Exception as e:
        print(f"FAILED: {u} -> {e}")
