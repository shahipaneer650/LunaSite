import urllib.request
import os

base_url = 'https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/'
headers = {'User-Agent': 'Mozilla/5.0'}

out_dir = 'public/tiles/wac_base'
os.makedirs(out_dir, exist_ok=True)

# Level 0: 2 cols (0,1), 1 row (0)
for col in [0, 1]:
    tile_dir = os.path.join(out_dir, '0', '0')
    os.makedirs(tile_dir, exist_ok=True)
    out_file = os.path.join(tile_dir, f"{col}.jpg")
    url = f"{base_url}0/0/{col}.jpg"
    req = urllib.request.Request(url, headers=headers)
    with urllib.request.urlopen(req, timeout=10) as res:
        with open(out_file, 'wb') as f:
            f.write(res.read())
    print(f"Downloaded Level 0: col={col}")

# Level 1: 4 cols (0..3), 2 rows (0..1)
for row in [0, 1]:
    tile_dir = os.path.join(out_dir, '1', str(row))
    os.makedirs(tile_dir, exist_ok=True)
    for col in range(4):
        out_file = os.path.join(tile_dir, f"{col}.jpg")
        url = f"{base_url}1/{row}/{col}.jpg"
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req, timeout=10) as res:
            with open(out_file, 'wb') as f:
                f.write(res.read())
        print(f"Downloaded Level 1: row={row}, col={col}")

print("Base tiles successfully downloaded!")
