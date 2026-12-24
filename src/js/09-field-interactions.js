/* ===== КЛИК ПО ПОЛЮ ===== */
function wireMagnetTargetForPoint(point) {
  var nearest = null;
  decorations.forEach(function (deco) {
    if (deco.type !== 'wire') return;
    var distance = Math.hypot(point.gx - deco.gx, point.gy - deco.gy);
    if (distance > 1 + 1e-9) return;
    var exact = distance <= 1e-9;
    if (!exact && !wireMagnetizePoints) return;
    if (!nearest || distance < nearest.distance) nearest = { deco: deco, distance: distance, magnetized: !!wireMagnetizePoints };
  });
  return nearest;
}
function handleTap(cx, cy) {
  if (editorTarget) { closeEditor(true); return; }
  if (uiBlocked()) return;

  if (instPick) { // выбор клетки для установщика: 1/2, затем 2/2
    if (instPick.mode === 'objects') {
      const hit = hitTestAll(cx, cy);
      if (!hit) return;
      const obj = hit.kind === 'label' ? textObj(hit.point) : hit.point || hit.segment || hit.deco;
      if (obj && !instPick.sel.delete(obj)) instPick.sel.add(obj);
      $('instPickHint').textContent = 'Выбрано: ' + instPick.sel.size;
      render(); return;
    }
    var wi = screenToWorld(cx, cy), pi = worldToGrid(wi.wx, wi.wy);
    if (instPick.gx == null) { instPick.gx = pi.gx; instPick.gy = pi.gy; instPick.clickCount = 1; }
    else if (instPick.gx === pi.gx && instPick.gy === pi.gy) instPick.clickCount = 2;
    else { instPick.gx = pi.gx; instPick.gy = pi.gy; instPick.clickCount = 1; }
    if (instPick.mode === 'area' && !instPick.first && instPick.clickCount === 2) {
      instPick.first = pi;
      instPick.gx = instPick.gy = null;
      instPick.clickCount = 0;
      $('instPickHint').textContent = 'Второй угол · два нажатия';
    }
    render(); return;
  }

  if (commandPicking) { cmdPickCoordinate(cx, cy); return; }
  if (placeConstruction(cx, cy)) return;
  if (selectMode) { handleSelectionTap(cx, cy); return; }

  if (placementMode === 'rotate') {
    var hit = hitTestAll(cx, cy);
    if (hit) openRotation([hit.deco || hit.point || hit.segment], false);
    return;
  }
  if (placementMode === 'arrow-diag') {
    var hit = hitTestAll(cx, cy), w = screenToWorld(cx, cy), wx = w.wx, wy = w.wy;
    if (activeArrowSeg) {
      var s = activeArrowSeg, en = arrowEnds(s), side = null, lim = s.isWire ? 30 : 25;
      var dA = Math.hypot(wx - en.ax, wy - en.ay), dB = Math.hypot(wx - en.bx, wy - en.by);
      if (dA < lim && dA <= dB) side = 'A';
      else if (dB < lim) side = 'B';
      if (side) toggleArrowEnd(s, side);
      activeArrowSeg = null; render(); return;
    }
    if (hit && hit.kind === 'segment') { activeArrowSeg = hit.segment; render(); }
    return;
  }

  if (placementMode === 'wire') {
    if (wireStartDeco) {
      var hw = hitTestAll(cx, cy);
      if (hw && hw.deco && isWireEndpointType(hw.deco.type) && hw.deco !== wireStartDeco) connectWires(wireStartDeco, hw.deco);
      else { wireStartDeco = null; render(); }
      return;
    }
    if (wireEndDeco) {
      var he = hitTestAll(cx, cy);
      if (he && he.deco && isWireSourceType(he.deco.type)) connectWires(he.deco, wireEndDeco);
      else { wireEndDeco = null; render(); }
      return;
    }
    selectedLabelKey = null; selectedDecoKey = null;
    placeDecorationAt(cx, cy, 'wire');   // клик по блоку - убрать, по пустому месту - поставить
    return;
  }

  if (placementMode === 'color') {
    var hc = hitTestAll(cx, cy);
    if (hc) startColorForHit(hc);
    return;
  }

  if (placementMode && typeof placementMode === 'object' && placementMode.type === 'custom') {
    var wc = screenToWorld(cx, cy), pc = worldToGrid(wc.wx, wc.wy);
    if (!pendingCustom) {
      pendingCustom = { templateIndex: placementMode.index, gx: pc.gx, gy: pc.gy, clickCount: 1 };
      customOverlay.classList.add('show');
    } else if (pendingCustom.gx === pc.gx && pendingCustom.gy === pc.gy) pendingCustom.clickCount = 2;
    else { pendingCustom.gx = pc.gx; pendingCustom.gy = pc.gy; pendingCustom.clickCount = 1; }
    render(); return;
  }

  if (placementMode) {
    selectedLabelKey = null; selectedDecoKey = null;
    if (placementMode === 'point') placePointAt(cx, cy); else placeDecorationAt(cx, cy, placementMode);
    return;
  }

  var ht = hitTestText(cx, cy);
  if (ht) {
    if (ht.kind === 'label') { handleLabelClick(ht.point); return; }
    if (ht.kind === 'decoText') { handleDecoTextClick(ht.deco); return; }
  }
  if (selectedLabelKey || selectedDecoKey) { selectedLabelKey = null; selectedDecoKey = null; render(); }

  var w2 = screenToWorld(cx, cy), p = worldToGrid(w2.wx, w2.wy);
  if (!firstPoint) {
    firstPoint = p;
    var firstWireSnap = wireMagnetTargetForPoint(p);
    if (firstWireSnap) firstPoint.wireSnap = firstWireSnap;
    secondPoint = null; render(); return;
  }
  if (!secondPoint) {
    if (samePoint(p, firstPoint)) return;
    var firstSnap = firstPoint.wireSnap, secondSnap = wireMagnetTargetForPoint(p);
    if (firstSnap && secondSnap && firstSnap.deco !== secondSnap.deco && (firstSnap.magnetized || secondSnap.magnetized)) {
      var firstWire = firstSnap.deco, secondWire = secondSnap.deco;
      firstPoint = null; secondPoint = null;
      startArrowSession({ gx: firstWire.gx, gy: firstWire.gy }, { gx: secondWire.gx, gy: secondWire.gy }, firstWire, secondWire);
      return;
    }
    secondPoint = p; render(); return;
  }
  if (samePoint(p, firstPoint) || samePoint(p, secondPoint)) {
    if (!segmentExists(firstPoint, secondPoint)) {
      // отрезок поставлен точками НА два узла провода (блок/установщик/группа): считаем это попыткой создать стрелку МЕЖДУ ними
      var wa = decorations.get(key(firstPoint.gx, firstPoint.gy)), wb = decorations.get(key(secondPoint.gx, secondPoint.gy));
      if (wa && wb && isWireEndpointType(wa.type) && isWireEndpointType(wb.type) && (isWireSourceType(wa.type) || isWireSourceType(wb.type))) {
        var fp = firstPoint, sp = secondPoint;
        firstPoint = null; secondPoint = null;
        startArrowSession(fp, sp, wa, wb);
        return;
      }
      var seg = { ax: firstPoint.gx, ay: firstPoint.gy, bx: secondPoint.gx, by: secondPoint.gy, arrowA: false, arrowB: false, color: null };
      segments.push(seg);
      var aP = [], p1 = addPoint(firstPoint.gx, firstPoint.gy), p2 = addPoint(secondPoint.gx, secondPoint.gy);
      if (p1) aP.push(p1); if (p2) aP.push(p2);
      pushHistory({ type: 'ADD', points: aP, segments: [seg], decos: [], target: { gx: (firstPoint.gx + secondPoint.gx) / 2, gy: (firstPoint.gy + secondPoint.gy) / 2 } });
      lastPlaced = { kind: 'segment', ax: seg.ax, ay: seg.ay, bx: seg.bx, by: seg.by };
    }
    firstPoint = null; secondPoint = null; render(); return;
  }
  firstPoint = p; secondPoint = null; render();
}
function handleLabelClick(pt) {
  var k = key(pt.gx, pt.gy);
  if (selectedLabelKey === k) { selectedLabelKey = null; selectedDecoKey = null; render(); openEditor({ kind: 'label', ref: pt }); return; }
  selectedLabelKey = k; selectedDecoKey = null; render();
}
function handleDecoTextClick(dec) {
  var k = key(dec.gx, dec.gy);
  if (selectedDecoKey === k) { openEditor({ kind: 'deco', ref: dec }); return; }
  selectedDecoKey = k; selectedLabelKey = null; render();
}

