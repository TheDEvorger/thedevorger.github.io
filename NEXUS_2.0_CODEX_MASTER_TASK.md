# Ałek’ryŧhæ Nexus 2.0
## Codex Master Implementation Brief

**Proje sahibi:** TheDEvorger  
**Mevcut site:** https://thedevorger.github.io/  
**Kaynak:** https://github.com/TheDEvorger/thedevorger.github.io  
**Hedef:** Genesis Seed 0.1 → Nexus 2.0  
**Talimat tarihi:** 2026-12-06  
**Belge türü:** Uygulama talimatı, ürün gereksinimleri, teknik mimari ve kabul kriterleri  
**Durum:** Uygulanacak görev; tamamlanmış geliştirme veya yeni yayın yetkisi değildir.

---

## 0. Codex'e doğrudan talimat

Bu görevi Principal Software Engineer, Product Designer ve QA Lead sorumluluğuyla yürüt. Yalnızca öneri, tasarım taslağı veya örnek kod üretme. Mevcut repository üzerinde gerçek, çalıştırılabilir, test edilmiş iyileştirmeler yap. Kullanıcının mevcut çalışmalarını ve projenin özgün kimliğini koru.

Öncelikle repository içindeki `AGENTS.md`, `PROJECT.md`, `TASKS.md`, `README.md`, `CLAUDE.md`, `docs/`, `.agents/skills/`, `.claude/agents/`, `package.json`, `.github/workflows/`, `site/`, `scripts/` ve `tests/` içeriğini incele. Alt dizinlerdeki yerel talimatları da uygula. Bu belge mevcut mühendislik sözleşmesini tamamlar; güvenlik ve yayın kısıtlarını kaldırmaz. Çelişki varsa kayda geçir ve mevcut güvenlik kısıtını koru.

Çalışma döngüsü: **incele → mevcut davranışı doğrula → planla → küçük uçtan uca dilimler halinde uygula → test et → belgele → raporla.** Yalnızca plan yazıp durma. İçerik onayı gerektirmeyen tüm gerçekleştirilebilir işleri uygula. Eksik içerik nedeniyle diğer işleri bloke etme. Onay gerektiren alanları yayınlama; bunları açıkça bloke olarak kaydet.

## 1. Ürün vizyonu

Ałek’ryŧhæ Nexus, kişisel bir CV sayfasından daha fazlasıdır: uluslararası yazılım ve mekatronik kariyerine hizmet eden, bağımsız projeleri ve açık kaynak çalışmalarını bir araya getiren, özgün bir dijital mühendislik merkezi.

İki kullanıcı yolculuğu eşit derecede önemlidir:

- **İşveren / teknik işe alım uzmanı:** İlk 10–15 saniyede uzmanlık alanlarını, gerçek proje kanıtlarını, GitHub ve iletişim yollarını bulur.
- **Geliştirici / proje ziyaretçisi:** Arşivi tarar, kaynak kodu ve README'leri inceler, gerçek sürümleri bulur, teknik yazıları ve deneyleri keşfeder.

Ana dil İngilizce olarak önerilir; mevcut uygulama varsayılanını incele ve gerekçesiz değiştirme. Türkçe ve Almanca tam eşdeğer desteklenir. Marka kanonik yazımı **Ałek’ryŧhæ Nexus**, kullanıcı adı **TheDEvorger**. Latin karakterli arama ve slug'larda `alekrythae` kullanılabilir; görünen marka yazımı değiştirilmez.

### Başarı ölçütü

Özgün ama anlaşılır, hızlı ama zengin, estetik ama erişilebilir bir site. Bir oyun ana menüsü veya fantastik lore ansiklopedisi görünümüne bürünerek profesyonel kullanım amacını kaybetmemeli. Marka terimlerinin yanında açık işlev adları bulunmalı.

## 2. Mevcut durum ve korunacak kazanımlar

6 Aralık 2026 tarihinde açık repository belgelerinde bildirilen temel yapı aşağıdadır. Bunlar tarihsel başlangıç kayıtlarıdır; güncel dalda tekrar doğrula, eski test sonuçlarını kendi başarın olarak sunma.

- Native HTML/CSS/JavaScript ESM, Node 22 ve bağımlılıksız statik çalışma.
- GitHub Pages, yalnızca `site/` dağıtım artifact'ı; mevcut otomatik CI, snapshot yenileme ve SEO üretimi.
- EN/TR/DE ve Obsidian/Parchment temaları; dil/tema ayarlarının saklanması.
- GitHub açık depo kataloğu, filtreler, arama, sıralama, depo ayrıntıları ve güvenli README işleme.
- İsteğe bağlı sürüm/indirme görünümü, teknoloji atlası, public activity ve roadmap.
- GitHub verisi için snapshot, ağ hatası yönetimi, veri yaşı ve kapsam açıklamaları.
- Mevcut belgelere göre 62 Node testi, 20 yerel tarayıcı senaryosu ve 16 canlı kontrol geçmişte başarılı; güncel baseline yeniden çalıştırılmalı.
- Onaylı CV, makaleler, demolar ve 240 glifin kanonik kaynakları henüz sağlanmamış olabilir; tekrar kontrol et.

