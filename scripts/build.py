"""Build the self-contained browser game with the Python standard library."""
import argparse
from base64 import b64encode
import json
from pathlib import Path
import wave

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "src"
ART = ROOT / "assets" / "art"
HUD = ROOT / "assets" / "hud"
MODULES = """
scene sectors compound dressing new_maps horde_gate trauma infected flyer metal
shotgun magazine_arms arsenal controls audio sound voices handling_feedback physics
blastfx impact_fx combat campaign weather horizon ballistic_art interface play
""".split()
TEXTURES = """
sky grass rock ivory steel orange fabric fescue reed shrub pine crag ridge cloud mist
road siding cement tread facadeA facadeB walker runner brute shotsteel shotcloth
wetdetail combustion stationenv0 stationenv1 stationenv2 stationenv3 stationenv4
stationenv5 stationenv6
""".split()
SOUNDS = """
rifleA gatA rifleB gatB sidearm buck marksman heavy launch detonation pump bolt mag
shell rotor breathA breathB throatA throatB farA farB rushA rushB gasp pain fall
brute bellow airCall dive wing metal drumBuck grenadeLaunch antiReport grenadeImpact
""".split()

def read(path):
    return path.read_text(encoding="utf-8")

def data_uri(folder, name):
    for ext, mime in [("webp", "image/webp"), ("jpg", "image/jpeg")]:
        path = folder / f"{name}.{ext}"
        if path.is_file():
            return f"data:{mime};base64," + b64encode(path.read_bytes()).decode("ascii")
    raise FileNotFoundError(folder / name)

def pack_audio():
    clips = {}
    for name in SOUNDS:
        with wave.open(str(ROOT / "assets" / "audio" / f"{name}.wav"), "rb") as sample:
            if (sample.getframerate(), sample.getsampwidth(), sample.getnchannels()) != (32000, 2, 1):
                raise ValueError(f"{name}.wav must use 32 kHz mono 16-bit PCM")
            clips[name] = b64encode(sample.readframes(sample.getnframes())).decode("ascii")
    return json.dumps({"rate": 32000, "clips": clips}, separators=(",", ":"))

def build():
    page = read(SRC / "shell.html")
    vendor = ROOT / "vendor"
    css = "\n".join(read(SRC / name) for name in ("interface.css", "hud.css"))
    runtime = "/*\n" + read(vendor / "THREE-LICENSE.txt") + "*/\n" + read(vendor / "three.js")
    values = {
        "@@INTERFACE_CSS@@": css,
        "@@SOUNDS@@": pack_audio(),
        "@@COVER@@": data_uri(ART, "cover"),
        "@@LIB@@": runtime,
        "@@ART@@": json.dumps({name: data_uri(ART, name) for name in TEXTURES}),
        "@@PROFILES@@": json.dumps([data_uri(HUD, f"hud-gun-{i}") for i in range(9)]),
        "@@SOURCE@@": "\n\n".join(read(SRC / f"{module}.js") for module in MODULES),
    }
    for marker, value in values.items():
        if page.count(marker) != 1:
            raise ValueError(f"Expected one {marker} in src/shell.html")
        page = page.replace(marker, value)
    return page.encode("utf-8")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, nargs="?", default=ROOT / "index.html")
    args = parser.parse_args()
    data = build()
    args.output.write_bytes(data)
    print(f"{args.output.name} · {len(data):,} bytes")