function addWireCancelButton(row) {
  var cancel = mkBtn('Отменить протягивание', '#d32f2f', '#fff', function () {
    hideDeleteLayer(); cancelWireConnection();
  });
  row.appendChild(cancel);
  return cancel;
}
function addWireDisplaySettings(wrapper, object) {
  var display = menuSection(wrapper, 'Отображение параметров', '', true);
  var inputs = [];
  [['showWireLayers', 'Показывать слои стрелок'], ['showWireSpeeds', 'Показывать скорости стрелок']].forEach(function (entry) {
    var check = mkCheck(entry[1], wireDisplayPropertyEnabled(entry[0]));
    check.el.style.flexBasis = '100%';
    check.el.style.whiteSpace = 'normal';
    check.input.style.flexShrink = '0';
    check.input.onchange = function () { setWireObjectProperty(object, entry[0], check.input.checked); };
    inputs.push(check.input);
    display.appendChild(check.el);
  });
  var row = mkRow('4px');
  var reset = mkBtn('Отключить все отображения', '#e0e0e0', '#222', function () { resetWireDisplays(); inputs.forEach(function (input) { input.checked = false; }); });
  row.appendChild(reset); display.appendChild(row);
}

/* ===== МЕНЮ ДОЛГОГО НАЖАТИЯ НА ОБЪЕКТАХ ПОЛЯ ===== */
function showDeleteFor(hit, cx, cy) {
  var target = null;
  if (hit.kind === 'label') target = { kind: 'label', point: hit.point };
  else if (hit.kind === 'point') target = { kind: 'point', point: hit.point };
  else if (hit.kind === 'decoText' || hit.kind === 'deco') target = { kind: 'decoration', deco: hit.deco };
  else if (hit.kind === 'segment') target = { kind: 'segment', segment: hit.segment };
  if (!target) return;
  if (target.kind === 'decoration' && wireStartDeco && target.deco !== wireStartDeco && isWireEndpointType(target.deco.type)) wireEndDeco = target.deco;
  pendingDelete = target;
  var name = target.deco ? DECO_NAMES[target.deco.type] : target.segment ?
    (target.segment.isWire ? 'Синяя стрелка провода' : 'Отрезок') : target.kind === 'label' ? 'Подпись' : 'Точка';
  if (target.deco && target.deco.type === 'inverter') {
    if (target.deco._disabledByInverter) name += ' (выключенный ' + (target.deco.temporaryInversion ? 'временный' : 'постоянный') + ')';
    else if (target.deco.temporaryInversion) name += ' (временный)';
  }
  const center = objCenter(target.deco || target.segment || target.point);
  const wrapper = beginDeleteMenu(name || 'Объект', fmtXY(center.gx, center.gy));
  const row1 = mkRow();
  row1.classList.add('menu-main');

  if (target.kind === 'point') {
    var pt = target.point;
    row1.appendChild(mkBtn('Удалить точку', '#d32f2f', '#fff', performDelete));
  } else {
    row1.appendChild(mkBtn('Удалить', '#d32f2f', '#fff', performDelete));
  }
  wrapper.appendChild(row1);

  // Точки и блоки хранятся отдельно и могут оказаться в одной координате.
  // hitTestAll выбирает верхний объект по порядку отрисовки, поэтому даём
  // открыть меню второго объекта прямо из текущего меню.
  var overlappingTarget = null;
  if (target.kind === 'point' || target.kind === 'label') {
    var sameCellDeco = decorations.get(key(target.point.gx, target.point.gy));
    if (sameCellDeco && isWireEndpointType(sameCellDeco.type)) overlappingTarget = { kind: 'decoration', deco: sameCellDeco };
  } else if (target.kind === 'decoration' && isWireEndpointType(target.deco.type)) {
    var sameCellPoint = points.get(key(target.deco.gx, target.deco.gy));
    if (sameCellPoint) overlappingTarget = sameCellPoint.noDot
      ? { kind: 'label', point: sameCellPoint }
      : { kind: 'point', point: sameCellPoint };
  }
  if (overlappingTarget) {
    var overlapRow = mkRow('4px');
    var overlapName = overlappingTarget.deco
      ? (DECO_NAMES[overlappingTarget.deco.type] || 'блок')
      : overlappingTarget.kind === 'label' ? 'подпись' : 'точка';
    var overlapButton = mkBtn('Открыть меню: ' + overlapName, '#e3f2fd', '#0d47a1', function () {
      hideDeleteLayer();
      showDeleteFor(overlappingTarget, cx, cy);
    });
    overlapButton.style.flex = '1';
    overlapRow.appendChild(overlapButton);
    wrapper.appendChild(overlapRow);
  }

  if (target.deco && ['command','installer','group'].includes(target.deco.type)) {
    row1.appendChild(mkBtn('Активировать', '#c2185b', '#fff', () => {
      const dec = target.deco;
      hideDeleteLayer();
      if (dec.type === 'command') runCommandBlock(dec, { triggered: true });
      else { openInstSettings(dec); activateInstallerDraft(); closeInstSession(); }
    }));
  }
  let signals;
  if (target.kind === 'decoration' && target.deco.type === 'command') {
    var command = target.deco, commandRow = mkRow('4px');
    row1.prepend(mkBtn('Настройки', '#9e9e9e', '#fff', function () { hideDeleteLayer(); openCommandSettings(command); }));
    commandRow.appendChild(mkBtn('Соединить провод', '#2196f3', '#fff', function () {
      hideDeleteLayer(); if (wireStartDeco) connectWires(wireStartDeco, command); else startWireTo(command);
    }));
    addWireCancelButton(commandRow);
    const previewOn = commandPreviewTarget === command;
    const previewButton = mkBtn(previewOn ? 'Скрыть предпросмотр' : 'Предварительное действие', '#007a8c', '#fff', () => {
      hideDeleteLayer();
      if (previewOn) { clearCommandPreview(); render(); }
      else runCommandBlock(command, { preview: true });
    });
    previewButton.disabled = !previewOn && !cmdHasPreview(command, command.code || '', command.commandSafe);
    commandRow.appendChild(previewButton);
    signals = menuSection(wrapper, 'Синяя стрелка провода и предпросмотр', previewOn ? 'Включён' : '', previewOn || !!wireStartDeco);
    signals.append(commandRow);
  }
  if (target.kind === 'decoration' && target.deco.type === 'button') {
    var d = target.deco, rb = mkRow('4px');
    row1.appendChild(mkBtn('Нажать', '#4caf50', '#fff', function () { hideDeleteLayer(); pressButton(d); }));
    var togB = mkBtn(d.toggleState ? 'Отжать' : 'Зажать', '#ff9800', '#fff', function () { hideDeleteLayer(); toggleButton(d); });
    togB.style.flex = '1';
    var exB = mkBtn('Выйти из цикла', '#c2185b', '#fff', function () { hideDeleteLayer(); exitCycle(d); });
    exB.style.flex = '1';
    rb.appendChild(togB); rb.appendChild(exB); wrapper.appendChild(rb);
  }

  // Настройки стрелки-провода находятся между основными действиями и группами.
  if (target.kind === 'segment' && target.segment.isWire) {
    var sg = target.segment;
    var wireSettings = menuSection(wrapper, 'Параметры синей стрелки провода', '', true);
    var c1 = mkCheck('1 секунда - 5 клеток', !sg.speedInf), c2 = mkCheck('1 секунда - ω клеток', !!sg.speedInf);
    var syncChecks = function () { c1.input.checked = !sg.speedInf; c2.input.checked = !!sg.speedInf; };
    c1.input.onchange = function () { setSegSpeed(sg, false); syncChecks(); };
    c2.input.onchange = function () { setSegSpeed(sg, true); syncChecks(); };
    wireSettings.append(c1.el, c2.el);
    var r4 = document.createElement('div');
    var allB = mkBtn('Применить ко всем стрелкам', '#e0e0e0', '#333', function () {
      hideDeleteLayer();
      var val = !!sg.speedInf;
      showConfirm('Применить ко всем стрелкам?', 'Скорость «' + (val ? '1 секунда - ω клеток' : '1 секунда - 5 клеток') + '» будет задана всем стрелкам.', function () {
        var ch = [];
        segments.forEach(function (s) { if (s.isWire && !!s.speedInf !== val) { ch.push({ seg: s, old: !!s.speedInf }); s.speedInf = val; } });
        if (ch.length) pushHistory({ type: 'SPEED_ALL', changes: ch, newVal: val, target: objCenter(ch[0].seg) });
        render();
      }, 'Да', 'Нет');
    });
    r4.appendChild(allB); wireSettings.appendChild(r4);
    var c3 = mkCheck('При строительстве провода автоматически выбирать 1-й вариант направления стрелки', arrowAutoFirst.checked);
    c3.el.style.flexBasis = '100%';
    c3.el.style.whiteSpace = 'normal';
    c3.input.style.flexShrink = '0';
    c3.input.onchange = function () { arrowAutoFirst.checked = c3.input.checked; };
    wireSettings.appendChild(c3.el);
    var c4 = mkCheck('Автоматически делить стрелку на 2 провода при пересечении блоком провода', !!sg.autoSplitAtWire);
    c4.el.style.flexBasis = '100%';
    c4.el.style.whiteSpace = 'normal';
    c4.input.style.flexShrink = '0';
    c4.input.onchange = function () { setSegAutoSplitWire(sg, c4.input.checked); };
    wireSettings.appendChild(c4.el);
    var c5 = mkCheck('Стрелки прикрепляются к блокам, к которым направлены', sg.attachToTarget !== false);
    c5.el.style.flexBasis = '100%';
    c5.el.style.whiteSpace = 'normal';
    c5.input.style.flexShrink = '0';
    c5.input.onchange = function () { setSegAttachToTarget(sg, c5.input.checked); };
    wireSettings.appendChild(c5.el);
    var layerRow = mkRow('5px'), layerText = document.createElement('span');
    var updateLayerText = function () { layerText.textContent = 'Слой стрелки: ' + wireLayerOf(sg) + ' (текущ. макс.: ' + wireMaxLayer() + ')'; };
    updateLayerText();
    layerText.style.cssText = 'font:600 12px/1.35 system-ui,sans-serif;color:#333;flex:0 0 auto;white-space:nowrap;';
    var raiseLayer = mkBtn('Поднять на 1 слой', '#4caf50', '#fff', function () { setWireLayer(sg, Math.min(Number.MAX_SAFE_INTEGER, wireLayerOf(sg) + 1)); updateLayerText(); });
    var lowerLayer = mkBtn('Опустить на 1 слой', '#8e24aa', '#fff', function () { setWireLayer(sg, Math.max(1, wireLayerOf(sg) - 1)); updateLayerText(); });
    layerRow.style.flexBasis = '100%'; layerRow.style.justifyContent = 'flex-start';
    layerRow.append(layerText, raiseLayer, lowerLayer); wireSettings.appendChild(layerRow);
    var topLayerCheck = mkCheck('Всегда создавать стрелку на самом верхнем слое', wireCreateTopLayer);
    topLayerCheck.el.style.flexBasis = '100%'; topLayerCheck.el.style.whiteSpace = 'normal';
    topLayerCheck.input.style.flexShrink = '0';
    topLayerCheck.input.onchange = function () { setWireCreateTopLayer(topLayerCheck.input.checked); };
    wireSettings.appendChild(topLayerCheck.el);
  }

  if (target.kind === 'decoration' && isWireSourceType(target.deco.type)) {
    var wd = target.deco, rw = mkRow('4px'), wb;
    if (wireStartDeco && wireStartDeco !== wd) {
      wb = mkBtn('Соединить провод', '#4caf50', '#fff', function () { hideDeleteLayer(); connectWires(wireStartDeco, wd); });
    } else if (wireEndDeco) {
      wb = mkBtn('Соединить провод', '#4caf50', '#fff', function () { hideDeleteLayer(); connectWires(wd, wireEndDeco); });
    } else {
      wb = mkBtn('Протянуть провод', '#173f70', '#fff', function () { hideDeleteLayer(); startWireFrom(wd); });
    }
    wb.style.flex = '1'; rw.appendChild(wb); addWireCancelButton(rw); wrapper.appendChild(rw);
  }

  if (target.kind === 'decoration' && target.deco.type === 'world') {
    var world = target.deco, rw = mkRow('4px');
    row1.prepend(mkBtn('Настройки', '#9e9e9e', '#fff', function () { hideDeleteLayer(); openInstSettings(world); }));
    var worldWire = wireStartDeco && wireStartDeco !== world
      ? mkBtn('Соединить провод', '#4caf50', '#fff', function () { hideDeleteLayer(); connectWires(wireStartDeco, world); })
      : mkBtn('Соединить провод', '#2196f3', '#fff', function () { hideDeleteLayer(); startWireTo(world); });
    worldWire.style.flex = '1'; rw.appendChild(worldWire); addWireCancelButton(rw);
    signals = menuSection(wrapper, 'Синяя стрелка провода', wireStartDeco ? 'Выберите второй блок' : '', !!wireStartDeco);
    signals.append(rw);
  }

  if (target.kind === 'decoration' && (target.deco.type === 'installer' || target.deco.type === 'group')) {
    var idc = target.deco, ri = mkRow('4px'), ib, r3i = mkRow('4px'), r4i = mkRow('4px');
    row1.prepend(mkBtn('Настройки', '#9e9e9e', '#fff', function () { hideDeleteLayer(); openInstSettings(idc); }));
    if (wireStartDeco && wireStartDeco !== idc) {
      ib = mkBtn('Соединить провод', '#4caf50', '#fff', function () { hideDeleteLayer(); connectWires(wireStartDeco, idc); });
    } else {
      ib = mkBtn('Соединить провод', '#2196f3', '#fff', function () { hideDeleteLayer(); startWireTo(idc); });
    }
    var pvOn = previewSet.has(idc);
    signals = menuSection(wrapper, 'Синяя стрелка провода и предпросмотр', pvOn || allPreview ? 'Включён' : '', pvOn || allPreview || !!wireStartDeco);
    ri.appendChild(ib); addWireCancelButton(ri); signals.append(ri);
    var pvB = mkBtn(pvOn ? 'Отключить действие' : 'Предварительное действие', pvOn ? '#e0e0e0' : '#00acc1', pvOn ? '#333' : '#fff', function () {
      hideDeleteLayer();
      if (pvOn) hideInstPreview(idc); else showInstPreview(idc);
    });
    pvB.disabled = !pvOn && !triggerHasPreview(idc);
    pvB.style.flex = '1'; r3i.appendChild(pvB); signals.append(r3i);
    var alB = mkBtn(allPreview ? 'Отключить все действия' : 'Все действия триггеров', allPreview ? '#e0e0e0' : '#00897b', allPreview ? '#333' : '#fff', function () {
      hideDeleteLayer(); allPreview = !allPreview; render();
    });
    alB.disabled = !allPreview && !Array.from(decorations.values()).some(triggerHasPreview);
    alB.style.flex = '1'; r4i.appendChild(alB); signals.append(r4i);
  }

  if (target.kind === 'label' && target.point.label && !target.point.noDot) {
    var r2 = mkRow('2px');
    var dirs = [{ d: 'up', t: 'T↑' }, { d: 'down', t: 'T↓' }, { d: 'left', t: 'T←' }, { d: 'right', t: 'T→' }];
    dirs.forEach(function (dir, idx) {
      var b = document.createElement('button');
      b.className = 'dir-btn' + ((target.point.textDir || 'up') === dir.d ? ' active' : '');
      b.textContent = dir.t; b.style.flex = '1';
      b.onpointerdown = function (e) { e.stopPropagation(); };
      b.onclick = function (e) {
        e.stopPropagation();
        var od = target.point.textDir || 'up'; if (od === dir.d) return;
        target.point.textDir = dir.d;
        pushHistory({ type: 'EDIT_TEXT_DIR', point: target.point, oldDir: od, newDir: dir.d, target: { gx: target.point.gx, gy: target.point.gy } });
        r2.querySelectorAll('.dir-btn').forEach(function (bb, i) { bb.classList.toggle('active', dirs[i].d === dir.d); });
        render();
      };
      r2.appendChild(b);
    });
    wrapper.appendChild(r2);
  }

  // у точки новая строка «Удалить все связи»
  if (target.kind === 'point' && pointLinks(target.point).length) {
    var rl = mkRow('4px'), pt2 = target.point;
    var lb = mkBtn('Удалить все связи', '#ff7043', '#fff', function () { hideDeleteLayer(); deleteLinks(pt2); });
    lb.style.flex = '1'; rl.appendChild(lb); wrapper.appendChild(rl);
  }

  var objectRow = mkRow('4px');
  objectRow.classList.add('field-object-actions');
  objectRow.appendChild(editorActionButton('move', 'Переместить', () => { hideDeleteLayer(); startMovingFieldObject(target); }));
  objectRow.appendChild(editorActionButton('copy', 'Копировать', () => { hideDeleteLayer(); copyFieldObject(target); }));
  objectRow.appendChild(editorActionButton('new', '+ Новый объект', () => { hideDeleteLayer(); saveFieldObjectTemplate(target); }));
  const colorItem = makeItem(fieldTargetObject(target), target.deco ? 'deco' : target.kind);
  if (!isColorLocked(colorItem)) {
    objectRow.appendChild(editorActionButton('color', 'Цвет', () => { hideDeleteLayer(); openColorSession([colorItem], false); }));
  }
  const rotationObject = fieldTargetObject(target);
  if (target.kind !== 'label' && !rotationObject.isWire && !TRIGGER_TYPES.includes(rotationObject.type)) {
    objectRow.appendChild(editorActionButton('rotate', 'Вращать', () => { hideDeleteLayer(); openRotation([rotationObject], false, true); }));
  }
  row1.after(objectRow);

  if (target.kind === 'decoration' && target.deco.type === 'inverter') {
    var inverter = target.deco;
    var inverterSettings = menuSection(wrapper, 'Параметры инвертора', '', true);
    var temporaryMode = mkCheck('Временное инвертирование', !!inverter.temporaryInversion);
    temporaryMode.el.style.flexBasis = '100%';
    temporaryMode.input.onchange = function () {
      var oldMode = !!inverter.temporaryInversion, newMode = !!temporaryMode.input.checked;
      if (oldMode === newMode) return;
      setInverterTemporaryMode(inverter, newMode);
      pushHistory({ type: 'SET_INVERTER_MODE', dec: inverter, oldMode: oldMode, newMode: newMode,
        target: { gx: inverter.gx, gy: inverter.gy } });
      render();
    };
    inverterSettings.appendChild(temporaryMode.el);
    var linkedInvertersMode = mkCheck('Инвертировать саму работу инвертаторов (работает по синей стрелке провода от одного инвертора к другому)', !!inverter.invertOtherInverters);
    linkedInvertersMode.el.style.flexBasis = '100%';
    linkedInvertersMode.el.style.whiteSpace = 'normal';
    linkedInvertersMode.input.style.flexShrink = '0';
    linkedInvertersMode.input.onchange = function () {
      var oldMode = !!inverter.invertOtherInverters, newMode = !!linkedInvertersMode.input.checked;
      if (oldMode === newMode) return;
      setInverterLinkMode(inverter, newMode);
      pushHistory({ type: 'SET_INVERTER_LINK_MODE', dec: inverter, oldMode: oldMode, newMode: newMode,
        target: { gx: inverter.gx, gy: inverter.gy } });
      render();
    };
    inverterSettings.appendChild(linkedInvertersMode.el);
  }

  if (target.kind === 'decoration' && target.deco.type === 'memory') {
    var mem = target.deco;
    var memorySettings = menuSection(wrapper, 'Параметры блока памяти', '', true);
    function memorySnapshot() {
      return { memoryCharge: mem.memoryCharge, memoryBaseCharge: mem.memoryBaseCharge || 0,
        memoryNoOutput: !!mem.memoryNoOutput, memoryLimit: mem.memoryLimit == null ? null : mem.memoryLimit,
        memoryPassOverflow: mem.memoryPassOverflow !== false };
    }
    function changeMemory(changes) {
      var oldSettings = memorySnapshot();
      Object.assign(mem, changes);
      mem._memoryPendingSends = 0; mem._memoryNextSendAt = null;
      if (Object.hasOwn(changes, 'memoryCharge')) mem._memoryCredits = [];
      var newSettings = memorySnapshot();
      pushHistory({ type: 'SET_MEMORY_SETTINGS', dec: mem, oldSettings: oldSettings, newSettings: newSettings,
        target: { gx: mem.gx, gy: mem.gy } });
      render();
    }
    function memoryNumberRow(label, value, confirm) {
      var row = mkRow('5px'), title = document.createElement('span'), input = document.createElement('input');
      title.textContent = label; title.style.cssText = 'font: 600 12px/1.35 system-ui,sans-serif;color:#333;'; input.type = 'text'; input.value = value;
      input.style.cssText = 'width:90px;min-width:0;padding:5px 7px;border:1px solid #b8c5d3;border-radius:6px;';
      row.style.alignItems = 'center'; title.style.flex = '1';
      var ok = mkBtn('ОК', '#4caf50', '#fff', function () { confirm(input.value.trim(), input); });
      input.onpointerdown = function (e) { e.stopPropagation(); };
      row.append(title, input, ok); memorySettings.appendChild(row);
    }
    function readMemoryNumber(value) {
      if (!/^(0|[1-9]\d*)$/.test(value)) return null;
      var number = Number(value);
      return Number.isSafeInteger(number) ? number : null;
    }
    memoryNumberRow('Базовое число:', String(mem.memoryBaseCharge || 0), function (value, input) {
      var number = readMemoryNumber(value);
      if (number == null) { showInfo('Недопустимое число', 'Введите целое число от 0 до 9007199254740991.'); return; }
      input.value = String(number);
      changeMemory({ memoryBaseCharge: number, memoryCharge: number });
    });
    var noOutput = mkCheck('Не отдавать энергию без спец. блоков', !!mem.memoryNoOutput);
    noOutput.el.style.flexBasis = '100%';
    noOutput.input.onchange = function () { changeMemory({ memoryNoOutput: noOutput.input.checked }); };
    memorySettings.appendChild(noOutput.el);
    memoryNumberRow('Лимит на число / энергию:', mem.memoryLimit == null ? 'нету' : String(mem.memoryLimit), function (value, input) {
      var limit = value.toLowerCase() === 'нету' ? null : readMemoryNumber(value);
      if (limit == null && value.toLowerCase() !== 'нету') { showInfo('Недопустимый лимит', 'Введите целое число от 0 до 9007199254740991 либо «нету».'); return; }
      input.value = limit == null ? 'нету' : String(limit);
      changeMemory({ memoryLimit: limit });
    });
    var passOverflow = mkCheck('Пропускать энергию выше лимита блока', mem.memoryPassOverflow !== false);
    passOverflow.el.style.flexBasis = '100%';
    passOverflow.input.onchange = function () { changeMemory({ memoryPassOverflow: passOverflow.input.checked }); };
    memorySettings.appendChild(passOverflow.el);
  }

  if (target.kind === 'decoration' && target.deco.type === 'wire') {
    var wireBlock = target.deco;
    var wireBlockSettings = menuSection(wrapper, 'Параметры синего блока провода', '', true);
    var ignoreNeighbors = mkCheck('Не получать сигнал от соседей в радиусе 1 квадрата (пропуск только по стрелкам)', !!wireBlock.ignoreAdjacentSignals);
    ignoreNeighbors.el.style.flexBasis = '100%'; ignoreNeighbors.el.style.whiteSpace = 'normal';
    ignoreNeighbors.input.style.flexShrink = '0';
    ignoreNeighbors.input.onchange = function () { setWireObjectProperty(wireBlock, 'ignoreAdjacentSignals', ignoreNeighbors.input.checked); };
    wireBlockSettings.appendChild(ignoreNeighbors.el);
    var magnetizeWirePoints = mkCheck('Примагничивать точки для создания синих стрелок у всех синих блоков', !!wireMagnetizePoints);
    magnetizeWirePoints.el.style.flexBasis = '100%'; magnetizeWirePoints.el.style.whiteSpace = 'normal';
    magnetizeWirePoints.input.style.flexShrink = '0';
    magnetizeWirePoints.input.onchange = function () { setWireObjectProperty(wireBlock, 'magnetizeWirePoints', magnetizeWirePoints.input.checked); };
    wireBlockSettings.appendChild(magnetizeWirePoints.el);
    addWireDisplaySettings(wrapper, wireBlock);
  } else if (target.kind === 'segment' && target.segment.isWire) addWireDisplaySettings(wrapper, target.segment);

  // у всех объектов: разделитель, «Добавить в группу», «Убрать из групп», «В группах: ...»
  var gObj = target.kind === 'label' ? textObj(target.point) : target.kind === 'point' ? target.point : (target.kind === 'decoration' ? target.deco : target.segment);
  const groups = gObj.groups || [];
  addGroupRows(menuSection(wrapper, 'Группы', groups.length ? 'Есть' : 'Нет'), gObj);

  openDeleteMenu(cx, cy);
  render();
}

