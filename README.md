# osint-atlas

## Osint Atlas
 
[Скачать APK версии 1.4](Atlas-1.4.apk) · [Интерфейс](Check.png)

В версии 1.4 можно менять время ползунком или с шагом в 15 минут. На вкладке EXIF можно сравнить SHA-256 фото с известной суммой и очистить результат. Очистка не удаляет сам файл и не сбрасывает координаты, уже перенесённые в Sun/Moon.

Проверка файла в Linux — `sha256sum -c SHA256SUMS`.

Android 8+, системный WebView. Граф сохраняется локально. Фото читается без загрузки. Координаты отправляются в Overpass при поиске мест, ссылки открываются внешним браузером.
## Сборка Linux
Установите Java 21, zip и OpenSSL. В каталог TOOLS положите android.jar API 33 под именем api.jar, ECJ 3.35.0 (ecj-3.35.0.jar), com.jakewharton.android.repackaged:dalvik-dx:14.0.0_r21 (dalvik-dx-14.0.0_r21.jar), aapt2, zipalign, libc++.so и apksigner.jar из Android Build Tools 35. Выполните TOOLS=/абсолютный/путь bash build.sh. Используйте личный каталог с правами 700. Храните atlas.p12 и passfile для обновлений. Ключ этой сборки не включён.
## Тест
Запустите python -m http.server 8112 -d assets и в другом терминале python test.py (Playwright, Chromium). Overpass в тесте имитируется.
В версии 1.2 мультипоиск отправляет тему в Crossref, Open Library и Internet Archive. Тест использует имитацию API.
1.3. Локальная проверка формата, библиотека libphonenumber-js и данные Google libphonenumber. История публикаций включается вручную.
