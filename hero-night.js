/* ==========================================================================
   LABRE — 설계자의 밤 (The Architect's Night) hero runtime · 2026-12-24
   1) video layer (16 s ping-pong loop) + ambient canvas cobalt light + dust
   2) scroll-driven cobalt light rail: blueprint desk edge → 01–05 nodes → beacon
   3) flowing comet pulse (alive at scroll 0) + manual MOTION toggle
   Everything runs regardless of prefers-reduced-motion; the toggle pauses it.
   ========================================================================== */
(function () {
  'use strict';

  var root = document.documentElement;
  var hero = document.querySelector('.hero--night');
  var scene = hero ? hero.querySelector('.night-scene') : null;
  var poster = hero ? hero.querySelector('.night-poster') : null;
  var video = hero ? hero.querySelector('.night-video') : null;
  var canvas = hero ? hero.querySelector('.night-canvas') : null;
  var dustBox = hero ? hero.querySelector('.night-dust') : null;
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
  var flowHalo = document.getElementById('beamFlowHalo');
  var flowMid = document.getElementById('beamFlowMid');
  var flowCore = document.getElementById('beamFlowCore');
  var beamMask = document.getElementById('beamMask');
  var beamMaskPath = document.getElementById('beamMaskPath');
  var dots = [].slice.call(document.querySelectorAll('#projects .node-dot'));
  var beacon = document.getElementById('beacon');

  if (!hero || !svg) return;

  var prefersReduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (prefersReduced) {
    root.classList.add('motion-paused');
    if (pauseBtn) {
      pauseBtn.classList.add('is-paused');
      pauseBtn.setAttribute('aria-pressed', 'true');
    }
    if (video) {
      video.autoplay = false;
      video.pause();
    }
  }

  var paused = function () { return root.classList.contains('motion-paused'); };
  var nowMs = function () { return (window.performance && performance.now) ? performance.now() : Date.now(); };

  /* ---------- 1. video layer ---------- */
  function tryPlayVideo() {
    if (!video || paused()) return;
    var p = video.play();
    if (p && p.catch) p.catch(function () { /* autoplay blocked → poster stays */ });
  }
  if (video) {
    video.addEventListener('playing', function () { video.classList.add('is-playing'); });
    video.addEventListener('pause', function () { if (paused()) return; });
    tryPlayVideo();
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && !paused()) tryPlayVideo();
    });
    ['pointerdown', 'keydown', 'touchstart'].forEach(function (ev) {
      window.addEventListener(ev, function once() {
        if (!paused()) tryPlayVideo();
        window.removeEventListener(ev, once);
      }, { passive: true });
    });
  }

  /* ---------- 2. drifting dust motes ---------- */
  if (dustBox) {
    for (var di = 0; di < 18; di++) {
      var e = document.createElement('i');
      var x = 24 + Math.random() * 64;
      var y = 16 + Math.random() * 76;
      e.style.left = x.toFixed(2) + '%';
      e.style.top = y.toFixed(2) + '%';
      e.style.setProperty('--d', (12 + Math.random() * 12).toFixed(1) + 's');
      e.style.setProperty('--dl', (-Math.random() * 22).toFixed(1) + 's');
      e.style.setProperty('--dx', Math.round((Math.random() * 2 - 1) * 26) + 'px');
      e.style.setProperty('--dy', (120 + Math.random() * 200).toFixed(0) + 'px');
      e.style.setProperty('--o', (0.3 + Math.random() * 0.55).toFixed(2));
      var sz = (2 + Math.random() * 2).toFixed(1);
      e.style.width = sz + 'px';
      e.style.height = sz + 'px';
      if (di % 5 === 0) e.style.background = '#7fb6ff';
      dustBox.appendChild(e);
    }
  }

  /* ---------- 3. canvas cobalt hologram: rising light shafts, motes, glow pulse ---------- */
  /* zone in hero-image coordinates (1280×720): the glowing wireframe column */
  var IMG_W = 1280, IMG_H = 720;
  var ZONE = { x0: 470, x1: 870, y0: 120, y1: 640 };
  var cctx = canvas ? canvas.getContext('2d') : null;
  var cw = 0, ch = 0, cScale = 1, cOx = 0, cOy = 0;
  var motes = [];
  (function seedMotes() {
    var s = 7;
    function rnd() { s = (s * 9301 + 49297) % 233280; return s / 233280; }
    for (var i = 0; i < 30; i++) {
      motes.push({
        x: ZONE.x0 + rnd() * (ZONE.x1 - ZONE.x0),
        y: ZONE.y0 + rnd() * (ZONE.y1 - ZONE.y0),
        r: 1.5 + rnd() * 2.4,
        sp: 26 + rnd() * 52,           // px / s upward (image space)
        ph: rnd() * Math.PI * 2,
        am: 0.25 + rnd() * 0.5
      });
    }
  })();

  function readCover() {
    if (!scene || !poster) return;
    var r = scene.getBoundingClientRect();
    var cs = getComputedStyle(poster);
    var parts = (cs.objectPosition || '50% 50%').split(' ');
    var px = parseFloat(parts[0]) / 100; if (isNaN(px)) px = 0.5;
    var py = parseFloat(parts[1]) / 100; if (isNaN(py)) py = 0.5;
    var s = Math.max(r.width / IMG_W, r.height / IMG_H);
    cScale = s;
    cOx = (IMG_W * s - r.width) * px;
    cOy = (IMG_H * s - r.height) * py;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cw = r.width; ch = r.height;
    if (canvas) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
      if (cctx) cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  function drawHolo(t) {
    if (!cctx || paused() || !cw) return;
    cctx.clearRect(0, 0, cw, ch);
    cctx.globalCompositeOperation = 'lighter';
    function X(ix) { return ix * cScale - cOx; }
    function Y(iy) { return iy * cScale - cOy; }

    /* blueprint glow pulse on the desk */
    var bx = X(640), by = Y(548);
    var pulse = 0.5 + 0.5 * Math.sin(t * 0.9);
    var g0 = cctx.createRadialGradient(bx, by, 4, bx, by, 300 * cScale);
    g0.addColorStop(0, 'rgba(120,180,255,' + (0.16 + 0.14 * pulse).toFixed(3) + ')');
    g0.addColorStop(0.45, 'rgba(59,130,246,' + (0.08 + 0.07 * pulse).toFixed(3) + ')');
    g0.addColorStop(1, 'rgba(59,130,246,0)');
    cctx.fillStyle = g0;
    cctx.fillRect(bx - 320 * cScale, by - 320 * cScale, 640 * cScale, 640 * cScale);

    /* rising light shafts from the blueprint */
    var shafts = 7;
    for (var k = 0; k < shafts; k++) {
      var ix = 500 + k * 54 + Math.sin(t * 0.32 + k * 1.9) * 14;
      var sway = Math.sin(t * 0.45 + k * 1.3) * 16;
      var xb = X(ix), xb2 = X(ix + 26);
      var yTop = Y(96), yBot = Y(604);
      var lg = cctx.createLinearGradient(0, yBot, 0, yTop);
      var a = 0.035 + 0.045 * (0.5 + 0.5 * Math.sin(t * 0.7 + k * 1.7));
      lg.addColorStop(0, 'rgba(96,165,250,' + (a * 1.5).toFixed(3) + ')');
      lg.addColorStop(0.55, 'rgba(59,130,246,' + a.toFixed(3) + ')');
      lg.addColorStop(1, 'rgba(59,130,246,0)');
      cctx.fillStyle = lg;
      cctx.beginPath();
      cctx.moveTo(xb, yBot);
      cctx.lineTo(xb2, yBot);
      cctx.lineTo(xb2 + sway * cScale, yTop);
      cctx.lineTo(xb + sway * cScale, yTop);
      cctx.closePath();
      cctx.fill();
    }

    /* rising cobalt motes inside the wireframe zone */
    var span = ZONE.y1 - ZONE.y0;
    for (var i = 0; i < motes.length; i++) {
      var m = motes[i];
      var yy = m.y - ((t * m.sp + m.ph * 40) % span);
      if (yy < ZONE.y0) yy += span;
      var xx = m.x + Math.sin(t * 0.8 + m.ph) * 12;
      var tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 1.7 + m.ph * 2.1));
      var px = X(xx), py = Y(yy);
      var rr = m.r * (0.8 + 0.5 * tw);
      var mg = cctx.createRadialGradient(px, py, 0, px, py, rr * 4.5);
      mg.addColorStop(0, 'rgba(214,233,255,' + (m.am * tw).toFixed(3) + ')');
      mg.addColorStop(0.35, 'rgba(96,165,250,' + (m.am * tw * 0.55).toFixed(3) + ')');
      mg.addColorStop(1, 'rgba(59,130,246,0)');
      cctx.fillStyle = mg;
      cctx.beginPath();
      cctx.arc(px, py, rr * 4.5, 0, Math.PI * 2);
      cctx.fill();
    }
    cctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- 4. scroll-driven cobalt light rail ---------- */
  /* hero anchor polyline in hero-image coordinates (1280×720): starts at the front edge of the
     glowing blueprint roll on the drafting desk, flows off the desk edge down to the bottom */
  var HERO_PTS = (function () {
    /* smooth cubic from the blueprint roll front edge (742,600) down-left off the frame bottom (500,720) */
    var P = [[742, 600], [706, 654], [624, 698], [500, 720]], out = [];
    for (var i = 0; i <= 14; i++) {
      var t = i / 14, u = 1 - t;
      var x = u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0];
      var y = u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1];
      out.push([x, y]);
    }
    return out;
  })();
  var FLOW = { period: 276, speed: 190, core: 58, mid: 104, halo: 152 };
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

    /* 1) hero segment: map the blueprint-edge polyline into page coords and clip to the scene box */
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

    /* 2) sweep out from the desk edge down-left into the left rail below the hero */
    var last = pts[pts.length - 1];
    var xl = last[0], yl = last[1];
    var railStartY = heroBottom + 30;
    var span = Math.max(120, Math.abs(xl - railX) * 0.5);
    var narrow = vw <= 660;
    var c1x = narrow ? xl - 26 : xl - span * 0.55;
    var c1y = narrow ? yl + 8 : Math.min(heroBottom + 26, Math.max(yl + 48, yl + 90));
    var c2x = narrow ? railX : railX + span * 0.55;
    var c2y = narrow ? yl + 110 : railStartY;
    /* curve hugs the left margin on phones; sweeps wide on desktop */
    dParts.push('C' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ' ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ' ' + railX.toFixed(1) + ' ' + railStartY.toFixed(1));

    /* 3) straight down the rail to the footer beacon */
    var beaconY = docTop(beacon) + beacon.offsetHeight / 2;
    dParts.push('L' + railX.toFixed(1) + ' ' + beaconY.toFixed(1));

    var d = dParts.join(' ');
    beam.d = d;
    guide.setAttribute('d', d);
    wide.setAttribute('d', d);
    mid.setAttribute('d', d);
    core.setAttribute('d', d);
    flowCore.setAttribute('d', d); flowMid.setAttribute('d', d); flowHalo.setAttribute('d', d);
    beamMaskPath.setAttribute('d', d);
    beamMask.setAttribute('x', 0); beamMask.setAttribute('y', 0);
    beamMask.setAttribute('width', vw); beamMask.setAttribute('height', docH);
    flowCore.style.strokeDasharray = FLOW.core + ' ' + (FLOW.period - FLOW.core);
    flowMid.style.strokeDasharray = FLOW.mid + ' ' + (FLOW.period - FLOW.mid);
    flowHalo.style.strokeDasharray = FLOW.halo + ' ' + (FLOW.period - FLOW.halo);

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

  /* path length whose page-Y is the given Y (the rail path only goes downward in Y) */
  function lenAtY(targetY) {
    var L = beam.len || 0;
    if (!L) return 0;
    if (targetY <= beam.firstY) return 0;
    if (targetY >= beam.lastY) return L;
    var lo = 0, hi = L;
    for (var i = 0; i < 26; i++) {
      var mid = (lo + hi) / 2;
      if (core.getPointAtLength(mid).y <= targetY) lo = mid; else hi = mid;
    }
    return lo;
  }

  /* foreground back-view figure: faster parallax layer (scene 1.0 → figure 1.0 + 0.15 desktop / 0.08 mobile) + tiny scale */
  function applyParallax(y) {
    if (!person) return;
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

    /* length clamp: the light beam tip sits at the vertical centre (50%) of the viewport that is visible
       right now. At scroll 0 the blueprint-roll start (firstY) can lie below that centre, so keep at least
       a 45px active spark segment from the start; unread page below stays dark until scrolled. */
    var tipCenter = y + vh * 0.50;
    var tipY = Math.max(beam.firstY + 45, tipCenter);
    var drawn = lenAtY(tipY);
    if (q >= 0.998) drawn = L;                       /* very last screen → footer beacon = 100 % */
    drawn = clamp(drawn, Math.min(14, L), L);
    var p = drawn / L;

    applyParallax(y);

    var off = L - drawn;
    wide.style.strokeDashoffset = off;
    mid.style.strokeDashoffset = off;
    core.style.strokeDashoffset = off;
    beamMaskPath.style.strokeDasharray = drawn.toFixed(1) + ' ' + (L + 500).toFixed(1);
    beamMaskPath.style.strokeDashoffset = '0';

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

  /* ---------- 5. animation loops ---------- */
  var flowStart = nowMs();
  function flowTick(now) {
    var t = ((now || nowMs()) - flowStart) / 1000;
    if (!paused()) {
      var dist = t * FLOW.speed + Math.sin(t * 0.8) * 12;
      var off = -((dist % FLOW.period + FLOW.period) % FLOW.period);
      var o = off.toFixed(2) + 'px';
      flowCore.style.strokeDashoffset = o;
      flowMid.style.strokeDashoffset = o;
      flowHalo.style.strokeDashoffset = o;
      window.__nightFlowT = t;
    }
    window.requestAnimationFrame(flowTick);
  }
  window.requestAnimationFrame(flowTick);

  function holoTick(now) {
    if (!paused()) drawHolo(((now || nowMs()) - flowStart) / 1000);
    window.requestAnimationFrame(holoTick);
  }
  window.requestAnimationFrame(holoTick);

  /* ---------- 6. manual MOTION toggle ---------- */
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
      if (video) {
        if (isPaused) video.pause();
        else tryPlayVideo();
      }
      updatePauseLabel();
    });
    window.addEventListener('labre-lang', updatePauseLabel);
    updatePauseLabel();
  }
})();
