/* ===== ВЫДЕЛЕНИЕ, КОПИРОВАНИЕ, УДАЛЕНИЕ, ПЕРЕМЕЩЕНИЕ ===== */
function showSelectOverlay() { selectOverlay.classList.add('show'); }
function hideSelectOverlay() { selectOverlay.classList.remove('show'); }
function cancelSelection() {
  selectCorner1 = null; selectCorner2 = null; moveMode = false; moveDrag = null;
  hideSelectOverlay(); updateButtonStates(); render(); resetFloatingPanel(selectActionsPanel);
}
function selectionHasCells(sel) {
  var r = false;
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel) && CELL_TYPES.indexOf(d.type) !== -1) r = true; });
  return r;
}
function getMoveStep(sel) { return selectionHasCells(sel) ? 1 : 0.5; }
// все объекты в выделении (точки, отрезки, декорации)
function selectedObjs() {
  var sel = getSelectionRect(), a = [];
  if (!sel) return a;
  points.forEach(function (p) {
    if (!isInRect(p.gx, p.gy, sel)) return;
    if (!p.noDot) a.push(p);
    if (p.label) a.push(textObj(p));
  });
  segments.forEach(function (s) { if (segSel(s, sel)) a.push(s); });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) a.push(d); });
  return a;
}

function copySelected() {
  var sel = getSelectionRect(); if (!sel) return;
  var cP = [], cS = [], cD = [];
  points.forEach(function (pt) { if (isInRect(pt.gx, pt.gy, sel)) cP.push({ rotation: pt.rotation, gx: pt.gx, gy: pt.gy, label: pt.label, name: pt.name, fontSize: pt.fontSize, color: pt.color, strokeColor: pt.strokeColor, labelColor: pt.labelColor, labelStrokeColor: pt.labelStrokeColor, textDir: pt.textDir, noDot: !!pt.noDot, labelGroups: (pt.labelGroups || []).slice(), groups: (pt.groups || []).slice() }); });
  segments.forEach(function (s) { if (s._detachedSignalRuntime || !segSel(s, sel)) return; cS.push({ ax: s.ax, ay: s.ay, bx: s.bx, by: s.by, name: s.name, color: s.color, strokeColor: s.strokeColor, arrowA: s.arrowA, arrowB: s.arrowB, isWire: !!s.isWire, speedInf: !!s.speedInf, layer: s.isWire ? wireLayerOf(s) : undefined, showWireLayers: !!s.showWireLayers, showWireSpeeds: !!s.showWireSpeeds, autoSplitAtWire: !!s.autoSplitAtWire, attachToTarget: s.attachToTarget !== false, groups: (s.groups || []).slice() }); });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) cD.push(snapDeco(d)); });
  if (!cP.length && !cS.length && !cD.length) return;
  var step = cD.some(function (d) { return CELL_TYPES.indexOf(d.type) !== -1; }) ? 1 : 0.5;
  pendingPaste = { points: cP, segments: cS, decorations: cD, offsetGx: 1, offsetGy: 0, step: step };
  cancelSelection(); resetFloatingPanel(pasteActionsPanel); pasteOverlay.classList.add('show'); render();
}

function deleteSelected() {
  var sel = getSelectionRect(); if (!sel) { cancelSelection(); return; }
  var dP = [], dS = [], dD = [];
  points.forEach(function (pt) { if (isInRect(pt.gx, pt.gy, sel)) dP.push(pt); });
  dP.forEach(function (pt) { points.delete(key(pt.gx, pt.gy)); });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) dD.push(d); });
  segments = segments.filter(function (s) {
    var inside = segSel(s, sel);
    var wireEnd = s.isWire && dD.some(function (d) { return isWireEndpointType(d.type) && ((s.ax === d.gx && s.ay === d.gy) || (s.bx === d.gx && s.by === d.gy)); });
    if (inside || wireEnd) { dS.push(s); return false; }
    return true;
  });
  dD.forEach(function (d) { var k = key(d.gx, d.gy); decorations.delete(k); previewSet.delete(d); if (lastPlacedTxtKey === k) lastPlacedTxtKey = null; if (lastPlaced && lastPlaced.key === k) lastPlaced = null; });
  if (dP.length || dS.length || dD.length) {
    var ctr = dP.length ? objCenter(dP[0]) : (dD.length ? objCenter(dD[0]) : objCenter(dS[0]));
    pushHistory({ type: 'DEL', points: dP, segments: dS, decos: dD, target: ctr });
  }
  if (selectedLabelKey && !points.has(selectedLabelKey)) selectedLabelKey = null;
  if (selectedDecoKey && !decorations.has(selectedDecoKey)) selectedDecoKey = null;
  selectMode = false; selectCorner1 = null; selectCorner2 = null; moveMode = false; moveDrag = null;
  hideSelectOverlay(); resetFloatingPanel(selectActionsPanel); updateButtonStates(); render();
}

