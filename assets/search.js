// OSINT Atlas v2.0 — Unified Multi-Source Search Engine
(function () {
  const _cbMap = new Map();
  let _reqSeq = 0;

  window.__atlasCb = function (reqId, jsonStr) {
    const entry = _cbMap.get(reqId);
    if (!entry) return;
    _cbMap.delete(reqId);
    clearTimeout(entry.timer);
    try {
      entry.resolve(JSON.parse(jsonStr));
    } catch {
      entry.resolve({ ok: false, status: 0, body: "", error: "Parse error" });
    }
  };

  async function bridgeFetch(url, method = "GET", timeoutMs = 10000) {
    if (window.AtlasBridge && typeof window.AtlasBridge.fetchAsync === "function") {
      return new Promise((resolve) => {
        const id = "r" + ++_reqSeq;
        const timer = setTimeout(() => {
          _cbMap.delete(id);
          resolve({ ok: false, status: 0, body: "", error: "Timeout" });
        }, timeoutMs);
        _cbMap.set(id, { resolve, timer });
        window.AtlasBridge.fetchAsync(id, url, method);
      });
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(url, { method, signal: ctrl.signal, credentials: "omit" });
      const body = method === "HEAD" ? "" : await r.text();
      return { ok: r.ok, status: r.status, finalUrl: r.url, body };
    } catch (e) {
      return { ok: false, status: 0, body: "", error: e.message || "Network error" };
    } finally {
      clearTimeout(timer);
    }
  }

  async function bridgeJson(url, timeoutMs = 10000) {
    const res = await bridgeFetch(url, "GET", timeoutMs);
    if (!res.ok || !res.body) return null;
    try {
      return JSON.parse(res.body);
    } catch {
      return null;
    }
  }

  // Minimal pure-JS MD5 for Gravatar lookups
  function md5(str) {
    function cmn(q, a, b, x, s, t) {
      a = (((a + q) | 0) + ((x + t) | 0)) | 0;
      return (((a << s) | (a >>> (32 - s))) + b) | 0;
    }
    function ff(a, b, c, d, x, s, t) { return cmn((b & c) | (~b & d), a, b, x, s, t); }
    function gg(a, b, c, d, x, s, t) { return cmn((b & d) | (c & ~d), a, b, x, s, t); }
    function hh(a, b, c, d, x, s, t) { return cmn(b ^ c ^ d, a, b, x, s, t); }
    function ii(a, b, c, d, x, s, t) { return cmn(c ^ (b | ~d), a, b, x, s, t); }
    const bytes = new TextEncoder().encode(str);
    const n = bytes.length;
    const words = [];
    for (let i = 0; i < n; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8);
    words[n >> 2] |= 0x80 << ((n % 4) * 8);
    words[(((n + 8) >>> 6) << 4) + 14] = n * 8;
    let a = 1732584193, b = -271733879, c = -1732584194, d = 271733878;
    for (let i = 0; i < words.length; i += 16) {
      const oa = a, ob = b, oc = c, od = d;
      const w = (j) => words[i + j] || 0;
      a = ff(a, b, c, d, w(0), 7, -680876936); d = ff(d, a, b, c, w(1), 12, -389564586); c = ff(c, d, a, b, w(2), 17, 606105819); b = ff(b, c, d, a, w(3), 22, -1044525330);
      a = ff(a, b, c, d, w(4), 7, -176418897); d = ff(d, a, b, c, w(5), 12, 1200080426); c = ff(c, d, a, b, w(6), 17, -1473231341); b = ff(b, c, d, a, w(7), 22, -45705983);
      a = ff(a, b, c, d, w(8), 7, 1770035416); d = ff(d, a, b, c, w(9), 12, -1958414417); c = ff(c, d, a, b, w(10), 17, -42063); b = ff(b, c, d, a, w(11), 22, -1990404162);
      a = ff(a, b, c, d, w(12), 7, 1804603682); d = ff(d, a, b, c, w(13), 12, -40341101); c = ff(c, d, a, b, w(14), 17, -1502002290); b = ff(b, c, d, a, w(15), 22, 1236535329);
      a = gg(a, b, c, d, w(1), 5, -165796510); d = gg(d, a, b, c, w(6), 9, -1069501632); c = gg(c, d, a, b, w(11), 14, 643717713); b = gg(b, c, d, a, w(0), 20, -373897302);
      a = gg(a, b, c, d, w(5), 5, -701558691); d = gg(d, a, b, c, w(10), 9, 38016083); c = gg(c, d, a, b, w(15), 14, -660478335); b = gg(b, c, d, a, w(4), 20, -405537848);
      a = gg(a, b, c, d, w(9), 5, 568446438); d = gg(d, a, b, c, w(14), 9, -1019803690); c = gg(c, d, a, b, w(3), 14, -187363961); b = gg(b, c, d, a, w(8), 20, 1163531501);
      a = gg(a, b, c, d, w(13), 5, -1444681467); d = gg(d, a, b, c, w(2), 9, -51403784); c = gg(c, d, a, b, w(7), 14, 1735328473); b = gg(b, c, d, a, w(12), 20, -1926607734);
      a = hh(a, b, c, d, w(5), 4, -378558); d = hh(d, a, b, c, w(8), 11, -2022574463); c = hh(c, d, a, b, w(11), 16, 1839030562); b = hh(b, c, d, a, w(14), 23, -35309556);
      a = hh(a, b, c, d, w(1), 4, -1530992060); d = hh(d, a, b, c, w(4), 11, 1272893353); c = hh(c, d, a, b, w(7), 16, -155497632); b = hh(b, c, d, a, w(10), 23, -1094730640);
      a = hh(a, b, c, d, w(13), 4, 681279174); d = hh(d, a, b, c, w(0), 11, -358537222); c = hh(c, d, a, b, w(3), 16, -722521979); b = hh(b, c, d, a, w(6), 23, 76029189);
      a = hh(a, b, c, d, w(9), 4, -640364487); d = hh(d, a, b, c, w(12), 11, -421815835); c = hh(c, d, a, b, w(15), 16, 530742520); b = hh(b, c, d, a, w(2), 23, -995338651);
      a = ii(a, b, c, d, w(0), 6, -198630844); d = ii(d, a, b, c, w(7), 10, 1126891415); c = ii(c, d, a, b, w(14), 15, -1416354905); b = ii(b, c, d, a, w(5), 21, -57434055);
      a = ii(a, b, c, d, w(12), 6, 1700485571); d = ii(d, a, b, c, w(3), 10, -1894986606); c = ii(c, d, a, b, w(10), 15, -1051523); b = ii(b, c, d, a, w(1), 21, -2054922799);
      a = ii(a, b, c, d, w(8), 6, 1873313359); d = ii(d, a, b, c, w(15), 10, -30611744); c = ii(c, d, a, b, w(6), 15, -1560198380); b = ii(b, c, d, a, w(13), 21, 1309151649);
      a = ii(a, b, c, d, w(4), 6, -145523070); d = ii(d, a, b, c, w(11), 10, -1120210379); c = ii(c, d, a, b, w(2), 15, 718787259); b = ii(b, c, d, a, w(9), 21, -343485551);
      a = (a + oa) | 0; b = (b + ob) | 0; c = (c + oc) | 0; d = (d + od) | 0;
    }
    return [a, b, c, d]
      .map((x) => [x & 255, (x >> 8) & 255, (x >> 16) & 255, (x >> 24) & 255].map((v) => v.toString(16).padStart(2, "0")).join(""))
      .join("");
  }

  function detectType(raw) {
    const s = raw.trim();
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(s) && s.split(".").every((n) => +n <= 255)) return "ip";
    if (/^[0-9a-f:]+:[0-9a-f:]+$/i.test(s) && s.includes(":")) return "ip";
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return "email";
    if (/^\+?[\d\s()-]{7,20}$/.test(s) && s.replace(/\D/g, "").length >= 7) return "phone";
    const cleanDom = s.replace(/^https?:\/\//i, "").split("/")[0].split(":")[0];
    if (/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(cleanDom) && !s.includes(" ")) return "domain";
    if (/^@[a-zA-Z0-9._-]{2,32}$/.test(s)) return "username";
    if (/^[a-zA-Z0-9._-]{3,32}$/.test(s) && !s.includes(" ")) return "username";
    return "person";
  }

  function extractDomain(raw) {
    return raw.trim().replace(/^https?:\/\//i, "").split("/")[0].split("?")[0].split(":")[0].toLowerCase();
  }

  const DISPOSABLE = new Set([
    "tempmail.com", "10minutemail.com", "guerrillamail.com", "mailinator.com",
    "yopmail.com", "throwawaymail.com", "temp-mail.org", "sharklasers.com",
    "getnada.com", "trashmail.com", "dispostable.com", "maildrop.cc"
  ]);

  const FREE_MAIL = new Set([
    "gmail.com", "yandex.ru", "ya.ru", "mail.ru", "bk.ru", "list.ru", "inbox.ru",
    "rambler.ru", "outlook.com", "hotmail.com", "live.com", "yahoo.com",
    "icloud.com", "proton.me", "protonmail.com", "vk.com", "internet.ru"
  ]);

  // Platform definitions for Username OSINT
  const PLATFORMS = [
    {
      name: "GitHub",
      url: (u) => `https://github.com/${u}`,
      api: (u) => `https://api.github.com/users/${encodeURIComponent(u)}`,
      check: (r) => {
        if (r.status !== 200) return false;
        const d = JSON.parse(r.body);
        const meta = [d.name, d.location, d.company, `${d.public_repos} репо`].filter(Boolean).join(" · ");
        return { found: true, meta };
      },
    },
    {
      name: "Telegram",
      url: (u) => `https://t.me/${u}`,
      api: (u) => `https://t.me/${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => {
        if (!r.ok || !r.body) return false;
        const m = r.body.match(/<div class="tgme_page_title"[^>]*><span[^>]*>([^<]+)<\/span>/i) ||
                  r.body.match(/<meta property="og:title" content="([^"]+)"/i);
        if (!m || m[1].startsWith("Telegram: Contact")) return false;
        return { found: true, meta: m[1].trim() };
      },
    },
    {
      name: "VK",
      url: (u) => `https://vk.com/${u}`,
      api: (u) => `https://vk.com/${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => {
        if (r.status !== 200 || !r.body) return false;
        if (r.body.includes("404 Not Found") || r.body.includes("Page not found") || r.body.includes("Страница не найдена")) return false;
        const t = r.body.match(/<title>([^<]+)<\/title>/i);
        return { found: true, meta: t ? t[1].replace(/\s*\|\s*ВКонтакте.*/i, "").trim() : "" };
      },
    },
    {
      name: "Reddit",
      url: (u) => `https://www.reddit.com/user/${u}`,
      api: (u) => `https://www.reddit.com/user/${encodeURIComponent(u)}/about.json`,
      check: (r) => {
        if (r.status !== 200) return false;
        const d = JSON.parse(r.body);
        if (!d.data || d.error) return false;
        return { found: true, meta: `Карма: ${d.data.total_karma ?? 0}` };
      },
    },
    {
      name: "GitLab",
      url: (u) => `https://gitlab.com/${u}`,
      api: (u) => `https://gitlab.com/api/v4/users?username=${encodeURIComponent(u)}`,
      check: (r) => {
        if (r.status !== 200) return false;
        const arr = JSON.parse(r.body);
        if (!Array.isArray(arr) || !arr.length) return false;
        return { found: true, meta: arr[0].name || arr[0].state };
      },
    },
    {
      name: "Habr",
      url: (u) => `https://habr.com/ru/users/${u}/`,
      api: (u) => `https://habr.com/ru/users/${encodeURIComponent(u)}/`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && !r.body.includes("Страница не найдена"),
    },
    {
      name: "Dev.to",
      url: (u) => `https://dev.to/${u}`,
      api: (u) => `https://dev.to/api/users/by_username?url=${encodeURIComponent(u)}`,
      check: (r) => {
        if (r.status !== 200) return false;
        const d = JSON.parse(r.body);
        return d && d.id ? { found: true, meta: d.name || "" } : false;
      },
    },
    {
      name: "HackerNews",
      url: (u) => `https://news.ycombinator.com/user?id=${u}`,
      api: (u) => `https://hacker-news.firebaseio.com/v0/user/${encodeURIComponent(u)}.json`,
      check: (r) => {
        if (r.status !== 200 || r.body === "null") return false;
        const d = JSON.parse(r.body);
        return d && d.id ? { found: true, meta: `Карма: ${d.karma ?? 0}` } : false;
      },
    },
    {
      name: "Keybase",
      url: (u) => `https://keybase.io/${u}`,
      api: (u) => `https://keybase.io/_/api/1.0/user/lookup.json?usernames=${encodeURIComponent(u)}`,
      check: (r) => {
        if (r.status !== 200) return false;
        const d = JSON.parse(r.body);
        const t = d.them && d.them[0];
        return t && t.id ? { found: true, meta: t.profile?.full_name || "PGP/Keybase" } : false;
      },
    },
    {
      name: "Wikipedia (RU)",
      url: (u) => `https://ru.wikipedia.org/wiki/Участник:${u}`,
      api: (u) => `https://ru.wikipedia.org/w/api.php?action=query&list=users&ususers=${encodeURIComponent(u)}&usprop=editcount&format=json&origin=*`,
      check: (r) => {
        if (r.status !== 200) return false;
        const d = JSON.parse(r.body);
        const usr = d.query?.users?.[0];
        return usr && usr.userid ? { found: true, meta: `Правок: ${usr.editcount ?? 0}` } : false;
      },
    },
    {
      name: "Steam",
      url: (u) => `https://steamcommunity.com/id/${u}`,
      api: (u) => `https://steamcommunity.com/id/${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && r.body && !r.body.includes("The specified profile could not be found"),
    },
    {
      name: "TikTok",
      url: (u) => `https://www.tiktok.com/@${u}`,
      api: (u) => `https://www.tiktok.com/@${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && r.body && r.body.includes(`"uniqueId":"${u}"`),
    },
    {
      name: "YouTube",
      url: (u) => `https://www.youtube.com/@${u}`,
      api: (u) => `https://www.youtube.com/@${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && !r.body.includes("<title>404 Not Found</title>"),
    },
    {
      name: "Twitch",
      url: (u) => `https://www.twitch.tv/${u}`,
      api: (u) => `https://www.twitch.tv/${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200,
    },
    {
      name: "PyPI",
      url: (u) => `https://pypi.org/user/${u}/`,
      api: (u) => `https://pypi.org/user/${encodeURIComponent(u)}/`,
      bridgeOnly: true,
      check: (r) => r.status === 200,
    },
    {
      name: "npm",
      url: (u) => `https://www.npmjs.com/~${u}`,
      api: (u) => `https://www.npmjs.com/~${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200,
    },
    {
      name: "Medium",
      url: (u) => `https://medium.com/@${u}`,
      api: (u) => `https://medium.com/@${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && !r.body.includes("PAGE NOT FOUND"),
    },
    {
      name: "Pinterest",
      url: (u) => `https://www.pinterest.com/${u}/`,
      api: (u) => `https://www.pinterest.com/${encodeURIComponent(u)}/`,
      bridgeOnly: true,
      check: (r) => r.status === 200 && !r.body.includes("User not found"),
    },
    {
      name: "SoundCloud",
      url: (u) => `https://soundcloud.com/${u}`,
      api: (u) => `https://soundcloud.com/${encodeURIComponent(u)}`,
      bridgeOnly: true,
      check: (r) => r.status === 200,
    },
    {
      name: "Instagram",
      url: (u) => `https://www.instagram.com/${u}/`,
      bridgeOnly: true,
      manualOnly: true,
    },
    {
      name: "X (Twitter)",
      url: (u) => `https://x.com/${u}`,
      bridgeOnly: true,
      manualOnly: true,
    },
  ];

  window.OsintSearch = {
    detectType,
    bridgeFetch,
    bridgeJson,
    md5,
    async run(rawQuery, forcedMode, ctx) {
      const { resultsEl, linksEl, add, link, stat, onAddGraph, onJumpGeo, onQuickSearch, signal } = ctx;
      const q = rawQuery.trim();
      const mode = forcedMode === "auto" ? detectType(q) : forcedMode;

      const modeLabels = {
        username: "Никнейм / Соцсети",
        domain: "Домен / Сеть",
        ip: "IP-адрес / Гео",
        email: "Email",
        phone: "Телефон",
        person: "ФИО / Организация / Тема",
        pubs: "Публикации и архивы",
      };

      const badge = add(resultsEl, "div", "");
      badge.className = "stat";
      badge.textContent = "Режим поиска";
      add(badge, "b", modeLabels[mode] || mode);

      const graphBtn = (label, a, b) => {
        if (!onAddGraph) return null;
        const btn = add(resultsEl, "button", label);
        btn.className = "secondary";
        btn.onclick = () => onAddGraph(a, b);
        return btn;
      };

      // 1. USERNAME OSINT
      if (mode === "username") {
        const u = q.replace(/^@/, "");
        const hasBridge = !!(window.AtlasBridge && window.AtlasBridge.fetchAsync);
        const statusEl = add(resultsEl, "p", `Проверка ${PLATFORMS.length} площадок для «${u}»…`);
        const filterRow = add(resultsEl, "div", "");
        filterRow.className = "row";
        let onlyFound = false;
        const toggleBtn = add(filterRow, "button", "Показать только найденные");
        toggleBtn.className = "secondary";
        const foundBox = add(resultsEl, "div", "");
        const otherBox = add(resultsEl, "div", "");

        toggleBtn.onclick = () => {
          onlyFound = !onlyFound;
          otherBox.hidden = onlyFound;
          toggleBtn.textContent = onlyFound ? "Показать все площадки" : "Показать только найденные";
        };

        let checked = 0;
        let foundCount = 0;
        const updateProg = () => {
          statusEl.textContent = `Проверено: ${checked} / ${PLATFORMS.length} · Найдено: ${foundCount}`;
        };

        const tasks = PLATFORMS.map(async (pl) => {
          const targetUrl = pl.url(u);
          if (pl.manualOnly || (pl.bridgeOnly && !hasBridge)) {
            checked++;
            updateProg();
            link(otherBox, `↗ ${pl.name} (открыть вручную)`, targetUrl);
            return;
          }
          try {
            const res = await bridgeFetch(pl.api(u), "GET", 8500);
            if (signal.aborted) return;
            const chk = pl.check(res);
            checked++;
            if (chk) {
              foundCount++;
              const label = typeof chk === "object" && chk.meta ? `✅ ${pl.name} · ${chk.meta}` : `✅ ${pl.name} · Найден`;
              const row = add(foundBox, "div", "");
              row.className = "row";
              const a = add(row, "a", label);
              a.href = targetUrl;
              a.style.flex = "1";
              a.style.marginTop = "0";
              if (onAddGraph) {
                const gb = add(row, "button", "+Граф");
                gb.className = "secondary";
                gb.style.width = "auto";
                gb.onclick = () => onAddGraph(u, pl.name);
              }
            } else {
              const p = add(otherBox, "div", `${pl.name} — не найден`);
              p.className = "stat";
            }
          } catch {
            checked++;
            link(otherBox, `↗ ${pl.name} (проверить)`, targetUrl);
          }
          updateProg();
        });

        // Also run dorks
        add(linksEl, "h2", "Dorks и глубокий поиск");
        const enc = encodeURIComponent(`"${u}"`);
        link(linksEl, "Google · точное совпадение", `https://www.google.com/search?q=${enc}`);
        link(linksEl, "Google · соцсети (VK/TG/OK/IG)", `https://www.google.com/search?q=${encodeURIComponent(`"${u}" (site:vk.com OR site:t.me OR site:ok.ru OR site:instagram.com)`)}`);
        link(linksEl, "Яндекс · точное совпадение", `https://yandex.ru/search/?text=${enc}`);
        link(linksEl, "InstantUsername · быстрая проверка", `https://instantusername.com/?q=${encodeURIComponent(u)}`);

        await Promise.all(tasks);
        return;
      }

      // 2. IP OSINT
      if (mode === "ip") {
        add(resultsEl, "h2", `IP · ${q}`);
        const status = add(resultsEl, "p", "Запрос геолокации, ASN и RDAP…");
        const [geo, rdap] = await Promise.all([
          bridgeJson(`https://ipwho.is/${encodeURIComponent(q)}`),
          bridgeJson(`https://rdap.org/ip/${encodeURIComponent(q)}`),
        ]);
        if (signal.aborted) return;
        status.textContent = "";

        if (geo && geo.success !== false) {
          stat(resultsEl, "Страна / Город", [geo.country, geo.region, geo.city].filter(Boolean).join(", ") || "—");
          stat(resultsEl, "Провайдер (ISP)", geo.connection?.isp || geo.connection?.org || "—");
          stat(resultsEl, "ASN", geo.connection?.asn ? `AS${geo.connection.asn}` : "—");
          stat(resultsEl, "Координаты", Number.isFinite(geo.latitude) ? `${geo.latitude}, ${geo.longitude}` : "—");
          stat(resultsEl, "Часовой пояс", geo.timezone?.id || "—");

          if (Number.isFinite(geo.latitude) && Number.isFinite(geo.longitude) && onJumpGeo) {
            const row = add(resultsEl, "div", "");
            row.className = "row";
            const b1 = add(row, "button", "Места рядом (Overpass)");
            b1.onclick = () => onJumpGeo(geo.latitude, geo.longitude, "places");
            const b2 = add(row, "button", "Sun/Moon");
            b2.className = "secondary";
            b2.onclick = () => onJumpGeo(geo.latitude, geo.longitude, "solar");
          }
          if (onAddGraph && geo.connection?.org) {
            graphBtn("+ Добавить в граф", q, geo.connection.org);
          }
        } else {
          add(resultsEl, "p", "Геолокация IP недоступна.");
        }

        if (rdap) {
          add(resultsEl, "h2", "RDAP / Сеть");
          stat(resultsEl, "Блок / Имя", [rdap.name, rdap.handle].filter(Boolean).join(" · ") || "—");
          stat(resultsEl, "Страна регистрации", rdap.country || "—");
          stat(resultsEl, "Тип", rdap.type || "—");
        }

        add(linksEl, "h2", "Сканеры и базы IP");
        link(linksEl, "Shodan", `https://www.shodan.io/host/${encodeURIComponent(q)}`);
        link(linksEl, "Censys", `https://search.censys.io/hosts/${encodeURIComponent(q)}`);
        link(linksEl, "AbuseIPDB", `https://www.abuseipdb.com/check/${encodeURIComponent(q)}`);
        link(linksEl, "VirusTotal", `https://www.virustotal.com/gui/ip-address/${encodeURIComponent(q)}`);
        link(linksEl, "BGPView", `https://bgpview.io/ip/${encodeURIComponent(q)}`);
        return;
      }

      // 3. DOMAIN OSINT
      if (mode === "domain") {
        const d = extractDomain(q);
        add(resultsEl, "h2", `Домен · ${d}`);
        const status = add(resultsEl, "p", "Запрос DNS, RDAP, SSL (crt.sh) и Wayback…");

        const [dnsA, dnsMX, dnsTXT, dnsNS, rdap, crt, wb] = await Promise.all([
          bridgeJson(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=A`),
          bridgeJson(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=MX`),
          bridgeJson(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=TXT`),
          bridgeJson(`https://dns.google/resolve?name=${encodeURIComponent(d)}&type=NS`),
          bridgeJson(`https://rdap.org/domain/${encodeURIComponent(d)}`),
          bridgeJson(`https://crt.sh/?q=${encodeURIComponent("%." + d)}&output=json`, 12000),
          bridgeJson(`https://archive.org/wayback/available?url=${encodeURIComponent(d)}`),
        ]);
        if (signal.aborted) return;
        status.textContent = "";

        // DNS A
        const ips = (dnsA?.Answer || []).filter((a) => a.type === 1).map((a) => a.data);
        stat(resultsEl, "IPv4 (A)", ips.length ? ips.join(", ") : "—");
        for (const ip of ips.slice(0, 3)) {
          const b = add(resultsEl, "button", `Пробить IP ${ip}`);
          b.className = "secondary";
          b.onclick = () => onQuickSearch(ip, "ip");
        }
        const mxs = (dnsMX?.Answer || []).map((a) => a.data);
        stat(resultsEl, "Почта (MX)", mxs.length ? mxs.slice(0, 3).join("; ") : "—");
        const nss = (dnsNS?.Answer || []).map((a) => a.data);
        stat(resultsEl, "NS-серверы", nss.length ? nss.slice(0, 4).join(", ") : "—");
        const txts = (dnsTXT?.Answer || []).map((a) => a.data).filter((t) => /spf|dmarc|google|yandex|verify/i.test(t));
        if (txts.length) stat(resultsEl, "TXT (SPF/Verify)", txts.slice(0, 3).join(" | "));

        // RDAP
        if (rdap) {
          add(resultsEl, "h2", "RDAP / Регистрация");
          const reg = rdap.entities?.find((e) => e.roles?.includes("registrar"))?.vcardArray?.[1]?.find((x) => x[0] === "fn")?.[3];
          const created = rdap.events?.find((e) => e.eventAction === "registration")?.eventDate?.slice(0, 10);
          const expires = rdap.events?.find((e) => e.eventAction === "expiration")?.eventDate?.slice(0, 10);
          stat(resultsEl, "Регистратор", reg || "—");
          stat(resultsEl, "Создан / Истекает", `${created || "—"} / ${expires || "—"}`);
          if (rdap.status?.length) stat(resultsEl, "Статус", rdap.status.slice(0, 3).join(", "));
        }

        // Wayback
        const snap = wb?.archived_snapshots?.closest;
        if (snap && snap.url) {
          add(resultsEl, "h2", "Wayback Machine");
          link(resultsEl, `Архив от ${snap.timestamp.slice(0, 8)}`, snap.url);
        }

        // crt.sh subdomains
        if (Array.isArray(crt) && crt.length) {
          const subs = [...new Set(crt.flatMap((c) => (c.name_value || "").split("\n")).map((s) => s.trim().replace(/^\*\./, "")).filter((s) => s && s.endsWith(d)))].slice(0, 20);
          if (subs.length) {
            add(resultsEl, "h2", `Поддомены из SSL (crt.sh · ${subs.length})`);
            for (const sub of subs) {
              const row = add(resultsEl, "div", "");
              row.className = "row";
              const a = add(row, "a", sub);
              a.href = `https://${sub}`;
              a.style.flex = "1";
              a.style.marginTop = "0";
              const qb = add(row, "button", "DNS");
              qb.className = "secondary";
              qb.style.width = "auto";
              qb.onclick = () => onQuickSearch(sub, "domain");
            }
          }
        }

        add(linksEl, "h2", "Инструменты и Dorks");
        link(linksEl, "VirusTotal · домен", `https://www.virustotal.com/gui/domain/${encodeURIComponent(d)}`);
        link(linksEl, "crt.sh · все сертификаты", `https://crt.sh/?q=${encodeURIComponent("%." + d)}`);
        link(linksEl, "Google · site:" + d, `https://www.google.com/search?q=${encodeURIComponent("site:" + d)}`);
        link(linksEl, "Google · файлы (PDF/XLS/DOC)", `https://www.google.com/search?q=${encodeURIComponent(`site:${d} (filetype:pdf OR filetype:xlsx OR filetype:docx)`)}`);
        link(linksEl, "Shodan · поиск по домену", `https://www.shodan.io/search?query=${encodeURIComponent("hostname:" + d)}`);
        return;
      }

      // 4. EMAIL OSINT
      if (mode === "email") {
        const em = q.toLowerCase();
        const [local, dom] = em.split("@");
        add(resultsEl, "h2", `Email · ${em}`);
        if (!dom || !dom.includes(".")) {
          add(resultsEl, "p", "Некорректный формат email.");
          return;
        }
        const providerType = DISPOSABLE.has(dom) ? "⚠️ Временный (Disposable)" : FREE_MAIL.has(dom) ? "Публичный провайдер" : "Корпоративный / Свой домен";
        stat(resultsEl, "Тип домена", providerType);
        stat(resultsEl, "Локальная часть", local);

        const status = add(resultsEl, "p", "Проверка MX-записей, Gravatar и GitHub…");
        const hash = md5(em);
        const [dnsMX, grav, gh] = await Promise.all([
          bridgeJson(`https://dns.google/resolve?name=${encodeURIComponent(dom)}&type=MX`),
          bridgeJson(`https://en.gravatar.com/${hash}.json`),
          bridgeJson(`https://api.github.com/search/users?q=${encodeURIComponent(em + " in:email")}`),
        ]);
        if (signal.aborted) return;
        status.textContent = "";

        const mxs = (dnsMX?.Answer || []).map((a) => a.data);
        stat(resultsEl, "MX-серверы домена", mxs.length ? `✅ Есть (${mxs.slice(0, 2).join(", ")})` : "❌ Не найдены");

        if (grav && grav.entry && grav.entry[0]) {
          const g = grav.entry[0];
          stat(resultsEl, "Gravatar", `✅ ${g.displayName || g.preferredUsername || "Найден"}`);
          link(resultsEl, "Профиль Gravatar", g.profileUrl || `https://gravatar.com/${hash}`);
        } else {
          stat(resultsEl, "Gravatar", "Не найден");
        }

        if (gh && Array.isArray(gh.items) && gh.items.length) {
          for (const u of gh.items.slice(0, 3)) {
            link(resultsEl, `✅ GitHub · ${u.login}`, u.html_url);
          }
        } else {
          stat(resultsEl, "GitHub по email", "Совпадений нет");
        }

        if (onAddGraph) graphBtn("+ Добавить в граф", em, dom);

        add(linksEl, "h2", "Проверка утечек и упоминаний");
        link(linksEl, "Epieos · Google/Gravatar/аккаунты", `https://epieos.com/?q=${encodeURIComponent(em)}`);
        link(linksEl, "Have I Been Pwned", `https://haveibeenpwned.com/account/${encodeURIComponent(em)}`);
        link(linksEl, "Google · точный поиск email", `https://www.google.com/search?q=${encodeURIComponent(`"${em}"`)}`);
        link(linksEl, "Яндекс · точный поиск email", `https://yandex.ru/search/?text=${encodeURIComponent(`"${em}"`)}`);
        const domBtn = add(linksEl, "button", `Пробить домен ${dom}`);
        domBtn.className = "secondary";
        domBtn.onclick = () => onQuickSearch(dom, "domain");
        return;
      }

      // 5. PHONE OSINT
      if (mode === "phone") {
        add(resultsEl, "h2", `Телефон · ${q}`);
        const num = window.libphonenumber ? libphonenumber.parsePhoneNumberFromString(q, "RU") : null;
        if (!num || !num.isValid()) {
          add(resultsEl, "p", "Номер не распознан как валидный. Укажите с кодом страны (например, +7...).");
        } else {
          const country = num.country;
          const countryName = country && Intl.DisplayNames ? new Intl.DisplayNames(["ru"], { type: "region" }).of(country) : country || "—";
          stat(resultsEl, "Страна", countryName);
          stat(resultsEl, "Код страны", "+" + num.countryCallingCode);
          stat(resultsEl, "Формат E.164", num.number);
          stat(resultsEl, "Международный", num.formatInternational());
          stat(resultsEl, "Тип", num.getType() || "—");
          if (country === "RU" && num.getType() === "FIXED_LINE" && window.regions) {
            stat(resultsEl, "Регион РФ", window.regions[num.number.slice(1, 5)] || "Нет данных");
          }
          const digits = num.number.replace(/\D/g, "");
          const nat = num.formatNational();
          if (onAddGraph) graphBtn("+ Добавить в граф", num.number, countryName);

          add(linksEl, "h2", "Мессенджеры и поиск");
          link(linksEl, "Telegram · открыть чат", `https://t.me/+${digits}`);
          link(linksEl, "WhatsApp · открыть чат", `https://wa.me/${digits}`);
          link(linksEl, "Google · все форматы номера", `https://www.google.com/search?q=${encodeURIComponent(`"${num.number}" OR "${digits}" OR "${nat}"`)}`);
          link(linksEl, "Яндекс · все форматы номера", `https://yandex.ru/search/?text=${encodeURIComponent(`"${num.number}" OR "${digits}" OR "${nat}"`)}`);
          return;
        }
        const digits = q.replace(/\D/g, "");
        add(linksEl, "h2", "Поиск по цифрам");
        link(linksEl, "Google · точное совпадение", `https://www.google.com/search?q=${encodeURIComponent(`"${q}" OR "${digits}"`)}`);
        link(linksEl, "Яндекс · точное совпадение", `https://yandex.ru/search/?text=${encodeURIComponent(`"${q}" OR "${digits}"`)}`);
        return;
      }

      // 6. PERSON / ORG / TOPIC + 7. PUBLICATIONS
      const clean = q.replace(/["«»]/g, "").trim();
      const quoted = encodeURIComponent('"' + clean + '"');

      async function lookupBlock(title, url, parse) {
        const block = add(resultsEl, "div", "");
        add(block, "h2", title);
        const status = add(block, "p", "Поиск…");
        const data = await bridgeJson(url, 12000);
        if (signal.aborted) return;
        if (!data) {
          status.textContent = "Источник недоступен. Попробуйте позже.";
          return;
        }
        try {
          const rows = parse(data).filter(([name]) => name).slice(0, 5);
          status.textContent = rows.length ? "" : "Совпадений нет";
          for (const [name, target] of rows) link(block, String(name), target);
        } catch {
          status.textContent = "Совпадений нет";
        }
      }

      const jobs = [];
      if (mode === "person") {
        jobs.push(
          lookupBlock(
            "GLEIF · Организации (LEI)",
            `https://api.gleif.org/api/v1/lei-records?filter[entity.legalName]=${encodeURIComponent(clean)}&page[size]=5`,
            (d) => (d.data || []).map((i) => [
              `${i.attributes?.entity?.legalName?.name} (${i.attributes?.entity?.jurisdiction || ""})`,
              `https://search.gleif.org/#/record/${i.id}`,
            ])
          ),
          lookupBlock(
            "Википедия (RU)",
            `https://ru.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=5&origin=*`,
            (d) => (d[1] || []).map((t, idx) => [t, d[3][idx]])
          ),
          lookupBlock(
            "GitHub · Пользователи и организации",
            `https://api.github.com/search/users?q=${encodeURIComponent(clean)}&per_page=5`,
            (d) => (d.items || []).map((u) => [u.login, u.html_url])
          )
        );
      }

      jobs.push(
        lookupBlock(
          "Crossref · статьи",
          `https://api.crossref.org/works?rows=3&query.title=${encodeURIComponent(clean)}`,
          (d) => (d.message?.items || []).filter((i) => i.DOI).map((i) => [i.title?.[0], "https://doi.org/" + i.DOI])
        ),
        lookupBlock(
          "Open Library · книги",
          `https://openlibrary.org/search.json?limit=3&fields=key,title&q=${quoted}`,
          (d) => (d.docs || []).map((i) => [i.title, "https://openlibrary.org" + i.key])
        ),
        lookupBlock(
          "Internet Archive · тексты",
          `https://archive.org/advancedsearch.php?output=json&rows=3&fl[]=title&fl[]=identifier&q=mediatype%3Atexts%20AND%20title%3A${quoted}`,
          (d) => (d.response?.docs || []).map((i) => [i.title, "https://archive.org/details/" + encodeURIComponent(i.identifier)])
        )
      );

      add(linksEl, "h2", "Ещё по точной фразе");
      link(linksEl, "Google Scholar", "https://scholar.google.com/scholar?q=" + quoted);
      link(linksEl, "Google Книги", "https://books.google.com/books?q=" + quoted);
      link(linksEl, "Википедия", "https://ru.wikipedia.org/w/index.php?search=" + quoted);
      if (mode === "person") {
        link(linksEl, "Google · соцсети и упоминания", `https://www.google.com/search?q=${quoted}`);
        link(linksEl, "Яндекс · поиск", `https://yandex.ru/search/?text=${quoted}`);
        link(linksEl, "ФНС ЕГРЮЛ (открыть реестр)", "https://egrul.nalog.ru/");
        link(linksEl, "ФНС Прозрачный бизнес", "https://pb.nalog.ru/");
      }

      await Promise.all(jobs);
    },
  };
})();