function performDelete() {
  if (!pendingDelete) return;
  var t = pendingDelete; pendingDelete = null;
  if (t.kind === 'label') {
    var lp = t.point, label = lp.label, lg = (lp.labelGroups || []).slice();
    lp.label = ''; lp.labelGroups = []; selectedLabelKey = null;
    pushHistory({ type: 'DEL_TEXT', pt: lp, label: label, groups: lg, target: objCenter(lp) });
    hideDeleteLayer(); render(); return;
  }
  if (t.kind === 'point' && t.point.label) {
    var dp = t.point, dg = (dp.groups || []).slice(); dp.noDot = true; dp.groups = [];
    pushHistory({ type: 'DEL_DOT', pt: dp, groups: dg, target: objCenter(dp) });
    hideDeleteLayer(); render(); return;
  }
  var dP = [], dS = [], dD = [], ctr;
  if (t.kind === 'point') {
    var pt = t.point; points.delete(key(pt.gx, pt.gy)); dP.push(pt);
    if (selectedLabelKey === key(pt.gx, pt.gy)) selectedLabelKey = null;
    ctr = { gx: pt.gx, gy: pt.gy };
  } else if (t.kind === 'segment') {
    dS.push(t.segment); segments = segments.filter(function (s) { return s !== t.segment; });
    ctr = objCenter(t.segment);
  } else if (t.kind === 'decoration') {
    var dec = t.deco, kk = key(dec.gx, dec.gy);
    decorations.delete(kk); dD.push(dec);
    previewSet.delete(dec);
    if (isWireEndpointType(dec.type)) {
      segments = segments.filter(function (s) {
        var touch = s.isWire && ((s.ax === dec.gx && s.ay === dec.gy) || (s.bx === dec.gx && s.by === dec.gy));
        if (touch) dS.push(s);
        return !touch;
      });
    }
    if (selectedDecoKey === kk) selectedDecoKey = null;
    if (lastPlacedTxtKey === kk) lastPlacedTxtKey = null;
    if (lastPlaced && lastPlaced.key === kk) lastPlaced = null;
    ctr = { gx: dec.gx, gy: dec.gy };
  }
  pushHistory({ type: 'DEL', points: dP, segments: dS, decos: dD, target: ctr });
  deleteLayer.classList.remove('show'); render();
}