**Yapma:** React/Next.js/Vite/Tailwind/TypeScript geçişi, yeni backend, ücretli servis, zorunlu hesap, veritabanı veya bağımlılık ekleme. Gerçek ihtiyaç ortaya çıkarsa ADR öner; mevcut görevde onaysız geçiş yapma. Windows `BASLAT.bat` ve mevcut npm komutları korunmalı.

## 3. Bilgi mimarisi ve kullanıcı deneyimi

Ana navigasyonda en fazla 5–6 temel giriş kullan. Geri kalanları ilgili sayfalarda/alt navigasyonda göster; masaüstünde taşan veya mobilde karmaşık menü oluşturma.

| Marka adı | Açık işlev adı | Kapsam |
|---|---|---|
| Nexus | Home | Kimlik, kısa değer önerisi, öne çıkan işler |
| Archive | Projects | Tüm açık GitHub depoları ve seçilmiş proje incelemeleri |
| Engineering | Engineering | Yazılım, endüstriyel sistemler, yaratıcı sistemler |
| Atlas | Technology atlas | Yetenek alanları ve kanıt bağlantıları |
| Laboratory | Experiments | Deneysel işler; onaylı Chronicles ve Playground |
| Observatory | Public activity | Şeffaf GitHub etkinliği ve veri durumu |
| Forge | Downloads | Gerçek GitHub release dosyaları |
| Codex | Design philosophy | Tasarım prensipleri ve doğrulanmış marka kaynakları |
| Horizon | Roadmap | Gerçek geliştirme durumları |
| About / Connection | About / Contact | Profesyonel özet ve mevcut doğrulanmış bağlantılar |

Bu tablo mantıksal modüllerdir; her birine zorunlu olarak ayrı sayfa açma. Önce mevcut tek sayfalı yapıyı koruyan anchor tabanlı akışı değerlendir. Gerçek içerik hacmi gerektirirse statik alt sayfalar oluştur; temiz URL, doğrudan açılma, geri/ileri ve Pages alt yolu çalışmalı. İçeriksiz planlanan modüller navigasyonda ölü bağlantı haline gelmesin.

### Önerilen ana sayfa sıralaması

1. Header: logo, ana navigasyon, dil, tema; mobil menü.
2. Hero: kimlik, açık mesleki tanım, tek satır değer önerisi, Projects ve GitHub CTA.
3. Featured Projects: doğrulanmış 3–4 proje; mevcut onaylı içerik kadar.
4. Engineering: üç mevcut disiplin ve ilgili proje kanıtları.
5. Technology Atlas: erişilebilir interaktif yetenek/teknoloji ilişkileri.
6. Archive: mevcut tam depo kataloğu, filtreler ve detaylar.
7. Laboratory / Forge: yalnızca kullanılabilir içerikler ve sürümler.
8. Observatory / Horizon: veri kapsamı ve yol haritası.
9. About / Contact / footer: profesyonel özet, mevcut bağlantılar, gerekli metodoloji ve gizlilik notları.

## 4. Görsel kimlik ve tasarım sistemi

**Estetik:** astronomik, gotik, aristokratik, ölçülü fantastik, mühendislik disiplini. Gökyüzü haritası, astrolab, gravür ve ince metal çerçeveler birer motif; kullanıcı işlevlerinin önüne geçmez. Mevcut onaylı geçici geometrik simgeyi koru. Yeni kanonik sembol veya 240 glif uydurma.

### Renk yaklaşımı

Aşağıdaki değerler Obsidian için tasarım başlangıç önerisidir, zorunlu kontrast eşleşmeleri değildir. Önce mevcut CSS token'larını incele, uyumlu olanları yeniden kullan. Parchment temasını da aynı özenle geliştir.

| Token önerisi | Değer | İşlev |
|---|---|---|
| Midnight | `#0B101C` | Koyu arka plan |
| Nexus | `#172238` | Yükseltilmiş yüzey |
| Silver | `#C4CCD9` | Birincil/ikincil metin adayı |
| Antique | `#B49B70` | Ölçülü vurgu |
| Moonlight | `#E7ECF4` | Yüksek görünürlük |

- Semantik token'lar: background, surface, surface-raised, text, muted, accent, border, focus, success, warning, error, shadow, spacing, radius, typography, motion.
- Mevcut yerel/system fontlarını değerlendir; harici font CDN ekleme. Marka ve başlıklarda zarif serif kullanılabilir, uzun metinler okunaklı sans-serif veya mevcut uygun font ile sunulmalı.
- Başlık hiyerarşisi, tutarlı grid, 4/8px tabanlı boşluklar, 65–75 karakter civarı metin satır uzunluğu; mobilde uygun akış.
- Proje kartları: tek tip şablon, gerçek durum etiketi, açıklama, teknoloji, CTA. Yalnızca gerçek görseller varsa görsel kullan; değilse dürüst, dekoratif kategori motifi.
- Dekoratif SVG'ler yerel ve hafif; `aria-hidden` ve uygun odak davranışı. Animasyonlar genellikle 120–240ms; `prefers-reduced-motion` desteği. Paralaks, yoğun parçacık ve sürekli GPU yükü yok.
- Hiçbir bilgi yalnız hover, renk, ikon veya animasyonla verilmesin. Özel imleç varsayılan olarak eklenmesin; standart imleç korunmalı.

