let rotationSession = null;
const rotationPanel = $('rotationPanel'), rotationAngle = $('rotationAngle'), rotationDial = $('rotationDial');
function rotateOffset(x, y, degrees) {
  const angle = degrees * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}
function openRotation(objects, fromSelection) {
  const items = objects.filter(o => o && !o.isLabel && !o.isWire && !TRIGGER_TYPES.includes(o.type));
  if (!items.length) { showInfo('Вращение', 'Выберите фигуру, точку или обычный отрезок.'); return; }
  const included = new Set(items);
  for (const obj of items) {
    if (obj.ax == null) continue;
    for (const endpoint of [key(obj.ax,obj.ay),key(obj.bx,obj.by)]) {
      const pt = points.get(endpoint);
      if (pt && !included.has(pt)) { included.add(pt); items.push(pt); }
    }
  }
  const bounds = cmdBoxForItems(items.map(obj => ({ obj, kind: obj.ax == null ? 'object' : 'segment' })));
  rotationSession = { items, fromSelection, cx:(bounds.x1+bounds.x2)/2, cy:(bounds.y1+bounds.y2)/2, changes:[] };
  if (fromSelection) hideSelectOverlay();
  rotationAngle.value = '0';
  resetFloatingPanel(rotationPanel);
  rotationPanel.showModal();
  refreshRotation();
}
function refreshRotation() {
  const session = rotationSession;
  if (!session) return;
  const angle = rotationAngle.valueAsNumber % 360;
  const selected = new Set(session.items), movedPoints = new Map(), changes = [];
  let error = Number.isFinite(angle) ? '' : 'Введите число градусов.';
  function position(x,y) {
    const p = rotateOffset(x-session.cx,y-session.cy,angle);
    return { gx:snap05(session.cx+p.x), gy:snap05(session.cy+p.y) };
  }
  const occupiedPoints = new Set(), occupiedDecos = new Set();
  for (const obj of session.items) {
    if (obj.ax != null || !Number.isFinite(angle)) continue;
    const dest = position(obj.gx,obj.gy), cell = key(dest.gx,dest.gy);
    const occupied = obj.type ? occupiedDecos : occupiedPoints;
    const occupant = (obj.type ? decorations : points).get(cell);
    if (occupied.has(cell) || occupant && !selected.has(occupant)) error = 'Клетка назначения занята.';
    occupied.add(cell);
    if (obj.type || obj.label) dest.rotation = ((obj.rotation || 0) + angle) % 360;
    if (!obj.type) movedPoints.set(key(obj.gx,obj.gy),dest);
    changes.push({obj, next:dest});
  }
  const lines = new Map();
  for (const obj of segments) {
    if (obj.isWire || !Number.isFinite(angle)) continue;
    const a = selected.has(obj) ? position(obj.ax,obj.ay) : movedPoints.get(key(obj.ax,obj.ay));
    const b = selected.has(obj) ? position(obj.bx,obj.by) : movedPoints.get(key(obj.bx,obj.by));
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
  render();
}
function drawRotationPreview() {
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
  if (session.fromSelection) { if (apply) cancelSelection(); else showSelectOverlay(); }
  render();
}
$('btnRotate').addEventListener('click',()=>setPlacementMode('rotate'));
$('selectRotate').addEventListener('click',()=>{
  const r=getSelectionRect();
  if (r) openRotation([...points.values(),...decorations.values()].filter(o=>isInRect(o.gx,o.gy,r)).concat(segments.filter(s=>segSel(s,r))),true);
});
makeDraggablePanel(rotationPanel,$('rotationTitle'));
rotationAngle.addEventListener('input',refreshRotation);
rotationAngle.addEventListener('keydown',e=>{if(e.key==='Enter') finishRotation(true);});
rotationPanel.addEventListener('cancel',e=>{e.preventDefault();finishRotation(false);});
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
