/* ============================================================
   OnDevice Kit 官网 — 交互
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 滚动进度 + 导航状态 ---------- */
  var progress = document.getElementById("progress");
  var nav = document.getElementById("nav");

  function onScroll() {
    var h = document.documentElement.scrollHeight - window.innerHeight;
    var p = h > 0 ? window.scrollY / h : 0;
    progress.style.width = (p * 100).toFixed(2) + "%";
    nav.classList.toggle("stuck", window.scrollY > 40);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 滚动显现 ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });

  /* 锚点直达时（带 hash 打开），目标区块必须立刻可见 ——
     否则浏览器在 reveal 元素（opacity:0）上定位，滚动到位后内容却是空的。 */
  function revealIn(root) {
    (root || document).querySelectorAll(".reveal").forEach(function (el) {
      el.classList.add("in");
      io.unobserve(el);
    });
  }

  function scrollToY(y) {
    var max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    window.scrollTo(0, Math.max(0, Math.min(y, max)));
  }

  function jumpTo(id, smooth) {
    var t = document.querySelector(id);
    if (!t) return;
    revealIn(t);
    var y = t.getBoundingClientRect().top + window.scrollY - 78;
    if (smooth) {
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
    } else {
      // 精确定位：临时关掉 CSS 平滑滚动，否则 scrollTo 的目标坐标会被插值
      document.documentElement.classList.add("no-smooth");
      scrollToY(y);
      requestAnimationFrame(function () {
        document.documentElement.classList.remove("no-smooth");
      });
    }
  }

  if (location.hash) {
    // 定位需要准确的布局坐标，因此先让所有 reveal 元素立即就位（去掉 transform），
    // 否则 getBoundingClientRect 拿到的是动画中途的偏移值。
    document.documentElement.classList.add("no-smooth", "no-anim");
    var tries = 0;
    function locate() {
      revealIn(document);
      void document.body.offsetHeight;   // 强制 reflow
      var t = document.querySelector(location.hash);
      if (t) {
        var y = t.getBoundingClientRect().top + window.scrollY - 78;
        scrollToY(y);
      }
      tries++;
      if (tries < 5) requestAnimationFrame(locate);
    }
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () { requestAnimationFrame(locate); });
    } else {
      requestAnimationFrame(locate);
    }
    window.addEventListener("load", function () { requestAnimationFrame(locate); });
    // 定位完成后再恢复动画
    setTimeout(function () { document.documentElement.classList.remove("no-anim"); }, 900);
  }

  /* ---------- 能力卡：只认手动点击，不随滚动自动展开 ---------- */
  var cards = document.querySelectorAll(".wcard");
  cards.forEach(function (c) {
    c.addEventListener("click", function () {
      c.classList.toggle("open");
    });
  });

  /* ---------- 能力卡默认精简展示 ----------
     创作组 8 张先显示，其余 14 张收在按钮后面。
     这样手机上不用一进来就滑过 22 张卡；点按钮可随时全展开，
     功能没有删，只是默认不铺满。 */
  var wallMore = document.getElementById("wallMore");
  if (wallMore) {
    var allCards = Array.prototype.slice.call(cards);
    var baseCount = 7;
    var hiddenCount = Math.max(0, allCards.length - baseCount);
    var extraCards = allCards.slice(baseCount);
    var extraHeads = Array.prototype.slice.call(
      document.querySelectorAll("#capabilities .group-head")
    ).slice(1);
    var label = wallMore.querySelector(".wall-more-label");

    function setWallExpanded(expanded) {
      extraCards.forEach(function (el) { el.classList.toggle("is-extra", !expanded); });
      extraHeads.forEach(function (el) { el.classList.toggle("is-extra", !expanded); });
      wallMore.setAttribute("aria-expanded", expanded ? "true" : "false");
      if (label) {
        label.textContent = expanded
          ? "收起全部"
          : "展开剩余 " + hiddenCount + " 项";
      }
    }
    setWallExpanded(false);
    wallMore.addEventListener("click", function () {
      setWallExpanded(wallMore.getAttribute("aria-expanded") !== "true");
    });
  }

  /* 有角标（实验性 / 提示）的卡片：标题让出右侧空间。
     CSS :has() 在旧浏览器无效，这里用 JS 兜底。 */
  cards.forEach(function (c) {
    if (c.querySelector(".w-flag")) c.classList.add("has-flag");
  });

  /* ---------- 移动端：抽屉菜单 ---------- */
  var burger = document.getElementById("navBurger");
  var sheet = document.getElementById("navSheet");

  function setSheet(open) {
    if (!sheet || !burger) return;
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      sheet.hidden = false;
      // 强制 reflow，保证 opacity 过渡生效
      void sheet.offsetWidth;
      sheet.classList.add("in");
      document.body.style.overflow = "hidden";
    } else {
      sheet.classList.remove("in");
      document.body.style.overflow = "";
      window.setTimeout(function () {
        if (!sheet.classList.contains("in")) sheet.hidden = true;
      }, 320);
    }
  }

  if (burger && sheet) {
    burger.addEventListener("click", function () {
      setSheet(burger.getAttribute("aria-expanded") !== "true");
    });
    sheet.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        // 先解锁滚动再跳锚点，否则 body overflow:hidden 会吃掉滚动
        setSheet(false);
        document.body.style.overflow = "";
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setSheet(false);
    });
  }

  /* 移动端底部操作栏已移除（2026-11-08） */

  /* ---------- 可点击卡片的按压回弹 ----------
     :active 无法控制"松手"的时机（手指滑出元素时状态会乱跳），
     所以用 pointer 事件自己管：
       pointerdown  → 加 .pressed（缩进去）
       pointerup    → 换 .springing（跑弹性动画），动画结束自动清类
     只动 transform，不改背景色 —— 整卡白闪那种观感很粗糙。

     用事件委托而不是逐元素绑定：截图缩略图、轮播点等是 JS 动态
     生成的，逐个绑定会漏掉它们。 */
  var PRESS_SEL = [
    ".wcard", ".cap", ".pal", ".dl-item", ".eng", ".fb-layer", ".tool",
    ".style-card", ".shot-list button", ".shot-thumb", ".shot-nav button",
    ".nav-cta", ".nav-sheet-in a", ".qq-btn"
  ].join(",");

  function pressTarget(el) {
    return el && el.closest ? el.closest(PRESS_SEL) : null;
  }

  document.addEventListener("pointerdown", function (e) {
    if (e.button !== undefined && e.button !== 0) return;
    var el = pressTarget(e.target);
    if (!el) return;
    if (el.classList.contains("springing")) return;
    clearTimeout(el.__springTimer);
    el.classList.remove("springing");
    el.classList.add("pressed");
  }, true);

  function endPress(e) {
    var el = e ? pressTarget(e.target) : null;
    if (!el) return;
    if (!el.classList.contains("pressed")) return;
    el.classList.remove("pressed");
    el.classList.add("springing");
    clearTimeout(el.__springTimer);
    el.__springTimer = setTimeout(function () {
      el.classList.remove("springing");
    }, 560);
  }

  document.addEventListener("pointerup", endPress, true);
  document.addEventListener("pointercancel", endPress, true);
  // 手指滑出元素时也要收尾（按键已松开才算"按住"）
  document.addEventListener("pointerleave", function (e) {
    if (!e.buttons) endPress(e);
  }, true);
  // 键盘激活时也给个反馈
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    var el = pressTarget(e.target);
    if (!el) return;
    clearTimeout(el.__springTimer);
    el.classList.remove("springing");
    el.classList.add("pressed");
  }, true);
  document.addEventListener("keyup", function (e) {
    if (e.key !== "Enter" && e.key !== " ") return;
    endPress(e);
  }, true);

  /* ---------- 深度实现：切页 ---------- */
  var navBtns = document.querySelectorAll("#deepNav button");
  var panes = document.querySelectorAll(".pane");
  var metersIn = {};

  function showPane(id) {
    navBtns.forEach(function (b) { b.classList.toggle("on", b.dataset.pane === id); });
    panes.forEach(function (p) { p.classList.toggle("on", p.id === id); });
    var pane = document.getElementById(id);
    if (pane && !metersIn[id]) {
      metersIn[id] = true;
      pane.querySelectorAll(".meter-fill").forEach(function (f, i) {
        setTimeout(function () { f.style.width = f.dataset.w + "%"; }, 120 * i);
      });
    }
  }
  navBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      showPane(b.dataset.pane);
      /* 窄屏下标签条是横向滚动的，切换后把当前项滚进可视区 */
      if (b.scrollIntoView) {
        try { b.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) { /* 老浏览器忽略 */ }
      }
    });
  });

  /* ---------- 真机截图轮播 ---------- */
  var SHOTS = [
    { file: "home",     title: "首页",       desc: "八宫格入口 + 状态仪表。顶部横幅可轮播，底部是四个主标签，首页实时显示各类模型数量、内存占用与云端连通状态。" },
    { file: "chat",     title: "对话",       desc: "可切换角色的多轮对话。工具调用、思考过程与用量统计都在气泡里，模型能力不匹配时会在发送前提示。" },
    { file: "vision",   title: "图像识别",   desc: "选图后交给本地多模态模型。视觉投影层单独绑定与管理，缺投影层时会明确告诉你是哪种情况。" },
    { file: "tts",      title: "图像生成",   desc: "云端与本机两种出图方式，尺寸、步数、CFG 与正反向提示词都能调，本机模式完全离线。" },
    { file: "tts2",     title: "GPT-SoVITS", desc: "连接自建的 GPT-SoVITS 服务，填好目标音色参考音频与文本，把一句话用目标音色重读出来。" },
    { file: "gsv",      title: "图像增强",   desc: "本地超分模型离线可用，首次自动下载；选图后按倍率放大，也能切到云端处理。" },
    { file: "models",   title: "模型管理",   desc: "按你的机型档位推荐可用模型，标注体积与能力标签，点下载即可，下载走断点续传与国内镜像。" },
    { file: "settings", title: "推理设置",   desc: "物理批处理、CPU 线程、图像令牌上限、KV 缓存类型与 Flash Attention 都在这里，按机型调推理性能。" }
  ];

  var shotScreen = document.getElementById("shotScreen");
  var shotTitle = document.getElementById("shotTitle");
  var shotDesc = document.getElementById("shotDesc");
  var shotList = document.getElementById("shotList");
  var shotNav = document.getElementById("shotNav");
  var shotStrip = document.getElementById("shotStrip");
  var shotImgs = shotScreen ? Array.prototype.slice.call(shotScreen.querySelectorAll("img")) : [];
  var shotIdx = 0;
  var shotTimer = null;

  function showShot(i, userAction) {
    shotIdx = (i + SHOTS.length) % SHOTS.length;
    var s = SHOTS[shotIdx];
    shotImgs.forEach(function (img, k) { img.classList.toggle("on", k === shotIdx); });
    if (shotTitle) shotTitle.textContent = s.title;
    if (shotDesc) shotDesc.textContent = s.desc;
    if (shotList) {
      shotList.querySelectorAll("button").forEach(function (b, k) {
        b.classList.toggle("on", k === shotIdx);
      });
    }
    if (shotNav) {
      shotNav.querySelectorAll("button").forEach(function (b, k) {
        b.classList.toggle("on", k === shotIdx);
      });
    }
    if (shotStrip) {
      shotStrip.querySelectorAll("button").forEach(function (b, k) {
        b.classList.toggle("on", k === shotIdx);
      });
    }
    if (userAction) restartShotTimer();
  }

  function restartShotTimer() {
    if (shotTimer) clearInterval(shotTimer);
    shotTimer = setInterval(function () { showShot(shotIdx + 1); }, 6000);
  }

  if (shotNav) {
    SHOTS.forEach(function (s, i) {
      var b = document.createElement("button");
      b.setAttribute("aria-label", s.title);
      if (i === 0) b.className = "on";
      b.addEventListener("click", function () { showShot(i, true); });
      shotNav.appendChild(b);
    });
  }

  if (shotStrip) {
    SHOTS.forEach(function (s, i) {
      var b = document.createElement("button");
      b.className = "shot-thumb" + (i === 0 ? " on" : "");
      b.setAttribute("aria-label", s.title);
      var img = document.createElement("img");
      img.src = "assets/shots/" + s.file + ".jpg";
      img.alt = s.title;
      img.loading = "lazy";
      b.appendChild(img);
      b.addEventListener("click", function () { showShot(i, true); });
      shotStrip.appendChild(b);
    });
  }

  if (shotList) {
    shotList.querySelectorAll("button").forEach(function (b, i) {
      b.addEventListener("click", function () { showShot(i, true); });
    });
  }

  // 进入视口才开始自动轮播，离开则停掉，避免无谓开销
  var shotsSec = document.getElementById("screens");
  var shotsStarted = false;
  var shotsObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        if (!shotsStarted) { shotsStarted = true; restartShotTimer(); }
      } else if (shotTimer) {
        clearInterval(shotTimer);
        shotTimer = null;
      }
    });
  }, { threshold: 0.25 });
  if (shotsSec) shotsObs.observe(shotsSec);

  /* ---------- 手机操作演示 ---------- */
  var miniScreen = document.querySelector(".mini-screen");
  var cursor = document.getElementById("mCursor");
  var miniItems = Array.prototype.slice.call(document.querySelectorAll(".mini-item"));
  var phoneSec = document.getElementById("agents");
  var phonePlayed = false;

  function runPhoneDemo() {
    if (!miniScreen || !cursor) return;
    miniItems.forEach(function (it) { it.classList.remove("tapped"); });
    // 依次点击第 2、4、6 项
    var seq = [1, 3, 5];
    var step = 0;
    function next() {
      if (step >= seq.length) {
        cursor.style.opacity = "0";
        return;
      }
      var idx = seq[step];
      var el = miniItems[idx];
      var rect = el.getBoundingClientRect();
      var srect = miniScreen.getBoundingClientRect();
      var x = rect.left - srect.left + rect.width / 2 - 10;
      var y = rect.top - srect.top + rect.height / 2 - 10;
      cursor.style.opacity = "1";
      cursor.style.left = x + "px";
      cursor.style.top = y + "px";

      // 涟漪
      setTimeout(function () {
        var rip = document.createElement("div");
        rip.className = "mini-ripple";
        rip.style.left = (x - 7) + "px";
        rip.style.top = (y - 7) + "px";
        miniScreen.appendChild(rip);
        setTimeout(function () { rip.remove(); }, 1500);
        el.classList.add("tapped");
      }, 880);

      step++;
      setTimeout(next, 1650);
    }
    setTimeout(next, 350);
  }

  var phoneObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !phonePlayed) {
        phonePlayed = true;
        setTimeout(runPhoneDemo, 400);
      }
    });
  }, { threshold: 0.35 });
  if (phoneSec) phoneObs.observe(phoneSec);

  /* ---------- 终端演示 ---------- */
  var termBody = document.getElementById("termBody");
  var SCRIPT = [
    { t: "cmd", c: "安装 Linux 沙箱 · Alpine 3.21 (3.8 MB)" },
    { t: "out", c: "阿里云镜像下载 → SHA-256 校验通过 → 解包 rootfs" },
    { t: "out", c: "写入 DNS 与镜像源，proot 用户态映射，无需 root" },
    { t: "cmd", c: "apk update && apk add --no-cache python3" },
    { t: "out", c: "5564 个软件包可用 · python3 安装完成 (49 MB)" },
    { t: "cmd", c: "python3 -c \"print('hello from on-device linux')\"" },
    { t: "type", c: "hello from on-device linux" },
    { t: "out", c: "沙箱就绪 · Agent 新增 shell 能力：grep / find / python3" }
  ];
  var ti = 0, ci = 0, cur = null;

  function termAdd(cls, text, caret) {
    var row = document.createElement("div");
    row.className = "term-line";
    var pre = document.createElement("span");
    pre.className = cls === "cmd" ? "term-prompt" : "term-out";
    pre.textContent = cls === "cmd" ? ">" : "";
    var body = document.createElement("span");
    body.className = cls === "cmd" ? "term-cmd" : "term-out";
    body.textContent = text;
    row.appendChild(pre);
    row.appendChild(body);
    if (caret) {
      var c = document.createElement("span");
      c.className = "cursor";
      body.appendChild(c);
    }
    termBody.appendChild(row);
    termBody.scrollTop = termBody.scrollHeight;
    return body;
  }

  function step() {
    if (ti >= SCRIPT.length) {
      var again = document.createElement("div");
      again.className = "term-line";
      again.innerHTML = '<span class="term-prompt">&gt;</span><span class="term-cmd"></span>';
      termBody.appendChild(again);
      var c2 = again.querySelector(".term-cmd");
      var cc = document.createElement("span");
      cc.className = "cursor";
      c2.appendChild(cc);
      return;
    }
    var s = SCRIPT[ti];
    if (s.t === "type") {
      if (!cur) { cur = termAdd("type", "", true); cur.__txt = ""; }
      cur.__txt += s.c[ci++];
      cur.childNodes[0].nodeValue = cur.__txt;
      if (ci < s.c.length) { setTimeout(step, 18); return; }
      cur = null; ti++; ci = 0;
      setTimeout(step, 380);
      return;
    }
    termAdd(s.t, s.c, false);
    ti++;
    setTimeout(step, s.t === "cmd" ? 420 : 300);
  }

  var termSec = document.getElementById("demo");
  var termStarted = false;
  var termObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting && !termStarted) {
        termStarted = true;
        setTimeout(step, 260);
      }
    });
  }, { threshold: 0.3 });
  if (termSec) termObs.observe(termSec);

  /* ---------- 数字滚动 ---------- */
  var stats = document.querySelectorAll(".stat b");
  var statObs = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target;
      var target = +el.textContent;
      if (!target) { statObs.unobserve(el); return; }
      var start = null;
      function tick(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 900, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
      statObs.unobserve(el);
    });
  }, { threshold: 0.6 });
  stats.forEach(function (s) { statObs.observe(s); });

  /* ---------- 平滑锚点 ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var id = a.getAttribute("href");
      if (id.length < 2) return;
      e.preventDefault();
      jumpTo(id, true);
      // 同步地址栏，不触发浏览器原生跳转
      if (history.replaceState) history.replaceState(null, "", id);
    });
  });

  /* ---------- QQ 交流群弹窗（对齐 App 的 QQGroupModal） ----------
     · 点按二维码 -> mqqapi:// 唤起 QQ 群资料卡
     · 长按(>=500ms) -> 复制群号，且不再触发点按跳转
     · 点遮罩 / 关闭按钮 / Esc 关闭；焦点回到触发元素；Tab 锁在弹窗内 */
  (function () {
    var GROUP = "1135341430";
    var LINK = "mqqapi://card/show_pslcard?src_type=internal&version=1&card_type=group&source=qrcode&uin=" + GROUP;
    var modal = document.getElementById("qqModal");
    var qr = document.getElementById("qqQr");
    var toastEl = document.getElementById("qqToast");
    if (!modal || !qr) return;
    var lastFocus = null, toastTimer = null, holdTimer = null;
    var longFired = false, startX = 0, startY = 0;

    function toast(msg) {
      if (!toastEl) return;
      toastEl.textContent = msg;
      toastEl.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2400);
    }
    function fallbackCopy() {
      var ta = document.createElement("textarea");
      ta.value = GROUP;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      return ok;
    }
    /* 反馈必须即时：先同步试 execCommand（多数浏览器可用），
       失败再走 Clipboard API；并给 Promise 加超时，避免挂起时用户长按后毫无提示。 */
    function copyGroup() {
      var okText = "群号 " + GROUP + " 已复制";
      var failText = "复制失败，群号：" + GROUP;
      if (fallbackCopy()) { toast(okText); return; }
      if (!(navigator.clipboard && window.isSecureContext)) { toast(failText); return; }
      var settled = false;
      function done(ok) {
        if (settled) return;
        settled = true;
        toast(ok ? okText : failText);
      }
      setTimeout(function () { done(false); }, 600);
      navigator.clipboard.writeText(GROUP).then(
        function () { done(true); },
        function () { done(false); }
      );
    }
    function openQQ() {
      var left = false;
      function onVis() { if (document.hidden) left = true; }
      document.addEventListener("visibilitychange", onVis);
      toast("正在打开 QQ…");
      try { window.location.href = LINK; } catch (e) { /* 桌面浏览器可能拒绝自定义协议 */ }
      setTimeout(function () {
        document.removeEventListener("visibilitychange", onVis);
        if (!left && !document.hidden) toast("未检测到 QQ，可长按二维码或点「复制群号」");
      }, 1400);
    }
    function setOpen(open) {
      if (open) {
        lastFocus = document.activeElement;
        modal.hidden = false;
        document.body.classList.add("qq-locked");
        var c = document.getElementById("qqClose");
        if (c && c.focus) c.focus();
      } else {
        modal.hidden = true;
        document.body.classList.remove("qq-locked");
        if (lastFocus && lastFocus.focus) lastFocus.focus();
      }
    }
    document.querySelectorAll("[data-qq-open]").forEach(function (el) {
      el.addEventListener("click", function (e) { e.preventDefault(); setOpen(true); });
    });
    document.querySelectorAll("[data-qq-close]").forEach(function (el) {
      el.addEventListener("click", function () { setOpen(false); });
    });
    document.getElementById("qqCopy").addEventListener("click", copyGroup);

    /* 长按判定：pointerdown 起表，移动 >10px 或抬手即取消；长按后置位阻止随后的 click */
    qr.addEventListener("pointerdown", function (e) {
      if (e.button !== undefined && e.button !== 0) return;
      longFired = false;
      startX = e.clientX; startY = e.clientY;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(function () { longFired = true; copyGroup(); }, 500);
    });
    qr.addEventListener("pointermove", function (e) {
      if (Math.abs(e.clientX - startX) > 10 || Math.abs(e.clientY - startY) > 10) clearTimeout(holdTimer);
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (t) {
      qr.addEventListener(t, function () { clearTimeout(holdTimer); });
    });
    qr.addEventListener("click", function (e) {
      if (longFired) { e.preventDefault(); e.stopPropagation(); longFired = false; return; }
      openQQ();
    });
    qr.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    qr.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openQQ(); }
    });

    document.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") { setOpen(false); return; }
      if (e.key !== "Tab") return;
      var f = modal.querySelectorAll("button, [role='button'], a[href]");
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  })();


  /* ---------- APK 下载：GitHub Releases 直链 + 公共加速线路自动切换 ----------
     设计要点（严格保证「点击直接下载、不跳转其他页面」）：
     · <a download> 的 href 默认就是 GitHub 直连 —— JS 完全失效时点击仍能直接下载，
       服务端返回 Content-Disposition: attachment，浏览器不会导航到别的页面。
     · TRUSTED 是实测确认返回 APK 的线路（ghproxy.net 加速 / GitHub 直连）。
     · 备用公共代理常有 HTML 验证页，不能只凭「连得上」就选：必须用 CORS HEAD
       读到 Content-Type 确认为 APK 才自动采纳；读不到就跳过，最终回退直连。
     · 「换一条线路」按钮可手动轮换全部线路（用户主动行为）。 */
  (function () {
    var a = document.getElementById("apkDownload");
    var line = document.getElementById("apkLine");
    var sw = document.getElementById("apkSwitch");
    if (!a) return;
    var REL = "https://github.com/Camille-2010/OnDevice-Kit/releases/download/v1.20.1-202/OnDeviceKit-v1.20.1-202-release.apk";
    var TRUSTED = [
      { name: "加速线路 · ghproxy.net", url: "https://ghproxy.net/" + REL },
      { name: "GitHub 直连", url: REL }
    ];
    var CANDIDATES = [
      { name: "备用加速 · ghfast", url: "https://ghfast.top/" + REL },
      { name: "备用加速 · gh-proxy", url: "https://gh-proxy.com/" + REL },
      { name: "备用加速 · gitmirror", url: "https://hub.gitmirror.com/" + REL },
      { name: "备用加速 · llkk", url: "https://gh.llkk.cc/" + REL }
    ];
    var SOURCES = TRUSTED.concat(CANDIDATES);
    var DIRECT = 1;                 // TRUSTED[1] = GitHub 直连
    var chosen = DIRECT;
    var PROBE_MS = 2600;

    function setLine(text) { if (line) line.textContent = text; }
    function use(idx, suffix) {
      chosen = idx;
      a.href = SOURCES[idx].url;
      setLine("当前：" + SOURCES[idx].name + (suffix || ""));
      if (sw) sw.hidden = false;
    }
    function ctrl() {
      return ("AbortController" in window) ? new AbortController() : null;
    }
    function once(fn, ms) {
      return new Promise(function (resolve) {
        var done = false, c = ctrl();
        var timer = setTimeout(function () {
          if (c) { try { c.abort(); } catch (e) {} }
          finish(false);
        }, ms);
        function finish(v) {
          if (done) return;
          done = true;
          clearTimeout(timer);
          resolve(v);
        }
        fn(finish, c);
      });
    }
    /* 已验证线路：只判断能否连通（no-cors，读不到状态码但能排除连不上/超时） */
    function probeTrusted(s) {
      return once(function (finish, c) {
        var opt = { method: "HEAD", mode: "no-cors", cache: "no-store" };
        if (c) opt.signal = c.signal;
        try {
          fetch(s.url, opt).then(function () { finish(true); },
                                function () { finish(false); });
        } catch (e) { finish(false); }
      }, PROBE_MS);
    }
    /* 备用线路：必须 CORS 可读且 Content-Type 是 APK，否则一律不自动采纳 */
    function probeStrict(s) {
      return once(function (finish, c) {
        var opt = { method: "HEAD", mode: "cors", cache: "no-store" };
        if (c) opt.signal = c.signal;
        try {
          fetch(s.url, opt).then(function (r) {
            var ct = (r.headers.get("content-type") || "").toLowerCase();
            var isApk = ct.indexOf("android.package-archive") >= 0 ||
                        ct.indexOf("octet-stream") >= 0;
            finish(!!(r.ok && isApk));
          }, function () { finish(false); });
        } catch (e) { finish(false); }
      }, PROBE_MS);
    }

    if ("fetch" in window && "Promise" in window) {
      probeTrusted(TRUSTED[0]).then(function (ok) {
        if (ok) { use(0, " · 自动选择"); return; }
        return Promise.all(CANDIDATES.map(probeStrict)).then(function (res) {
          var idx = -1;
          for (var i = 0; i < res.length; i++) {
            if (res[i] === true) { idx = TRUSTED.length + i; break; }
          }
          if (idx >= 0) use(idx, " · 备用线路");
          else use(DIRECT, " · 直连兜底");
        });
      }).catch(function () { use(DIRECT, " · 直连兜底"); });
    } else {
      use(DIRECT, " · 直连");
    }

    if (sw) {
      sw.addEventListener("click", function () {
        var next = (chosen + 1) % SOURCES.length;
        use(next, " · 手动切换");
      });
    }
  })();

})();