## 5. Uygulama kapsamı ve iş paketleri

Aşağıdaki `NX2-*` kimlikleri yeni önerilen işlerdir. Mevcut `NEX-*` görevlerini silme veya yeniden numaralandırma. `TASKS.md` içine bağımlılıkları ve öncelikleriyle ekle; bir işin zaten mevcut olduğunu doğrularsan yeni kod yerine regresyon testi, iyileştirme veya doğrulama ile kapat.

### NX2-001 · Baseline ve kaynak denetimi (P0)

- [ ] Git branch, status, diff ve mevcut kullanıcı değişikliklerini incele. Kirli çalışma ağacını zorla temizleme.
- [ ] Mevcut kaynak modülleri, veri sözleşmeleri, CSS token'ları, i18n, testler ve yayın akışının haritasını çıkar.
- [ ] Node sürümünü kontrol et. `npm test` ve `npm run browser:check` ile başlangıç sonuçlarını kaydet; komutları `package.json` ile doğrula.
- [ ] 360/768/1280px veya mevcut test boyutlarında iki tema ve üç dil için baseline görüntüleri alabiliyorsan al. Console/network sorunlarını incele.
- [ ] İlk gözlemde JS çalıştırılmayan metin görünümünde istatistikler boş görünebilir. Bu tek başına canlı bug kanıtı değildir; gerçek tarayıcıyla doğrula.
- [ ] `docs/` altında mevcut mimariyi kullanarak kısa bir Nexus 2.0 gap analizi ve uygulama planı oluştur.

### NX2-010 · Hero, navigasyon ve işe alım yolculuğu (P0)

- [ ] İlk ekranda mesleki kimliği, yaptığı iş türlerini, proje ve GitHub bağlantılarını açıkça göster. Mevcut onaylı biyografik iddiaları genişletme.
- [ ] Fazla dekoru ve gereksiz boşlukları azalt; küçük ekranda asıl içerik dekor altında kaybolmasın.
- [ ] Header, mobil menü, dil/tema kontrolü, anchor konumları, skip link ve klavye gezinimini iyileştir.
- [ ] Bir işveren, en iyi projelere en fazla iki anlamlı etkileşimde ulaşabilsin.

### NX2-020 · Featured Projects ve vaka incelemeleri (P0)

- [ ] Sahibi doğrulanmış, mevcut açık GitHub depolarını incele; uygun 3–4 aday öner. Kullanıcının onaylı seçimi mevcutsa onu kullan. Yoksa şeffaf otomatik aday sıralaması veya yayına alınmayan kürasyon taslağı kullan; kişisel başarı iddiası üretme.
- [ ] JOA Light Obsidian, EduPulse ve diğer açık depoları yalnızca gerçekten mevcut ve ilgiliyse aday değerlendir. Meggy Genesis / Meggy's Chronicle gibi planları yayımlanmış ürün gibi gösterme.
- [ ] Küratörlü proje içeriği, API verisiyle repository kimliği üzerinden birleşsin; bulunmayan/private depolar veya yanlış linkler hata durumuna düşsün.
- [ ] Her vaka incelemesinde doğrulanabilir olduğu ölçüde: problem, amaç, çözüm, kapsam, teknoloji, mimari, geliştiricinin rolü, güncel durum, sınırlamalar, kaynak/release/demo bağlantıları. Takım projelerinde sahiplik ve katkı rolü abartılmasın.
- [ ] Kullanıcının onayı olmayan ekran görüntüsü, performans ölçüsü, müşteri, satış, indirme sayısı veya başarı hikâyesi uydurma. Proje ekran görüntüsü yoksa gerçek README bağlantısı veya sade dekoratif kapak kullan.
- [ ] Öne çıkan bölüm ve tam arşiv ortak kart bileşenlerini/veri modelini yeniden kullansın.

### NX2-030 · Interactive Technology Atlas (P1)

- [ ] Mevcut repo dili istatistikleri ayrı bir nesnel veri görünümü olarak kalmalı; bu veriler beceri düzeyi değildir.
- [ ] Software Systems, Industrial Engineering, Creative Systems dallarıyla erişilebilir bir ilişki ağı tasarla. Aday teknoloji düğümleri: C#, .NET, JavaScript, TypeScript, React, SQLite; PLC, SCADA, HMI; UI/UX ve local-first. Yalnız doğrulanmış olanları aktif olarak göster.
- [ ] Düğümler seçildiğinde açıklama, kanıt niteliğindeki projeler ve ilgili arşiv filtreleri açılabilsin. Mobil ve klavyede eşdeğer HTML liste/kart görünümü bulunmalı.
- [ ] Puan, yüzde, uzmanlık seviyesi, sertifika veya deneyim yılı çıkarma. Öğrenme ve uygulama ayrımı ancak onaylı bilgiyle kullanılsın.
- [ ] Harici grafik kütüphanesi olmadan semantik HTML/CSS; gerekiyorsa dekoratif yerel SVG bağlantılar.

### NX2-040 · Engineering Journey / About / CV (P1)

