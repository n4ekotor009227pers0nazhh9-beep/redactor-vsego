/* ===== МЕНЮ ДОЛГОГО НАЖАТИЯ (общее для объектов и своих кнопок) ===== */
function mkBtn(text, bg, fg, fn) {
  var b = document.createElement('button');
  b.textContent = text; b.style.background = bg; b.style.color = fg;
  b.onpointerdown = function (e) { e.stopPropagation(); };
  b.onclick = function (e) { e.stopPropagation(); fn(); };
  return b;
}
function editorActionButton(action, text, handler) {
  const button = mkBtn(text, '', '', handler);
  button.classList.add('editor-' + action);
  return button;
}
function mkRow(mt) { var r = document.createElement('div'); r.className = 'delete-row'; if (mt) r.style.marginTop = mt; return r; }
function mkCheck(label, checked) {
  var l = document.createElement('label');
  l.style.cssText = 'display:flex;align-items:center;gap:6px;font-size:12px;font-weight:600;color:#333;padding:3px 4px;cursor:pointer;';
  var c = document.createElement('input'); c.type = 'checkbox'; c.checked = checked; c.style.margin = '0';
  l.appendChild(c); l.appendChild(document.createTextNode(label));
  l.onpointerdown = function (e) { e.stopPropagation(); };
  return { el: l, input: c };
}
// Переключаем только видимость, оставляя поля и черновики на месте.
function showSettingsPage(id) {
  const page = $(id);
  const space = page.closest('.settings-space');
  for (const button of space.querySelectorAll('nav button[aria-controls]')) {
    const panel = $(button.getAttribute('aria-controls'));
    panel.hidden = panel !== page;
    button.setAttribute('aria-current', panel === page ? 'page' : 'false');
    if (panel === page) button.closest('details').open = true;
  }
  page.parentElement.scrollTop = 0;
}
document.querySelectorAll('.settings-tree button').forEach(button => {
  button.onclick = () => showSettingsPage(button.getAttribute('aria-controls'));
});

// Вложенные разделы меню. Значение справа видно и в свёрнутом виде.
function menuSection(parent, label, value, open = false) {
  const section = document.createElement('details');
  const summary = document.createElement('summary');
  const hint = document.createElement('small');
  hint.textContent = value;
  summary.append(label, hint);
  section.open = open;
  const body = document.createElement('div');
  body.className = 'branch';
  section.append(summary, body);
  parent.append(section);
  return body;
}
function beginDeleteMenu(title, position = '') {
  deleteActions.innerHTML = '';
  const header = document.createElement('div');
  header.className = 'log-header';
  header.innerHTML = '<div class="log-drag-handle">' + '<i class="dot"></i>'.repeat(6) + '</div>';
  const name = document.createElement('div'), coords = document.createElement('small');
  name.className = 'log-title';
  name.textContent = title;
  coords.textContent = position;
  const close = mkBtn('×', '#ffebee', '#c62828', hideDeleteLayer);
  close.title = 'Закрыть';
  close.setAttribute('aria-label', 'Отмена');
  header.append(name, coords, close);
  makeDraggablePanel(deleteActions, header);
  const wrapper = document.createElement('div');
  wrapper.className = 'delete-buttons-wrapper';
  deleteActions.append(header, wrapper);
  return wrapper;
}
function openDeleteMenu(cx, cy) {
  deleteLayer.classList.add('show');
  deleteActions.style.transform = 'none';
  const width = deleteActions.offsetWidth;
  const left = cx + width + 24 <= innerWidth ? cx + 18 :
    cx >= width + 24 ? cx - width - 18 : (innerWidth - width) / 2;
  placePanelInViewport(deleteActions, left, Math.min(cy - 18, innerHeight - deleteActions.offsetHeight - 8));
}
// При раскрытии разделов и восстановлении перетащенных окон не теряем нижние кнопки.
if (typeof ResizeObserver !== 'undefined') {
  const fitPanels = new ResizeObserver(entries => {
    for (const { target } of entries) {
      if (!target.offsetWidth || target.style.transform !== 'none') continue;
      const rect = target.getBoundingClientRect();
      placePanelInViewport(target, rect.left, rect.top);
    }
  });
  [deleteActions, instBox, $('cmdBox')].forEach(panel => fitPanels.observe(panel));
}
function hideDeleteLayer() {
  var hadWireEnd = !!(wireEndDeco && pendingDelete && pendingDelete.deco === wireEndDeco);
  if (hadWireEnd) wireEndDeco = null;
  deleteLayer.classList.remove('show'); pendingDelete = null;
  if (hadWireEnd) render();
}
deleteLayer.addEventListener('pointerdown', function (e) { if (e.target === deleteLayer) { e.preventDefault(); hideDeleteLayer(); } });

