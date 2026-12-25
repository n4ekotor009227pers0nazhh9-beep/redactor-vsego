/* ===== ОТРИСОВКА ===== */
function wireGeom(ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  var ux = dx / len, uy = dy / len;
  var tr = 20 / Math.max(Math.abs(ux), Math.abs(uy));
  var x1 = ax * CELL + ux * tr, y1 = ay * CELL + uy * tr, x2 = bx * CELL - ux * tr, y2 = by * CELL - uy * tr;
  return { x1: x1, y1: y1, wlen: (x2 - x1) * ux + (y2 - y1) * uy, ang: Math.atan2(uy, ux) * 180 / Math.PI };
}
function arrowEnds(s) {
  if (!s.isWire) {
    return { ax: s.ax * CELL, ay: s.ay * CELL, bx: s.bx * CELL, by: s.by * CELL, ang: Math.atan2(s.by - s.ay, s.bx - s.ax) * 180 / Math.PI };
  }
  var gm = wireGeom(s.ax, s.ay, s.bx, s.by), r = gm.ang * Math.PI / 180;
  return { ax: gm.x1, ay: gm.y1, bx: gm.x1 + Math.cos(r) * gm.wlen, by: gm.y1 + Math.sin(r) * gm.wlen, ang: gm.ang };
}
function findReverse(s) {
  for (var i = 0; i < segments.length; i++) {
    var r = segments[i];
    if (r !== s && r.isWire && r.ax === s.bx && r.ay === s.by && r.bx === s.ax && r.by === s.ay) return r;
  }
  return null;
}
function buildPairs(list) {
  var m = new Map(), idx = new Map();
  list.forEach(function (s) { if (s.isWire) idx.set(s.ax + ',' + s.ay + '>' + s.bx + ',' + s.by, s); });
  list.forEach(function (s) {
    if (!s.isWire || m.has(s)) return;
    var r = idx.get(s.bx + ',' + s.by + '>' + s.ax + ',' + s.ay);
    if (r && r !== s && !m.has(r)) {
      m.set(s, { rv: r, skip: false }); m.set(r, { rv: s, skip: true });
    }
  });
  return m;
}
function drawWireOutline(s, color, targetLayer, strokeWidth) {
  var gm = wireGeom(s.ax, s.ay, s.bx, s.by);
  if (gm.wlen < 3) return;
  var g = mk('g', { transform: 'translate(' + gm.x1 + ',' + gm.y1 + ') rotate(' + gm.ang + ')', 'pointer-events': 'none' });
  g.appendChild(mk('rect', { x: -5, y: -20, width: gm.wlen + 10, height: 40, rx: 6, fill: 'none', stroke: color,
    'stroke-width': strokeWidth || 2, 'stroke-dasharray': '6 4' }));
  (targetLayer || selectionG).appendChild(g);
}

function drawOrangeOutline(target) {
  var pad = 6, sw = 2, dash = '6 4', orange = '#ff9800';
  if (target.isPoint) {
    var pt = target.obj;
    selectionG.appendChild(mk('circle', { cx: pt.gx * CELL, cy: pt.gy * CELL, r: PT_R + pad, fill: 'none', stroke: orange, 'stroke-width': sw, 'stroke-dasharray': dash, 'pointer-events': 'none' }));
  } else if (target.isSegment) {
    var s = target.obj;
    if (s.isWire) { drawWireOutline(s, orange); return; }
    var x1 = Math.min(s.ax, s.bx) * CELL, y1 = Math.min(s.ay, s.by) * CELL, x2 = Math.max(s.ax, s.bx) * CELL, y2 = Math.max(s.ay, s.by) * CELL;
    var w = Math.max(x2 - x1, PT_R * 2), h = Math.max(y2 - y1, PT_R * 2), ccx = (x1 + x2) / 2, ccy = (y1 + y2) / 2;
    selectionG.appendChild(mk('rect', { x: ccx - w / 2 - pad, y: ccy - h / 2 - pad, width: w + pad * 2, height: h + pad * 2, rx: 4, fill: 'none', stroke: orange, 'stroke-width': sw, 'stroke-dasharray': dash, 'pointer-events': 'none' }));
  } else if (target.isDeco) {
    var dec = target.obj, b;
    if (dec.type === 'text') b = decoTextBounds(dec);
    else b = { x1: dec.gx * CELL - CELL / 2, y1: dec.gy * CELL - CELL / 2, x2: dec.gx * CELL + CELL / 2, y2: dec.gy * CELL + CELL / 2 };
    selectionG.appendChild(mk('rect', { x: b.x1 - pad, y: b.y1 - pad, width: b.x2 - b.x1 + pad * 2, height: b.y2 - b.y1 + pad * 2, rx: 6, fill: 'none', stroke: orange, 'stroke-width': sw, 'stroke-dasharray': dash, 'pointer-events': 'none' }));
  }
}
function drawColorHighlights() {
  if (instPick && instPick.mode === 'objects') instPick.sel.forEach(outlineObj);
  decorations.forEach(function (d) {
    if (d.type === 'group' && d.targets && (allPreview || previewSet.has(d)) && triggerHasPreview(d)) targetObjs(d.targets).forEach(outlineObj);
  });
  if (pendingDelete) {
    if (pendingDelete.kind === 'segment' && pendingDelete.segment.isWire) {
      drawWireOutline(pendingDelete.segment, '#1976d2');
    } else if (pendingDelete.kind === 'decoration' && pendingDelete.deco.type === 'wire' && pendingDelete.deco !== wireStartDeco && pendingDelete.deco !== wireEndDeco) {
      var d = pendingDelete.deco;
      selectionG.appendChild(mk('rect', { x: d.gx * CELL - 27, y: d.gy * CELL - 27, width: 54, height: 54, rx: 9,
        fill: 'none', stroke: '#1976d2', 'stroke-width': 2, 'stroke-dasharray': '6 4', 'pointer-events': 'none' }));
    }
  }
  if (!colorSession) return;
  colorSession.items.forEach(function (it) {
    if (it.kind === 'label') { outlineObj(textObj(it.obj)); return; }
    drawOrangeOutline({ isPoint: it.kind === 'point', isSegment: it.kind === 'segment', isDeco: it.kind === 'deco', obj: it.obj });
  });
}

function decoColors(dec, selected, fc) {
  var t = dec.type;
  if (selected) {
    if (t === 'button') return { fill: '#fff', stroke: SEL_COLOR };
    return { fill: SEL_COLOR, stroke: SEL_COLOR };
  }
  if (fc) {
    if (t === 'button' || t === 'wire' || t === 'inverter' || t === 'memory') return { fill: '#666', stroke: fc };
    return { fill: fc, stroke: fc };
  }
  if (t === 'button') return { fill: dec.isActive ? BTN_ACTIVE : (dec.color || BTN_FILL), stroke: dec.strokeColor || BTN_BASE };
  if (t === 'wire') return dec.isActive ? { fill: WIRE_ON_FILL, stroke: WIRE_ON_STROKE } : { fill: dec.color || WIRE_FILL, stroke: dec.strokeColor || WIRE_STROKE };
  if (t === 'memory') {
    var memoryBlocked = dec.memoryPassOverflow === false && !dec.memoryNoOutput;
    if (dec.memoryNoOutput) return { fill: '#e53935', stroke: '#8e1b1b' };
    if (memoryBlocked) return { fill: dec.isActive ? MEMORY_ON_FILL : (dec.color || MEMORY_FILL), stroke: '#8e1b1b' };
    return dec.isActive ? { fill: MEMORY_ON_FILL, stroke: MEMORY_ON_STROKE } : { fill: dec.color || MEMORY_FILL, stroke: dec.strokeColor || MEMORY_STROKE };
  }
  if (t === 'inverter') {
    if (dec._disabledByInverter) return { fill: INVERTER_DISABLED_FILL, stroke: INVERTER_DISABLED_STROKE };
    return dec.temporaryInversion
      ? { fill: INVERTER_TEMP_FILL, stroke: INVERTER_TEMP_STROKE }
      : { fill: dec.color || INVERTER_FILL, stroke: dec.strokeColor || INVERTER_STROKE };
  }
  if (t === 'installer') return { fill: dec.color || INST_FILL, stroke: dec.strokeColor || INST_STROKE };
  if (t === 'group') return { fill: dec.color || GRP_FILL, stroke: dec.strokeColor || GRP_STROKE };
  if (t === 'command') return { fill: dec.color || CMD_FILL, stroke: dec.strokeColor || CMD_STROKE };
  if (t === 'world') return { fill: dec.color || WORLD_TRIGGER_FILL, stroke: dec.strokeColor || WORLD_TRIGGER_STROKE };
  if (t === 'magnet') return { fill: dec.color || '#4054c8', stroke: dec.strokeColor || '#30384b' };
  if (t === 'drill') return { fill: dec.color || '#aeb7bd', stroke: dec.strokeColor || '#454f57' };
  if (t === 'piston') return { fill: dec.color || '#92979a', stroke: dec.strokeColor || '#454c50' };
  if (t === 'slime') return { fill: dec.color || '#b8f34e', stroke: dec.strokeColor || '#568d16' };
  if (t === 'text') return { fill: dec.color || '#fff', stroke: dec.strokeColor || '#000' };
  if (t === 'stick-vert' || t === 'stick-horiz') return { fill: dec.color || STICK_FILL, stroke: dec.strokeColor || STICK_STROKE };
  if (t === 'square' || t === 'circle' || t === 'triangle' || t === 'star' || t === 'diamond' || t === 'plus' || t === 'right-triangle') return { fill: dec.color || SHAPE_FILL, stroke: dec.strokeColor || SHAPE_STROKE };
  if (t === 'dots' || t === 'dots-9') return { fill: dec.color || '#222', stroke: dec.strokeColor || 'none' };
  return { fill: dec.color || '#222', stroke: dec.color || '#222' };
}