- [ ] Mevcut onaylı About içeriğini mesleki özet, mühendislik yaklaşımı ve proje kanıtlarına bağla.
- [ ] Doğrulanmış/onaylı kariyer ve eğitim kayıtları için tarih sıralı veri şeması ve timeline bileşeni geliştir. Veri yoksa boş timeline yayımlama.
- [ ] `NEX-104` ile uyumlu EN/TR/DE CV, print CSS ve isteğe bağlı gerçek PDF bağlantısı altyapısı hazırla; CV metni ve iletişim kapsamı sahibi tarafından onaylanmadan yayınlama.
- [ ] Şirket isimleri, iş deneyimi tarihleri, maaş, telefon, kişisel e-posta, adres, kimlik bilgisi veya özel eğitim kayıtlarını konuşmalardan/başka kaynaklardan otomatik yayımlama.
- [ ] Mevcut doğrulanmış GitHub/LinkedIn bağlantıları korunsun. Yeni iletişim formu, veri toplayıcı veya backend ekleme.

### NX2-050 · Laboratory / Chronicles / Playground (P1)

- [ ] Deney ve makale şeması: id, slug, başlık, özet, tür, durum, locale, içerik kaynağı, son güncelleme (varsa), proje referansı ve yayına izin durumu.
- [ ] `NEX-201` için mevcut güvenli Markdown renderer'ı yeniden kullan; indeks ve dil fallback davranışı ekle. Dil fallback açıkça etiketlensin.
- [ ] `NEX-202` için yalnız onaylı gerçek demoları listele. Demo içeriği yoksa altyapı test edilebilir ama boş bir kamu galerisi oluşturma.
- [ ] Kullanıcı veya üçüncü taraf kodunu sayfanın origin'inde çalıştırma; gerektiğinde ayrı origin/sandbox ve en az izin ilkesi. Sandbox içeriğinde aynı origin ve script izinlerini riskli biçimde birleştirme.
- [ ] Oyun, AI ve prototip çalışmalarının durumları gerçek olmalı: concept, prototype, active, released, archived gibi. Onaylanmamış fikirler private/yerel backlog'da kalmalı.

### NX2-060 · Forge / Download Center (P1)

- [ ] Mevcut NEX-102 release işlevini yeniden kullanarak merkezi sürüm/indirme keşfi sağla; birden çok proje arasında filtreleme ve arama.
- [ ] Her varlıkta gerçek depo, release etiketi, yayın tarihi, dosya adı, dosya boyutu, ön sürüm bilgisi, varsa yayıncının sağladığı checksum/signature.
- [ ] Windows EXE/MSI, Android APK, ZIP vb. türler dosya metadatasından türetilebilir; platform uyumluluğu kesin değilse unknown göster.
- [ ] Özet/API yanıtlarından üretilen GitHub asset URL'lerini mevcut güvenlik allowlist'i ve repo kimliğiyle doğrula. Harici yönlendirme ve zararlı şema testleri ekle.
- [ ] Dosyaları yeniden barındırma; otomatik indirme yok. Checksum uydurma, güvenli/virüssüz garantisi verme. Release yoksa doğru boş durum.
- [ ] Tüm depolar için sayfa açılışında N+1 API isteği atma; mevcut on-demand model, sınırlı paralellik ve snapshot ile uyumlu çözüm kullan.

### NX2-070 · Observatory / GitHub veri güvenilirliği (P0)

- [ ] Mevcut snapshot ve API fallback'i koru. Veri kaynak adı, güncellenme zamanı, stale/partial bilgisi görünür olsun. Bilinmeyen değerleri 0 olarak göstermeme kuralı sürsün.
- [ ] İlk render'da katalog için mümkünse doğrulanmış statik snapshot kullan; JS kapalıyken temel içerik ve doğrudan GitHub bağlantısı erişilebilir olmalı. SSR sunucusu ekleme.
- [ ] Loading, success, empty, partial, stale, rate-limited ve error durumlarını birbirinden ayır. Retry/cancel ve race koşullarını test et. Timeout sınırlı, retry sayısı kontrollü olmalı; Retry-After ve rate limit bilgilerini mevcut API sözleşmesine göre ele al.
- [ ] Mevcut public event sınırlamalarını koru. Tam katkı geçmişi/commit sayısı/üretkenlik iddia etme; public event feed heatmap'i tam GitHub contribution graph olarak adlandırma.
- [ ] İstatistikleri yalnız erişilebilir public veriyle üret. Private repo/özel kullanıcı verisi çekme; tarayıcıya GitHub token koyma.
- [ ] Mevcut scheduled refresh ve CI senkronizasyonu çalışmaya devam etmeli. Canlı API hata durumunda son geçerli snapshot'ı atomik olarak koru.

### NX2-080 · Codex / Kanonik marka (P2)

