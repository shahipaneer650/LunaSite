import subprocess
import time
import urllib.request

proc = subprocess.Popen('npx vite preview --port 4173', shell=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
time.sleep(3)

test_paths = [
    '/',
    '/textures/lroc_wac_global.jpg',
    '/textures/apollo11_nac_hires.png',
    '/tiles/wac_base/0/0/0.jpg'
]

success = True
for path in test_paths:
    url = f"http://localhost:4173{path}"
    try:
        with urllib.request.urlopen(url, timeout=3) as res:
            print(f"VERIFIED {path}: Status {res.status}, Size {len(res.read())}")
    except Exception as e:
        print(f"FAILED {path}: {e}")
        success = False

# Kill process tree on Windows
subprocess.run(f"taskkill /F /T /PID {proc.pid}", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

print("Server test complete, success:", success)
