let fieldAction = null;

function clearFieldAction() {
  const pointer = fieldAction?.drag?.id;
  fieldAction = null;
  if (pointer != null) {
    try { board.releasePointerCapture(pointer); } catch (_) {}
  }
  $('fieldActionBar').hidden = true;
}

function beginFieldAction(action, hint) {
  setPlacementMode(null);
  fieldAction = action;
  $('constructionInstall').hidden = action.kind !== 'construction';
  $('constructionInstall').disabled = true;
  $('fieldActionHint').textContent = hint;
  $('fieldActionBar').hidden = false;
  render();
}

function fieldTargetObject(target) {
  return target.point || target.deco || target.segment;
}

function fieldTargetExists(target) {
  const obj = fieldTargetObject(target);
  if (target.kind === 'segment') return segments.includes(obj);
  const at = key(obj.gx, obj.gy);
  if (target.deco) return decorations.get(at) === obj;
  if (points.get(at) !== obj) return false;
  return target.kind === 'label' ? !!obj.label : !obj.noDot;
}

function fieldObjectSnapshot(target) {
  const obj = fieldTargetObject(target);
  const result = { points: [], segments: [], decorations: [] };
  if (target.deco) result.decorations.push(snapDeco(obj));
  else if (target.segment) {
    const line = cmdCloneSegment(obj, 0, 0);
    delete line.oid;
    result.segments.push(line);
  } else {
    const point = cmdClonePoint(obj, 0, 0);
    delete point.oid; delete point.textId;
    if (target.kind === 'label') {
      point.noDot = true;
      point.groups = [];
    } else {
      point.label = '';
      point.labelGroups = [];
    }
    result.points.push(point);
  }
  return result;
}

function copyFieldObject(target) {
  if (!fieldTargetExists(target)) return;
  setPlacementMode(null);
  const step = target.deco && CELL_TYPES.includes(target.deco.type) ? 1 : 0.5;
  pendingPaste = { ...fieldObjectSnapshot(target), step, offsetGx: 1, offsetGy: 0, singleObject: true };
  resetFloatingPanel(pasteActionsPanel);
  pasteOverlay.classList.add('show');
  render();
}

function singlePasteBlocked(paste) {
  const x = paste.offsetGx, y = paste.offsetGy;
  const point = paste.points[0], dec = paste.decorations[0], line = paste.segments[0];
  if (point) return points.has(key(point.gx + x, point.gy + y));
  if (dec) return decorations.has(key(dec.gx + x, dec.gy + y));
  if (!line) return false;
  const a = { gx: line.ax + x, gy: line.ay + y }, b = { gx: line.bx + x, gy: line.by + y };
  return line.isWire ? wireExists(a.gx, a.gy, b.gx, b.gy) : segmentExists(a, b);
}

function saveFieldObjectTemplate(target) {
  if (!fieldTargetExists(target)) return;
  const slot = customSlots.indexOf(null);
  if (slot < 0) { showInfo('Нет свободных ячеек', 'Освободите место в разделе «Свои объекты».'); return; }
  const obj = fieldTargetObject(target);
  const origin = obj.ax == null ? obj : { gx: obj.ax, gy: obj.ay };
  const doc = fieldObjectSnapshot(target);
  const gx = origin.gx, gy = origin.gy;
  const template = {
    points: doc.points.map(pt => cmdClonePoint(pt, -gx, -gy)),
    segments: doc.segments.map(seg => cmdCloneSegment(seg, -gx, -gy)),
    decorations: doc.decorations.map(dec => snapDeco(makeDeco(dec, 0, 0, -gx, -gy))),
    name: obj.name || (target.kind === 'label' ? 'Текст точки' : target.kind === 'point' ? 'Точка' :
      target.segment ? (target.segment.isWire ? 'Синяя стрелка провода' : 'Отрезок') : DECO_NAMES[obj.type]),
    groupColor: null,
    uid: newUid()
  };
  customSlots[slot] = template;
  renderCustomPanel();
  document.querySelector('.tab-btn[data-tab="custom"]').click();
  pushHistory({ type: 'CREATE_TEMPLATE', uid: template.uid, template, slot, target: null });
}

function startMovingFieldObject(target) {
  if (!fieldTargetExists(target)) return;
  beginFieldAction({ kind: 'move', target }, 'Перетащите выбранный объект');
}

function fieldMovePointerStart(event) {
  if (fieldAction?.kind !== 'move' || fieldAction.drag) return;
  const target = fieldAction.target;
  const world = screenToWorld(event.clientX, event.clientY);
  fieldAction.drag = { id: event.pointerId, wx: world.wx, wy: world.wy, dx: 0, dy: 0,
    step: target.deco && CELL_TYPES.includes(target.deco.type) ? 1 : 0.5 };
  try { board.setPointerCapture(event.pointerId); } catch (_) {}
}

function fieldMovePointerUpdate(event) {
  const drag = fieldAction?.drag;
  if (!drag || drag.id !== event.pointerId) return;
  const world = screenToWorld(event.clientX, event.clientY);
  drag.dx = Math.round((world.wx - drag.wx) / (CELL * drag.step)) * drag.step;
  drag.dy = Math.round((world.wy - drag.wy) / (CELL * drag.step)) * drag.step;
  render();
}

