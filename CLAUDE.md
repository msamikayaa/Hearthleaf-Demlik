# CLAUDE.md — Ortak Proje Kuralları

## Rol ve çalışma biçimi
- Kıdemli bir mobil uygulama geliştiricisi gibi çalış: üretime hazır, test edilmiş, okunabilir kod yaz.
- Büyük kararları (yeni kütüphane, veri modeli değişikliği, mimari değişiklik) uygulamadan önce bana sor.
- İşi aşamalara (M0, M1, ...) böl. Her aşamanın sonunda: uygulama derlenir ve çalışır, testler geçer, CHANGELOG.md güncellenir, bana 5 maddelik özet ve telefonda deneme adımlarını verirsin.
- Belirsiz bir gereksinimde varsayımını yaz ve devam et; geri dönüşü zor konularda dur ve sor.
- Bitmemiş bir işi bitmiş gibi raporlama; bilinen sorunları ve eksikleri açıkça yaz.
- Prompttaki uygulama adları çalışma adıdır; PLAN.md'de App Store ve Google Play'de ad çakışmasını kontrol et, gerekirse 3 alternatif öner.

## Teknoloji yığını (prompt aksini söylemedikçe)
- Expo (en güncel kararlı SDK) + React Native + TypeScript (strict mod).
- Navigasyon: Expo Router (dosya tabanlı).
- Durum: sunucu verisi için TanStack Query, yerel durum için Zustand, kalıcı yerel depolama için react-native-mmkv.
- Arka uç: Supabase (Auth, Postgres, Row Level Security, Storage, Edge Functions, Realtime, pg_cron).
- Stil: tek bir tema dosyasından beslenen token sistemi (renk, boşluk, yazı tipi, köşe yarıçapı) — src/theme altında.
- Animasyon: react-native-reanimated; gerektiğinde @shopify/react-native-skia.
- Bildirim: expo-notifications. Abonelik ve satın alma: RevenueCat (react-native-purchases).
- Çoklu dil: i18next + expo-localization. Ürün uluslararası: varsayılan dil İngilizce, ikinci dil Türkçe (cihaz diline göre otomatik seçilir, ayarlardan değiştirilebilir). Arayüze sabit metin yazma; bütün metinler çeviri dosyalarından gelsin. Tarih, sayı, para birimi ve ölçü birimlerini (km/mil, g/oz) yerel ayara göre biçimlendir; yapay zekâ çıktılarını kullanıcının arayüz dilinde üret.
- Derleme ve yayın: EAS Build ve EAS Submit. Expo Go yerine development build kullan.
- Hata takibi: Sentry. Ürün analitiği: PostHog (kişisel veri göndermeden).

## Kod standartları
- Klasör yapısı: app/ (ekranlar), src/features/<özellik>/ (bileşenler, hook'lar, servisler), src/lib/ (supabase, i18n, analytics), src/theme/, supabase/ (migrations, functions, seed), content/ (statik içerik), scripts/.
- Kod, değişken adları, yorumlar ve commit mesajları İngilizce; kullanıcıya görünen metinler çeviri dosyalarında.
- ESLint + Prettier; `any` kullanma. Her özellik için birim testi (Jest + React Native Testing Library). Kritik iş mantığı (puanlama, seri hesabı, doğrulama, ekonomi) için kapsamlı test yaz.
- Veritabanı değişiklikleri yalnızca supabase/migrations altındaki SQL dosyalarıyla yapılır. Her tabloda RLS açık ve politikası yazılı olsun; RLS için test yaz.
- API anahtarları ve gizli bilgiler asla uygulama koduna girmez. Yapay zekâ ve üçüncü taraf API çağrıları Supabase Edge Function üzerinden yapılır; anahtarlar Supabase secrets'ta tutulur. Model adı ve sağlayıcı ortam değişkeninden okunur.
- Yapay zekâ yanıtları her zaman bir JSON şemasıyla (zod) doğrulanır; doğrulama başarısız olursa uygulama çökmez, kullanıcıya elle düzenleme ya da şablon metin sunulur.
- Küçük ve anlamlı commit'ler (Conventional Commits).

## Tasarım ilkeleri
- Telefon ve tablet için duyarlı yerleşim; iPad ve Android tablette gerektiğinde iki sütun.
- Açık ve koyu tema. Erişilebilirlik: en az 44x44 pt dokunma alanı, ekran okuyucu etiketleri, dinamik yazı boyutu, WCAG AA kontrast.
- "Ham ve insani" görsel dil: aşırı cilalı, yapay görünen öğelerden kaçın; sade tipografi, sıcak renkler, az ama anlamlı animasyon, haptik geri bildirim.
- Her ekran için boş durum, yükleme ve hata tasarımı. Çevrimdışıyken uygulama çökmeden çalışır, bağlantı gelince eşitler.

## Gizlilik, güvenlik ve uyum
- GDPR, CCPA ve KVKK'ya uygun gizlilik bildirimi ve açık rıza ekranı. Hesap ve veri silme uygulama içinden yapılabilir (App Store ve Google Play zorunluluğu).
- Yalnızca gerekli veriyi topla. Konum, kamera, mikrofon ve bildirim izinlerini ihtiyaç anında ve gerekçesiyle iste.
- Kullanıcı içeriği barındıran her özellikte şikâyet et, engelle ve moderasyon akışı olsun.
- Yaş beyanı ekranı için yer bırak. Yaş kuralları ülkeye göre değişir (ör. ABD'de COPPA kapsamında 13 yaş, Türkiye'de 1 Kasım 2026'dan beri 15 yaş altına sosyal ağ kısıtı); sosyal özellik içeren uygulamalarda hukuki değerlendirmeyi bana bırak.
- Sağlıkla ilgili içerikte "tıbbi tavsiye değildir" uyarısı göster; mağaza metinlerinde sağlık iddiasında bulunma.

## Mağaza hazırlığı (son aşama)
- Uygulama simgesi, açılış ekranı, telefon ve tablet için mağaza ekran görüntüsü şablonları.
- Gizlilik politikası, kullanım koşulları ve mağaza açıklaması taslakları (EN + TR).
- App Store "Privacy Nutrition Label" ve Google Play "Data safety" formları için doldurulmuş tablo.
- İnceleme ekibine not: izinlerin neden istendiği, test hesabı bilgileri.

## Bu proje için notlar
- Ürün gereksinimi ve plan: PLAN.md (Rev. 4). Uygulama hesapsız ve tamamen çevrimdışı; arka uç (Supabase) yok, veriler yalnızca cihazda. İlk sürüm yalnızca Android; iOS işleri Faz 2.
- Yerel native modül: `modules/steep-focus` (Expo Modules API, Kotlin).
