# PLAN.md — Semaver (eski çalışma adı: Steep / Demlik)

> **Rev. 4 (2026-12-10):** Kullanıcı kararıyla **hesap, bulut yedeği ve ortak demlik kapsam dışı**. Uygulama tamamen çevrimdışı ve hesapsız; veriler yalnızca cihazda (MMKV). Supabase, Edge Functions, Realtime ve RLS işleri kaldırıldı (§5, §6.2–6.4 tarihsel kayıt olarak duruyor, uygulanmayacak). M4 artık **"Yerel ritim ve mevsimler"**. Sosyal özellik olmadığı için V12/K6 yaş değerlendirmesi gerekmiyor; yalnızca analitik/çökme raporu rızası kalıyor.

> **Rev. 3 (2026-12-09):** Ad **Semaver** olarak seçildi (paket `app.semaver.focus`). Yeni mekanikler: harman defteri (süre × günün saati × mevsim), günlük misafir siparişleri, semaver (ortak demlik), yaşayan köy. Ayrıntılar CHANGELOG 0.2.0.

> Telefonsuz odak + cozy kasaba kurma oyunu. Bu belge M0 öncesi plan ve onay belgesidir. Kod yazılmadı.
> Tarih: 2026-12-09 · Durum: **Onay bekliyor** · Rev. 2: **İlk sürüm yalnızca Android**
>
> **Platform kapsamı (Rev. 2):** MVP yalnızca Android telefon ve tablet için geliştirilir, test edilir ve Google Play'e çıkar. Kod ucuz olduğu yerde platformdan bağımsız kalır (Expo, TS iş mantığı, Skia, Supabase, native modülün JS arayüzü); iOS'a özgü iş (kilit modülünün Swift tarafı, iOS cihaz testleri, App Store adımları, Apple ile giriş) **Faz 2'ye ertelendi**. iOS araştırma bulguları §4'te gelecek için saklandı.

---

## 0. Kısa özet ve onayınızı bekleyen kararlar

| # | Karar | Önerim | Neden |
|---|---|---|---|
| K1 | Kasaba motoru: Skia mı Godot 4 mü? | **Skia** (`@shopify/react-native-skia`) | Tek dil/tek yığın, RevenueCat/Supabase/i18next doğrudan çalışır, 144 karo Skia için küçük yük. Ayrıntı §3. |
| K2 | Uygulama adı | Google Play'de "Steep" ve "Demlik" için belirgin çakışma yok, **ama** App Store'da "Steep" dolu. iOS'a geçince ad değiştirmemek için şimdiden alternatif seçmeyi öneriyorum (§2). | Marka iki mağazada aynı olmalı. |
| K3 | ~~iOS parolasız cihaz kuralı~~ | **Faz 2'ye ertelendi** (Android'de kilit güvenilir ayırt ediliyor, §4.2) | — |
| K4 | Yeni native modül (Expo Modules API ile `steep-focus`) | **Evet, MVP'de yalnızca Kotlin**; JS arayüzü platformdan bağımsız, iOS'ta şimdilik `unknown` döner | Kilit sinyalleri + uykuyu da sayan monotonik saat + açılış (boot) kimliği için şart. |
| K5 | Yeni kütüphaneler | Listede (§5.3), CLAUDE.md yığını dışında yalnızca `react-native-gesture-handler`, `zod`, `expo-audio`, `expo-haptics` | Hepsi Expo ekosistemi. |
| K6 | Sınıf/aile modu ve yaş | Ortak demlik **görünen ad + oda kodu** dışında sosyal özellik içermiyor; yine de hukuki değerlendirme sizde (§1, V12) | CLAUDE.md gereği. |

**Ön koşul:** M0'a başlamak için projeye bir GitHub deposu eklenmeli (Project settings → resources). Şu an depo yok; PLAN.md bu yüzden proje dosyalarında duruyor, M0'da depoya taşınacak.

---

## 1. Belirsizlikler ve varsayımlar

Geri dönüşü kolay olanlarda varsayım yazıp devam ediyorum; ★ işaretliler onayınızı istiyor.

