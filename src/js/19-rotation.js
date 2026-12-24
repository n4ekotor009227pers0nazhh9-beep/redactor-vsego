let rotationSession = null;
const rotationPanel = $('rotationPanel'), rotationAngle = $('rotationAngle'), rotationDial = $('rotationDial');
function rotateOffset(x, y, degrees) {
  const angle = degrees * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}
function openRotation(objects, fromSelection, centered = false) {
  if (rotationSession) finishRotation(false);
  const items = objects.filter(o => o && !o.isLabel && !o.isWire && !TRIGGER_TYPES.includes(o.type));
  if (!items.length) { showInfo('Вращение', 'Выберите фигуру, точку или обычный отрезок.'); return; }
  const bounds = cmdBoxForItems(items.map(obj => ({ obj, kind: obj.ax == null ? 'object' : 'segment' })));
  rotationSession = { items, fromSelection, selectionCorners:[selectCorner1,selectCorner2], individual: items.length > 1, cx:(bounds.x1+bounds.x2)/2, cy:(bounds.y1+bounds.y2)/2, changes:[] };
  $('rotationPick').hidden = rotationSession.individual;
  if (fromSelection) hideSelectOverlay();
  $('rotationSettings').hidden = false;
  $('rotationPicker').hidden = true;
  rotationAngle.value = '0';
  setRotationMinimized(false);
  resetFloatingPanel(rotationPanel);
  rotationPanel.show();
  if (centered) {
    rotationPanel.style.left = '50%';
    rotationPanel.style.top = '50%';
    rotationPanel.style.bottom = 'auto';
    rotationPanel.style.transform = 'translate(-50%, -50%)';
  } else {
    const screenX = rotationSession.cx * CELL * view.k + view.x;
    const preferredLeft = screenX > window.innerWidth / 2 ? 16 : window.innerWidth - rotationPanel.offsetWidth - 64;
    rotationPanel.style.left = Math.max(8, Math.min(preferredLeft, window.innerWidth - rotationPanel.offsetWidth - 8)) + 'px';
    rotationPanel.style.transform = 'none';
  }
  refreshRotation();
}
function refreshRotation() {
  const session = rotationSession;
  if (!session) return;
  const angle = rotationAngle.valueAsNumber % 360;
  const selected = new Set(session.items), movedPoints = new Map(), changes = [];
  let error = Number.isFinite(angle) ? '' : 'Введите число градусов.';
  if (session.items.some(obj => obj.ax != null ? !segments.includes(obj) : (obj.type ? decorations : points).get(key(obj.gx,obj.gy)) !== obj)) error = 'Выбранный объект изменён или удалён. Выберите его заново.';
  function position(x,y,cx=session.cx,cy=session.cy) {
    const p = rotateOffset(x-cx,y-cy,angle);
    return { gx:snap05(cx+p.x), gy:snap05(cy+p.y) };
  }
  const occupiedPoints = new Set(), occupiedDecos = new Set();
  for (const obj of session.items) {
    if (obj.ax != null || !Number.isFinite(angle)) continue;
    const dest = session.individual ? {gx:obj.gx,gy:obj.gy} : position(obj.gx,obj.gy), cell = key(dest.gx,dest.gy);
    const occupied = obj.type ? occupiedDecos : occupiedPoints;
    const occupant = (obj.type ? decorations : points).get(cell);
    if (!session.individual && (occupied.has(cell) || occupant && !selected.has(occupant))) error = 'Клетка назначения занята.';
    occupied.add(cell);
    if (obj.type || obj.label) dest.rotation = ((obj.rotation || 0) + angle) % 360;
    if (!obj.type) movedPoints.set(key(obj.gx,obj.gy),dest);
    changes.push({obj, next:dest});
  }
  const lines = new Map();
  for (const obj of segments) {
    if (obj.isWire || !Number.isFinite(angle)) continue;
    const midX = (obj.ax + obj.bx) / 2, midY = (obj.ay + obj.by) / 2;
    const pivotX = session.individual ? midX : session.cx, pivotY = session.individual ? midY : session.cy;
    const a = selected.has(obj) ? position(obj.ax,obj.ay,pivotX,pivotY) : session.individual ? null : movedPoints.get(key(obj.ax,obj.ay));
    const b = selected.has(obj) ? position(obj.bx,obj.by,pivotX,pivotY) : session.individual ? null : movedPoints.get(key(obj.bx,obj.by));
    const next = {ax:a?.gx ?? obj.ax, ay:a?.gy ?? obj.ay, bx:b?.gx ?? obj.bx, by:b?.gy ?? obj.by};
    const ends = [key(next.ax,next.ay),key(next.bx,next.by)].sort(), id = ends.join(':');
    if ((a || b) && ends[0] === ends[1]) error = 'Концы отрезка совпадут.';
    if (lines.has(id) && (a || b || lines.get(id))) error = 'Отрезки совпадут.';
    lines.set(id, !!(a || b));
    if (a || b) changes.push({obj,next});
  }
  session.changes = changes;
  $('rotationStatus').textContent = error;
  $('rotationApply').disabled = !!error;
  rotationDial.firstElementChild.style.transform = 'rotate(' + (angle || 0) + 'deg)';
  for (const button of $('rotationPresets').querySelectorAll('button[data-angle]')) button.setAttribute('aria-pressed', String(Number(button.dataset.angle) === angle));
  render();
}
function drawRotationPreview() {
  const candidate = rotationSession.candidate;
  const {cx, cy} = rotationSession;
  if (!rotationSession.individual || candidate) drawPlaceMarker(candidate?.gx ?? cx, candidate?.gy ?? cy, candidate ? candidate.count + '/2' : 'Центр');
  for (const {obj,next} of rotationSession.changes) {
    if (obj.type) drawDecoration({...obj,...next}, false, 0, 0, {forceColor:'#1976d2',opacity:.8});
    else if (obj.ax != null) drawPlainSeg(obj,next.ax,next.ay,next.bx,next.by,'#1976d2',LINE_W,.8);
    else {
      if (!obj.noDot) markersG.appendChild(mk('circle',{cx:next.gx*CELL,cy:next.gy*CELL,r:PT_R,fill:'#1976d2'}));
      if (obj.label) drawLabelAt({...obj,...next},next.gx,next.gy,.8,'#1976d2');
    }
  }
}
function finishRotation(apply) {
  const session = rotationSession;
  if (!session) return;
  if (apply) {
    refreshRotation();
    if ($('rotationApply').disabled) return;
    if (rotationAngle.valueAsNumber % 360) {
      const changes = session.changes.map(({obj,next}) => ({obj,next,old:Object.fromEntries(Object.keys(next).map(k=>[k,obj[k]]))}));
      function write(side) {
        for (const {obj} of changes) if (obj.ax == null) (obj.type ? decorations : points).delete(key(obj.gx,obj.gy));
        for (const change of changes) {
          const obj = Object.assign(change.obj,change[side]);
          if (obj.ax == null) (obj.type ? decorations : points).set(key(obj.gx,obj.gy),obj);
        }
      }
      write('next');
      pushHistory({type:'CMD',msg:'Вращение объектов',target:{gx:session.cx,gy:session.cy},ops:[{u:()=>write('old'),d:()=>write('next')}]});
    }
  }
  rotationSession = null;
  rotationPanel.close();
  if (session.fromSelection && selectCorner1 === session.selectionCorners[0] && selectCorner2 === session.selectionCorners[1]) { if (apply) cancelSelection(); else showSelectOverlay(); }
  render();
}
$('btnRotate').addEventListener('click',()=>setPlacementMode('rotate'));
$('selectRotate').addEventListener('click',()=>{
  const r=getSelectionRect();
  if (r) openRotation([...points.values(),...decorations.values()].filter(o=>isInRect(o.gx,o.gy,r)).concat(segments.filter(s=>segSel(s,r))),true);
});
makeDraggablePanel(rotationPanel,$('rotationTitle'));
function setRotationMinimized(minimized) {
  rotationPanel.classList.toggle('is-minimized', minimized);
  const button = $('rotationMinimize');
  button.querySelector('path').setAttribute('d', minimized ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6');
  button.setAttribute('aria-label', minimized ? 'Развернуть окно вращения' : 'Свернуть окно вращения');
  button.setAttribute('aria-expanded', String(!minimized));
  button.title = minimized ? 'Развернуть' : 'Свернуть';
}
$('rotationMinimize').addEventListener('click', () => {
  if (rotationSession?.picking) endCenterPick(false);
  setRotationMinimized(!rotationPanel.classList.contains('is-minimized'));
});
rotationAngle.addEventListener('input',refreshRotation);
rotationAngle.addEventListener('keydown',e=>{if(e.key==='Enter') finishRotation(true);});
rotationPanel.addEventListener('cancel',e=>{e.preventDefault(); if (rotationSession?.picking) endCenterPick(false); else finishRotation(false);});
$('rotationCancel').addEventListener('click',()=>finishRotation(false));
$('rotationApply').addEventListener('click',()=>finishRotation(true));
function readDial(e) {
  const r=rotationDial.getBoundingClientRect();
  const x=e.clientX-r.left-r.width/2, y=e.clientY-r.top-r.height/2;
  rotationAngle.value=(Math.round(Math.atan2(x,-y)*180/Math.PI)+360)%360;
  refreshRotation();
}
rotationDial.addEventListener('pointerdown',e=>{if(e.button===0){rotationDial.setPointerCapture(e.pointerId);readDial(e);}});
rotationDial.addEventListener('pointermove',e=>{if(rotationDial.hasPointerCapture(e.pointerId)) readDial(e);});

$('rotationClose').addEventListener('click', () => finishRotation(false));
$('rotationPresets').addEventListener('click', e => {
  const button = e.target.closest('button[data-angle]');
  if (!button) return;
  rotationAngle.value = button.dataset.angle;
  refreshRotation();
});
$('rotationPick').addEventListener('click', () => {
  if (!rotationSession || rotationSession.individual) return;
  rotationSession.picking = true;
  rotationSession.candidate = null;
  $('rotationHint').textContent = 'Дважды нажмите на нужную точку поля.';
  $('rotationPickDone').disabled = true;
  $('rotationSettings').hidden = true;
  $('rotationPicker').hidden = false;
  $('rotationPickBack').focus();
  render();
});
// Selecting a pivot consumes only board taps; the modeless panel never blocks the field.
board.addEventListener('pointerdown', e => {
  if (!rotationSession?.picking || e.button !== 0) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  const {wx, wy} = screenToWorld(e.clientX, e.clientY);
  const pos = worldToGrid(wx, wy);
  const count = rotationSession.candidate && samePoint(rotationSession.candidate, pos) ? 2 : 1;
  rotationSession.candidate = {...pos, count};
  $('rotationHint').textContent = count === 1 ? '1/2 · Нажмите на эту точку ещё раз.' : '2/2 · Подтвердите выбранный центр.';
  $('rotationPickDone').disabled = count !== 2;
  render();
}, true);
function endCenterPick(confirm) {
  const candidate = rotationSession.candidate;
  if (confirm) {
    if (candidate?.count !== 2) return;
    rotationSession.cx = candidate.gx;
    rotationSession.cy = candidate.gy;
  }
  rotationSession.picking = false;
  rotationSession.candidate = null;
  $('rotationPicker').hidden = true;
  $('rotationSettings').hidden = false;
  $('rotationPick').focus();
  refreshRotation();
}
$('rotationPickBack').addEventListener('click', () => endCenterPick(false));
$('rotationPickDone').addEventListener('click', () => endCenterPick(true));
