/* ===== БИБЛИОТЕКА СВОИХ ОБЪЕКТОВ: служебные ===== */
function findTemplateIndex(uid) { for (var i = 0; i < customSlots.length; i++) if (customSlots[i] && customSlots[i].uid === uid) return i; return -1; }
function putTemplate(tpl, slot) {
  if (slot == null || slot < 0 || slot >= LIBRARY_SIZE || customSlots[slot]) slot = customSlots.indexOf(null);
  if (slot !== -1) customSlots[slot] = tpl;
}
function sortCustomSlots() {
  var order = function (t) { if (!t.groupColor) return 999; var i = BRIGHT_COLORS.indexOf(t.groupColor); return i === -1 ? 998 : i; };
  var filled = customSlots.filter(function (t) { return t; });
  filled.sort(function (a, b) { return order(a) - order(b); });
  for (var i = 0; i < LIBRARY_SIZE; i++) customSlots[i] = filled[i] || null;
}
function findFreeSlotFor(srcSlot) {
  for (var i = srcSlot - 1; i >= 0; i--) if (!customSlots[i]) return i;
  for (var j = srcSlot + 1; j < LIBRARY_SIZE; j++) if (!customSlots[j]) return j;
  return -1;
}

function applyAction(a, mode) {
  var u = (mode === 'undo');
  if (a.type === 'ADD' || a.type === 'ADD_CUSTOM') {
    if (u) {
      a.points.forEach(function (pt) { points.delete(key(pt.gx, pt.gy)); });
      a.segments.forEach(function (s) { segments = segments.filter(function (x) { return x !== s; }); });
      (a.replacedSegments || []).forEach(function (s) { if (!segments.includes(s)) segments.push(s); });
      a.decos.forEach(function (d) { decorations.delete(key(d.gx, d.gy)); });
      (a.revived || []).forEach(function (pt) { pt.noDot = true; });
    } else {
      a.points.forEach(function (pt) { points.set(key(pt.gx, pt.gy), pt); });
      (a.replacedSegments || []).forEach(function (s) { segments = segments.filter(function (x) { return x !== s; }); });
      a.segments.forEach(function (s) { segments.push(s); });
      a.decos.forEach(function (d) { decorations.set(key(d.gx, d.gy), d); });
      (a.revived || []).forEach(function (pt) { pt.noDot = false; });
    }
  } else if (a.type === 'DEL_DOT') {
    a.pt.noDot = !u; a.pt.groups = u ? a.groups.slice() : [];
  } else if (a.type === 'ADD_DOT') {
    a.pt.noDot = u;
  } else if (a.type === 'DEL_TEXT') {
    a.pt.label = u ? a.label : ''; a.pt.labelGroups = u ? a.groups.slice() : [];
  } else if (a.type === 'DEL') {
    if (u) {
      clearDetachedButtonSignals(a);
      a.points.forEach(function (pt) { points.set(key(pt.gx, pt.gy), pt); });
      a.segments.forEach(function (s) { segments.push(s); });
      a.decos.forEach(function (d) { decorations.set(key(d.gx, d.gy), d); });
    } else {
      a.points.forEach(function (pt) { points.delete(key(pt.gx, pt.gy)); });
      a.segments.forEach(function (s) { segments = segments.filter(function (x) { return x !== s; }); });
      a.decos.forEach(function (d) { decorations.delete(key(d.gx, d.gy)); });
      detachDeletedButtonSignals(a);
    }
  } else if (a.type === 'MOVE') {
    var mult = u ? -1 : 1;
    if (u) {
      a.points.forEach(function (p) { p.obj.gx = p.ox; p.obj.gy = p.oy; });
      a.segments.forEach(function (s) { s.obj.ax = s.oax; s.obj.ay = s.oay; s.obj.bx = s.obx; s.obj.by = s.oby; });
      a.decos.forEach(function (d) { d.obj.gx = d.ogx; d.obj.gy = d.ogy; });
    } else {
      a.points.forEach(function (p) { p.obj.gx = p.ox + a.dx; p.obj.gy = p.oy + a.dy; });
      a.segments.forEach(function (s) {
        s.obj.ax = s.oax + (s.moveA ? a.dx : 0); s.obj.ay = s.oay + (s.moveA ? a.dy : 0);
        s.obj.bx = s.obx + (s.moveB ? a.dx : 0); s.obj.by = s.oby + (s.moveB ? a.dy : 0);
      });
      a.decos.forEach(function (d) { d.obj.gx = d.ogx + a.dx; d.obj.gy = d.ogy + a.dy; });
    }
    var np = new Map(); points.forEach(function (v) { np.set(key(v.gx, v.gy), v); }); points = np;
    var nd = new Map(); decorations.forEach(function (v) { nd.set(key(v.gx, v.gy), v); }); decorations = nd;
    if (u) {
      (a.splitSegments || []).forEach(function (s) { segments = segments.filter(function (x) { return x !== s; }); });
      (a.replacedSegments || []).forEach(function (s) { if (!segments.includes(s)) segments.push(s); });
    } else {
      (a.replacedSegments || []).forEach(function (s) { segments = segments.filter(function (x) { return x !== s; }); });
      (a.splitSegments || []).forEach(function (s) { if (!segments.includes(s)) segments.push(s); });
    }
    if (selectCorner1) { selectCorner1.gx += mult * a.dx; selectCorner1.gy += mult * a.dy; }
    if (selectCorner2) { selectCorner2.gx += mult * a.dx; selectCorner2.gy += mult * a.dy; }
  } else if (a.type === 'EDIT_TEXT') {
    var t = a.target;
    if (t) {
      var txt = u ? a.oldText : a.newText, sz = u ? a.oldSize : a.newSize;
      if (a.kind === 'label') t.label = txt; else t.text = txt;
      t.fontSize = sz;
      if (a.kind === 'deco') t.align = u ? a.oldAlign : a.newAlign;
    }
  } else if (a.type === 'EDIT_TEXT_DIR') {
    a.point.textDir = u ? a.oldDir : a.newDir;
  } else if (a.type === 'DIR_ALL') {
    a.changes.forEach(function (c) { c.pt.textDir = u ? c.oldDir : a.newDir; });
  } else if (a.type === 'FONT_ALL') {
    a.changes.forEach(function (c) { c.obj.fontSize = u ? c.oldSize : a.newSize; });
  } else if (a.type === 'CHANGE_COLOR_SELECTION') {
    a.changes.forEach(function (c) {
      COLOR_PROPS.forEach(function (p) {
        var ov = c['old_' + p], nv = c['new_' + p];
        if (ov !== undefined || nv !== undefined) c.obj[p] = u ? ov : nv;
      });
    });
  } else if (a.type === 'SET_ARROW') {
    var val = u ? !a.newVal : a.newVal;
    if (a.isA) a.segment.arrowA = val; else a.segment.arrowB = val;
  } else if (a.type === 'SET_WIRE_ARROW') {
    a.changes.forEach(function (c) {
      var v = u ? c.old : c.nw;
      if (c.isA) c.seg.arrowA = v; else c.seg.arrowB = v;
    });
  } else if (a.type === 'SET_SPEED') {
    a.segment.speedInf = u ? a.oldVal : a.newVal;
  } else if (a.type === 'SPEED_ALL') {
    a.changes.forEach(function (c) { c.seg.speedInf = u ? c.old : a.newVal; });
  } else if (a.type === 'SET_AUTO_SPLIT_WIRE') {
    a.segment.autoSplitAtWire = u ? a.oldVal : a.newVal;
  } else if (a.type === 'SET_ATTACH_TARGET') {
    a.segment.attachToTarget = u ? a.oldVal : a.newVal;
  } else if (a.type === 'SET_WIRE_PROPERTY') {
    a.object[a.property] = u ? a.oldVal : a.newVal;
    if (a.property === 'ignoreAdjacentSignals') activeSignalCacheSignature = null;
  } else if (a.type === 'SET_WIRE_LAYER') {
    a.segment.layer = u ? a.oldVal : a.newVal;
  } else if (a.type === 'SET_WIRE_DISPLAY') {
    if (a.property === 'showWireLayers') wireShowLayers = u ? a.oldVal : a.newVal;
    else if (a.property === 'showWireSpeeds') wireShowSpeeds = u ? a.oldVal : a.newVal;
  } else if (a.type === 'SET_WIRE_MAGNETIZE') {
    wireMagnetizePoints = u ? a.oldVal : a.newVal;
  } else if (a.type === 'RESET_WIRE_DISPLAYS') {
    a.changes.forEach(function (c) { c.object[c.property] = u ? c.oldVal : false; });
    wireShowLayers = u ? a.oldShowWireLayers : false;
    wireShowSpeeds = u ? a.oldShowWireSpeeds : false;
  } else if (a.type === 'SET_INVERTER_MODE') {
    setInverterTemporaryMode(a.dec, u ? a.oldMode : a.newMode);
  } else if (a.type === 'SET_INVERTER_LINK_MODE') {
    setInverterLinkMode(a.dec, u ? a.oldMode : a.newMode);
  } else if (a.type === 'SET_MEMORY_SETTINGS') {
    Object.assign(a.dec, u ? a.oldSettings : a.newSettings);
    a.dec._memoryPendingSends = 0;
    a.dec._memoryNextSendAt = null;
    a.dec._memoryCredits = [];
  } else if (a.type === 'EDIT_INSTALLER') {
    a.dec.tg = safeClone(u ? a.oldTg : a.newTg);
    a.dec.item = safeClone(u ? a.oldItem : a.newItem);
  } else if (a.type === 'EDIT_GROUP') {
    var gv = u ? a.o : a.n;
    a.dec.g1 = gv.g1 ? safeClone(gv.g1) : null;
    a.dec.g2 = gv.g2 ? safeClone(gv.g2) : null;
    a.dec.gopt = safeClone(gv.gopt);
    a.dec.targets = (gv.targets || []).slice();
    if (a.regO) regRestore(u ? a.regO : a.regN);
    if (a.objs) a.objs.forEach(function (x) { x.obj.groups = (u ? x.o : x.n).slice(); });
  } else if (a.type === 'GROUPS_BULK') {
    a.items.forEach(function (x) { x.obj.groups = (u ? x.o : x.n).slice(); });
    if (a.regO) regRestore(u ? a.regO : a.regN);
  } else if (a.type === 'GROUPS') {
    a.obj.groups = (u ? a.o : a.n).slice();
    if (a.regO) regRestore(u ? a.regO : a.regN);
  } else if (a.type === 'CMD' || a.type === 'MOVE_OBJECT' || a.type === 'IMPORT_BUILD') {
    if (u) { for (var ci = a.ops.length - 1; ci >= 0; ci--) a.ops[ci].u(); }
    else a.ops.forEach(function (o) { o.d(); });
  } else if (a.type === 'EDIT_CMD') {
    a.dec.code = u ? a.o : a.n;
  } else if (a.type === 'CLEAR') {
    if (u) {
      points.clear(); a.points.forEach(function (v, k) { points.set(k, v); });
      segments = a.segments.slice();
      decorations.clear(); a.decos.forEach(function (v, k) { decorations.set(k, v); });
    } else { points.clear(); segments = []; decorations.clear(); lastPlaced = null; lastPlacedTxtKey = null; }
  } else if (a.type === 'CREATE_TEMPLATE' || a.type === 'COPY_TEMPLATE') {
    if (u) {
      var i1 = findTemplateIndex(a.uid); if (i1 !== -1) customSlots[i1] = null;
      if (placementMode && placementMode.type === 'custom' && customSlots[placementMode.index] == null) setPlacementMode(null);
    } else putTemplate(a.template, a.slot);
    renderCustomPanel();
  } else if (a.type === 'DELETE_TEMPLATE') {
    if (u) putTemplate(a.template, a.slot);
    else { var i2 = findTemplateIndex(a.uid); if (i2 !== -1) customSlots[i2] = null; }
    renderCustomPanel();
  } else if (a.type === 'DELETE_ALL_TEMPLATES') {
    for (var i = 0; i < LIBRARY_SIZE; i++) customSlots[i] = u ? a.oldSlots[i] : null;
    if (placementMode && placementMode.type === 'custom') setPlacementMode(null);
    renderCustomPanel();
  } else if (a.type === 'EDIT_TEMPLATE') {
    var i3 = findTemplateIndex(a.uid);
    if (i3 !== -1) { customSlots[i3] = u ? a.oldTpl : a.newTpl; renderCustomPanel(); }
  } else if (a.type === 'TOGGLE_BUTTON') {
    var dec = decorations.get(key(a.gx, a.gy));
    if (dec) dec.toggleState = u ? a.oldState : a.newState;
  }
}
/* ===== СЕТКА И ВИД ===== */
function worldToGrid(wx, wy) { return { gx: Math.round(wx / (CELL / 2)) / 2, gy: Math.round(wy / (CELL / 2)) / 2 }; }
function worldToCell(wx, wy) { return { gx: Math.floor(wx / CELL) + 0.5, gy: Math.floor(wy / CELL) + 0.5 }; }
function screenToWorld(cx, cy) { return { wx: (cx - view.x) / view.k, wy: (cy - view.y) / view.k }; }

