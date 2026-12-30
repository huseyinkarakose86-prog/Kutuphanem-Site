# Kütüphanem Web Platformu — İlk Test Sürümü

Bu geliştirme web-platform-v1 dalındadır.

- giris.html: e-posta/şifre giriş ve kayıt, Google OAuth başlangıcı
- app.html: oturum korumalı ilk kullanıcı paneli
- assets/js/: ortak Supabase istemcisi, kimlik doğrulama ve panel verileri

Üretim alan adına yayınlamadan önce Supabase Auth URL Configuration içine https://kutuphanem.org.tr/app.html ve https://kutuphanem.org.tr/giris.html yönlendirmeleri eklenmeli; Google OAuth web callback ayarı ayrıca doğrulanmalıdır.
