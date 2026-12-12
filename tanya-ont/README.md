# Tanya ONT & RTWH Monitoring (prototype)

Prototype inovasi untuk **Replacement ONT**: menu baru **RTWH Monitoring** di Tactical Pro dan chatbot **Tanya ONT** (maskot Robo WiFi).

> Ini **simulasi**. Data gudang (RTWH) adalah data contoh, dan fitur upload hanya tersimpan di browser yang membuka halamannya.

## Isi

| Fitur | Keterangan |
|---|---|
| RTWH Monitoring | Tabel ONT Old per REG yang bisa diklik sampai witel → service area → STO: jumlah replace, SN Old terdeteksi, sudah/belum RTWH, umur 0–3 / 4–7 / >7 hari, % RTWH |
| Filter | Tanggal, area, REG, witel, service area, STO, status RTWH |
| Upload data RTWH | Untuk Mas Adil: Template RTWH → isi → Upload (.xlsx/.csv) → cek kecocokan SN Old → simpan. Dashboard dan bot langsung pakai data baru |
| Kirim ke Telegram | Pratinjau pesan ringkasan RTWH (simulasi, tinggal salin) |
| Top NIK belum RTWH | 10 NIK dengan ONT Old belum kembali terbanyak |
| Daftar tiket | Cari NIK / no inet / SN Old / STO, Download XLSX |
| Tanya ONT | Chatbot dengan menu 1–7 dan bisa diketik bebas |

### Menu Tanya ONT
1. **Cek pembayaran per NIK**: total WO, dibayar per kloter/batch, menunggu diajukan, belum valid + alasannya (SN New, SN Old, tiket kosong), tiket koreksi, status non-freelance, ringkasan ONT Old
2. **Cek status no inet**
3. **Pencapaian & pembayaran per wilayah** (area / regional / witel / service area / STO) + penjelasan otomatis "kenapa segitu"
4. **Wilayah dengan pembayaran terendah**
5. **Produktivitas teknisi / wilayah**, bisa pakai tanggal (`16953989 15-30 nov`)
6. **Cek RTWH (ONT Old)** per NIK atau wilayah
7. **Aturan bayar & tiket koreksi**

Contoh ketik bebas: `nik 16953989 knp blm dibayar`, `pasar kemis udah kebayar brp`, `sto KTM`, `service area paling rendah`, `rtwh witel tarakan`.

### Aturan yang dipakai
- **Pembayaran**: hanya teknisi **FREELANCE** dengan **Valid 4**, atau **Valid 3 yang kurang SN Old**. Valid 3 karena SN New tidak terdeteksi, atau Valid 2 ke bawah → tidak dibayar.
- `group_paid` = kloter tempat tiket diproses. `paid = 1` dibayar, `paid = 0` valid tapi tidak dibayar (**tiket koreksi**).
- **Pencapaian**: dihitung dari **semua teknisi** (freelance, Mitra Star, Mitra Non Star, Kontrak, Mitra).
- **RTWH**: tiket dianggap sudah RTWH kalau semua SN Old-nya tercatat diterima gudang sampai tanggal posisi data gudang. Umur = tanggal posisi − tanggal pekerjaan.

## Menjalankan

**Lokal:** buka `index.html` langsung di browser (Chrome/Edge). Tidak perlu server.

**GitHub Pages:**
1. Buat repository baru, upload semua isi folder ini (termasuk folder `data`, `js`, `tools`).
2. Buka **Settings → Pages**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
3. Tunggu 1–2 menit, halaman akan muncul di `https://<username>.github.io/<nama-repo>/`.

## Struktur

```
index.html            halaman + gaya
js/core.js            model data & aturan (dipakai dashboard dan bot)
js/dashboard.js       RTWH Monitoring, upload, Telegram, daftar tiket
js/bot.js             Tanya ONT
js/mascot.js          gambar maskot Robo WiFi (SVG)
data/data.js          data replacement (dari file DPMIGNTE)
data/rtwh_contoh.js   data gudang contoh
tools/prep_data.py    pengubah file Excel → data/*.js
```

## Ganti data replacement

```
pip install pandas openpyxl
python tools/prep_data.py DPMIGNTE_terbaru.xlsx data
```

File Excel harus punya kolom seperti export *List Dapros Payment Migrasi NTE Lensa* (area, region, witel, service_area, sto, ticket_id, no_inet, nik, mitra, status, priority, sn_perangkat_old, sn_perangkat_new, last_activity_datestamp, submission_at, batch, submission_status, group_paid, paid, status_valid, invalid_notes).

## Format upload data RTWH

| Kolom | Wajib | Contoh |
|---|---|---|
| sn_perangkat_old | ya | ZTEGCC5067F1 |
| tgl_terima_gudang | ya | 2026-12-05 atau 05/12/2026 |
| gudang | tidak | Gudang Lamongan |
| nik_pengembali | tidak | 19960284 |

Upload berisi **seluruh** data penerimaan gudang terbaru (menggantikan data sebelumnya). Tanggal posisi = tanggal terima paling akhir di file.

## Catatan
- Bot berjalan tanpa AI dan tanpa server: semua angka dihitung langsung dari data, jadi jawabannya selalu sama dengan dashboard.
- Pembaca/penulis Excel memakai SheetJS dari cdnjs. Kalau offline, download otomatis jadi CSV dan upload sebaiknya pakai CSV.
