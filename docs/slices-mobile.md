# Mobil dilimler (iOS / Android)

Bu dosya mobil thread'in planı ve günlüğüdür. Web tarafı ayrı bir thread'de ilerler; ortak kodda (`src/domain`, `src/data`, `server/`) yapılan mobil değişiklikler aşağıdaki "Ortak koda dokunuşlar" bölümüne yazılır.

## Başlangıç durumu (2026-10-01)

- Expo SDK 57, React Native 0.86.3, expo-router, `@maplibre/maplibre-react-native` 11.4.1. Native harita Expo Go'da çalışmaz, dev build gerekir (`expo-dev-client` kurulu).
- `android/` prebuild ile üretilmiş (gitignore'da). Gradle 9.3.1, compileSdk 36, build-tools 36.0.0, NDK 27.1.12297006, minSdk 24.
- Makinede Java, Android SDK, emülatör yoktu; JDK indirmesi yarıda kalmıştı. Araçlar proje içine kuruluyor: `.local/android-tools/{jdk,sdk}` (gitignore'da).
- iOS: Xcode 27 kurulu, CocoaPods var, ama hiç iOS Simulator runtime yok (`xcrun simctl list runtimes` boş). iOS build denenmedi.
- Uygulama kodu tek kod tabanı; mobilde farklı davranan yerler: `src/map/CuratedMap.tsx` (native harita), `src/data/repository.ts` (SecureStore, yerel API adresi), `src/state.tsx` (konum izni), `src/app/venue/[id].tsx` (Google Maps / Moovit deep link), `src/app/admin.tsx` (görsel seçici).

## Tespit edilen mobil sorunlar

1. Yerel API adresi native'de `127.0.0.1:8787`. Android emülatörde bu emülatörün kendisidir; gerçek cihazda telefonun kendisidir. Liste ve admin native'de boş/hatalı döner.
2. Moovit yüklü değilse `moovit://` açılamaz; kullanıcı sadece hata görür, web yedeği yok. Android 11+ paket görünürlüğü için `<queries>` tanımı da yok.
3. Native harita, konum, deep link, görsel yükleme hiç gerçek cihazda/emülatörde doğrulanmadı.

## Dilimler

Her dilim tek başına çalışır, test edilir ve ayrı commit olur.

| # | Dilim | Bitti sayılması için |
|---|---|---|
| M1 | Android dev build | JDK + SDK + emülatör kurulu, `expo run:android` başarılı, uygulama emülatörde açılıyor, ekran görüntüsü alındı |
| M2 | Native'den yerel API'ye erişim | Emülatör ve gerçek cihaz Metro host IP'si üzerinden `server` API'sine ulaşıyor; demo ve gerçek katalog listesi native'de doluyor |
| M3 | Native harita doğrulaması | MapLibre native haritası OpenFreeMap karolarıyla çiziliyor, işaretçiler ve seçim çalışıyor, hata/yeniden dene akışı görülüyor |
| M4 | Konum ve mesafe | İzin isteme, reddetme, "en yakın" sıralaması ve emülatör konumuyla mesafe gösterimi doğrulanıyor |
| M5 | Rota deep linkleri | Google Maps ve Moovit Android/iOS'ta doğru URL ile açılıyor; uygulama yoksa web/mağaza yedeği; Android `<queries>` |
| M6 | Admin mobilde | Giriş, token'ın SecureStore'da kalması, görsel seçme/yükleme, kaydet/doğrula/yayınla native'de çalışıyor |
| M7 | Mobil UI cilası | Güvenli alanlar, klavye kaçınma, geri hareketi, küçük ekran düzeni; ekran görüntüleriyle tasarıma (kırmızı #C8102E, köşesiz) karşı kontrol |
| M8 | iOS dev build | Simulator runtime kurulu, `pod install` + `expo run:ios` başarılı, M3–M7 iOS'ta tekrar kontrol |
| M9 | Dağıtım hazırlığı | `eas.json` profilleri (development / preview / production), ikon ve splash, sürüm numaraları, Supabase env'leriyle preview build talimatı |

## Ortak koda dokunuşlar

_(henüz yok)_

## Günlük

- 2026-10-01: Analiz yapıldı, plan yazıldı. M1 başladı: Temurin JDK 17.0.20.1 indirildi (sha256 doğrulandı) ve `.local/android-tools/jdk` altına açıldı; SDK paketleri kuruluyor.
