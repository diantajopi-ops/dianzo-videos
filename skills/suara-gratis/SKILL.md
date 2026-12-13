---
name: suara-gratis
description: Bikin audio video 9:16 (Remotion/Claude) terdengar profesional pakai alat GRATIS — SFX sintetis bebas hak cipta (whoosh, pop, click, ding, impact, riser, swipe), bersihkan VO (denoise, EQ, kompresor), mix VO + musik dengan ducking otomatis, dan normalisasi -14 LUFS untuk IG/TikTok. Pakai saat Dianta minta suara/audio lebih bagus, SFX gratis, musik latar, atau "suaranya pelan/pecah/berisik".
---

# Suara Gratis untuk Video Claude/Remotion

Cuma butuh `ffmpeg` (sudah ada di Remotion/sistem). Tanpa akun, tanpa API key, tanpa internet.
Pasangan skill: `vo-gratis` (bikin VO) → skill ini (rapikan & mix) → render.

## 1. SFX gratis (dibangkitkan dari rumus, aman hak cipta)
```
python scripts/suara.py sfx -o public/sfx            # semua: whoosh pop click ding impact riser swipe
python scripts/suara.py sfx whoosh pop -o public/sfx # pilih sebagian
```
Kapan dipakai:
| SFX | Momen |
|---|---|
| `whoosh` / `swipe` | transisi, teks/gambar masuk geser, whip pan |
| `pop` | teks/stiker/ikon muncul (spring pop) |
| `click` | tap UI, ketik, angka berubah |
| `ding` | poin penting, harga, "✓ benar" |
| `impact` | hook detik pertama, reveal, angka besar |
| `riser` | sebelum reveal/CTA (taruh berakhir tepat di frame reveal) |

Di Remotion, taruh SFX di frame animasinya:
```tsx
<Sequence from={frameMuncul}><Audio src={staticFile('sfx/pop.wav')} volume={0.5} /></Sequence>
```
Aturan: SFX 0.3–0.6 volume, jangan tumpuk >2 SFX di frame yang sama, jangan pasang di setiap kata (capek didengar).

## 2. Bersihkan VO (rekaman HP / edge-tts / ElevenLabs)
```
python scripts/suara.py bersihkan rekaman.m4a -o public/vo/vo1.wav
```
Rantai: highpass 80Hz (buang dengung) → denoise → kurangi "boomy" 250Hz → tambah kejelasan 3.5kHz → kompresor → -16 LUFS.
Bisa juga input video (audionya saja yang diambil).

## 3. Musik latar gratis (unduh manual, cek lisensi)
- **YouTube Audio Library** (studio.youtube.com → Audio library) — pilih yang "No attribution required".
- **Pixabay Music** / **Pixabay Sound Effects** — bebas pakai komersial.
- **Mixkit** (mixkit.co) — musik & SFX gratis.
- **Freesound.org** — filter lisensi **CC0** saja.
Hindari lagu viral berhak cipta di video brand (bisa di-mute IG/TikTok); untuk lagu tren, tambahkan lewat app saat posting.

## 4. Mix + ducking + loudness (langkah terakhir)
```
python scripts/suara.py master public/vo/vo1.wav musik.mp3 -o out/mix.wav
python scripts/suara.py master vo1.wav musik.mp3 --video out/video.mp4 -o out/final.mp4   # ganti audio hasil render
```
- Musik di-loop otomatis, dipotong sepanjang VO, turun sendiri saat ada suara (sidechain ducking).
- `--musik-db` (default -18): naikkan ke -14 kalau musik kurang terasa, turunkan ke -22 kalau VO tertutup.
- Hasil dinormalisasi ke **-14 LUFS, true peak -1.5 dB** (standar IG/TikTok/YouTube — tidak pecah, tidak pelan).
- `--video` MENGGANTI audio video. Kalau VO + SFX sudah ada di render Remotion: render **tanpa musik**, ekstrak audionya (`ffmpeg -i video.mp4 -vn vo_sfx.wav`), lalu `master vo_sfx.wav musik.mp3 --video video.mp4 -o final.mp4`.

## 5. Cek sebelum posting
```
python scripts/suara.py cek out/final.mp4
```
Target: -16 s/d -12 LUFS, true peak ≤ -1 dBTP. Dengar sekali pakai earphone + sekali speaker HP.

## Checklist suara bagus
1. VO jelas & bersih (langkah 2) — paling penting.
2. Musik pelan di bawah VO, naik di bagian tanpa bicara.
3. SFX hanya di momen visual penting.
4. Loudness -14 LUFS.
5. Detik pertama ada suara (impact/VO langsung), jangan hening.

Cek skrip: `python scripts/suara.py selftest`