// меню своего объекта: «цвет ячейки» - только цвет кнопки во вкладке 3, не группа
function showDeleteForTemplate(slotIdx, cx, cy) {
  var tpl = customSlots[slotIdx]; if (!tpl) return;
  var wrapper = beginDeleteMenu(tpl.name || 'Свой объект');
  var r1 = mkRow(), r2 = mkRow('2px'), r3 = mkRow('2px');

  r1.appendChild(editorActionButton('copy', 'Копировать', function () { hideDeleteLayer(); copyCustomTemplate(slotIdx); }));
  r1.appendChild(mkBtn('Удалить', '#d32f2f', '#fff', function () {
    hideDeleteLayer();
    showConfirm('Удалить объект?', 'Вы уверены, что хотите удалить этот объект?', function () {
      var t = customSlots[slotIdx]; if (!t) return;
      customSlots[slotIdx] = null;
      if (placementMode && placementMode.type === 'custom' && placementMode.index === slotIdx) setPlacementMode(null);
      renderCustomPanel();
      pushHistory({ type: 'DELETE_TEMPLATE', uid: t.uid, template: t, slot: slotIdx, target: null });
    });
  }));
  r2.appendChild(mkBtn(tpl.name ? 'Переименовать' : 'Добавить имя', '#fdd835', '#111', function () { hideDeleteLayer(); openNameModal(slotIdx); }));
  r2.appendChild(mkBtn(tpl.groupColor ? 'Сменить цвет ячейки' : 'Добавить цвет ячейки', '#8e24aa', '#fff', function () {
    hideDeleteLayer(); paletteMode = 'templateBg'; templateBgTarget = slotIdx; colorPalette.classList.add('show');
  }));
  if (tpl.groupColor) r3.appendChild(mkBtn('Убрать цвет ячейки', '#e0e0e0', '#333', function () {
    hideDeleteLayer();
    var oldT = safeClone(tpl); tpl.groupColor = null; var newT = safeClone(tpl);
    if (placementMode && placementMode.type === 'custom') setPlacementMode(null);
    sortCustomSlots(); renderCustomPanel();
    pushHistory({ type: 'EDIT_TEMPLATE', uid: tpl.uid, oldTpl: oldT, newTpl: newT, msg: 'Цвет ячейки объекта убран', target: null });
  }));
  var allBtn = mkBtn('Удалить все объекты', '#b71c1c', '#fff', function () {
    hideDeleteLayer();
    var cnt = customSlots.filter(function (x) { return x; }).length;
    showConfirm('Удалить все объекты?', 'Будет удалено своих объектов: ' + cnt + '.', deleteAllTemplates);
  });
  allBtn.style.flex = '1'; r3.appendChild(allBtn);
  wrapper.append(r1, r2);
  menuSection(wrapper, 'Дополнительно', '').append(r3);
  openDeleteMenu(cx, cy);
}

