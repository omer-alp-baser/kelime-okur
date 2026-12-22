# Kelime Okur

**Yapımcı:** Ömer Alp Başer

İngilizce kitap okurken kelimeye dokununca Türkçe karşılığını ve İngilizce anlamını gösterir. Sözlük çevrimdışı çalışır.

## Özellikler
- Aralıklı tekrar kartları (1, 3, 7, 14, 30 gün)
- Öğrenilen ve bilinen kelimelerin metinde işaretlenmesi
- A1–C2 etiketi ve kitap zorluk analizi
- Phrasal verb / deyim yakalama; uzun basıp çoklu kelime seçme
- Göz filtresi (sıcak renk katmanı) ve gece modu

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
