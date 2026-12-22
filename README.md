# 📖 Kelime Okur

**Okumayı bölmeden İngilizceni geliştir.**

Bilmediğin bir kelimeye dokun; Türkçe karşılığı, İngilizce tanımı ve seviyesi aynı sayfada açılsın. Sözlük internetsiz çalışır.

- 📚 EPUB ve TXT kitaplarını aç ya da ücretsiz klasikleri indir
- 🔍 *take off*, *let alone* gibi kalıpları yakala
- 🧠 Kaydettiğin kelimeleri 1, 3, 7, 14 ve 30 gün aralıklarla tekrar et
- ✏️ Öğrendiğin kelimeleri metinde işaretli gör
- 📊 Kelimenin ve kitabın tahmini A1–C2 seviyesini öğren
- 🔊 Telaffuzu dinle
- 🌙 Gece modu ve göz filtresiyle rahat oku

Ücret yok, reklam yok, hesap açmak yok. Kitap indirmek ve çevrimiçi çeviri için internet gerekir.

**[⬇️ Son sürümü indir](https://github.com/omer-alp-baser/kelime-okur/releases/latest/download/kelime-okur.apk)**

**Yapımcı:** Ömer Alp Başer

## APK alma (ücretsiz)
- **GitHub:** Bu klasörü bir depoya yükleyin. "Actions" işi bitince APK, "Releases" bölümünde görünür.
- **Expo EAS:** `npx eas-cli build -p android --profile apk` (ücretsiz Expo hesabı gerekir, aylık sınırı vardır).

## Bilgisayarda deneme
`npm install` ve `npx expo start` (Expo Go ile açılır; Expo Go APK üretmez).

## Lisanslar
- CEFR-J Vocabulary Profile 1.5, Yukio Tono, Tokyo University of Foreign Studies (http://www.cefr-j.org), kaynak belirtilerek kullanılır
- Octanove Vocabulary Profile C1/C2 1.0, CC BY-SA 4.0 (https://github.com/openlanguageprofiles/olp-en-cefrj)
- FreeDict English-Turkish: GPL 2.0 veya sonrası (https://freedict.org)
- WordNet 3.1: Princeton University WordNet lisansı (https://wordnet.princeton.edu/license-and-commercial-use)
- Uygulama kodu, GPL sözlükle birlikte dağıtıldığı için GPL 2.0+ olarak paylaşılır.

Sözlüğü yeniden üretmek: `python3 scripts/build-dict.py eng-tur.tei node_modules/wordnet-db/dict assets/dict`