function applyMove(gdx, gdy) {
  var sel = getSelectionRect(); if (!sel || (gdx === 0 && gdy === 0)) return;
  var conflict = false;
  decorations.forEach(function (d) {
    if (!isInRect(d.gx, d.gy, sel)) return;
    var o = decorations.get(key(d.gx + gdx, d.gy + gdy));
    if (o && !isInRect(o.gx, o.gy, sel)) conflict = true;
  });
  points.forEach(function (p) {
    if (!isInRect(p.gx, p.gy, sel)) return;
    var o = points.get(key(p.gx + gdx, p.gy + gdy));
    if (o && !isInRect(o.gx, o.gy, sel)) conflict = true;
  });
  if (conflict) { showInfo('Место занято', 'Туда нельзя переместить: там уже стоят другие объекты.'); return; }
  var mP = [], mS = [], mD = [];
  points.forEach(function (pt) { if (isInRect(pt.gx, pt.gy, sel)) { mP.push({ obj: pt, ox: pt.gx, oy: pt.gy }); } });
  mP.forEach(function (r) { r.obj.gx += gdx; r.obj.gy += gdy; });
  segments.forEach(function (s) {
    var fl = segMoveFlags(s, sel), hA = fl.a, hB = fl.b;
    if (hA || hB) {
      mS.push({ obj: s, oax: s.ax, oay: s.ay, obx: s.bx, oby: s.by, moveA: hA, moveB: hB });
      if (hA) { s.ax += gdx; s.ay += gdy; }
      if (hB) { s.bx += gdx; s.by += gdy; }
    }
  });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) mD.push({ obj: d, ogx: d.gx, ogy: d.gy }); });
  mD.forEach(function (r) { r.obj.gx += gdx; r.obj.gy += gdy; });
  var np = new Map(); points.forEach(function (v) { np.set(key(v.gx, v.gy), v); }); points = np;
  var nd = new Map(); decorations.forEach(function (v) { nd.set(key(v.gx, v.gy), v); }); decorations = nd;
  var splitSegments = [], replacedSegments = [];
  mD.forEach(function (r) {
    if (r.obj.type === 'wire' || r.obj.type === 'inverter' || r.obj.type === 'memory') splitAutoWiresAtBlock(r.obj, splitSegments, replacedSegments);
  });
  if (mP.length || mS.length || mD.length) {
    var ctr = mP.length ? objCenter(mP[0].obj) : (mD.length ? objCenter(mD[0].obj) : objCenter(mS[0].obj));
    pushHistory({ type: 'MOVE', dx: gdx, dy: gdy, points: mP, segments: mS, decos: mD,
      splitSegments: splitSegments, replacedSegments: replacedSegments, target: ctr });
  }
  if (selectCorner1) { selectCorner1.gx += gdx; selectCorner1.gy += gdy; }
  if (selectCorner2) { selectCorner2.gx += gdx; selectCorner2.gy += gdy; }
}

selectCancel.addEventListener('click', function (e) { e.stopPropagation(); cancelSelection(); });
selectCopy.addEventListener('click', function (e) { e.stopPropagation(); copySelected(); });
selectColorBtn.addEventListener('click', function (e) { e.stopPropagation(); openSelectionColorPalette(); });
selectMoveBtn.addEventListener('click', function (e) { e.stopPropagation(); moveMode = !moveMode; updateButtonStates(); });
selectNewObjBtn.addEventListener('click', function (e) { e.stopPropagation(); createCustomObject(); });
selectDelete.addEventListener('click', function (e) {
  e.stopPropagation();
  var objs = selectedObjs(), cnt = objs.length;
  if (!cnt) { cancelSelection(); return; }
  var inG = objs.filter(function (o) { return (o.groups || []).length; }).length;
  showConfirm('Удалить выделенное?', 'Будет удалено объектов: ' + cnt + (inG ? ', из них в группах: ' + inG : '') + '.', deleteSelected, 'Удалить');
});

