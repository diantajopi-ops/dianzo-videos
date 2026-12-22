#!/usr/bin/env python3
"""Suara gratis untuk video 9:16: SFX sintetis, bersihkan VO, mix + ducking + loudness, cek LUFS. Cuma butuh ffmpeg."""
import argparse, os, re, subprocess, sys, tempfile

# Resep SFX dibangkitkan dari rumus, jadi bebas hak cipta dan tidak perlu internet.
SFX = {
    "whoosh": "anoisesrc=d=0.5:c=pink:a=0.8,highpass=f=500,lowpass=f=4000,afade=t=in:d=0.25,afade=t=out:st=0.25:d=0.25",
    "pop": "aevalsrc='0.8*sin(2*PI*(300+900*exp(-30*t))*t)*exp(-35*t)':d=0.15",
    "click": "aevalsrc='0.7*(2*random(0)-1)*exp(-400*t)':d=0.03",
    "ding": "aevalsrc='0.5*sin(2*PI*1320*t)*exp(-4*t)+0.25*sin(2*PI*2640*t)*exp(-7*t)':d=1.2",
    "impact": "aevalsrc='0.9*sin(2*PI*(50+150*exp(-15*t))*t)*exp(-5*t)+0.3*(2*random(0)-1)*exp(-30*t)':d=0.9",
    "riser": "aevalsrc='0.5*t/1.5*sin(2*PI*(200+600*t)*t)+0.2*t/1.5*(2*random(0)-1)':d=1.5,highpass=f=300",
    "swipe": "anoisesrc=d=0.25:c=white:a=0.5,bandpass=f=2500:w=1500,afade=t=in:d=0.05,afade=t=out:st=0.05:d=0.2",
}
VO_CHAIN = ("highpass=f=80,afftdn=nf=-25,"
            "equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3500:t=q:w=1:g=3,"
            "acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,"
            "loudnorm=I=-16:TP=-1.5:LRA=11")


def ff(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-y", *args], capture_output=True, text=True)
    if r.returncode:
        sys.exit("ffmpeg gagal:\n" + r.stderr[-1500:])
    return r.stderr


AUDIO = (".wav", ".mp3", ".m4a", ".ogg", ".flac", ".aac")
# Folder suara milik Dianta: ./suara di proyek, lalu suara/ di folder skill. Nama file: <jenis>-<keterangan>.mp3
LIB = [os.environ.get("SUARA_DIR", "suara"), os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "suara")]


def pustaka(libs=LIB):
    """{jenis: [path, ...]} dari semua file audio di folder suara."""
    out = {}
    for d in libs:
        if os.path.isdir(d):
            for f in sorted(os.listdir(d)):
                if f.lower().endswith(AUDIO):
                    out.setdefault(f.lower().split("-")[0].split(".")[0], []).append(os.path.join(d, f))
    return out


def sfx(names, outdir, libs=LIB):
    os.makedirs(outdir, exist_ok=True)
    lib = pustaka(libs)
    for n in names or sorted(set(SFX) | {j for j in lib if j != "musik"}):
        if n in lib:  # suara asli Dianta menang; semua variannya disalin biar tidak monoton
            for f in lib[n]:
                out = os.path.join(outdir, os.path.splitext(os.path.basename(f))[0] + ".wav")
                ff("-i", f, "-vn", "-ar", "48000", "-ac", "2", out)
                print(out)
        elif n in SFX:
            out = os.path.join(outdir, f"{n}.wav")
            ff("-f", "lavfi", "-i", SFX[n], "-ar", "48000", "-ac", "2", out)
            print(out, "(sintetis — tambahkan file " + n + "-*.mp3 ke folder suara/ biar lebih natural)")
        else:
            sys.exit(f"SFX '{n}' tidak ada. Pilihan: {', '.join(sorted(set(SFX) | set(lib)))}")


def daftar(libs=LIB):
    lib = pustaka(libs)
    if not lib:
        print("Folder suara/ kosong atau tidak ada. Yang tersedia: SFX sintetis", ", ".join(SFX))
    for j, fs in sorted(lib.items()):
        print(f"{j}: " + ", ".join(os.path.basename(f) for f in fs))


