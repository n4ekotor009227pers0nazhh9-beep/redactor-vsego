/* ===== БАЗОВЫЕ ПРОВЕРКИ ===== */
function addPoint(gx, gy) {
  var k = key(gx, gy);
  if (points.has(k)) return null;
  var pt = { gx: gx, gy: gy, label: hideTextToggle.checked ? '' : '1', fontSize: textBaseFont, color: '#000', strokeColor: null,
             labelColor: '#fff', labelStrokeColor: '#000', textDir: defaultTextDir, groups: [] };
  points.set(k, pt);
  return pt;
}
function segmentExists(a, b) {
  return segments.some(function (s) {
    if (s.isWire) return false;
    return (s.ax === a.gx && s.ay === a.gy && s.bx === b.gx && s.by === b.gy) || (s.ax === b.gx && s.ay === b.gy && s.bx === a.gx && s.by === a.gy);
  });
}
function wireExists(ax, ay, bx, by) {
  return segments.some(function (s) { return s.isWire && s.ax === ax && s.ay === ay && s.bx === bx && s.by === by; });
}
function newUid() { return 'tpl_' + Date.now() + '_' + Math.floor(Math.random() * 100000); }
function pointsNear(gx, gy) {
  var out = [];
  points.forEach(function (p) {
    if (p.noDot || (p.gx === gx && p.gy === gy)) return;
    if (Math.abs(p.gx - gx) <= CONNECT_R + 1e-9 && Math.abs(p.gy - gy) <= CONNECT_R + 1e-9) out.push(p);
  });
  return out;
}

/* ===== СНИМКИ ОБЪЕКТОВ (копирование, шаблоны, установщик, группа) ===== */
function defaultGopt() { return { next: false, parentOn: false, parent: null, subs: [] }; }
function cloneReg(m) { var r = new Map(); m.forEach(function (v, k) { r.set(k, { parent: v.parent == null ? null : v.parent }); }); return r; }
function knownGroups(a) { return (a || []).filter(function (n) { return groupReg.has(n); }); }

function snapDeco(d) {
  var o = { groups: (d.groups || []).slice(), gx: d.gx, gy: d.gy, type: d.type, text: d.text, fontSize: d.fontSize, align: d.align, color: d.color, strokeColor: d.strokeColor };
  if (d.type === 'wire') {
    o.ignoreAdjacentSignals = !!d.ignoreAdjacentSignals;
    o.showWireLayers = !!d.showWireLayers;
    o.showWireSpeeds = !!d.showWireSpeeds;
  }
  if (d.type === 'installer') { o.tg = d.tg ? { gx: d.tg.gx, gy: d.tg.gy } : null; o.item = d.item ? safeClone(d.item) : null; }
  if (d.type === 'group') {
    o.g1 = d.g1 ? { gx: d.g1.gx, gy: d.g1.gy } : null;
    o.g2 = d.g2 ? { gx: d.g2.gx, gy: d.g2.gy } : null;
    o.gopt = safeClone(d.gopt || defaultGopt());
  }
  if (d.type === 'piston') o.pistonExtended = !!d.pistonExtended;
  if (d.rotation) o.rotation = d.rotation;
  if (d.name) o.name = d.name;
  if (d.type === 'command') { o.code = d.code || ''; o.commandSafe = !!d.commandSafe; }
  if (d.type === 'inverter') {
    o.temporaryInversion = !!d.temporaryInversion;
    o.invertOtherInverters = !!d.invertOtherInverters;
  }
  if (d.type === 'memory') {
    o.memoryCharge = Math.max(0, Math.floor(d.memoryCharge || 0));
    o.memoryBaseCharge = d.memoryBaseCharge || 0;
    o.memoryNoOutput = !!d.memoryNoOutput;
    o.memoryLimit = d.memoryLimit == null ? null : d.memoryLimit;
    o.memoryPassOverflow = d.memoryPassOverflow !== false;
  }
  return o;
}
function makeDeco(s, x, y, dx, dy) {
  var nd = { gx: x, gy: y, type: s.type, text: s.text, fontSize: s.fontSize, align: s.align, color: s.color, strokeColor: s.strokeColor, isActive: false, toggleState: false, groups: knownGroups(s.groups) };
  if (s.type === 'wire') {
    nd.ignoreAdjacentSignals = !!s.ignoreAdjacentSignals;
    nd.showWireLayers = !!s.showWireLayers;
    nd.showWireSpeeds = !!s.showWireSpeeds;
  }
  if (s.type === 'installer') {
    nd.tg = s.tg ? { gx: snap05(s.tg.gx + dx), gy: snap05(s.tg.gy + dy) } : null;
    nd.item = s.item ? safeClone(s.item) : null;
  }
  if (s.type === 'group') {
    nd.g1 = s.g1 ? { gx: snap05(s.g1.gx + dx), gy: snap05(s.g1.gy + dy) } : null;
    nd.g2 = s.g2 ? { gx: snap05(s.g2.gx + dx), gy: snap05(s.g2.gy + dy) } : null;
    nd.gopt = safeClone(s.gopt || defaultGopt());
  }
  if (s.type === 'piston') nd.pistonExtended = !!s.pistonExtended;
  if (s.rotation) nd.rotation = s.rotation;
  if (s.name) nd.name = s.name;
  if (s.type === 'command') { nd.code = s.code || ''; nd.commandSafe = !!s.commandSafe; }
  if (s.type === 'inverter') {
    nd.temporaryInversion = !!s.temporaryInversion;
    nd.invertOtherInverters = !!s.invertOtherInverters;
  }
  if (s.type === 'memory') {
    nd.memoryCharge = Math.max(0, Math.floor(s.memoryCharge || 0));
    nd.memoryBaseCharge = s.memoryBaseCharge || 0;
    nd.memoryNoOutput = !!s.memoryNoOutput;
    nd.memoryLimit = s.memoryLimit == null ? null : s.memoryLimit;
    nd.memoryPassOverflow = s.memoryPassOverflow !== false;
    nd._memoryBornAt = performance.now();
  }
  return nd;
}
function triggerIsConfigured(d) {
  if (!TRIGGER_TYPES.includes(d.type)) return false;
  if (d.type === 'memory') return false;
  if (d.name || d.groups?.length) return true;
  if (d.type === 'command') return !!d.commandSafe || String(d.code || '').split('\n').some(line => cmdStripComment(line));
  if (d.type === 'installer') return !!(d.tg || d.item);
  if (d.type === 'group') return !!(d.g1 || d.g2 || d.targets?.length || d.gopt?.next || d.gopt?.parentOn || d.gopt?.parent != null || d.gopt?.subs?.length);
  return false;
}
function newDeco(type, gx, gy) {
  var d = { gx: gx, gy: gy, type: type, text: type === 'text' ? 'txt' : null, fontSize: type === 'text' ? textBaseFont : null,
            align: type === 'text' ? 'center' : null, color: null, strokeColor: null, isActive: false, toggleState: false, groups: [] };
  if (type === 'installer') { d.tg = null; d.item = null; }
  if (type === 'wire') { d.ignoreAdjacentSignals = false; d.showWireLayers = false; d.showWireSpeeds = false; }
  if (type === 'group') { d.g1 = null; d.g2 = null; d.gopt = defaultGopt(); }
  if (type === 'command') d.code = '';
  if (type === 'piston') d.pistonExtended = false;
  if (type === 'inverter') { d.temporaryInversion = false; d.invertOtherInverters = false; }
  if (type === 'memory') {
    d.memoryCharge = 0; d.memoryBaseCharge = 0; d.memoryNoOutput = false;
    d.memoryLimit = null; d.memoryPassOverflow = true; d._memoryBornAt = performance.now();
  }
  return d;
}

