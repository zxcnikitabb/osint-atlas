# osint-atlas

## Osint Atlas
 
[Скачать APK версии 2.0](Atlas-2.0.apk) · [Интерфейс](Check.png)

Проверка файла в Linux — `sha256sum -c SHA256SUMS`.

Android 8+, системный WebView + нативный мост `AtlasBridge` (асинхронные HTTPS-запросы без ограничений CORS). Граф сохраняется локально (до 30 узлов). Фото читается без загрузки. Координаты отправляются в Overpass при поиске мест, ссылки открываются внешним браузером.
## Сборка Linux / Android
- **На Android / Termux:** `bash build.sh` (использует системные `javac`, `d8`, `aapt2`, `apksigner`).
- **На Linux:** установите Java 21, zip и OpenSSL. В каталог TOOLS положите android.jar API 33 под именем api.jar, ECJ 3.35.0, dalvik-dx, aapt2, zipalign, libc++.so и apksigner.jar, затем выполните `TOOLS=/абсолютный/путь bash build.sh`.
## Возможности 2.0
- **Единый OSINT-поиск (`Авто` + ручной выбор):**
  - **Никнеймы:** параллельная проверка по 21 площадке (GitHub, Telegram, VK, Reddit, GitLab, Habr, Dev.to, HackerNews, Keybase, Wikipedia, Steam, TikTok, YouTube, Twitch, PyPI, npm, Medium, Pinterest, SoundCloud, Instagram, X) + Dorks + добавление в Граф.
  - **Домены и IP:** DNS-over-HTTPS (`A`, `MX`, `TXT`, `NS`), RDAP/WHOIS, поддомены из SSL (`crt.sh`), Wayback Machine, геолокация и ASN (`ipwho.is`) с переходом в Overpass / SunCalc.
  - **Email:** проверка синтаксиса и типа провайдера, MX-записей домена, Gravatar (MD5) и GitHub.
  - **Телефоны:** `libphonenumber-js` + коды регионов РФ + ссылки на Telegram/WhatsApp и Dorks.
  - **ФИО / Организации / Публикации:** GLEIF (LEI), Википедия, GitHub, Crossref, Open Library, Internet Archive.
