# Folder suara

Taruh SFX & musik pilihanmu di sini. Claude memakai file di sini dulu; suara sintetis hanya cadangan.

## Aturan nama file
`<jenis>-<keterangan>.mp3` (boleh .wav/.m4a/.ogg/.flac). Huruf kecil, tanpa spasi.

| Jenis | Contoh nama | Dipakai untuk |
|---|---|---|
| `whoosh` | `whoosh-cepat.mp3`, `whoosh-lembut.mp3` | transisi, teks/gambar masuk |
| `swipe` | `swipe-kertas.mp3` | geser cepat |
| `pop` | `pop-lucu.mp3`, `pop-bubble.mp3` | teks/stiker/ikon muncul |
| `click` | `click-mouse.mp3`, `click-ketik.mp3` | tap UI, ketik |
| `ding` | `ding-benar.mp3`, `ding-notif.mp3` | poin penting |
| `kaching` | `kaching-kasir.mp3` | harga, promo, diskon |
| `impact` | `impact-boom.mp3` | hook, reveal |
| `riser` | `riser-tegang.mp3` | sebelum reveal/CTA |
| `ketawa` | `ketawa-penonton.mp3` | video receh |
| `musik` | `musik-santai-ceria.mp3`, `musik-epik.mp3` | musik latar (keterangan = mood) |

Jenis baru bebas dibuat (`fail-`, `tepuk-`, `jangkrik-`...), cukup ikuti pola `jenis-keterangan`.
Punya 2–3 varian per jenis (mis. `pop-lucu`, `pop-kecil`) supaya tidak terdengar monoton.

Sumber gratis: Pixabay Sound Effects, Mixkit, Freesound (filter CC0), YouTube Audio Library.
Cek isi folder: `python skills/suara-gratis/scripts/suara.py daftar`
