/* ===== Star Office · 차차 비서실 ===== */
(function () {
  "use strict";

  var TABS_OWNER = "starOffice.v1";
  var viewEl = document.getElementById("view");
  var tabsEl = document.getElementById("tabs");
  var data = null;
  var current = "office";

  /* ---------- helpers ---------- */
  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function partById(id) {
    for (var i = 0; i < data.parts.length; i++) {
      if (data.parts[i].id === id) return data.parts[i];
    }
    return null;
  }

  function hasUrgent(part) {
    return (part.cards || []).some(function (c) { return c.tone === "urgent"; });
  }

  /* 체크 상태 키: 항목 순서가 바뀌거나 문구가 바뀌면 예전 체크가 따라붙지 않도록 문구 기준 */
  function checkKey(part, text) {
    var h = 0;
    for (var i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return TABS_OWNER + "." + part.id + "." + (h >>> 0).toString(36);
  }

  /* ---------- tabs ---------- */
  function renderTabs() {
    tabsEl.innerHTML = "";
    var office = el("button", "tab");
    office.type = "button";
    office.setAttribute("role", "tab");
    office.dataset.target = "office";
    office.innerHTML = '<span class="t-emoji">🏢</span><span>오피스</span>';
    tabsEl.appendChild(office);

    data.parts.forEach(function (part) {
      var tab = el("button", "tab");
      tab.type = "button";
      tab.setAttribute("role", "tab");
      tab.dataset.target = part.id;
      tab.innerHTML =
        '<span class="t-emoji">' + part.emoji + "</span><span>" + part.label + "</span>";
      tabsEl.appendChild(tab);
    });

    tabsEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".tab");
      if (!btn) return;
      go(btn.dataset.target);
    });
  }

  function syncTabs() {
    var tabs = tabsEl.querySelectorAll(".tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].dataset.target === current;
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
      tabs[i].tabIndex = on ? 0 : -1;
      if (on && typeof tabs[i].scrollIntoView === "function") {
        tabs[i].scrollIntoView({ block: "nearest", inline: "nearest" });
      }
    }
  }

  /* ---------- office view ---------- */
  function officeView() {
    var frag = document.createDocumentFragment();

    /* summary card */
    var ws = el("section", "ws");
    ws.appendChild(el("div", "kicker", data.workspace.kicker));
    var h2 = el("h2");
    h2.innerHTML = data.workspace.title;
    ws.appendChild(h2);
    ws.appendChild(el("p", null, data.workspace.desc));
    var chips = el("div", "chips");
    data.workspace.chips.forEach(function (c) {
      var chip = el("span", "chip");
      chip.appendChild(el("span", "d " + c.dot));
      chip.appendChild(document.createTextNode(c.label));
      chips.appendChild(chip);
    });
    ws.appendChild(chips);
    frag.appendChild(ws);

    /* map card */
    var card = el("section", "mapcard");
    var head = el("div", "map-head");
    head.appendChild(el("span", "map-title", "OFFICE MAP · 5 ROOMS"));
    head.appendChild(el("span", "map-hint", "핀을 눌러 이동"));
    card.appendChild(head);

    var map = el("div", "map");
    var img = el("img");
    img.src = "assets/office-map.jpg";
    img.alt = "차차가 일하는 아이소메트릭 비서실 — 오하우, 강점·코칭, AI·콘텐츠, 가족·일정, 정기결제 5개 구역";
    img.loading = "eager";
    map.appendChild(img);

    data.parts.forEach(function (part) {
      var pin = el("button", "pin");
      pin.type = "button";
      pin.style.left = part.pin.left;
      pin.style.top = part.pin.top;
      pin.setAttribute("aria-label", part.label + " 파트 열기");
      pin.innerHTML = '<span class="pi">' + part.emoji + "</span><span>" + part.label + "</span>";
      if (hasUrgent(part)) pin.appendChild(el("span", "pd"));
      pin.addEventListener("click", function () { go(part.id); });
      map.appendChild(pin);
    });
    card.appendChild(map);

    /* day bar */
    var bar = el("div", "daybar");
    var top = el("div", "daybar-top");
    var left = el("span");
    left.innerHTML = "<strong>" + data.dayBar.label + "</strong> · " + data.dayBar.count;
    top.appendChild(left);
    top.appendChild(el("span", "muted", data.updatedLabel));
    bar.appendChild(top);

    var list = el("div", "daylist");
    data.dayBar.items.forEach(function (item) {
      var row = el("div", "dayitem");
      row.appendChild(el("span", "time", item.time));
      row.appendChild(el("span", null, item.text));
      list.appendChild(row);
    });
    bar.appendChild(list);
    card.appendChild(bar);
    frag.appendChild(card);

    return frag;
  }

  /* ---------- part view ---------- */
  function partView(part) {
    var frag = document.createDocumentFragment();

    var hero = el("section", "phero");
    hero.style.setProperty("--tint", part.tint);
    hero.style.setProperty("--accent", part.accent);

    var top = el("div", "phero-top");
    top.appendChild(el("div", "pemoji", part.emoji));
    var headText = el("div");
    headText.appendChild(el("h2", "ptitle", part.title));
    headText.appendChild(el("p", "psub", part.subtitle));
    top.appendChild(headText);
    hero.appendChild(top);

    hero.appendChild(el("p", "psummary", part.summary));

    if (part.note) {
      var note = el("div", "note");
      note.appendChild(el("span", "face", "차"));
      note.appendChild(el("span", null, part.note));
      hero.appendChild(note);
    }

    var chips = el("div", "chips");
    part.chips.forEach(function (label) {
      chips.appendChild(el("span", "chip", label));
    });
    hero.appendChild(chips);
    frag.appendChild(hero);

    /* status cards */
    frag.appendChild(sectionHead("지금 상태", part.cards.length + "개"));
    var items = el("div", "items");
    part.cards.forEach(function (c) {
      var item = el("div", "item");
      item.style.setProperty("--accent", part.accent);
      item.appendChild(el("span", "mark"));
      var main = el("div", "item-main");
      main.appendChild(el("h4", null, c.title));
      main.appendChild(el("p", null, c.meta));
      item.appendChild(main);
      if (c.badge) item.appendChild(el("span", "badge " + (c.tone || "plain"), c.badge));
      items.appendChild(item);
    });
    frag.appendChild(items);

    /* checklist */
    if (part.checklist && part.checklist.length) {
      frag.appendChild(sectionHead("체크리스트", "눌러서 완료"));
      var wrap = el("div", "checkwrap");
      wrap.style.setProperty("--accent", part.accent);
      part.checklist.forEach(function (text, i) {
        var row = el("label", "checkrow");
        var input = el("input");
        input.type = "checkbox";
        input.dataset.key = checkKey(part, text);
        input.checked = load(input.dataset.key) === "1";
        input.addEventListener("change", function () {
          store(input.dataset.key, input.checked ? "1" : "0");
        });
        row.appendChild(input);
        row.appendChild(el("span", "ctext", text));
        wrap.appendChild(row);
      });
      frag.appendChild(wrap);
    }

    /* upcoming alerts */
    if (part.alerts && part.alerts.length) {
      frag.appendChild(sectionHead("다음 알림", "차차가 챙겨요"));
      var alerts = el("div", "alerts");
      part.alerts.forEach(function (a) {
        var row = el("div", "alert");
        row.appendChild(el("span", "atime", a.time));
        row.appendChild(el("span", null, a.text));
        alerts.appendChild(row);
      });
      frag.appendChild(alerts);
    }

    var back = el("button", "back");
    back.type = "button";
    back.innerHTML = "<span>←</span><span>오피스 지도로</span>";
    back.addEventListener("click", function () { go("office"); });
    frag.appendChild(back);

    return frag;
  }

  function sectionHead(title, right) {
    var sec = el("div", "sec");
    sec.appendChild(el("h3", null, title));
    if (right) sec.appendChild(el("span", null, right));
    return sec;
  }

  /* ---------- storage ---------- */
  function load(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function store(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  /* ---------- routing ---------- */
  function go(target) {
    if (target !== "office" && !partById(target)) target = "office";
    if (location.hash !== "#/" + target) {
      history.pushState(null, "", "#/" + target);
    }
    paint(target);
  }

  function paint(target) {
    current = target;
    viewEl.innerHTML = "";
    viewEl.scrollTop = 0;

    if (target === "office") {
      viewEl.appendChild(officeView());
      document.title = "Star Office · 차차 비서실";
    } else {
      var part = partById(target);
      viewEl.appendChild(partView(part));
      document.title = part.label + " · Star Office";
    }

    syncTabs();
    if (window.scrollY > 80) window.scrollTo({ top: 0, behavior: "auto" });
  }

  function fromHash() {
    var id = (location.hash || "").replace(/^#\/?/, "");
    return id && partById(id) ? id : "office";
  }

  /* ---------- boot ---------- */
  function boot(json) {
    data = json;
    document.getElementById("snap").querySelector(".snap-text").textContent = data.snapshot;
    document.getElementById("footDate").textContent = data.updated.replace(/-/g, ".");

    renderTabs();
    paint(fromHash());

    window.addEventListener("hashchange", function () { paint(fromHash()); });
    window.addEventListener("popstate", function () { paint(fromHash()); });

    /* keyboard: left / right between tabs */
    tabsEl.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      var ids = ["office"].concat(data.parts.map(function (p) { return p.id; }));
      var idx = ids.indexOf(current);
      var next = ids[(idx + (e.key === "ArrowRight" ? 1 : ids.length - 1)) % ids.length];
      go(next);
      var btn = tabsEl.querySelector('.tab[data-target="' + next + '"]');
      if (btn) btn.focus();
      e.preventDefault();
    });
  }

  fetch("data.json", { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    })
    .then(boot)
    .catch(function () {
      viewEl.innerHTML =
        '<section class="ws"><div class="kicker">WORKSPACE</div>' +
        "<h2>비서실 자료를 불러오지 못했어요</h2>" +
        "<p>잠시 뒤 새로고침해 주세요. 계속 그렇다면 차차에게 알려 주세요.</p></section>";
    });
})();
