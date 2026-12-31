# Kütüphane Öğrenci Takip Sistemi

BGP 201 Mobil Programlama dönem projesi 2026-2027 Güz

Ad Soyad 250408406

## Uygulamanın amacı

Kütüphanede çalışan görevli için yaptığım bir uygulama. Kütüphanede hangi kitaplar var hangi öğrenciler kayıtlı kim hangi kitabı aldı ve kim geç getirdi bunları telefondan takip edebiliyor. Her görevli kendi hesabıyla giriyor ve sadece kendi verilerini görüyor

## Özellikler

- Kayıt olma giriş yapma ve çıkış yapma var
- Kitap eklerken ISBN yazıp butona basınca kitabın adı ve yazarı kendiliğinden geliyor
- Kitap kapağını kamerayla çekebiliyorsun ya da galeriden seçebiliyorsun
- Kitaplarda isim yazar veya ISBN ile arama yapılıyor rafta olanlar ve bitenler diye filtre de var
- Öğrenci eklerken numara 10 haneli mi mail doğru mu diye kontrol ediyor
- Öğrenciler bölümlerine göre gruplu çıkıyor isim veya numarayla aranabiliyor
- Kitap ödünç verilebiliyor süresi 14 gün sonra iade alınabiliyor
- Ödünçler ekranında aktif olanlar gecikenler ve iade edilenler ayrı ayrı görünüyor
- Kitap sayısı artırılıp azaltılabiliyor kitap ve öğrenci silinebiliyor ama öğrencide kitap varsa silinmiyor
- Özet ekranında kaç öğrenci kaç kitap var kaç kitap ödünçte kaç tanesi gecikmiş görünüyor

## Kullandığım şeyler

- React Native Expo ve TypeScript
- React Navigation ekranlar arası geçiş ve alt menü için
- Firebase giriş sistemi ve Firestore veritabanı için
- AsyncStorage uygulamayı kapatıp açınca tekrar giriş yapmak gerekmesin diye
- expo-image-picker ve expo-image-manipulator kapak fotoğrafı için fotoğrafı küçültüp kaydediyorum çünkü Firestore da kayıt boyutu sınırlı
- Open Library API ISBN den kitap bilgisi ve kapak resmi almak için anahtar istemiyor https://openlibrary.org/dev/docs/api/books

## Klasörler

- src/screens ekranlar
- src/components buton kart arama kutusu gibi birçok yerde kullandığım parçalar
- src/context giriş bilgisi ve kitap öğrenci ödünç verileri
- src/services Firebase Open Library ve kamera işlemleri
- src/navigation menüler ve ekran geçişleri
- src/utils form kontrolleri arama ve tarih işlemleri
- src/constants renkler yazı boyutları ve örnek veriler
- src/types veri tipleri

## Nasıl çalıştırılır

Önce paketleri kurmak lazım

```
npm install
```

Firebase bilgileri .env dosyasında duruyor bu dosya GitHub a yüklenmiyor. Çalıştırmak için .env.example dosyasını .env diye kopyalayıp kendi Firebase bilgilerinizi yazmanız lazım. Firebase de Email Password girişi açık olmalı Firestore kurallarına da docs/firestore.rules dosyasındakiler yazılmalı

```
npx expo start
```

Sonra telefondan Expo Go ile açılıyor. Ben Codespaces te çalıştığım için npx expo start --tunnel ile açtım

İlk girişte listeler boş geliyor Özet sekmesindeki Örnek Verileri Yükle butonuna basınca birkaç kitap ve öğrenci ekleniyor

Firestore da veriler böyle duruyor

```
users/kullanıcı id/books     kitaplar
users/kullanıcı id/students  öğrenciler
users/kullanıcı id/loans     ödünç kayıtları
```

Ödünç verince kitabın raftaki sayısı azalıyor iade alınca artıyor. Bu ikisini transaction ile yaptım ki biri olup öbürü olmama durumu olmasın

## Ekran görüntüleri

| Giriş | Kitaplar | Kitap detayı |
|---|---|---|
| ![](docs/screenshots/01-giris.jpeg) | ![](docs/screenshots/02-kitaplar.jpeg) | ![](docs/screenshots/03-kitap-detay.jpeg) |

| Yeni kitap | Öğrenciler | Ödünçler |
|---|---|---|
| ![](docs/screenshots/04-yeni-kitap.jpeg) | ![](docs/screenshots/05-ogrenciler.jpeg) | ![](docs/screenshots/06-oduncler.jpeg) |

| Özet |
|---|
| ![](docs/screenshots/07-ozet.jpeg) |

## Demo videosu

VIDEO_LINKI_BURAYA

## Yapay zeka kullanımı

Projeyi yaparken Claude dan yardım aldım. Yönergeyi anlamak ve haftalara bölmek kodun büyük kısmını yazmak Firebase ve Expo kurulumunda takıldığım yerler ve aldığım hatalar için kullandım. Kodları her hafta kendi repoma ekledim telefonda deneyip çalışıp çalışmadığına baktım ve dosyaların ne yaptığını öğrenmeye çalıştım