/* ===== РЕЖИМЫ ===== */
function updateButtonStates() {
  document.querySelectorAll('#decoPanel .deco-btn, #triggersPanel .deco-btn, #customPanel .deco-btn').forEach(function (b) {
    var on = false;
    if (b.dataset.deco && typeof placementMode === 'string') on = b.dataset.deco === placementMode;
    if (b.dataset.action === 'select' && selectMode) on = true;
    if (b.dataset.action === 'rotate' && placementMode === 'rotate') on = true;
    if (b.dataset.action === 'color' && placementMode === 'color') on = true;
    if (placementMode && typeof placementMode === 'object' && placementMode.type === 'custom' && b.dataset.customIndex == placementMode.index) on = true;
    b.classList.toggle('active', on);
  });
  selectMoveBtn.classList.toggle('active', moveMode);
}
function closeCustomPlacement() { pendingCustom = null; customOverlay.classList.remove('show'); resetFloatingPanel(customActionsPanel); }
function closePaste() { pendingPaste = null; pasteDrag = null; pasteOverlay.classList.remove('show'); resetFloatingPanel(pasteActionsPanel); }

function setPlacementMode(mode) {
  clearFieldAction();
  closePaste(); closeCustomPlacement();
  if (selectMode) setSelectMode(false);
  var same;
  if (mode && typeof mode === 'object') same = !!(placementMode && typeof placementMode === 'object' && placementMode.index === mode.index);
  else same = (placementMode === mode);
  placementMode = same ? null : mode;
  firstPoint = null; secondPoint = null; selectedLabelKey = null; selectedDecoKey = null; activeArrowSeg = null;
  if (placementMode !== 'wire') { wireStartDeco = null; wireEndDeco = null; }
  updateButtonStates(); render();
}
function setSelectMode(on) {
  clearFieldAction();
  closePaste(); closeCustomPlacement();
  selectMode = !!on;
  if (selectMode) { placementMode = null; firstPoint = null; secondPoint = null; selectedLabelKey = null; selectedDecoKey = null; }
  selectCorner1 = null; selectCorner2 = null; moveMode = false; moveDrag = null; activeArrowSeg = null; wireStartDeco = null; wireEndDeco = null;
  hideSelectOverlay(); updateButtonStates(); render();
}