// массовые группы: «В группу» и «Из групп» (одна запись в истории)
$('selectGrpAdd').addEventListener('click', function (e) {
  e.stopPropagation();
  var objs = selectedObjs(); if (!objs.length) return;
  openGrpDialog({
    mode: 'add', title: 'В какие группы добавить выделенное (' + objs.length + ')?', reg: cloneReg(groupReg), multi: true, allowNew: true,
    listFn: function (d) { return Array.from(d.reg.keys()); },
    onDone: function (r) {
      if (!r.sel.length && !r.newNums.length) return;
      var regO = regSnap(); groupReg = r.reg; var regN = regSnap(), ch = [];
      objs.forEach(function (o) {
        var cur = (o.groups || []).slice(), nw = cur.concat(r.sel.filter(function (n) { return cur.indexOf(n) === -1; }));
        if (nw.length !== cur.length) { ch.push({ obj: o, o: cur, n: nw }); o.groups = nw; }
      });
      if (ch.length || r.newNums.length) pushHistory({ type: 'GROUPS_BULK', items: ch, regO: regO, regN: regN,
        msg: 'В группы ' + fmtGroups(r.sel, 4) + ': объектов ' + ch.length, target: objCenter(objs[0]) });
      render();
    }
  });
});
$('selectGrpDel').addEventListener('click', function (e) {
  e.stopPropagation();
  var objs = selectedObjs(), present = new Set();
  objs.forEach(function (o) { (o.groups || []).forEach(function (n) { present.add(n); }); });
  openGrpDialog({
    mode: 'remove', title: 'Из каких групп убрать выделенное?', reg: groupReg, multi: true,
    emptyText: 'У выделенных объектов нет групп.',
    listFn: function () { return Array.from(present); },
    onDone: function (r) {
      if (!r.sel.length) return;
      var ch = [];
      objs.forEach(function (o) {
        var cur = (o.groups || []).slice(), nw = cur.filter(function (n) { return r.sel.indexOf(n) === -1; });
        if (nw.length !== cur.length) { ch.push({ obj: o, o: cur, n: nw }); o.groups = nw; }
      });
      if (ch.length) pushHistory({ type: 'GROUPS_BULK', items: ch, msg: 'Из групп ' + fmtGroups(r.sel, 4) + ': объектов ' + ch.length, target: objCenter(objs[0]) });
      render();
    }
  });
});

