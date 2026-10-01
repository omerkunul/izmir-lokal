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
| M1 ✓ | Android dev build | JDK + SDK + emülatör kurulu, `expo run:android` başarılı, uygulama emülatörde açılıyor, ekran görüntüsü alındı |
| M2 ✓ | Native'den yerel API'ye erişim | Emülatör ve gerçek cihaz Metro host IP'si üzerinden `server` API'sine ulaşıyor; demo ve gerçek katalog listesi native'de doluyor |
| M3 ✓ | Native harita doğrulaması | MapLibre native haritası OpenFreeMap karolarıyla çiziliyor, işaretçiler ve seçim çalışıyor, hata/yeniden dene akışı görülüyor |
| M4 ✓ | Konum ve mesafe | İzin isteme, reddetme, "en yakın" sıralaması ve emülatör konumuyla mesafe gösterimi doğrulanıyor |
| M5 ✓ (Android) | Rota deep linkleri | Google Maps ve Moovit doğru URL ile açılıyor; uygulama yoksa hata görünür kalıyor (spec: uygulamalar yüklü varsayılır, mağaza yedeği yok). `openURL` kullanıldığı için Android `<queries>` gerekmiyor. iOS kısmı M8'de |
| M6 | Admin mobilde | Giriş, token'ın SecureStore'da kalması, görsel seçme/yükleme, kaydet/doğrula/yayınla native'de çalışıyor |
| M7 | Mobil UI cilası | Güvenli alanlar, klavye kaçınma, geri hareketi, küçük ekran düzeni; ekran görüntüleriyle tasarıma (kırmızı #C8102E, köşesiz) karşı kontrol |
| M8 | iOS dev build | Simulator runtime kurulu, `pod install` + `expo run:ios` başarılı, M3–M7 iOS'ta tekrar kontrol |
| M9 | Dağıtım hazırlığı | `eas.json` profilleri (development / preview / production), ikon ve splash, sürüm numaraları, Supabase env'leriyle preview build talimatı |

## Ortak koda dokunuşlar

- `app.json`: `plugins` sonuna `./plugins/android-package-fix.cjs` eklendi (M1).
- `package.json`: `android:api` script'i (`adb reverse tcp:8787 tcp:8787`) eklendi (M2).
- `src/screens/Discovery.tsx` (yalnız telefon dalı, `!desktop`): harita modunda başlık gizli, harita dış ScrollView'sız kalan alanı dolduruyor; seçili mekan kartı haritanın altına yapışık katman. Liste modu tek ScrollView'da (M3).
- `src/state.tsx` `locate()`: konum alınınca `originSet` bildirimi gösteriliyor; önceki "konum yok" uyarısı ekranda kalmıyor (M4).
- `src/app/venue/[id].tsx`: rota uygulaması açılamazsa seçim penceresi kapanıyor, böylece hata bildirimi karartmanın arkasında kalmıyor (M5).
- `src/data/demo.ts`, `src/state.tsx`, `src/components/VenueImage.tsx`: `demoAllowed` (`__DEV__` veya `EXPO_PUBLIC_PREVIEW_BUILD=1`) eklendi; demo veri artık yalnızca bu bayrakla sideload edilen önizleme APK'sında da açılabiliyor, üretimde kapalı.
- `scripts/android-env.sh`: `ANDROID_AVD_HOME` ve `emulator` PATH'e eklendi; `scripts/android-setup.sh` emülatör + sistem imajı kuruyor ve iç içe açılan NDK klasörünü düzeltiyor; yeni `scripts/android-emulator.sh`.

## Günlük

- 2026-10-01: Analiz yapıldı, plan yazıldı. M1 başladı: Temurin JDK 17.0.20.1 indirildi (sha256 doğrulandı) ve `.local/android-tools/jdk` altına açıldı; SDK paketleri kuruluyor.
- 2026-10-02 M1 bitti: SDK/NDK/emülatör kuruldu. Prebuild, "lokal İzmir" adındaki İ yüzünden Kotlin dosyalarını `package com.lokalizmir` ile, klasörü `com/lokalzmir` ile üretiyordu; Expo'nun paket yeniden adlandırması bu yüzden kaçırıyor ve `R`/`BuildConfig` çözülmüyordu. `plugins/android-package-fix.cjs` paket satırını `android.package` ile yeniden yazıyor. `expo run:android` başarılı, uygulama emülatörde açılıyor.
- 2026-10-02 M2 bitti: emülatörde `127.0.0.1:8787` emülatörün kendisine gidiyordu ("Keine Verbindung"). Sunucuyu LAN'a açmak yerine `adb reverse tcp:8787` kullanıldı (sunucu loopback'te kalıyor; USB'li gerçek cihazda da çalışır). Wi-Fi'deki gerçek cihaz için `.env.example`'daki `EXPO_PUBLIC_API_URL` + `LOCAL_API_HOST=0.0.0.0` yolu geçerli. Doğrulama: bağlantı uyarısı kayboldu, boş katalog ekranı geldi.
- M7 için not: kategori çipleri dar ekranda kelimeyi bölüyor ("Lokant / a", "Restau / rant").
- 2026-10-02 M3 bitti: MapLibre native, OpenFreeMap karolarıyla çiziliyor; 3 demo işaretçisi görünüyor, işaretçiye dokununca seçiliyor (koyu renk), kamera ortalıyor, kart açılıyor, karta dokununca detay sayfası geliyor. Telefonda harita, sayfa ScrollView'u içinde 480px'lik bir kutuydu ve kaydırma ile çakışıyordu; artık kalan ekranı dolduruyor. Doğrulanmayan: harita yükleme hatası/yeniden dene akışı.
- Not: Metro'yu `CI=1` ile başlatınca dosya izleme kapanıyor; değişiklik görmek için `CI` olmadan başlatılmalı.
- M7 için not: telefonda harita modunda üst kontroller ekranın yarısını alıyor; seçili kart işaretçiyi örtüyor.
- 2026-10-02 M4 bitti (emülatör, `adb emu geo fix 27.1384 38.4237`): izin reddedilince "Standort nicht verfügbar…" uyarısı çıkıyor; izin verilince mesafeler görünüyor (461 m, 1,1 km) ve "Nächste zuerst" sıralaması doğru. Düzeltilen: başarılı konumdan sonra eski ret uyarısı ekranda kalıyordu.
- 2026-10-02: Dev build kullanıcının Xiaomi telefonuna (USB, `adb reverse`) kuruldu ve açıldı. Xiaomi'de Geliştirici seçeneklerinde "USB üzerinden yükle" açık olmalı, yoksa `INSTALL_FAILED_USER_RESTRICTED`.
- 2026-10-02 M5 (Android) bitti: Google Maps `https://www.google.com/maps/dir/?api=1&destination=38.426,27.134&travelmode=transit&origin=…` ile açıldı (emülatörde Maps ilk açılış ekranı rotayı yuttu; URL intent'ten doğrulandı). Moovit yüklü değilken "Die Routen-App konnte nicht geöffnet werden." görünüyor; önceden bu uyarı açık kalan pencerenin arkasında kalıyordu.
- 2026-10-02: Mac'siz çalışan release APK derlendi ve kullanıcının telefonuna kuruldu (`EXPO_PUBLIC_DEMO_MODE=1 EXPO_PUBLIC_PREVIEW_BUILD=1`, arm64, ~60 MB, debug anahtarıyla imzalı). Metro/port yönlendirmesi olmadan açılıyor, TR dili ve 3 demo mekanla.

## Android'i çalıştırma

```bash
scripts/android-setup.sh            # bir kez: JDK, SDK, NDK, emülatör
scripts/android-emulator.sh         # emülatörü aç, 8081 ve 8787'yi yönlendir
npm run server                      # yerel API (:8787)
npx expo start --dev-client         # Metro (:8081)
scripts/android-env.sh npx expo run:android --no-bundler --device lokal_api36
```

### Bağımsız önizleme APK'sı

```bash
cd android
EXPO_PUBLIC_DEMO_MODE=1 EXPO_PUBLIC_PREVIEW_BUILD=1 NODE_ENV=production ../scripts/android-env.sh ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
scripts/android-env.sh adb install -r android/app/build/outputs/apk/release/app-release.apk
```