/* ===== РАЗМЕЩЕНИЕ ===== */
function wireCrossesNewBlock(s, block) {
  if (!s || !s.isWire || !s.autoSplitAtWire) return false;
  var dx = s.bx - s.ax, dy = s.by - s.ay;
  var length2 = dx * dx + dy * dy;
  if (length2 < 1e-9) return false;
  var t = ((block.gx - s.ax) * dx + (block.gy - s.ay) * dy) / length2;
  if (t <= 1e-4 || t >= 1 - 1e-4) return false;
  var nearestX = s.ax + t * dx, nearestY = s.ay + t * dy;
  // Включаем небольшую магнитную зону вокруг квадрата (36 px на клетке 48 px).
  if (Math.hypot(nearestX - block.gx, nearestY - block.gy) > 0.6) return false;
  // Не разрезаем почти у конца: оба новых отрезка должны выходить из-под блока.
  return Math.hypot(block.gx - s.ax, block.gy - s.ay) >= 0.9 &&
    Math.hypot(s.bx - block.gx, s.by - block.gy) >= 0.9;
}
function splitAutoWiresAtBlock(block, ownedSegments, replacedSegments) {
  if (!block || (block.type !== 'wire' && block.type !== 'inverter' && block.type !== 'memory')) return [];
  var pieces = [];
  segments.slice().forEach(function (s) {
    if (!wireCrossesNewBlock(s, block)) return;
    var hasDuplicatePart = segments.some(function (other) {
      if (other === s || !other.isWire) return false;
      return other.ax === s.ax && other.ay === s.ay && other.bx === block.gx && other.by === block.gy ||
        other.ax === block.gx && other.ay === block.gy && other.bx === s.bx && other.by === s.by;
    });
    if (hasDuplicatePart) return;
    var a = { ...s, bx: block.gx, by: block.gy, arrowA: !!s.arrowA, arrowB: !!s.arrowB,
      active: false, full: false, lit: null, pk: null, groups: (s.groups || []).slice() };
    var b = { ...s, ax: block.gx, ay: block.gy, arrowA: !!s.arrowA, arrowB: !!s.arrowB,
      active: false, full: false, lit: null, pk: null, groups: (s.groups || []).slice() };
    var index = segments.indexOf(s);
    if (index < 0) return;
    segments.splice(index, 1, a, b);
    if (ownedSegments) {
      var ownedIndex = ownedSegments.indexOf(s);
      if (ownedIndex >= 0) ownedSegments.splice(ownedIndex, 1, a, b);
      else {
        ownedSegments.push(a, b);
        if (replacedSegments && replacedSegments.indexOf(s) < 0) replacedSegments.push(s);
      }
    }
    pieces.push(a, b);
  });
  return pieces;
}
function placeDecorationAt(cx, cy, type) {
  var w = screenToWorld(cx, cy);
  var g = CELL_TYPES.indexOf(type) !== -1 ? worldToCell(w.wx, w.wy) : worldToGrid(w.wx, w.wy);
  var gx = g.gx, gy = g.gy, k = key(gx, gy), ex = decorations.get(k);
  if (ex) {
    if (ex.type !== type) return;
    var dS = [];
      if (isWireEndpointType(type)) {
      segments = segments.filter(function (s) {
        var t = s.isWire && ((s.ax === gx && s.ay === gy) || (s.bx === gx && s.by === gy));
        if (t) dS.push(s);
        return !t;
      });
    }
    decorations.delete(k);
    previewSet.delete(ex);
    if (lastPlaced && lastPlaced.key === k) lastPlaced = null;
    if (lastPlacedTxtKey === k) lastPlacedTxtKey = null;
    pushHistory({ type: 'DEL', points: [], segments: dS, decos: [ex], target: { gx: gx, gy: gy } });
  } else {
    var dec = newDeco(type, gx, gy);
    decorations.set(k, dec);
    lastPlaced = { kind: 'deco', key: k, gx: gx, gy: gy };
    if (type === 'text') lastPlacedTxtKey = k;
    var splitSegments = [], replacedSegments = [];
    splitAutoWiresAtBlock(dec, splitSegments, replacedSegments);
    pushHistory({ type: 'ADD', points: [], segments: splitSegments, replacedSegments: replacedSegments, decos: [dec], target: { gx: gx, gy: gy } });
  }
  render();
}
function placePointAt(cx, cy) {
  var w = screenToWorld(cx, cy), p = worldToGrid(w.wx, w.wy);
  var pt = addPoint(p.gx, p.gy);
  if (pt) {
    pushHistory({ type: 'ADD', points: [pt], segments: [], decos: [], target: { gx: p.gx, gy: p.gy } });
    lastPlaced = { kind: 'point', key: key(p.gx, p.gy), gx: p.gx, gy: p.gy };
    render();
  } else {
    var ex = points.get(key(p.gx, p.gy));
    if (ex && ex.noDot) {
      ex.noDot = false;
      pushHistory({ type: 'ADD_DOT', pt: ex, target: { gx: p.gx, gy: p.gy } });
      render();
    }
  }
}
function getLastPlacedCenter() {
  if (!lastPlaced) return null;
  if (lastPlaced.kind === 'point') return points.has(lastPlaced.key) ? { gx: lastPlaced.gx, gy: lastPlaced.gy } : null;
  if (lastPlaced.kind === 'deco') return decorations.has(lastPlaced.key) ? { gx: lastPlaced.gx, gy: lastPlaced.gy } : null;
  if (lastPlaced.kind === 'custom') return { gx: lastPlaced.gx, gy: lastPlaced.gy };
  if (lastPlaced.kind === 'segment') {
    var f = segments.find(function (s) { return s.ax === lastPlaced.ax && s.ay === lastPlaced.ay && s.bx === lastPlaced.bx && s.by === lastPlaced.by; });
    return f ? { gx: (f.ax + f.bx) / 2, gy: (f.ay + f.by) / 2 } : null;
  }
  return null;
}
function goToLastPlaced() { var c = getLastPlacedCenter(); if (c) centerOn(c.gx, c.gy, 1.5); }

/* ===== СВОИ ОБЪЕКТЫ (ВКЛАДКА 3) ===== */
function tplBounds(tpl) {
  var b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
  function ext(x, y, ex, ey) { b.minX = Math.min(b.minX, x - ex); b.maxX = Math.max(b.maxX, x + ex); b.minY = Math.min(b.minY, y - ey); b.maxY = Math.max(b.maxY, y + ey); }
  tpl.points.forEach(function (p) { ext(p.gx, p.gy, R_ICON, R_ICON); });
  tpl.segments.forEach(function (s) {
    var e = (s.arrowA || s.arrowB) ? 0.32 : LW_ICON; if (s.isWire) e = Math.max(e, 0.1);
    ext(s.ax, s.ay, e, e); ext(s.bx, s.by, e, e);
  });
  tpl.decorations.forEach(function (d) {
    var t = d.type;
    if (t === 'text') ext(d.gx, d.gy, 0.46, 0.34);
    else if (t === 'stick-vert') ext(d.gx, d.gy, 0.12, 0.48);
    else if (t === 'stick-horiz') ext(d.gx, d.gy, 0.48, 0.12);
    else if (t === 'dots') ext(d.gx, d.gy, 0.2708 + DOTS_R_ICON, DOTS_R_ICON);
    else if (t === 'dots-9') ext(d.gx, d.gy, 0.2708 + DOTS_R_ICON, 0.2708 + DOTS_R_ICON);
    else if (t === 'installer' || t === 'group' || t === 'world') ext(d.gx, d.gy, 0.6, 0.6);
    else if (t.indexOf('arrow-') === 0) ext(d.gx, d.gy, 0.4, 0.4);
    else ext(d.gx, d.gy, 0.48, 0.48);
  });
  return b;
}