function placePanelInViewport(panel, left, top) {
  panel.style.left = clamp(left, 0, Math.max(0, window.innerWidth - panel.offsetWidth)) + 'px';
  panel.style.top = clamp(top, 0, Math.max(0, window.innerHeight - panel.offsetHeight)) + 'px';
}
function makeDraggablePanel(panel, handle) {
  var isD = false, sx, sy, sL, sT;
  handle.addEventListener('pointerdown', function (e) {
    if (e.button !== 0 || e.target.closest('button, input, textarea')) return;
    e.stopPropagation(); isD = true; sx = e.clientX; sy = e.clientY;
    var r = panel.getBoundingClientRect(); sL = r.left; sT = r.top;
    panel.style.left = sL + 'px'; panel.style.top = sT + 'px'; panel.style.bottom = 'auto'; panel.style.transform = 'none';
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', function (e) {
    if (!isD) return;
    var nl = Math.max(0, Math.min(sL + e.clientX - sx, window.innerWidth - panel.offsetWidth));
    var nt = Math.max(0, Math.min(sT + e.clientY - sy, window.innerHeight - panel.offsetHeight));
    panel.style.left = nl + 'px'; panel.style.top = nt + 'px';
  });
  var stop = function () { isD = false; };
  handle.addEventListener('pointerup', stop); handle.addEventListener('pointercancel', stop);
}
function resetFloatingPanel(p) { p.style.left = '50%'; p.style.top = 'auto'; p.style.bottom = 'calc(var(--bottom-bar-height) + 18px)'; p.style.transform = 'translateX(-50%)'; }
makeDraggablePanel(selectActionsPanel, selectDragHandle);
makeDraggablePanel(pasteActionsPanel, pasteDragHandle);
makeDraggablePanel(customActionsPanel, $('customPlacementDragHandle'));
makeDraggablePanel(instPickActions, $('instPickDragHandle'));

function makeDraggable(box) {
  if (box.querySelector('.drag-handle')) return;
  box.classList.add('draggable');
  var handle = document.createElement('div'); handle.className = 'drag-handle';
  handle.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div><div class="dot"></div><div class="dot"></div><div class="dot"></div>';
  box.insertBefore(handle, box.firstChild);
  var isD = false, sx, sy, sL, sT;
  handle.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    isD = true; sx = e.clientX; sy = e.clientY;
    var r = box.getBoundingClientRect(); sL = r.left; sT = r.top;
    box.style.position = 'fixed'; box.style.margin = '0'; box.style.left = sL + 'px'; box.style.top = sT + 'px'; box.style.transform = 'none';
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', function (e) { if (!isD) return; placePanelInViewport(box, sL + e.clientX - sx, sT + e.clientY - sy); });
  var stop = function () { isD = false; };
  handle.addEventListener('pointerup', stop); handle.addEventListener('pointercancel', stop);
}
makeDraggable(textColorChoice.querySelector('.modal-box'));
makeDraggable(colorPalette.querySelector('.modal-box'));

/* ===== ИМЯ ОБЪЕКТА ===== */
function openNameModal(slotIdx) {
  nameTargetSlot = slotIdx; nameInput.value = customSlots[slotIdx].name || '';
  nameModal.classList.add('show');
  setTimeout(function () { nameInput.focus(); nameInput.select(); }, 100);
}
nameCancel.addEventListener('click', function () { nameModal.classList.remove('show'); nameTargetSlot = -1; });
nameOk.addEventListener('click', function () {
  var tpl = customSlots[nameTargetSlot];
  if (tpl) {
    var oldT = safeClone(tpl); tpl.name = nameInput.value.trim(); var newT = safeClone(tpl);
    if (oldT.name !== newT.name) {
      renderCustomPanel();
      pushHistory({ type: 'EDIT_TEMPLATE', uid: tpl.uid, oldTpl: oldT, newTpl: newT, msg: 'Смена имени своего объекта', target: null });
    }
  }
  nameModal.classList.remove('show'); nameTargetSlot = -1;
});

/* ===== ЦВЕТА ===== */
var FILLSTROKE_TYPES = ['dots', 'dots-9', 'text', 'square', 'circle', 'triangle', 'star', 'diamond', 'plus', 'right-triangle', 'stick-vert', 'stick-horiz'];
function snapshotColors(o) {
  var r = {};
  COLOR_PROPS.forEach(function (p) { r[p] = o[p] == null ? null : o[p]; });
  return r;
}
function makeItem(obj, kind) { return { obj: obj, kind: kind, old: snapshotColors(obj) }; }
function isColorLocked(it) {
  return (it.kind === 'deco' && TRIGGER_TYPES.indexOf(it.obj.type) !== -1) || (it.kind === 'segment' && !!it.obj.isWire);
}