var view = { x: 0, y: 0, k: 1 };
// Сетка в экранных координатах: без огромной текстуры SVG pattern и её обрезания при панорамировании.
function drawGrid() {
  var width = window.innerWidth, height = window.innerHeight, step = CELL * view.k;
  // На дальнем масштабе показываем каждую 2-ю, 4-ю и т.д. линию, сохраняя привязку к мировым координатам.
  while (step < 12) step *= 2;
  var x0 = ((view.x % step) + step) % step, y0 = ((view.y % step) + step) % step;
  var lines = [], dots = [], xs = [], ys = [];
  for (var ix = 0; x0 + ix * step <= width; ix++) {
    var x = x0 + ix * step; xs.push(x); lines.push('M' + x + ',0V' + height);
  }
  for (var iy = 0; y0 + iy * step <= height; iy++) {
    var y = y0 + iy * step; ys.push(y); lines.push('M0,' + y + 'H' + width);
  }
  if (CELL * view.k >= 24) {
    var r = Math.min(1.4, 1.4 * view.k);
    xs.forEach(function (x) { ys.forEach(function (y) {
      dots.push('M' + (x - r) + ',' + y + 'a' + r + ',' + r + ' 0 1,0 ' + (r * 2) + ',0a' + r + ',' + r + ' 0 1,0 ' + (-r * 2) + ',0');
    }); });
  }
  $('gridLines').setAttribute('d', lines.join(''));
  $('gridDots').setAttribute('d', dots.join(''));
}
function applyView() {
  world.setAttribute('transform', 'translate(' + view.x + ',' + view.y + ') scale(' + view.k + ')');
  drawGrid();
}
function centerOn(gx, gy, k) { view.k = k; view.x = window.innerWidth / 2 - gx * CELL * k; view.y = window.innerHeight / 2 - gy * CELL * k; applyView(); }
function zoomAt(cx, cy, f) {
  var k = Math.max(MIN_K, Math.min(MAX_K, view.k * f));
  var wx = (cx - view.x) / view.k, wy = (cy - view.y) / view.k;
  view.k = k; view.x = cx - wx * k; view.y = cy - wy * k; applyView();
}

function getSelectionRect() {
  if (!selectCorner1 || !selectCorner2) return null;
  return { x1: Math.min(selectCorner1.gx, selectCorner2.gx), y1: Math.min(selectCorner1.gy, selectCorner2.gy),
           x2: Math.max(selectCorner1.gx, selectCorner2.gx), y2: Math.max(selectCorner1.gy, selectCorner2.gy) };
}
function isInRect(px, py, r) { return r ? (px >= r.x1 && px <= r.x2 && py >= r.y1 && py <= r.y2) : false; }