function drawDecoration(dec, selected, dx, dy, opts) {
  opts = opts || {};
  var ccx = (dec.gx + dx) * CELL, ccy = (dec.gy + dy) * CELL;
  if (dec._pistonMoveAt != null) {
    var travelLeft = 1 - clamp((performance.now() - dec._pistonMoveAt) / 1000, 0, 1);
    ccx -= travelLeft * dec._pistonMoveDx * CELL;
    ccy -= travelLeft * dec._pistonMoveDy * CELL;
  }
  var g = mk('g', { transform: 'translate(' + ccx + ',' + ccy + ')' });
  if (dec.rotation) g.setAttribute('transform', g.getAttribute('transform') + ' rotate(' + dec.rotation + ')');
  if (opts.opacity != null) g.setAttribute('opacity', opts.opacity);
  var col = decoColors(dec, selected, opts.forceColor), t = dec.type;

  if (t.indexOf('arrow-') === 0) {
    var angle = { 'arrow-up': 0, 'arrow-right': 90, 'arrow-down': 180, 'arrow-left': 270 }[t];
    g.appendChild(mk('path', { d: 'M 0 16 L 0 -15 M -9 -4 L 0 -15 L 9 -4', transform: 'rotate(' + angle + ')',
      fill: 'none', stroke: col.fill, 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  } else if (t === 'dots') {
    for (var i = -1; i <= 1; i++) g.appendChild(mk('circle', { cx: i * 13, cy: 0, r: 4.5, fill: col.fill, stroke: col.stroke, 'stroke-width': 2 }));
  } else if (t === 'dots-9') {
    for (var ix = -1; ix <= 1; ix++) for (var iy = -1; iy <= 1; iy++) g.appendChild(mk('circle', { cx: ix * 13, cy: iy * 13, r: 4.5, fill: col.fill, stroke: col.stroke, 'stroke-width': 2 }));
  } else if (t === 'square') {
    g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 1, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
  } else if (t === 'circle') {
    g.appendChild(mk('circle', { cx: 0, cy: 0, r: 21, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
  } else if (t === 'triangle') {
    g.appendChild(mk('polygon', { points: '0,-21 -21,19 21,19', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  } else if (t === 'star') {
    g.appendChild(mk('polygon', { points: '0,-22 5.2,-7.2 21,-6.8 8.5,3.8 12.8,20.2 0,11 -12.8,20.2 -8.5,3.8 -21,-6.8 -5.2,-7.2', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  } else if (t === 'diamond') {
    g.appendChild(mk('polygon', { points: '0,-21 21,0 0,21 -21,0', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  } else if (t === 'plus') {
    g.appendChild(mk('path', { d: 'M -6 -21 H 6 V -6 H 21 V 6 H 6 V 21 H -6 V 6 H -21 V -6 H -6 Z', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  } else if (t === 'right-triangle') {
    g.appendChild(mk('polygon', { points: '-21,-21 -21,21 21,21', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
  } else if (t === 'stick-vert') {
    g.appendChild(mk('rect', { x: -5, y: -22, width: 10, height: 44, rx: 2, fill: col.fill, stroke: col.stroke, 'stroke-width': 2.5 }));
  } else if (t === 'stick-horiz') {
    g.appendChild(mk('rect', { x: -22, y: -5, width: 44, height: 10, rx: 2, fill: col.fill, stroke: col.stroke, 'stroke-width': 2.5 }));
  } else if (t === 'button') {
    g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 3, fill: col.stroke, stroke: '#222', 'stroke-width': 3 }));
    g.appendChild(mk('circle', { cx: 0, cy: 0, r: 15, fill: col.fill }));
  } else if (t === 'wire') {
    var magnetMark = wireMagnetizePoints && !opts.forceColor;
    g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 1, fill: col.fill,
      stroke: magnetMark ? WIRE_MAGNET_STROKE : col.stroke, 'stroke-width': 3 }));
    if (magnetMark) g.appendChild(mk('rect', { x: -16, y: -16, width: 32, height: 32, rx: 1, fill: 'none',
      stroke: WIRE_STROKE, 'stroke-width': 2.5, 'pointer-events': 'none' }));
    if (dec.ignoreAdjacentSignals) g.appendChild(mk('path', { d: 'M -14 -5 H 4 V -12 L 17 0 L 4 12 V 5 H -14 Z', fill: '#fff', stroke: '#666', 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  } else if (t === 'memory') {
    var memoryBlocked = dec.memoryPassOverflow === false && !dec.memoryNoOutput;
    if (memoryBlocked) {
      g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 2, fill: MEMORY_STROKE, stroke: '#8e1b1b', 'stroke-width': 3 }));
      g.appendChild(mk('rect', { x: -16, y: -16, width: 32, height: 32, rx: 2, fill: col.fill, stroke: MEMORY_STROKE, 'stroke-width': 3 }));
    } else g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 1, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
    var memoryText = String(dec.memoryCharge || 0) + (dec.memoryLimit == null ? '' : '/' + formatMemoryLimit(dec.memoryLimit));
    var count = mk('text', { x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': Math.max(10, 22 - (memoryText.length - 1) * 2), 'font-weight': 600,
      'font-family': 'Arial, sans-serif', fill: '#fff', stroke: '#000', 'stroke-width': 1.5, 'paint-order': 'stroke', 'pointer-events': 'none' });
    if (memoryText.length > 3) { count.setAttribute('textLength', '30'); count.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    count.textContent = memoryText; g.appendChild(count);
  } else if (t === 'inverter') {
    g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 1, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
    var mark = mk('text', { x: 0, y: 1, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 22, 'font-weight': 600,
      'font-family': 'Arial, sans-serif', fill: '#fff', stroke: '#000', 'stroke-width': 1.5, 'paint-order': 'stroke', 'pointer-events': 'none' });
    mark.textContent = '!'; g.appendChild(mark);
  } else if (t === 'installer' || t === 'group') {
    var isGrp = (t === 'group');
    if (dec.isActive && !selected && !opts.forceColor) {
      g.appendChild(mk('circle', { cx: 0, cy: 7, r: 19, fill: 'none', stroke: isGrp ? GRP_ON : INST_ON, 'stroke-width': 3 }));
    }
    g.appendChild(mk('circle', { cx: 0, cy: 7, r: 14, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
    var fcI = opts.forceColor;
    var it = mk('text', { x: 0, y: -15.5, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9, 'font-weight': 700,
      'font-family': 'inherit', fill: fcI ? fcI : '#fff', stroke: fcI ? 'none' : '#000', 'stroke-width': 2.2, 'stroke-linejoin': 'round',
      'paint-order': 'stroke', 'pointer-events': 'none' });
    it.textContent = isGrp ? 'Группы блоков' : 'Установщик';
    g.appendChild(it);
  } else if (t === 'command') {
    if (dec.isActive && !selected && !opts.forceColor) g.appendChild(mk('rect', { x: -19, y: -12, width: 38, height: 38, rx: 6, fill: 'none', stroke: '#ff9800', 'stroke-width': 3 }));
    g.appendChild(mk('rect', { x: -14, y: -7, width: 28, height: 28, rx: 4, fill: col.fill, stroke: col.stroke, 'stroke-width': 3 }));
    var tt = mk('text', { x: 0, y: -15.5, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9, 'font-weight': 700, 'font-family': 'inherit', fill: '#fff', stroke: '#000', 'stroke-width': 2.2, 'paint-order': 'stroke', 'pointer-events': 'none' });
    tt.textContent = 'Командный блок'; g.appendChild(tt);
  } else if (t === 'world') {
    if (dec.isActive && !selected && !opts.forceColor) {
      g.appendChild(mk('polygon', { points: '0,-12 19,7 0,26 -19,7', fill: 'none', stroke: '#d81b60', 'stroke-width': 3.5, 'stroke-linejoin': 'round' }));
    }
    g.appendChild(mk('polygon', { points: '0,-7 14,7 0,21 -14,7', fill: col.fill, stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    var wt = mk('text', { x: 0, y: -15.5, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': 9, 'font-weight': 700,
      'font-family': 'inherit', fill: '#fff', stroke: '#000', 'stroke-width': 2.2, 'paint-order': 'stroke', 'pointer-events': 'none' });
    wt.textContent = 'Мировой триггер'; g.appendChild(wt);
  } else if (t === 'magnet') {
    const unifiedColor = !!(dec.color || selected || opts.forceColor);
    const magnetOuter = 'M -22 -21 H -11 V 0 C -11 6 -6 11 0 11 C 6 11 11 6 11 0 V -21 H 22 V 0 C 22 13 13 22 0 22 C -13 22 -22 13 -22 0 Z';
    const magnetLeft = 'M -22 -21 H -11 V 0 C -11 6 -6 11 0 11 V 22 C -13 22 -22 13 -22 0 Z';
    const magnetRight = 'M 11 -21 H 22 V 0 C 22 13 13 22 0 22 V 11 C 6 11 11 6 11 0 Z';
    const magnetGraphic = mk('g', { transform: 'translate(0,1.125) scale(.9)' });
    magnetGraphic.appendChild(mk('path', { d: magnetLeft, fill: unifiedColor ? col.fill : '#4054c8' }));
    magnetGraphic.appendChild(mk('path', { d: magnetRight, fill: unifiedColor ? col.fill : '#e62635' }));
    magnetGraphic.appendChild(mk('path', { d: magnetOuter, fill: 'none', stroke: col.stroke, 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    magnetGraphic.appendChild(mk('path', { d: 'M 0 11 V 22', fill: 'none', stroke: col.stroke, 'stroke-width': 1.5 }));
    magnetGraphic.appendChild(mk('rect', { x: -23, y: -25, width: 13, height: 8, rx: 1, fill: '#e6e9eb', stroke: col.stroke, 'stroke-width': 2 }));
    magnetGraphic.appendChild(mk('rect', { x: 10, y: -25, width: 13, height: 8, rx: 1, fill: '#e6e9eb', stroke: col.stroke, 'stroke-width': 2 }));
    g.appendChild(magnetGraphic);
  } else if (t === 'drill') {
    const drillGraphic = mk('g', { transform: 'scale(1.13) translate(-24,-22)' });
    drillGraphic.appendChild(mk("path", {"d": "M24 2L41 36Q24 41 7 36Z", "fill": col.fill, "stroke": col.stroke, "stroke-width": 2, "stroke-linejoin": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M24 3L24 38Q14 38 8 36Z", "fill": "#dce1e4"}));
    drillGraphic.appendChild(mk("path", {"d": "M24 3L40 36Q34 38 28 38Z", "fill": "#89949c"}));
    drillGraphic.appendChild(mk("path", {"d": "M18.5 12 Q24 14 28.0 9 L29.0 11 Q24 16 17.5 14 Z", "fill": "#cbd2d7", "stroke": "#4c5860", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M19.5 12.5 Q24 14 27.5 9.7", "fill": "none", "stroke": "#f1f3f4", "stroke-width": 0.7, "stroke-linecap": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M15.0 19 Q24 21 31.5 16 L32.5 18 Q24 23 14.0 21 Z", "fill": "#cbd2d7", "stroke": "#4c5860", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M16.0 19.5 Q24 21 31.0 16.7", "fill": "none", "stroke": "#f1f3f4", "stroke-width": 0.7, "stroke-linecap": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M11.5 26 Q24 28 35.0 23 L36.0 25 Q24 30 10.5 28 Z", "fill": "#cbd2d7", "stroke": "#4c5860", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M12.5 26.5 Q24 28 34.5 23.7", "fill": "none", "stroke": "#f1f3f4", "stroke-width": 0.7, "stroke-linecap": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M8.0 33 Q24 35 38.5 30 L39.5 32 Q24 37 7.0 35 Z", "fill": "#cbd2d7", "stroke": "#4c5860", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    drillGraphic.appendChild(mk("path", {"d": "M9.0 33.5 Q24 35 38.0 30.7", "fill": "none", "stroke": "#f1f3f4", "stroke-width": 0.7, "stroke-linecap": "round"}));
    drillGraphic.appendChild(mk("rect", {"x": 6, "y": 37, "width": 36, "height": 5, "rx": 1.3, "fill": "#a0a9af", "stroke": "#454f57", "stroke-width": 2}));
    drillGraphic.appendChild(mk("path", {"d": "M9 38.5H39", "stroke": "#e4e8eb", "stroke-width": 1}));
    g.appendChild(drillGraphic);
  } else if (t === 'piston') {
    const pistonOverride = !!(dec.color || selected || opts.forceColor);
    var pistonProgress = dec._pistonAnimAt == null ? (dec.pistonExtended ? 1 : 0) :
      dec._pistonAnimFrom + ((dec.pistonExtended ? 1 : 0) - dec._pistonAnimFrom) * clamp((performance.now() - dec._pistonAnimAt) / 1000, 0, 1);
    // Inner face: 29.25 units of stone and 9.75 units of wood (75/25).
    g.appendChild(mk('rect', {"x": -21, "y": -21, "width": 31.5, "height": 42, "rx": 2, "fill": col.fill, "stroke": col.stroke, "stroke-width": 3}));
    g.appendChild(mk('path', {"d": "M-18-18H-6L-4-12 -7-8H-18Z", "fill": pistonOverride ? col.stroke : "#7c898d", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-3-18H8V-7H-3L-2-12Z", "fill": pistonOverride ? col.stroke : "#adb5b4", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-18-5H-11L-8-1 -10 6H-18Z", "fill": pistonOverride ? col.stroke : "#a5afae", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-8-5H8V5L2 7 -7 4 -5-1Z", "fill": pistonOverride ? col.stroke : "#738389", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-18 9H-9L-5 13 -7 18H-18Z", "fill": pistonOverride ? col.stroke : "#7d8c91", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-6 10 2 9 8 8V18H-4Z", "fill": pistonOverride ? col.stroke : "#aab3b2", "stroke": pistonOverride ? col.stroke : "#4e5d63", "stroke-width": 1.2, "stroke-linejoin": "round"}));
    g.appendChild(mk('path', {"d": "M-16-16H-8 M0-16H6 M-16-3H-12 M-5-3H5 M-16 11H-11 M-2 12H5", "fill": "none", "stroke": pistonOverride ? col.fill : "#d2dad8", "stroke-width": 1, "stroke-linecap": "round"}));
    if (pistonProgress > 0) {
      g.appendChild(mk('rect', { x: 10, y: -4.5, width: 48 * pistonProgress, height: 9, rx: 1, fill: '#8f633b', stroke: '#5d442d', 'stroke-width': 2 }));
      g.appendChild(mk('path', { d: 'M 10 -3 H ' + (10 + 48 * pistonProgress), stroke: '#c6955d', 'stroke-width': 2 }));
    }
    var pistonHead = mk('g', { transform: 'translate(' + (48 * pistonProgress) + ',0)' });
    g.appendChild(pistonHead);
    pistonHead.appendChild(mk('rect', {"x": 10.5, "y": -19.5, "width": 10.5, "height": 39, "rx": 1, "fill": pistonOverride ? col.fill : "#bb874d", "stroke": "#654529", "stroke-width": 1.5}));
    pistonHead.appendChild(mk('path', {"d": "M9.75-19.5V19.5", "stroke": "#66503a", "stroke-width": 1.5}));
    pistonHead.appendChild(mk('path', {"d": "M12-17V17", "stroke": "#d6a86a", "stroke-width": 1.2}));
    pistonHead.appendChild(mk('path', {"d": "M17-17V17", "stroke": "#976735", "stroke-width": 1}));
    pistonHead.appendChild(mk('path', {"d": "M11-15H18V-11H11Z M11-2H18V2H11Z M11 11H18V15H11Z", "fill": "#c7d0d3", "stroke": "#58656b", "stroke-width": 1, "stroke-linejoin": "round"}));
    pistonHead.appendChild(mk('path', {"d": "M12-14H17 M12-1H17 M12 12H17", "stroke": "#edf1f1", "stroke-width": 0.7}));
  } else if (t === 'slime') {
    g.appendChild(mk('rect', { x: -21, y: -21, width: 42, height: 42, rx: 2, fill: col.fill, 'fill-opacity': .86, stroke: col.stroke, 'stroke-width': 3 }));
    g.appendChild(mk('path', { d: 'M -18 -13 H -5 M -18 -8 H -10', fill: 'none', stroke: dec.color || selected || opts.forceColor ? col.stroke : '#e7ffc1', 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: .9 }));
    g.appendChild(mk('circle', { cx: 9, cy: -13, r: 3, fill: '#d7fa84', opacity: .8 }));
    g.appendChild(mk('circle', { cx: -10, cy: 9, r: 4, fill: '#97db3c', opacity: .7 }));
    g.appendChild(mk('circle', { cx: 10, cy: 13, r: 5, fill: '#c9f376', opacity: .8 }));
  } else if (t === 'text') {
    var isEdited = (selectedDecoKey === key(dec.gx, dec.gy)) || (editorTarget && editorTarget.ref === dec);
    if (isEdited && !opts.forceColor) {
      var b = decoTextBounds(dec);
      g.appendChild(mk('rect', { x: b.x1 - dec.gx * CELL, y: b.y1 - dec.gy * CELL, width: b.x2 - b.x1, height: b.y2 - b.y1, rx: 6,
        fill: 'rgba(76,175,80,0.1)', stroke: '#4caf50', 'stroke-width': 2, 'stroke-dasharray': '6 4' }));
    }
    drawMultilineText(g, String(dec.text || 'txt'), 0, 0, decoFontSize(dec), col.fill, col.stroke, dec.align || 'center');
  }
  if (triggerIsConfigured(dec)) {
    // У установщика, групп и командного блока круг/квадрат поднят на 7 px,
    // поэтому знак настроенного триггера должен иметь тот же центр.
    const badgeY = (t === 'installer' || t === 'group' || t === 'command' || t === 'world') ? 7 : 0;
    const badge = mk('text', { x: 0, y: badgeY,
      'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 18,
      'font-weight': 800, fill: '#fff', stroke: '#888', 'stroke-width': 2,
      'paint-order': 'stroke', 'pointer-events': 'none', 'class': 'trigger-configured' });
    badge.textContent = '+'; g.appendChild(badge);
  }
  decoG.appendChild(g);
  return g;
}

function drawMultilineText(parent, text, cx, cy, fs, fillColor, strokeColor, align) {
  var lines = String(text).split('\n'), lineH = fs * 1.2, totalH = lines.length * lineH;
  var sy = cy - totalH / 2 + lineH / 2, sw = Math.max(1.5, fs * 0.12);
  var t = mk('text', { x: cx, y: 0, 'text-anchor': align === 'left' ? 'start' : 'middle', 'dominant-baseline': 'middle',
    'font-size': fs, 'font-weight': 700, 'font-family': 'inherit', fill: fillColor, stroke: strokeColor,
    'stroke-width': sw, 'stroke-linejoin': 'round', 'paint-order': 'stroke', 'pointer-events': 'none' });
  for (var j = 0; j < lines.length; j++) {
    var ts = mk('tspan', { x: cx, y: sy + j * lineH }); ts.textContent = lines[j].length ? lines[j] : ' '; t.appendChild(ts);
  }
  parent.appendChild(t);
}

function drawWireSeg(s, ax, ay, bx, by, sSel, fc, op, rv, displayFill) {
  var gm = wireGeom(ax, ay, bx, by), wlen = gm.wlen;
  if (wlen < 3) return;
  var hA = !!(s.arrowA || (rv && rv.arrowB)), hB = !!(s.arrowB || (rv && rv.arrowA));
  var ranges = [];
  if (!sSel && !fc) {
    if (s.lit) ranges = ranges.concat(s.lit);
    if (rv && rv.lit) rv.lit.forEach(function (r) { ranges.push([1 - r[1], 1 - r[0]]); });
    ranges = mergeRanges(ranges);
  }
  var lit = ranges.length > 0;
  var full = lit && ranges.length === 1 && ranges[0][0] <= 1e-4 && ranges[0][1] >= 1 - 1e-4;
  var fill, stroke;
  if (sSel) { fill = '#fff'; stroke = SEL_COLOR; }
  else if (fc) { fill = '#666'; stroke = fc; }
  else if (displayFill) { fill = displayFill; stroke = wireLayerStroke(displayFill); }
  else if (full) { fill = WIRE_ON_FILL; stroke = WIRE_ON_STROKE; }
  else { fill = s.color || WIRE_FILL; stroke = s.strokeColor || WIRE_STROKE; }
  var g = mk('g', { transform: 'translate(' + gm.x1 + ',' + gm.y1 + ') rotate(' + gm.ang + ')' });
  if (op != null) g.setAttribute('opacity', op);
  var AL = Math.min(16, wlen * ((hA && hB) ? 0.35 : 0.7));
  var bs = hA ? AL : 0, be = hB ? wlen - AL : wlen;
  var headBd = 'M ' + wlen + ' 0 L ' + (wlen - AL) + ' -9 L ' + (wlen - AL) + ' 9 Z';
  var headAd = 'M 0 0 L ' + AL + ' -9 L ' + AL + ' 9 Z';
  if (be - bs > 2.6) {
    g.appendChild(mk('rect', { x: bs + 1.25, y: -3.75, width: be - bs - 2.5, height: 7.5, fill: fill, stroke: stroke, 'stroke-width': 2.5, 'stroke-linejoin': 'miter' }));
  }
  if (hB) g.appendChild(mk('path', { d: headBd, fill: fill, stroke: stroke, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  if (hA) g.appendChild(mk('path', { d: headAd, fill: fill, stroke: stroke, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
  if (lit && !full) {
    ranges.forEach(function (r) {
      var e0 = Math.max(r[0] * wlen, bs), e1 = Math.min(r[1] * wlen, be);
      if (e1 - e0 > 2.6) {
        g.appendChild(mk('rect', { x: e0 + 1.25, y: -3.75, width: e1 - e0 - 2.5, height: 7.5, fill: WIRE_ON_FILL, stroke: WIRE_ON_STROKE, 'stroke-width': 2.5 }));
      }
      if (hB && r[1] >= 1 - 1e-4 && r[0] * wlen < wlen - AL + 1) {
        g.appendChild(mk('path', { d: headBd, fill: WIRE_ON_FILL, stroke: WIRE_ON_STROKE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      }
      if (hA && r[0] <= 1e-4 && r[1] * wlen > AL - 1) {
        g.appendChild(mk('path', { d: headAd, fill: WIRE_ON_FILL, stroke: WIRE_ON_STROKE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }));
      }
    });
  }
  segG.appendChild(g);
}

function wireDisplayEnabled(segment, reverse, property) {
  return wireDisplayPropertyEnabled(property);
}
function drawWireDisplayLabels(segment, showLayers, showSpeeds, ax = segment.ax, ay = segment.ay, bx = segment.bx, by = segment.by) {
  if (!showLayers && !showSpeeds) return;
  var dx = bx - ax, dy = by - ay, length = Math.hypot(dx, dy) || 1;
  var nx = -dy / length, ny = dx / length, cx = (ax + bx) * CELL / 2, cy = (ay + by) * CELL / 2;
  if (showLayers) drawMultilineText(labelsG, String(wireLayerOf(segment)), cx + nx * (showSpeeds ? 12 : 0), cy + ny * (showSpeeds ? 12 : 0), 12, '#fff', '#111', 'center');
  if (showSpeeds) {
    var speedText = segment.speedInf ? 'ω клеток/сек' : '5 клеток/сек', speedFill = segment.speedInf ? '#ffc107' : '#8e24aa';
    var fs = 10, tagW = speedText.length * fs * 0.64 + 12, tagH = 17, tx = cx - nx * (showLayers ? 12 : 0), ty = cy - ny * (showLayers ? 12 : 0);
    labelsG.appendChild(mk('rect', { x: tx - tagW / 2, y: ty - tagH / 2, width: tagW, height: tagH, rx: 5,
      fill: speedFill, stroke: wireLayerStroke(speedFill), 'stroke-width': 1, 'pointer-events': 'none' }));
    drawMultilineText(labelsG, speedText, tx, ty, fs, '#fff', '#111', 'center');
  }
}

function drawPlainSeg(s, ax, ay, bx, by, color, width, op) {
  var g = mk('g'); if (op != null) g.setAttribute('opacity', op);
  const ends = { x1: ax * CELL, y1: ay * CELL, x2: bx * CELL, y2: by * CELL, 'stroke-linecap': 'round' };
  if (s.strokeColor) g.appendChild(mk('line', { ...ends, stroke: s.strokeColor, 'stroke-width': width + 3 }));
  g.appendChild(mk('line', { ...ends, stroke: color, 'stroke-width': width }));
  if (s.arrowA) {
    var aA = Math.atan2(ay - by, ax - bx) * 180 / Math.PI;
    g.appendChild(mk('path', { d: 'M 0 0 L -24 -10 L -24 10 Z', fill: color, transform: 'translate(' + (ax * CELL) + ',' + (ay * CELL) + ') rotate(' + aA + ') translate(' + PT_R + ', 0)' }));
  }
  if (s.arrowB) {
    var aB = Math.atan2(by - ay, bx - ax) * 180 / Math.PI;
    g.appendChild(mk('path', { d: 'M 0 0 L -24 -10 L -24 10 Z', fill: color, transform: 'translate(' + (bx * CELL) + ',' + (by * CELL) + ') rotate(' + aB + ') translate(' + PT_R + ', 0)' }));
  }
  segG.appendChild(g);
}

function drawMarker(pt, fill, inner) {
  if (!pt) return;
  var g = mk('g', { transform: 'translate(' + (pt.gx * CELL) + ',' + (pt.gy * CELL) + ')' });
  g.appendChild(mk('circle', { cx: 0, cy: 0, r: 10, fill: fill }));
  g.appendChild(inner === '#FF6D00' ? mk('path', { d: 'M -4 0 H 4 M 0 -4 V 4', fill: 'none', stroke: inner, 'stroke-width': 2 }) : mk('circle', { cx: 0, cy: 0, r: 3, fill: inner }));
  markersG.appendChild(g);
}
function drawPlaceMarker(gx, gy, txt) {
  var mg = mk('g', { transform: 'translate(' + (gx * CELL) + ',' + (gy * CELL) + ')', 'pointer-events': 'none' });
  mg.appendChild(mk('circle', { cx: 0, cy: 0, r: 11, fill: '#FFC107', stroke: '#fff', 'stroke-width': 2 }));
  mg.appendChild(mk('path', { d: 'M -5 0 H 5 M 0 -5 V 5', fill: 'none', stroke: '#FF6D00', 'stroke-width': 2.4, 'stroke-linecap': 'round' }));
  var ct = mk('text', { x: 16, y: 5, 'font-size': 14, 'font-weight': 700, 'font-family': 'inherit', fill: '#000', 'pointer-events': 'none' });
  ct.textContent = txt;
  mg.appendChild(ct); labelsG.appendChild(mg);
}

function drawLabelAt(pt, gxc, gyc, opacity, forceColor) {
  var m = labelMetrics(pt);
  var g = mk('g', { transform: 'translate(' + (gxc * CELL + m.ox) + ',' + (gyc * CELL + m.oy) + ')' });
  if (pt.rotation) g.setAttribute('transform','translate(' + gxc*CELL + ',' + gyc*CELL + ') rotate(' + pt.rotation + ') translate(' + m.ox + ',' + m.oy + ')');
  if (opacity != null) g.setAttribute('opacity', opacity);
  var sy = -m.totalH / 2 + m.lineH / 2, sw = Math.max(1.5, m.fs * 0.12);
  var t = mk('text', { x: 0, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-size': m.fs, 'font-weight': 700, 'font-family': 'inherit',
    fill: forceColor || pt.labelColor || '#fff', stroke: forceColor || pt.labelStrokeColor || '#000', 'stroke-width': sw, 'paint-order': 'stroke', 'pointer-events': 'none' });
  for (var j = 0; j < m.lines.length; j++) {
    var ts = mk('tspan', { x: 0, y: sy + j * m.lineH }); ts.textContent = m.lines[j] || ' '; t.appendChild(ts);
  }
  g.appendChild(t); labelsG.appendChild(g);
  return g;
}

function drawLabels(activeRect, off, hideSel) {
  points.forEach(function (pt) {
    if (!pt.label) return;
    var k = key(pt.gx, pt.gy), isLS = (selectedLabelKey === k);
    var inSel = !hideSel && isInRect(pt.gx, pt.gy, activeRect);
    var dx = inSel ? off.dx : 0, dy = inSel ? off.dy : 0;
    var g = drawLabelAt(pt, pt.gx + dx, pt.gy + dy);
    if (isLS) {
      var m = labelMetrics(pt);
      g.insertBefore(mk('rect', { x: -m.hitW / 2, y: -m.hitH / 2, width: m.hitW, height: m.hitH, rx: 6, ry: 6, fill: '#fff', stroke: '#4caf50', 'stroke-width': 2 }), g.firstChild);
    }
  });
}

function outlineObj(o) {
  if (o.isLabel) {
    var b = objBox(o, 0, 0, 0, 0);
    selectionG.appendChild(mk('rect', { x: b.x1 - 3, y: b.y1 - 3, width: b.x2 - b.x1 + 6, height: b.y2 - b.y1 + 6, rx: 6, fill: 'none', stroke: '#ff9800', 'stroke-width': 2, 'stroke-dasharray': '6 4', 'pointer-events': 'none' }));
  } else drawOrangeOutline({ isPoint: o.ax == null && !o.type, isSegment: o.ax != null, isDeco: !!o.type, obj: o });
}

function drawTplGhost(tpl, cdx, cdy) {
  var tplPairs = buildPairs(tpl.segments);
  tpl.segments.forEach(function (s) {
    var ax2 = s.ax + cdx, ay2 = s.ay + cdy, bx2 = s.bx + cdx, by2 = s.by + cdy;
    if (s.isWire) {
      var tp = tplPairs.get(s);
      if (tp && tp.skip) return;
      drawWireSeg(s, ax2, ay2, bx2, by2, false, '#000', 0.5, tp ? tp.rv : null);
    } else drawPlainSeg(s, ax2, ay2, bx2, by2, '#000', LINE_W, 0.5);
  });
  tpl.decorations.forEach(function (dec) {
    drawDecoration({ ...dec, gx: dec.gx + cdx, gy: dec.gy + cdy }, false, 0, 0, { opacity: 0.5, forceColor: '#000' });
  });
  tpl.points.forEach(function (pt) {
    if (!pt.noDot) ptsG.appendChild(mk('circle', { cx: (pt.gx + cdx) * CELL, cy: (pt.gy + cdy) * CELL, r: PT_R, fill: '#000', opacity: 0.5 }));
    if (pt.label) drawLabelAt({ label: pt.label, fontSize: pt.fontSize, textDir: pt.textDir }, pt.gx + cdx, pt.gy + cdy, 0.5, '#000');
  });
}

function drawInstallerPreview(dec) {
  var tg = dec.tg, it = dec.item;
  if (!tg || !it) return;
  var gx = tg.gx, gy = tg.gy;
  if (it.kind === 'point') {
    if (it.connect) pointsNear(gx, gy).forEach(function (nb) { drawPlainSeg({}, gx, gy, nb.gx, nb.gy, '#000', LINE_W, 0.5); });
    ptsG.appendChild(mk('circle', { cx: gx * CELL, cy: gy * CELL, r: PT_R, fill: '#000', opacity: 0.5 }));
    var lab = (it.text != null && it.text !== '') ? it.text : (hideTextToggle.checked ? '' : '1');
    if (lab) drawLabelAt({ label: lab, fontSize: textBaseFont, textDir: defaultTextDir }, gx, gy, 0.5, '#000');
  } else if (it.kind === 'deco') {
    var txt = (it.type === 'text') ? ((it.text != null && it.text !== '') ? it.text : 'txt') : null;
    drawDecoration({ gx: gx, gy: gy, type: it.type, text: txt, fontSize: textBaseFont, align: 'center' }, false, 0, 0, { opacity: 0.5, forceColor: '#000' });
  } else if (it.kind === 'custom' && it.tpl) {
    drawTplGhost(it.tpl, gx, gy);
  }
}

function drawGrpRect(a, b, txt) {
  var x1 = Math.min(a.gx, b.gx) * CELL, y1 = Math.min(a.gy, b.gy) * CELL;
  var x2 = Math.max(a.gx, b.gx) * CELL, y2 = Math.max(a.gy, b.gy) * CELL;
  labelsG.appendChild(mk('rect', { x: x1, y: y1, width: x2 - x1, height: y2 - y1, rx: 14, ry: 14, fill: 'rgba(30,136,229,0.06)',
    stroke: GRP_LINE, 'stroke-width': 2.5, 'stroke-dasharray': '8 5', 'pointer-events': 'none' }));
  if (txt) {
    var t = mk('text', { x: x2 - 8, y: y2 - 8, 'text-anchor': 'end', 'font-size': 14, 'font-weight': 700, fill: GRP_LINE, 'font-family': 'inherit', 'pointer-events': 'none' });
    t.textContent = txt; labelsG.appendChild(t);
  }
}
function drawGroupPreview(dec) {
  if (!dec.g1 || !dec.g2) return;
  var go = dec.gopt, num = (go && go.parentOn && go.parent != null) ? go.parent : null;
  drawGrpRect(dec.g1, dec.g2, num != null ? 'Группа #' + num : 'Группа');
}

/* ===== ЗНАЧКИ И КОНТУРЫ ГРУПП =====
   Всё считается заново при каждой отрисовке, поэтому обновляется само.
   Общий контур получают соседние объекты одной группы, а части провода остаются раздельными. */
var GRP_STYLE = {
  gold: { line: '#ffb300', fill: '#ffc107', edge: '#7a5c00', text: '#111' },
  parent: { line: '#c2185b', fill: '#c2185b', edge: '#880e4f', text: '#fff' },
  child: { line: '#fff', fill: '#fff', edge: '#777', text: '#111' }
};
// рамка объекта в пикселях поля; (adx, ady) - сдвиг начала, (bdx, bdy) - сдвиг конца отрезка
function objBox(o, adx, ady, bdx, bdy) {
  var x, y;
  if (o.ax != null) {
    if (o.isWire) {
      var ends = arrowEnds({ isWire: true, ax: o.ax + adx, ay: o.ay + ady, bx: o.bx + bdx, by: o.by + bdy });
      return { x1: Math.min(ends.ax, ends.bx) - 9, y1: Math.min(ends.ay, ends.by) - 9,
        x2: Math.max(ends.ax, ends.bx) + 9, y2: Math.max(ends.ay, ends.by) + 9 };
    }
    var x1 = (o.ax + adx) * CELL, y1 = (o.ay + ady) * CELL, x2 = (o.bx + bdx) * CELL, y2 = (o.by + bdy) * CELL;
    return { x1: Math.min(x1, x2) - 9, y1: Math.min(y1, y2) - 9, x2: Math.max(x1, x2) + 9, y2: Math.max(y1, y2) + 9 };
  }
  x = (o.gx + adx) * CELL; y = (o.gy + ady) * CELL;
  if (o.isLabel) {
    var m = labelMetrics(o.pt), w = 8;
    m.lines.forEach(function (l) { w = Math.max(w, l.length * m.fs * 0.62); });
    return { x1: x + m.ox - w / 2 - 4, y1: y + m.oy - m.totalH / 2 - 2, x2: x + m.ox + w / 2 + 4, y2: y + m.oy + m.totalH / 2 + 2 };
  }
  if (o.type === 'text') {
    var b = decoTextBounds(o);
    return { x1: b.x1 + adx * CELL, y1: b.y1 + ady * CELL, x2: b.x2 + adx * CELL, y2: b.y2 + ady * CELL };
  }
  var h = o.type ? 25 : 10;
  return { x1: x - h, y1: y - h, x2: x + h, y2: y + h };
}
function anchorBox(o, adx, ady, bdx, bdy) {
  if (o.ax != null) return { x1: Math.min(o.ax + adx, o.bx + bdx), y1: Math.min(o.ay + ady, o.by + bdy), x2: Math.max(o.ax + adx, o.bx + bdx), y2: Math.max(o.ay + ady, o.by + bdy) };
  return { x1: o.gx + adx, y1: o.gy + ady, x2: o.gx + adx, y2: o.gy + ady };
}
function drawGroupMarks(activeRect, off, hideSel) {
  if (!showGrpBadges) return;
  var kinds = new Map(), buckets = new Map(), badges = [];
  allObjs().forEach(function (o) {
    if (!o.groups || !o.groups.length) return;
    var g = mainGroup(o, kinds); if (!g) return;
    var adx = 0, ady = 0, bdx = 0, bdy = 0;
    if (!hideSel && activeRect) {   // при перетаскивании контур едет вместе с объектом
      if (o.ax != null) {
        var fl = segMoveFlags(o, activeRect);
        if (fl.a) { adx = off.dx; ady = off.dy; }
        if (fl.b) { bdx = off.dx; bdy = off.dy; }
      } else if (isInRect(o.gx, o.gy, activeRect)) { adx = bdx = off.dx; ady = bdy = off.dy; }
    }
    var it = { box: objBox(o, adx, ady, bdx, bdy), a: anchorBox(o, adx, ady, bdx, bdy), isWire: !!o.isWire,
      wire: o.isWire ? { isWire: true, ax: o.ax + adx, ay: o.ay + ady, bx: o.bx + bdx, by: o.by + bdy } : null };
    var k = g.kind + ':' + g.n;
    if (!buckets.has(k)) buckets.set(k, { kind: g.kind, items: [] });
    buckets.get(k).items.push(it);
    var bx = it.box.x2, by = it.box.y1;
    if (o.ax != null) { bx = (o.ax + adx + o.bx + bdx) / 2 * CELL; by = (o.ay + ady + o.by + bdy) / 2 * CELL - 12; }
    badges.push({ x: bx, y: by, g: g, text: g.n + (o.groups.length > 1 ? '+' : '') });
  });
  buckets.forEach(function (bk) {
    var left = bk.items.slice().sort(function (p, q) { return p.a.x1 - q.a.x1; });
    // Wire arrows keep their own tilted outline and never merge into a
    // rectangular group outline around neighboring objects.
    var nonWireIndices = [];
    left.forEach(function (item, index) { if (!item.isWire) nonWireIndices.push(index); });
    var used = new Array(left.length);
    for (var i = 0; i < left.length; i++) {
      if (used[i]) continue;
      used[i] = true;
      var queue = [left[i]], r = Object.assign({}, left[i].box);
      while (queue.length) {
        var c = queue.pop();
        var candidates = c.isWire ? [] : nonWireIndices;
        var candidateCount = candidates.length;
        for (var ci = 0; ci < candidateCount; ci++) {
          var j = candidates[ci];
          var n = left[j];
          if (n.a.x1 > c.a.x2 + 1) break;
          if (used[j]) continue;
          if (Math.max(n.a.x1 - c.a.x2, c.a.x1 - n.a.x2) <= 1 && Math.max(n.a.y1 - c.a.y2, c.a.y1 - n.a.y2) <= 1) {
            used[j] = true; queue.push(n);
            r.x1 = Math.min(r.x1, n.box.x1); r.y1 = Math.min(r.y1, n.box.y1);
            r.x2 = Math.max(r.x2, n.box.x2); r.y2 = Math.max(r.y2, n.box.y2);
          }
        }
      }
      if (left[i].isWire && left[i].wire) {
        if (bk.kind === 'child') {
          drawWireOutline(left[i].wire, '#777', labelsG, 4.5);
          drawWireOutline(left[i].wire, '#fff', labelsG, 2.5);
        } else drawWireOutline(left[i].wire, GRP_STYLE[bk.kind].line, labelsG, 2.5);
        continue;
      }
      var attr = { x: r.x1 - 3, y: r.y1 - 3, width: r.x2 - r.x1 + 6, height: r.y2 - r.y1 + 6, rx: 14, ry: 14, fill: 'none', 'stroke-dasharray': '7 5', 'pointer-events': 'none' };
      // белый пунктир на белом поле виден только с серой подложкой
      if (bk.kind === 'child') labelsG.appendChild(mk('rect', Object.assign({}, attr, { stroke: '#777', 'stroke-width': 4.5 })));
      labelsG.appendChild(mk('rect', Object.assign({}, attr, { stroke: GRP_STYLE[bk.kind].line, 'stroke-width': 2.5 })));
    }
  });
  badges.forEach(function (b) {
    var st = GRP_STYLE[b.g.kind], fs = 9, w = Math.max(16, b.text.length * fs * 0.62 + 7);
    var g = mk('g', { transform: 'translate(' + b.x + ',' + b.y + ')', 'pointer-events': 'none' });
    g.appendChild(mk('rect', { x: -w / 2, y: -8, width: w, height: 16, rx: 8, fill: st.fill, stroke: st.edge, 'stroke-width': 1.5 }));
    var t = mk('text', { 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': fs, 'font-weight': 800, fill: st.text, 'font-family': 'inherit' });
    t.textContent = b.text; g.appendChild(t); labelsG.appendChild(g);
  });
}

var renderQueued = false, renderFrameSerial = 0, animFrameSerial = 0;
function render() {
  if (renderQueued) return;
  renderQueued = true;
  var frameSerial = ++renderFrameSerial;
  requestAnimationFrame(function () {
    if (frameSerial !== renderFrameSerial) return;
    renderQueued = false; renderNow();
  });
}
function resumeAfterTabVisibility() {
  // rAF может быть приостановлен браузером в фоновой вкладке, оставив флаг
  // renderQueued/animReq занятым. Сбрасываем их и пересчитываем сигналы по времени.
  renderFrameSerial++;
  animFrameSerial++;
  renderQueued = false;
  animReq = 0;
  activeSignalCacheSignature = null;
  activeSignalCacheUntil = 0;
  animUntil = Math.max(animUntil, performance.now() + 100);
  render();
}
function renderNow() {
  previewSet.forEach(function (d) { if (decorations.get(key(d.gx, d.gy)) !== d) previewSet.delete(d); });
  recomputeActive();
  var installed = processInstallers();
  selectionG.textContent = ''; decoG.textContent = ''; segG.textContent = '';
  ptsG.textContent = ''; markersG.textContent = ''; labelsG.textContent = '';

  var activeRect = moveDrag ? moveDrag.origRect : getSelectionRect();
  var off = moveDrag ? { dx: moveDrag.gdx, dy: moveDrag.gdy } : { dx: 0, dy: 0 };
  var hideSel = !!(colorSession && colorSession.fromSelection);

  if (activeRect && !hideSel) {
    selectionG.appendChild(mk('rect', { x: (activeRect.x1 + off.dx) * CELL, y: (activeRect.y1 + off.dy) * CELL,
      width: (activeRect.x2 - activeRect.x1) * CELL, height: (activeRect.y2 - activeRect.y1) * CELL,
      fill: SEL_FILL, stroke: SEL_STROKE, 'stroke-width': 2, 'pointer-events': 'none' }));
  }
  drawColorHighlights();
  drawCommandGhosts();
  if (fieldAction?.kind === 'construction' && fieldAction.cell) drawPlaceMarker(fieldAction.cell.gx, fieldAction.cell.gy, fieldAction.ready ? '2/2' : '1/2');
  if (commandCoordinate) drawPlaceMarker(commandCoordinate.gx, commandCoordinate.gy, '1/2');
  if (arrowSession) drawWireOutline(arrowSession.seg, '#4caf50');

  decorations.forEach(function (dec) {
    var inSel = !hideSel && isInRect(dec.gx, dec.gy, activeRect);
    drawDecoration(dec, inSel, inSel ? off.dx : 0, inSel ? off.dy : 0);
  });

  var orderedSegments = segments.map(function (segment, index) { return { segment: segment, index: index }; })
    .sort(function (a, b) {
      if (!!a.segment.isWire !== !!b.segment.isWire) return a.segment.isWire ? 1 : -1;
      if (!a.segment.isWire) return a.index - b.index;
      return wireLayerOf(a.segment) - wireLayerOf(b.segment) || a.index - b.index;
    }).map(function (item) { return item.segment; });
  var pairMap = buildPairs(orderedSegments), maxWireLayer = wireMaxLayer();
  for (var i = 0; i < orderedSegments.length; i++) {
    var s = orderedSegments[i];
    var pr = s.isWire ? pairMap.get(s) : null;
    if (activeArrowSeg === s) {
      var en = arrowEnds(s);
      [[en.ax, en.ay], [en.bx, en.by]].forEach(function (p) {
        segG.appendChild(mk('rect', { x: -22, y: -22, width: 44, height: 44, fill: 'rgba(76,175,80,0.3)', stroke: '#4caf50',
          'stroke-width': 2, 'stroke-dasharray': '4 4', transform: 'translate(' + p[0] + ',' + p[1] + ') rotate(' + en.ang + ')', 'pointer-events': 'none' }));
      });
    }
    if (pr && pr.skip) continue;
    var fl = hideSel ? { a: false, b: false } : segMoveFlags(s, activeRect);
    var sSel = !hideSel && segSel(s, activeRect);
    if (pr && !hideSel && segSel(pr.rv, activeRect)) sSel = true;
    var ax = s.ax + (fl.a ? off.dx : 0), ay = s.ay + (fl.a ? off.dy : 0);
    var bx = s.bx + (fl.b ? off.dx : 0), by = s.by + (fl.b ? off.dy : 0);
    if (s._pistonMoveAt != null) {
      var wireTravelLeft = 1 - clamp((performance.now() - s._pistonMoveAt) / 1000, 0, 1);
      ax -= wireTravelLeft * s._pistonMoveAx; ay -= wireTravelLeft * s._pistonMoveAy;
      bx -= wireTravelLeft * s._pistonMoveBx; by -= wireTravelLeft * s._pistonMoveBy;
    }
    if (s.isWire) {
      var showLayers = wireDisplayEnabled(s, pr && pr.rv, 'showWireLayers');
      var showSpeeds = wireDisplayEnabled(s, pr && pr.rv, 'showWireSpeeds');
      var layerColor = showLayers ? wireLayerColor(wireLayerOf(s), maxWireLayer) : null;
      var speedColor = showSpeeds ? (s.speedInf ? '#ffc107' : '#8e24aa') : null;
      drawWireSeg(s, ax, ay, bx, by, sSel, null, null, pr ? pr.rv : null, layerColor || speedColor);
      drawWireDisplayLabels(s, showLayers, showSpeeds, ax, ay, bx, by);
    } else drawPlainSeg(s, ax, ay, bx, by, sSel ? SEL_COLOR : (s.color || '#111'), sSel ? LINE_W + 1 : LINE_W, null);
  }

  points.forEach(function (pt) {
    if (pt.noDot) return;
    var inSel = !hideSel && isInRect(pt.gx, pt.gy, activeRect);
    var dx = inSel ? off.dx : 0, dy = inSel ? off.dy : 0;
    ptsG.appendChild(mk('circle', { cx: (pt.gx + dx) * CELL, cy: (pt.gy + dy) * CELL, r: inSel ? PT_R + 1.5 : PT_R,
      fill: inSel ? SEL_COLOR : (pt.color || '#000'), stroke: pt.strokeColor || 'none', 'stroke-width': 2 }));
  });

  drawMarker(firstPoint, '#FFC107', '#FF6D00');
  drawMarker(secondPoint, '#FFC107', '#FF6D00');
  [[wireStartDeco, '#ffc107'], [wireEndDeco, '#4caf50']].forEach(function (entry) {
    var wd = entry[0]; if (!wd) return;
    selectionG.appendChild(mk('rect', { x: wd.gx * CELL - 26, y: wd.gy * CELL - 26, width: 52, height: 52, rx: 8,
      fill: 'none', stroke: entry[1], 'stroke-width': 3, 'stroke-dasharray': '6 4', 'pointer-events': 'none' }));
  });
  if (selectCorner1) drawMarker({ gx: selectCorner1.gx + off.dx, gy: selectCorner1.gy + off.dy }, SEL_COLOR, '#fff');
  if (selectCorner2) drawMarker({ gx: selectCorner2.gx + off.dx, gy: selectCorner2.gy + off.dy }, SEL_COLOR, '#fff');

  drawLabels(activeRect, off, hideSel);
  drawFieldObjectAction();
  if (typeof rotationSession !== "undefined" && rotationSession) drawRotationPreview();

  if (pendingPaste) {
    var pdx = pendingPaste.offsetGx, pdy = pendingPaste.offsetGy;
    pendingPaste.points.forEach(function (pt) { if (!pt.noDot) ptsG.appendChild(mk('circle', { cx: (pt.gx + pdx) * CELL, cy: (pt.gy + pdy) * CELL, r: PT_R, fill: '#FFD700' })); });
    var pastePairs = buildPairs(pendingPaste.segments);
    pendingPaste.segments.forEach(function (s) {
      if (s.isWire) {
        var pp = pastePairs.get(s);
        if (pp && pp.skip) return;
        drawWireSeg(s, s.ax + pdx, s.ay + pdy, s.bx + pdx, s.by + pdy, false, '#FFD700', 0.9, pp ? pp.rv : null);
      } else drawPlainSeg(s, s.ax + pdx, s.ay + pdy, s.bx + pdx, s.by + pdy, '#FFD700', LINE_W, null);
    });
    pendingPaste.decorations.forEach(function (dec) {
      drawDecoration({ ...dec, gx: dec.gx + pdx, gy: dec.gy + pdy }, false, 0, 0, { opacity: 0.9, forceColor: '#FFD700' });
    });
  }

  if (pendingCustom) {
    var tpl = customSlots[pendingCustom.templateIndex];
    if (tpl) {
      var cdx = pendingCustom.gx, cdy = pendingCustom.gy, showObj = (pendingCustom.clickCount >= 2);
      if (showObj) drawTplGhost(tpl, cdx, cdy);
      drawPlaceMarker(cdx, cdy, showObj ? '2/2' : '1/2');
    }
  }

  decorations.forEach(function (d) {
    if (d.type !== 'installer' && d.type !== 'group') return;
    if (!(allPreview || previewSet.has(d)) || !triggerHasPreview(d)) return;
    if (d.type === 'group') drawGroupPreview(d); else drawInstallerPreview(d);
  });

  drawGroupMarks(activeRect, off, hideSel);
  if (instPick && instPick.mode === 'area') {
    var ac = instPick.gx == null ? null : { gx: instPick.gx, gy: instPick.gy };
    if (instPick.first) {
      drawPlaceMarker(instPick.first.gx, instPick.first.gy, '✓');
      if (ac) drawGrpRect(instPick.first, ac, '');
    }
    if (ac) drawPlaceMarker(ac.gx, ac.gy, instPick.clickCount >= 2 ? '2/2' : '1/2');
  } else if (instPick && instPick.gx != null) drawPlaceMarker(instPick.gx, instPick.gy, instPick.clickCount >= 2 ? '2/2' : '1/2');

  if ((animUntil > performance.now() || installed) && !animReq) {
    var animationSerial = ++animFrameSerial;
    animReq = requestAnimationFrame(function () {
      if (animationSerial !== animFrameSerial) return;
      animReq = 0; render();
    });
  }
}
/* ===== ПОПАДАНИЕ КЛИКОВ ===== */
function distToSegment(px, py, ax, ay, bx, by) {
  var dx = bx - ax, dy = by - ay, lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - ax, py - ay);
  var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function decoHitTestAt(dec, wx, wy) {
  if (dec.rotation) {
    var local = rotateOffset(wx - dec.gx * CELL, wy - dec.gy * CELL, -dec.rotation);
    wx = dec.gx * CELL + local.x; wy = dec.gy * CELL + local.y;
  }
  if (dec.type === 'text') { var b = decoTextBounds(dec); return wx >= b.x1 && wx <= b.x2 && wy >= b.y1 && wy <= b.y2; }
  var half = CELL / 2;
  return Math.abs(wx - dec.gx * CELL) <= half && Math.abs(wy - dec.gy * CELL) <= half;
}
function labelHit(wx, wy) {
  var lh = null;
  points.forEach(function (pt) {
    if (lh || !pt.label) return;
    var m = labelMetrics(pt), ex = pt.gx * CELL + m.ox, ey = pt.gy * CELL + m.oy;
    const delta = rotateOffset(wx - pt.gx*CELL, wy - pt.gy*CELL, -(pt.rotation || 0));
    if (Math.abs(delta.x-m.ox)<=m.hitW/2 && Math.abs(delta.y-m.oy)<=m.hitH/2) lh = pt;
  });
  return lh;
}
function hitTestAll(cx, cy) {
  var w = screenToWorld(cx, cy), wx = w.wx, wy = w.wy;
  var lh = labelHit(wx, wy);
  if (lh) return { kind: 'label', point: lh };
  var ph = null, bestD = Infinity;
  points.forEach(function (pt) {
    if (pt.noDot) return;
    var d = Math.hypot(pt.gx * CELL - wx, pt.gy * CELL - wy);
    if (d < Math.min(16 / view.k, 22) && d < bestD) { bestD = d; ph = pt; }
  });
  if (ph) return { kind: 'point', point: ph };
  var dh = null, bd = Infinity;
  decorations.forEach(function (dec) {
    if (!decoHitTestAt(dec, wx, wy)) return;
    var d = Math.hypot(dec.gx * CELL - wx, dec.gy * CELL - wy);
    if (d < bd) { bd = d; dh = dec; }
  });
  if (dh) return { kind: dh.type === 'text' ? 'decoText' : 'deco', deco: dh };
  for (var i = 0; i < segments.length; i++) {
    var s = segments[i];
    if (distToSegment(wx, wy, s.ax * CELL, s.ay * CELL, s.bx * CELL, s.by * CELL) < (s.isWire ? 12 : 14) / view.k) {
      if (s.isWire && findReverse(s)) {
        var sdx = s.bx - s.ax, sdy = s.by - s.ay;
        var u = ((wx / CELL - s.ax) * sdx + (wy / CELL - s.ay) * sdy) / (sdx * sdx + sdy * sdy || 1);
        if (u > 0.5) continue;
      }
      return { kind: 'segment', segment: s };
    }
  }
  return null;
}
function hitTestText(cx, cy) {
  var w = screenToWorld(cx, cy), wx = w.wx, wy = w.wy;
  var lh = labelHit(wx, wy);
  if (lh) return { kind: 'label', point: lh };
  var dh = null;
  decorations.forEach(function (dec) { if (!dh && dec.type === 'text' && decoHitTestAt(dec, wx, wy)) dh = dec; });
  return dh ? { kind: 'decoText', deco: dh } : null;
}

