# Ałek’ryŧhæ Nexus · Genesis Seed 0.1

TheDEvorger'ın GitHub ile bağlantılı kişisel mühendislik arşivi. Ücretsiz GitHub Pages için bağımlılıksız, statik HTML/CSS/ESM uygulaması; EN/TR/DE, Obsidian/Parchment temaları ve erişilebilir proje kataloğu.

## Windows'ta başlat

Node.js 22 kur (https://nodejs.org/), `BASLAT.bat` dosyasını aç. Alternatif: `npm start`, ardından http://localhost:4173. Paket yüklemek gerekmez. `file://` yerine yerel sunucuyu kullan; Ctrl+C ile durdur.

## Çalışan özellikler

- Gerçek açık GitHub depoları, arama, dil filtresi, sıralama, yıldız/takipçi sayıları ve açık veri kaynağı/zamanı.
- Proje detaylarında dil, yıldız/çatal, güncelleme, arşiv/çatal durumu ve güvenli README görünümü. Klavyeyle aç/kapat, Tab/Shift+Tab döngüsü, Escape ve odağın geri dönmesi.
- İstek üzerine sürüm ve indirme kataloğu: etiketler, ön sürümler, dosya adında arama, dosya boyutları ve güvenilir GitHub bağlantıları. Otomatik indirme yok.
- GitHub'ın birincil dil etiketlerinden üretilen teknoloji atlası; depo sayısı/payları, bilinmeyen diller ve kısmi kapsam açıklaması. Dil seçimi proje filtresini çalıştırır; yetkinlik veya sertifika iddiası oluşturmaz.
- Açık etkinlik gözlemevi: yalnızca katalogda doğrulanan sahibine ait açık depolardaki GitHub olayları; kategori sayıları ve tarihler istek üzerine yüklenir. Son 30 günden en fazla 300 olay, 6 saate kadar gecikme; commit, üretkenlik veya tam katkı geçmişi ölçüsü değildir.
- Mevcut plandan derlenen çok dilli yol haritası: kullanılabilir işler, içerik/varlık bekleyen adımlar ve planlanan özellikler ayrılır; teslim tarihi uydurulmaz.
- Hata, eksik içerik ve yeniden deneme akışları; kalıcı dil/tema ayarları. Mobil ve masaüstü, üç dil ve iki tema için otomatik tarayıcı kontrolleri.
- Yapılandırılmış Pages adresinden üretilen kanonik URL, sitemap, robots, Open Graph/Twitter ve WebSite meta verisi; mevcut geçici geometriden türetilen paylaşım görseli.

README kaynak dilinde kalır. Başlık, paragraf, liste, alıntı, kod, vurgu ve güvenilir bağlantılar desteklenir. HTML metin olarak gösterilir; görseller açıklama veya elle açılan GitHub bağlantısı olur. Tam GitHub Markdown uyumluluğu iddia edilmez. Büyük/karmaşık içerik sınırı aşarsa kaynak GitHub üzerinden açılabilir.

## Veri ve gizlilik

6 Aralık 2026 tarihindeki gerçek yayında 14 açık depo ve 98 takipçi doğrulandı. Kayıt, yayın işinde API üzerinden yenilenir; canlı sayılar zamanla değişebilir.

5 Aralık 2026 tarihinde canlı senkronizasyon doğrulandı: 13 açık depo, 98 takipçi; kayıt tam olarak işaretli. Bu sayılar kayıt anına aittir ve zamanla değişir. `site/data/github.json` gerçek API çıktısıdır; test verileri yalnızca testlerde bulunur. Bilinmeyen değerler sıfır yerine çizgiyle gösterilir. Tarihsel beş depolu başlangıç listesi güncel kayıtla değiştirildi.

24 saat içinde alınmış geçerli kayıt ziyaret başına katalog isteğini önler. Kayıt eksik/eski/geçersizse tarayıcı açık API'yi dener; hata halinde kayıtlı katalog korunur ve durum açıklanır. Proje README'si açıldığında ve sürümler genişletildiğinde veya açık etkinlikler istendiğinde ayrıca GitHub'a istek yapılır; bu, ziyaretçinin IP adresini GitHub'a iletir. İsteklerde tarayıcı kimlik bilgisi veya token kullanılmaz. Çerez, izleme betiği ve dış font yok; localStorage yalnızca dil/tema içindir.

Katalog en fazla 20×100 depo; proje sürümleri en fazla 5×100 sürüm, sürüm başına 100 ve toplam 2.000 dosya içerir. Elenen kayıtlar ve sınırlara ulaşılması kısmi kapsam olarak gösterilir. API sınırı/ağ hatası başarı gibi sunulmaz. Ayrıntılar: [mimari](docs/ARCHITECTURE.md), [güvenlik](docs/SECURITY.md).

## Komutlar

| Komut | İşlev |
|---|---|
| `npm start` | 127.0.0.1:4173 üzerinde yerel önizleme |
| `npm test` | Node testleri |
| `npm run browser:check` | Kurulu Chrome/Edge/Chromium ile bağımlılıksız tarayıcı kontrolleri |
| `npm run sync` | Gerçek açık GitHub verisini atomik kaydeder; hata halinde kayıt korunur ve çıkış kodu 1 olur |
| `npm run metadata` | `NEXUS_SITE_URL` ortam değişkenindeki doğrulanmış Pages adresinden SEO dosyalarını üretir; varsayılan URL yok |
| `npm run share:card` | Mevcut astrolabdan SVG ve 1200×630 PNG paylaşım görselini yeniden üretir; kurulu Chrome/Edge gerekir |

Tarayıcı bulunamazsa `NEXUS_BROWSER` ile çalıştırılabilir dosyanın yolunu belirt. İsteğe bağlı `NEXUS_SCREENSHOT_DIR` yerel test görsellerini/JSON raporunu kaydeder; örneğin `.qa-artifacts`. Testler gerçek veri kataloğunun üzerine yazmaz. `GITHUB_TOKEN` isteğe bağlıdır ve yalnızca terminal/CI katalog senkronizasyonu içindir; hiçbir token siteye eklenmez.

## GitHub Pages

[Canlı site](https://thedevorger.github.io/) · [Kaynak deposu](https://github.com/TheDEvorger/thedevorger.github.io). Owner, 6 Aralık 2026 tarihinde bu açık depoya push ve mevcut sürümün yayını için izin verdi. GitHub Actions üzerinden yayın başarıyla tamamlandı; gerçek HTTPS sitesi ve 16/16 canlı tarayıcı kontrolü doğrulandı.

Yerel Git kimliği yalnızca bu depoda GitHub noreply adresini kullanır. Mevcut sistem kimliği/oturum kapsamı değiştirilmez. `.qa-artifacts`, ortam dosyaları, yerel araçlar ve kimlik bilgileri Git kapsamı dışındadır. Açık deponun kaynak kodu, testleri ve belgeleri herkesçe görülebilir; Pages artifact'ı yalnızca `site/` içeriğidir.

İş akışı testleri ve tarayıcı kontrollerini çalıştırır, gerçek açık veriyi senkronize eder, `configure-pages` tarafından bildirilen `base_url` üzerinden SEO dosyalarını üretir ve site artifact'ını yükler. Bir adım başarısızsa yayın durur; önceki başarılı yayın korunur. Actions bağımlılıkları resmî depolardaki doğrulanmış tam commit SHA'larına sabitlenmiştir. Yerel uygulama ve testler Node 22, Actions çalıştırma altyapısı Node 24 kullanır.

Depo güvenlik ayarları: secret scanning ve push protection etkin; varsayılan workflow token'ı salt okunur; PR onayı verme yetkisi kapalı; yalnızca GitHub'a ait Actions kullanılabilir; tam SHA sabitlemesi zorunlu; dış katkı çalıştırmaları owner onayına bağlıdır. `github-pages` ortamı yalnızca `main` dalından yayın kabul eder. HTTPS zorunludur; HTTP istekleri HTTPS adresine yönlenir. `main` dalında yönetici dahil force-push ve silme engellenir. Yayın işine yalnızca Pages yazma ve OIDC yetkileri verilir; checkout kimlik bilgisi kalıcılaştırılmaz.

Push/main, elle çalıştırma ve günde iki defa (05:23/17:23 UTC) yenileme tanımlıdır; zamanlama gecikebilir. SEO üreticisi hesap ana yolu ve proje yollarında çalışır; özel alan adları ayrıca açık yapılandırma gerektirir. Dil ayarları ayrı URL olmadığı için hreflang sayfaları üretilmez.

Resmî rehberler: [Pages yayın kaynağı](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [Actions güvenliği](https://docs.github.com/en/actions/reference/security/secure-use), [GitHub README API](https://docs.github.com/en/rest/repos/contents#get-a-repository-readme), [sürümler API'si](https://docs.github.com/en/rest/releases/releases#list-releases).
## Doğrulama ve kalan işler

Node 22.23.5 üzerinde 62/62 test ve Chrome'da 20/20 senaryo geçti. 360/1280px, EN/TR/DE, iki tema, klavye, zararlı README, indirme bağlantıları ve ağ hataları kontrol edildi. Kontrast ölçümleri ve kapsam sınırları: [docs/QA.md](docs/QA.md). Ayrıca gerçek GitHub CI/Pages çalışmaları ve 16 canlı tarayıcı kontrolü geçti. Tam WCAG uygunluğu iddia edilmez.

Yayın doğrulandı (NEX-007); onaylı çok dilli CV (NEX-104) bekliyor. Mevcut metin ve geçici geometri, bu sürümü yayımlama izni kapsamında korunuyor; kanonik glif iddiası yok. Makaleler, onaylı demolar ve kanonik 240 glif sonraki dilimlerdir. Sahte CV, tarih, metrik veya glif eklenmez; [TASKS.md](TASKS.md) durumları ve [docs/DECISIONS.md](docs/DECISIONS.md) kararları açıklar.

## Ajanlar

Codex: AGENTS.md; Claude Code: CLAUDE.md. Ardından PROJECT.md, TASKS.md ve docs/ dosyalarını oku. Rol dosyaları kendiliğinden çalışan personel değildir. Bu geliştirme diliminde GitHub entegrasyonu, güvenlik/mimari ve QA uzman ajanları gerçekten çalıştırıldı; roller `.claude/agents`, yeniden kullanılabilir skill'ler `.agents/skills` içindedir.