- [ ] Kullanıcı onaylı marka ve tasarım prensiplerini yerel içerik şemasıyla sun: Engineering discipline, thoughtful software, distinctive design gibi mevcut yayınlı ifade ve ilkeler kullanılabilir.
- [ ] 240 glifli alfabe için modüler galeri ve veri doğrulama altyapısı yalnız gerçek kanonik kaynak geldiğinde entegre edilmeye hazır olsun. Glif ID, ad, transliterasyon, kaynak ve sürüm alanları önerilebilir.
- [ ] Kaynak varlıklar yoksa `NEX-206` bloke olarak kalmalı; geçici geometriyi kanonik glif diye göstermeme kuralı devam etmeli. Sahte alfabe, lore veya font oluşturma.
- [ ] Codex bölümünde teknik işlev adı kullan; fantastik dekor gerçek ürün ve proje bilgilerini gölgelemesin.

### NX2-090 · Horizon / Roadmap (P1)

- [ ] Mevcut gerçek durumları ve TASKS tutarlılık testini koru.
- [ ] Nexus 2.0 işlerini kullanıcıya uygun, sade bir görünümle ilişkilendir; iç operasyon dosyalarını gereksiz yere kamu arayüzüne taşıma.
- [ ] Planned, in progress, available, awaiting approval/assets ve archived durumlarını gerekirse genişlet; durumlar gerçek kanıta dayansın. Tahmini tarih uydurma.

### NX2-100 · SEO, erişilebilirlik ve performans (P0)

- [ ] Mevcut metadata üreticisini, canonical URL, sitemap, robots, OG/Twitter ve paylaşım kartını regresyon testleriyle koru. Yeni sayfalar açılırsa üreticiyi güncelle.
- [ ] Anlamlı tek H1, semantik landmarks, benzersiz başlık ve açıklama, doğru HTML `lang`, görünür focus, klavye erişimi, dialog Escape/Tab/focus restore.
- [ ] WCAG 2.2 AA hedefi: normal metin 4.5:1, büyük metin 3:1, gerekli UI sınırları ve focus göstergeleri için ilgili kontrast kriterleri; gerçek renk çiftlerini ölç. Tam uygunluk iddiası yalnız denetim kapsamıyla desteklenebilir.
- [ ] 320, 360, 390, 768, 1024, 1280 ve 1440px görünümde yatay taşma olmamalı. Uzun Almanca çeviriler, %200 zoom, dokunmatik hedefler ve reduced-motion kontrol edilsin.
- [ ] Görsel boyutları/ratio önceden ayrılmış; below-fold lazy loading, gereksiz render ve ağ istekleri azaltılmış. Üçüncü taraf tracking/font yok.
- [ ] Hedef bütçe: ilk görünümde HTML+CSS+JS toplam sıkıştırılmamış boyutu 300 KiB civarı veya altında; başlangıç daha büyükse ölç, sebebini belgele ve regresyonu önle. Görseller uygun optimize formatlarda, kritik olmayanlar lazy. Ölçülebiliyorsa mobil lab Lighthouse Performance ≥90, Accessibility ≥95; bunlar hedeflerdir, koşul ve gerçek değerleri yaz. Lighthouse yoksa varmış gibi raporlama.
- [ ] `404.html` gerçek kırık URL için tema uyumlu, anlaşılır, Home/Projects bağlantılı olsun. Mevcut alt yol davranışını bozma.
- [ ] Aynı URL üzerinde istemci dil seçimi kullanılıyorsa sahte `hreflang` üretme. Ayrı yerelleştirilmiş URL uygulanırsa gerçek karşılıklı hreflang ve canonical planı gerekli.

### NX2-110 · Komut paleti (P2)

- [ ] Ctrl+K / Cmd+K ile açılabilen, görünür tetikleyicisi olan bir navigasyon paleti. Projeler, arşiv, tema, dil, downloads ve ana bölüm araması.
- [ ] Klavye: Escape, oklar, Enter, Tab ve açan kontrole odak iadesi; mobilde dokunmatik erişim. Düzenleme alanlarında kullanıcı girdisini gereksiz kesme.
- [ ] Aramalar yalnız yerel/veri snapshot'ındaki doğrulanmış içeriği kullanır; HTML injection yok. Sonuç yok ve eşleşme durumları yerelleştirilir.

### NX2-120 · PWA değerlendirmesi (P2, isteğe bağlı)

- [ ] Manifest ve kurulum gerçek değer sağlıyorsa ekle; markanın onaylı yerel ikonları yeterli olmalı.
- [ ] Service worker ancak açık cache invalidation, yeni sürüm ve stale GitHub snapshot davranışı test edilebiliyorsa uygula. Aksi halde ADR ile ertele.
- [ ] Offline olduğunda yalnız cache'lenmiş statik içerik/snapshot göster; canlı veri görünümü oluşturma. API hata, güncellik ve güvenlik davranışını gizleme.

## 6. Önerilen teknik yapı ve veri sözleşmeleri

Mevcut dosya düzeni kaynak gerçekliğidir. Aşağıdaki yapı bir hedef ayrıştırmadır, zorunlu yeniden klasörleme değildir. Var olan eşdeğer modülleri kullan. `site/` dışında kalan taslak ve özel girdileri Pages artifact'ına taşımama kuralı sürer.

