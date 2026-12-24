# Deteksi Ujaran Kebencian dan Bahasa Kasar pada Tweet Berbahasa Indonesia

Tugas besar Machine Learning (modul NLP), Ilmu Komputer, Universitas HKBP Nommensen Pematangsiantar.
Oleh **Ray Sinaga** (24IK1).

**Situs demo:** https://deteksi-ujaran-kebencian.vercel.app

## Ringkasan
Sistem membaca satu tweet berbahasa Indonesia dan menjawab dua pertanyaan terpisah:
1. Apakah ada **ujaran kebencian**?
2. Apakah ada **bahasa kasar**?

Dua label ini tidak saling menggantikan: ada tweet kasar tanpa kebencian, dan ada kebencian tanpa kata kasar.

## Data
Multi-label Hate Speech and Abusive Language Detection in Indonesian Twitter (Kaggle, ilhamfp31).
13.169 tweet mentah, 13.002 dipakai setelah duplikat dan teks kosong dibuang (10.401 latih, 2.601 uji, split 80/20 berstrata).

## Metode
- Pembersihan teks, normalisasi bahasa gaul dengan kamus alay (15.167 entri), stopword (kata negasi dipertahankan).
- TF-IDF unigram + bigram.
- Model: Naive Bayes, Logistic Regression, Linear SVM, Random Forest, dengan validasi silang 5-fold dan GridSearchCV.

## Hasil (data uji 2.601 tweet)
| Tugas | Model terbaik | Akurasi | F1 macro |
|---|---|---|---|
| Ujaran kebencian | Logistic Regression | 83,39% | 82,95% |
| Bahasa kasar | Linear SVM | 91,58% | 91,15% |

## Batasan
- Model membaca kata, bukan maksud. Kalimat seperti "aku benci banget sama orang yang suka telat" bisa ikut ditandai.
- Data didominasi topik politik, sehingga kata seperti nama tokoh ikut menjadi penanda.
- Tidak untuk dipakai sebagai satu-satunya dasar moderasi konten.

## Isi repositori
- `index.html` dan `assets/`: situs demo. Model berjalan sepenuhnya di browser, teks tidak dikirim ke server.
- `Deteksi_Ujaran_Kebencian_Bahasa_Kasar_hasil.ipynb`: notebook penelitian lengkap dengan hasil.

## Lisensi dan sumber data
Dataset: Ibrohim, M. O., & Budi, I. (2019). *Multi-label Hate Speech and Abusive Language Detection in Indonesian Twitter.* Proceedings of the Third Workshop on Abusive Language Online (ALW3), 46-57. Lisensi **CC BY-NC-SA 4.0** (non-komersial, wajib mencantumkan sumber).