/* ===== КАСАНИЯ И ЖЕСТЫ ===== */
var pointers = new Map(), gesture = null, tapCandidate = null, longPressTimer = null, longPressFired = false;
function cancelLongPress() { if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; } }
function releasePtr(id) { if (pointers.has(id)) { pointers.delete(id); try { board.releasePointerCapture(id); } catch (_) {} } }
function uiBlocked() {
  return editorTarget || arrowSession || !!document.querySelector('.modal-overlay.show:not(.minimized)');
}

board.addEventListener('pointerdown', function (e) {
  if (e.button !== 0) return;
  if (fieldAction?.kind === 'move') {
    if (!uiBlocked()) fieldMovePointerStart(e);
    return;
  }
  if (pendingPaste) {
    pasteDrag = { startX: e.clientX, startY: e.clientY, origGx: pendingPaste.offsetGx, origGy: pendingPaste.offsetGy };
    try { board.setPointerCapture(e.pointerId); } catch (_) {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); gesture = null; return;
  }
  if (selectMode && selectCorner1 && selectCorner2) {
    if (moveMode) {
      moveDrag = { startX: e.clientX, startY: e.clientY, gdx: 0, gdy: 0, origRect: getSelectionRect(), step: getMoveStep(getSelectionRect()) };
      try { board.setPointerCapture(e.pointerId); } catch (_) {}
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); gesture = null; return;
    }
    cancelSelection(); return;
  }
  try { board.setPointerCapture(e.pointerId); } catch (_) {}
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  startGesture();
  if (pointers.size === 1) {
    tapCandidate = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), moved: false, touch: e.pointerType === 'touch' };
    longPressFired = false; cancelLongPress();
    if (!fieldAction && !pendingCustom && !instPick && !uiBlocked()) {
      longPressTimer = setTimeout(openHeldObject, 450);
    }
  } else { tapCandidate = null; cancelLongPress(); }
});

