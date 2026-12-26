(function () {
  "use strict";

  var MEDIA = "https://mostafaalwady196-spec.github.io/ashangy";
  var PRACTICAL = ["ct", "contrast", "safety", "maintenance"];
  var app = document.getElementById("app");
  var DATA = null;
  var state = { group: "nazari" };

  /* ---------- storage ---------- */
  var KEY = "ashangy.v1";
  function store() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  }
  function isDone(id, g, n) {
    var s = store();
    return !!(s.done && s.done[id + ":" + g + ":" + n]);
  }
  function markDone(id, g, n, on) {
    var s = store();
    s.done = s.done || {};
    var k = id + ":" + g + ":" + n;
    if (on) s.done[k] = 1; else delete s.done[k];
    save(s);
  }
  function setLast(id, g, n) {
    var s = store();
    s.last = { id: id, g: g, n: n, ts: Date.now() };
    save(s);
  }
  function getLast() { return store().last || null; }

  /* ---------- name ---------- */
  function getName() { return store().name || ""; }
  function setName(v) { var s = store(); s.name = v; save(s); }

  function isAdminRoute() {
    try {
      return /dash-7k2m9/.test(location.hash) || /\/dash-7k2m9\/?$/.test(location.pathname);
    } catch (e) { return false; }
  }
  var CRAWLER = /Googlebot|Google-InspectionTool|bingbot|BingPreview|OAI-SearchBot|ChatGPT-User|Claude-SearchBot|Claude-User|PerplexityBot|Perplexity-User|DuckDuckBot|YandexBot|Applebot/i
    .test((navigator && navigator.userAgent) || "");
  function askName(force) {
    if (isAdminRoute() || CRAWLER) return;
    if (!force && getName()) return;
    var old = document.getElementById("nmask");
    if (old) old.parentNode.removeChild(old);
    var ov = document.createElement("div");
    ov.className = "nmask"; ov.id = "nmask";
    ov.innerHTML = '<div class="nbox" role="dialog" aria-modal="true" aria-labelledby="nttl">' +
      '<div class="nttl" id="nttl">اسمك إيه؟</div>' +
      '<div class="nsub">اكتب اسمك عشان أعرف مين بيفتح المنصة. بيتخزن على جهازك، ومش هيتسأل تاني.</div>' +
      '<input class="nin" id="nin" type="text" autocomplete="name" placeholder="اكتب اسمك" maxlength="40" value="' + esc(getName()) + '">' +
      '<button class="btn primary nbtn" id="nok" type="button" disabled>ابدأ</button>' +
      '</div>';
    document.body.appendChild(ov);
    var inp = ov.querySelector("#nin");
    var btn = ov.querySelector("#nok");
    function sync() { btn.disabled = !(inp.value || "").trim(); }
    sync();
    inp.addEventListener("input", sync);
    try { inp.focus(); } catch (e) {}
    function ok() {
      var v = (inp.value || "").trim().slice(0, 40);
      if (!v) { inp.focus(); return; }
      setName(v);
      if (ov.parentNode) ov.parentNode.removeChild(ov);
      route();
    }
    btn.addEventListener("click", ok);
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); ok(); } });
  }
  window.__askName = function () { askName(true); };

  /* ---------- usage tracking (matching the live platform) ---------- */
  var TRACK = false;           /* يتفعّل لما ننقل المنصة على لينكها النهائي */
  var SUPA_URL = "https://gyjdoibddybuerfvdewr.supabase.co";
  var SUPA_KEY = "sb_publishable_YGk1UIAVpDRxQXaFWHa0Ng_U4SuMw7b";
  var SID = (function () {
    var s = store().sid;
    if (!s) { s = "s" + Math.random().toString(16).slice(2, 14) + Date.now().toString(16); var st = store(); st.sid = s; save(st); }
    return s;
  })();
  function visitRpc(payload) {
    return fetch(SUPA_URL + "/rest/v1/rpc/track_visit", {
      method: "POST",
      headers: { apikey: SUPA_KEY, Authorization: "Bearer " + SUPA_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true
    });
  }
  function track(path, seconds) {
    if (!TRACK) return;
    var base = { p_sid: SID, p_path: path, p_sec: seconds || 0 };
    var nm = getName();
    var payload = nm ? { p_sid: SID, p_path: path, p_sec: seconds || 0, p_name: nm } : base;
    try {
      visitRpc(payload).then(function (res) {
        /* الدالة القديمة ٣ بارامترات بس: لو رجّعت 404 نعيد النداء من غير الاسم عشان الزيارة متضيعش */
        if (res && res.status === 404 && payload.p_name) {
          visitRpc(base).catch(function () {});
        }
      }).catch(function () {});
    } catch (e) {}
  }

  /* تسجيل الزيارة: عند كل تنقّل + كل ٣٠ ثانية، والثواني بتتحسب بس والصفحة ظاهرة */
  var secCounter = 0, lastSentPath = "", lastSentSec = -1, curPath = "/";
  function sendVisit(force) {
    if (!TRACK) return;
    if (!force && curPath === lastSentPath && secCounter === lastSentSec) return;
    lastSentPath = curPath;
    lastSentSec = secCounter;
    track(curPath, secCounter);
  }
  if (TRACK) {
    window.setInterval(function () {
      if (document.visibilityState === "visible") secCounter += 1;
    }, 1000);
    window.setInterval(function () { sendVisit(true); }, 30000);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") sendVisit(true);
    });
  }

  /* ---------- SEO ---------- */
  var SITE = "https://mostafaalwady196-spec.github.io/ashangy";
  var SEO = {
    home: { t: "أشعنجي | منصة محاضرات الأشعة والتصوير الطبي",
      d: "منصة مذاكرة لمحاضرات الأشعة والتصوير الطبي للفرقة الثالثة: ٨ مواد، ملفات المحاضرات، شرح مكتوب، فيديوهات، أسئلة، وخطة مذاكرة بتحفظ تقدمك على جهازك.", p: "/" },
    plan: { t: "خطة المذاكرة | أشعنجي",
      d: "خطة مذاكرة الترم كله: كل مادة ومحاضراتها النظرية والعملية مرتبة، وتقدر تعلّم على اللي خلصته.", p: "/plan" },
    questions: { t: "الأسئلة والكويزات | أشعنجي",
      d: "بنوك أسئلة وكويزات مواد الأشعة للفرقة الثالثة، وإجابات الأسئلة المتكررة — كل ده في مكان واحد.", p: "/questions" },
    progress: { t: "تقدمي | أشعنجي",
      d: "متابعة تقدمك في منصة أشعنجي: نسبة ما خلصته من كل مادة، والتقدم الكلي في الترم. التقدم بيتحفظ على جهازك.", p: "/progress" },
    contact: { t: "تواصل | أشعنجي",
      d: "تواصل مع مسؤول منصة أشعنجي: إيميل وواتساب وتليجرام — لأي سؤال أو ملف ناقص.", p: "/contact" },
    admin: { t: "لوحة المدير | أشعنجي", d: "لوحة إدارة منصة أشعنجي.", p: "/dash-7k2m9" }
  };
  function setMetaName(n, v) {
    var el = document.querySelector('meta[name="' + n + '"]');
    if (el) el.setAttribute("content", v);
  }
  function setMetaProp(p, v) {
    var el = document.querySelector('meta[property="' + p + '"]');
    if (el) el.setAttribute("content", v);
  }
  function applySeo(key, subject) {
    var e = SEO[key] || SEO.home;
    var t = e.t, d = e.d, p = e.p;
    if (key === "subject" && subject) {
      t = subject.en + " — " + subject.ar + " | أشعنجي";
      d = subject.en + " (" + (subject.code || "") + ") " + subject.ar + " — محاضرات وملفات وشرح وفيديوهات على منصة أشعنجي.";
      p = "/";
    }
    document.title = t;
    setMetaName("description", d);
    setMetaName("robots", key === "admin" ? "noindex,nofollow,noarchive" : "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
    var c = document.querySelector('link[rel="canonical"]');
    if (c) c.setAttribute("href", SITE + p);
    setMetaProp("og:title", t); setMetaProp("og:description", d); setMetaProp("og:url", SITE + p);
    setMetaName("twitter:title", t); setMetaName("twitter:description", d);
  }

  function subj(id) { return DATA.filter(function (s) { return s.id === id; })[0]; }
  function groupsOf(s) { return s.inAmali ? ["nazari", "amali"] : ["nazari"]; }
  function lectures(s, g) { return (s[g] && s[g].lectures) || []; }
  function prog(s, g) {
    var ls = lectures(s, g), d = 0;
    ls.forEach(function (l) { if (isDone(s.id, g, l.n)) d++; });
    return { done: d, total: ls.length, pct: ls.length ? Math.round((d / ls.length) * 100) : 0 };
  }
  function overall() {
    var d = 0, t = 0;
    DATA.forEach(function (s) {
      groupsOf(s).forEach(function (g) {
        var p = prog(s, g); d += p.done; t += p.total;
      });
    });
    return { done: d, total: t, pct: t ? Math.round((d / t) * 100) : 0 };
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function media(u) { if (!u) return u; if (u.charAt(0) !== "/") return u; var b = u.split("/").pop(); return MEDIA + "/assets/files/" + b; }

  function ring(pct, size) {
    size = size || 64;
    var r = (size / 2) - 4, c = 2 * Math.PI * r;
    var off = c * (1 - pct / 100);
    return '<div class="ring" style="width:' + size + "px;height:" + size + 'px">' +
      '<svg width="' + size + '" height="' + size + '">' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.22)" stroke-width="4"/>' +
      '<circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="#38bdf8" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '"/>' +
      "</svg><span class=\"val\">" + pct + "%</span></div>";
  }

  /* ---------- views ---------- */
  function heroHTML() {
    var last = getLast();
    var o = overall();
    var t, sub, pct, label;
    if (last && subj(last.id)) {
      var s = subj(last.id);
      t = s.en;
      sub = s.ar + " · محاضرة " + last.n;
      pct = prog(s, last.g).pct;
      label = "كمّل من حيث وقفت";
    } else {
      var first = DATA[0];
      t = first.en;
      sub = first.ar;
      pct = o.pct;
      label = "ابدأ من هنا";
    }
    return '<section class="hero"><div class="hero-in">' +
      '<div class="hero-copy">' +
      '<div class="eyebrow">' + (getName() ? "أهلاً " + esc(getName()) + " · " : "") + 'منصة محاضرات الأشعة · الترم الأول</div>' +
      "<h1>مذاكرتك كلها في مكان واحد</h1>" +
      "<p>محاضرات النظرية والعملي، الملفات، الشرح، والخطة — من غير ما تدوّر.</p>" +
      '<div class="hero-actions"><a class="btn primary" href="#/subject/' + (last ? last.id : DATA[0].id) + '">افتح المواد</a>' +
      '<a class="btn" href="#/plan">خطة المذاكرة</a></div></div>' +
      '<div class="glass"><div class="lbl">' + label + "</div>" +
      '<div class="ttl">' + esc(t) + "</div><div class=\"sub\">" + esc(sub) + "</div>" +
      '<div class="ring-row">' + ring(pct) +
      '<div class="bar"><i style="width:' + pct + '%"></i></div>' +
      '<span style="font-size:12.5px;font-weight:800">' + o.done + "/" + o.total + "</span></div>" +
      '<a class="btn primary wide" href="#/subject/' + (last ? last.id : DATA[0].id) + '">' + (last ? "كمّل من حيث وقفت" : "ابدأ من المادة الأولى") + '</a></div>' +
      "</div></section>";
  }

  function subjectCard(s, i) {
    var g = state.group === "amali" && s.inAmali ? "amali" : "nazari";
    var p = prog(s, g);
    return '<a class="card" style="--i:' + i + '" href="#/subject/' + s.id + '">' +
      '<div class="card-top"><h3>' + esc(s.en) + "</h3>" +
      '<span class="code">' + esc(s.code) + "</span></div>" +
      '<div class="ar">' + esc(s.ar) + "</div>" +
      '<div class="meta"><div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
      "<span>" + p.done + "/" + p.total + " محاضرة</span></div></a>";
  }

  function viewHome() {
    var list = DATA.filter(function (s) {
      return state.group === "nazari" ? true : (s.inAmali && PRACTICAL.indexOf(s.id) >= 0);
    });
    app.innerHTML = '<div class="view">' + heroHTML() +
      '<div class="toolbar">' +
      '<div class="seg"><button data-g="nazari" class="' + (state.group === "nazari" ? "on" : "") + '">نظري</button>' +
      '<button data-g="amali" class="' + (state.group === "amali" ? "on" : "") + '">عملي</button></div>' +
      '<div class="tabs"><a class="on" href="#/">تقدمي</a><a href="#/plan">خطة</a><a href="#/questions">أسئلة</a></div>' +
      '<span class="count">' + list.length + " مواد</span></div>" +
      '<div class="grid">' + list.map(subjectCard).join("") + "</div>" +
      '<div class="section-h"><h2>الخطة</h2><a class="muted" href="#/plan">كل الخطة</a></div>' +
      '<div class="grid">' + planCards(3) + "</div></div>";
    bind();
  }

  function planCards(limit) {
    var buckets = [];
    DATA.forEach(function (s) {
      groupsOf(s).forEach(function (g) {
        var arr = lectures(s, g).filter(function (l) { return !isDone(s.id, g, l.n); })
          .map(function (l) { return { s: s, g: g, l: l }; });
        if (arr.length) buckets.push(arr);
      });
    });
    var items = [], k = 0, more = true;
    while (more) {
      more = false;
      for (var b = 0; b < buckets.length; b++) {
        if (buckets[b][k]) { items.push(buckets[b][k]); more = true; }
      }
      k++;
    }
    if (!items.length) return '<div class="empty">خلصت كل المحاضرات. تمام.</div>';
    return items.slice(0, limit || 100).map(function (it, i) {
      return '<div class="card" style="--i:' + i + '"><div class="card-top"><h3>' + esc(it.s.en) + "</h3>" +
        '<span class="code">' + (it.g === "nazari" ? "نظري" : "عملي") + "</span></div>" +
        '<div class="ar">محاضرة ' + it.l.n + (it.l.topic ? " · " + esc(it.l.topic) : "") + "</div>" +
        '<div class="meta"><a class="pill solid" href="#/subject/' + it.s.id + '">افتح</a>' +
        '<button class="pill" data-done="' + it.s.id + "|" + it.g + "|" + it.l.n + '">علّمها خلصت</button></div></div>';
    }).join("");
  }

  function viewSubject(id) {
    var s = subj(id);
    if (!s) return viewHome();
    var gs = groupsOf(s);
    var g = state.group === "amali" && s.inAmali ? "amali" : "nazari";
    var ls = lectures(s, g);
    var p = prog(s, g);
    var rows = ls.map(function (l, i) {
      var done = isDone(s.id, g, l.n);
      var acts = [];
      acts.push('<a class="pill solid" href="#/read/' + s.id + '/' + g + '/' + l.n + '">المحاضرة</a>');
      if (l.file) acts.push('<a class="pill" target="_blank" rel="noopener" href="' + media(l.file) + '">PDF</a>');
      if (hasQuiz(s.id, g, l.n)) acts.push('<a class="pill" data-quiz="1" href="#/quiz/' + s.id + '/' + g + '/' + l.n + '">كويز</a>');
      if (videoFor(s.id, g, l.n)) acts.push('<button class="pill" data-vid="' + s.id + '|' + g + '|' + l.n + '">الفيديو</button>');
      if (!acts.length) acts.push('<span class="pill">قريبًا</span>');
      return '<div class="lec' + (done ? " done" : "") + '" style="--i:' + i + '">' +
        '<div class="n">' + l.n + "</div>" +
        '<div class="t"><b>' + esc(l.topic || ("محاضرة " + l.n)) + "</b><small>محاضرة " + l.n + "</small></div>" +
        '<div class="act">' + acts.join("") +
        '<button class="pill" data-done="' + s.id + "|" + g + "|" + l.n + '">' + (done ? "✓" : "خلصت") + "</button></div></div>";
    }).join("");

    var stt = subjectStats(s);
    var strongLec = [], weakLec = stt.weakLec;
    ["nazari", "amali"].forEach(function (gg) {
      (lectures(s, gg) || []).forEach(function (l) {
        var sc = scoreOf(s.id, gg, l.n);
        if (sc && sc.last >= 80) strongLec.push({ topic: l.topic || ("محاضرة " + l.n), pct: sc.last });
      });
    });
    var subDb = '<div class="sub-db"><div class="sub-db-h">مستواك في المادة</div>' +
      "<div>خلّصت <b>" + stt.done + " من " + stt.total + "</b> محاضرة (" + stt.pctDone + "%)" +
      (stt.avgQuiz === null ? "" : ' · متوسط الكويزات <b>' + stt.avgQuiz + "%</b>") + "</div>" +
      (strongLec.length ? '<div class="strong">قوي في: ' + strongLec.slice(0, 4).map(function (x) { return esc(x.topic) + " (" + x.pct + "%)"; }).join(" · ") + "</div>" : "") +
      (weakLec.length ? '<div class="weak">ضعيف في: ' + weakLec.slice(0, 4).map(function (x) { return esc(x.topic) + " (" + x.pct + "%)"; }).join(" · ") + "</div>" : "") +
      (weakLec.length ? '<div>راجع من الأول: <b>' + weakLec.slice(0, 3).map(function (x) { return esc(x.topic); }).join(" · ") + "</b></div>" : "") +
      "</div>";
    app.innerHTML = '<div class="view">' +
      '<div class="crumb"><a href="#/">الرئيسية</a> <span>›</span> <span>' + (g === "nazari" ? "نظري" : "عملي") + "</span></div>" +
      '<div class="shead"><h1>' + esc(s.en) + "</h1><div class=\"en\">" + esc(s.ar) + "</div>" +
      '<span class="code">' + esc(s.code) + "</span></div>" +
      '<div class="toolbar">' +
      (gs.length > 1 ? '<div class="seg">' + gs.map(function (x) {
        return '<button data-g="' + x + '" class="' + (g === x ? "on" : "") + '">' + (x === "nazari" ? "نظري" : "عملي") + "</button>";
      }).join("") + "</div>" : "") +
      '<div class="meta" style="flex:0 0 220px"><div class="bar"><i style="width:' + p.pct + '%"></i></div>' +
      "<span>" + p.done + "/" + p.total + "</span></div>" +
      '<div class="tabs"><a class="on" href="#/subject/' + s.id + '">المحاضرات</a><a href="#/questions">أسئلة</a></div></div>' +
      subDb +
      '<div class="lec-list">' + (rows || '<div class="empty">مفيش محاضرات في الجزء ده لسه.</div>') + "</div></div>";
    bind();
  }

  function viewPlan() {
    var o = overall();
    app.innerHTML = '<div class="view">' +
      '<div class="shead"><h1>خطة المذاكرة</h1><div class="en">مستواك وتقدمك</div></div>' +
      dashboardHTML() +
      '<div class="toolbar"><div class="tabs"><a href="#/">تقدمي</a><a class="on" href="#/plan">خطة</a><a href="#/questions">أسئلة</a></div></div>' +
      '<div class="grid">' + planCards(100) + "</div></div>";
    bind();
  }

  function viewQuestions() {
    var rows = DATA.map(function (s, i) {
      var q = (s.nazari.quizzes || []).length + (s.amali.quizzes || []).length;
      return '<a class="card" style="--i:' + i + '" href="#/subject/' + s.id + '">' +
        '<div class="card-top"><h3>' + esc(s.en) + "</h3><span class=\"code\">" + (q ? q + " اختبار" : "قريبًا") + "</span></div>" +
        '<div class="ar">' + esc(s.ar) + "</div>" +
        '<div class="meta"><span>أسئلة المحاضرات والامتحانات</span></div></a>';
    }).join("");
    app.innerHTML = '<div class="view">' +
      '<div class="shead"><h1>الأسئلة</h1><div class="en">بنوك الأسئلة والامتحانات السابقة</div></div>' +
      '<div class="toolbar"><div class="tabs"><a href="#/">تقدمي</a><a href="#/plan">خطة</a><a class="on" href="#/questions">أسئلة</a></div></div>' +
      '<div class="grid">' + rows + "</div></div>";
    bind();
  }

  function viewContact() {
    app.innerHTML = '<div class="view">' +
      '<div class="shead"><h1>تواصل</h1><div class="en">لو محتاج حاجة أو فيه ملف ناقص، كلّمني</div></div>' +
      '<div class="contact">' +
      '<a class="ct" href="mailto:mostafalwady196@gmail.com"><span class="ic">' +
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>' +
      '</span><span><span class="k">الإيميل</span><span class="v">mostafalwady196@gmail.com</span></span></a>' +
      '<a class="ct" href="https://wa.me/201118545014" target="_blank" rel="noopener"><span class="ic">' +
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 15a3 3 0 0 1-3 3H8l-4 3V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3z"/></svg>' +
      '</span><span><span class="k">واتساب</span><span class="v">+20 111 854 5014</span></span></a>' +
      '<a class="ct" href="https://t.me/+201118545014" target="_blank" rel="noopener"><span class="ic">' +
      '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 4 3 11l6 2 2 6 4-5 6-10z"/></svg>' +
      '</span><span><span class="k">تليجرام</span><span class="v">+20 111 854 5014</span></span></a>' +
      '</div></div>';
    bind();
  }

  function viewProgress() {
    var o = overall();
    var nameRow = '<div class="namebar">اسمك: <b>' + (getName() ? esc(getName()) : "مجهول") +
      '</b> <a href="#" id="chgname">' + (getName() ? "تغيير" : "اكتب اسمك") + '</a></div>';
    var rows = DATA.map(function (s) {
      return groupsOf(s).map(function (g) {
        var p = prog(s, g);
        return '<div class="lec"><div class="n">' + p.pct + "%</div>" +
          '<div class="t"><b>' + esc(s.en) + "</b><small>" + (g === "nazari" ? "نظري" : "عملي") + " · " + p.done + " من " + p.total + "</small></div>" +
          '<div class="act"><a class="pill" href="#/subject/' + s.id + '">افتح</a></div></div>';
      }).join("");
    }).join("");
    app.innerHTML = '<div class="view">' +
      '<div class="shead"><h1>تقدمي</h1><div class="en">' + o.pct + "% من الترم</div></div>" +
      nameRow +
      '<div class="lec-list">' + rows + "</div></div>";
    bind();
  }

  /* ---------- events ---------- */
  var dbToggleBound = false;
  function bind() {
    if (!dbToggleBound) {
      dbToggleBound = true;
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (t && t.id === "db-toggle") { state.dbOpen = !state.dbOpen; viewPlan(); }
      });
    }
    var chg = app.querySelector("#chgname");
    if (chg) chg.addEventListener("click", function (e) { e.preventDefault(); askName(true); });
    app.querySelectorAll("[data-g]").forEach(function (b) {
      b.addEventListener("click", function () {
        state.group = b.getAttribute("data-g");
        route();
      });
    });
    app.querySelectorAll("[data-done]").forEach(function (b) {
      b.addEventListener("click", function (e) {
        e.preventDefault();
        var p = b.getAttribute("data-done").split("|");
        var now = !isDone(p[0], p[1], +p[2]);
        markDone(p[0], p[1], +p[2], now);
        toast(now ? "تم · محاضرة " + p[2] : "اتشالت من اللي خلص");
        route();
      });
    });
    app.querySelectorAll("[data-open]").forEach(function (a) {
      a.addEventListener("click", function () {
        var p = a.getAttribute("data-open").split("|");
        setLast(p[0], p[1], +p[2]);
      });
    });
  }

  var toastEl;
  function toast(msg) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast";
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toastEl.classList.remove("on"); }, 1800);
  }

  function markNav(name) {
    document.querySelectorAll(".links a").forEach(function (a) {
      a.classList.toggle("on", a.getAttribute("data-r") === name);
    });
  }

  function route() {
    try {
      var h = (location.hash || "#/").replace(/^#/, "");
      curPath = (h.split("?")[0] || "/").slice(0, 120);
      sendVisit(false);
    } catch (e) {}
    var h = location.hash || "#/";
    var go = function () {
      window.scrollTo(0, 0);
      if (h.indexOf("#/read/") !== 0) stopAudio();
      setBg(h.indexOf("#/subject/") === 0 ? h.split("/")[2] : "general");
      if (h.indexOf("#/quiz/") === 0) {
        var qp = h.split("/");
        viewQuiz(qp[2], qp[3], qp[4]); markNav(""); return;
      }
      if (h.indexOf("#/read/") === 0) {
        var rp = h.split("/");
        viewReader(rp[2], rp[3], rp[4]); markNav(""); return;
      }
      if (h.indexOf("#/subject/") === 0) {
        var sid = h.split("/")[2];
        viewSubject(sid); markNav(""); applySeo("subject", subj(sid));
      }
      else if (h === "#/plan") { viewPlan(); markNav("plan"); applySeo("plan"); }
      else if (h === "#/questions") { viewQuestions(); markNav("questions"); applySeo("questions"); }
      else if (h === "#/progress") { viewProgress(); markNav("progress"); applySeo("progress"); }
      else if (h === "#/contact") { viewContact(); markNav("contact"); applySeo("contact"); }
      else if (h === "#/dash-7k2m9") { enterAdmin(); markNav(""); applySeo("admin"); }
      else { viewHome(); markNav("home"); applySeo("home"); }
    };
    go();
  }


  /* ---------- per-page background ---------- */
  var BG_KEYS = { ris:1, ct:1, safety:1, contrast:1, maintenance:1, quality:1, biostats:1, marketing:1 };
  function setBg(key) {
    var img = document.getElementById("bgImg");
    if (!img) return;
    var k = BG_KEYS[key] ? key : "general";
    var u = (window.__BASE__ || "") + "assets/bg/" + k + ".webp";
    if (img.getAttribute("data-bg") === u) return;
    img.setAttribute("data-bg", u);
    var pre = new Image();
    pre.onload = function () {
      img.style.opacity = "0";
      setTimeout(function () { img.style.backgroundImage = 'url("' + u + '")'; img.style.opacity = "1"; }, 120);
    };
    pre.onerror = function () {
      img.style.backgroundImage = 'url("' + (window.__BASE__ || "") + 'assets/hero.jpg")';
      img.style.opacity = "1";
    };
    pre.src = u;
  }

  /* ================= صفحة المحاضرة (سلايد + شرح + صوت) ================= */
  var RD = { sid: null, g: null, n: null, audio: null, el: null, pages: 0 };
  var AUDIO_BUILTIN = null, AUDIO_DB = null;

  /* ---------- فيديو الشرح لكل محاضرة ---------- */
  var VIDEO_MAP = null;
  function loadVideoMap(cb) {
    if (VIDEO_MAP !== null) { if (cb) cb(); return; }
    fetch((window.__BASE__ || "") + "data/video.json?v=4").then(function (r) { return r.json(); })
      .then(function (j) { VIDEO_MAP = j || {}; }).catch(function () { VIDEO_MAP = {}; })
      .then(function () { if (cb) cb(); });
  }
  function vurl(u) { return /^https?:/i.test(u) ? u : (window.__BASE__ || "") + u; }
  function videoFor(sid, g, n) {
    var k = sid + ":" + g + ":" + n;
    var v = VIDEO_MAP && VIDEO_MAP[k];
    if (v && v.parts && v.parts.length) return v;
    var s = subj(sid), l = null;
    if (s) {
      var ls = lectures(s, g) || [];
      for (var i = 0; i < ls.length; i++) if (String(ls[i].n) === String(n)) l = ls[i];
    }
    if (l && l.video) return { mins: 0, parts: [{ t: "", u: l.video }] };
    return null;
  }

  /* ---------- مشغّل الشرح: فيديو + صوت في نفس المكان ---------- */
  function closePlayer() {
    var ov = document.getElementById("mover");
    if (!ov) return;
    var v = ov.querySelector("video"), a = ov.querySelector("audio");
    if (v) { try { v.pause(); } catch (e) {} v.removeAttribute("src"); }
    if (a) { try { a.pause(); } catch (e) {} }
    if (ov.parentNode) ov.parentNode.removeChild(ov);
    document.body.classList.remove("mopen");
  }
  function openPlayer(sid, g, n) {
    var s = subj(sid);
    var v = videoFor(sid, g, n);
    if (!s || !v) return;
    closePlayer();
    loadAudioMap(function () {
      var a = audioFor(sid, g, n);
      var l = null, ls = lectures(s, g) || [];
      for (var i = 0; i < ls.length; i++) if (String(ls[i].n) === String(n)) l = ls[i];
      var title = (l && l.topic) ? l.topic : ("محاضرة " + n);
      var parts = v.parts || [];
      var partsHtml = parts.length > 1
        ? '<div class="mparts">' + parts.map(function (pt, i) {
            return '<button class="mpart' + (i === 0 ? " on" : "") + '" data-p="' + i + '">' +
              esc(pt.t || ("جزء " + (i + 1))) + '</button>';
          }).join("") + '</div>'
        : '';
      var tabs = '<button class="mtab on" data-mt="v">الفيديو</button>' +
        (a ? '<button class="mtab" data-mt="a">اسمع الشرح</button>' : '');
      var html = '<div class="mover" id="mover"><div class="mpanel" role="dialog" aria-modal="true" aria-label="شرح المحاضرة">' +
        '<div class="mhead"><div class="mtitle"><b>' + esc(title) + '</b><small>' + esc(s.en) + ' · ' +
          (g === "nazari" ? "نظري" : "عملي") + '</small></div>' +
          '<button class="mclose" id="mclose" aria-label="اقفل">✕</button></div>' +
        '<div class="mtabs">' + tabs + '</div>' +
        '<div class="mbody">' +
          '<video id="mvid" controls playsinline preload="metadata" src="' + vurl(parts[0].u) + '"></video>' +
          partsHtml +
          (a ? '<div class="maudio" hidden><div class="maudnote">النسخة الصوتية من نفس الشرح' +
            (a.mins ? ' · ' + a.mins + ' دقيقة' : '') + '</div>' +
            '<audio id="maud" controls preload="metadata" src="' + vurl(a.src) + '"></audio></div>' : '') +
        '</div>' +
      '</div></div>';
      var wrap = document.createElement("div");
      wrap.innerHTML = html;
      document.body.appendChild(wrap.firstChild);
      document.body.classList.add("mopen");
      var ov = document.getElementById("mover");
      var vid = ov.querySelector("#mvid");
      var aud = ov.querySelector("#maud");
      function stopAll() { try { vid.pause(); } catch (e) {} if (aud) { try { aud.pause(); } catch (e) {} } }
      ov.querySelector("#mclose").addEventListener("click", function () { stopAll(); closePlayer(); });
      ov.addEventListener("click", function (e) { if (e.target === ov) { stopAll(); closePlayer(); } });
      ov.querySelectorAll(".mtab").forEach(function (b) {
        b.addEventListener("click", function () {
          var t = b.getAttribute("data-mt");
          ov.querySelectorAll(".mtab").forEach(function (x) { x.classList.toggle("on", x === b); });
          var abox = ov.querySelector(".maudio");
          if (t === "a" && aud) { try { vid.pause(); } catch (e) {} abox.hidden = false; vid.hidden = true; }
          else { if (aud) { try { aud.pause(); } catch (e) {} } abox.hidden = true; vid.hidden = false; }
        });
      });
      ov.querySelectorAll(".mpart").forEach(function (b) {
        b.addEventListener("click", function () {
          var i = Number(b.getAttribute("data-p")) || 0;
          ov.querySelectorAll(".mpart").forEach(function (x) { x.classList.toggle("on", x === b); });
          vid.src = vurl(parts[i].u);
          vid.play().catch(function () {});
        });
      });
      document.addEventListener("keydown", function esc(ev) {
        if (ev.key === "Escape") { stopAll(); closePlayer(); document.removeEventListener("keydown", esc); }
      });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest("[data-vid]") : null;
    if (!b) return;
    e.preventDefault();
    var p = b.getAttribute("data-vid").split("|");
    openPlayer(p[0], p[1], p[2]);
  });

  function rkey(sid, g, n) { return sid + ":" + g + ":" + n; }
  function pad3(v) { var s = String(v); while (s.length < 3) s = "0" + s; return s; }
  function slideUrl(sid, g, n, page) {
    return (window.__BASE__ || "") + "assets/slides/" + sid + "-" + g + "-" + n + "/" + pad3(page) + ".webp";
  }
  function explainUrl(sid, g, n) {
    return (window.__BASE__ || "") + "data/explain/" + sid + "-" + g + "-" + n + ".json";
  }
  function fmtTime(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ":" + (s < 10 ? "0" + s : s);
  }

  function loadAudioMap(cb) {
    if (AUDIO_BUILTIN !== null) { cb(); return; }
    var done = 0, need = 2;
    function fin() { done++; if (done >= need) cb(); }
    fetch((window.__BASE__ || "") + "data/audio.json?v=2").then(function (r) { return r.json(); })
      .then(function (j) { AUDIO_BUILTIN = j || {}; }).catch(function () { AUDIO_BUILTIN = {}; }).then(fin);
    fetch(SUPA_URL + "/rest/v1/content?select=id,kind,subject,payload&kind=eq.audio", {
      headers: { apikey: SUPA_KEY, Authorization: "Bearer " + SUPA_KEY }
    }).then(function (r) { return r.json(); })
      .then(function (rows) { AUDIO_DB = Array.isArray(rows) ? rows : []; }).catch(function () { AUDIO_DB = []; }).then(fin);
  }

  function audioFor(sid, g, n) {
    var k = rkey(sid, g, n);
    var rows = AUDIO_DB || [];
    for (var i = 0; i < rows.length; i++) {
      var pl = rows[i].payload || {};
      if (pl.key === k && pl.url) return { src: pl.url, mins: pl.mins || 0, custom: true };
    }
    if (AUDIO_BUILTIN && AUDIO_BUILTIN[k]) return AUDIO_BUILTIN[k];
    return null;
  }

  function stopAudio() {
    if (RD.el) { try { RD.el.pause(); } catch (e) {} RD.el = null; }
    var bar = document.getElementById("audbar");
    if (bar) bar.parentNode && bar.parentNode.removeChild(bar);
  }

  function viewReader(sid, g, n) {
    var s = subj(sid);
    if (!s) return viewHome();
    var list = lectures(s, g) || [], l = null;
    for (var i = 0; i < list.length; i++) if (String(list[i].n) === String(n)) l = list[i];
    if (!l) { location.hash = "#/subject/" + sid; return; }
    stopAudio();
    RD = { sid: sid, g: g, n: Number(n), audio: null, el: null, pages: 0 };
    var done = isDone(sid, g, l.n);
    app.innerHTML = '<div class="view reader">' +
      '<div class="crumb"><a href="#/subject/' + esc(sid) + '">' + esc(s.en) + '</a> <span>›</span> <span>' +
        (g === "nazari" ? "نظري" : "عملي") + '</span> <span>›</span> <span>محاضرة ' + esc(l.n) + '</span></div>' +
      '<div class="shead"><h1>' + esc(l.topic || ("محاضرة " + l.n)) + '</h1>' +
        '<div class="en">' + esc(s.en) + ' · ' + esc(s.ar) + '</div></div>' +
      '<div class="rd-tools" id="rd-tools">' +
        (l.file ? '<a class="pill solid" target="_blank" rel="noopener" href="' + media(l.file) + '">ملف الـPDF</a>' : '') +
        '<button class="pill" id="rd-done">' + (done ? "✓ خلصتها" : "علّمها خلصت") + '</button>' +
        '<button class="pill" id="rd-audio" hidden>اسمع الشرح</button>' +
        '<span class="rd-hint" id="rd-hint"></span>' +
      '</div>' +
      '<div id="rd-body"><div class="rd-load">بيحمّل المحاضرة…</div></div>' +
      '</div>';
    loadQuizIndex(function () {
      var tools = document.getElementById("rd-tools");
      if (tools && hasQuiz(sid, g, l.n) && !tools.querySelector("#rd-quiz")) {
        var qb = document.createElement("a");
        qb.className = "pill solid"; qb.id = "rd-quiz";
        qb.href = "#/quiz/" + sid + "/" + g + "/" + l.n;
        qb.textContent = "كويز المحاضرة";
        tools.appendChild(qb);
      }
    });
    var bd = app.querySelector("#rd-done");
    if (bd) bd.addEventListener("click", function () { markDone(sid, g, l.n, !isDone(sid, g, l.n)); viewReader(sid, g, l.n); });
    loadAudioMap(function () {
      var a0 = audioFor(sid, g, l.n);
      var ab = app.querySelector("#rd-audio");
      if (!a0 || !a0.src || !ab) return;
      ab.hidden = false;
      ab.addEventListener("click", function () {
        if (RD.play) { RD.play(); return; }
        setTimeout(function () { if (RD.play) RD.play(); }, 400);
      });
    });

    fetch(explainUrl(sid, g, l.n)).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { renderReader(s, g, l, data); })
      .catch(function () { renderReader(s, g, l, null); });
  }

  function renderReader(s, g, l, data) {
    var body = document.getElementById("rd-body");
    if (!body) return;
    var slides = (data && data.slides) || [];
    RD.pages = slides.length;
    if (!slides.length) {
      body.innerHTML = '<div class="rd-empty">الشرح المكتوب للمحاضرة دي لسه مش مرفوع. ' +
        (l.file ? 'تقدر تفتح <a href="' + media(l.file) + '" target="_blank" rel="noopener">ملف الـPDF</a> لحد ما يترفع.' : "") + '</div>';
      attachAudio(s, g, l);
      return;
    }
    var html = slides.map(function (sl) {
      var ar = (sl.ar || []).map(function (p) { return '<p class="sar">' + esc(p) + '</p>'; }).join("");
      var en = (sl.en || []).map(function (p) { return '<p class="sen-p">' + esc(p) + '</p>'; }).join("");
      var verb = (sl.verbatim || []).map(function (v) { return '<li>' + esc(v) + '</li>'; }).join("");
      var img = '<img class="slide-img" loading="lazy" decoding="async" src="' + slideUrl(s.id, g, l.n, sl.n) +
        '" alt="صفحة ' + esc(sl.n) + '">';
      return '<figure class="slide" id="pg' + esc(sl.n) + '">' +
        '<div class="slide-frame">' + img + '</div>' +
        '<figcaption class="sbox">' +
          '<div class="snum">صفحة ' + esc(sl.n) + (sl.title ? ' · ' + esc(sl.title) : '') + '</div>' +
          (verb ? '<ul class="sverb">' + verb + '</ul>' : "") +
          (ar || '<p class="sar">مفيش شرح مكتوب للصفحة دي.</p>') +
          (en ? '<details class="sen"><summary>English explanation</summary>' + en + '</details>' : "") +
        '</figcaption></figure>';
    }).join("");
    body.innerHTML = html;
    var hint = document.getElementById("rd-hint");
    if (hint) hint.textContent = slides.length + " صفحة";
    attachAudio(s, g, l);
  }

  function attachAudio(s, g, l) {
    loadAudioMap(function () {
      var a = audioFor(s.id, g, l.n);
      if (!a || !a.src) return;
      var bar = document.createElement("div");
      bar.className = "audbar";
      bar.id = "audbar";
      bar.innerHTML = '<div class="audgrip" id="audgrip" aria-hidden="true">⠿</div>' +
        '<button class="audbtn" id="audplay" aria-label="اسمع الشرح">▶</button>' +
        '<div class="audmid"><div class="audtitle">اسمع الشرح' + (a.mins ? ' · ' + a.mins + ' دقيقة' : '') + '</div>' +
        '<div class="audrow"><span id="audcur">0:00</span>' +
        '<input id="audseek" type="range" min="0" max="1000" value="0" aria-label="شريط التقدم">' +
        '<span id="auddur">--:--</span></div></div>' +
        '<button class="audmini" id="audmini" aria-label="صغّر المشغّل" title="صغّر">–</button>' +
        '<button class="audopen" id="audopen" aria-label="كبّر المشغّل" title="كبّر">+</button>';
      document.body.appendChild(bar);
      var el = new Audio();
      el.preload = "metadata";
      el.src = /^https?:/i.test(a.src) ? a.src : (window.__BASE__ || "") + a.src;
      RD.el = el; RD.audio = a;
      var btn = bar.querySelector("#audplay"), seek = bar.querySelector("#audseek");
      var cur = bar.querySelector("#audcur"), dur = bar.querySelector("#auddur");
      btn.addEventListener("click", function () {
        if (el.paused) { el.play().catch(function () {}); } else { el.pause(); }
      });
      RD.play = function () { el.play().catch(function () {}); if (bar.classList.contains("mini")) { bar.classList.remove("mini"); } };
      el.addEventListener("play", function () { btn.textContent = "❚❚"; });
      el.addEventListener("pause", function () { btn.textContent = "▶"; });
      el.addEventListener("loadedmetadata", function () { dur.textContent = fmtTime(el.duration); });
      el.addEventListener("timeupdate", function () {
        cur.textContent = fmtTime(el.currentTime);
        if (el.duration) seek.value = String(Math.round(el.currentTime / el.duration * 1000));
      });
      seek.addEventListener("input", function () {
        if (el.duration) el.currentTime = Number(seek.value) / 1000 * el.duration;
      });

      /* --- عائم: سحب + تصغير زي تليجرام --- */
      (function () {
        var POS_KEY = "ashangy.audpos", MIN_KEY = "ashangy.audmin";
        var st = {};
        try { st = JSON.parse(localStorage.getItem(POS_KEY)) || {}; } catch (e) { st = {}; }
        function clamp() {
          var r = bar.getBoundingClientRect();
          var maxX = Math.max(8, window.innerWidth - r.width - 8);
          var maxY = Math.max(8, window.innerHeight - r.height - 8);
          var x = Math.min(Math.max(8, st.x || 16), maxX);
          var y = Math.min(Math.max(8, st.y || (window.innerHeight - r.height - 96)), maxY);
          bar.style.left = x + "px"; bar.style.top = y + "px";
          bar.style.bottom = "auto"; bar.style.right = "auto";
          st.x = x; st.y = y;
        }
        clamp();
        window.addEventListener("resize", clamp);
        var wasMini = false;
        try { wasMini = localStorage.getItem(MIN_KEY) === "1"; } catch (e) {}
        if (wasMini) bar.classList.add("mini");
        var miniBtn = bar.querySelector("#audmini"), openBtn = bar.querySelector("#audopen");
        if (miniBtn) miniBtn.addEventListener("click", function (ev) {
          ev.stopPropagation(); bar.classList.add("mini"); try { localStorage.setItem(MIN_KEY, "1"); } catch (e) {} clamp();
        });
        if (openBtn) openBtn.addEventListener("click", function (ev) {
          ev.stopPropagation(); bar.classList.remove("mini"); try { localStorage.setItem(MIN_KEY, "0"); } catch (e) {} clamp();
        });
        var drag = null;
        bar.addEventListener("pointerdown", function (ev) {
          if (ev.target.closest("input,button")) return;
          var r = bar.getBoundingClientRect();
          drag = { dx: ev.clientX - r.left, dy: ev.clientY - r.top, moved: 0 };
          bar.classList.add("dragging");
          try { bar.setPointerCapture(ev.pointerId); } catch (e) {}
        });
        bar.addEventListener("pointermove", function (ev) {
          if (!drag) return;
          drag.moved++;
          var w = bar.getBoundingClientRect().width, h = bar.getBoundingClientRect().height;
          var x = Math.min(Math.max(8, ev.clientX - drag.dx), window.innerWidth - w - 8);
          var y = Math.min(Math.max(8, ev.clientY - drag.dy), window.innerHeight - h - 8);
          bar.style.left = x + "px"; bar.style.top = y + "px"; st.x = x; st.y = y;
        });
        function endDrag() {
          if (!drag) return;
          var moved = drag.moved; drag = null; bar.classList.remove("dragging");
          try { localStorage.setItem(POS_KEY, JSON.stringify(st)); } catch (e) {}
          if (moved < 3) { /* مقصود كضغطة على الجسم */ }
        }
        bar.addEventListener("pointerup", endDrag);
        bar.addEventListener("pointercancel", endDrag);
      })();
      if ("mediaSession" in navigator) {
        try {
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: "اسمع الشرح · " + (l.topic || ("محاضرة " + l.n)),
            artist: s.en, album: "أشعنجي"
          });
          navigator.mediaSession.setActionHandler("play", function () { el.play().catch(function () {}); });
          navigator.mediaSession.setActionHandler("pause", function () { el.pause(); });
        } catch (e) {}
      }
    });
  }

  /* ================= الكويزات + الداشبورد ================= */
  var QZ = { sid: null, g: null, n: null, qs: null, i: 0, marks: [], key: null };
  var QINDEX = null;

  function qzKey(sid, g, n) { return sid + ":" + g + ":" + n; }
  function quizUrl(sid, g, n) { return (window.__BASE__ || "") + "data/quizzes/" + sid + "-" + g + "-" + n + ".json"; }
  function scores() { var s = store(); return s.scores || {}; }
  function scoreOf(sid, g, n) { return scores()[qzKey(sid, g, n)] || null; }
  function hasQuiz(sid, g, n) { return !!(QINDEX && QINDEX[qzKey(sid, g, n)]); }

  function loadQuizIndex(cb) {
    if (QINDEX !== null) { cb(); return; }
    fetch((window.__BASE__ || "") + "data/quizzes/index.json?v=4").then(function (r) { return r.json(); })
      .then(function (j) { QINDEX = j || {}; }).catch(function () { QINDEX = {}; }).then(cb);
  }

  function saveScore(sid, g, n, correct, total, wrong) {
    var s = store(); s.scores = s.scores || {};
    var k = qzKey(sid, g, n), prev = s.scores[k] || {};
    var pct = total ? Math.round(correct / total * 100) : 0;
    s.scores[k] = { best: Math.max(prev.best || 0, pct), last: pct, correct: correct, total: total, at: Date.now(), wrong: wrong || [] };
    save(s);
  }

  function levelOf(pct) {
    if (pct === null || pct === undefined) return { k: "none", t: "لسه", c: "gray" };
    if (pct >= 80) return { k: "good", t: "قوي", c: "green" };
    if (pct >= 60) return { k: "mid", t: "متوسط", c: "amber" };
    return { k: "weak", t: "ضعيف", c: "red" };
  }

  function subjectStats(s) {
    var out = { id: s.id, en: s.en, ar: s.ar, done: 0, total: 0, pcts: [], weakLec: [] };
    ["nazari", "amali"].forEach(function (g) {
      var ls = lectures(s, g) || [];
      ls.forEach(function (l) {
        out.total++;
        if (isDone(s.id, g, l.n)) out.done++;
        var sc = scoreOf(s.id, g, l.n);
        if (sc) {
          out.pcts.push(sc.last);
          if (sc.last < 60) out.weakLec.push({ g: g, n: l.n, topic: l.topic || ("محاضرة " + l.n), pct: sc.last, wrong: sc.wrong || [] });
        }
      });
    });
    out.pctDone = out.total ? Math.round(out.done / out.total * 100) : 0;
    out.avgQuiz = out.pcts.length ? Math.round(out.pcts.reduce(function (a, b) { return a + b; }, 0) / out.pcts.length) : null;
    out.weakLec.sort(function (a, b) { return a.pct - b.pct; });
    return out;
  }

  function dashboardHTML() {
    var stats = (DATA || []).map(subjectStats);
    var done = 0, total = 0;
    stats.forEach(function (x) { done += x.done; total += x.total; });
    var scored = stats.filter(function (x) { return x.avgQuiz !== null; });
    var best = scored.slice().sort(function (a, b) { return b.avgQuiz - a.avgQuiz; })[0] || null;
    var worst = scored.slice().sort(function (a, b) { return a.avgQuiz - b.avgQuiz; })[0] || null;
    var last = getLast(), lastTxt = "";
    if (last) {
      var ls = subj(last.id), arr = ls ? lectures(ls, last.g) : [], l = null;
      for (var i = 0; i < arr.length; i++) if (String(arr[i].n) === String(last.n)) l = arr[i];
      lastTxt = (ls ? ls.en : "") + " · محاضرة " + last.n + (l && l.topic ? " — " + l.topic : "");
    }
    var line = function (x) {
      if (x.avgQuiz === null) return '<div class="db-line"><b>' + esc(x.en) + '</b><span class="lv gray">لسه مفيش كويز</span></div>';
      var lv = levelOf(x.avgQuiz);
      return '<div class="db-line"><b>' + esc(x.en) + '</b><span class="lv ' + lv.c + '">' + lv.t + " · " + x.avgQuiz + "%</span></div>";
    };
    var msg = "";
    if (best && best.avgQuiz >= 70) msg += '<p class="db-say">مستواك حلو في <b>' + esc(best.en) + "</b>.</p>";
    var need = scored.filter(function (x) { return x.avgQuiz < 70; }).sort(function (a, b) { return a.avgQuiz - b.avgQuiz; });
    if (need.length) msg += '<p class="db-say">محتاج تشتغل أكتر على <b>' + esc(need[0].en) + "</b>.</p>";
    if (!scored.length) msg = '<p class="db-say">لسه مفيش نتايج كويزات. خلّص محاضرة واعمل الكويز بتاعها وأنا أقولك مستواك.</p>';
    var cards = stats.map(function (x, i) {
      var lv = levelOf(x.avgQuiz);
      return '<a class="dbcard" style="--i:' + i + '" href="#/subject/' + x.id + '">' +
        '<div class="dbcard-top"><h3>' + esc(x.en) + '</h3><span class="dot ' + lv.c + '"></span></div>' +
        '<div class="ar">' + esc(x.ar) + '</div>' +
        '<div class="bar"><i style="width:' + x.pctDone + '%"></i></div>' +
        '<div class="dbcard-meta"><span>' + x.done + "/" + x.total + ' محاضرة</span>' +
        '<span>كويز: ' + (x.avgQuiz === null ? "—" : x.avgQuiz + "%") + "</span></div></a>";
    }).join("");
    var pctAll = total ? Math.round(done / total * 100) : 0;
    return '<div class="db">' +
      '<div class="db-head">' +
        '<div class="db-big"><b>' + done + "</b><span>من " + total + " محاضرة خلصتها</span></div>" +
        '<div class="db-ring" style="--p:' + pctAll + '"><b>' + pctAll + "%</b></div>" +
      "</div>" +
      (lastTxt ? '<div class="db-last">آخر حاجة: <b>' + esc(lastTxt) + "</b></div>" : "") +
      msg +
      '<div style="margin-top:12px"><button class="btn small" id="db-toggle">' + (state.dbOpen ? "اقفل" : "اعرض المواد كلها") + "</button></div>" +
      (state.dbOpen ? '<div class="dbgrid">' + cards + "</div>" : '<div class="db-mini">' + stats.map(line).join("") + "</div>") +
      "</div>";
  }

  function viewQuiz(sid, g, n) {
    var s = subj(sid);
    if (!s) return viewHome();
    var list = lectures(s, g) || [], l = null;
    for (var i = 0; i < list.length; i++) if (String(list[i].n) === String(n)) l = list[i];
    if (!l) { location.hash = "#/subject/" + sid; return; }
    stopAudio();
    QZ = { sid: sid, g: g, n: Number(n), qs: null, i: 0, marks: [], key: qzKey(sid, g, n) };
    app.innerHTML = '<div class="view quiz">' +
      '<div class="crumb"><a href="#/read/' + sid + "/" + g + "/" + n + '">المحاضرة</a> <span>›</span> <span>كويز</span></div>' +
      '<div id="qz-body"><div class="rd-load">بيحمّل الكويز…</div></div></div>';
    fetch(quizUrl(sid, g, n)).then(function (r) { return r.ok ? r.json() : null; })
      .then(function (qs) {
        if (!qs || !qs.length) { document.getElementById("qz-body").innerHTML = '<div class="rd-empty">مفيش أسئلة للمحاضرة دي لسه.</div>'; return; }
        QZ.qs = qs; QZ.marks = new Array(qs.length).fill(null);
        renderQuizStep(s, l);
      }).catch(function () { document.getElementById("qz-body").innerHTML = '<div class="rd-empty">حصلت مشكلة في تحميل الكويز.</div>'; });
  }

  function renderQuizStep(s, l) {
    var body = document.getElementById("qz-body");
    var q = QZ.qs[QZ.i];
    var opts = (q.options || []).map(function (o, i) {
      var cls = "qopt";
      if (QZ.marks[QZ.i] !== null) {
        if (i === q.correct) cls += " right";
        else if (i === QZ.marks[QZ.i]) cls += " wrong";
      }
      return '<button class="' + cls + '" data-opt="' + i + '">' + esc(o) + "</button>";
    }).join("");
    var answered = QZ.marks[QZ.i] !== null;
    body.innerHTML = '<div class="qhead"><span>سؤال ' + (QZ.i + 1) + " من " + QZ.qs.length + "</span>" +
      "<span>" + esc(l.topic || ("محاضرة " + l.n)) + "</span></div>" +
      '<div class="qbar"><i style="width:' + Math.round(QZ.i / QZ.qs.length * 100) + '%"></i></div>' +
      '<div class="qtext">' + esc(q.q) + "</div>" +
      '<div class="qopts">' + opts + "</div>" +
      (answered ? '<div class="qfb">' + (QZ.marks[QZ.i] === q.correct ? "صح ✓" : "غلط — الصح: " + esc(q.options[q.correct])) + "</div>" : "") +
      '<div class="qnav"><button class="btn primary" id="qnext"' + (answered ? "" : " disabled") + ">" +
        (QZ.i + 1 < QZ.qs.length ? "التالي" : "شوف النتيجة") + "</button>" +
        '<a class="btn small" href="#/read/' + s.id + "/" + QZ.g + "/" + QZ.n + '">ارجع للمحاضرة</a></div>';
    body.querySelectorAll("[data-opt]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (QZ.marks[QZ.i] !== null) return;
        QZ.marks[QZ.i] = Number(b.getAttribute("data-opt"));
        renderQuizStep(s, l);
      });
    });
    var nx = body.querySelector("#qnext");
    if (nx) nx.addEventListener("click", function () {
      if (QZ.i + 1 < QZ.qs.length) { QZ.i++; renderQuizStep(s, l); window.scrollTo(0, 0); }
      else finishQuiz(s, l);
    });
  }

  function finishQuiz(s, l) {
    var correct = 0, wrong = [];
    QZ.qs.forEach(function (q, i) {
      if (QZ.marks[i] === q.correct) correct++;
      else wrong.push(String(q.q || "").slice(0, 120));
    });
    saveScore(s.id, QZ.g, QZ.n, correct, QZ.qs.length, wrong);
    var pct = Math.round(correct / QZ.qs.length * 100);
    var lv = levelOf(pct);
    document.getElementById("qz-body").innerHTML = '<div class="qres">' +
      '<div class="qres-big"><b>' + pct + '%</b><span>' + correct + " من " + QZ.qs.length + " صح</span></div>" +
      '<div class="qres-say">' + (pct >= 80 ? "تمام! مستواك في المحاضرة دي حلو." : pct >= 60 ? "ماشي، بس محتاج تراجع شوية." : "المحاضرة دي محتاجة مراجعة من الأول.") + "</div>" +
      '<div class="qres-lv ' + lv.c + '">' + lv.t + "</div>" +
      (wrong.length ? '<div class="qres-wrong"><b>راجع دي:</b><ul>' + wrong.slice(0, 8).map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul></div>" : "") +
      '<div class="qnav"><a class="btn primary" href="#/read/' + s.id + "/" + QZ.g + "/" + QZ.n + '">ارجع للمحاضرة</a>' +
      '<button class="btn small" id="qagain">أعد الكويز</button><a class="btn small" href="#/plan">شوف مستواك</a></div></div>';
    var ag = document.querySelector("#qagain");
    if (ag) ag.addEventListener("click", function () { QZ.i = 0; QZ.marks = new Array(QZ.qs.length).fill(null); renderQuizStep(s, l); window.scrollTo(0, 0); });
  }

  /* ---------- parallax ---------- */
  function parallax() {
    var img = document.getElementById("bgImg");
    if (!img) return;
    var raf = 0, last = 0;
    function apply() {
      raf = 0;
      var y = window.scrollY || window.pageYOffset || 0;
      if (Math.abs(y - last) < 1) return;
      last = y;
      img.style.setProperty("--py", (-y * 0.18).toFixed(1) + "px");
      img.style.transform = "translate3d(0," + (-y * 0.18).toFixed(1) + "px,0) scale(1.06)";
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(apply); }
    window.addEventListener("scroll", onScroll, { passive: true });
    apply();
  }

  function enterAdmin() {
    var gate = document.getElementById("nmask");
    if (gate && gate.parentNode) gate.parentNode.removeChild(gate);
    if (ADM.content === null) { viewAdmin(); loadContent().then(function () { if ((location.hash || "").indexOf("dash-7k2m9") > -1) viewAdmin(); }); return; }
    viewAdmin();
  }

  /* ================= لوحة المدير ================= */
  var ADM = {
    pass: "", kind: "announcement", busy: false, error: "", msg: "",
    content: null, questions: null, stats: null,
    editId: null, editText: "", answerFor: null, answerText: "",
    qLoaded: false, sLoaded: false, showAll: false
  };

  function rpc(fn, body) {
    return fetch(SUPA_URL + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: { apikey: SUPA_KEY, Authorization: "Bearer " + SUPA_KEY, "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json().catch(function () { return null; }); })
      .catch(function () { return null; });
  }
  function errText(e) {
    if (e === "wrong_password") return "الباسورد غلط.";
    if (e === "locked") return "محاولات كتير غلط، جرّب بعد شوية.";
    return "حصلت مشكلة في الاتصال. جرّب تاني.";
  }
  function admResult(out) {
    if (out && out.ok) return "ok";
    if (out && (out.error === "wrong_password" || out.error === "locked")) return out.error;
    return "network";
  }
  function loadContent() {
    return fetch(SUPA_URL + "/rest/v1/content?select=id,kind,subject,payload,created_at&order=created_at.desc", {
      headers: { apikey: SUPA_KEY, Authorization: "Bearer " + SUPA_KEY }
    }).then(function (r) { return r.json(); })
      .then(function (rows) { ADM.content = Array.isArray(rows) ? rows : []; })
      .catch(function () { ADM.content = []; });
  }
  function subjLabel(id) {
    if (!id || !DATA) return "";
    var s = DATA.filter(function (x) { return x.id === id; })[0];
    return s ? s.en + " · " + s.ar : id;
  }
  function kindLabel(k) {
    return ({ announcement: "تصريح", "quiz-question": "سؤال", video: "فيديو", explanation: "شرح", qa: "سؤال وجواب" })[k] || k;
  }
  function rowSummary(r) {
    var p = r.payload || {};
    if (r.kind === "announcement") return p.text || "";
    if (r.kind === "qa") return (p.question || "") + " ← " + (p.answer || "");
    if (r.kind === "quiz-question") return (p.subjectName || subjLabel(r.subject)) + " — " + (p.question || "");
    return (p.subjectName || subjLabel(r.subject)) + " — " + (p.title || "");
  }
  function fmtDate(v) {
    try { return new Date(v).toLocaleDateString("ar-EG", { day: "numeric", month: "short" }); } catch (e) { return ""; }
  }

  function adminField(label, id, value, type) {
    return '<label class="afield"><span class="albl">' + label + '</span>' +
      '<input class="ain" id="' + id + '" type="' + (type || "text") + '" value="' + esc(value || "") + '"></label>';
  }
  function adminArea(label, id, value, rows) {
    return '<label class="afield"><span class="albl">' + label + '</span>' +
      '<textarea class="ain atxt" id="' + id + '" rows="' + (rows || 3) + '">' + esc(value || "") + "</textarea></label>";
  }
  function adminSelect(label, id, opts, value) {
    return '<label class="afield"><span class="albl">' + label + '</span><select class="ain" id="' + id + '">' +
      opts.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (o[0] === value ? " selected" : "") + ">" + esc(o[1]) + "</option>";
      }).join("") + "</select></label>";
  }

  function viewAdmin() {
    var p = ADM.pass;
    var msg = ADM.error ? '<div class="anote bad">' + esc(errText(ADM.error)) + "</div>" :
      (ADM.msg ? '<div class="anote good">' + esc(ADM.msg) + "</div>" : "");

    var kinds = [["announcement", "تصريح"], ["quiz-question", "سؤال"], ["video", "فيديو"], ["explanation", "شرح"], ["audio", "صوت"]];
    var subjOpts = (DATA || []).map(function (s) { return [s.id, s.en + " · " + s.ar]; });

    var form = "";
    if (ADM.kind === "announcement") {
      form = adminArea("نص التصريح", "f_text", "", 3);
    } else if (ADM.kind === "quiz-question") {
      form = adminSelect("المادة", "f_subject", subjOpts, (DATA && DATA[0] ? DATA[0].id : "")) +
        adminField("السؤال", "f_question", "") +
        adminField("الاختيار ١", "f_o1", "") + adminField("الاختيار ٢", "f_o2", "") +
        adminField("الاختيار ٣", "f_o3", "") + adminField("الاختيار ٤", "f_o4", "") +
        adminSelect("الاختيار الصح", "f_correct", [["0", "١"], ["1", "٢"], ["2", "٣"], ["3", "٤"]], "0");
    } else if (ADM.kind === "audio") {
      var lecOpts = [];
      (DATA || []).forEach(function (s) {
        ["nazari", "amali"].forEach(function (g) {
          (lectures(s, g) || []).forEach(function (l) {
            lecOpts.push([s.id + ":" + g + ":" + l.n, s.en + " · " + (g === "nazari" ? "نظري" : "عملي") + " · محاضرة " + l.n + (l.topic ? " — " + l.topic : "")]);
          });
        });
      });
      form = adminSelect("المحاضرة", "f_leckey", lecOpts, (lecOpts[0] ? lecOpts[0][0] : "")) +
        adminField("لينك التسجيل الصوتي (mp3/m4a)", "f_url", "") +
        adminField("المدة بالدقايق (اختياري)", "f_mins", "");
    } else if (ADM.kind === "video") {
      form = adminSelect("المادة", "f_subject", subjOpts, (DATA && DATA[0] ? DATA[0].id : "")) +
        adminField("عنوان الفيديو", "f_title", "") + adminField("لينك الفيديو", "f_url", "");
    } else {
      form = adminSelect("المادة", "f_subject", subjOpts, (DATA && DATA[0] ? DATA[0].id : "")) +
        adminField("عنوان الشرح", "f_title", "") + adminArea("نص الشرح", "f_body", "", 4);
    }

    var all = ADM.content || [];
    var shown = ADM.showAll ? all : all.slice(0, 8);
    var rows = shown.map(function (r) {
      var editing = ADM.editId === r.id;
      return '<div class="aitem">' +
        '<div class="atop"><span class="akind">' + esc(kindLabel(r.kind)) + "</span>" +
        '<span class="adate">' + esc(fmtDate(r.created_at)) + "</span></div>" +
        (editing
          ? '<textarea class="ain atxt" id="edit_' + esc(r.id) + '" rows="2">' + esc(ADM.editText) + "</textarea>" +
            '<div class="arow"><button class="btn small primary" data-saveedit="' + esc(r.id) + '">احفظ التعديل</button>' +
            '<button class="btn small" data-canceledit="1">إلغاء</button></div>'
          : '<div class="asum">' + esc(rowSummary(r)) + "</div>" +
            '<div class="arow">' +
            (r.kind === "announcement" ? '<button class="btn small" data-edit="' + esc(r.id) + '">عدّل</button>' : "") +
            '<button class="btn small danger" data-del="' + esc(r.id) + '">امسح</button></div>') +
        "</div>";
    }).join("");
    if (!rows) rows = '<div class="anote">' + (ADM.content === null ? "بيحمّل…" : "لسه مفيش حاجة اتنشرت من اللوحة.") + "</div>";
    if (all.length > 8) {
      rows += '<button class="btn small" data-toggleall="1">' +
        (ADM.showAll ? "اعرض أقل" : "اعرض الكل (" + all.length + ")") + "</button>";
    }

    var qs = "";
    if (ADM.questions === null) qs = '<div class="anote">' + (ADM.qLoaded ? "مفيش أسئلة واردة." : "اضغط «حمّل الأسئلة» بعد ما تكتب الباسورد.") + "</div>";
    else {
      qs = ADM.questions.map(function (q) {
        var open = ADM.answerFor === q.id;
        return '<div class="aitem">' +
          '<div class="asum">' + esc(q.body || "") + "</div>" +
          (q.name ? '<div class="adate">' + esc(q.name) + "</div>" : "") +
          (open
            ? adminArea("الرد", "ans_" + q.id, ADM.answerText, 3) +
              '<div class="arow"><button class="btn small primary" data-answer="' + esc(q.id) + '">انشر الرد</button>' +
              '<button class="btn small" data-cancelanswer="1">إلغاء</button></div>'
            : '<div class="arow"><button class="btn small primary" data-reply="' + esc(q.id) + '">رد عليه</button>' +
              '<button class="btn small danger" data-delq="' + esc(q.id) + '">امسح من غير رد</button></div>') +
          "</div>";
      }).join("");
      if (!ADM.questions.length) qs = '<div class="anote">مفيش أسئلة واردة.</div>';
    }

    var st = "";
    if (ADM.stats) {
      var s = ADM.stats;
      var mins = function (v) { return v < 60 ? Math.round(v) + " ثانية" : (v / 60).toFixed(1) + " دقيقة"; };
      var names = Array.isArray(s.names) && s.names.length
        ? '<div class="astat-h">أكثر الأسماء فتحًا</div><div class="alist2">' + s.names.slice(0, 12).map(function (n) {
            return '<div class="aname"><b>' + esc(n.name || "مجهول") + "</b><span>" + (n.sessions || 0) + " جلسة" +
              (n.last ? " • آخر مرة " + esc(fmtDate(n.last)) : "") + "</span></div>";
          }).join("") + "</div>"
        : "";
      var days = Array.isArray(s.days) ? s.days.slice(-10).map(function (d) {
        return '<div class="aday"><span>' + esc(d.day) + "</span><b>" + (d.sessions || 0) + " جلسة</b><i>" + (d.page_views || 0) + " تنقّل</i></div>";
      }).join("") : "";
      st = '<div class="astats">' +
        '<div class="astat"><b>' + (s.total_sessions || 0) + '</b><span>إجمالي الجلسات</span></div>' +
        '<div class="astat"><b>' + (s.active_now || 0) + '</b><span>شغّالين دلوقتي</span></div>' +
        '<div class="astat"><b>' + mins(s.avg_seconds || 0) + '</b><span>متوسط الجلسة</span></div>' +
        '<div class="astat"><b>' + mins(s.median_seconds || 0) + '</b><span>الوسيط</span></div>' +
        "</div>" + names + '<div class="astat-h">آخر الأيام</div><div class="alist2">' + days + "</div>";
    } else {
      st = '<div class="anote">' + (ADM.sLoaded ? "مفيش أرقام." : "اضغط «حمّل الإحصائيات» بعد ما تكتب الباسورد.") + "</div>";
    }

    app.innerHTML = '<div class="view">' +
      '<div class="shead"><h1>لوحة المدير</h1><div class="en">لينك سري · النشر والمسح محميين بالباسورد</div></div>' +
      '<div class="acard">' +
        '<div class="albl">باسورد المدير</div>' +
        '<input class="ain" id="apass" type="password" placeholder="اكتب الباسورد" value="' + esc(p) + '">' +
        '<div class="acap">الباسورد ده ليك انت بس. متشاركوش مع حد. ملفات الـPDF بتتبعت في الشات وبتتضاف على صفحة المادة.</div>' +
        msg +
      "</div>" +

      '<div class="acard">' +
        '<div class="albl">إضافة محتوى</div>' +
        '<div class="atabs">' + kinds.map(function (k) {
          return '<button class="atab' + (ADM.kind === k[0] ? " on" : "") + '" data-kind="' + k[0] + '">' + k[1] + "</button>";
        }).join("") + "</div>" +
        form +
        '<button class="btn primary wide" id="apublish">' + (ADM.busy ? "بيتنشر…" : "انشر") + "</button>" +
      "</div>" +

      '<div class="acard">' +
        '<div class="albl">اللي اتنشر من اللوحة</div>' +
        '<div class="alist">' + rows + "</div>" +
      "</div>" +

      '<div class="acard">' +
        '<div class="albl">الأسئلة الواردة</div>' +
        '<div class="arow"><button class="btn small" id="aloadq">' + (ADM.qLoaded ? "حدّث الأسئلة" : "حمّل الأسئلة") + "</button></div>" +
        '<div class="alist">' + qs + "</div>" +
      "</div>" +

      '<div class="acard">' +
        '<div class="albl">إحصائيات الاستخدام</div>' +
        '<div class="arow"><button class="btn small" id="aloads">' + (ADM.sLoaded ? "حدّث الإحصائيات" : "حمّل الإحصائيات") + "</button></div>" +
        st +
      "</div>" +
      "</div>";
    bindAdmin();
  }

  function bindAdmin() {
    var passEl = app.querySelector("#apass");
    if (passEl) passEl.addEventListener("input", function () { ADM.pass = passEl.value; });

    app.querySelectorAll("[data-kind]").forEach(function (b) {
      b.addEventListener("click", function () { ADM.kind = b.getAttribute("data-kind"); ADM.error = ""; ADM.msg = ""; viewAdmin(); });
    });

    var pub = app.querySelector("#apublish");
    if (pub) pub.addEventListener("click", function () {
      var pass = ADM.pass.trim();
      if (!pass) { ADM.error = "wrong_password"; ADM.msg = ""; viewAdmin(); return; }
      var kind = ADM.kind, subject = "", payload = {};
      var val = function (id) { var el = app.querySelector("#" + id); return el ? el.value.trim() : ""; };
      if (kind === "announcement") {
        payload = { text: val("f_text") };
        if (!payload.text) return;
      } else if (kind === "quiz-question") {
        subject = val("f_subject");
        payload = {
          subject: subject, subjectName: subjLabel(subject), question: val("f_question"),
          options: [val("f_o1"), val("f_o2"), val("f_o3"), val("f_o4")],
          correct: Number(val("f_correct") || 0)
        };
        if (!payload.question || payload.options.some(function (o) { return !o; })) return;
      } else if (kind === "audio") {
        var lk = val("f_leckey");
        subject = lk.split(":")[0];
        payload = { key: lk, subject: subject, subjectName: subjLabel(subject), url: val("f_url"), mins: Number(val("f_mins") || 0) };
        if (!payload.url) return;
      } else if (kind === "video") {
        subject = val("f_subject");
        payload = { subject: subject, subjectName: subjLabel(subject), title: val("f_title"), url: val("f_url") };
        if (!payload.title || !payload.url) return;
      } else {
        subject = val("f_subject");
        payload = { subject: subject, subjectName: subjLabel(subject), title: val("f_title"), body: val("f_body") };
        if (!payload.title || !payload.body) return;
      }
      ADM.busy = true; ADM.error = ""; ADM.msg = ""; viewAdmin();
      rpc("submit_content", { p_pass: pass, p_kind: kind, p_subject: subject, p_payload: payload }).then(function (out) {
        var r = admResult(out);
        ADM.busy = false;
        if (r === "ok") { ADM.msg = "اتنشر."; return loadContent().then(viewAdmin); }
        ADM.error = r; viewAdmin();
      });
    });

    app.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-del");
        if (!ADM.pass.trim()) { ADM.error = "wrong_password"; viewAdmin(); return; }
        ADM.error = ""; ADM.msg = "";
        rpc("delete_content", { p_pass: ADM.pass.trim(), p_id: id }).then(function (out) {
          var r = admResult(out);
          if (r === "ok") { ADM.msg = "اتمسح."; return loadContent().then(viewAdmin); }
          ADM.error = r; viewAdmin();
        });
      });
    });

    app.querySelectorAll("[data-edit]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-edit");
        var row = (ADM.content || []).filter(function (r) { return r.id === id; })[0];
        ADM.editId = id; ADM.editText = row && row.payload ? (row.payload.text || "") : ""; viewAdmin();
      });
    });
    app.querySelectorAll("[data-canceledit]").forEach(function (b) {
      b.addEventListener("click", function () { ADM.editId = null; ADM.editText = ""; viewAdmin(); });
    });
    app.querySelectorAll("[data-saveedit]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-saveedit");
        var el = app.querySelector("#edit_" + id);
        var text = el ? el.value.trim() : "";
        if (!text || !ADM.pass.trim()) return;
        rpc("update_content", { p_pass: ADM.pass.trim(), p_id: id, p_payload: { text: text } }).then(function (out) {
          var r = admResult(out);
          if (r === "ok") { ADM.editId = null; ADM.msg = "اتحفظ التعديل."; return loadContent().then(viewAdmin); }
          ADM.error = r; viewAdmin();
        });
      });
    });

    app.querySelectorAll("[data-toggleall]").forEach(function (b) {
      b.addEventListener("click", function () { ADM.showAll = !ADM.showAll; viewAdmin(); });
    });

    var lq = app.querySelector("#aloadq");
    if (lq) lq.addEventListener("click", function () {
      if (!ADM.pass.trim()) { ADM.error = "wrong_password"; viewAdmin(); return; }
      rpc("list_questions", { p_pass: ADM.pass.trim() }).then(function (out) {
        var r = admResult(out);
        if (r === "ok") { ADM.questions = Array.isArray(out.questions) ? out.questions : []; ADM.qLoaded = true; ADM.error = ""; }
        else ADM.error = r;
        viewAdmin();
      });
    });
    app.querySelectorAll("[data-reply]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-reply");
        ADM.answerFor = id;
        var q = (ADM.questions || []).filter(function (x) { return x.id === id; })[0];
        ADM.answerText = q ? (q.body || "") : "";
        viewAdmin();
        var ta = app.querySelector("#ans_" + id);
        if (ta) { ta.focus(); ta.select(); }
      });
    });
    app.querySelectorAll("[data-cancelanswer]").forEach(function (b) {
      b.addEventListener("click", function () { ADM.answerFor = null; ADM.answerText = ""; viewAdmin(); });
    });
    app.querySelectorAll("[data-answer]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-answer");
        var ta = app.querySelector("#ans_" + id);
        var answer = ta ? ta.value.trim() : "";
        var q = (ADM.questions || []).filter(function (x) { return x.id === id; })[0];
        if (!answer || !q || !ADM.pass.trim()) return;
        rpc("submit_content", { p_pass: ADM.pass.trim(), p_kind: "qa", p_subject: "", p_payload: { question: q.body || "", answer: answer } })
          .then(function (out) {
            if (admResult(out) !== "ok") { ADM.error = admResult(out); viewAdmin(); return; }
            return rpc("delete_question", { p_pass: ADM.pass.trim(), p_id: id }).then(function (o2) {
              if (admResult(o2) !== "ok") { ADM.error = admResult(o2); viewAdmin(); return; }
              ADM.questions = (ADM.questions || []).filter(function (x) { return x.id !== id; });
              ADM.answerFor = null; ADM.answerText = ""; ADM.msg = "اتنشر الرد."; viewAdmin();
            });
          });
      });
    });
    app.querySelectorAll("[data-delq]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.getAttribute("data-delq");
        if (!ADM.pass.trim()) { ADM.error = "wrong_password"; viewAdmin(); return; }
        rpc("delete_question", { p_pass: ADM.pass.trim(), p_id: id }).then(function (out) {
          var r = admResult(out);
          if (r === "ok") { ADM.questions = (ADM.questions || []).filter(function (x) { return x.id !== id; }); ADM.msg = "اتمسح."; }
          else ADM.error = r;
          viewAdmin();
        });
      });
    });

    var ls = app.querySelector("#aloads");
    if (ls) ls.addEventListener("click", function () {
      if (!ADM.pass.trim()) { ADM.error = "wrong_password"; viewAdmin(); return; }
      rpc("admin_visit_stats", { p_pass: ADM.pass.trim() }).then(function (out) {
        var r = admResult(out);
        if (r === "ok") { ADM.stats = out; ADM.sLoaded = true; ADM.error = ""; }
        else ADM.error = r;
        viewAdmin();
      });
    });
  }

  /* ---------- boot ---------- */
  Promise.all([
    Promise.resolve(window.__SUBJECTS__ || fetch((window.__BASE__||"")+"data/subjects.json?v=4").then(function (r) { return r.json(); })),
    new Promise(function (res) { loadVideoMap(function () { res(true); }); })
  ]).then(function (res) {
    var j = res[0];
    DATA = j;
    var s = store();
    if (s.group) state.group = s.group;
    try {
      var dr = document.body && document.body.getAttribute("data-route");
      if (dr === "admin") { if (location.hash !== "#/dash-7k2m9") location.hash = "#/dash-7k2m9"; }
      else if (dr === "nazari" || dr === "amali") { state.group = dr; if (location.hash !== "#/") location.hash = "#/"; }
      else if (dr && location.hash === "") { location.hash = "#/" + dr; }
    } catch (e) {}
    (function secretAdmin() {
      try {
        var taps = 0, t0 = 0;
        document.addEventListener("click", function (e) {
          var el = e.target;
          while (el && el.tagName !== "FOOTER" && el.tagName !== "BODY") el = el.parentElement;
          if (!el || el.tagName !== "FOOTER") return;
          var now = Date.now();
          if (now - t0 > 1500) taps = 0;
          t0 = now; taps += 1;
          if (taps >= 3) { taps = 0; location.hash = "#/dash-7k2m9"; }
        }, true);
        document.addEventListener("keydown", function (e) {
          if (e.ctrlKey && e.altKey && (e.key === "a" || e.key === "A")) location.hash = "#/dash-7k2m9";
        });
      } catch (e) {}
    })();

    window.addEventListener("hashchange", route);
    parallax();
    route();
    askName();
  }).catch(function (e) {
    app.innerHTML = '<div class="empty">تعذّر تحميل المحتوى. جرّب تحديث الصفحة.</div>';
  });
})();