| # | Belirsizlik | Varsayım |
|---|---|---|
| V1 | "Kazanç yarıya iner" neyin yarısı? | Kırılma anına kadar **geçen sürenin** kazancının yarısı (aşağı yuvarlanır). Planlanan sürenin değil. |
| V2 | Özel süre aralığı ve 25'e bölünmeyen süreler | Özel süre 10–180 dk. **Yaprak dakika başına** (0,4 yaprak/dk), **malzeme her tam 25 dk'da** bir. Böylece 15 dk'lık seans da boşa gitmez, 90 dk = 36 yaprak + 3 malzeme. |
| V3 | Günün ilk seansı bonusu | Günün **ilk tamamlanan** seansına verilir (acı seansta verilmez, hak düşmez). Gün yerel saatle 04:00'te döner (gece çalışanlar için). |
| V4 | 15 sn tolerans neyle ölçülür? | Uygulamanın arka plana geçtiği andan geri döndüğü ana kadar, monotonik saatle. Kilit tespit edilirse sayaç durmaz ama ceza işlemez. |
| V5 | Seans sırasında telefon yeniden başlatılırsa | Monotonik saat sıfırlanır, doğrulama yapılamaz. Seans **"yarım" (cancelled)** sayılır ve son kalıcı kontrol noktasına kadar geçen süre için kazanç **tam** verilir (ceza yok, ama hile de yok). |
| V6 | Seansı kullanıcı kendisi iptal ederse | İlk 60 sn içinde iptal: kayıt yok. Sonrası: `cancelled`, geçen süre için tam kazanç değil yarım kazanç (acı ile aynı) — aksi halde "iptal" acılaşmanın kaçış yolu olur. |
| V7 | Seans sırasında gelen telefon araması / alarm | Android'de arama ekranı uygulamayı `onStop`'a düşürür ve ekran açık kaldığı için "uygulama değiştirme" gibi görünür. Aramayı tespit etmek telefon izni ister (istemiyoruz). → **Yumuşak kural: kullanıcı dönüşte "Bir arama mı geldi?" kurtarma butonu görür, günde 1 kez.** ★ |
| V8 | Ortak demlik başlangıcı | Oda sahibi `starts_at` belirler (hemen ya da +1..+10 dk). Herkes kendi cihazında yerel seans başlatır; sunucu yalnızca sonucu toplar. Geç katılan, kalan süreyle katılır ama ortak bonus için tam süreyi bitirmiş sayılmaz. |
| V9 | "Kimin bozduğu gösterilmez" | Diğer üyeler yalnızca **"bitirdi"** ya da **"henüz bitirmedi"** görür. `bitter` ve `cancelled` sunucuda saklanır ama RLS ile sadece kişinin kendisine açılır (§6.3). |
| V10 | Hikâye sayfası kimin? | "Aktif karakter" = kullanıcının seçtiği, seçmediyse okunmamış sayfası olan en son gelen karakter. Tüm sayfalar bitince yeni sayfa açılmaz, malzeme bonusu verilir. |
| V11 | Kasabada yer kalmazsa | 12x12 = 144 karo; yapılar 1x1, 2x1 veya 2x2. Doluysa yapı "depoda" bekler. MVP'de genişleme yok. |
| V12 | Sınıf modu = çocuk kullanıcı | MVP'de hesap 13+ beyanıyla açılır (yaş ekranı yer tutucu). Ortak demlik 15 yaş altı TR kullanıcıları için sosyal ağ sayılır mı? **Hukuki değerlendirme sizde.** ★ Teknik olarak: ortak demlik hesap gerektirir, tek başına oynamak hesapsız mümkün. |
| V13 | Görünen adlar kullanıcı içeriği | Görünen ad tek UGC. Kaba söz filtresi (yerel liste) + "şikâyet et" + "engelle" (engellenen kişinin adı sizin cihazınızda "Misafir" görünür) + sunucuda `reports` tablosu. |
| V14 | Müzik/ses varlıkları | MVP'de telifsiz (CC0) yer tutucu ambiyans; lisans listesi `assets/LICENSES.md`. |
| V15 | Analitik | PostHog'a yalnızca anonim olaylar: `session_started{planned_min}`, `session_result{result, minutes_bucket}`, `building_built{type}`. Kullanıcı kimliği yerine rastgele kurulum kimliği; rıza yoksa kapalı. |
| V16 | Yapay zekâ | Spec'te AI özelliği yok. Hikâyeler statik JSON. Edge Function yalnızca hesap silme ve oda yönetimi için. |
| V17 | Seans bitiş bildirimi Android'de dakik mi? | Android 14+ `SCHEDULE_EXACT_ALARM` yeni uygulamalara varsayılan kapalı; zamanlayıcı uygulaması sayılmadığımız için `USE_EXACT_ALARM` riskli. Bitiş bildirimi **en fazla birkaç dakika gecikebilir**; kazanç monotonik saatle hesaplandığı için kazanç etkilenmez. ★ (alternatif: kısa süreli foreground service — pil/izin maliyeti var, önermiyorum) |

---

## 2. Mağaza adı çakışma kontrolü

Kontrol yöntemi: web üzerinden App Store / Google Play araması (2026-12-09). **Kesin sonuç ancak App Store Connect'te ad rezervasyonu denenince alınır**; M0'da adı rezerve etmeyi öneriyorum.