```text
repository/
├── AGENTS.md                 # mevcut mühendislik kuralları
├── PROJECT.md                # ürün kapsamı
├── TASKS.md                  # mevcut + NX2 görevleri
├── README.md                 # kurulum / kullanım / dağıtım
├── NEXUS_2.0_CODEX_MASTER_TASK.md
├── .agents/skills/           # mevcut tekrar kullanılabilir skill'ler
├── .claude/agents/           # mevcut rol rehberleri
├── .github/workflows/        # mevcut CI ve Pages
├── docs/                     # mimari, QA, kararlar, içerik yönergesi
├── scripts/                  # sync, metadata, doğrulama
├── tests/                    # unit ve browser testleri
└── site/                     # tek yayın sınırı
    ├── index.html
    ├── 404.html              # yoksa ekle
    ├── assets/               # mevcut onaylı yerel görseller
    ├── data/                 # snapshot ve onaylı yapılandırma
    └── ...                   # mevcut CSS/ESM/i18n modülleri
```

Mantıksal katmanlar: (1) data adapters/validation, (2) repositories/snapshot, (3) domain selectors, (4) reusable UI/renderers, (5) app orchestration, (6) i18n/theme/settings. Birbirini import eden döngüsel modüller ve tek dev JS dosyası yaratma. Mevcut küçük uygulamaya gereksiz enterprise abstraction yükleme.

### Kürasyon verisi örneği (gerçek veri değildir)

```json
{
  "schemaVersion": 1,
  "projects": [
    {
      "repositoryFullName": "<verified-owner>/<verified-repo>",
      "featured": false,
      "publicationStatus": "draft",
      "titles": { "en": "", "tr": "", "de": "" },
      "summaries": { "en": "", "tr": "", "de": "" },
      "evidenceUrls": [],
      "approvedAssets": []
    }
  ]
}
```

Bu örneği üretim verisi olarak koyma. Onaylanmamış verileri ve draft içerikleri `site/` dışında tut. Public veride schemaVersion, güvenli slug, repo kimliği, izinli alanlar ve gerekli locale alanlarını doğrula. Tarih ve metrikler bilinmiyorsa null/absent; şema örneği için gerçek sanılacak sahte değer ekleme. API ve editoryal veriyi ayrı tut. GitHub istatistikleri editoryal veriyle üzerine yazılmasın.

## 7. Yerelleştirme ve içerik yayın kuralları

- Her yeni görünür metin EN/TR/DE sözlüklerine eklenmeli: başlık, CTA, hata, boş durum, status, ARIA labels, tooltip ve form metinleri dahil.
- Çeviri anahtar paritesi otomatik test edilmeli; dinamik metin DOM'a güvenli basılmalı. Date/number için Intl API, locale doğru olmalı.
- README veya makale için gerçek çeviri yoksa kaynak dilini açıkça belirt. Makine çevirisini kullanıcı onaylı kişisel CV gibi sunma.
- Alman işveren için anlaşılır, doğal mesleki terminoloji; doğrulanmamış akademik derece, çalışma izni, dil seviyesi, sertifika veya kıdem iddiası yok.
- Dışarıya açık metin, varlık, demo ve bağlantıların kaynağı ile sahipliği belirlenebilir olmalı. Sadece GitHub public verisi kullanmak bir biyografik iddianın onayı sayılmaz.

## 8. Güvenlik ve gizlilik

- `textContent`, DOM node creation ve mevcut güvenli Markdown işleme; doğrulanmamış `innerHTML`, `eval`, `new Function` veya dinamik script çalıştırma yok.
- URL'leri `URL` ile parse et; şema, tam host ve gerektiğinde path/repo kimliğini doğrula. `javascript:`, beklenmeyen `data:`, sahte host, userinfo, protocol-relative ve kaçışlı URL testleri. Mevcut güvenli link kurallarını zayıflatma.
- Harici yeni sekmeler için gerekli `rel` değerleri; no-referrer politikası mevcut işlevleri bozmayacak şekilde değerlendirilmeli.
- Token, API secret, kimlik bilgisi ve kişisel belge `site/`, git veya log'lara girmez. CI token kapsamı en az izin; checkout kimlik bilgilerini kalıcılaştırma. Actions pinning ve Pages environment korumaları korunur.
- Public depo dışındaki veriler, kullanıcıya ait özel dosyalar, işveren sırları ve kanonik kaynak taslakları onaysız açığa çıkarılmaz.
- Gerçek GitHub API çağrılarının gizlilik etkisi mevcut açıklamalarda korunmalı. Çerez/banner/tracker ekleme; sadece gerçekten kullanılan saklama alanları belgelenmeli.
- GitHub Pages üzerinde desteklenmeyen response header kontrolü varmış gibi davranma. CSP vb. değerlendirilirse gerçek uyumluluk ve sınırlamalar belgelenmeli.

## 9. Ajan ve skill organizasyonu

Mevcut rol ve skill dosyalarını yeniden kullan. Gerçek subagent desteği varsa, görevleri aşağıdaki gibi böl ve her ajana dosya sahipliği/çıktı ver; yoksa aynı rolleri sıralı inceleme perspektifleri olarak uygula. Çalıştırılmayan ajanı çalıştırıldı diye raporlama.

