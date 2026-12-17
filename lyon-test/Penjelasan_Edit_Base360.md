# Penjelasan Edit — Video Base360 (Opsi 2: Edit Seluruh Video)

**Durasi akhir:** 2:51 · **Format:** 1920×1080 (16:9, mengikuti video contoh), 25 fps · **Tool:** transkrip dengan Whisper, potong & olah audio dengan FFmpeg, motion design dengan Remotion (React)

## 1. Struktur cerita
Materi mentahnya sekitar 50 menit: 4 klip kamera 4K plus rekaman audio terpisah. Isinya banyak take yang diulang, obrolan di sela take, dan bagian berbahasa Prancis. Saya memilih take paling bersih untuk tiap kalimat, lalu menyusunnya jadi alur *masalah → solusi → bukti → ajakan*:

| Waktu | Bagian | Isi |
|---|---|---|
| 0:00–0:19 | Hook (on-camera) | "The next billion-dollar short-term rental company will run on AI autopilot." Masalahnya: 5–10 tool → Base360 menggantikan semuanya |
| 0:19–0:43 | Customer service | Tamu jam 2 pagi → AI menjawab dari house manual → semua channel jadi satu inbox → panggilan direkam & ditranskrip |
| 0:43–0:56 | Pre-arrival | Booking engine sendiri, Google/AI answers, pembayaran, verifikasi tamu |
| 0:56–1:11 | Operasional kebersihan | Antrean prioritas yang menyusun ulang dirinya sendiri |
| 1:11–1:45 | AI agents (puncak cerita) | Agen dibuat dari kalimat biasa, lalu ditunjukkan bekerja dari awal sampai akhir: +2 malam terjual |
| 1:45–2:04 | Keuangan | Dari spreadsheet akhir kuartal ke dashboard live + tanya jawab dengan AI |
| 2:04–2:28 | Integrasi Claude | "One more thing" → laporan harga jadi dalam 30 detik → "Just ask." |
| 2:28–2:51 | Migrasi + CTA (on-camera) | Menjawab keberatan "pindah sistem itu ribet", lalu penutup "Stop running your company on six tools" → end card |

Yang sengaja saya potong agar tetap di bawah 3 menit: detail HR, bagian tambahan pre-arrival (extras/check-in page), dan detail maintenance. Fitur-fitur itu masih ada di produk, tapi kalau dimasukkan, perhatian penonton terbagi. Satu bagian saya ambil dari dua take berbeda supaya pengucapannya paling bersih.

## 2. Gaya (meniru video contoh)
- **Pembuka on-camera, lalu motion design dengan voice over.** Pola ini sama dengan video contoh dan sesuai arahan di lokasi syuting ("sekuens pertama video, sisanya motion design"). Raouf muncul lagi di akhir supaya CTA terasa personal.
- **Visual:** latar putih/abu muda, aksen biru royal, tekstur langit biru yang lembut, kartu UI melayang dengan bayangan halus, satu fokus per layar. Angka besar memakai font serif seperti "$20,000,000" di video contoh, sedangkan UI memakai Inter.
- **Caption:** kotak hitam kecil di tengah bawah, per frasa pendek, ditulis ulang manual dari skrip (bukan teks mentah hasil auto-transcribe). Timing tiap frasa disinkronkan ke kata yang diucapkan.
- **Pemotongan:** setiap pergantian ide berarti pergantian visual (rata-rata 3–6 detik per layar). Jump cut di bagian kamera disamarkan dengan *punch-in* zoom yang bergantian.

## 3. Membuat produk yang rumit gampang dipahami
Setiap fitur saya visualisasikan sebagai **contoh konkret**, bukan daftar fitur:
- "AI menjawab tamu" → layar HP jam 2:00, pertanyaan Wi-Fi, dijawab dalam 4 detik.
- "Unified inbox" → logo-logo channel ditarik ke satu inbox.
- "AI agents" → prompt diketik → flow Trigger/Check/Action/Fallback → toggle **Live** → kalender dengan 2 malam kosong → tawaran WhatsApp → telepon AI multi-bahasa → **+€320**.
- "Keuangan live" → spreadsheet buram diganti dashboard dengan angka yang bergulir naik.

Animasi teks dan angka mengikuti kata yang diucapkan (word-level timing), jadi mata dan telinga menerima informasi yang sama di saat yang sama.

## 4. Color grading, audio, musik
- **Grading:** footage kamera direkam dalam profil Log yang datar. Saya beri kurva kontras, saturasi +25%, dan tone sedikit dingin supaya kulit tetap natural dan cocok dengan palet biru-putih motion graphic.
- **Audio:** sumbernya dari kamera dan dari audio recorder (track 2). Semuanya diberi high-pass, noise reduction, dan kompresi, lalu dinormalisasi ke −16 LUFS. Setiap potongan diberi fade 30–50 ms agar sambungannya tidak terdengar.
- **Sound design:** whoosh di setiap transisi, pop/tick/click/ding yang menempel pada setiap elemen UI, dan impact di momen kunci ($1B, "+€320", "Just ask", end card).
- **Musik:** bed ambient-tech 100 BPM. Drum baru masuk setelah hook dan sempat diam sejenak sebelum Raouf kembali ke kamera, untuk memberi aksen.

## 5. Catatan
- Musik dan SFX dibuat sendiri (bebas lisensi). Untuk versi publikasi, musiknya bisa diganti dengan track berlisensi tanpa mengubah timing.
- Logo Base360 di video adalah wordmark sementara karena aset brand tidak disertakan. Data di UI (nama tamu, angka) hanya ilustrasi.
- Skrip di link artifact tidak bisa saya buka, jadi struktur saya susun dari isi rekaman. Raouf membacakan naskah lengkap di rekaman itu, jadi isinya tetap mengikuti skrip.