function generateCustomIcon(tpl, opts) {
  opts = opts || {};
  if (!tpl.points.length && !tpl.segments.length && !tpl.decorations.length) return '<svg></svg>';
  var vx, vy, vw, vh;
  if (opts.fixed) {
    vw = vh = opts.fixed; vx = -vw / 2; vy = -vh / 2;
  } else {
    var b = tplBounds(tpl), pad = 0.08, minS = opts.minSide || 0.5;
    vw = Math.max(minS, b.maxX - b.minX + pad * 2);
    vh = Math.max(minS, b.maxY - b.minY + pad * 2);
    vx = (b.minX + b.maxX) / 2 - vw / 2;
    vy = (b.minY + b.maxY) / 2 - vh / 2;
  }
  var svg = '<svg viewBox="' + vx + ' ' + vy + ' ' + vw + ' ' + vh + '" preserveAspectRatio="xMidYMid meet" overflow="visible">';
  var hasGroups = false;
  tpl.decorations.forEach(function (d) {
    if (d.groups && d.groups.length) hasGroups = true;
    var c = decoColors(d, false, null), f = escapeXml(c.fill), s = escapeXml(c.stroke), t = d.type, x = d.gx, y = d.gy;
    if (Number.isFinite(d.rotation) && d.rotation) svg += '<g transform="rotate(' + d.rotation + ' ' + x + ' ' + y + ')">';
    if (t === 'text') {
      svg += '<rect x="' + (x - 0.45) + '" y="' + (y - 0.33) + '" width="0.9" height="0.66" rx="0.08" fill="#4caf50"/>';
      svg += '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="0.56" font-weight="600" fill="#111" font-family="Arial, sans-serif">txt</text>';
    }
    else if (t === 'square') svg += '<rect x="' + (x - 0.4375) + '" y="' + (y - 0.4375) + '" width="0.875" height="0.875" rx="0.0208" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625"/>';
    else if (t === 'circle') svg += '<circle cx="' + x + '" cy="' + y + '" r="0.4375" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625"/>';
    else if (t === 'triangle') svg += '<polygon points="' + x + ',' + (y - 0.4375) + ' ' + (x - 0.4375) + ',' + (y + 0.3958) + ' ' + (x + 0.4375) + ',' + (y + 0.3958) + '" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/>';
    else if (t === 'star') svg += '<polygon points="' + x + ',' + (y - 0.4583) + ' ' + (x + 0.1083) + ',' + (y - 0.15) + ' ' + (x + 0.4375) + ',' + (y - 0.1417) + ' ' + (x + 0.1771) + ',' + (y + 0.0792) + ' ' + (x + 0.2667) + ',' + (y + 0.4208) + ' ' + x + ',' + (y + 0.2292) + ' ' + (x - 0.2667) + ',' + (y + 0.4208) + ' ' + (x - 0.1771) + ',' + (y + 0.0792) + ' ' + (x - 0.4375) + ',' + (y - 0.1417) + ' ' + (x - 0.1083) + ',' + (y - 0.15) + '" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/>';
    else if (t === 'diamond') svg += '<polygon points="' + x + ',' + (y - 0.4375) + ' ' + (x + 0.4375) + ',' + y + ' ' + x + ',' + (y + 0.4375) + ' ' + (x - 0.4375) + ',' + y + '" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/>';
    else if (t === 'plus') svg += '<path d="M ' + (x - 0.125) + ' ' + (y - 0.4375) + ' H ' + (x + 0.125) + ' V ' + (y - 0.125) + ' H ' + (x + 0.4375) + ' V ' + (y + 0.125) + ' H ' + (x + 0.125) + ' V ' + (y + 0.4375) + ' H ' + (x - 0.125) + ' V ' + (y + 0.125) + ' H ' + (x - 0.4375) + ' V ' + (y - 0.125) + ' H ' + (x - 0.125) + ' Z" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/>';
    else if (t === 'right-triangle') svg += '<polygon points="' + (x - 0.4375) + ',' + (y - 0.4375) + ' ' + (x - 0.4375) + ',' + (y + 0.4375) + ' ' + (x + 0.4375) + ',' + (y + 0.4375) + '" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/>';
    else if (t === 'stick-vert') svg += '<rect x="' + (x - 0.1042) + '" y="' + (y - 0.4583) + '" width="0.2083" height="0.9167" rx="0.0417" fill="' + f + '" stroke="' + s + '" stroke-width="0.052"/>';
    else if (t === 'stick-horiz') svg += '<rect x="' + (x - 0.4583) + '" y="' + (y - 0.1042) + '" width="0.9167" height="0.2083" rx="0.0417" fill="' + f + '" stroke="' + s + '" stroke-width="0.052"/>';
    else if (t === 'button') svg += '<rect x="' + (x - 0.4583) + '" y="' + (y - 0.4583) + '" width="0.9167" height="0.9167" rx="0.1042" fill="' + s + '"/><circle cx="' + x + '" cy="' + y + '" r="0.3125" fill="' + f + '"/>';
    else if (t === 'wire') {
      var magnetMark = wireMagnetizePoints;
      svg += '<rect x="' + (x - 0.375) + '" y="' + (y - 0.375) + '" width="0.75" height="0.75" rx="0.0417" fill="' + f + '" stroke="' + (magnetMark ? WIRE_MAGNET_STROKE : s) + '" stroke-width="0.0833"/>';
      if (magnetMark) svg += '<rect x="' + (x - 0.30) + '" y="' + (y - 0.30) + '" width="0.60" height="0.60" rx="0.02" fill="none" stroke="' + WIRE_STROKE + '" stroke-width="0.05"/>';
    }
    else if (t === 'inverter') svg += '<rect x="' + (x - 0.375) + '" y="' + (y - 0.375) + '" width="0.75" height="0.75" rx="0.0417" fill="' + f + '" stroke="' + s + '" stroke-width="0.1042"/><text x="' + x + '" y="' + (y + 0.0208) + '" text-anchor="middle" dominant-baseline="middle" font-size="0.46" font-weight="600" fill="#fff" stroke="#000" stroke-width="0.0313" paint-order="stroke" font-family="Arial, sans-serif">!</text>';
    else if (t === 'memory') {
      var memoryText = String(d.memoryCharge || 0) + (d.memoryLimit == null ? '' : '/' + formatMemoryLimit(d.memoryLimit));
      var memoryFontSize = Math.max(0.24, 0.46 - Math.max(0, memoryText.length - 3) * 0.025);
      var memoryBlocked = d.memoryPassOverflow === false && !d.memoryNoOutput;
      if (memoryBlocked) svg += '<rect x="' + (x - 0.4167) + '" y="' + (y - 0.4167) + '" width="0.8334" height="0.8334" rx="0.0625" fill="#1b5e20" stroke="#8e1b1b" stroke-width="0.0625"/><rect x="' + (x - 0.3333) + '" y="' + (y - 0.3333) + '" width="0.6666" height="0.6666" rx="0.0417" fill="' + f + '" stroke="#1b5e20" stroke-width="0.0625"/>';
      else svg += '<rect x="' + (x - 0.375) + '" y="' + (y - 0.375) + '" width="0.75" height="0.75" rx="0.0417" fill="' + f + '" stroke="' + s + '" stroke-width="0.0833"/>';
      svg += '<text x="' + x + '" y="' + (y + 0.0208) + '" text-anchor="middle" dominant-baseline="middle" font-size="' + memoryFontSize + '" font-weight="600" fill="#fff" stroke="#000" stroke-width="0.0313" paint-order="stroke" font-family="Arial, sans-serif"' + (memoryText.length > 3 ? ' textLength="0.62" lengthAdjust="spacingAndGlyphs"' : '') + '>' + memoryText + '</text>';
    }
    else if (t === 'installer' || t === 'group') {
      svg += '<circle cx="' + x + '" cy="' + (y + 0.1458) + '" r="0.2917" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625"/>';
      if (t === 'group') {
        svg += '<text x="' + x + '" y="' + (y - 0.34) + '" text-anchor="middle" dominant-baseline="middle" font-size="0.16" font-weight="700" fill="#fff" stroke="#000" stroke-width="0.025" paint-order="stroke" font-family="Arial, sans-serif">Группы блоков</text>';
      } else {
        svg += '<text x="' + x + '" y="' + (y - 0.3229) + '" text-anchor="middle" dominant-baseline="middle" font-size="0.16" font-weight="700" fill="#fff" stroke="#000" stroke-width="0.025" paint-order="stroke" font-family="Arial, sans-serif">Установщик</text>';
      }
    }
    else if (t === 'command') svg += '<rect x="' + (x - 0.2917) + '" y="' + (y - 0.1458) + '" width="0.5834" height="0.5834" rx="0.0833" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625"/><text x="' + x + '" y="' + (y - 0.34) + '" text-anchor="middle" dominant-baseline="middle" font-size="0.16" font-weight="700" fill="#fff" stroke="#000" stroke-width="0.025" paint-order="stroke" font-family="Arial, sans-serif">Командный блок</text>';
    else if (t === 'world') svg += '<polygon points="' + x + ',' + (y - 0.1459) + ' ' + (x + 0.2917) + ',' + (y + 0.1458) + ' ' + x + ',' + (y + 0.4375) + ' ' + (x - 0.2917) + ',' + (y + 0.1458) + '" fill="' + f + '" stroke="' + s + '" stroke-width="0.0625" stroke-linejoin="round"/><text x="' + x + '" y="' + (y - 0.34) + '" text-anchor="middle" dominant-baseline="middle" font-size="0.16" font-weight="700" fill="#fff" stroke="#000" stroke-width="0.025" paint-order="stroke" font-family="Arial, sans-serif">Мировой триггер</text>';
    else if (t === 'dots') { for (var i = -1; i <= 1; i++) svg += '<circle cx="' + (x + i * 0.2708) + '" cy="' + y + '" r="' + DOTS_R_ICON + '" fill="' + f + '"' + (d.strokeColor ? ' stroke="' + escapeXml(d.strokeColor) + '" stroke-width="0.04"' : '') + '/>'; }
    else if (t === 'dots-9') { for (var ix = -1; ix <= 1; ix++) for (var iy = -1; iy <= 1; iy++) svg += '<circle cx="' + (x + ix * 0.2708) + '" cy="' + (y + iy * 0.2708) + '" r="' + DOTS_R_ICON + '" fill="' + f + '"' + (d.strokeColor ? ' stroke="' + escapeXml(d.strokeColor) + '" stroke-width="0.04"' : '') + '/>'; }
    else if (t.indexOf('arrow-') === 0) {
      var a = { 'arrow-up': 0, 'arrow-right': 90, 'arrow-down': 180, 'arrow-left': 270 }[t];
      svg += '<g transform="translate(' + x + ',' + y + ') rotate(' + a + ')"><path d="M 0 0.3333 L 0 -0.2083 M -0.1875 -0.0833 L 0 -0.3125 L 0.1875 -0.0833" fill="none" stroke="' + f + '" stroke-width="' + ARROW_LW_ICON + '" stroke-linecap="round" stroke-linejoin="round"/></g>';
    }
    if (Number.isFinite(d.rotation) && d.rotation) svg += '</g>';
  });
  tpl.decorations.filter(triggerIsConfigured).forEach(d => {
    var badgeY = (d.type === 'installer' || d.type === 'group' || d.type === 'command' || d.type === 'world') ? d.gy + 0.1458 : d.gy;
    svg += '<text x="' + d.gx + '" y="' + badgeY + '" text-anchor="middle" dominant-baseline="central" font-size="0.36" font-weight="800" fill="#fff" stroke="#888" stroke-width="0.045" paint-order="stroke">+</text>';
  });
  var iconPairs = buildPairs(tpl.segments);
  tpl.segments.forEach(function (s) {
    if (s.groups && s.groups.length) hasGroups = true;
    var dx = s.bx - s.ax, dy = s.by - s.ay, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
    if (s.isWire) {
      var pr = iconPairs.get(s);
      if (pr && pr.skip) return;
      var tr = 0.42 / Math.max(Math.abs(ux), Math.abs(uy));
      var x1 = s.ax + ux * tr, y1 = s.ay + uy * tr, x2 = s.bx - ux * tr, y2 = s.by - uy * tr;
      if ((x2 - x1) * ux + (y2 - y1) * uy < 0.05) return;
      var f = escapeXml(s.color || WIRE_FILL), st = escapeXml(s.strokeColor || WIRE_STROKE);
      var hB = !!(s.arrowB || (pr && pr.rv.arrowA)), hA = !!(s.arrowA || (pr && pr.rv.arrowB));
      var lx = hB ? x2 - ux * 0.2 : x2, ly = hB ? y2 - uy * 0.2 : y2;
      var sx0 = hA ? x1 + ux * 0.2 : x1, sy0 = hA ? y1 + uy * 0.2 : y1;
      svg += '<line x1="' + sx0 + '" y1="' + sy0 + '" x2="' + lx + '" y2="' + ly + '" stroke="' + st + '" stroke-width="0.2"/>';
      svg += '<line x1="' + sx0 + '" y1="' + sy0 + '" x2="' + lx + '" y2="' + ly + '" stroke="' + f + '" stroke-width="0.1"/>';
      if (hB) svg += '<polygon points="' + x2 + ',' + y2 + ' ' + (x2 - ux * 0.3 - uy * 0.15) + ',' + (y2 - uy * 0.3 + ux * 0.15) + ' ' + (x2 - ux * 0.3 + uy * 0.15) + ',' + (y2 - uy * 0.3 - ux * 0.15) + '" fill="' + f + '" stroke="' + st + '" stroke-width="0.04" stroke-linejoin="round"/>';
      if (hA) svg += '<polygon points="' + x1 + ',' + y1 + ' ' + (x1 + ux * 0.3 - uy * 0.15) + ',' + (y1 + uy * 0.3 + ux * 0.15) + ' ' + (x1 + ux * 0.3 + uy * 0.15) + ',' + (y1 + uy * 0.3 - ux * 0.15) + '" fill="' + f + '" stroke="' + st + '" stroke-width="0.04" stroke-linejoin="round"/>';
    } else {
      var c = escapeXml(s.color || '#111');
      svg += '<line x1="' + s.ax + '" y1="' + s.ay + '" x2="' + s.bx + '" y2="' + s.by + '" stroke="' + c + '" stroke-width="' + LW_ICON + '" stroke-linecap="round"/>';
      if (s.arrowB) svg += '<polygon points="' + s.bx + ',' + s.by + ' ' + (s.bx - ux * 0.3 - uy * 0.13) + ',' + (s.by - uy * 0.3 + ux * 0.13) + ' ' + (s.bx - ux * 0.3 + uy * 0.13) + ',' + (s.by - uy * 0.3 - ux * 0.13) + '" fill="' + c + '"/>';
      if (s.arrowA) svg += '<polygon points="' + s.ax + ',' + s.ay + ' ' + (s.ax + ux * 0.3 - uy * 0.13) + ',' + (s.ay + uy * 0.3 + ux * 0.13) + ' ' + (s.ax + ux * 0.3 + uy * 0.13) + ',' + (s.ay + uy * 0.3 - ux * 0.13) + '" fill="' + c + '"/>';
    }
  });
  tpl.points.forEach(function (p) {
    if ((p.groups && p.groups.length) || (p.labelGroups && p.labelGroups.length)) hasGroups = true;
    if (p.noDot) return;
    svg += '<circle cx="' + p.gx + '" cy="' + p.gy + '" r="' + R_ICON + '" fill="' + escapeXml(p.color || '#000') + '"/>';
  });
  // золотая точка в углу: внутри шаблона есть объекты в группах
  if (hasGroups && !opts.fixed) svg += '<circle cx="' + (vx + vw - vw * 0.12) + '" cy="' + (vy + vh * 0.12) + '" r="' + (Math.min(vw, vh) * 0.08) + '" fill="#ffc107" stroke="#7a5c00" stroke-width="' + (Math.min(vw, vh) * 0.02) + '"/>';
  return svg + '</svg>';
}