pasteCancel.addEventListener('click', function (e) { e.stopPropagation(); closePaste(); render(); });
pasteInsert.addEventListener('click', function (e) {
  e.stopPropagation(); if (!pendingPaste) return;
  if (pendingPaste.singleObject && singlePasteBlocked(pendingPaste)) { fieldOccupied(); return; }
  var wg = $('pasteWithGroups').checked;
  var pdx = pendingPaste.offsetGx, pdy = pendingPaste.offsetGy, aP = [], aS = [], aD = [], replacedSegments = [];
  pendingPaste.decorations.forEach(function (d) {
    var k = key(d.gx + pdx, d.gy + pdy); if (decorations.has(k)) return;
    var nd = makeDeco(d, d.gx + pdx, d.gy + pdy, pdx, pdy);
    if (!wg) nd.groups = [];
    decorations.set(k, nd); aD.push(nd);
  });
  pendingPaste.points.forEach(function (pt) {
    var np = addPoint(pt.gx + pdx, pt.gy + pdy);
    if (np) { np.label = pt.label; np.name = pt.name; np.fontSize = pt.fontSize; np.color = pt.color; np.strokeColor = pt.strokeColor; np.labelColor = pt.labelColor; np.labelStrokeColor = pt.labelStrokeColor; np.textDir = pt.textDir || 'up'; np.noDot = !!pt.noDot; np.groups = wg ? knownGroups(pt.groups) : []; np.labelGroups = wg ? knownGroups(pt.labelGroups) : []; aP.push(np); }
  });
  pendingPaste.segments.forEach(function (s) {
    var ax = s.ax + pdx, ay = s.ay + pdy, bx = s.bx + pdx, by = s.by + pdy;
    if (s.isWire ? wireExists(ax, ay, bx, by) : segmentExists({ gx: ax, gy: ay }, { gx: bx, gy: by })) return;
    var ns = { ax: ax, ay: ay, bx: bx, by: by, name: s.name, color: s.color, strokeColor: s.strokeColor, arrowA: s.arrowA, arrowB: s.arrowB, isWire: !!s.isWire, speedInf: !!s.speedInf, layer: s.isWire ? wireLayerOf(s) : undefined, showWireLayers: !!s.showWireLayers, showWireSpeeds: !!s.showWireSpeeds, autoSplitAtWire: !!s.autoSplitAtWire, attachToTarget: s.attachToTarget !== false, active: false, groups: wg ? knownGroups(s.groups) : [] };
    segments.push(ns); aS.push(ns);
  });
  aD.forEach(function (d) { if (d.type === 'wire' || d.type === 'inverter' || d.type === 'memory') splitAutoWiresAtBlock(d, aS, replacedSegments); });
  if (aP.length || aS.length || aD.length) {
    var ctr = aP.length ? objCenter(aP[0]) : (aD.length ? objCenter(aD[0]) : objCenter(aS[0]));
    if (pendingPaste.singleObject) {
      if (aP.length) lastPlaced = { kind: 'point', ...ctr, key: key(ctr.gx, ctr.gy) };
      else if (aD.length) lastPlaced = { kind: 'deco', ...ctr, key: key(ctr.gx, ctr.gy) };
      else lastPlaced = { kind: 'segment', ax: aS[0].ax, ay: aS[0].ay, bx: aS[0].bx, by: aS[0].by };
    }
    pushHistory({ type: 'ADD', points: aP, segments: aS, replacedSegments: replacedSegments, decos: aD, target: ctr });
  }
  closePaste(); render();
});

$('customPlacementCancel').addEventListener('click', function (e) { e.stopPropagation(); setPlacementMode(null); });
$('customPlacementConfirm').addEventListener('click', function (e) {
  e.stopPropagation();
  if (!pendingCustom) return;
  if (pendingCustom.clickCount < 2) { showInfo('Ещё клик', 'Кликните второй раз в ту же точку: появится «2/2».'); return; }
  var tpl = customSlots[pendingCustom.templateIndex];
  if (!tpl) { setPlacementMode(null); return; }
  var gx = pendingCustom.gx, gy = pendingCustom.gy;
  setPlacementMode(null);
  placeCustomAtGrid(gx, gy, tpl);
});

function handleSelectionTap(cx, cy) {
  if (!selectCorner1) { var w = screenToWorld(cx, cy); selectCorner1 = worldToGrid(w.wx, w.wy); render(); return; }
  if (!selectCorner2) {
    var w2 = screenToWorld(cx, cy), p = worldToGrid(w2.wx, w2.wy);
    if (samePoint(p, selectCorner1)) return;
    selectCorner2 = p;
    var cnt = selectedObjs().length;
    if (!cnt) cancelSelection();
    else { newObjRow.classList.toggle('visible', cnt >= 2); render(); showSelectOverlay(); }
  }
}