// отрезок в выделении целиком; для стрелки-провода достаточно середины
function segSel(s, r) {
  if (!r) return false;
  var a = isInRect(s.ax, s.ay, r), b = isInRect(s.bx, s.by, r);
  if (a && b) return true;
  return !!s.isWire && isInRect((s.ax + s.bx) / 2, (s.ay + s.by) / 2, r);
}
function segMoveFlags(s, r) {
  if (!r) return { a: false, b: false };
  var a = isInRect(s.ax, s.ay, r), b = isInRect(s.bx, s.by, r);
  if (s.isWire && !a && !b && isInRect((s.ax + s.bx) / 2, (s.ay + s.by) / 2, r)) return { a: true, b: true };
  if (s.isWire) {
    if (s.attachToTarget === false) { a = false; b = false; }
  }
  return { a: a, b: b };
}

function labelFontSize(pt) { return (pt && pt.fontSize != null) ? pt.fontSize : textBaseFont; }
function decoFontSize(d) { return (d && d.fontSize != null) ? d.fontSize : textBaseFont; }

function getLabelOffset(pt) {
  if (pt.noDot) return { dx: 0, dy: 0 };
  switch (pt.textDir || 'up') {
    case 'down': return { dx: 0, dy: 24 };
    case 'left': return { dx: -28, dy: 0 };
    case 'right': return { dx: 28, dy: 0 };
    default: return { dx: 0, dy: -20 };
  }
}
function labelMetrics(pt) {
  var lines = String(pt.label || '1').split('\n'), maxLen = 0;
  for (var i = 0; i < lines.length; i++) if (lines[i].length > maxLen) maxLen = lines[i].length;
  var fs = labelFontSize(pt), lineH = fs * 1.15, totalH = lines.length * lineH;
  var off = getLabelOffset(pt);
  return { lines: lines, fs: fs, lineH: lineH, totalH: totalH, hitW: Math.max(34, maxLen * fs * 0.62 + 12),
           hitH: Math.max(LABEL_HIT_H, totalH + 8), ox: off.dx, oy: off.dy };
}
function decoTextBounds(dec) {
  var ccx = dec.gx * CELL, ccy = dec.gy * CELL;
  var lines = String(dec.text || 'txt').split('\n'), maxLen = 0;
  for (var i = 0; i < lines.length; i++) if (lines[i].length > maxLen) maxLen = lines[i].length;
  var fs = decoFontSize(dec), lineH = fs * 1.2, totalH = lines.length * lineH;
  var textW = Math.max(8, maxLen * fs * 0.62), align = dec.align || 'center', pad = 8;
  return { x1: align === 'left' ? ccx - pad : ccx - textW / 2 - pad, y1: ccy - totalH / 2 - pad,
           x2: align === 'left' ? ccx + textW + pad : ccx + textW / 2 + pad, y2: ccy + totalH / 2 + pad };
}
/* ===== АКТИВНОСТЬ КНОПОК, ИНВЕРТОРОВ И ПРОВОДОВ =====
   Сигнал бежит по стрелкам-проводам со скоростью SIGNAL_SPEED клеток/сек (или мгновенно при speedInf)
   и мгновенно передаётся «рядом» (радиус PROX) от кнопки и блоков провода.
   Блоки провода рядом образуют «скопление»: стрелка внутри одного скопления только рисует огонёк и цикл не создаёт.
   Сигнал - «пакеты» интервалов [начало, конец) на каждом блоке; пакет, уже покрытый имеющимся, отбрасывается.
   Установщик и группа получают пакеты как конечный узел. «Выйти из цикла» сбрасывает _on/_off кнопки. */
function segTimeMs(s) {
  if (s.speedInf) return 0;
  return Math.hypot(s.bx - s.ax, s.by - s.ay) / SIGNAL_SPEED * 1000;
}
function proxNodes(d) {
  var out = [];
  for (var dx = -PROX; dx <= PROX; dx += 0.5) {
    for (var dy = -PROX; dy <= PROX; dy += 0.5) {
      if (dx === 0 && dy === 0) continue;
      var n = decorations.get(key(d.gx + dx, d.gy + dy));
      if (n && isNode(n.type)) out.push(n);
    }
  }
  return out;
}
function signalProxNodes(d) {
  if (!d || d.type === 'wire' && d.ignoreAdjacentSignals) return [];
  return proxNodes(d).filter(function (n) { return n.type !== 'wire' || !n.ignoreAdjacentSignals; });
}
function wireDisplayPropertyEnabled(property) {
  if (property === 'showWireLayers') return !!wireShowLayers;
  if (property === 'showWireSpeeds') return !!wireShowSpeeds;
  return false;
}
function wireLayerOf(s) {
  var n = Number(s && s.layer);
  return Number.isSafeInteger(n) && n >= 1 ? n : 1;
}
function wireMaxLayer() {
  var max = 1;
  segments.forEach(function (s) { if (s.isWire) max = Math.max(max, wireLayerOf(s)); });
  return max;
}
function wireLayerColor(layer, maxLayer) {
  var stops = ['#8e24aa', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5'];
  var layerNum = Number.isSafeInteger(layer) && layer >= 1 ? layer : 1;
  var t = maxLayer <= 1 ? 0 : clamp((layerNum - 1) / (maxLayer - 1), 0, 1) * (stops.length - 1);
  var i = Math.min(stops.length - 2, Math.floor(t)), f = t - i;
  var a = stops[i].slice(1), b = stops[i + 1].slice(1), rgb = [];
  for (var c = 0; c < 3; c++) rgb.push(Math.round(parseInt(a.slice(c * 2, c * 2 + 2), 16) * (1 - f) + parseInt(b.slice(c * 2, c * 2 + 2), 16) * f));
  return '#' + rgb.map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
}
function wireLayerStroke(fill) {
  var rgb = fill.slice(1).match(/.{2}/g).map(function (v) { return parseInt(v, 16); });
  return '#' + rgb.map(function (v) { return Math.round(v * 0.52).toString(16).padStart(2, '0'); }).join('');
}
function wireTopLayerFor(ax, ay, bx, by) {
  var x1 = Math.min(ax, bx), x2 = Math.max(ax, bx), y1 = Math.min(ay, by), y2 = Math.max(ay, by), max = 0;
  segments.forEach(function (s) {
    if (!s.isWire) return;
    var sx1 = Math.min(s.ax, s.bx), sx2 = Math.max(s.ax, s.bx), sy1 = Math.min(s.ay, s.by), sy2 = Math.max(s.ay, s.by);
    if (sx2 < x1 || sx1 > x2 || sy2 < y1 || sy1 > y2) return;
    max = Math.max(max, wireLayerOf(s));
  });
  return max >= Number.MAX_SAFE_INTEGER ? max : max + 1;
}
function initialWireLayer(ax, ay, bx, by) { return wireCreateTopLayer ? wireTopLayerFor(ax, ay, bx, by) : 1; }
function buildClusters() {
  var parent = new Map();
  function find(x) {
    while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); }
    return x;
  }
  decorations.forEach(function (d) { if (d.type === 'wire') { var k = key(d.gx, d.gy); parent.set(k, k); } });
  decorations.forEach(function (d) {
    if (d.type !== 'wire') return;
    var k = key(d.gx, d.gy);
    signalProxNodes(d).forEach(function (n) {
      if (n.type !== 'wire') return;
      var a = find(k), b = find(key(n.gx, n.gy));
      if (a !== b) parent.set(a, b);
    });
  });
  var res = new Map();
  parent.forEach(function (_, k) { res.set(k, find(k)); });
  return res;
}
function buildAdj() {
  var adj = new Map(), cl = buildClusters();
  function add(k, to, w) { var l = adj.get(k); if (!l) { l = []; adj.set(k, l); } l.push({ to: to, w: w }); }
  segments.forEach(function (s) {
    if (!s.isWire) return;
    var ka = key(s.ax, s.ay), kb = key(s.bx, s.by);
    if (cl.has(ka) && cl.has(kb) && cl.get(ka) === cl.get(kb)) return;
    add(ka, kb, segTimeMs(s));
  });
  decorations.forEach(function (d) {
    if (d.type !== 'wire' && d.type !== 'inverter' && d.type !== 'memory') return;
    var k = key(d.gx, d.gy);
    signalProxNodes(d).forEach(function (n) { add(k, key(n.gx, n.gy), 0); });
  });
  return adj;
}
function buttonHasCycle(b) {
  var adj = buildAdj(), seen = new Set(), stack = [];
  var sourceKey = key(b.gx, b.gy);
  signalProxNodes(b).forEach(function (n) { var k = key(n.gx, n.gy); if (!seen.has(k)) { seen.add(k); stack.push(k); } });
  (adj.get(sourceKey) || []).forEach(function (e) { if (!seen.has(e.to)) { seen.add(e.to); stack.push(e.to); } });
  while (stack.length) {
    var u0 = stack.pop();
    (adj.get(u0) || []).forEach(function (e) { if (!seen.has(e.to)) { seen.add(e.to); stack.push(e.to); } });
  }
  function reach(from, target) {
    var vis = new Set([from]), st = [from];
    while (st.length) {
      var x = st.pop();
      if (x === target) return true;
      (adj.get(x) || []).forEach(function (e) { if (!vis.has(e.to)) { vis.add(e.to); st.push(e.to); } });
    }
    return false;
  }
  var found = false;
  seen.forEach(function (u) {
    if (found) return;
    (adj.get(u) || []).forEach(function (e) {
      if (found || e.w <= 0) return;
      if (reach(e.to, u)) found = true;
    });
  });
  return found;
}