| Rol | Görev / çıktı |
|---|---|
| Principal Engineer / Coordinator | Baseline, bağımlılıklar, kapsam, entegrasyon ve ADR |
| Product & UX Designer | Bilgi mimarisi, layout, theme token'ları, mobil ve görsel QA |
| Frontend Engineer | ESM bileşenleri, navigasyon, state ve erişilebilir render |
| GitHub Integration Engineer | Snapshot, API, release katalogları ve hata sözleşmeleri |
| Localization & Content Reviewer | EN/TR/DE paritesi, onay ve doğruluk sınırları |
| Security Reviewer | XSS, URL, artifact sınırı, token ve gizlilik denetimi |
| QA / Release Engineer | Regresyon, browser matrix, CI/Pages güvenliği ve kanıt |

Mevcut `feature-delivery`, `github-sync`, `content-localization`, `design-review` gibi skill'leri uygula. İhtiyaç varsa mevcut skill formatıyla yeni skill ekle veya güncelle; sırf dosya sayısını artırmak için çoğaltma. Paralel ajanlar aynı dosyalara kontrolsüz yazmamalı. Koordinatör değişiklikleri tek bir tutarlı patch halinde birleştirir.

## 10. Uygulama sırası ve kalite kapıları

1. **Foundation:** NX2-001 → NX2-010, NX2-070 ve NX2-100 temel güvenlik/UX çalışmaları. Baseline geçmeden büyük değişiklik yapma; mevcut bir hata varsa izole edip belgeli şekilde düzelt.
2. **Portfolio:** NX2-020 → NX2-030 → NX2-040. Proje içeriği ve kanıtları erişilebilir hale getir. Onaysız CV'yi bloke tut.
3. **Ecosystem:** NX2-060 → NX2-050 → NX2-090 → NX2-080. Veri bulunmayan içerikler yayınlanmaz.
4. **Enhancement:** NX2-110 ve NX2-120 değerlendirmesi. Temel performans ve erişilebilirlik bozulursa optional özellikleri çıkar/ertele.
5. **Hardening:** tüm birim/browser testleri, locale ve theme regresyonu, güvenlik, metadata, artifact kapsamı ve belge güncellemesi.

Her dilim: veri sözleşmesi → uygulama → test → `TASKS.md`/belge güncellemesi. Her P0 regresyonunu düzelt veya kesin blokaj olarak raporla. Yeni feature'ın sadece UI kabuğu, inert buton veya TODO koduyla tamamlandığını iddia etme.

## 11. Test stratejisi ve kabul matrisi

Mevcut testleri kaldırma veya beklentileri başarısızlıkları gizlemek için gevşetme. Deterministik fixture'lar yalnız test kapsamına aittir. Testler gerçek production snapshot'ı değiştirmemeli.

| ID | Kabul kriteri | Kanıt |
|---|---|---|
| AC-01 | Mevcut arşiv, tema, dil, README ve release işlevleri korunur | Node + browser regression |
| AC-02 | Hero ve Featured Projects erişilebilir; gerçek repo bağlantıları çalışır | Browser + data validation |
| AC-03 | Katalog arama, filtre, sort, empty/error/retry çalışır | Unit + browser |
| AC-04 | API 403/429, timeout, malformed JSON, partial ve stale snapshot güvenli ele alınır | Mock unit + browser |
| AC-05 | Teknoloji ağı ve liste klavye/dokunmatik ile eşdeğer bilgi verir | Browser + manuel QA |
| AC-06 | Forge gerçek release varlıklarını gösterir; otomatik download ve sahte veri yok | Unit + browser |
| AC-07 | EN/TR/DE tam anahtar paritesi, iki tema, uygun lang ve locale format | Unit + browser |
| AC-08 | 320–1440px, %200 zoom, uzun metin, reduced-motion ve focus davranışı | Browser + manuel QA |
| AC-09 | Zararlı README, URL ve kürasyon girdileri script çalıştırmaz | Security regression |
| AC-10 | Metadata, 404, canonical ve Pages artifact sınırı doğrulanır | Script + browser |
| AC-11 | Onaysız CV/glif/makale/demo ve kişisel içerik site artifact'ında bulunmaz | Validation + artifact inspection |
| AC-12 | Palet uygulanmışsa keyboard/focus ve doğru navigasyon çalışır | Browser |
| AC-13 | PWA uygulanmışsa offline/stale/version update güvenli | Browser; yoksa gerekçeli deferred |
| AC-14 | README, PROJECT, TASKS ve karar/QA belgeleri gerçek durumla uyumlu | Docs review |

### Çalıştırılacak komutlar

Mevcut `package.json` ile doğrula; script yoksa varmış gibi raporlama.

```bash
node --version
npm test
npm run browser:check
```

Yerel önizleme:

```bash
npm start
```

Windows alternatif: `BASLAT.bat`. Mevcut dokümana göre yerel adres `http://127.0.0.1:4173` veya `http://localhost:4173`; güncel server ayarını doğrula.

Gerekli ve izinli olduğunda `npm run sync`, `npm run metadata` (doğru `NEXUS_SITE_URL` ile) ve `npm run share:card` script'lerini kendi sözleşmelerine göre çalıştır. Canlı API erişimi olmayan ortamda deterministic mock ve mevcut snapshot ile doğrula; sync başarısı uydurma. Kurulu Chrome/Edge/Chromium yoksa `NEXUS_BROWSER` yolunu denetle; gerçekten bloke ise komut, hata ve eksik senaryoları bildir. `NEXUS_SCREENSHOT_DIR` desteği varsa before/after kanıtlarını git dışı `.qa-artifacts/` altında sakla.