function applyColor(it, c, mode) {
  var o = it.obj, f = (mode === 'fill' || mode === 'both'), s = (mode === 'stroke' || mode === 'both');
  if (isColorLocked(it)) return;
  if (it.kind === 'point') {
    if (f) o.color = c;
    if (s) o.strokeColor = c;
  } else if (it.kind === 'label') {
    if (f) o.labelColor = c;
    if (s) o.labelStrokeColor = c;
  } else if (it.kind === 'segment') {
    o.color = c;
  } else {
    if (FILLSTROKE_TYPES.indexOf(o.type) !== -1) { if (f) o.color = c; if (s) o.strokeColor = c; } else o.color = c;
  }
}

function openColorSession(items, fromSelection) {
  if (colorSession || paletteMode) return;
  var total = items.length;
  items = items.filter(function (i) { return !isColorLocked(i); });
  var skipped = total - items.length;
  if (!items.length) {
    showInfo('Перекрасить нельзя', 'Технические блоки и синие стрелки проводов перекрашивать нельзя.');
    return;
  }
  colorSession = { items: items, fromSelection: !!fromSelection, skipped: skipped };
  paletteMode = 'objects';
  var need = items.some(function (i) {
    return (i.kind === 'deco' && FILLSTROKE_TYPES.indexOf(i.obj.type) !== -1) || i.kind === 'point' || i.kind === 'label';
  });
  render();
  if (need) showColorChoice(items); else { textColorMode = 'fill'; colorPalette.classList.add('show'); }
}

function showColorChoice() {
  $('textColorTitle').textContent = 'Что изменить?';
  var row = $('colorChoiceButtons'); row.innerHTML = '';
  [['Заливку', 'fill'], ['Контур', 'stroke'], ['Обе', 'both']].forEach(function (p) {
    var b = document.createElement('button'); b.style.background = '#f2f2f2'; b.textContent = p[0];
    b.className = 'color-mode-' + p[1];
    const icon = p[1] === 'fill'
      ? '<path d="m4 10 7-7 9 9-7 7Z" fill="white" fill-opacity=".85"/><path d="m4 10 9 9 7-7M6 2l8 8" fill="none" stroke="white" stroke-width="1.8"/><path d="M5 15s-3 3-3 5a3 3 0 0 0 6 0c0-2-3-5-3-5Z" fill="white"/>'
      : p[1] === 'stroke'
      ? '<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="white" stroke-width="2.2"/><path d="m14 4 6 6" stroke="white" stroke-width="2"/>'
      : '<rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="white" stroke-width="2"/><rect x="7" y="7" width="10" height="10" rx="1" fill="white"/>';
    b.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24">' + icon + '</svg> ' + p[0];
    b.onclick = function () { textColorMode = p[1]; textColorChoice.classList.remove('show'); colorPalette.classList.add('show'); render(); };
    row.appendChild(b);
  });
  textColorChoice.classList.add('show');
}

function startColorForHit(hc) {
  var it = null;
  if (hc.kind === 'label') it = makeItem(hc.point, 'label');
  else if (hc.kind === 'point') it = makeItem(hc.point, 'point');
  else if (hc.kind === 'segment') it = makeItem(hc.segment, 'segment');
  else if (hc.deco) it = makeItem(hc.deco, 'deco');
  if (it) openColorSession([it], false);
}
function openSelectionColorPalette() {
  var sel = getSelectionRect(); if (!sel) return;
  var items = [];
  points.forEach(function (pt) {
    if (!isInRect(pt.gx, pt.gy, sel)) return;
    if (!pt.noDot) items.push(makeItem(pt, 'point'));
    if (pt.label) items.push(makeItem(pt, 'label'));
  });
  segments.forEach(function (s) { if (segSel(s, sel)) items.push(makeItem(s, 'segment')); });
  decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, sel)) items.push(makeItem(d, 'deco')); });
  openColorSession(items, true);
}

function restoreColorSession() {
  if (!colorSession) return;
  colorSession.items.forEach(function (it) { COLOR_PROPS.forEach(function (p) { it.obj[p] = it.old[p]; }); });
}
function endColorSession() { colorSession = null; paletteMode = null; render(); }