function heapPush(h, ev) {
  h.push(ev);
  var i = h.length - 1;
  while (i > 0) {
    var p = (i - 1) >> 1;
    if (h[p].a <= h[i].a) break;
    var t = h[p]; h[p] = h[i]; h[i] = t; i = p;
  }
}
function heapPop(h) {
  var top = h[0], last = h.pop();
  if (h.length) {
    h[0] = last;
    var i = 0, n = h.length;
    for (;;) {
      var l = 2 * i + 1, r = l + 1, m = i;
      if (l < n && h[l].a < h[m].a) m = l;
      if (r < n && h[r].a < h[m].a) m = r;
      if (m === i) break;
      var t = h[m]; h[m] = h[i]; h[i] = t; i = m;
    }
  }
  return top;
}
function mergeRanges(r) {
  if (r.length < 2) return r;
  r = r.slice().sort(function (p, q) { return p[0] - q[0]; });
  var out = [[r[0][0], r[0][1]]];
  for (var i = 1; i < r.length; i++) {
    var l = out[out.length - 1];
    if (r[i][0] <= l[1] + 1e-4) { if (r[i][1] > l[1]) l[1] = r[i][1]; }
    else out.push([r[i][0], r[i][1]]);
  }
  return out;
}

var activeSignalCacheSignature = null, activeSignalCacheUntil = 0;
var detachedButtonSignals = [];
function detachDeletedButtonSignals(action) {
  if (!action || action.type !== 'DEL') return;
  action.detachedButtonSignals = [];
  var now = performance.now(), removedSegments = action.segments || [];
  (action.decos || []).forEach(function (button) {
    if (!button || button.type !== 'button') return;
    var on = !!(button.toggleState || button.pulse);
    if (on) {
      if (button._on == null || button._off != null) button._on = now;
      button._off = null;
    } else if (button._on != null && button._off == null) button._off = now;
    if (button._on == null) return;
    var source = Object.assign({}, button);
    source.oid = ensureOid(button);
    source.toggleState = false;
    source._pt = null;
    source._detachedSignalOrigin = button;
    var outgoing = removedSegments.filter(function (segment) {
      return segment && segment.isWire && segment.ax === button.gx && segment.ay === button.gy;
    });
    var record = { source: source, segments: outgoing.slice(), finished: false };
    source._detachedSignalRecord = record;
    action.detachedButtonSignals.push(record);
    detachedButtonSignals.push(record);
    outgoing.forEach(function (segment) {
      segment._detachedSignalRuntime = true;
      if (!segments.includes(segment)) segments.push(segment);
    });
  });
  if (action.detachedButtonSignals.length) activeSignalCacheSignature = null;
}
function clearDetachedButtonSignals(action) {
  var records = action && Array.isArray(action.detachedButtonSignals) ? action.detachedButtonSignals : [];
  if (!records.length) { if (action) action.detachedButtonSignals = []; return; }
  var removed = new Set(records), ownedSegments = new Set(), retainedSegments = new Set();
  records.forEach(function (record) { record.finished = true; record.segments.forEach(function (segment) { ownedSegments.add(segment); }); });
  detachedButtonSignals.forEach(function (record) {
    if (removed.has(record)) return;
    record.segments.forEach(function (segment) { retainedSegments.add(segment); });
  });
  detachedButtonSignals = detachedButtonSignals.filter(function (record) { return !removed.has(record); });
  ownedSegments.forEach(function (segment) { if (!retainedSegments.has(segment)) delete segment._detachedSignalRuntime; });
  segments = segments.filter(function (segment) { return !ownedSegments.has(segment) || retainedSegments.has(segment); });
  action.detachedButtonSignals = [];
  activeSignalCacheSignature = null;
}
function finishDetachedButtonSignal(record) {
  if (!record || record.finished) return;
  record.finished = true;
  detachedButtonSignals = detachedButtonSignals.filter(function (item) { return item !== record; });
  var retainedSegments = new Set();
  detachedButtonSignals.forEach(function (item) { item.segments.forEach(function (segment) { retainedSegments.add(segment); }); });
  record.segments.forEach(function (segment) { if (!retainedSegments.has(segment)) delete segment._detachedSignalRuntime; });
  segments = segments.filter(function (segment) { return !record.segments.includes(segment) || retainedSegments.has(segment); });
  if (record.source && record.source._detachedSignalOrigin) {
    record.source._detachedSignalOrigin._on = null;
    record.source._detachedSignalOrigin._off = null;
  }
}
function setInverterTemporaryMode(dec, enabled) {
  if (!dec || dec.type !== 'inverter') return;
  dec.temporaryInversion = !!enabled;
  dec._signalKey = key(dec.gx, dec.gy);
  dec._runs = [];
  dec._outputOn = false;
  dec._tempUntil = null;
  dec._tempExpired = false;
  dec._lastTempInputAt = null;
  dec._tempDirectInputOn = false;
  activeSignalCacheSignature = null;
}
function setInverterLinkMode(dec, enabled) {
  if (!dec || dec.type !== 'inverter') return;
  dec.invertOtherInverters = !!enabled;
  activeSignalCacheSignature = null;
}