## 12. Definition of Done / teslimat

- [ ] Gerçek kaynak kodu, yerel olarak çalıştırılabilir halde.
- [ ] Tüm gerçekleştirilebilir P0 ve P1 işleri tamamlanmış veya test edilmiş somut blokajla ayrılmış; P2 işleri uygulanmış ya da gerekçeli deferred.
- [ ] Baseline ve final test sayıları/sonuçları ayrı, yeni testler ve regresyon sonuçları belgeli.
- [ ] `README.md`: yeni işlevler, kurulum, çalışma, test, içerik ve veri sınırlamaları.
- [ ] `PROJECT.md`: Nexus 2.0 ürün kapsamı ve mevcut mühendislik sözleşmesi.
- [ ] `TASKS.md`: yeni NX2 görevleri, bağımlılık, durum, gerçek kanıt ve blokajlar.
- [ ] Mevcut mimari/QA/DECISIONS belgeleri güncellenmiş; gerekirse içerik yönetimi rehberi, yeni bir ADR ve kısa changelog.
- [ ] `.gitignore` ve dağıtım kapsamı kontrol edilmiş; geçici dosya, secret, private/draft içerik yayına girmiyor.
- [ ] Mobil/masaüstü, EN/TR/DE ve her iki temada temel kullanıcı yolculuğu doğrulanmış.
- [ ] Git diff gözden geçirilmiş; kullanıcı değişiklikleri korunmuş; unrelated değişiklik yok.

## 13. Git ve yayın yetkisi

Bu belge yerel geliştirme, test ve belgeleme görevini tarif eder. Önceki sürümün 6 Aralık 2026 tarihli yayın onayı **yeni sürüme otomatik yayın izni değildir**. Mevcut CI/Pages yapılandırması korunur. `main` dalına push, deployment, force-push, reset/clean ile veri silme, yeni repository, repo ayarı veya secret değişikliği yapma. Owner ayrıca açıkça yetkilendirirse mevcut güvenli yayın sürecini uygula ve gerçek CI + Pages sonucu ile canlı URL'yi doğrula. Push izni yokken yerel değişiklikler ve test sonuçlarıyla teslim et. Uzak yayın olmuş gibi konuşma.

## 14. Codex final rapor formatı

Türkçe, kısa ama denetlenebilir bir rapor üret:

1. **Özet:** Ne değişti ve kullanıcıya hangi değer sağlandı?
2. **Başlangıç / final:** Baseline ve güncel test sonuçları, komutlar, ortam ve gerçek ölçümler.
3. **Görev tablosu:** NX2 ID, done/partial/blocked/deferred, kanıt/dosya.
4. **Değişen dosyalar:** Ana dosya ve modüller, neden değiştikleri.
5. **Tasarım doğrulaması:** Tema, dil, viewport, erişilebilirlik ve ekran görüntüsü yolları (varsa).
6. **Güvenlik ve veri:** Yeni riskler, mitigasyon, GitHub API sınırları ve artifact kontrolü.
7. **Sahibinden gerekenler:** CV metni ve yayın kapsamı, proje kürasyon onayı, gerçek görseller, demo/makale onayı, kanonik 240 glif dosyaları ve kuralları (hangisi gerçekten eksikse).
8. **Git/yayın:** Dal, değişiklik durumu, commit/push/deploy yapılıp yapılmadığı; canlı doğrulama yalnız gerçekten yapıldıysa.
9. **Sonraki adım:** En yüksek değerli kalan görev.

Bir özellik ancak gerçekten çalışıyor ve kanıtlanmışsa tamamlanmış sayılır. Test edilemeyen durumları, tasarım kararlarını ve bilinen teknik borçları açıkça belirt.

---

## 15. Kaynak başlangıç noktaları

Bu görev, 6 Aralık 2026 tarihinde görülebilen site ve açık repository belgelerine göre hazırlanmıştır. Güncel çalışma ağacını esas al.

- https://thedevorger.github.io/
- https://github.com/TheDEvorger/thedevorger.github.io
- https://github.com/TheDEvorger/thedevorger.github.io/blob/main/AGENTS.md
- https://github.com/TheDEvorger/thedevorger.github.io/blob/main/PROJECT.md
- https://github.com/TheDEvorger/thedevorger.github.io/blob/main/TASKS.md

Dış API, Pages veya Actions davranışını değiştirirken güncel resmi GitHub dokümantasyonunu doğrula. Resmi doküman doğrulaması yapılamazsa mevcut güvenli sözleşmeyi koru ve varsayımı kaydet.

**Son emir:** Önce mevcut sistemi anla. Sonra onu geliştir. Tasarımın özgünlüğünü, yazılımın güvenilirliğini ve kamuya açık bilgilerin doğruluğunu aynı anda koru. Nexus 2.0, daha çok özellik göstermek için değil, gerçek çalışmaları daha iyi anlatmak için var.