/* ===== ТРИГГЕРЫ ===== */
function pressButton(d) {
  if (d._pt) clearTimeout(d._pt);
  var pressedAt = performance.now();
  if (d._on != null) {
    if (!d._buttonRuns) d._buttonRuns = [];
    d._buttonRuns.push({ start: d._on, end: d._off != null ? d._off : (d.toggleState ? pressedAt : d._on + 1000), serial: d._signalPulseSerial || 0 });
    if (d._buttonRuns.length > 256) d._buttonRuns.shift();
    d._on = pressedAt;
  }
  d._off = null;
  d._signalPulseSerial = (d._signalPulseSerial || 0) + 1;
  d._signalPulseAt = pressedAt;
  d.pulse = true; render();
  logOnly('Кнопка нажата', '#4caf50', d.gx, d.gy);
  d._pt = setTimeout(function () { d.pulse = false; d._pt = null; render(); }, 1000);
}
function toggleButton(d) {
  var oldState = !!d.toggleState;
  d.toggleState = !oldState;
  if (!oldState) { d._signalPulseSerial = (d._signalPulseSerial || 0) + 1; d._signalPulseAt = performance.now(); }
  pushHistory({ type: 'TOGGLE_BUTTON', gx: d.gx, gy: d.gy, oldState: oldState, newState: d.toggleState, target: { gx: d.gx, gy: d.gy } });
  render();
}
function exitCycle(d) {
  if (!buttonHasCycle(d)) { showInfo('Циклов нет', 'От этой кнопки циклов не обнаружено.'); return; }
  if (d._pt) { clearTimeout(d._pt); d._pt = null; }
  d.pulse = false;
  if (d.toggleState) toggleButton(d);
  d._on = null; d._off = null; d.isActive = false;
  logOnly('Выход из цикла (кнопка)', '#c2185b', d.gx, d.gy);
  render();
}
function connectWires(a, b) {
  if (!a || !b || a === b) { wireStartDeco = null; wireEndDeco = null; render(); return; }
  if (b.type === 'button' && a.type !== 'button') { var swap = a; a = b; b = swap; }
  if (!isWireSourceType(a.type) || !isWireEndpointType(b.type)) {
    wireStartDeco = null; wireEndDeco = null; render();
    showInfo('Нельзя', 'Синюю стрелку провода можно вести от кнопки, синего блока провода, инвертора или блока памяти к другому блоку или триггеру.'); return;
  }
  if (wireExists(a.gx, a.gy, b.gx, b.gy)) {
    wireStartDeco = null; wireEndDeco = null; render();
    showInfo('Уже есть', 'Такая синяя стрелка провода уже проведена.'); return;
  }
  var ws = { ax: a.gx, ay: a.gy, bx: b.gx, by: b.gy, isWire: true, arrowA: false, arrowB: true, layer: initialWireLayer(a.gx, a.gy, b.gx, b.gy),
             color: a.type === 'wire' ? a.color || null : null, strokeColor: a.type === 'wire' ? a.strokeColor || null : null, speedInf: false, attachToTarget: true, active: false, showWireLayers: false, showWireSpeeds: false, groups: [] };
  segments.push(ws);
  pushHistory({ type: 'ADD', points: [], segments: [ws], decos: [], target: { gx: (ws.ax + ws.bx) / 2, gy: (ws.ay + ws.by) / 2 } });
  wireStartDeco = null; wireEndDeco = null;
  setPlacementMode(null);
}
function startWireFrom(d) {
  closePaste(); closeCustomPlacement();
  if (selectMode) setSelectMode(false);
  placementMode = 'wire';
  firstPoint = null; secondPoint = null; selectedLabelKey = null; selectedDecoKey = null; activeArrowSeg = null;
  wireStartDeco = d; wireEndDeco = null;
  updateButtonStates(); render();
}
function startWireTo(inst) {
  closePaste(); closeCustomPlacement();
  if (selectMode) setSelectMode(false);
  placementMode = 'wire';
  firstPoint = null; secondPoint = null; selectedLabelKey = null; selectedDecoKey = null; activeArrowSeg = null;
  wireStartDeco = null; wireEndDeco = inst;
  updateButtonStates(); render();
}
function cancelWireConnection() {
  wireStartDeco = null; wireEndDeco = null;
  if (placementMode === 'wire') setPlacementMode(null); else render();
}

