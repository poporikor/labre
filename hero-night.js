/* ==========================================================================
   LABRE — 설계자의 밤 (The Architect's Night) hero runtime · lightweight build
   1) desktop-only video layer (>720px, paused when off-screen or hidden)
   2) scroll-driven cobalt light rail: blueprint desk edge → 01–06 nodes → beacon
      (no blur filters, no dust DOM, no canvas overlay, no idle rAF loops)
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
  var svg = document.getElementById('beamSvg');
  var guide = document.getElementById('beamGuide');
  var wide = document.getElementById('beamWide');
  var mid = document.getElementById('beamMid');
  var core = document.getElementById('beamCore');
  var spark = document.getElementById('beamSpark');
  var sparkHalo = document.getElementById('beamSparkHalo');
  var dots = [].slice.call(document.querySelectorAll('#projects .node-dot'));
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

  /* ---------- 3. scroll-driven cobalt light rail ---------- */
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
  var beam = { len: 0, p0: 0, nodes: [], beaconLen: 0, beaconY: 0, railX: 0, docH: 0, heroBottom: 0, heroH: 0, firstY: 0, lastY: 0 };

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
    var dotEl = dots[0];
    var dotW = dotEl ? dotEl.offsetWidth : 10;
    if (projWrap) root.style.setProperty('--node-off', Math.round(railX - projWrap.getBoundingClientRect().left - dotW / 2) + 'px');
    var cWrap = document.querySelector('#contact .wrap');
    var beaconW = beacon ? beacon.offsetWidth : 14;
    if (cWrap) root.style.setProperty('--beacon-off', Math.round(railX - cWrap.getBoundingClientRect().left - beaconW / 2) + 'px');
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
    beam.firstY = core.getPointAtLength(0).y;
    beam.lastY = core.getPointAtLength(L).y;
    beam.railX = railX;
    beam.heroH = sr.height;
    beam.heroBottom = heroBottom;
    beam.docH = docH;

    var arr = L + ' ' + L;
    guide.style.strokeDasharray = 'none';
    wide.style.strokeDasharray = arr; wide.style.strokeDashoffset = L;
    mid.style.strokeDasharray = arr; mid.style.strokeDashoffset = L;
    core.style.strokeDasharray = arr; core.style.strokeDashoffset = L;

    function lenAt(x, y) {
      var best = 0, bd = Infinity, N = 1400;
      for (var i = 0; i <= N; i++) {
        var pt = core.getPointAtLength(L * i / N);
        var dx = pt.x - x, dy = pt.y - y, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = i / N; }
      }
      return best * L;
    }
    beam.p0 = lenAt(railX, railStartY) / (L || 1);
    beam.nodes = dots.map(function (el) {
      var cy = docTop(el) + el.offsetHeight / 2;
      return { el: el, x: railX, y: cy, len: lenAt(railX, cy) };
    });
    beam.beaconLen = lenAt(railX, beaconY);
    beam.beaconY = beaconY;

    svg.setAttribute('width', vw);
    svg.setAttribute('height', docH);
    svg.setAttribute('viewBox', '0 0 ' + vw + ' ' + docH);

    apply();
  }

  function lenAtY(targetY) {
    var L = beam.len || 0;
    if (!L) return 0;
    if (targetY <= beam.firstY) return 0;
    if (targetY >= beam.lastY) return L;
    var lo = 0, hi = L;
    for (var i = 0; i < 26; i++) {
      var m = (lo + hi) / 2;
      if (core.getPointAtLength(m).y <= targetY) lo = m; else hi = m;
    }
    return lo;
  }

  function applyParallax(y) {
    if (!person || !heroInView) return;
    var narrow = (window.innerWidth || document.documentElement.clientWidth) <= 720;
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
    if (header) header.classList.toggle('is-scrolled', y > 40);
    var docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
    var vh = window.innerHeight || document.documentElement.clientHeight || 0;
    var maxScroll = Math.max(1, docH - vh);
    var q = clamp(y / maxScroll, 0, 1);
    var L = beam.len || 1;

    var tipCenter = y + vh * 0.50;
    var tipY = Math.max(beam.firstY + 45, tipCenter);
    var drawn = lenAtY(tipY);
    if (q >= 0.998) drawn = L;
    drawn = clamp(drawn, Math.min(14, L), L);
    var p = drawn / L;

    applyParallax(y);

    var off = L - drawn;
    wide.style.strokeDashoffset = off;
    mid.style.strokeDashoffset = off;
    core.style.strokeDashoffset = off;

    var pt = core.getPointAtLength(L * p);
    spark.setAttribute('cx', pt.x.toFixed(2)); spark.setAttribute('cy', pt.y.toFixed(2));
    sparkHalo.setAttribute('cx', pt.x.toFixed(2)); sparkHalo.setAttribute('cy', pt.y.toFixed(2));

    var lit = [];
    for (var i = 0; i < beam.nodes.length; i++) {
      var n = beam.nodes[i];
      var on = p * L >= n.len - 0.5;
      n.el.classList.toggle('lit', on);
      lit.push(on);
    }
    var bOn = p * L >= beam.beaconLen - 0.5;
    if (beacon) beacon.classList.toggle('lit', bOn);

    window.__nightBeam = {
      p: p, p0: beam.p0, q: q, len: L, railX: beam.railX, heroH: beam.heroH, heroBottom: beam.heroBottom, docH: docH,
      vh: vh, tipY: tipY, tipCenter: tipCenter, startY: beam.firstY, firstY: beam.firstY, lastY: beam.lastY,
      sparkX: pt.x, sparkY: pt.y, drawn: drawn,
      nodes: beam.nodes.map(function (n) { return { x: n.x, y: n.y, len: n.len }; }),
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