board.addEventListener('pointermove', function (e) {
  if (fieldAction?.kind === 'move') { fieldMovePointerUpdate(e); return; }
  if (pendingPaste) {
    if (!pasteDrag) return;
    var st = pendingPaste.step || 0.5;
    var dx = (e.clientX - pasteDrag.startX) / (CELL * view.k), dy = (e.clientY - pasteDrag.startY) / (CELL * view.k);
    pendingPaste.offsetGx = Math.round((pasteDrag.origGx + dx) / st) * st;
    pendingPaste.offsetGy = Math.round((pasteDrag.origGy + dy) / st) * st;
    render(); return;
  }
  if (moveDrag && pointers.has(e.pointerId)) {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    var s2 = moveDrag.step || 0.5;
    var mx = (e.clientX - moveDrag.startX) / (CELL * view.k), my = (e.clientY - moveDrag.startY) / (CELL * view.k);
    moveDrag.gdx = Math.round(mx / s2) * s2; moveDrag.gdy = Math.round(my / s2) * s2;
    render(); return;
  }
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (tapCandidate && tapCandidate.id === e.pointerId) {
    var ddx = e.clientX - tapCandidate.x, ddy = e.clientY - tapCandidate.y;
    if (ddx * ddx + ddy * ddy > 100) { tapCandidate.moved = true; cancelLongPress(); }
  }
  moveGesture();
});