/* ===== СТРЕЛКА ИЗ ОТРЕЗКА НА БЛОКАХ ПРОВОДА ===== */
function setArrowChoice(n) {
  if (!arrowSession) return;
  var s = arrowSession;
  if (!s.valid[n - 1]) return;
  var a = n === 1 ? s.p1 : s.p2, b = n === 1 ? s.p2 : s.p1, startBlock = n === 1 ? s.b1 : s.b2;
  s.choice = n;
  s.seg.ax = a.gx; s.seg.ay = a.gy; s.seg.bx = b.gx; s.seg.by = b.gy;
  s.seg.color = startBlock.type === 'wire' ? startBlock.color || null : null;
  s.seg.strokeColor = startBlock.type === 'wire' ? startBlock.strokeColor || null : null;
  arrowPick1.classList.toggle('active', n === 1);
  arrowPick2.classList.toggle('active', n === 2);
  render();
}
function startArrowSession(fp, sp, b1, b2) {
  var valid = [isWireSourceType(b1.type), isWireSourceType(b2.type)];
  var first = b1.type === 'button' ? 1 : b2.type === 'button' ? 2 : valid[0] ? 1 : 2;
  var ws = { ax: fp.gx, ay: fp.gy, bx: sp.gx, by: sp.gy, isWire: true, arrowA: false, arrowB: true,
             color: null, strokeColor: null, speedInf: false, layer: initialWireLayer(fp.gx, fp.gy, sp.gx, sp.gy), attachToTarget: true,
             active: false, showWireLayers: false, showWireSpeeds: false, groups: [] };
  segments.push(ws);
  arrowSession = { seg: ws, p1: { gx: fp.gx, gy: fp.gy }, p2: { gx: sp.gx, gy: sp.gy }, b1: b1, b2: b2, choice: first, valid: valid };
  arrowPick1.disabled = !valid[0]; arrowPick2.disabled = !valid[1];
  setArrowChoice(first);
  if (arrowAutoFirst.checked || valid.filter(Boolean).length === 1) { finishArrowSession(); return; }
  arrowModal.classList.add('show');
}
arrowPick1.addEventListener('click', function () { setArrowChoice(1); });
arrowPick2.addEventListener('click', function () { setArrowChoice(2); });
arrowCancel.addEventListener('click', function () {
  if (!arrowSession) { arrowModal.classList.remove('show'); return; }
  var ws = arrowSession.seg;
  segments = segments.filter(function (x) { return x !== ws; });
  arrowSession = null; arrowModal.classList.remove('show'); render();
});
function finishArrowSession() {
  if (!arrowSession) return;
  var ws = arrowSession.seg;
  var dup = segments.some(function (x) { return x !== ws && x.isWire && x.ax === ws.ax && x.ay === ws.ay && x.bx === ws.bx && x.by === ws.by; });
  arrowSession = null; arrowModal.classList.remove('show');
  if (dup) {
    segments = segments.filter(function (x) { return x !== ws; });
    render(); showInfo('Уже есть', 'Такая стрелка уже есть.'); return;
  }
  pushHistory({ type: 'ADD', points: [], segments: [ws], decos: [], target: { gx: (ws.ax + ws.bx) / 2, gy: (ws.ay + ws.by) / 2 } });
  lastPlaced = { kind: 'segment', ax: ws.ax, ay: ws.ay, bx: ws.bx, by: ws.by };
  render();
}
arrowDone.addEventListener('click', finishArrowSession);