function createCustomObject() {
  var sel = getSelectionRect(); if (!sel) return;
  var cP = [], cS = [], cD = [];
  points.forEach(function (pt) { if (isInRect(pt.gx, pt.gy, sel)) cP.push({ gx: pt.gx, gy: pt.gy, label: pt.label, name: pt.name, fontSize: pt.fontSize, color: pt.color, strokeColor: pt.strokeColor, labelColor: pt.labelColor, labelStrokeColor: pt.labelStrokeColor, textDir: pt.textDir, noDot: !!pt.noDot, labelGroups: (pt.labelGroups || []).slice(), groups: (pt.groups || []).slice() }); });
  segments.forEach(function (s) { if (segSel(s, sel)) cS.push({ ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, name: s.name, color: s.color, strokeColor: s.strokeColor, arrowA: s.arrowA, arrowB: s.arrowB, isWire: !!s.isWire, speedInf: !!s.speedInf, layer: s.isWire ? wireLayerOf(s) : undefined, showWireLayers: !!s.showWireLayers, showWireSpeeds: !!s.showWireSpeeds, autoSplitAtWire: !!s.autoSplitAtWire, attachToTarget: s.attachToTarget !== false, groups: (s.groups || []).slice() }); });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) cD.push(snapDeco(d)); });
  if (selectedObjs().length < 2) { showInfo('Мало объектов', 'Для своего объекта выделите минимум 2 объекта.'); return; }
  var free = customSlots.indexOf(null);
  if (free === -1) { showInfo('Нет места', 'Все места для своих объектов заняты. Освободите хотя бы одно.'); return; }
  var cx = snap05((sel.x1 + sel.x2) / 2), cy = snap05((sel.y1 + sel.y2) / 2);
  cP.forEach(function (p) { p.gx -= cx; p.gy -= cy; });
  cS.forEach(function (s) { s.ax -= cx; s.ay -= cy; s.bx -= cx; s.by -= cy; });
  cD.forEach(function (d) {
    d.gx -= cx; d.gy -= cy;
    if (d.tg) { d.tg.gx -= cx; d.tg.gy -= cy; }
    if (d.g1) { d.g1.gx -= cx; d.g1.gy -= cy; }
    if (d.g2) { d.g2.gx -= cx; d.g2.gy -= cy; }
  });
  var tpl = { points: cP, segments: cS, decorations: cD, name: '', groupColor: null, uid: newUid() };
  customSlots[free] = tpl;
  renderCustomPanel(); cancelSelection();
  document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
  document.querySelectorAll('.panel-content').forEach(function (p) { p.classList.remove('active'); });
  document.querySelector('.tab-btn[data-tab="custom"]').classList.add('active');
  $('customPanel').classList.add('active');
  pushHistory({ type: 'CREATE_TEMPLATE', uid: tpl.uid, template: tpl, slot: free, target: null });
}