function initColorGrid() {
  colorGrid.innerHTML = '';
  BRIGHT_COLORS.forEach(function (c) {
    var sw = document.createElement('div'); sw.className = 'color-swatch'; sw.style.background = c;
    sw.addEventListener('click', function () {
      if (paletteMode === 'templateBg') {
        var tpl = customSlots[templateBgTarget];
        if (tpl) {
          var oldT = safeClone(tpl); tpl.groupColor = c; var newT = safeClone(tpl);
          if (placementMode && placementMode.type === 'custom') setPlacementMode(null);
          sortCustomSlots(); renderCustomPanel();
          pushHistory({ type: 'EDIT_TEMPLATE', uid: tpl.uid, oldTpl: oldT, newTpl: newT, msg: 'Цвет ячейки объекта изменён', target: null });
        }
        paletteMode = null; colorPalette.classList.remove('show'); return;
      }
      if (colorSession) { colorSession.items.forEach(function (it) { applyColor(it, c, textColorMode); }); render(); }
    });
    colorGrid.appendChild(sw);
  });
}
$('colorChoiceCancel').addEventListener('click', function () {
  textColorChoice.classList.remove('show');
  if (paletteMode === 'objects') endColorSession();
});
colorPaletteCancel.addEventListener('click', function () {
  colorPalette.classList.remove('show');
  if (paletteMode === 'templateBg') { paletteMode = null; return; }
  restoreColorSession(); endColorSession();
});
colorPaletteOk.addEventListener('click', function () {
  colorPalette.classList.remove('show');
  if (paletteMode === 'templateBg') { paletteMode = null; return; }
  if (colorSession) {
    var changes = [], seen = new Set(), skipped = colorSession.fromSelection ? colorSession.skipped : 0;
    colorSession.items.forEach(function (it) {
      if (seen.has(it.obj)) return;   // точка и её текст лежат в одной записи
      seen.add(it.obj);
      var ch = { obj: it.obj }, any = false;
      COLOR_PROPS.forEach(function (p) {
        var cur = it.obj[p] == null ? null : it.obj[p];
        if (cur !== it.old[p]) { ch['old_' + p] = it.old[p]; ch['new_' + p] = cur; any = true; }
      });
      if (any) changes.push(ch);
    });
    if (changes.length) { var ctr = objCenter(changes[0].obj); pushHistory({ type: 'CHANGE_COLOR_SELECTION', changes: changes, target: ctr }); }
    if (skipped) showInfo('Готово', 'Все доступные объекты, кроме технических, перекрашены.');
  }
  endColorSession();
});

/* ===== РЕДАКТОР ТЕКСТА ===== */
function positionEditor() {
  if (!editorWrap.classList.contains('show')) return;
  var ex = 0, vv = window.visualViewport;
  if (vv) { var d = window.innerHeight - vv.height - vv.offsetTop; if (d > 100) ex = d; }
  document.documentElement.style.setProperty('--kb-offset', ex + 'px');
}
function updateToolbarVisibility() {
  var it = editorTarget && editorTarget.kind === 'deco';
  fontSetBase.classList.toggle('hidden', !it); alignLeftBtn.classList.toggle('hidden', !it); alignCenterBtn.classList.toggle('hidden', !it);
  var al = it ? (editorTarget.ref.align || 'center') : 'center';
  alignLeftBtn.classList.toggle('active', al === 'left'); alignCenterBtn.classList.toggle('active', al === 'center');
}
function openEditor(target) {
  editorTarget = target;
  if (target.kind === 'label') { editorInput.value = target.ref.label || '1'; editorOriginal = { text: editorInput.value, fontSize: labelFontSize(target.ref) }; }
  else { editorInput.value = target.ref.text || 'txt'; editorOriginal = { text: editorInput.value, fontSize: decoFontSize(target.ref), align: target.ref.align || 'center' }; }
  updateToolbarVisibility(); updateEditorSize();
  editorWrap.classList.add('show'); positionEditor();
  setTimeout(function () { try { editorInput.focus(); editorInput.select(); } catch (_) {} positionEditor(); }, 0);
  render();
}
function updateEditorSize() {
  editorInput.rows = Math.max(1, Math.min(6, editorInput.value.split('\n').length));
  editorInput.style.height = 'auto'; editorInput.style.height = editorInput.scrollHeight + 'px';
}
function editorTargetGrid() {
  if (editorTarget.kind === 'deco') return { gx: editorTarget.ref.gx, gy: editorTarget.ref.gy };
  var m = labelMetrics(editorTarget.ref);
  return { gx: (editorTarget.ref.gx * CELL + m.ox) / CELL, gy: (editorTarget.ref.gy * CELL + m.oy) / CELL };
}
function ensureEditorTargetVisible() {
  if (!editorTarget) return;
  var g = editorTargetGrid();
  var sx = view.x + g.gx * CELL * view.k, sy = view.y + g.gy * CELL * view.k;
  if (sx >= 60 && sx <= window.innerWidth - 60 && sy >= 60 && sy <= window.innerHeight - 220) return;
  view.k = 1; view.x = window.innerWidth / 2 - g.gx * CELL; view.y = (window.innerHeight - 220) / 2 - g.gy * CELL; applyView();
}
function syncLive() {
  if (!editorTarget) return;
  if (editorInput.value.length > 64) editorInput.value = editorInput.value.slice(0, 64);
  if (editorTarget.kind === 'label') editorTarget.ref.label = editorInput.value; else editorTarget.ref.text = editorInput.value;
  ensureEditorTargetVisible(); render();
}
editorInput.addEventListener('input', function () { updateEditorSize(); syncLive(); });