function recomputeActive() {
  var now = performance.now(), inverters = [], memories = [], buttonSources = [], signature = [];
  // Состояние кнопок и краткий ключ сети проверяются перед тяжёлым поиском.
  // Когда сигнал уже установился, обычный перерендер интерфейса не должен
  // повторно обходить все маршруты и циклы от постоянно включённых инверторов.
  segments.forEach(function (s) {
    if (s.isWire) {
      var wirePosition = s.ax + ',' + s.ay + '>' + s.bx + ',' + s.by;
      if (s._signalRouteKey !== wirePosition) { s._signalRouteKey = wirePosition; s._signalBornAt = now; }
      signature.push('w:' + s.ax + ',' + s.ay + '>' + s.bx + ',' + s.by + ':' + !!s.speedInf);
    }
  });
  decorations.forEach(function (d) {
    if (d.type === 'button') {
      var on = !!(d.toggleState || d.pulse);
      if (on) { if (d._on == null || d._off != null) { d._on = now; d._off = null; } }
      else if (d._on != null && d._off == null) d._off = now;
      d.isActive = on;
      buttonSources.push(d);
      signature.push('b:' + key(d.gx, d.gy) + ':' + on + ':' + d._on + ':' + d._off + ':' + (d._signalPulseSerial || 0));
    } else if (isNode(d.type)) {
      if (d.type === 'inverter') {
        var position = key(d.gx, d.gy);
        if (d._signalKey !== position) {
          d._signalKey = position; d._runs = []; d._outputOn = false;
          d._tempUntil = null; d._tempExpired = false; d._lastTempInputAt = null;
          d._tempDirectInputOn = false; d._disabledByInverter = false;
        }
        inverters.push(d);
        signature.push('i:' + position + ':' + !!d.temporaryInversion + ':' + !!d.invertOtherInverters + ':' + d._tempUntil + ':' + d._lastTempInputAt + ':' + !!d._tempExpired);
      } else if (d.type === 'memory') {
        var memoryPosition = key(d.gx, d.gy);
        if (d._memoryKey !== memoryPosition) {
          if (d._memoryKey != null || d._memoryBornAt == null) d._memoryBornAt = now;
          d._memoryKey = memoryPosition; d._memorySeen = new Map(); d._memoryCredits = [];
          d._memoryRuns = []; d._memoryPendingSends = 0; d._memoryNextSendAt = null; d._memoryGlowUntil = 0;
        }
        d.memoryCharge = Math.max(0, Math.floor(d.memoryCharge || 0));
        memories.push(d);
        signature.push('m:' + memoryPosition + ':' + d.memoryCharge + ':' + d._memoryPendingSends + ':' + d._memoryNextSendAt);
      } else {
        if (d.type === 'piston') {
          var pistonPosition = key(d.gx, d.gy);
          if (d._pistonKey !== pistonPosition) {
            var pistonWasTracked = d._pistonKey != null;
            d._pistonKey = pistonPosition; d._pistonBornAt = now; d._pistonSeen = d._pistonSeen || new Map();
            d._pistonMovedAt = pistonWasTracked ? now : null;
          }
          if (!Number.isSafeInteger(d._pistonQueue)) d._pistonQueue = 0;
          signature.push('p:' + pistonPosition + ':' + (d._pistonQueue || 0) + ':' + (d._pistonMoveAt != null && now < d._pistonMoveAt + 1000 ? 'moving' : 'settled'));
        } else signature.push('n:' + d.type + ':' + key(d.gx, d.gy) + (d.type === 'wire' ? ':' + !!d.ignoreAdjacentSignals : ''));
      }
    }
  });
  detachedButtonSignals.forEach(function (record) {
    if (!record || record.finished || !record.source) return;
    var d = record.source;
    if (d._detachedSignalOrigin) d.pulse = !!d._detachedSignalOrigin.pulse;
    var on = !!d.pulse;
    if (on) { if (d._on == null || d._off != null) { d._on = now; d._off = null; } }
    else if (d._on != null && d._off == null) d._off = now;
    d.isActive = on;
    buttonSources.push(d);
    signature.push('bd:' + ensureOid(d) + ':' + key(d.gx, d.gy) + ':' + on + ':' + d._on + ':' + d._off);
  });
  var signalSignature = signature.join('|');
  var temporaryDeadlineReached = inverters.some(function (d) {
    return d.temporaryInversion && d._tempUntil != null && now >= d._tempUntil && !d._tempExpired;
  });
  var memoryDeadlineReached = memories.some(function (d) {
    return d._memoryPendingSends > 0 && d._memoryNextSendAt != null && now >= d._memoryNextSendAt;
  });
  if (signalSignature === activeSignalCacheSignature && now >= activeSignalCacheUntil && !temporaryDeadlineReached && !memoryDeadlineReached) return false;

  animUntil = 0;
  var clusters = buildClusters();
  var outMap = new Map(), inverterInputs = new Set(), inverterInputsFromInverter = new Set(), inverterInputStarts = new Map();
  segments.forEach(function (s) {
    if (!s.isWire) return;
    s.active = false; s.full = false; s.lit = null; s.pk = null;
    var k0 = key(s.ax, s.ay), l0 = outMap.get(k0);
    if (!l0) { l0 = []; outMap.set(k0, l0); }
    l0.push(s);
  });
  decorations.forEach(function (d) { if (isNode(d.type)) d.isActive = false; });
  function recordInverterInputStart(k, start) {
    var starts = inverterInputStarts.get(k);
    if (!starts) { starts = []; inverterInputStarts.set(k, starts); }
    if (starts.indexOf(start) === -1) starts.push(start);
  }
  function recordPistonInput(d, ev, sourceToken, sourceStart) {
    // Координаты меняются сразу, но новый сосед касается поршня лишь после секундного сдвига.
    var readyAt = d._pistonBornAt;
    if (d._pistonMoveAt != null) {
      var oldX = d.gx - d._pistonMoveDx, oldY = d.gy - d._pistonMoveDy;
      var from = ev.from && ev.from.split(','), oldNeighbor = from &&
        Math.abs(Number(from[0]) - oldX) <= PROX && Math.abs(Number(from[1]) - oldY) <= PROX;
      var oldArrow = (outMap.get(ev.from) || []).some(function (s) {
        return s.attachToTarget !== false && key(s.bx, s.by) === ev.k;
      });
      if (!oldNeighbor && !oldArrow) readyAt = Math.max(readyAt, d._pistonMoveAt + 1000);
    }
    if (now < readyAt || ev.b <= readyAt) return;
    var enteredActiveSignal = d._pistonMovedAt === d._pistonBornAt && ev.a <= now && ev.b > readyAt;
    if (sourceStart < d._pistonBornAt && !enteredActiveSignal) return;
    var seen = d._pistonSeen || (d._pistonSeen = new Map());
    if (seen.has(sourceToken)) return;
    seen.set(sourceToken, ev.a);
    if (seen.size > 4096) seen.delete(seen.keys().next().value);
    d._pistonQueue = (d._pistonQueue || 0) + 1;
  }
  function recordMemoryInput(d, ev, sourceToken) {
    if (ev.b <= d._memoryBornAt) return false;
    var seen = d._memorySeen, previous = seen.get(sourceToken);
    if (!previous || ev.a > previous.at + 1e-4) {
      var overflow = d.memoryLimit != null && d.memoryCharge >= d.memoryLimit;
      seen.set(sourceToken, { at: ev.a, overflow: overflow });
      if (seen.size > 8192) seen.delete(seen.keys().next().value);
      if (!overflow) {
        var hadCharge = d.memoryCharge > 0;
        if (d.memoryCharge < Number.MAX_SAFE_INTEGER) d.memoryCharge++;
        d._memoryCredits.push(ev.from || null);
        if (d._memoryCredits.length > 4096) d._memoryCredits.shift();
        d._memoryGlowUntil = now + 1000;
        if (hadCharge && !d.memoryNoOutput && (signalProxNodes(d).some(function (n) { return key(n.gx, n.gy) !== ev.from; }) ||
            (outMap.get(key(d.gx, d.gy)) || []).some(function (s) { return decorations.has(key(s.bx, s.by)) && key(s.bx, s.by) !== ev.from; }))) {
          d._memoryPendingSends++;
          if (d._memoryNextSendAt == null) d._memoryNextSendAt = now;
        }
      }
      previous = seen.get(sourceToken);
    }
    if (now >= ev.a && now < ev.b) d.isActive = true;
    if (ev.b !== INF && ev.b + 60 > animUntil) animUntil = ev.b + 60;
    return previous.overflow && !d.memoryNoOutput && d.memoryPassOverflow !== false;
  }
  function probeMemoryRoute(route, sourceKey) {
    var queue = [{ k: route.to, distance: 1 }], head = 0, seen = new Set(), best = null, fallbackDistance = 0;
    while (head < queue.length) {
      var step = queue[head++];
      if (seen.has(step.k) || step.k === sourceKey) continue;
      seen.add(step.k);
      var node = decorations.get(step.k);
      if (!node) continue;
      fallbackDistance = Math.max(fallbackDistance, step.distance);
      var adjacent = [];
      if (node.type === 'memory' && node.memoryNoOutput) continue;
      if (node.type === 'memory' && node.memoryLimit != null && node.memoryCharge >= node.memoryLimit && node.memoryPassOverflow === false) continue;
      if (node.type === 'memory' && (node.memoryLimit == null || node.memoryCharge < node.memoryLimit)) {
        if (!best || step.distance > best.distance) best = { available: true, distance: step.distance, target: node };
      }
      signalProxNodes(node).forEach(function (next) { adjacent.push(key(next.gx, next.gy)); });
      (outMap.get(step.k) || []).forEach(function (segment) { adjacent.push(key(segment.bx, segment.by)); });
      adjacent = adjacent.filter(function (nextKey, index, list) { return nextKey !== sourceKey && !seen.has(nextKey) && list.indexOf(nextKey) === index; });
      // Свободная промежуточная память не делает ветку доступной, если дальше
      // по ней нет свободного получателя: иначе заряд уходит в заполненный тупик.
      if (node.type !== 'wire' && node.type !== 'inverter' && node.type !== 'memory') {
        if (!best || step.distance > best.distance) best = { available: true, distance: step.distance, target: node };
      } else if (node.type === 'wire' && !adjacent.length) {
        if (!best || step.distance > best.distance) best = { available: true, distance: step.distance, target: node };
      }
      adjacent.forEach(function (nextKey) { queue.push({ k: nextKey, distance: step.distance + 1 }); });
    }
    return best || { available: false, distance: fallbackDistance, target: null };
  }
  function propagateSource(b, start, tEnd, inverterSource, memoryRoute, archivedSerial) {
    if (tEnd <= start) return;
    var heap = [], iv = new Map(), cnt = 0, endT = 0, capped = false;
    var sourceKey = key(b.gx, b.gy), sourceToken = ensureOid(b) + ':' + start + ':' + (memoryRoute ? memoryRoute.id : '') + ':' + (archivedSerial == null ? (b._signalPulseSerial || 0) : archivedSerial);
    function send(k, a, end) {
      var outs = outMap.get(k);
      if (!outs) return;
      outs.forEach(function (s) {
        if (memoryRoute && k === sourceKey && (memoryRoute.kind !== 'wire' || key(s.bx, s.by) !== memoryRoute.to)) return;
        if (end <= s._signalBornAt) return;
        var wireStart = Math.max(a, s._signalBornAt);
        var T = segTimeMs(s), tk = key(s.bx, s.by), tw = decorations.get(tk);
        if (!s.pk) s.pk = [];
        s.pk.push([wireStart, end, T]); if (end + T > endT) endT = end + T;
        if (tw && isWireEndpointType(tw.type)) {
          if (tw.type === 'wire' && clusters.has(tk) && clusters.get(tk) === clusters.get(k)) return;
          heapPush(heap, { k: tk, a: wireStart + T, b: end + T, from: k, viaArrow: true });
        }
      });
    }
    (memoryRoute ? (memoryRoute.kind === 'near' ? [decorations.get(memoryRoute.to)].filter(Boolean) : []) : signalProxNodes(b)).forEach(function (w0) {
      // Прямые связи инвертор↔инвертор решаются ниже последовательно, чтобы
      // взаимное соседство не гасило оба выхода и не создавало бесконечное мигание.
      if (inverterSource && w0.type === 'inverter') {
        // Выключенный инвертор становится проходным узлом для сигнала.
        if (w0._disabledByInverter) heapPush(heap, { k: key(w0.gx, w0.gy), a: start, b: tEnd, from: sourceKey });
        return;
      }
      heapPush(heap, { k: key(w0.gx, w0.gy), a: start, b: tEnd, from: sourceKey });
    });
    if (inverterSource || memoryRoute?.kind === 'wire' || b.type === 'button') send(sourceKey, start, tEnd);
    while (heap.length && heap[0].a <= now && cnt < MAX_EVENTS) {
      var ev = heapPop(heap); cnt++;
      var eventNode = decorations.get(ev.k);
      if (eventNode === b && memoryRoute && !ev.viaArrow) continue;
      if (eventNode && eventNode.type === 'piston') recordPistonInput(eventNode, ev, sourceToken, archivedSerial != null || b._signalPulseAt == null ? start : Math.max(start, b._signalPulseAt));
      if (eventNode && eventNode.type === 'memory' && !recordMemoryInput(eventNode, ev, sourceToken)) continue;
      if (eventNode && eventNode.type === 'inverter' && (!inverterSource ||
          (inverterSource !== eventNode && inverterSource.invertOtherInverters))) recordInverterInputStart(ev.k, ev.a);
      var list = iv.get(ev.k) || [], covered = false, i;
      for (i = 0; i < list.length; i++) {
        if (list[i][0] <= ev.a + 1e-6 && list[i][1] >= ev.b - 1e-6) { covered = true; break; }
      }
      if (covered) continue;
      var na = ev.a, nb = ev.b, rest = [];
      list.forEach(function (x) {
        if (x[0] <= nb + 1e-6 && x[1] >= na - 1e-6) { if (x[0] < na) na = x[0]; if (x[1] > nb) nb = x[1]; }
        else rest.push(x);
      });
      rest.push([na, nb]); iv.set(ev.k, rest);
      var cur = decorations.get(ev.k);
      if (cur && cur.type === 'inverter' && !cur._disabledByInverter) continue; // работающий инвертор поглощает вход
      // Управляющий сигнал отключает способность инвертора, но не проходит
      // через него дальше. Обычный сигнал выключенный инвертор проводит как блок провода.
      if (cur && cur.type === 'inverter' && cur._disabledByInverter && inverterSource && inverterSource.invertOtherInverters) continue;
      if (cur && (cur.type === 'wire' || cur.type === 'inverter' || cur.type === 'memory')) {
        signalProxNodes(cur).forEach(function (n) { heapPush(heap, { k: key(n.gx, n.gy), a: ev.a, b: ev.b, from: ev.k, viaArrow: !!ev.viaArrow }); });
      }
      send(ev.k, ev.a, ev.b);
    }
    if (cnt >= MAX_EVENTS) { heap.length = 0; capped = true; }
    iv.forEach(function (list, k) {
      var w = decorations.get(k); if (!w) return;
      list.forEach(function (x) {
        if (now >= x[0] && now < x[1]) {
          if (w.type === 'inverter') {
            if (!inverterSource) inverterInputs.add(k);
            else if (w !== inverterSource && inverterSource.invertOtherInverters) {
              inverterInputs.add(k);
              inverterInputsFromInverter.add(k);
            }
          }
          else w.isActive = true;
        }
        if (x[0] > now && x[0] + 60 > animUntil) animUntil = x[0] + 60;
        if (x[1] !== INF && x[1] + 60 > animUntil) animUntil = x[1] + 60;
      });
    });
    if (heap.length && now + 100 > animUntil) animUntil = now + 100;
    iv.forEach(function (list) { list.forEach(function (x) { if (x[1] > endT) endT = x[1]; }); });
    if (archivedSerial == null && !inverterSource && b._off != null && !capped && !heap.length && now > endT + 100) {
      b._on = null; b._off = null;
      if (b._detachedSignalRecord) finishDetachedButtonSignal(b._detachedSignalRecord);
    }
  }
  buttonSources.forEach(function (b) {
    if (b.type !== 'button') return;
    (b._buttonRuns || []).forEach(function (run) { propagateSource(b, run.start, run.end, null, null, run.serial); });
    if (b._on != null) propagateSource(b, b._on, b._off == null ? INF : b._off, null);
  });
  inverters.forEach(function (d) {
    (d._runs || []).forEach(function (run) { propagateSource(d, run[0], run[1], d); });
  });
  memories.forEach(function (d) {
    (d._memoryRuns || []).forEach(function (run) { propagateSource(d, run.start, run.end, null, run); });
  });
  memories.forEach(function (d) {
    if (!d.memoryNoOutput && d.memoryCharge > 0 && d._memoryPendingSends > 0) {
      var allRoutes = signalProxNodes(d).map(function (n) { return { kind: 'near', to: key(n.gx, n.gy) }; });
      (outMap.get(key(d.gx, d.gy)) || []).forEach(function (s) {
        if (decorations.has(key(s.bx, s.by))) allRoutes.push({ kind: 'wire', to: key(s.bx, s.by) });
      });
      var creditIndex = -1;
      for (var credit = 0; credit < d._memoryCredits.length; credit++) {
        if (allRoutes.some(function (route) { return route.to !== d._memoryCredits[credit]; })) { creditIndex = credit; break; }
      }
      if (creditIndex < 0 && d.memoryCharge > d._memoryCredits.length && allRoutes.length) creditIndex = d._memoryCredits.length;
      var from = creditIndex < d._memoryCredits.length ? d._memoryCredits[creditIndex] : null;
      var routes = creditIndex < 0 ? [] : allRoutes.filter(function (route) { return route.to !== from; });
      if (routes.length) {
        var sourceKey = key(d.gx, d.gy), probedRoutes = routes.map(function (route, index) {
          var probe = probeMemoryRoute(route, sourceKey);
          return { route: route, probe: probe, index: index };
        });
        var availableRoutes = probedRoutes.filter(function (item) { return item.probe.available; });
        // Если проверка не нашла свободных получателей, нельзя отправлять
        // импульс по исходному списку: это и вело к повторной подаче в полный блок.
        probedRoutes = availableRoutes;
        probedRoutes.sort(function (a, b) { return b.probe.distance - a.probe.distance || a.index - b.index; });
        routes = probedRoutes.map(function (item) { return item.route; });
      }
      if (!routes.length) { d._memoryPendingSends = 0; d._memoryNextSendAt = null; }
      else {
        if (d._memoryNextSendAt == null) d._memoryNextSendAt = now;
        if (now >= d._memoryNextSendAt) {
          var route = routes[(d._memoryRouteIndex || 0) % routes.length];
          d._memoryRouteIndex = ((d._memoryRouteIndex || 0) + 1) % routes.length;
          d.memoryCharge--;
          d._memoryPendingSends--;
          if (creditIndex < d._memoryCredits.length) d._memoryCredits.splice(creditIndex, 1);
          d._memoryRunSerial = (d._memoryRunSerial || 0) + 1;
          var run = { start: now, end: now + 1000, kind: route.kind, to: route.to, id: d._memoryRunSerial };
          d._memoryRuns.push(run);
          if (d._memoryRuns.length > 256) d._memoryRuns.shift();
          propagateSource(d, run.start, run.end, null, run);
          d._memoryNextSendAt = d._memoryPendingSends > 0 ? now + 1000 : null;
        }
      }
      if (d._memoryNextSendAt != null && d._memoryNextSendAt + 60 > animUntil && d._memoryNextSendAt > now) animUntil = d._memoryNextSendAt + 60;
    }
    if (now < d._memoryGlowUntil) {
      d.isActive = true;
      if (d._memoryGlowUntil + 60 > animUntil) animUntil = d._memoryGlowUntil + 60;
    }
  });
  var inverterChanged = false;
  var directInverterSources = new Map(), directIndegree = new Map(), directEdges = new Map();
  inverters.forEach(function (d) { directIndegree.set(key(d.gx, d.gy), 0); });
  inverters.forEach(function (source) {
    if (!source.invertOtherInverters) return;
    var sk = key(source.gx, source.gy), targets = [];
    signalProxNodes(source).forEach(function (target) {
      if (target.type !== 'inverter' || target === source) return;
      var tk = key(target.gx, target.gy), sources = directInverterSources.get(tk);
      if (!sources) { sources = []; directInverterSources.set(tk, sources); }
      sources.push(source);
      targets.push(tk);
      directIndegree.set(tk, (directIndegree.get(tk) || 0) + 1);
    });
    directEdges.set(sk, targets);
  });
  function inverterPositionOrder(a, b) { return a.gx - b.gx || a.gy - b.gy; }
  var availableInverters = inverters.filter(function (d) { return directIndegree.get(key(d.gx, d.gy)) === 0; }).sort(inverterPositionOrder);
  var orderedInverters = [];
  while (availableInverters.length) {
    var nextInverter = availableInverters.shift(), nextKey = key(nextInverter.gx, nextInverter.gy);
    orderedInverters.push(nextInverter);
    (directEdges.get(nextKey) || []).forEach(function (tk) {
      var degree = (directIndegree.get(tk) || 0) - 1;
      directIndegree.set(tk, degree);
      if (degree === 0) {
        var target = decorations.get(tk);
        if (target && target.type === 'inverter') availableInverters.push(target);
      }
    });
    availableInverters.sort(inverterPositionOrder);
  }
  // В цикле выбираем стабильный узел начала; обратные дуги в текущем проходе
  // игнорируются, чтобы взаимные инверторы не мигали и не зависели от порядка обхода.
  inverters.filter(function (d) { return orderedInverters.indexOf(d) === -1; }).sort(inverterPositionOrder).forEach(function (d) {
    orderedInverters.push(d);
  });
  var resolvedActiveInverters = new Set();
  orderedInverters.forEach(function (d) {
    var dk = key(d.gx, d.gy), directInverterInput = (directInverterSources.get(dk) || []).some(function (source) {
      return resolvedActiveInverters.has(key(source.gx, source.gy));
    });
    if (directInverterInput) {
      inverterInputs.add(dk);
      inverterInputsFromInverter.add(dk);
    }
    var hasInput = inverterInputs.has(dk), on, temporaryRetriggered = false;
    d._disabledByInverter = inverterInputsFromInverter.has(dk);
    if (d.temporaryInversion) {
      var starts = inverterInputStarts.get(dk) || [];
      starts.sort(function (a, b) { return a - b; });
      starts.forEach(function (signalStart) {
        if (d._lastTempInputAt == null || signalStart > d._lastTempInputAt + 1e-6) {
          d._lastTempInputAt = signalStart;
          d._tempUntil = signalStart + 1000;
          d._tempExpired = false;
          temporaryRetriggered = true;
        }
      });
      if (directInverterInput && !d._tempDirectInputOn && (d._lastTempInputAt == null || now > d._lastTempInputAt + 1e-6)) {
        d._lastTempInputAt = now;
        d._tempUntil = now + 1000;
        d._tempExpired = false;
        temporaryRetriggered = true;
      }
      d._tempDirectInputOn = directInverterInput;
      // Временный инвертор начинает работу при получении нового сигнала.
      // Пока окно открыто, выход активен; удерживаемый вход не запускает его повторно.
      on = !d._disabledByInverter && d._tempUntil != null && now < d._tempUntil;
      if (!on && d._tempUntil != null && now >= d._tempUntil) { d._tempUntil = null; d._tempExpired = true; }
      else if (on && d._tempUntil + 60 > animUntil) animUntil = d._tempUntil + 60;
    } else on = !hasInput;
    if (!!d._outputOn !== on) {
      if (on) {
        if (!d._runs) d._runs = [];
        d._runs.push([now, INF]);
        if (d._runs.length > 256) d._runs.shift();
      } else if (d._runs && d._runs.length) d._runs[d._runs.length - 1][1] = now;
      d._outputOn = on;
      inverterChanged = true;
    } else if (on && temporaryRetriggered) {
      // Повторный вход — новый импульс, даже если предыдущая секунда ещё идёт.
      if (d._runs && d._runs.length) d._runs[d._runs.length - 1][1] = now;
      d._runs.push([now, INF]);
      if (d._runs.length > 256) d._runs.shift();
      inverterChanged = true;
    }
    d.isActive = on;
    if (on) resolvedActiveInverters.add(key(d.gx, d.gy));
  });
  if (inverterChanged && now + 60 > animUntil) animUntil = now + 60;
  segments.forEach(function (s) {
    if (!s.isWire || !s.pk) return;
    var r = [];
    s.pk.forEach(function (p) {
      var a = p[0], b = p[1], T = p[2];
      if (b !== INF && now >= b + T) return;
      var hd = T === 0 ? (now >= a ? 1 : 0) : clamp((now - a) / T, 0, 1);
      var tl = (b === INF) ? 0 : (T === 0 ? (now >= b ? 1 : 0) : clamp((now - b) / T, 0, 1));
      if (hd > tl) r.push([tl, hd]);
      if (b !== INF && b + T + 60 > animUntil) animUntil = b + T + 60;
      if (b === INF && a + T + 60 > animUntil) animUntil = a + T + 60;
    });
    r = mergeRanges(r);
    s.lit = r; s.active = r.length > 0;
    s.full = r.length === 1 && r[0][0] <= 1e-4 && r[0][1] >= 1 - 1e-4;
  });
  activeSignalCacheSignature = inverterChanged ? null : signalSignature;
  activeSignalCacheUntil = animUntil;
  return true;
}

