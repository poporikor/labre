/* ==========================================================================
   LABRE — 설계자의 밤 (The Architect's Night) hero runtime · lightweight build
   1) desktop-only video layer (>720px, paused when off-screen or hidden)
   2) scroll-driven cobalt light rail with precomputed LUT (zero getPointAtLength
      or scrollHeight reads during scroll) + one-shot section/node arrival flash
      + top nav active location sync
   3) respects prefers-reduced-motion (starts paused; MOTION toggle opts back in)
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var hero = document.querySelector('.hero--night');
  var scene = hero ? hero.querySelector('.night-scene') : null;
  var poster = hero ? hero.querySelector('.night-poster') : null;
  var video = hero ? hero.querySelector('.night-video') : null;
  var person = hero ? hero.querySelector('.night-person') : null;
  var pauseBtn = hero ? hero.querySelector('.hero-pause') : null;
  var header = document.querySelector('header.nav');
  var navLinks = [].slice.call(document.querySelectorAll('#site-menu a[href^="#"]'));
  var svg = document.getElementById('beamSvg');
  var guide = document.getElementById('beamGuide');
  var wide = document.getElementById('beamWide');
  var mid = document.getElementById('beamMid');
  var core = document.getElementById('beamCore');
  var spark = document.getElementById('beamSpark');
  var sparkHalo = document.getElementById('beamSparkHalo');
  var dots = [].slice.call(document.querySelectorAll('.node-dot'));
  var beacon = document.getElementById('beacon');

  if (!hero || !svg) return;

  var prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var desktopVideoMQ = window.matchMedia ? window.matchMedia('(min-width: 721px)') : null;
  var heroInView = true;

  if (prefersReduced) {
    root.classList.add('motion-paused');
    if (pauseBtn) {
      pauseBtn.classList.add('is-paused');
      pauseBtn.setAttribute('aria-pressed', 'true');
    }
  }

  var paused = function () { return root.classList.contains('motion-paused'); };
  var wantsVideo = function () {
    return !!video && !!video.dataset.src && (!desktopVideoMQ || desktopVideoMQ.matches);
  };

  /* ---------- 1. desktop-only video layer (never downloaded <= 720px) ---------- */
  function syncVideo() {
    if (!video) return;
    if (paused() || !heroInView || document.hidden || !wantsVideo()) {
      if (!video.paused) video.pause();
      return;
    }
    if (!video.getAttribute('src')) {
      video.src = video.dataset.src;
      video.load();
    }
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked → poster stays */ });
  }
  if (video) {
    video.addEventListener('playing', function () { video.classList.add('is-playing'); });
    syncVideo();
    document.addEventListener('visibilitychange', syncVideo);
    if (desktopVideoMQ) {
      if (desktopVideoMQ.addEventListener) desktopVideoMQ.addEventListener('change', syncVideo);
      else if (desktopVideoMQ.addListener) desktopVideoMQ.addListener(syncVideo);
    }
    if (window.IntersectionObserver) {
      new IntersectionObserver(function (entries) {
        if (!entries.length) return;
        heroInView = entries[0].isIntersecting;
        syncVideo();
      }, { threshold: 0 }).observe(hero);
    }
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, function once() {
        syncVideo();
        window.removeEventListener(ev, once);
      }, { passive: true });
    });
  }

  /* ---------- 2. cover transform helper (maps 1280×720 blueprint edge) ---------- */
  var IMG_W = 1280, IMG_H = 720;
  var cScale = 1, cOx = 0, cOy = 0;

  function readCover() {
    if (!scene || !poster) return;
    var r = scene.getBoundingClientRect();
    var cs = getComputedStyle(poster);
    var parts = (cs.objectPosition || '50% 50%').split(' ');
    var px = parseFloat(parts[0]) / 100; if (isNaN(px)) px = 0.5;
    var py = parseFloat(parts[1]) / 100; if (isNaN(py)) py = 0.5;
    cScale = Math.max(r.width / IMG_W, r.height / IMG_H);
    cOx = (IMG_W * cScale - r.width) * px;
    cOy = (IMG_H * cScale - r.height) * py;
  }

  /* ---------- 3. scroll-driven cobalt light rail + precomputed LUT ---------- */
  var HERO_PTS = (function () {
    var P = [[742, 600], [706, 654], [624, 698], [500, 720]], out = [];
    for (var i = 0; i <= 14; i++) {
      var t = i / 14, u = 1 - t;
      var x = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
      var y = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
      out.push([x, y]);
    }
    return out;
  })();

  var flashedEls = new Set();
  var beam = {
    len: 0, p0: 0, nodes: [], beaconLen: 0, beaconY: 0, railX: 0,
    docH: 0, vh: 0, maxScroll: 1, heroBottom: 0, heroH: 0,
    firstY: 0, lastY: 0, lut: [], sections: []
  };
  var lastActiveId = null;
  var lastScrolled = null;
  var lastBeaconLit = false;
  var lastOnPaper = false;
  var projGradIds = ['beamGuideGrad', 'beamMidGrad', 'beamCoreGrad'];

  function updateBeamGradients(docH, projTop, projBottom) {
    var h = Math.max(1, docH);
    var t = clamp(projTop / h, 0, 1);
    var b = clamp(projBottom / h, 0, 1);
    var tStr = t.toFixed(5);
    var bStr = b.toFixed(5);
    var specs = {
      beamGuideGrad: ['rgba(59,130,246,.16)', 'rgba(30,79,163,.30)'],
      beamMidGrad: ['#3B82F6', '#1e4fa3'],
      beamCoreGrad: ['#B8D7FF', '#1d4ed8']
    };
    var NS = 'http://www.w3.org/2000/svg';
    for (var g = 0; g < projGradIds.length; g++) {
      var id = projGradIds[g];
      var grad = document.getElementById(id);
      if (!grad) continue;
      grad.setAttribute('y1', '0');
      grad.setAttribute('y2', String(h));
      var cols = specs[id];
      var stops = [
        ['0', cols[0]],
        [tStr, cols[0]],
        [tStr, cols[1]],
        [bStr, cols[1]],
        [bStr, cols[0]],
        ['1', cols[0]]
      ];
      while (grad.firstChild) grad.removeChild(grad.firstChild);
      for (var k = 0; k < stops.length; k++) {
        var st = document.createElementNS(NS, 'stop');
        st.setAttribute('offset', stops[k][0]);
        st.setAttribute('stop-color', stops[k][1]);
        grad.appendChild(st);
      }
    }
  }

  function docTop(el) {
    var y = 0;
    while (el) { y += el.offsetTop; el = el.offsetParent; }
    return y;
  }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  function clipSeg(x0, y0, x1, y1, xmax, ymax) {
    var dx = x1 - x0, dy = y1 - y0, t0 = 0, t1 = 1;
    var p = [-dx, dx, -dy, dy];
    var q = [x0, xmax - x0, y0, ymax - y0];
    for (var i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return null; }
      else {
        var r = q[i] / p[i];
        if (p[i] < 0) { if (r > t1) return null; if (r > t0) t0 = r; }
        else { if (r < t0) return null; if (r < t1) t1 = r; }
      }
    }
    return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
  }

  function measureRail() {
    var vw = document.documentElement.clientWidth;
    var narrow = vw <= 660;
    var proj = document.querySelector('#projects .wrap');
    var wrapLeft = proj ? proj.getBoundingClientRect().left : (narrow ? 34 : 24);
    var railX = Math.max(narrow ? 12 : 14, wrapLeft - (narrow ? 22 : 32));
    return { vw: vw, wrapLeft: wrapLeft, railX: railX, narrow: narrow };
  }

  function placeOffsets(railX) {
    var projWrap = document.querySelector('#projects .wrap');
    var secDotEl = document.querySelector('.node-dot.section-dot');
    var secDotW = secDotEl ? secDotEl.offsetWidth : 12;
    if (projWrap) {
      var projLeft = projWrap.getBoundingClientRect().left;
      var railGap = Math.max(0, projLeft - railX);
      root.style.setProperty('--node-off', Math.round(railX - projLeft - secDotW / 2) + 'px');
      root.style.setProperty('--sec-node-off', Math.round(railX - projLeft - secDotW / 2) + 'px');
      root.style.setProperty('--bp-leader-w', Math.round(railGap) + 'px');
    }
    var cWrap = document.querySelector('#contact .wrap');
    var beaconW = beacon ? beacon.offsetWidth : 14;
    if (cWrap) root.style.setProperty('--beacon-off', Math.round(railX - cWrap.getBoundingClientRect().left - beaconW / 2) + 'px');
  }

  function triggerFlashOnce(el) {
    if (!el || flashedEls.has(el)) return;
    flashedEls.add(el);
    if (paused()) return;
    el.classList.add('is-flash');
    el.addEventListener('animationend', function onEnd() {
      el.classList.remove('is-flash');
      el.removeEventListener('animationend', onEnd);
    });
  }

  function buildBeam() {
    readCover();
    var mm = measureRail();
    var railX = mm.railX, vw = mm.vw;
    placeOffsets(railX);

    var sy = window.pageYOffset || document.documentElement.scrollTop || 0;
    var sr = scene.getBoundingClientRect();
    var rect = { l: sr.left + window.pageXOffset, t: sr.top + sy, w: sr.width, h: sr.height };
    var heroTop = docTop(hero);
    var heroBottom = heroTop + hero.offsetHeight;
    /* reset svg bounds before measuring so a taller previous viewport never inflates docH */
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    var docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;

    var pts = [];
    for (var i = 0; i < HERO_PTS.length; i++) {
      var PX = rect.l + HERO_PTS[i][0] * cScale - cOx;
      var PY = rect.t + HERO_PTS[i][1] * cScale - cOy;
      if (i === 0) {
        if (PX >= rect.l && PX <= rect.l + rect.w && PY >= rect.t && PY <= rect.t + rect.h) pts.push([PX, PY]);
        continue;
      }
      var aX = rect.l + HERO_PTS[i - 1][0] * cScale - cOx;
      var aY = rect.t + HERO_PTS[i - 1][1] * cScale - cOy;
      var c = clipSeg(aX - rect.l, aY - rect.t, PX - rect.l, PY - rect.t, rect.w, rect.h);
      if (!c) continue;
      var p0x = rect.l + c[0], p0y = rect.t + c[1], p1x = rect.l + c[2], p1y = rect.t + c[3];
      if (!pts.length) pts.push([p0x, p0y]);
      var lastP = pts[pts.length - 1];
      if (Math.abs(p1x - lastP[0]) + Math.abs(p1y - lastP[1]) > 0.5) pts.push([p1x, p1y]);
    }

    var dParts = [];
    if (pts.length >= 2) {
      dParts.push('M' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1));
      for (var k = 1; k < pts.length; k++) dParts.push('L' + pts[k][0].toFixed(1) + ' ' + pts[k][1].toFixed(1));
    } else {
      var fx = rect.l + rect.w * 0.56, fy = rect.t + rect.h * 0.84;
      dParts.push('M' + fx.toFixed(1) + ' ' + fy.toFixed(1));
      pts.push([fx, fy]);
    }

    var last = pts[pts.length - 1];
    var xl = last[0], yl = last[1];
    var railStartY = heroBottom + 30;
    var span = Math.max(120, Math.abs(xl - railX) * 0.5);
    var narrow = vw <= 660;
    var c1x = narrow ? xl - 26 : xl - span * 0.55;
    var c1y = narrow ? yl + 8 : Math.min(heroBottom + 26, Math.max(yl + 48, yl + 90));
    var c2x = narrow ? railX : railX + span * 0.55;
    var c2y = narrow ? yl + 110 : railStartY;
    dParts.push('C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + railX.toFixed(1) + ' ' + railStartY.toFixed(1));

    var beaconY = docTop(beacon) + beacon.offsetHeight / 2;
    dParts.push('L' + railX.toFixed(1) + ' ' + beaconY.toFixed(1));

    var d = dParts.join(' ');
    beam.d = d;
    guide.setAttribute('d', d);
    wide.setAttribute('d', d);
    mid.setAttribute('d', d);
    core.setAttribute('d', d);

    var L = core.getTotalLength();
    beam.len = L;
    beam.vw = vw;
    beam.railX = railX;
    beam.heroH = sr.height;
    beam.heroBottom = heroBottom;
    beam.docH = docH;
    beam.vh = vh;
    beam.maxScroll = Math.max(1, docH - vh);

    /* precompute LUT once so scroll never calls getPointAtLength */
    var lut = [];
    var SAMPLES = 128;
    for (var s = 0; s <= SAMPLES; s++) {
      var sLen = L * s / SAMPLES;
      var sp = core.getPointAtLength(sLen);
      lut.push({ len: sLen, x: sp.x, y: sp.y });
    }
    beam.lut = lut;
    beam.firstY = lut[0].y;
    beam.lastY = lut[lut.length - 1].y;

    var arr = L + ' ' + L;
    guide.style.strokeDasharray = 'none';
    wide.style.strokeDasharray = arr; wide.style.strokeDashoffset = L;
    mid.style.strokeDasharray = arr; mid.style.strokeDashoffset = L;
    core.style.strokeDasharray = arr; core.style.strokeDashoffset = L;

    function lenAtFromLut(x, y) {
      var best = 0, bd = Infinity;
      for (var j = 0; j < lut.length; j++) {
        var dx = lut[j].x - x, dy = lut[j].y - y, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = lut[j].len; }
      }
      return best;
    }

    beam.p0 = lenAtFromLut(railX, railStartY) / (L || 1);
    beam.nodes = dots.map(function (el) {
      var cy = docTop(el) + el.offsetHeight / 2;
      return { el: el, x: railX, y: cy, len: lenAtFromLut(railX, cy), lit: el.classList.contains('lit') };
    });
    beam.beaconLen = lenAtFromLut(railX, beaconY);
    beam.beaconY = beaconY;

    beam.sections = ['about', 'projects', 'contact'].map(function (id) {
      var secEl = document.getElementById(id);
      return secEl ? { id: id, top: docTop(secEl) } : null;
    }).filter(Boolean);

    var projEl = document.getElementById('projects');
    if (projEl) {
      beam.projTop = docTop(projEl);
      beam.projBottom = beam.projTop + projEl.offsetHeight;
      updateBeamGradients(docH, beam.projTop, beam.projBottom);
    } else {
      beam.projTop = -1;
      beam.projBottom = -1;
    }

    svg.setAttribute('width', vw);
    svg.setAttribute('height', docH);
    svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + docH);

    apply();
  }

  /* interpolate length at Y purely from cached LUT (zero DOM/SVG reads) */
  function sampleByY(targetY) {
    var lut = beam.lut;
    var n = lut.length;
    if (!n) return { len: 0, x: 0, y: targetY };
    if (targetY <= lut[0].y) return lut[0];
    if (targetY >= lut[n - 1].y) return lut[n - 1];
    var lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      var m = (lo + hi) >> 1;
      if (lut[m].y <= targetY) lo = m; else hi = m;
    }
    var a = lut[lo], b = lut[hi];
    var dy = b.y - a.y;
    var t = dy > 0.001 ? clamp((targetY - a.y) / dy, 0, 1) : 0;
    return {
      len: a.len + (b.len - a.len) * t,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t
    };
  }

  function sampleByLen(targetLen) {
    var lut = beam.lut;
    var n = lut.length;
    if (!n) return { len: 0, x: 0, y: 0 };
    if (targetLen <= lut[0].len) return lut[0];
    if (targetLen >= lut[n - 1].len) return lut[n - 1];
    var lo = 0, hi = n - 1;
    while (lo + 1 < hi) {
      var m = (lo + hi) >> 1;
      if (lut[m].len <= targetLen) lo = m; else hi = m;
    }
    var a = lut[lo], b = lut[hi];
    var dl = b.len - a.len;
    var t = dl > 0.001 ? clamp((targetLen - a.len) / dl, 0, 1) : 0;
    return {
      len: targetLen,
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t
    };
  }

  function updateNav(y, vh) {
    if (!navLinks.length || !beam.sections.length) return;
    var probe = y + vh * 0.35;
    var activeId = null;
    for (var i = 0; i < beam.sections.length; i++) {
      if (probe >= beam.sections[i].top) activeId = beam.sections[i].id;
    }
    if (activeId === lastActiveId) return;
    lastActiveId = activeId;
    for (var j = 0; j < navLinks.length; j++) {
      var link = navLinks[j];
      var match = activeId && link.getAttribute('href') === '#' + activeId;
      link.classList.toggle('is-active', !!match);
      if (match) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function applyParallax(y) {
    if (!person || !heroInView) return;
    var narrow = beam.vw ? beam.vw <= 720 : ((window.innerWidth || 0) <= 720);
    var f = narrow ? 0.08 : 0.15;
    var ty = -(y * f);
    var sc = 1 + y * (narrow ? 0.00004 : 0.00007);
    if (sc > 1.12) sc = 1.12;
    person.style.setProperty('--person-y', ty.toFixed(2) + 'px');
    person.style.setProperty('--person-s', sc.toFixed(4));
    window.__nightPerson = { y: +ty.toFixed(2), s: +sc.toFixed(4), scroll: y };
  }

  var ticking = false;
  function apply() {
    ticking = false;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var isScrolled = y > 40;
    if (header && isScrolled !== lastScrolled) {
      lastScrolled = isScrolled;
      header.classList.toggle('is-scrolled', isScrolled);
    }

    var vh = beam.vh || window.innerHeight || 0;
    var maxScroll = beam.maxScroll || 1;
    var q = clamp(y / maxScroll, 0, 1);
    var L = beam.len || 1;

    updateNav(y, vh);

    var tipCenter = y + vh * 0.50;
    var tipY = Math.max(beam.firstY + 45, tipCenter);
    var sPt = q >= 0.998 ? sampleByLen(L) : sampleByY(tipY);
    var drawn = clamp(sPt.len, Math.min(14, L), L);
    var pt = drawn === sPt.len ? sPt : sampleByLen(drawn);
    var p = drawn / L;

    applyParallax(y);

    var off = L - drawn;
    wide.style.strokeDashoffset = off;
    mid.style.strokeDashoffset = off;
    core.style.strokeDashoffset = off;

    spark.setAttribute('cx', pt.x.toFixed(2)); spark.setAttribute('cy', pt.y.toFixed(2));
    sparkHalo.setAttribute('cx', pt.x.toFixed(2)); sparkHalo.setAttribute('cy', pt.y.toFixed(2));
    var onPaper = beam.projTop >= 0 && pt.y >= beam.projTop && pt.y <= beam.projBottom;
    if (onPaper !== lastOnPaper) {
      lastOnPaper = onPaper;
      spark.classList.toggle('on-paper', onPaper);
      sparkHalo.classList.toggle('on-paper', onPaper);
    }

    var lit = [];
    for (var i = 0; i < beam.nodes.length; i++) {
      var n = beam.nodes[i];
      var on = drawn >= n.len - 0.5;
      if (on !== n.lit) {
        n.lit = on;
        n.el.classList.toggle('lit', on);
        if (on) triggerFlashOnce(n.el);
      }
      lit.push(on);
    }
    var bOn = drawn >= beam.beaconLen - 0.5;
    if (beacon && bOn !== lastBeaconLit) {
      lastBeaconLit = bOn;
      beacon.classList.toggle('lit', bOn);
      if (bOn) triggerFlashOnce(beacon);
    }

    window.__nightBeam = {
      p: p, p0: beam.p0, q: q, len: L, railX: beam.railX, heroH: beam.heroH, heroBottom: beam.heroBottom, docH: beam.docH,
      vh: vh, tipY: tipY, tipCenter: tipCenter, startY: beam.firstY, firstY: beam.firstY, lastY: beam.lastY,
      sparkX: pt.x, sparkY: pt.y, drawn: drawn, activeSection: lastActiveId,
      nodes: beam.nodes.map(function (n) { return { x: n.x, y: n.y, len: n.len, sec: n.el.getAttribute('data-section') || null }; }),
      beaconY: beam.beaconY, beaconLen: beam.beaconLen,
      lit: lit, beaconLit: bOn, scroll: y, maxScroll: maxScroll
    };
  }

  function onScroll() {
    if (!ticking) { ticking = true; window.requestAnimationFrame(apply); }
  }

  var rT = null;
  function scheduleBuild() {
    if (rT) clearTimeout(rT);
    rT = setTimeout(function () { rT = null; buildBeam(); }, 120);
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', scheduleBuild);
  window.addEventListener('load', scheduleBuild);
  window.addEventListener('labre-lang', scheduleBuild);
  var showcase = document.querySelector('.project-showcase');
  if (showcase) {
    showcase.addEventListener('toggle', scheduleBuild, true);
    if (window.ResizeObserver) new ResizeObserver(scheduleBuild).observe(showcase);
  }
  if (poster && !poster.complete) poster.addEventListener('load', scheduleBuild);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleBuild);
  if (window.ResizeObserver && hero) { try { new ResizeObserver(scheduleBuild).observe(hero); } catch (e) { /* noop */ } }

  buildBeam();
  setTimeout(buildBeam, 400);
  setTimeout(buildBeam, 1500);

  /* ---------- 4. manual MOTION toggle ---------- */
  var LABELS = {
    ko: { pause: '배경 모션 일시정지', play: '배경 모션 재생', on: 'MOTION', off: 'PAUSED' },
    en: { pause: 'Pause background motion', play: 'Resume background motion', on: 'MOTION', off: 'PAUSED' },
    ja: { pause: '背景モーションを一時停止', play: '背景モーションを再生', on: 'MOTION', off: 'PAUSED' },
    fil: { pause: 'I-pause ang background motion', play: 'I-play muli ang background motion', on: 'MOTION', off: 'PAUSED' },
    vi: { pause: 'Tạm dừng chuyển động nền', play: 'Tiếp tục chuyển động nền', on: 'MOTION', off: 'PAUSED' }
  };
  function updatePauseLabel() {
    if (!pauseBtn) return;
    var lang = document.documentElement.lang || 'ko';
    var l = LABELS[lang] || LABELS.ko;
    var isPaused = paused();
    pauseBtn.setAttribute('aria-label', isPaused ? l.play : l.pause);
    pauseBtn.setAttribute('title', isPaused ? l.play : l.pause);
    var em = pauseBtn.querySelector('em');
    if (em) em.textContent = isPaused ? l.off : l.on;
  }
  if (pauseBtn) {
    pauseBtn.addEventListener('click', function () {
      var isPaused = root.classList.toggle('motion-paused');
      pauseBtn.classList.toggle('is-paused', isPaused);
      pauseBtn.setAttribute('aria-pressed', String(isPaused));
      syncVideo();
      updatePauseLabel();
    });
    window.addEventListener('labre-lang', updatePauseLabel);
    updatePauseLabel();
  }
})();
