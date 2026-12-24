"""Fetch the five exact CC0 original JPEG files; reject changed bytes."""
from pathlib import Path
import urllib.request, hashlib
sources = {
"flower2": ("https://upload.wikimedia.org/wikipedia/commons/1/13/Flower_Bed.JPG", "b18ccd9ba01f12a597e35beeae3326848892cdffc7afd296775f940470ec0d3f"),
"street1": ("https://upload.wikimedia.org/wikipedia/commons/4/46/Quaint_City_Streets_%28Unsplash%29.jpg", "69d3ce6a3e954da23687c446292afd9b7f954fbe2f2ef6c89807ccb300718fd0"),
"cup1": ("https://upload.wikimedia.org/wikipedia/commons/b/b1/Urban_Silence_%28Unsplash%29.jpg", "c2616b46bdaf0131f302dc48cb974261629c5ed02f1f33dda609dae1a43c6c9b"),
"dog1": ("https://upload.wikimedia.org/wikipedia/commons/2/23/Blonde_dog_in_grass_%28Unsplash%29.jpg", "a92154b55901061ce480a7551c4eb7b82ca29e6ab8ec8b77b9f07d19e2ae7547"),
"mountain2": ("https://upload.wikimedia.org/wikipedia/commons/6/68/Sunny_Canadian_mountain_ridge_%28Unsplash%29.jpg", "94b7912e80764607a909cb5c212252d7a64996e12c2de38d06d6f3cb63e1dd32"),
}
Path("sources").mkdir(exist_ok=True)
for name, (url, digest) in sources.items():
    path = Path("sources") / (name + ".jpg")
    if path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == digest:
        continue
    req = urllib.request.Request(url, headers={"User-Agent": "VisualAcademyAssetQA/1.0"})
    with urllib.request.urlopen(req, timeout=60) as response:
        data = response.read()
    if hashlib.sha256(data).hexdigest() != digest:
        raise ValueError(f"{name}: source SHA256 mismatch")
    path.write_bytes(data)
    print(f"{name}: verified")