// установщик срабатывает по фронту активности; в первый кадр после загрузки только запоминает состояние
var oidCounter = 0;
function oidOf(o) { return o.isLabel ? o.pt.textId : o.oid; }
function ensureOid(o) {
  if (!oidOf(o)) {
    var id = 'o' + Date.now().toString(36) + '_' + (++oidCounter);
    if (o.isLabel) o.pt.textId = id; else o.oid = id;
  }
  return oidOf(o);
}
// объекты из списка триггера; удалённых с поля в нём просто нет
function targetObjs(ids) {
  if (!ids || !ids.length) return [];
  var set = new Set(ids);
  return allObjs().filter(function (o) { var id = oidOf(o); return id && set.has(id); });
}
function inArea(o, r) {
  if (o.ax != null) return isInRect(o.ax, o.ay, r) && isInRect(o.bx, o.by, r);
  return isInRect(o.gx, o.gy, r);
}
// сигнал пришёл на «Группы блоков»: новая группа из объектов области и списка
function groupTriggerArea(dec) {
  if (!dec.g1 || !dec.g2) return null;
  return { x1: Math.min(dec.g1.gx, dec.g2.gx), y1: Math.min(dec.g1.gy, dec.g2.gy),
    x2: Math.max(dec.g1.gx, dec.g2.gx), y2: Math.max(dec.g1.gy, dec.g2.gy) };
}
function fireGroupTrigger(dec) {
  var r = groupTriggerArea(dec);
  var picked = new Set(targetObjs(dec.targets));
  var members = allObjs().filter(function (o) { return picked.has(o) || (r && inArea(o, r)); });
  if (!members.length) { logOnly('Группы блоков: нет объектов для новой группы', '#fb8c00', dec.gx, dec.gy); return false; }
  var regO = regSnap(), n = nextGroupNum(groupReg);
  groupReg.set(n, { parent: null });
  var items = members.map(function (o) {
    var cur = (o.groups || []).slice(), nw = cur.concat(n);
    o.groups = nw;
    return { obj: o, o: cur, n: nw };
  });
  pushHistory({ type: 'GROUPS_BULK', items: items, regO: regO, regN: regSnap(), msg: 'Триггер создал группу #' + n + ': объектов ' + items.length, target: { gx: dec.gx, gy: dec.gy } });
  return true;
}
function pistonDirection(d) {
  var turn = ((Math.round((d.rotation || 0) / 90) % 4) + 4) % 4;
  return [[1, 0], [0, 1], [-1, 0], [0, -1]][turn];
}
function firePiston(d) {
  var now = performance.now();
  var current = d._pistonAnimAt == null ? (d.pistonExtended ? 1 : 0) :
    d._pistonAnimFrom + ((d.pistonExtended ? 1 : 0) - d._pistonAnimFrom) * clamp((now - d._pistonAnimAt) / 1000, 0, 1);
  if (!d.pistonExtended) {
    var dir = pistonDirection(d), dx = dir[0], dy = dir[1], chain = [];
    for (var n = 1; n <= 11; n++) {
      var block = decorations.get(key(d.gx + dx * n, d.gy + dy * n));
      if (!block) break;
      if (n > 10 || block.type === 'text') return false;
      chain.push(block);
    }
    if (chain.length === 10 && decorations.has(key(d.gx + dx * 11, d.gy + dy * 11))) return false;
    var before = cmdCapture(cmdBoard());
    chain.forEach(function (block) { decorations.delete(key(block.gx, block.gy)); });
    chain.forEach(function (block) {
      block.gx += dx; block.gy += dy;
      block._pistonMoveAt = now; block._pistonMoveDx = dx; block._pistonMoveDy = dy;
      decorations.set(key(block.gx, block.gy), block);
    });
    segments.forEach(function (segment) {
      if (!segment.isWire) return;
      var a = chain.some(function (block) { return block.gx - dx === segment.ax && block.gy - dy === segment.ay; });
      var b = chain.some(function (block) { return block.gx - dx === segment.bx && block.gy - dy === segment.by; });
      if (segment.attachToTarget === false) return;
      if (a) { segment.ax += dx; segment.ay += dy; }
      if (b) { segment.bx += dx; segment.by += dy; }
      if (a || b) {
        segment._pistonMoveAt = now;
        segment._pistonMoveAx = a ? dx : 0; segment._pistonMoveAy = a ? dy : 0;
        segment._pistonMoveBx = b ? dx : 0; segment._pistonMoveBy = b ? dy : 0;
      }
    });
    d.pistonExtended = true;
    d._pistonAnimFrom = current;
    d._pistonAnimAt = now;
    activeSignalCacheSignature = null;
    var after = cmdCapture(cmdBoard());
    pushHistory({ type: 'PISTON_PUSH', target: { gx: d.gx, gy: d.gy }, ops: [
      { u() { cmdRestore(before); }, d() { cmdRestore(after); } }
    ] });
  } else {
    d.pistonExtended = false;
    d._pistonAnimFrom = current;
    d._pistonAnimAt = now;
  }
  animUntil = Math.max(animUntil, now + 1000);
  return true;
}
function processInstallers() {
  var fired = false, list = [];
  if (instFirst) {
    instFirst = false;
    decorations.forEach(function (d) { if (d.type !== 'piston') d._was = !!d.isActive; });
  }
  decorations.forEach(function (d) { if (d.type === 'installer' || d.type === 'group' || d.type === 'command' || d.type === 'piston') list.push(d); });
  list.forEach(function (d) {
    var act = !!d.isActive;
    if (d.type === 'piston') {
      while (d._pistonQueue > 0) {
        d._pistonQueue--;
        if (firePiston(d)) fired = true;
      }
      if (d._pistonAnimAt != null && performance.now() < d._pistonAnimAt + 1000) animUntil = Math.max(animUntil, performance.now() + 60);
      d._was = act; return;
    }
    if (d.type === 'command') {
      if (act && !d._was && d.code) setTimeout(function () { runCommandBlock(d, { triggered: true }); }, 0);
      d._was = act; return;
    }
    if (d.type === 'group') {
      if (act && !d._was && d.gopt && d.gopt.next) fireGroupTrigger(d);
      d._was = act; return;
    }
    if (act && !d._was && d.tg && d.item) { if (installItem(d.item, d.tg.gx, d.tg.gy)) fired = true; }
    d._was = act;
  });
  return fired;
}