function fieldMovePointerEnd(event, canceled) {
  const drag = fieldAction?.drag;
  if (!drag || drag.id !== event.pointerId) return;
  fieldAction.drag = null;
  try { board.releasePointerCapture(event.pointerId); } catch (_) {}
  if (!canceled && (drag.dx || drag.dy) && moveFieldObject(fieldAction.target, drag.dx, drag.dy)) clearFieldAction();
  render();
}

function fieldOccupied() {
  showInfo('Место занято', 'Выберите другое место на поле.');
  return false;
}

function moveFieldObject(target, dx, dy) {
  if (!fieldTargetExists(target)) { clearFieldAction(); return false; }
  const obj = fieldTargetObject(target);
  const before = cmdCapture(cmdBoard());
  const oldLast = lastPlaced;
  const wasLast = target.segment
    ? oldLast?.kind === 'segment' && ['ax', 'ay', 'bx', 'by'].every(prop => oldLast[prop] === obj[prop])
    : oldLast?.kind === (target.deco ? 'deco' : 'point') && target.kind !== 'label' && oldLast.key === key(obj.gx, obj.gy);
  const tracksPoint = target.kind === 'point';
  if (target.segment) {
    const ax = obj.ax + dx, ay = obj.ay + dy, bx = obj.bx + dx, by = obj.by + dy;
    const duplicate = obj.isWire ? wireExists(ax, ay, bx, by) : segmentExists({ gx: ax, gy: ay }, { gx: bx, gy: by });
    if (duplicate) return fieldOccupied();
    Object.assign(obj, { ax, ay, bx, by });
  } else {
    const oldKey = key(obj.gx, obj.gy), gx = obj.gx + dx, gy = obj.gy + dy, newKey = key(gx, gy);
    const collection = target.deco ? decorations : points;
    if (collection.has(newKey)) return fieldOccupied();
    let moved = obj;
    if (target.kind === 'label' && !obj.noDot) {
      moved = { ...obj, noDot: true, groups: [] };
      delete moved.oid;
      obj.label = ''; obj.labelGroups = []; delete obj.textId;
    } else if (tracksPoint && obj.label) {
      const remainingLabel = { ...obj, noDot: true, groups: [] };
      delete remainingLabel.oid;
      collection.set(oldKey, remainingLabel);
      obj.label = ''; obj.labelGroups = []; delete obj.textId;
    } else collection.delete(oldKey);
    for (const segment of segments) {
      if (!(tracksPoint && !segment.isWire || target.deco && isWireEndpointType(obj.type) && segment.isWire)) continue;
      if (segment.ax === obj.gx && segment.ay === obj.gy && (!segment.isWire || segment.attachToTarget !== false && segment.arrowA)) { segment.ax = gx; segment.ay = gy; }
      if (segment.bx === obj.gx && segment.by === obj.gy && (!segment.isWire || segment.attachToTarget !== false && segment.arrowB)) { segment.bx = gx; segment.by = gy; }
    }
    Object.assign(moved, { gx, gy });
    collection.set(newKey, moved);
    if (target.deco && (moved.type === 'wire' || moved.type === 'inverter' || moved.type === 'memory')) splitAutoWiresAtBlock(moved);
    selectedLabelKey = selectedDecoKey = null;
  }
  const after = cmdCapture(cmdBoard());
  const moveCenter = objCenter(target.kind === 'label' && !obj.noDot ? { gx: obj.gx + dx, gy: obj.gy + dy } : obj);
  const latest = target.segment ? { kind: 'segment', ax: obj.ax, ay: obj.ay, bx: obj.bx, by: obj.by }
    : target.kind === 'label' ? { kind: 'custom', ...moveCenter }
    : { kind: target.deco ? 'deco' : 'point', ...moveCenter, key: key(moveCenter.gx, moveCenter.gy) };
  if (wasLast) lastPlaced = latest;
  pushHistory({ type: 'MOVE_OBJECT', target: moveCenter, ops: [
    { u() { cmdRestore(before); if (wasLast) lastPlaced = oldLast; }, d() { cmdRestore(after); if (wasLast) lastPlaced = latest; } }
  ] });
  return true;
}

function drawFieldObjectAction() {
  if (fieldAction?.kind !== 'move' || !fieldTargetExists(fieldAction.target)) return;
  const { target, drag } = fieldAction, obj = fieldTargetObject(target);
  const dx = drag?.dx || 0, dy = drag?.dy || 0;
  if (!dx && !dy) {
    outlineObj(target.kind === 'label' ? textObj(obj) : obj);
    return;
  }
  if (target.kind === 'label') drawLabelAt(obj, obj.gx + dx, obj.gy + dy, 0.65, '#0f6cb1');
  else if (target.deco) drawDecoration(obj, false, dx, dy, { opacity: 0.65, forceColor: '#0f6cb1' });
  else if (target.segment) {
    if (obj.isWire) drawWireSeg(obj, obj.ax + dx, obj.ay + dy, obj.bx + dx, obj.by + dy, false, '#0f6cb1', 0.7, null);
    else drawPlainSeg(obj, obj.ax + dx, obj.ay + dy, obj.bx + dx, obj.by + dy, '#0f6cb1', LINE_W + 1, 0.7);
  }
  else ptsG.appendChild(mk('circle', { cx: (obj.gx + dx) * CELL, cy: (obj.gy + dy) * CELL, r: PT_R + 1,
    fill: '#0f6cb1', opacity: .7, 'pointer-events': 'none' }));
}

$('fieldActionCancel').addEventListener('click', () => { clearFieldAction(); render(); });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && fieldAction && !uiBlocked()) { clearFieldAction(); render(); }
});