function placeCustomCore(gx, gy, tpl) {
  var aP = [], aS = [], aD = [], replacedSegments = [];
  tpl.decorations.forEach(function (d) {
    var x = snap05(d.gx + gx), y = snap05(d.gy + gy);
    var k = key(x, y); if (decorations.has(k)) return;
    var nd = makeDeco(d, x, y, gx, gy);
    decorations.set(k, nd); aD.push(nd);
  });
  tpl.points.forEach(function (p) {
    var np = addPoint(snap05(p.gx + gx), snap05(p.gy + gy));
    if (np) { np.label = p.label; np.name = p.name; np.fontSize = p.fontSize; np.color = p.color; np.strokeColor = p.strokeColor; np.labelColor = p.labelColor; np.labelStrokeColor = p.labelStrokeColor; np.textDir = p.textDir || 'up'; np.noDot = !!p.noDot; np.groups = knownGroups(p.groups); np.labelGroups = knownGroups(p.labelGroups); aP.push(np); }
  });
  tpl.segments.forEach(function (s) {
    var ax = snap05(s.ax + gx), ay = snap05(s.ay + gy), bx = snap05(s.bx + gx), by = snap05(s.by + gy);
    if (s.isWire) {
      if (wireExists(ax, ay, bx, by)) return;
    } else if (segmentExists({ gx: ax, gy: ay }, { gx: bx, gy: by })) return;
    var ns = { ax: ax, ay: ay, bx: bx, by: by, name: s.name, color: s.color, strokeColor: s.strokeColor, arrowA: s.arrowA, arrowB: s.arrowB, isWire: !!s.isWire, speedInf: !!s.speedInf, layer: s.isWire ? wireLayerOf(s) : undefined, showWireLayers: !!s.showWireLayers, showWireSpeeds: !!s.showWireSpeeds, autoSplitAtWire: !!s.autoSplitAtWire, attachToTarget: s.attachToTarget !== false, active: false, groups: knownGroups(s.groups) };
    segments.push(ns); aS.push(ns);
  });
  aD.forEach(function (d) { if (d.type === 'wire' || d.type === 'inverter' || d.type === 'memory') splitAutoWiresAtBlock(d, aS, replacedSegments); });
  return { aP: aP, aS: aS, aD: aD, replacedSegments: replacedSegments };
}
function placeCustomAtGrid(gx, gy, tpl) {
  var r = placeCustomCore(gx, gy, tpl);
  if (r.aP.length || r.aS.length || r.aD.length) {
    pushHistory({ type: 'ADD_CUSTOM', points: r.aP, segments: r.aS, replacedSegments: r.replacedSegments, decos: r.aD, target: { gx: gx, gy: gy } });
    lastPlaced = { kind: 'custom', gx: gx, gy: gy };
  }
  render();
}