function closeEditor(save) {
  if (!editorTarget) return;
  var t = editorTarget, orig = editorOriginal; editorTarget = null; editorOriginal = null;
  if (!save && orig) {
    if (t.kind === 'label') { t.ref.label = orig.text; t.ref.fontSize = orig.fontSize; }
    else { t.ref.text = orig.text; t.ref.fontSize = orig.fontSize; t.ref.align = orig.align; }
  } else if (save) {
    var v = editorInput.value.replace(/\r/g, '');
    if (t.kind === 'label') {
      t.ref.label = v.trim() === '' ? '1' : v;
      if (t.ref.label !== orig.text || t.ref.fontSize !== orig.fontSize)
        pushHistory({ type: 'EDIT_TEXT', kind: 'label', target: t.ref, oldText: orig.text, newText: t.ref.label, oldSize: orig.fontSize, newSize: t.ref.fontSize });
    } else {
      t.ref.text = v.trim() === '' ? 'txt' : v;
      if (t.ref.text !== orig.text || t.ref.fontSize !== orig.fontSize || t.ref.align !== orig.align)
        pushHistory({ type: 'EDIT_TEXT', kind: 'deco', target: t.ref, oldText: orig.text, newText: t.ref.text, oldSize: orig.fontSize, newSize: t.ref.fontSize, oldAlign: orig.align, newAlign: t.ref.align });
    }
  }
  editorWrap.classList.remove('show');
  document.documentElement.style.setProperty('--kb-offset', '0px');
  try { editorInput.blur(); } catch (_) {}
  render();
}
editorInput.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); closeEditor(false); } });
document.querySelectorAll('#editorToolbar button').forEach(function (b) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); }); });

