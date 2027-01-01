/* ============================================================
   OnDevice Kit 官网 — 交互
   ============================================================ */
(function () {
  "use strict";

  var REDUCE_MOTION = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function anchorOffset() {
    var n = document.getElementById("nav");
    return (n ? n.offsetHeight : 78) + 2;
  }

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

  /* 按 id 定位锚点（用 getElementById 替代 querySelector，
     避免 #%、#a[b 等畸形 hash 触发 SyntaxError 使整段脚本中断）。 */
  function targetForHash(rawHash) {
    if (!rawHash || rawHash.charAt(0) !== "#" || rawHash.length < 2) return null;
    var id = rawHash.slice(1);
    try { id = decodeURIComponent(id); } catch (e) {}
    if (!id) return null;
    return document.getElementById(id);
  }

  function jumpTo(hash, smooth) {
    var t = targetForHash(hash);
    if (!t) return;
    revealIn(t);
    var y = t.getBoundingClientRect().top + window.scrollY - anchorOffset();
    if (smooth && !REDUCE_MOTION) {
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
      var t = targetForHash(location.hash);
      if (t) {
        var y = t.getBoundingClientRect().top + window.scrollY - anchorOffset();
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
    function toggleCard() {
      var open = c.classList.toggle("open");
      c.setAttribute("aria-expanded", open ? "true" : "false");
    }
    c.setAttribute("tabindex", "0");
    c.setAttribute("role", "button");
    c.setAttribute("aria-expanded", "false");
    c.addEventListener("click", toggleCard);
    c.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      if (e.target !== c) return;
      e.preventDefault();
      toggleCard();
    });
  });

  /* ---------- 能力卡默认精简展示 ----------
     默认先显示前 6 张，其余 13 张收在按钮后面。
     这样手机上不用一进来就滑过全部 19 张卡；点按钮可随时全展开，
     功能没有删，只是默认不铺满。 */
  var wallMore = document.getElementById("wallMore");
  if (wallMore) {
    var allCards = Array.prototype.slice.call(cards);
    var baseCount = 6;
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

  /* ---------- 主题：默认浅色 + 手动切换黑白暗色（记住选择） ----------
     站点默认固定为纯黑白浅色主题，不再被系统深色偏好改写成深色；
     只有用户主动点右上角按钮时才写入 data-theme="dark" 并记入 localStorage。 */
  (function () {
    var root = document.documentElement;
    var KEY = "odk-theme";
    var meta = document.querySelector('meta[name="theme-color"]');
    var toggle = document.getElementById("themeToggle");

    function isLight() {
      return root.getAttribute("data-theme") !== "dark";
    }
    function syncMeta() {
      if (meta) meta.setAttribute("content", isLight() ? "#e8e8e8" : "#222222");
    }

    // 恢复用户手动选择；没有记录时保持浅色
    try {
      var saved = localStorage.getItem(KEY);
      if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);
      else root.setAttribute("data-theme", "light");
    } catch (e) { /* 隐私模式下 localStorage 不可用，保持 HTML 上的浅色 */ }
    syncMeta();
    root.classList.add("theme-ready");

    if (toggle) {
      toggle.addEventListener("click", function () {
        var next = isLight() ? "dark" : "light";
        root.setAttribute("data-theme", next);
        try { localStorage.setItem(KEY, next); } catch (e) { /* 忽略 */ }
        syncMeta();
      });
    }
  })();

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
    ".nav-cta", ".nav-theme", ".qq-btn"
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
  var deepNav = document.getElementById("deepNav");
  navBtns.forEach(function (b) {
    b.addEventListener("click", function () {
      showPane(b.dataset.pane);
      /* 只横向滚动标签条本身，不能让页面上下跳（会把正文顶出视口） */
      if (deepNav && deepNav.scrollWidth > deepNav.clientWidth) {
        var target = b.offsetLeft - (deepNav.clientWidth - b.offsetWidth) / 2;
        deepNav.scrollLeft = Math.max(0, target);
      }
    });
  });
  // 默认首屏面板 p1 也要触发一次指标条动画（否则初次进入时进度条停在 0）
  showPane("p1");

  /* ---------- 真机截图轮播 ---------- */
  var SHOTS = [
    { file: "home",     title: "首页",       desc: "八宫格入口 + 状态仪表。顶部横幅可轮播，底部是四个主标签，首页实时显示各类模型数量、内存占用与云端连通状态。" },
    { file: "chat",     title: "对话",       desc: "可切换角色的多轮对话。工具调用、思考过程与用量统计都在气泡里，模型能力不匹配时会在发送前提示。" },
    { file: "tts",      title: "图像生成",   desc: "云端与本机两种出图方式，尺寸、步数、CFG 与正反向提示词都能调，本机模式离线运行。" },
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
    if (REDUCE_MOTION) return;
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
      // 先放一个空文本节点承载逐字输出，再放光标；否则 childNodes[0] 是光标元素，文字写不进去
      body.appendChild(document.createTextNode(""));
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
        if (REDUCE_MOTION) {
          // 减少动态效果：一次性渲染全部演示行，不做逐字打字
          SCRIPT.forEach(function (s) { termAdd(s.t === "cmd" ? "cmd" : "out", s.c, false); });
          return;
        }
        setTimeout(step, 260);
      }
    });
  }, { threshold: 0.3 });
  if (termSec) termObs.observe(termSec);

  /* ---------- 统计卡入场微动效 ----------
     数字始终保留 HTML 中的真实值，不做「从 0 递增」，
     避免预览/后台节流时 requestAnimationFrame 不执行而一直显示 0。 */
  var stats = document.querySelectorAll(".stat b");
  if (!REDUCE_MOTION && "IntersectionObserver" in window) {
    var statObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add("stat-in");
        statObs.unobserve(e.target);
      });
    }, { threshold: 0.6 });
    stats.forEach(function (s) { statObs.observe(s); });
  }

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


  /* ---------- APK 下载：自动测速选最快线路 + 手动切换 + 官方 SHA-256 校验 ----------
     安全设计：
     · 默认线路固定为「GitHub 官方直连」（首屏与无 JS 时的 href 也是官方直连），
       第三方加速线路明确标注「第三方」，并仅在测速验证通过后才可能被自动优选。
     · 自动选线只信任「可验证」的线路：用 fetch + Range 拉取前 32 KB，校验
       HTTP 200/206 且文件头确为 APK 魔数 PK（0x50 0x4B），再按实测吞吐选最快。
       不做 mode:"no-cors" 的盲探（opaque 响应分不清 200 与 404/502）。
     · ghproxy.net 与 GitHub 官方直连不返回 CORS 头，浏览器读不到状态，因此
       不参与自动测速；作为默认兜底和手动换线选项保留。
     · 手动点「换一条线路」后以用户选择为准，自动测速结果不再覆盖。
     · 页面展示 GitHub 官方公布的 SHA-256 与一键复制，下载后可核对安装包；
       App 端「检查更新」下载完成后会用同一 SHA-256 强制校验，不一致拒装。 */
  (function () {
    var a = document.getElementById("apkDownload");
    if (!a) return;
    var REL = "https://github.com/Camille-2010/OnDevice-Kit/releases/download/v1.20.1-202/OnDeviceKit-v1.20.1-202-release.apk";
    var SOURCES = [
      { name: "GitHub 官方直连", url: REL, probe: false, third: false },
      { name: "ghproxy.net（第三方）", url: "https://ghproxy.net/" + REL, probe: false, third: true },
      { name: "gh-proxy.com（第三方）", url: "https://gh-proxy.com/" + REL, probe: true, third: true },
      { name: "gh-proxy.org（第三方）", url: "https://gh-proxy.org/" + REL, probe: true, third: true }
    ];
    var line = document.getElementById("apkLine");
    var sw = document.getElementById("apkSwitch");
    var chosen = 0;
    var manual = false;
    var finished = false;
    var active = [];
    var CACHE_KEY = "odk_apk_route_v2";
    var PROBE_BYTES = 32768;       // 32 KB，校验 PK 魔数并估算吞吐，慢网也能完成
    var PROBE_TIMEOUT = 8000;      // 单条线路最长等待 8 秒

    function fmtSpeed(mbps) {
      if (!mbps || !isFinite(mbps)) return "";
      if (mbps >= 1) return " · " + mbps.toFixed(1) + " MB/s";
      return " · " + Math.max(1, Math.round(mbps * 1024)) + " KB/s";
    }

    function use(idx, note) {
      chosen = idx;
      a.href = SOURCES[idx].url;
      if (line) line.textContent = "下载线路：" + SOURCES[idx].name + (note || "");
    }
    use(0, "（测速中…）"); // 默认官方直连，测速完成后再决定是否切换第三方线路

    function abortAll() {
      for (var i = 0; i < active.length; i++) {
        try { active[i].abort(); } catch (e) {}
      }
      active = [];
    }

    if (sw) {
      sw.hidden = false;
      sw.addEventListener("click", function () {
        manual = true;
        finished = true;
        abortAll();
        use((chosen + 1) % SOURCES.length, " · 手动选择");
      });
    }

    // ---- 自动测速：只对支持 CORS 的线路做真实字节校验 + 吞吐测量 ----
    function readCache() {
      try {
        var raw = sessionStorage.getItem(CACHE_KEY);
        if (!raw) return null;
        var c = JSON.parse(raw);
        if (!c || typeof c.idx !== "number" || !SOURCES[c.idx] || !SOURCES[c.idx].probe) return null;
        if (Date.now() - (c.ts || 0) > 10 * 60 * 1000) return null;
        return c;
      } catch (e) { return null; }
    }
    function saveCache(idx, mbps) {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify({ idx: idx, mbps: mbps, ts: Date.now() }));
      } catch (e) {}
    }

    function autoNote(idx, mbps) {
      return " · 自动优选" + fmtSpeed(mbps) + (SOURCES[idx].third ? " · 请核对 SHA-256" : "");
    }

    var cached = readCache();
    if (cached) {
      use(cached.idx, autoNote(cached.idx, cached.mbps));
    } else if (!window.fetch || !window.AbortController || !window.ReadableStream) {
      if (line) line.textContent = "下载线路：" + SOURCES[0].name + "（可手动换线）";
    } else {
      var jobs = [];
      for (var si = 0; si < SOURCES.length; si++) {
        if (!SOURCES[si].probe) continue;
        (function (idx) {
          var src = SOURCES[idx];
          jobs.push(new Promise(function (resolve) {
            var ctrl = new AbortController();
            active.push(ctrl);
            var timer = setTimeout(function () { try { ctrl.abort(); } catch (e) {} }, PROBE_TIMEOUT);
            var t0 = performance.now();
            function fail() { clearTimeout(timer); resolve(null); }
            function ok(bytes) {
              clearTimeout(timer);
              var dt = Math.max(performance.now() - t0, 1);
              if (bytes.length < 2 || bytes[0] !== 0x50 || bytes[1] !== 0x4B) { resolve(null); return; }
              resolve({ idx: idx, mbps: (bytes.length / 1048576) / (dt / 1000) });
            }
            fetch(src.url, {
              method: "GET",
              headers: { Range: "bytes=0-" + (PROBE_BYTES - 1) },
              cache: "no-store",
              signal: ctrl.signal
            }).then(function (res) {
              if (!res.ok) { fail(); return; }
              if (!res.body || !res.body.getReader) {
                return res.arrayBuffer().then(function (buf) {
                  ok(new Uint8Array(buf).subarray(0, PROBE_BYTES));
                }, fail);
              }
              var reader = res.body.getReader();
              var chunks = [];
              var total = 0;
              function done() {
                var all = new Uint8Array(total);
                var off = 0;
                for (var i = 0; i < chunks.length; i++) { all.set(chunks[i], off); off += chunks[i].length; }
                ok(all);
              }
              function pump() {
                return reader.read().then(function (r) {
                  if (r.done) { done(); return; }
                  chunks.push(r.value);
                  total += r.value.length;
                  if (total >= PROBE_BYTES) {
                    try {
                      var cp = reader.cancel();
                      if (cp && cp.catch) cp.catch(function () {});
                    } catch (e) {}
                    done();
                    return;
                  }
                  return pump();
                }, fail);
              }
              return pump();
            }, fail);
          }));
        })(si);
      }

      Promise.all(jobs).then(function (results) {
        if (finished) return;
        finished = true;
        abortAll();
        if (manual) return; // 用户已手动换线，不覆盖
        var best = null;
        for (var i = 0; i < results.length; i++) {
          var r = results[i];
          if (r && (!best || r.mbps > best.mbps)) best = r;
        }
        if (best) {
          use(best.idx, autoNote(best.idx, best.mbps));
          saveCache(best.idx, best.mbps);
        } else if (line) {
          line.textContent = "下载线路：" + SOURCES[0].name + "（测速未完成，可手动换线）";
        }
      });
    }

    var copyBtn = document.getElementById("apkShaCopy");
    if (copyBtn) {
      var timer = null;
      copyBtn.addEventListener("click", function () {
        var sha = copyBtn.getAttribute("data-sha") || "";
        if (!sha) return;
        function ok() {
          copyBtn.textContent = "已复制完整校验值";
          copyBtn.classList.add("copied");
          if (timer) clearTimeout(timer);
          timer = setTimeout(function () {
            copyBtn.textContent = "复制完整校验值";
            copyBtn.classList.remove("copied");
          }, 2000);
        }
        function fallback() {
          var ta = document.createElement("textarea");
          ta.value = sha;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand("copy"); ok(); } catch (e) {}
          document.body.removeChild(ta);
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(sha).then(ok, fallback);
        } else {
          fallback();
        }
      });
    }
  })();

})();
