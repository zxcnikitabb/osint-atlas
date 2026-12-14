const $ = (id) => document.getElementById(id),
  val = (id) => $(id).value.trim(),
  nav = document.querySelector("nav");
function add(parent, tag, text) {
  let e = document.createElement(tag);
  e.textContent = text;
  parent.append(e);
  return e;
}
function link(p, t, url) {
  add(p, "a", t).href = url;
}
function stat(p, k, v) {
  let line = add(p, "div", k);
  line.className = "stat";
  add(line, "b", v);
}

const panels = Array.from(document.querySelectorAll("section"));
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
let active = -1;
function show(n) {
  if (n === active || !panels[n]) return;
  const prev = panels[active],
    next = panels[n],
    dir = Math.sign(n - active);
  if (prev?.contains(document.activeElement)) document.activeElement.blur();
  active = n;
  const animate = prev && !reduce.matches && next.animate;
  panels.forEach((s, i) => {
    s.getAnimations?.().forEach((a) => a.cancel());
    s.hidden = i !== n && !(animate && s === prev);
    s.inert = i !== n;
    s.setAttribute("aria-hidden", i !== n);
    nav.children[i].classList.toggle("active", i === n);
    nav.children[i].setAttribute("aria-pressed", i === n);
  });
  nav.style.setProperty("--offset", n * 100 + "%");
  if (!animate) return;
  const timing = { duration: 320, easing: "cubic-bezier(.22,.75,.22,1)" };
  const shift = (x) => ({ transform: "translate3d(" + x + "%,0,0)" });
  const out = prev.animate(
    [shift(0), { ...shift(-100 * dir), opacity: 0.35 }],
    timing,
  );
  out.onfinish = () => {
    if (prev !== panels[active] && !prev.getAnimations().length)
      prev.hidden = true;
  };
  next.animate([{ ...shift(100 * dir), opacity: 0.65 }, shift(0)], timing);
}
const main = document.querySelector("main");
main.addEventListener(
  "touchmove",
  (e) => {
    if (!start) return;
    const t = e.touches[0];
    if (
      Math.abs(t.clientX - start.clientX) >
        1.6 * Math.abs(t.clientY - start.clientY) &&
      e.cancelable
    )
      e.preventDefault();
  },
  { passive: false },
);
let start = null;
main.addEventListener(
  "touchstart",
  (e) => {
    start =
      e.touches.length === 1 && !e.target.closest("input,select,button,label")
        ? e.touches[0]
        : null;
  },
  { passive: true },
);
main.addEventListener("touchcancel", () => (start = null));
main.addEventListener(
  "touchend",
  (e) => {
    if (!start) return;
    const end = e.changedTouches[0],
      dx = end.clientX - start.clientX,
      dy = end.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6)
      show(active - Math.sign(dx));
  },
  { passive: true },
);
const icons = [
  "M9 5a3 3 0 1 0 6 0a3 3 0 1 0-6 0M2 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M16 18a3 3 0 1 0 6 0a3 3 0 1 0-6 0M6 15L10 8M14 8l4 7M8 18h8",
  "M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  "M12 22Q-3 7 8 3Q12 1 16 3Q27 7 12 22M9 10a3 3 0 1 0 6 0a3 3 0 1 0-6 0",
  "M2 7h5l2-3h6l2 3h5v13H2ZM8 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0",
  "M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M15 15l7 7",
];
["Граф", "Sun/Moon", "Места", "EXIF", "Поиск"].forEach((t, i) => {
  let b = add(nav, "button", "");
  b.innerHTML =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="' +
    icons[i] +
    '"/></svg>' +
    t;
  b.onclick = () => show(i);
});
show(4);
function coords(y, x) {
  return [y, x].map((id, i) => {
    let s = val(id).replace(",", ".");
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s) || Math.abs(+s) > [90, 180][i])
      throw Error("Проверьте широту (±90) и долготу (±180)");
    return +s;
  });
}
function form(id, fn) {
  $(id).onsubmit = (e) => {
    e.preventDefault();
    fn();
  };
}
function circle(c, x, y, r, color, fill = false) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.strokeStyle = c.fillStyle = color;
  fill ? c.fill() : c.stroke();
}
function line(c, a, b, color, width) {
  c.beginPath();
  c.strokeStyle = color;
  c.lineWidth = width;
  c.moveTo(...a);
  c.lineTo(...b);
  c.stroke();
}
for (let m = -720; m <= 840; m += 15) {
  let o = add(
    $("zone"),
    "option",
    "UTC" +
      (m < 0 ? "−" : "+") +
      Math.floor(Math.abs(m) / 60) +
      ":" +
      String(Math.abs(m) % 60).padStart(2, "0"),
  );
  o.value = m;
}
$("zone").value = 180;
let now = new Date(Date.now() + 10800000).toISOString();
$("day").value = now.slice(0, 10);
$("hour").value = now.slice(11, 16);
function calc() {
  let p = $("readings"),
    c = $("sky").getContext("2d");
  p.replaceChildren();
  c.clearRect(0, 0, 640, 530);
  try {
    let [y, x] = coords("lat", "lon"),
      off = val("zone") * 60000,
      d = new Date(Date.parse(val("day") + "T" + val("hour") + "Z") - off);
    if (!isFinite(+d)) throw Error("Проверьте дату");
    let sun = SunCalc.getPosition(d, y, x),
      moon = SunCalc.getMoonPosition(d, y, x),
      times = SunCalc.getTimes(
        new Date(Date.parse(val("day") + "T12:00Z") - off),
        y,
        x,
      );
    const deg = (a) => (a * 180) / Math.PI,
      az = (s) => (deg(s.azimuth) + 540) % 360,
      angle = (a) => a.toFixed(1) + "°",
      clock = (t) =>
        isFinite(+t) ? new Date(+t + off).toISOString().slice(11, 16) : "—";
    c.lineWidth = 2;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "bold 24px sans-serif";
    for (let r of [72, 140, 207]) circle(c, 320, 265, r, "#383d49");
    for (let i = 0; i < 60; i++) {
      let point = (r) => [
        320 + r * Math.sin((i * Math.PI) / 30),
        265 - r * Math.cos((i * Math.PI) / 30),
      ];
      line(c, point(207), point(i % 5 ? 214 : 222), "#555e71", 2);
      if (i % 15 === 0) {
        c.fillStyle = "#ced6e7";
        c.fillText("NESW"[i / 15], ...point(244));
      }
    }
    function ray(a, r, col, dash = false) {
      let end = [
        320 + r * Math.sin((a * Math.PI) / 180),
        265 - r * Math.cos((a * Math.PI) / 180),
      ];
      c.setLineDash(dash ? [10, 8] : []);
      line(c, [320, 265], end, col, 5);
      c.setLineDash([]);
      circle(c, ...end, 11, col, true);
    }
    let shadow = (az(sun) + 180) % 360;
    if (sun.altitude > 0) ray(shadow, 202, "#ff3656", true);
    ray(az(moon), 145, "#52e4f5");
    ray(az(sun), 191, "#ffbd42");
    circle(c, 320, 265, 6, "white", true);
    [
      ["🟠 Азимут Солнца", angle(az(sun))],
      ["Высота Солнца", angle(deg(sun.altitude))],
      ["🔴 Направление тени", sun.altitude > 0 ? angle(shadow) : "—"],
      [
        "Тень объекта 1 м",
        sun.altitude > 0 ? (1 / Math.tan(sun.altitude)).toFixed(2) + " м" : "—",
      ],
      ["Восход / закат", clock(times.sunrise) + " / " + clock(times.sunset)],
      ["Солнечный полдень", clock(times.solarNoon)],
      [
        "🔵 Азимут / высота Луны",
        angle(az(moon)) + " / " + angle(deg(moon.altitude)),
      ],
      [
        "Освещённость Луны",
        Math.round(SunCalc.getMoonIllumination(d).fraction * 100) + "%",
      ],
    ].forEach((a) => stat(p, ...a));
  } catch (e) {
    p.textContent = e.message;
  }
}
form("solar", calc);
calc();
$("radius").oninput = () => ($("meters").textContent = val("radius") + " м");
function map(y, x) {
  return (
    "https://www.openstreetmap.org/?mlat=" +
    y +
    "&mlon=" +
    x +
    "#map=17/" +
    y +
    "/" +
    x
  );
}
form("places", async () => {
  let p = $("found"),
    btn = $("places").querySelector("button"),
    ctrl = new AbortController(),
    timer = setTimeout(() => ctrl.abort(), 28000);
  try {
    let [y, x] = coords("yl", "xl");
    btn.disabled = true;
    p.textContent = "Идёт поиск…";
    let q =
      "[out:json][timeout:20];nwr[" +
      val("kind") +
      "](around:" +
      val("radius") +
      "," +
      y +
      "," +
      x +
      ");out center 40;";
    let res = await fetch(
      "https://overpass-api.de/api/interpreter?data=" + encodeURIComponent(q),
      { signal: ctrl.signal },
    );
    if (!res.ok) throw Error();
    let data = await res.json();
    if (data.remark) throw Error();
    p.textContent = data.elements.length
      ? ""
      : "В этом радиусе ничего не найдено";
    for (let e of data.elements) {
      let pt = e.center || e;
      link(
        p,
        e.tags.name || $("kind").selectedOptions[0].text + " · " + e.id,
        map(pt.lat, pt.lon),
      );
    }
  } catch (e) {
    p.textContent = e.message.startsWith("Проверьте")
      ? e.message
      : "Overpass недоступен. Проверьте сеть или повторите позже.";
  } finally {
    clearTimeout(timer);
    btn.disabled = false;
  }
});
$("photo").onchange = async () => {
  let file = $("photo").files[0],
    p = $("info");
  if (!file) return;
  if (file.size > 25 * 1024 * 1024) {
    p.textContent = "Размер превышает 25 МБ";
    return;
  }
  $("photo").disabled = true;
  p.textContent = "Чтение…";
  try {
    let buf = await file.arrayBuffer(),
      m = (await exifr.parse(buf).catch(() => null)) || {};
    p.replaceChildren();
    stat(p, "Файл", file.name);
    stat(p, "Камера", [m.Make, m.Model].filter(Boolean).join(" ") || "—");
    stat(p, "Дата", m.DateTimeOriginal?.toLocaleString("ru") || "—");
    if (m.Software) stat(p, "ПО", m.Software);
    if (m.ExifImageWidth && m.ExifImageHeight)
      stat(p, "Размер", m.ExifImageWidth + "×" + m.ExifImageHeight);
    stat(p, "SHA-256", sha256(buf));
    let y = m.latitude,
      x = m.longitude;
    if (Number.isFinite(y) && Number.isFinite(x)) {
      stat(p, "GPS", y + ", " + x);
      link(p, "Открыть в OpenStreetMap", map(y, x));
      add(p, "button", "Перенести точку в Sun/Moon").onclick = () => {
        $("lat").value = y;
        $("lon").value = x;
        show(1);
        calc();
      };
      const pb = add(p, "button", "Найти места рядом (Overpass)");
      pb.className = "secondary";
      pb.onclick = () => {
        $("yl").value = y;
        $("xl").value = x;
        show(2);
      };
    } else stat(p, "GPS", "Нет данных");
  } catch (e) {
    p.textContent = "Не удалось прочитать фото";
  } finally {
    $("photo").disabled = false;
  }
};
let edges = JSON.parse(localStorage.atlasEdges || "[]");
function draw() {
  localStorage.atlasEdges = JSON.stringify(edges);
  let c = $("graph").getContext("2d"),
    names = [...new Set(edges.flat())];
  $("graph").hidden = !edges.length;
  $("undo").hidden = !edges.length;
  $("clearGraph").hidden = !edges.length;
  $("pairs").replaceChildren();
  c.clearRect(0, 0, 640, 640);
  let pts = new Map(
    names.map((s, i) => {
      let a = (i * 2 * Math.PI) / names.length;
      return [s, [320 + 222 * Math.sin(a), 320 - 222 * Math.cos(a)]];
    }),
  );
  edges.forEach(([a, b]) => {
    line(c, pts.get(a), pts.get(b), "#59667d", 4);
    stat($("pairs"), a, "↔ " + b);
  });
  c.font = "24px sans-serif";
  c.textAlign = "center";
  for (let [s, [x, y]] of pts) {
    circle(c, x, y, 16, "#e7e8ea", true);
    c.fillStyle = "#eee";
    c.fillText(s, x, y + 44, 154);
  }
}
function addGraphEdge(a, b) {
  a = String(a || "").trim().slice(0, 32);
  b = String(b || "").trim().slice(0, 32);
  if (!a || !b || a === b || edges.some((e) => e.includes(a) && e.includes(b)))
    return false;
  if (new Set([...edges.flat(), a, b]).size > 30) {
    alert("Уже 30 узлов");
    return false;
  }
  edges.push([a, b]);
  draw();
  return true;
}
$("undo").onclick = () => {
  edges.pop();
  draw();
};
$("clearGraph").onclick = () => {
  edges = [];
  draw();
};
form("edges", () => {
  let a = val("rootName"),
    b = val("leaf");
  if (!a || !b || a === b || edges.some((e) => e.includes(a) && e.includes(b)))
    return alert("Введите две разные заметки без повтора связи");
  if (addGraphEdge(a, b)) $("leaf").value = "";
});
draw();
const favorites = new Set(JSON.parse(localStorage.atlasFav || "[]"));
const sources = [
  ["ФНС · ЕГРЮЛ", "egrul.nalog.ru/", 5],
  ["ФНС · Прозрачный бизнес", "pb.nalog.ru/", 5],
  ["GLEIF · международный реестр организаций", "search.gleif.org/", 5],
  ["Rusprofile · контрагенты РФ", "www.rusprofile.ru/", 5],
  ["Судебные акты РФ (СудАкт)", "sudact.ru/", 5],
  ["DataTrace · каталог инструментов", "www.datatrace-catalog.ru/", 1],
  ["OSINT Framework · каталог", "osintframework.com/", 1],
  ["InstantUsername · проверка ников", "instantusername.com/", 1],
  ["Epieos · поиск по Email", "epieos.com/", 1],
  ["Have I Been Pwned · утечки", "haveibeenpwned.com/", 1],
  ["Shodan · сканер устройств", "www.shodan.io/", 1],
  ["crt.sh · SSL-сертификаты", "crt.sh/", 1],
  ["VirusTotal · домены и IP", "www.virustotal.com/", 1],
  ["Яндекс Картинки", "yandex.ru/images/", 3],
  ["Google Lens / Картинки", "images.google.com/", 3],
  ["TinEye · обратный поиск фото", "tineye.com/", 3],
  ["Copernicus Browser · спутники", "browser.dataspace.copernicus.eu/", 2],
  ["OpenStreetMap · карты", "www.openstreetmap.org/", 2],
  ["NASA Worldview · Земля", "worldview.earthdata.nasa.gov/", 2],
  ["SunCalc · тени по карте", "www.suncalc.org/", 2],
  ["Wikimedia Commons · фото", "commons.wikimedia.org/", 3],
  ["КиберЛенинка · статьи", "cyberleninka.ru/", 4],
  ["Crossref · публикации", "search.crossref.org/", 4],
  ["НЭБ · книги", "rusneb.ru/", 4],
  ["Internet Archive · архив", "archive.org/", 4],
  ["Open Library · книги", "openlibrary.org/", 4],
];
function catalog() {
  const p = $("catalog"),
    group = $("group").selectedIndex;
  p.replaceChildren();
  for (const [t, u, g] of sources)
    if (
      (!group || g === group || (group === 6 && favorites.has(u))) &&
      (t + " " + u).toLowerCase().includes(val("filter").toLowerCase())
    ) {
      const row = add(p, "div", "");
      row.className = "row";
      link(row, t, "https://" + u);
      const star = add(row, "button", favorites.has(u) ? "★" : "☆");
      star.className = "secondary";
      star.setAttribute("aria-label", "Избранное · " + t);
      star.setAttribute("aria-pressed", favorites.has(u));
      star.onclick = () => {
        if (favorites.has(u)) favorites.delete(u);
        else favorites.add(u);
        localStorage.atlasFav = JSON.stringify([...favorites]);
        catalog();
      };
    }
  if (!p.children.length) p.textContent = "Совпадений нет";
}
$("group").onchange = $("filter").oninput = catalog;
catalog();
let searchCtrl = null;
function resetSearch() {
  if (searchCtrl) searchCtrl.abort();
  searchCtrl = null;
  $("results").replaceChildren();
  $("links").replaceChildren();
}
$("query").oninput = resetSearch;
function runSearch(overrideQuery, overrideMode) {
  resetSearch();
  if (overrideQuery !== undefined) $("query").value = overrideQuery;
  if (overrideMode !== undefined) $("searchMode").value = overrideMode;
  const s = val("query");
  if (!s) {
    $("results").textContent = "Введите запрос";
    return;
  }
  if ($("remember").checked)
    saveTopics([s, ...topics.filter((t) => t !== s)].slice(0, 10));
  searchCtrl = new AbortController();
  const mode = $("searchMode").value;
  window.OsintSearch.run(s, mode, {
    resultsEl: $("results"),
    linksEl: $("links"),
    add,
    link,
    stat,
    signal: searchCtrl.signal,
    onAddGraph: (a, b) => {
      if (addGraphEdge(a, b)) show(0);
    },
    onJumpGeo: (lat, lon, target) => {
      if (target === "places") {
        $("yl").value = lat;
        $("xl").value = lon;
        show(2);
      } else {
        $("lat").value = lat;
        $("lon").value = lon;
        show(1);
        calc();
      }
    },
    onQuickSearch: (nextQ, nextMode) => runSearch(nextQ, nextMode),
  });
}
form("search", () => runSearch());
let topics = JSON.parse(localStorage.atlasTopics || "[]");
function saveTopics(items) {
  topics = items;
  localStorage.atlasTopics = JSON.stringify(items);
  $("recent").replaceChildren();
  for (const t of items) {
    const btn = add($("recent"), "button", t);
    btn.className = "secondary";
    btn.onclick = () => {
      resetSearch();
      $("query").value = t;
      $("query").focus();
    };
  }
  $("purge").hidden = !items.length;
}
$("remember").checked = localStorage.atlasRemember === "yes";
$("remember").onchange = () => {
  localStorage.atlasRemember = $("remember").checked ? "yes" : "no";
  if (!$("remember").checked) saveTopics([]);
};
$("purge").onclick = () => saveTopics([]);
saveTopics(topics);
function wipe() {
  const i = $("typeCheck").selectedIndex;
  $("raw").value = "";
  $("raw").placeholder = [
    "name@example.org",
    "+7 (495) 000-00-00",
    "Серия и номер · 00 00 000000",
  ][i];
  $("raw").inputMode = ["email", "tel", "numeric"][i];
  $("answer").replaceChildren();
}
$("raw").oninput = () => $("answer").replaceChildren();
$("wipe").onclick = $("typeCheck").onchange = wipe;
$("offline").ontoggle = () => {
  if (!$("offline").open) wipe();
};
wipe();
form("check", () => {
  const s = val("raw"),
    p = $("answer"),
    i = $("typeCheck").selectedIndex;
  p.replaceChildren();
  if (i === 2) {
    p.textContent = /^\d{2}\s?\d{2}\s?\d{6}$/.test(s)
      ? "Формат верный · 4 цифры серии и 6 цифр номера"
      : "Нужно 4 цифры серии и 6 цифр номера";
  } else if (i === 0) {
    const [user, domain, ...extra] = s.split("@");
    const ok =
      domain &&
      !extra.length &&
      user.length <= 64 &&
      /^[^\s.@]+(\.[^\s.@]+)*$/.test(user) &&
      /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(user) &&
      domain.includes(".") &&
      domain
        .split(".")
        .every((x) => /^[\p{L}0-9](?:[\p{L}0-9-]{0,61}[\p{L}0-9])?$/u.test(x));
    p.textContent = ok
      ? "Обычный формат верный. Существование ящика не проверялось."
      : "Проверьте адрес. Используйте латиницу до @ и укажите домен с точкой.";
  } else {
    const num =
      /^\+?[\d\s()-]+$/.test(s) &&
      libphonenumber.parsePhoneNumberFromString(s, "RU");
    if (!num || !num.isValid()) {
      p.textContent =
        "Проверьте цифры и код страны. Без + используется Россия.";
      return;
    }
    const country = num.country;
    stat(
      p,
      "Страна",
      country
        ? Intl.DisplayNames
          ? new Intl.DisplayNames(["ru"], { type: "region" }).of(country)
          : country
        : "Не определена",
    );
    stat(p, "Код страны", "+" + num.countryCallingCode);
    stat(
      p,
      "Регион по коду",
      (country === "RU" &&
        num.getType() === "FIXED_LINE" &&
        regions[num.number.slice(1, 5)]) ||
        "Нет данных",
    );
    add(
      p,
      "p",
      "Регион доступен для части городских номеров РФ. Код не показывает текущее местоположение.",
    );
  }
});