function setWireObjectProperty(object, property, value) {
  var newVal = !!value;
  if (property === 'magnetizeWirePoints') {
    var oldMagnetize = !!wireMagnetizePoints;
    if (oldMagnetize === newVal) return;
    wireMagnetizePoints = newVal;
    pushHistory({ type: 'SET_WIRE_MAGNETIZE', oldVal: oldMagnetize, newVal: newVal,
      target: object.ax == null ? { gx: object.gx, gy: object.gy } : objCenter(object) });
    render();
    return;
  }
  if (property === 'showWireLayers' || property === 'showWireSpeeds') {
    var displayOldVal = wireDisplayPropertyEnabled(property);
    if (displayOldVal === newVal) return;
    if (property === 'showWireLayers') wireShowLayers = newVal; else wireShowSpeeds = newVal;
    pushHistory({ type: 'SET_WIRE_DISPLAY', property: property, oldVal: displayOldVal, newVal: newVal,
      target: object.ax == null ? { gx: object.gx, gy: object.gy } : objCenter(object) });
    render();
    return;
  }
  var oldVal = !!object[property];
  if (oldVal === newVal) return;
  object[property] = newVal;
  if (property === 'ignoreAdjacentSignals') activeSignalCacheSignature = null;
  pushHistory({ type: 'SET_WIRE_PROPERTY', object: object, property: property, oldVal: oldVal, newVal: newVal,
    target: object.ax == null ? { gx: object.gx, gy: object.gy } : objCenter(object) });
  render();
}
function setWireLayer(segment, layer) {
  var next = Number(layer), oldVal = wireLayerOf(segment);
  if (!Number.isSafeInteger(next) || next < 1 || next === oldVal) return;
  segment.layer = next;
  pushHistory({ type: 'SET_WIRE_LAYER', segment: segment, oldVal: oldVal, newVal: next, target: objCenter(segment) });
  render();
}
function setWireCreateTopLayer(enabled) {
  var value = !!enabled;
  if (wireCreateTopLayer === value) return;
  wireCreateTopLayer = value;
  scheduleSave();
  render();
}
function resetWireDisplays() {
  var changes = [];
  var oldShowWireLayers = wireShowLayers, oldShowWireSpeeds = wireShowSpeeds;
  decorations.forEach(function (d) {
    if (d.type !== 'wire') return;
    ['showWireLayers', 'showWireSpeeds'].forEach(function (property) {
      if (d[property]) { changes.push({ object: d, property: property, oldVal: true }); d[property] = false; }
    });
  });
  segments.forEach(function (s) {
    if (!s.isWire) return;
    ['showWireLayers', 'showWireSpeeds'].forEach(function (property) {
      if (s[property]) { changes.push({ object: s, property: property, oldVal: true }); s[property] = false; }
    });
  });
  wireShowLayers = false; wireShowSpeeds = false;
  if (!changes.length && !oldShowWireLayers && !oldShowWireSpeeds) { render(); return; }
  pushHistory({ type: 'RESET_WIRE_DISPLAYS', changes: changes, oldShowWireLayers: oldShowWireLayers, oldShowWireSpeeds: oldShowWireSpeeds,
    target: changes.length ? objCenter(changes[0].object) : null });
  render();
}

function setSegSpeed(sg, inf) {
  if (!!sg.speedInf === inf) return;
  sg.speedInf = inf;
  pushHistory({ type: 'SET_SPEED', segment: sg, oldVal: !inf, newVal: inf, target: objCenter(sg) });
  render();
}
function setSegAutoSplitWire(sg, enabled) {
  if (!!sg.autoSplitAtWire === enabled) return;
  var oldVal = !!sg.autoSplitAtWire;
  sg.autoSplitAtWire = enabled;
  pushHistory({ type: 'SET_AUTO_SPLIT_WIRE', segment: sg, oldVal: oldVal, newVal: enabled, target: objCenter(sg) });
  render();
}
function setSegAttachToTarget(sg, enabled) {
  if ((sg.attachToTarget !== false) === enabled) return;
  var oldVal = sg.attachToTarget !== false;
  sg.attachToTarget = enabled;
  pushHistory({ type: 'SET_ATTACH_TARGET', segment: sg, oldVal: oldVal, newVal: enabled, target: objCenter(sg) });
  render();
}

/* ===== НАКОНЕЧНИКИ СТРЕЛОК ===== */
function toggleArrowEnd(s, side) {
  var isA = (side === 'A');
  if (!s.isWire) {
    if (isA) s.arrowA = !s.arrowA; else s.arrowB = !s.arrowB;
    pushHistory({ type: 'SET_ARROW', segment: s, isA: isA, newVal: isA ? s.arrowA : s.arrowB,
      target: { gx: isA ? s.ax : s.bx, gy: isA ? s.ay : s.by } });
    return;
  }
  var rv = findReverse(s);
  var own = [{ seg: s, isA: isA }];
  if (rv) own.push({ seg: rv, isA: !isA });
  var cur = own.some(function (o) { return o.isA ? !!o.seg.arrowA : !!o.seg.arrowB; });
  var nv = !cur, ch = [];
  own.forEach(function (o, i) {
    var old = o.isA ? !!o.seg.arrowA : !!o.seg.arrowB;
    var val = nv ? (i === 0) : false;
    if (old !== val) {
      ch.push({ seg: o.seg, isA: o.isA, old: old, nw: val });
      if (o.isA) o.seg.arrowA = val; else o.seg.arrowB = val;
    }
  });
  if (ch.length) {
    var en = arrowEnds(s);
    pushHistory({ type: 'SET_WIRE_ARROW', changes: ch, target: { gx: (isA ? en.ax : en.bx) / CELL, gy: (isA ? en.ay : en.by) / CELL } });
  }
}

