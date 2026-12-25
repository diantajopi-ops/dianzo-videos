---
name: scene-3d-realistis
description: Bikin adegan 3D yang terlihat realistis murni dari kode (Three.js) dan video 9:16 "10 teknik yang kamu lewatkan" — displacement, procedural textures, alpha-cut foliage, instancing, soft shadows, subsurface scattering, planar reflection, animated normals, volumetric fog, emissive + bloom (+ ACES tone mapping). Pakai saat Dianta minta scene/objek 3D yang tidak terlihat "AI slop", video edukasi teknik render, atau template panggung 3D untuk produk/brand.
---

# Scene 3D Realistis (cuma kode)

Template siap render: lembah dengan danau, tebing + air terjun, hutan, padang bunga, kabin, dermaga. Video 46 detik 9:16 yang menyalakan 10 teknik satu per satu.

## Struktur
- `scene/scene.js` — adegan Three.js. `setStep(n)` menyalakan teknik 1..n, `LIGHT` = preset cahaya (`day`, `golden`, `dusk`, `night`).
- `scene/timeline.js` — urutan segmen, teks tiap teknik (`STEPS`), posisi kamera (`CAMS`), durasi.
- `scene/index.html` — overlay teks (progress bar n/10, judul kuning "+", subjudul, light sweep, recap, CTA).
- `render.mjs` — render frame per frame lewat Chromium headless → MP4.
- `audio.py` — musik ambient + whoosh tiap langkah, mix -14 LUFS (pakai skill `suara-gratis`, SFX dari folder `suara/` kalau ada).

## Pakai
```
cd skills/scene-3d-realistis && npm install           # sekali: three.js
node render.mjs --still 1.5,10,30                     # cek frame dulu -> out/still-*.png
node render.mjs                                       # render penuh -> out/video.mp4 (~1.5 dtk/frame tanpa GPU)
python3 audio.py out/video.mp4 -o out/final.mp4       # tambah audio
python3 audio.py out/video.mp4 -o out/final.mp4 --musik ../../suara/musik-santai.mp3
```
Selalu render beberapa still dan lihat dulu sebelum render penuh: komposisi kamera paling sering perlu diatur.

## 10 teknik + istilah untuk prompt
Sebut nama teknik, bukan kata sifat ("realistis", "premium"):
| # | Teknik | Implementasi di template |
|---|---|---|
| 1 | Displacement | tinggi vertex terrain dari ridged fbm noise |
| 2 | Procedural textures | warna dari tinggi + kemiringan (rumput/lumut/batu/salju) + noise texture |
| 3 | Alpha-cut foliage | kartu silang bertekstur daun jarum, `alphaTest` |
| 4 | Instancing | `InstancedMesh`: 3.200 pohon, 30.000 rumput, ratusan bunga |
| 5 | Soft shadows | `PCFSoftShadowMap`, `castShadow`/`receiveShadow` |
| 6 | Subsurface scattering | (palsu) emissive tipis di daun/bunga = cahaya tembus |
| 7 | Planar reflection | `Reflector` |
| 8 | Animated normals | `Water` dengan normal map bergerak + tekstur air terjun scroll |
| 9 | Volumetric fog | `FogExp2` + lapisan kabut + `Sky` golden hour + ACES tone mapping |
| 10 | Emissive + bloom | material emissive + `PointLight` + `UnrealBloomPass` |

## Ganti isi
- **Teks/bahasa/CTA**: `STEPS` di `timeline.js`, `TEXT` & CTA di `index.html`.
- **Kamera**: `CAMS` (posisi awal→akhir, titik lihat awal→akhir). Shot lebar melihat ke `z ≈ -120` supaya gunung masuk frame.
- **Produk/brand**: ganti kabin dengan model sendiri (`GLTFLoader`) dan pertahankan langkah 5–10 (bayangan, refleksi, kabut, bloom) — itu yang paling menaikkan kesan mahal.
- **Durasi**: `T_HOOK`, `T_BASE`, `T_STEP`, `T_OUT`, `T_RECAP`.

## Catatan
- Tanpa GPU, Chromium pakai SwiftShader (software): lambat tapi hasilnya sama. Di komputer dengan GPU jauh lebih cepat.
- Render deterministik: semua animasi dari `t`, jadi frame bisa dirender ulang/terpotong (`--from 10 --to 20`).
- SSS di sini trik emissive, bukan SSS fisik; untuk close-up kulit/lilin pakai `MeshPhysicalMaterial` (`transmission`, `thickness`).
