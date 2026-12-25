#!/usr/bin/env python3
"""Audio untuk video scene-3d-realistis: musik ambient + whoosh tiap ganti langkah, mix -14 LUFS, lalu gabung ke video.
Pakai: python3 audio.py out/video.mp4 -o out/final.mp4 [--musik musik-santai.mp3]
SFX diambil dari folder suara/ (lewat skill suara-gratis) kalau ada; kalau tidak, pakai SFX sintetis."""
import argparse, json, os, subprocess, sys, tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "suara-gratis", "scripts"))
os.environ.setdefault("SUARA_DIR", os.path.join(HERE, "..", "..", "suara"))  # folder suara/ di root repo
import suara  # noqa: E402  (skill suara-gratis: sfx, master, ff)


def timeline():
    js = "import('./scene/timeline.js').then(m=>console.log(JSON.stringify({d:m.DURATION,s:m.TIMELINE.map(x=>[x.kind,x.start])})))"
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", js], cwd=HERE, capture_output=True, text=True, check=True).stdout)


def musik_ambient(out, dur):
    # Pad Am-F-C-G (tiap 4 detik) + sub lembut; dibangkitkan dari rumus, tanpa file.
    akor = [(220, 261.63, 329.63), (174.61, 220, 261.63), (130.81, 196, 261.63), (196, 246.94, 293.66)]
    terms = []
    for i in range(int(dur // 4) + 1):
        a, b, c = akor[i % 4]; t0 = i * 4
        env = f"(gte(t,{t0})*lt(t,{t0 + 4.6}))*min(1,(t-{t0})/1.2)*min(1,({t0 + 4.6}-t)/1.0)"
        terms.append(f"{env}*(0.07*(sin(2*PI*{a}*t)+sin(2*PI*{b}*t)+sin(2*PI*{c}*t))+0.05*sin(2*PI*{a * 2}*t+sin(2*PI*0.3*t))+0.12*sin(2*PI*{a / 2}*t))")
    expr = "+".join(terms)
    suara.ff("-f", "lavfi", "-i", f"aevalsrc='{expr}':d={dur}:s=48000", "-af", "lowpass=f=3500,aecho=0.8:0.7:180|360:0.25|0.15,afade=t=in:d=1.5,afade=t=out:st=" + str(dur - 2) + ":d=2", "-ac", "2", out)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("video"); p.add_argument("-o", required=True); p.add_argument("--musik", help="file musik sendiri (mis. dari folder suara/)")
    a = p.parse_args()
    tl = timeline(); dur = tl["d"]
    with tempfile.TemporaryDirectory() as d:
        suara.sfx(["whoosh", "riser"], d)
        whoosh = next(os.path.join(d, f) for f in sorted(os.listdir(d)) if f.startswith("whoosh"))
        riser = next(os.path.join(d, f) for f in sorted(os.listdir(d)) if f.startswith("riser"))
        # whoosh di tiap awal langkah & penutup, riser menjelang langkah terakhir
        hits = [(whoosh, s, 0.55) for k, s in tl["s"] if k in ("step", "base", "outro")]
        hits.append((riser, [s for k, s in tl["s"] if k == "step"][-1] - 1.5, 0.35))
        ins, fc = [], []
        for i, (f, t, v) in enumerate(hits):
            ins += ["-i", f]; fc.append(f"[{i}:a]volume={v},adelay={int(max(0, t) * 1000)}:all=1[s{i}]")
        fc.append("".join(f"[s{i}]" for i in range(len(hits))) + f"amix=inputs={len(hits)}:normalize=0,apad=whole_dur={dur}[a]")
        sfx = os.path.join(d, "sfx.wav")
        suara.ff(*ins, "-filter_complex", ";".join(fc), "-map", "[a]", "-t", str(dur), "-ar", "48000", "-ac", "2", sfx)
        musik = a.musik or os.path.join(d, "musik.wav")
        if not a.musik: musik_ambient(musik, dur)
        suara.master(sfx, musik, a.o, musik_db=-4, video=a.video)


if __name__ == "__main__":
    main()