def bersihkan(inp, out):
    ff("-i", inp, "-vn", "-af", VO_CHAIN, "-ar", "48000", out)
    print(out)


def master(vo, musik, out, musik_db=-18, lufs=-14, video=None):
    # Ducking pakai sidechain: musik otomatis turun saat ada suara VO.
    fc = (f"[0:a]asplit[v1][v2];[1:a]volume={musik_db}dB[m];"
          f"[m][v1]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[d];"
          f"[v2][d]amix=inputs=2:duration=first:normalize=0,loudnorm=I={lufs}:TP=-1.5:LRA=11[a]")
    args = ["-i", vo, "-stream_loop", "-1", "-i", musik]
    maps = ["-map", "[a]"]
    if video:
        args += ["-i", video]
        maps += ["-map", "2:v", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest"]
    ff(*args, "-filter_complex", fc, *maps, "-ar", "48000", out)
    print(out)


def cek(inp):
    err = ff("-i", inp, "-af", "loudnorm=print_format=summary", "-f", "null", "-")
    i = float(re.search(r"Input Integrated:\s+(-?[\d.]+|-inf)", err).group(1))
    tp = float(re.search(r"Input True Peak:\s+([+-]?[\d.]+|-inf)", err).group(1))
    ok = "OK" if -16 <= i <= -12 and tp <= -1 else "PERLU master"
    print(f"{inp}: {i} LUFS, true peak {tp} dBTP -> {ok} (target IG/TikTok -14 LUFS, peak <= -1)")
    return i


def selftest():
    with tempfile.TemporaryDirectory() as d:
        sfx(None, d)
        vo = os.path.join(d, "vo.wav")
        ff("-f", "lavfi", "-i", "aevalsrc='0.3*sin(2*PI*220*t)*gt(sin(2*PI*2*t),0)':d=6", vo)
        bersihkan(vo, os.path.join(d, "vo_bersih.wav"))
        out = os.path.join(d, "mix.wav")
        master(os.path.join(d, "vo_bersih.wav"), os.path.join(d, "ding.wav"), out)
        assert abs(cek(out) + 14) < 1.5, "loudness hasil master meleset"
        lib = os.path.join(d, "suara"); os.makedirs(lib)
        for f in ("pop-lucu.mp3", "pop-kecil.wav", "musik-santai.mp3"):
            ff("-f", "lavfi", "-i", "sine=d=0.2", os.path.join(lib, f))
        assert set(pustaka([lib])) == {"pop", "musik"}
        o = os.path.join(d, "o"); sfx(["pop", "ding"], o, [lib])
        assert sorted(os.listdir(o)) == ["ding.wav", "pop-kecil.wav", "pop-lucu.wav"], os.listdir(o)
    print("selftest OK")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    s = p.add_subparsers(dest="cmd", required=True)
    a = s.add_parser("sfx", help="SFX .wav: dari folder suara/, cadangan sintetis"); a.add_argument("nama", nargs="*"); a.add_argument("-o", default="public/sfx")
    s.add_parser("daftar", help="lihat isi folder suara/")
    a = s.add_parser("bersihkan", help="denoise + EQ + kompres VO"); a.add_argument("input"); a.add_argument("-o", required=True)
    a = s.add_parser("master", help="mix VO + musik (ducking) + -14 LUFS")
    a.add_argument("vo"); a.add_argument("musik"); a.add_argument("-o", required=True)
    a.add_argument("--musik-db", type=float, default=-18); a.add_argument("--lufs", type=float, default=-14)
    a.add_argument("--video", help="mp4 render Remotion; audionya diganti hasil mix")
    a = s.add_parser("cek", help="ukur LUFS & true peak"); a.add_argument("input", nargs="+")
    s.add_parser("selftest")
    x = p.parse_args()
    if x.cmd == "sfx": sfx(x.nama, x.o)
    elif x.cmd == "daftar": daftar()
    elif x.cmd == "bersihkan": bersihkan(x.input, x.o)
    elif x.cmd == "master": master(x.vo, x.musik, x.o, x.musik_db, x.lufs, x.video)
    elif x.cmd == "cek": [cek(f) for f in x.input]
    else: selftest()