| Ad | Google Play (MVP) | App Store (Faz 2) | Sonuç |
|---|---|---|---|
| **Steep** | Belirgin bir "Steep" odak uygulaması bulunamadı (Play aynı adı yasaklamaz ama arama karışıklığı olur) | Dolu: "Steep — Tea Timer" ([link](https://apps.apple.com/app/id6760708060)), "Steep: Tea Timer & Brew Guide" ([link](https://apps.apple.com/us/app/steep-tea-timer-brew-guide/id6751850664)), "Steep Tea Timer" ([link](https://apps.apple.com/in/app/steep-tea-timer/id6773758345)) | **Play'de kullanılabilir, iOS'ta kullanılamaz** → markayı baştan değiştirmek daha ucuz |
| **Demlik** | Eşleşme bulunamadı | Eşleşme bulunamadı | **Uygun görünüyor**, TR pazarında kullanılabilir |

Not: Depo adı `Hearthleaf-Demlik`. "Hearthleaf" sizin tercih ettiğiniz İngilizce ad ise söyleyin, onun için de çakışma kontrolü yaparım.

İngilizce ad için 3 alternatif (web aramasında aynı adlı uygulama bulunamadı):

1. **Kettlebrook** — "Kettlebrook: Brew & Focus". Köy adı gibi; kasaba temasına uyar.
2. **Steepwood** — "Steepwood: Phone-Free Focus". "Steep" kelime oyununu korur, ayırt edici.
3. **Leafhaven** — "Leafhaven: Tea Village Focus". Çay yaprağı ekonomisine bağlanır.

Önerim: **Kettlebrook** (EN) + **Demlik** (TR). Google Play'de mağaza başlığı dile göre yerelleştirilebilir; TR sayfası "Demlik: Telefonsuz Odak" olabilir. Kodda bundle id adı bağımsız tutulacak (`app.steepfocus.mobile` gibi) — ad değişirse kod etkilenmez.

---

## 3. Teknik karar: Skia vs Godot 4

| Ölçüt | Skia (RN içinde) | Godot 4 (RN'e gömülü ya da tamamen Godot) |
|---|---|---|
| Performans (144 karo + ~150 yapı/süs) | `drawAtlas` ile tek çizim çağrısında tüm sprite'lar; Reanimated paylaşılan değerlerle kaydırma/zoom UI thread'de. Orta seviye Android'de 60 fps beklenir. | Oyun motoru; bu ölçek için fazlasıyla yeterli. Ancak RN içine gömülünce ek bir render yüzeyi, ek bellek (~30–60 MB motor) ve açılış süresi. |
| Geliştirme kolaylığı | Tek dil (TS), tek test altyapısı (Jest), tek state (Zustand). İzometrik matematik ve sürükle-bırak elle yazılır (birkaç yüz satır). | Sahne editörü, tilemap, animasyon araçları hazır. Ama iki dil (GDScript/C# + TS), iki state, köprü protokolü, iki derleme hattı. |
| Native modül ihtiyacı | Skia zaten Expo uyumlu, ek native iş yok. | RN'e gömmek için topluluk paketleri (ör. react-native-godot) ya da LibGodot ile özel köprü gerekir; olgunluk düşük, Expo dev build/EAS ile bakım yükü yüksek. Tamamen Godot'ya geçmek ise RevenueCat, Supabase Auth, i18next, Sentry, expo-notifications ve kilit modülünü Godot eklentisi olarak yeniden yazmak demek. |
| Erişilebilirlik | Kasaba dışındaki tüm UI native RN → ekran okuyucu, dinamik yazı ücretsiz. Kasaba için görünmez erişilebilir katman eklenebilir. | Godot UI'si ekran okuyucuyla zayıf; WCAG/44pt şartları zorlaşır. |
| Varlık değiştirme (illüstratör) | `assets/manifest.json` → Skia Image/atlas. Basit. | Godot import pipeline'ı; manifest yine yazılabilir. |

**Öneri: Skia.** Oyun gerçek zamanlı değil, kasaba statik bir sahne + kaydırma/zoom + az animasyon. Godot'nun avantajları bu ölçekte devreye girmiyor, maliyeti ise (köprü, iki dil, erişilebilirlik) her aşamada ödeniyor. M0'da Skia ile 144 karo dolu bir "stres sahnesi" kurup orta seviye Android'de FPS ölçeceğim; 50 fps altına düşerse kararı yeniden açarım.

---

## 4. Kilit ile uygulama değiştirmeyi ayırma

> **Rev. 2:** MVP'de yalnızca §4.2'deki **Android algoritması** uygulanır. iOS bölümleri (4.1, iOS algoritması, 4.3) Faz 2 için araştırma notu olarak duruyor; M0'da iOS spike'ı yapılmayacak.

### 4.1 Bulgular
- **Apple'ın kilit durumunu izlemek için desteklediği bir API yok.** Apple DTS mühendisi (Quinn) forumda "cihaz kilit durumunu izlemenin desteklenen bir yolu yok" diyor; data protection durumunu kilit vekili olarak kullanmayı "hata" olarak niteliyor ve parolasız cihazlarda "tamamen işe yaramaz" diyor. ([forum 808006](https://developer.apple.com/forums/thread/808006))
- **`protectedDataWillBecomeUnavailable`** yalnızca parola ayarlı cihazlarda ve kilitten yaklaşık 10 sn sonra (sınıf A anahtarlarının bellekten silinmesiyle) gelir; geliştiriciler bazen hiç gelmediğini bildiriyor. ([forum 744170](https://developer.apple.com/forums/thread/744170))
- **Darwin bildirimleri** (`com.apple.springboard.lockcomplete` / `lockstate`) özel API sayılıyor ve uygulamalar bu yüzden **reddedildi**. Kullanmayacağız. ([forum 76608](https://developer.apple.com/forums/thread/76608), [76542](https://developer.apple.com/forums/thread/76542))
- **iOS 26'da yaşam döngüsü sırası değişti:** uygulama açıkken kilit tuşuna basınca `willResignActive → didBecomeActive → willResignActive → didEnterBackground` geliyor (iOS 18'de ara `didBecomeActive` yok). Bu bir sinyal olabilir ama Apple hatası olarak raporlanmış; düzeltilebilir, güvenilmez. ([forum 814895](https://developer.apple.com/forums/thread/814895))

### 4.2 Önerilen yaklaşım (App Store kurallarına uygun, yalnızca genel API'ler)
Native modül `steep-focus` (Expo Modules API, Swift/Kotlin) birkaç sinyali birleştirir ve JS'e tek bir sonuç verir: `locked | app_switch | unknown`.

**iOS algoritması:**
1. `sceneDidEnterBackground` anında `beginBackgroundTask` ile ~20 sn çalışma süresi al; monotonik zaman damgası kaydet.
2. Parola durumu: `LAContext().canEvaluatePolicy(.deviceOwnerAuthentication)` → parola yoksa `passcodeSet = false`.
3. Parola varsa: 15 sn içinde `protectedDataWillBecomeUnavailable` gelirse ya da 14. sn'de `isProtectedDataAvailable == false` ise → **locked**. (10 sn gecikme 15 sn toleransa sığar.)
4. Ek, zayıf sinyal: iOS 26 çift `willResignActive` deseni ve arka plana geçişte `UIScreen.brightness` anlık değeri → yalnızca `unknown`u çözmek için, telemetriyle doğrulanana kadar varsayılan kapalı.
5. Parola yoksa ve başka sinyal yoksa → **unknown** → K3 kararına göre **ceza yok** + ayarlarda bir kez ipucu.

**Bildirim zamanlaması (iOS'un zor kısmı):** "Çayın soğuyor" bildirimi arka plana geçişte hemen gönderilirse, kilitleyen kullanıcının ekranı bildirimle aydınlanır. Öneri: bildirimi **+3 sn** sonra gönder; kilit sinyali gelirse `removeDeliveredNotifications` ile kaldır. Faz 2'de gerçek cihazda üç seçenek ölçülecek (+0 sn aktif, +3 sn aktif, `passive` interruption level) ve sonucu raporlayacağım.

**Android algoritması (güvenilir):**
1. `onStop` anında `PowerManager.isInteractive()` false ise ekran kapanmıştır → **locked** (anlık, yayın beklemeye gerek yok).
2. Yedek olarak bağlam-kayıtlı `ACTION_SCREEN_OFF` / `ACTION_USER_PRESENT` alıcısı (manifest'te kaydedilemez; Android 14 donmuş uygulamalarda yayınları geciktirir, bu yüzden birincil sinyal 1. madde).
3. `isInteractive` true ise → uygulama değişti → bildirimi hemen göster, 15 sn sayaç.

### 4.3 Sınırlamalar (açıkça)
- iOS'ta parolasız cihazlarda kilit **güvenilir şekilde ayırt edilemez**. Bu kullanıcılar yumuşak modda kalır (K3).
- iOS'ta "Parola iste: 1 saat sonra" gibi gecikmeli ayarlarda protected data hemen kapanmaz → yine `unknown`.
- iOS uygulamayı arka planda öldürürse (bellek baskısı), dönüşte son durum kalıcı kayıttan okunur; kilit sinyali kaybolmuşsa `unknown`.
- Kabul kriteri "telefonu kilitleyip 25 dk sonra açan kullanıcı tamamlar" → MVP'de **yalnızca Android gerçek cihazda** test edilir (en az bir Pixel + bir Samsung/Xiaomi, OEM pil yönetimi farkları için). iOS kabul testi Faz 2'de.

### 4.4 Hileye dayanıklı zaman
- JS `Date.now()` ve iOS `CACurrentMediaTime` uyku sırasında durur ya da kullanıcı tarafından değiştirilebilir. Native modül **uykuyu da sayan, saat ayarından etkilenmeyen** saat verir:
  - iOS: `clock_gettime_nsec_np(CLOCK_MONOTONIC)` (Darwin'de uykuyu sayar = `mach_continuous_time`) + açılış zamanı (`sysctl kern.boottime`) ile boot kimliği.
  - Android: `SystemClock.elapsedRealtime()` + `Settings.Global.BOOT_COUNT`.
- Seans başlangıcında `{bootId, startMono}` MMKV'ye yazılır; her 30 sn ve her arka plan geçişinde kontrol noktası. Bitişte `elapsed = nowMono - startMono`. Boot kimliği değiştiyse V5.

---

## 5. Mimari

### 5.1 Katmanlar
```
┌─────────────── app/ (Expo Router ekranları) ────────────────┐
│ (tabs)/brew  (tabs)/town  (tabs)/stories  (tabs)/stats       │
│ room/[code]  settings/*  onboarding/*  consent  account      │
└──────────────┬───────────────────────────────────────────────┘
               │ hooks
┌──────────────▼──────────── src/features/ ────────────────────┐
│ session/   timer state machine, bitter rule, rewards calc    │
│ town/      iso math, Skia renderer, placement, building ops  │
│ economy/   config loader (zod), costs, shuffle bag           │
│ stories/   content loader, page unlock                       │
│ rooms/     room create/join, realtime presence               │
│ stats/     daily/weekly totals, streak                       │
│ seasons/   date-range events from config                     │
│ shop/      RevenueCat cosmetics, entitlement → skins         │
│ sync/      game_saves backup, version conflict               │
└──────────────┬───────────────────────────────────────────────┘
┌──────────────▼──────────── src/lib/ ─────────────────────────┐
│ supabase · i18n · analytics(PostHog) · sentry · storage(MMKV)│
│ notifications · haptics · audio                              │
└──────────────┬───────────────────────────────────────────────┘
┌──────────────▼──── modules/steep-focus (Expo Module) ────────┐
│ Swift + Kotlin: monotonicNow(), bootId(), lock events,       │
│ passcodeSet(), background grace evaluation                   │
└──────────────────────────────────────────────────────────────┘
(MVP: yalnızca Kotlin tarafı; Swift tarafı Faz 2)
Supabase: Auth · Postgres+RLS · Realtime (room:<id>) · Edge Functions
(delete-account, room-finalize) · pg_cron (stale rooms cleanup)
```

### 5.2 İlkeler
- **Yerel öncelikli:** tüm oyun `game_state` (Zustand + MMKV persist). İnternet yalnızca yedek, hesap ve ortak demlik için.
- **Saf iş mantığı:** ödül hesabı, acılaşma, seri, ekonomi ve izometrik matematik React'ten bağımsız saf TS fonksiyonları → kapsamlı Jest testleri.
- **Seans durum makinesi:** `idle → brewing → (away_grace) → brewing | bitter → completed | bitter | cancelled`. Her geçiş olay olarak kaydedilir (yeniden oynatılabilir, test edilebilir).
- **Config güdümlü:** `config/economy.json`, `config/seasons.json`, `assets/manifest.json`, `content/stories/<locale>/*.json`; hepsi zod şemasıyla yüklenir, bozuksa gömülü varsayılana döner.
- **Tema:** `src/theme/tokens.ts` (renk, boşluk, tipografi, radius) + açık/koyu; kültür temaları kozmetik paket olarak token + sprite seti değiştirir.

### 5.3 Kütüphaneler
CLAUDE.md yığını + şunlar: `react-native-gesture-handler` (sürükle/kaydır), `zod`, `expo-audio` (ambiyans), `expo-haptics`, `expo-keep-awake` (sadece seans ekranı açıkken isteğe bağlı). Expo **SDK 58** (en güncel kararlı, RN 0.88; [changelog](https://expo.dev/changelog/sdk-58)). Not: SDK 58'de Android release derlemelerinde R8 varsayılan açık; native modül ve RevenueCat için ProGuard kuralları M0'da doğrulanacak. (iOS'ta SceneDelegate geçişi Faz 2 notu.)

---

## 6. Veri modeli

### 6.1 Yerel (MMKV, `game_state` v1)
```ts
type GameState = {
  schemaVersion: 1;
  saveVersion: number;          // her değişiklikte +1 (bulut çakışması için)
  updatedAt: string;            // ISO, yalnızca bilgi amaçlı
  resources: { leaves: number; brick: number; wood: number; seed: number; fabric: number };
  materialBag: MaterialType[];  // karıştırılmış torba (adil rastgelelik)
  buildings: { id: string; type: BuildingType; x: number; y: number; rotation: 0|90|180|270; level: 1|2|3; skin?: string }[];
  storage: BuildingType[];      // yerleştirilmemiş
  characters: { id: CharacterId; arrivedAt: string }[];
  activeCharacterId?: CharacterId;
  storyProgress: Record<CharacterId, number>; // açılan sayfa sayısı
  stats: { days: Record<string /*YYYY-MM-DD*/, { focusMin: number; sessions: number }>; bestStreak: number; currentStreak: number; lastBonusDay?: string };
  activeSession?: ActiveSession; // bootId, startMono, plannedMin, checkpoints, awayEvents, roomId?
  pendingSync: SessionRecord[];  // çevrimdışı biten seanslar
  settings: { locale?: 'en'|'tr'; sound: boolean; music: boolean; haptics: boolean; theme: 'system'|'light'|'dark'; units: 'auto' };
  consent: { analytics: boolean; crash: boolean; decidedAt?: string };
};
```

### 6.2 Supabase (migrations)
| Tablo | Sütunlar | Not |
|---|---|---|
| `profiles` | `id uuid pk = auth.uid`, `display_name text (2–24)`, `locale`, `created_at` | |
| `game_saves` | `user_id pk`, `state jsonb`, `version int`, `updated_at`, `backup_state jsonb`, `backup_version int` | Eski kayıt `backup_*` sütunlarına taşınır (V: "daha yeni kazanır, eskisi yedek"). |
| `sessions` | `id uuid pk` (istemci üretir, idempotent), `user_id`, `started_at`, `planned_min`, `completed_min`, `result enum(completed,bitter,cancelled)`, `room_id null` | |
| `rooms` | `id`, `code char(6) unique`, `host_id`, `starts_at`, `planned_min`, `status enum(waiting,brewing,finished,expired)`, `max_members int default 30` | Kod: karışmayan karakterler (0/O, 1/I yok). |
| `room_members` | `room_id`, `user_id`, `result enum null`, `joined_at`, pk(room_id,user_id) | |
| `reports` | `id`, `reporter_id`, `target_user_id`, `room_id`, `reason`, `created_at` | UGC moderasyonu |
| `blocks` | `blocker_id`, `blocked_id` | |

**Görünüm:** `room_members_public` → `room_id, user_id, display_name, finished boolean (= result='completed')`. Diğer üyeler yalnızca bunu okur; `bitter/cancelled` ayrımı görünmez (V9).

### 6.3 RLS özeti (her tabloda açık, pgTAP testleriyle)
- `profiles`: herkes kendi satırını okur/yazar; aynı odadaki üyelerin yalnızca `display_name`'i görünüm üzerinden.
- `game_saves`, `sessions`: yalnızca `user_id = auth.uid()`.
- `rooms`: üyeler ve host okur; yalnızca host oluşturur/günceller; koda göre katılım `join_room(code)` RPC (security definer) ile — tablo taranamaz.
- `room_members`: kişi kendi `result`ını yazar (bir kez, `brewing`/`finished` sırasında); başkasının satırını okuyamaz, yalnızca görünümü.
- `reports`: yalnızca ekleme; okuma servis rolüne.
- `pg_cron`: 24 saati geçen odaları `expired` yapar, 30 gün sonra siler.
- Edge Function `delete-account`: auth kullanıcısı + tüm satırlar (uygulama içi hesap silme).

### 6.4 Realtime
Kanal `room:<room_id>`: **Presence** (kim odada, kim demliyor) + **Broadcast** (`member_finished`). Kalıcı sonuç `room_members`'a yazılır; Realtime yalnızca canlı görünüm. Herkes bitirdiyse `room-finalize` (Edge Function ya da trigger) ortak bonusu işaretler; istemci bir sonraki eşitlemede bonusu alır.

### 6.5 Kayıt çakışması
- Yükleme: `upsert ... where game_saves.version < :incoming` (koşullu). Sunucu daha yeniyse istemciye "sunucu kaydı daha yeni" döner.
- İndirme: daha yüksek `version` kazanır; kaybeden durum yerelde `game_state_backup` olarak, sunucuda `backup_state` olarak saklanır. Ayarlar → "Yedeği geri yükle".
- Seanslar `sessions` tablosuna ayrı ve idempotent gider; kaynaklar kayıtla, istatistikler seanslardan yeniden hesaplanabilir.

---

## 7. Temel iş mantığı (test edilecek kurallar)

1. `elapsedMin = floor((nowMono − startMono) / 60000)`; boot değişirse V5.
2. Ödül: `leaves = floor(min × 0.4)`, `materials = floor(min / 25)` torbadan; acı/iptal → ikisi de `floor(x/2)`.
3. Günün ilk tamamlanan seansı: `+10 yaprak + 1 hedef malzeme` (bir sonraki önerilen yapının eksik malzemesi; yoksa torbadan).
4. Malzeme torbası: 4 malzemenin karıştırılmış listesi; boşalınca yeniden doldurulur → 4 çekilişte her malzeme en az bir kez.
5. Acılaşma: arka planda geçen süre > 15 sn **ve** sonuç `app_switch` → `bitter`; `locked`/`unknown` → devam.
6. Seri: o gün (04:00 dönümlü) en az bir tamamlanan seans. Kaçırılan gün seriyi bitirir ama "en uzun seri" korunur; ceza dili yok ("Yeni bir demlik, yeni bir seri").
7. Ortak bonus: odadaki herkes `completed` → herkese `+5 yaprak + 1 malzeme`.

---

## 8. Ekonomi (önerilen `config/economy.json`, ilk 7 gün)

**Varsayım:** en az oynayan kullanıcı günde **1 × 25 dk** tamamlar → günde **20 yaprak** (10 seans + 10 bonus) ve **2 malzeme** (1 torba + 1 hedef). Hedef: bu kullanıcı bile her gün bir yeni yapı açabilsin.

| Gün | Açılan yapı | Boyut | Maliyet | Kümülatif yaprak harcaması | Min. kullanıcının kümülatif yaprağı | Gelen karakter |
|---|---|---|---|---|---|---|
| 0 (açılış) | Çay ocağı / Tea stove | 2x2 | Ücretsiz | 0 | 0 | **Mira, çay ustası** (hikâye hemen başlar) |
| 1 | Çiçek tarhı / Flower bed | 1x1 | 15 yaprak + 1 tohum | 15 | 20 | |
| 2 | Çeşme / Fountain | 1x1 | 20 yaprak + 1 tuğla | 35 | 40 | |
| 3 | Fırın / Bakery | 2x2 | 20 yaprak + 1 ahşap | 55 | 60 | **Fırıncı Tomas** |
| 4 | Kedi evi / Cat house | 1x1 | 20 yaprak + 1 kumaş | 75 | 80 | (kedi, ambiyans) |
| 5 | Kütüphane / Library | 2x2 | 20 yaprak + 1 ahşap | 95 | 100 | **Kütüphaneci Ines** |
| 6 | Bostan / Vegetable patch | 2x1 | 20 yaprak + 1 tohum | 115 | 120 | |
| 7 | Çay bahçesi oturağı / Tea garden bench | 2x1 | 25 yaprak + 1 kumaş | 140 | 140 | |

Kullanıcı türlerine göre 7. gün sonu:

| Profil | Günlük | 7 günde yaprak | Yapılara sonra kalan | Torba malzemesi (seviye için) |
|---|---|---|---|---|
| Hafif (1×25 dk) | 20 | 140 | 0 | 7 |
| Düzenli (2×25 ya da 1×50) | 30 | 210 | 70 (≈2 seviye) | 14 |
| Yoğun (90 + 25 dk) | 56 | 392 | 252 (≈5–6 seviye) | 28 |

- **Seviye atlama:** Sv2 = taban yaprak × 2 + o yapının malzemesinden 2; Sv3 = × 3 + 4. Seviye görsel ve ambiyans (daha çok kuş, ışık) kazandırır, avantaj vermez.
- **8. günden sonra:** çay evi pavyonu, fener yolu, köprü, mevsimlik yapılar: 40–80 yaprak + 2–4 malzeme; yeni karakterler sonraki içerik güncellemeleri.
- Hikâye hızı: 3 karakter × 12 sayfa = 36 sayfa; hafif kullanıcı günde 1 sayfa → ~5 haftalık içerik.
- Simülasyon: M2'de `scripts/simulate-economy.ts` üç profili 30 gün koşturup tabloyu CI'da doğrular (her gün ≥1 yapı açılabilir mi testi).

---

## 9. Varlık manifesti (`assets/manifest.json`)
```json
{
  "tile": { "baseWidth": 128, "baseHeight": 64 },
  "assets": [
    { "id": "building.tea_stove.l1", "file": "buildings/tea_stove_l1.png", "footprint": [2, 2],
      "size": [256, 192], "anchor": [128, 176], "layer": "buildings",
      "frames": { "idle": { "count": 1, "fps": 0 }, "steam": { "count": 6, "fps": 8 } } }
  ]
}
```
Katmanlar: `ground → decor_low → buildings → characters → fx → ui_overlay`. MVP'de dosya yoksa renderer aynı kimlik için geometrik yer tutucu çizer (renkli izometrik kutu + etiket). İllüstratör yalnızca PNG'yi aynı yola koyar.

---

## 10. Aşama görev listesi

Her aşama sonunda: derleme + testler yeşil, `CHANGELOG.md`, 5 maddelik özet, telefonda deneme adımları, bilinen sorunlar.

### M0 — Kurulum ve teknik doğrulama
- [ ] Depo, Expo SDK 58 + TS strict + Expo Router, ESLint/Prettier, Jest+RNTL, Husky/commitlint
- [ ] Klasör yapısı, tema tokenları (açık/koyu), i18n (EN/TR, cihaz diline göre), Sentry + PostHog iskeleti (rıza kapısı)
- [ ] EAS profilleri (development, preview, production), **Android** dev build (iOS derlemesi Faz 2)
- [ ] Supabase projesi + ilk migration (profiles) + RLS test altyapısı (pgTAP)
- [ ] **Skia stres sahnesi**: 144 karo dolu + 150 yer tutucu sprite, kaydırma/zoom; orta seviye Android'de FPS ölçümü ve rapor
- [ ] **Kilit spike'ı (Android)**: `steep-focus` Kotlin prototipi; `isInteractive` + `SCREEN_OFF/USER_PRESENT` sinyallerinin gerçek cihazlarda (Pixel, Samsung, Xiaomi) ölçüm tablosu; gelen arama davranışı
- [ ] Google Play Console uygulama kaydı ve paket adı (adı kesinleştirdikten sonra)

### M1 — Seans
- [ ] Demleme ekranı: 25/50/90/özel, Skia demlik animasyonu (buhar, koyulaşan renk), sade seans ekranı
- [ ] Monotonik zamanlayıcı + kontrol noktaları + boot tespiti
- [ ] Acılaşma kuralı, 15 sn tolerans, "çayın soğuyor" bildirimi, bitiş bildirimi, izinleri ihtiyaç anında isteme
- [ ] `steep-focus` native modül, Android üretim sürümü + birim testleri (Kotlin mantık testleri + JS mock); iOS'ta güvenli `unknown` dönüşü
- [ ] Ödül hesabı ve istatistikler (günlük/haftalık, seri) — kapsamlı testler
- [ ] Haptik, ambiyans/kuş sesi (kapatılabilir), boş/yükleme/hata durumları

### M2 — Kasaba ve ekonomi
- [ ] İzometrik matematik (ekran↔ızgara, derinlik sıralama), Skia atlas renderer, kaydırma/zoom
- [ ] Yapı kurma, sürükle-bırak, döndürme, çakışma kontrolü, depo, seviye atlama
- [ ] `economy.json` + zod, malzeme torbası, ekonomi simülasyon betiği
- [ ] Manifest yükleyici + yer tutucu renderer
- [ ] Tablet iki sütun (kasaba + yapı paneli), kasaba için erişilebilir liste alternatifi
- [ ] FPS ölçümü (144 karo dolu) ve rapor

### M3 — Karakterler ve hikâyeler
- [ ] Karakter geliş kuralları, aktif karakter seçimi, sayfa açma
- [ ] Hikâye okuyucu (dinamik yazı boyutu, ekran okuyucu)
- [ ] İçerik: 3 karakter × 12 sayfa (80–120 kelime) **önce EN, sonra TR**; içerik şema doğrulama testi (kelime sayısı, eksik çeviri)

### M4 — Yerel ritim ve mevsimler (Rev. 4; eski "Hesap, bulut, ortak demlik" iptal)
- [ ] "Bir arama mı geldi?" kurtarma (V7): acı sonuçta günde 1 kez demi kaldığı yerden sürdürme
- [ ] `content/seasons.json`: dört mevsim + bayramlar (yıl yıl tarihli), köy renk tonu, bayram kartı, bayram harmanları
- [ ] Günlük hatırlatma bildirimi (isteğe bağlı, saat seçilebilir, izin ihtiyaç anında)
- [ ] Haftalık odak grafiği
- [ ] "Verilerimi sil": tüm yerel verileri uygulama içinden sıfırlama (KVKK/GDPR)
- [ ] Supabase istemcisi, migration'lar ve DB CI işinin kaldırılması

### M5 — Gelişmiş özellikler ve yayın hazırlığı (Rev. 4)
- [x] Niyet etiketleri (Ders, İş, Okuma, Üretim, Dinlenme) ve 30 günlük odak dağılımı
- [x] 19 rozet (kalıcı), aylık takvim ısı haritası, defteri metin olarak paylaşma
- [x] Demlerken isteğe bağlı semaver sesi (kendi üretimimiz, CC0)
- [x] Üretim profili: geliştirici araçları kapalı, mikrofon izni engelli
- [x] `docs/store/`: mağaza metni EN+TR, gizlilik politikası ve koşullar EN+TR (taslak), Data safety tablosu, inceleme notu, yayın listesi, tanıtım görseli ve telefon ekran görüntüleri
- [ ] RevenueCat kozmetik paketler: **ertelendi** (yeni kütüphane ve ücretlendirme kararı kullanıcıda)
- [ ] (Faz 2) App Store Privacy Nutrition Label, App Store inceleme notu
- [ ] Gerçek cihaz test raporu (kullanıcıda)

### v1.1 — Gece demi, demlik zinciri, ana ekran widget'ı (kullanıcı seçimi 2026-12-10)
- [x] Gece demi: 15/30/45 dk, karanlık palet, 10 dk'da sönen ses, bitiş bildirimi yok, sabah hediyesi (+1 malzeme), Mehtap rozeti
- [x] Demlik zinciri: 2–4 × 25 dk, 5 dk mola (kendiliğinden biter), bildirimler baştan planlanır, tam zincirde +10 yaprak, Uzun zincir rozeti
- [x] Ana ekran widget'ı: kendi Kotlin kodumuz (`modules/steep-focus`), bugünkü bardak/dakika, seri, `semaver://brew?start=25` ile tek dokunuş demleme, Ayarlar'dan ekleme
- [ ] Sistem parlaklığını kısma (yeni kütüphane `expo-brightness` gerekir; sorulacak)

---

## 11. Riskler
| Risk | Etki | Önlem |
|---|---|---|
| (Faz 2) iOS kilit tespiti güvenilmez | Haksız acılaşma | Yumuşak mod, telemetri, "arama geldi" kurtarma |
| Gelen arama Android'de uygulama değiştirme gibi görünür | Haksız acılaşma | "Arama geldi" kurtarma butonu (V7) |
| Android OEM pil optimizasyonları (Xiaomi, Samsung) | Bildirim gecikmesi | Kazanç monotonik saatle; bildirim sadece hatırlatma |
| ~~Ortak demlik + çocuk kullanıcı~~ | — | Rev. 4: ortak demlik kapsam dışı |
| İçerik çeviri kalitesi | TR metin doğal değil | TR çevirisi M3'te sizin gözden geçirmenize sunulur |

---

## 12. Onay

Onaylarsanız: K1–K6 önerilerimle, ★ varsayımlarla ve **yalnızca Android** kapsamıyla M0'a başlarım. Değiştirmek istediğiniz madde numarasını yazmanız yeterli.