// установка предмета установщиком блоков (без истории отмены, пишется в лог)
function installItem(item, gx, gy) {
  if (!item) return false;
  var ok = false;
  if (item.kind === 'point') {
    var np = addPoint(gx, gy);
    ok = !!np;
    if (np) {
      if (item.text != null && item.text !== '') np.label = item.text;
      if (item.groups) np.groups = knownGroups(item.groups);
      if (item.connect) {
        pointsNear(gx, gy).forEach(function (nb) {
          if (!segmentExists({ gx: gx, gy: gy }, nb)) {
            segments.push({ ax: gx, ay: gy, bx: nb.gx, by: nb.gy, arrowA: false, arrowB: false, color: null, groups: [] });
          }
        });
      }
    }
  } else if (item.kind === 'deco') {
    var k = key(gx, gy);
    if (!decorations.has(k)) {
      var nd0 = newDeco(item.type, gx, gy);
      if (item.type === 'text' && item.text != null && item.text !== '') nd0.text = item.text;
      if (item.groups) nd0.groups = knownGroups(item.groups);
      decorations.set(k, nd0); ok = true;
      if (item.type === 'wire' || item.type === 'inverter' || item.type === 'memory') splitAutoWiresAtBlock(nd0);
    }
  } else if (item.kind === 'custom' && item.tpl) {
    var r = placeCustomCore(gx, gy, item.tpl);
    ok = !!(r.aP.length || r.aS.length || r.aD.length);
  }
  scheduleSave();
  journalAdd(ok ? 'Добавление' : 'Триггеры', ok ? 'Установщик поставил: ' + itemText(item) + ' в ' + fmtXY(gx, gy) : 'Установщик: клетка занята ' + fmtXY(gx, gy), []);
  logOnly(ok ? 'Установщик поставил предмет' : 'Установщик: клетка занята', ok ? '#7cb342' : '#fb8c00', gx, gy);
  return ok;
}

