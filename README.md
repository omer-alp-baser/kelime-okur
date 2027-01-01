# 📖 Kelime Okur

**Okumayı bölmeden İngilizceni geliştir.**

Bilmediğin bir kelimeye dokun; Türkçe karşılığı, İngilizce tanımı ve seviyesi aynı sayfada açılsın. Sözlük internetsiz çalışır.

- 📚 EPUB, PDF, MOBI ve TXT kitaplarını aç ya da ücretsiz klasikleri indir
- 🖍️ Cümlelerin altını renkli çiz, not ekle; metin, PDF veya görsel kart olarak paylaş
- 🔖 Yer imi, kitap içi arama, raflar ve yedekle / geri yükle
- 🎨 Aydınlık, sepya, karanlık tema; yazı, aralık ve sayfa ayarları
- 🔍 *take off*, *let alone* gibi kalıpları yakala
- 🧠 Kaydettiğin kelimeleri 1, 3, 7, 14 ve 30 gün aralıklarla tekrar et
- ✏️ Öğrendiğin kelimeleri metinde işaretli gör
- 📊 Kelimenin ve kitabın tahmini A1–C2 seviyesini öğren
- 🔊 Telaffuzu dinle
- 🇯🇵 Japonca: dokununca kelime, okunuş ve kanji bilgisi, JLPT (N5–N1) seviyesi ve kitap analizi
- 🇩🇪 🇫🇷 🇪🇸 🇮🇹 🇵🇹 Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce: Türkçe sözlük, kök biçim, kalıplar, tahmini seviye ve o dilde kitap arama
- 🌙 Gece modu ve göz filtresiyle rahat oku
- ✨ Alıntı kartları: beş biçim, renkler, dile göre manzaralar; PNG olarak galeriye kaydet
- 🎧 Sesli kitap (LibriVox): arka planda dinleme, kilit ekranı düğmeleri, uyku zamanlayıcısı
- 🏅 Aylık okuma karnesi, kitap zorluk etiketi ve ana ekran widget'ı
- 🗣️ Sayfayı sesli oku; okunan cümle renklenir, sayfalar kendiliğinden çevrilir
- 🃏 Okumadan önce kitaptaki sık geçen 20 kelimeyi çalış
- 🎯 Çoktan seçmeli, dinle-yaz ve boşluk doldurma oyunları
- 🔥 Günlük okuma hedefi, istatistik, gün serisi ve isteğe bağlı hatırlatma bildirimi
- 🖼️ Kitap kapakları (EPUB, PDF, MOBI, Gutenberg ya da galeriden); kitap adı içerikten bulunur

Ücret yok, reklam yok, hesap açmak yok. Kitap indirmek ve çevrimiçi çeviri için internet gerekir.

**[⬇️ Son sürümü indir](https://github.com/omer-alp-baser/kelime-okur/releases/latest/download/kelime-okur.apk)**

**[🌐 Web sitesi ve iPhone için tarayıcı sürümü](https://omer-alp-baser.github.io/kelime-okur/)**

**Yapımcı:** Ömer Alp Başer

## APK alma (ücretsiz)
- **GitHub:** Bu klasörü bir depoya yükleyin. "Actions" işi bitince APK, "Releases" bölümünde görünür.
- **Expo EAS:** `npx eas-cli build -p android --profile apk` (ücretsiz Expo hesabı gerekir, aylık sınırı vardır).

## Bilgisayarda deneme
`npm install` ve `npx expo start` (Expo Go ile açılır; Expo Go APK üretmez).

## Sınırlamalar
- PDF'ler düz metin olarak gösterilir; taranmış (resim) PDF'ler okunamaz.
- DRM korumalı kitaplar ve HUFF/CDIC sıkıştırmalı MOBI dosyaları açılmaz.
- Otomatik bulut eşitlemesi yoktur; yedek dosyasıyla taşınır.

## Lisanslar
- Japonca sözlük: npm `@langle/ja` ve `@langle/ja-en` paketleri (CC BY-SA 4.0): JMdict (EDRDG), English Wiktionary ve diğer kaynaklar; bazı İngilizce anlamlar bu pakette yapay zekâ ile yazılmıştır. Veriler seçilip yeniden biçimlendirilmiştir.
- Kanji: KANJIDIC (EDRDG, CC BY-SA 4.0), davidluzgouveia/kanji-data aracılığıyla
- JLPT listeleri: jamsinclair/open-anki-jlpt-decks (MIT), tanos.co.uk listelerine dayanır (CC BY). Resmî JLPT listesi yoktur; seviyeler tahminidir.
- Almanca, Fransızca, İspanyolca, İtalyanca, Portekizce: npm `@langle/{de,fr,es,it,pt}` ve `-tr`, `-en` paketleri (CC BY-SA 4.0): Vikisözlük, FrequencyWords, Leipzig Corpora ve diğerleri (ayrıntı paketlerin README dosyalarında); bazı anlamlar yapay zekâ ile yazılmıştır. Veriler seçilip yeniden biçimlendirilmiştir. Seviyeler sıklıktan tahmin edilir.
- pdf.js: Apache 2.0 (https://mozilla.github.io/pdf.js/)
- CEFR-J Vocabulary Profile 1.5, Yukio Tono, Tokyo University of Foreign Studies (http://www.cefr-j.org), kaynak belirtilerek kullanılır
- Octanove Vocabulary Profile C1/C2 1.0, CC BY-SA 4.0 (https://github.com/openlanguageprofiles/olp-en-cefrj)
- FreeDict English-Turkish: GPL 2.0 veya sonrası (https://freedict.org)
- WordNet 3.1: Princeton University WordNet lisansı (https://wordnet.princeton.edu/license-and-commercial-use)
- Uygulama kodu, GPL sözlükle birlikte dağıtıldığı için GPL 2.0+ olarak paylaşılır.

Sözlüğü yeniden üretmek: `python3 scripts/build-dict.py eng-tur.tei node_modules/wordnet-db/dict assets/dict`