function adjustFontSize(d) {
  if (!editorTarget) return;
  if (editorTarget.kind === 'label') editorTarget.ref.fontSize = clamp(labelFontSize(editorTarget.ref) + d, 0, 100);
  else editorTarget.ref.fontSize = clamp(decoFontSize(editorTarget.ref) + d, 0, 100);
  ensureEditorTargetVisible(); render();
}
fontDec.addEventListener('click', function (e) { e.stopPropagation(); adjustFontSize(-1); });
fontInc.addEventListener('click', function (e) { e.stopPropagation(); adjustFontSize(1); });
insertNewlineBtn.addEventListener('click', function (e) {
  e.stopPropagation(); if (!editorTarget) return;
  var st = editorInput.selectionStart, en = editorInput.selectionEnd;
  editorInput.value = editorInput.value.substring(0, st) + '\n' + editorInput.value.substring(en);
  editorInput.selectionStart = editorInput.selectionEnd = st + 1;
  updateEditorSize(); syncLive();
});
fontSetBase.addEventListener('click', function (e) {
  e.stopPropagation(); if (!editorTarget || editorTarget.kind !== 'deco') return;
  textBaseFont = clamp(Math.round(decoFontSize(editorTarget.ref)), 0, 100); baseFontInput.value = String(textBaseFont);
});
alignLeftBtn.addEventListener('click', function (e) { e.stopPropagation(); if (editorTarget && editorTarget.kind === 'deco') { editorTarget.ref.align = 'left'; updateToolbarVisibility(); ensureEditorTargetVisible(); render(); } });
alignCenterBtn.addEventListener('click', function (e) { e.stopPropagation(); if (editorTarget && editorTarget.kind === 'deco') { editorTarget.ref.align = 'center'; updateToolbarVisibility(); ensureEditorTargetVisible(); render(); } });
baseFontOk.addEventListener('click', function () {
  var v = parseFloat(baseFontInput.value); if (!isFinite(v)) v = TEXT_FONT_DEFAULT;
  v = clamp(Math.round(v), 0, 100); baseFontInput.value = String(v); textBaseFont = v;
  if (lastPlacedTxtKey) { var dec = decorations.get(lastPlacedTxtKey); if (dec && dec.type === 'text') { dec.fontSize = v; render(); } }
  try { baseFontInput.blur(); } catch (_) {}
});
baseFontInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); baseFontOk.click(); } });
/* ===== ПОДТВЕРЖДЕНИЕ, ШРИФТ И НАПРАВЛЕНИЕ "ВСЕМ" ===== */
var confirmAction = null, confirmCancelAction = null;
function showConfirm(title, text, onOk, okText, noText, onCancel) {
  $('confirmSave').hidden = true;
  $('confirmSave').onclick = null;
  $('cmdErrorExitRow').hidden = true;
  $('confirmTitle').textContent = title; $('confirmText').textContent = text;
  $('confirmYes').textContent = okText || 'Удалить';
  $('confirmNo').textContent = noText || 'Отмена';
  confirmAction = onOk; confirmCancelAction = onCancel; confirmEl.classList.add('show');
}
$('confirmNo').addEventListener('click', function () { var f = confirmCancelAction; confirmEl.classList.remove('show'); confirmAction = confirmCancelAction = null; if (f) f(); });
$('confirmYes').addEventListener('click', function () { var f = confirmAction; confirmEl.classList.remove('show'); confirmAction = confirmCancelAction = null; if (f) f(); });

applyFontAllBtn.addEventListener('click', function () {
  var v = clamp(Math.round(parseFloat(baseFontInput.value) || TEXT_FONT_DEFAULT), 0, 100);
  showConfirm('Применить ко всем текстам?', 'Размер шрифта ' + v + ' будет установлен для всех текстов.', function () {
    var ch = [];
    points.forEach(function (pt) { if (pt.label && pt.fontSize !== v) { ch.push({ obj: pt, oldSize: pt.fontSize }); pt.fontSize = v; } });
    decorations.forEach(function (d) { if (d.type === 'text' && d.fontSize !== v) { ch.push({ obj: d, oldSize: d.fontSize }); d.fontSize = v; } });
    if (ch.length) pushHistory({ type: 'FONT_ALL', changes: ch, newSize: v, target: objCenter(ch[0].obj) });
    render();
  }, 'Применить');
});
var dirBtnsTop = document.querySelectorAll('#topBar .dir-btn');
function updateTopBarDirUI() { dirBtnsTop.forEach(function (b) { b.classList.toggle('active', b.dataset.dir === defaultTextDir); }); }
dirBtnsTop.forEach(function (b) { b.addEventListener('click', function () { defaultTextDir = b.dataset.dir; updateTopBarDirUI(); }); });
applyDirAllBtn.addEventListener('click', function () {
  showConfirm('Сдвинуть всем?', 'Сдвинуть текст относительно всех точек?', function () {
    var ch = [], nd = defaultTextDir;
    points.forEach(function (pt) { if (pt.label && !pt.noDot && (pt.textDir || 'up') !== nd) { ch.push({ pt: pt, oldDir: pt.textDir || 'up' }); pt.textDir = nd; } });
    if (ch.length) pushHistory({ type: 'DIR_ALL', changes: ch, newDir: nd, target: { gx: ch[0].pt.gx, gy: ch[0].pt.gy } });
    render();
  }, 'Сдвинуть');
});