function renderCustomPanel() {
  var panel = $('customPanel'), infoBtn = panel.querySelector('.info-btn');
  panel.innerHTML = '';
  if (infoBtn) panel.appendChild(infoBtn);
  customSlots.forEach(function (tpl, slotIdx) {
    if (!tpl) { var e = document.createElement('div'); e.className = 'deco-empty'; panel.appendChild(e); return; }
    var btn = document.createElement('button');
    btn.className = 'deco-btn custom-obj-btn';
    btn.dataset.customIndex = slotIdx;
    btn.style.backgroundColor = tpl.groupColor || '#e0e0e0';
    btn.innerHTML = generateCustomIcon(tpl);
    if (tpl.name) {
      var n = document.createElement('div'); n.className = 'custom-obj-name';
      var commandTemplate = tpl.decorations.length === 1 && tpl.decorations[0].type === 'command' && !tpl.points.length && !tpl.segments.length;
      n.textContent = commandTemplate && tpl.name === 'Командный блок' ? 'Шаблон команды' : tpl.name;
      if (commandTemplate) btn.title = 'Шаблон командного блока';
      btn.appendChild(n);
    }
    btn.addEventListener('contextmenu', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (e.pointerType === 'touch' || touchPress || btn._lp) return;
      cancel();
      showDeleteForTemplate(slotIdx, e.clientX, e.clientY);
    });
    var timer = null, touchPress = false, startX, startY;
    btn.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      btn._lp = false; touchPress = e.pointerType === 'touch';
      startX = e.clientX; startY = e.clientY;
      if (timer) clearTimeout(timer);
      var px = e.clientX, py = e.clientY;
      timer = setTimeout(function () { timer = null; btn._lp = true; showDeleteForTemplate(slotIdx, px, py); }, 450);
    });
    function cancel() { if (timer) { clearTimeout(timer); timer = null; } }
    btn.addEventListener('pointermove', e => { if (Math.hypot(e.clientX - startX, e.clientY - startY) > 10) cancel(); });
    btn.addEventListener('pointerup', () => { touchPress = false; cancel(); }); btn.addEventListener('pointerleave', cancel); btn.addEventListener('pointercancel', () => { touchPress = false; cancel(); });
    btn.addEventListener('click', function () {
      if (btn._lp) { btn._lp = false; return; }
      setPlacementMode({ type: 'custom', index: slotIdx });
    });
    panel.appendChild(btn);
  });
  updateButtonStates();
}

function copyCustomTemplate(src) {
  var tpl = customSlots[src]; if (!tpl) return;
  var free = findFreeSlotFor(src);
  if (free === -1) { showInfo('Нет мест', 'Все места для кнопок заняты. Освободите хотя бы одно место, если хотите создать копию.'); return; }
  var copy = safeClone(tpl); copy.uid = newUid();
  customSlots[free] = copy; renderCustomPanel();
  pushHistory({ type: 'COPY_TEMPLATE', uid: copy.uid, template: copy, slot: free, target: null });
}
function deleteAllTemplates() {
  var old = customSlots.slice();
  for (var i = 0; i < LIBRARY_SIZE; i++) customSlots[i] = null;
  if (placementMode && placementMode.type === 'custom') setPlacementMode(null);
  renderCustomPanel();
  pushHistory({ type: 'DELETE_ALL_TEMPLATES', oldSlots: old, target: null });
}
function showInfo(title, text) {
  $('infoTitle').textContent = title; infoText.textContent = text; infoText.scrollTop = 0;
  infoModal.querySelector('.info-box').classList.toggle('compact', title === 'Циклов нет' || title === 'Уже есть');
  infoModal.classList.add('show');
}
function showIdea(title, text) { $('ideaTitle').textContent = title; $('ideaText').textContent = text; $('ideaText').scrollTop = 0; $('ideaModal').classList.add('show'); }
$('ideaOk').addEventListener('click', function () { $('ideaModal').classList.remove('show'); });
$('ideaModal').addEventListener('pointerdown', function (e) { if (e.target === $('ideaModal')) $('ideaModal').classList.remove('show'); });