function endPointer(e) {
  if (e.button !== 0) return;
  if (fieldAction?.kind === 'move') { fieldMovePointerEnd(e, false); return; }
  if (pendingPaste) { pasteDrag = null; releasePtr(e.pointerId); return; }
  if (moveDrag) {
    var gdx = moveDrag.gdx, gdy = moveDrag.gdy; moveDrag = null;
    releasePtr(e.pointerId);
    if (gdx === 0 && gdy === 0) cancelSelection(); else { applyMove(gdx, gdy); render(); }
    return;
  }
  if (!pointers.has(e.pointerId)) return;
  if (tapCandidate?.touch && Date.now() - tapCandidate.t >= 450) openHeldObject();
  cancelLongPress();
  var wasTap = tapCandidate && tapCandidate.id === e.pointerId && !tapCandidate.moved && !longPressFired && (Date.now() - tapCandidate.t < 600);
  releasePtr(e.pointerId);
  if (wasTap) handleTap(e.clientX, e.clientY);
  tapCandidate = null; longPressFired = false; startGesture();
}
board.addEventListener('pointerup', endPointer);
// ПКМ открывает то же меню, что и удержание; не создаёт точку и не начинает перемещение.
function openHeldObject() {
  cancelLongPress();
  if (!tapCandidate || tapCandidate.moved || longPressFired || selectMode || commandPicking || uiBlocked() || pointers.size !== 1) return false;
  const hit = hitTestAll(tapCandidate.x, tapCandidate.y);
  if (!hit) return false;
  longPressFired = true;
  showDeleteFor(hit, tapCandidate.x, tapCandidate.y);
  return true;
}
board.addEventListener('contextmenu', function (e) {
  e.preventDefault();
  if (e.pointerType === 'touch' || tapCandidate?.touch) {
    if (tapCandidate && Date.now() - tapCandidate.t >= 350) openHeldObject();
    return;
  }
  cancelLongPress();
  if (fieldAction || commandPicking || longPressFired || uiBlocked() || pointers.size || pendingPaste || pendingCustom || instPick || moveDrag || selectMode) return;
  tapCandidate = null;
  var hit = hitTestAll(e.clientX, e.clientY);
  if (hit) showDeleteFor(hit, e.clientX, e.clientY);
});
board.addEventListener('wheel', function (e) {
  e.preventDefault();
  if (uiBlocked() || pointers.size || moveDrag || pasteDrag || fieldAction?.drag) return;
  var delta = e.deltaY || e.deltaX;
  if (!delta || !Number.isFinite(delta)) return;
  if (e.deltaMode === 1) delta *= 16;
  else if (e.deltaMode === 2) delta *= window.innerHeight;
  cancelLongPress(); hideCtrlTooltip();
  zoomAt(e.clientX, e.clientY, Math.exp(-clamp(delta, -240, 240) * 0.002));
}, { passive: false });
board.addEventListener('pointercancel', function (e) {
  if (fieldAction?.kind === 'move') { fieldMovePointerEnd(e, true); return; }
  if (pendingPaste) { pasteDrag = null; releasePtr(e.pointerId); return; }
  if (moveDrag) { moveDrag = null; releasePtr(e.pointerId); render(); return; }
  cancelLongPress(); releasePtr(e.pointerId);
  tapCandidate = null; longPressFired = false; startGesture();
});

function startGesture() {
  if (moveDrag || pendingPaste) return;
  var pts = Array.from(pointers.values());
  if (pts.length === 1) gesture = { mode: 'pan', sx: pts[0].x, sy: pts[0].y, vx: view.x, vy: view.y };
  else if (pts.length === 2) {
    var a = pts[0], b = pts[1], cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    gesture = { mode: 'pinch', d0: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), k0: view.k, wx: (cx - view.x) / view.k, wy: (cy - view.y) / view.k };
  } else gesture = null;
}
function moveGesture() {
  if (!gesture || moveDrag || pendingPaste) return;
  var pts = Array.from(pointers.values());
  if (gesture.mode === 'pan' && pts.length >= 1) {
    view.x = gesture.vx + (pts[0].x - gesture.sx); view.y = gesture.vy + (pts[0].y - gesture.sy); applyView();
  } else if (gesture.mode === 'pinch' && pts.length === 2) {
    var a = pts[0], b = pts[1], d = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
    var k = Math.max(MIN_K, Math.min(MAX_K, gesture.k0 * (d / gesture.d0)));
    view.k = k; view.x = cx - gesture.wx * k; view.y = cy - gesture.wy * k; applyView();
  }
}

