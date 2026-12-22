# Kelime Okur

**Yapımcı:** Ömer Alp Başer

İngilizce kitap okurken kelimeye dokununca Türkçe karşılığını ve İngilizce anlamını gösterir. Sözlük çevrimdışı çalışır.

## APK alma (ücretsiz)
- **GitHub:** Bu klasörü bir depoya yükleyin. "Actions" işi bitince APK, "Releases" bölümünde görünür.
- **Expo EAS:** `npx eas-cli build -p android --profile apk` (ücretsiz Expo hesabı gerekir, aylık sınırı vardır).

## Bilgisayarda deneme
`npm install` ve `npx expo start` (Expo Go ile açılır; Expo Go APK üretmez).

## Lisanslar
- FreeDict English-Turkish: GPL 2.0 veya sonrası (https://freedict.org)
- WordNet 3.1: Princeton University WordNet lisansı (https://wordnet.princeton.edu/license-and-commercial-use)
- Uygulama kodu, GPL sözlükle birlikte dağıtıldığı için GPL 2.0+ olarak paylaşılır.

Sözlüğü yeniden üretmek: `python3 scripts/build-dict.py eng-tur.tei node_modules/wordnet-db/dict assets/dict`
