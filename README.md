# İrfaniye Akademi Öğrenci Takip Sistemi

Yoklama, izin, Kur'an ve akademik takip ile veli paneli. Vue 3, Vite, Tailwind CSS 4, Pinia ve Firebase Realtime Database kullanır; Vercel'de yayınlanır.

## Geliştirme

```bash
npm install
npm run dev      # TEST Firebase projesine bağlanır
npm test         # iş kuralları
npm run build    # dist/
```

## Firebase ayarları

| Dosya | Proje | Ne zaman |
| --- | --- | --- |
| `.env.development` | Test (`irfaniye-40454`) | `npm run dev` |
| `.env.production` | Canlı (`irfaniye-takip-88e84`) | `npm run build` ve Vercel |

Canlı projede `firebase/database.rules.json` yayınlanmadan yeni sürümde giriş yapılamaz. Kurallar yayınlanınca eski site veriye erişemez; ikisi aynı anda değiştirilmelidir.

## Giriş

Personel `/login` adresinden e-postayla, veli `/veli/login` adresinden e-posta veya cep telefonuyla girer. İki yol da aynı hesaba ve şifreye açılır. Hesapları yönetici, Personel ve Veliler ekranlarından açar; unutulan şifre yerine oradan yenisi verilir.

Yeni bir Firebase projesinde sırayla:

1. Authentication > Sign-in method > Email/Password seçeneğini açın.
2. `firebase/database.rules.json` içeriğini Realtime Database > Rules bölümüne yapıştırıp yayınlayın.
3. Hemen `/login` adresini açıp ilk yönetici hesabını oluşturun. Kurulum ekranı ilk açana aittir ve bir kez çalışır.

Kurallar `firebase/build-rules.js` dosyasından `npm run rules` ile üretilir; JSON'u elle değiştirmeyin.

## Roller

| Rol | Gördüğü |
| --- | --- |
| Yönetici | Her şey; öğrenci, veli, personel ve ayar yönetimi |
| Personel | Yalnızca verilen yetkilerin ekranları; kendi öğrencileri veya tümü |
| Veli | Ayrı panel (`/veli`), yalnızca kendisine bağlı öğrenciler |

Yetkiler hem arayüzde hem veritabanı kurallarında uygulanır.

## Klasörler

- `src/lib`: iş kuralları (devam, telafi, net, puan); arayüzden bağımsız, testleri `tests/` içinde
- `src/services`: Firebase bağlantısı, veritabanı ve giriş
- `src/stores`: oturum, veri, bildirimler
- `src/views`, `src/components`: ekranlar ve ortak parçalar

## Veritabanı

Tüm veriler `irfaniye_v2` kökü altındadır; eski sistemin `irfaniye_data` düğümüne dokunulmaz.

| Yol | İçerik |
| --- | --- |
| `settings`, `hadisler`, `duties/{tarih}` | Kurum ayarları, pano içeriği |
| `users/{uid}` | Giriş hesabının rolü ve bağlı olduğu personel veya veli |
| `logins/{özet}` | E-posta veya telefonun özeti ve ait olduğu hesap |
| `staffStudents`, `contacts` | Öğrenci ve veli kayıtlarından türetilir; personelin kendi öğrencilerine erişimi için |
| `staff/{id}`, `staffNames/{id}` | Personel ve yetkileri; velilerin gördüğü ad listesi |
| `students/{id}`, `parents/{id}` | Öğrenciler; veliler ve bağlı öğrencileri |
| `attendance/{öğrenci}/{tarih}/{vakit}`, `taken/{tarih}/{vakit}` | Yoklama; yoklamayı kimin aldığı |
| `records/{öğrenci}` | Notlar, izin, af, Kur'an, test, deneme, değerlendirme |
| `tests/{id}`, `exams/{id}` | Test ve deneme tanımları |

Öğrenciye ait her şey öğrenci kimliği altında durur; böylece kurallar veliyi kendi öğrencisiyle sınırlayabilir.
