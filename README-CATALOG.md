# Kütüphanem — Ortak katalog ve keşif MVP

Bu dal, mevcut web platformuna herkese açık kitap/yazar araması ekleyen ilk keşif prototipidir.

## Özellikler
- Oturum açmadan kitap ve yazar araması.
- Google Books ve Open Library arama kaynakları.
- Ortak Kütüphanem kataloğunda ISBN/başlık/yazar araması.
- Giriş yapmış kullanıcının seçtiği kitabı kendi `library_books` tablosuna eklemesi.
- Kitap eklenirken ISBN mevcutsa ortak kataloğa da katkı kaydı yazılması.

## Kurulum
1. Supabase SQL Editor'da `sql/001_public_book_catalog.sql` dosyasını çalıştırın.
2. Yerel web sunucusunu çalıştırın ve `kesfet.html` sayfasını açın.
3. Kitap/yazar aramasını oturumsuz deneyin.
4. Giriş yapıp bir kitap eklemeyi test edin.

## Önemli
- Android uygulama dosyaları değiştirilmemiştir.
- Mevcut `library_books` kayıtları silinmez veya değiştirilmez.
- Ortak katalog kullanıcıların kişisel kitaplığından ayrıdır.
- Google Books ve Open Library sonuçlarındaki ISBN, sayfa, baskı ve kapak bilgileri her baskı için kesin olmayabilir; kullanıcıya eklemeden önce kontrol imkânı sağlanmalıdır.
- Bu prototipte kitap keşfi dış kataloglardan doğrudan tarayıcı üzerinden yapılır. Üretim sürümünde arama proxy/cache, kaynak önceliği, mükerrer kayıt birleştirme ve moderasyon ayrıca ele alınmalıdır.
