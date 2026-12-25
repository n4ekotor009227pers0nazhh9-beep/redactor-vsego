/* ===== АВТОСОХРАНЕНИЕ (новый блок) ===== */
var saveReady = false, saveTimer = null;
var segmentSignalRuntime = ['_pistonMoveAt', '_pistonMoveAx', '_pistonMoveAy', '_pistonMoveBx', '_pistonMoveBy', 'active', 'full', 'lit', 'pk', '_signalBornAt', '_signalRouteKey'];
var decorationSignalRuntime = ['_buttonRuns', '_signalPulseSerial', '_signalPulseAt', '_pistonSeen', '_pistonKey', '_pistonBornAt', '_pistonMovedAt', '_pistonQueue', '_pistonAnimAt', '_pistonAnimFrom', '_pistonMoveAt', '_pistonMoveDx', '_pistonMoveDy', '_on', '_off', '_pt', '_was', '_runs', '_outputOn', '_signalKey', '_tempUntil', '_tempWasInput', '_tempExpired', '_lastTempInputAt', '_tempDirectInputOn', '_disabledByInverter', '_memoryKey', '_memoryBornAt', '_memorySeen', '_memoryCredits', '_memoryRuns', '_memoryPendingSends', '_memoryNextSendAt', '_memoryGlowUntil', '_memoryRouteIndex', '_memoryRunSerial', 'isActive', 'pulse'];
function clearSignalRuntime(object, fields) { fields.forEach(function (field) { delete object[field]; }); }
function saveState() {
  if (!saveReady) return;
  try {
    var o = { v: 1, p: [], s: [], d: [], c: customSlots, g: regSnap(), f: textBaseFont, j: journalEntries,
      wt: wireCreateTopLayer, wl: wireShowLayers, ws: wireShowSpeeds, wm: wireMagnetizePoints };
    points.forEach(function (v) { o.p.push(v); });
    segments.forEach(function (s) {
      if (s._detachedSignalRuntime) return;
      var c = Object.assign({}, s);
      clearSignalRuntime(c, segmentSignalRuntime);
      o.s.push(c);
    });
    decorations.forEach(function (d) {
      var c = Object.assign({}, d);
      clearSignalRuntime(c, decorationSignalRuntime);
      o.d.push(c);
    });
    localStorage.setItem('setka5_2_v1', JSON.stringify(o));
  } catch (_) {}
}
function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 400);
}
function loadState() {
  try {
    var raw = localStorage.getItem('setka5_2_v1');
    if (raw) {
      var o = JSON.parse(raw);
      // сначала собираем всё во временные переменные: если файл повреждён, текущее состояние не пострадает
      var np = new Map(), ns = [], nd = new Map();
      o.p.forEach(function (v) { np.set(key(v.gx, v.gy), v); });
      o.s.forEach(function (s) { clearSignalRuntime(s, segmentSignalRuntime); s.active = false; ns.push(s); });
      o.d.forEach(function (d) { clearSignalRuntime(d, decorationSignalRuntime); d.isActive = false; nd.set(key(d.gx, d.gy), d); });
      points = np; segments = ns; decorations = nd;
      if (Array.isArray(o.c) && o.c.length <= LIBRARY_SIZE) {
        customSlots = new Array(LIBRARY_SIZE).fill(null);
        o.c.forEach(function (template, index) { customSlots[index] = template; });
      }
      regRestore(o.g || []);
      if (o.f != null) textBaseFont = o.f;
      if (typeof o.wt === 'boolean') wireCreateTopLayer = o.wt;
      wireShowLayers = typeof o.wl === 'boolean' ? o.wl : ns.some(function (s) { return s.isWire && s.showWireLayers; }) || Array.from(nd.values()).some(function (d) { return d.type === 'wire' && d.showWireLayers; });
      wireShowSpeeds = typeof o.ws === 'boolean' ? o.ws : ns.some(function (s) { return s.isWire && s.showWireSpeeds; }) || Array.from(nd.values()).some(function (d) { return d.type === 'wire' && d.showWireSpeeds; });
      wireMagnetizePoints = typeof o.wm === 'boolean' ? o.wm : Array.from(nd.values()).some(function (d) { return d.type === 'wire' && d.magnetizeWirePoints; });
      nd.forEach(function (d) { if (d.type === 'wire') delete d.magnetizeWirePoints; });
      if (Array.isArray(o.j)) journalEntries = o.j.filter(line => typeof line === 'string').slice(-1000);
      sanitizeGroups();
    }
  } catch (_) {}
  saveReady = true;
}
window.addEventListener('pagehide', saveState);
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'hidden') saveState();
  else resumeAfterTabVisibility();
});
window.addEventListener('pageshow', resumeAfterTabVisibility);
window.addEventListener('focus', resumeAfterTabVisibility);

/* ===== ЖУРНАЛ И ТЕКСТОВЫЙ ВЫВОД 5_2 ===== */
var journalEntries = [];
function fmtXY(gx, gy) { return gx == null || gy == null ? '' : '(' + gx + '; ' + gy + ')'; }
function itemText(item) {
  if (!item) return 'предмет';
  if (item.kind === 'point') return 'точка';
  if (item.kind === 'custom') return item.tpl.name || 'свой объект';
  return DECO_NAMES[item.type] || item.type;
}
function journalAdd(category, message, details) {
  journalEntries.push(makeTimeStamp().time + ' [' + category + '] ' + message + (details && details.length ? '\n' + details.join('\n') : ''));
  if (journalEntries.length > 1000) journalEntries.shift();
}
function journalFromAction(action, mode) {
  var c = actionCenter(action);
  journalAdd(mode === 'undo' ? 'Отмена' : mode === 'redo' ? 'Повтор' : 'Действие', describeAction(action).msg + (c ? ' ' + fmtXY(c.gx, c.gy) : ''), []);
}
function copyOutput(id) {
  var value = $(id).textContent;
  if (window.navigator.clipboard && window.navigator.clipboard.writeText) {
    window.navigator.clipboard.writeText(value).catch(function () { showInfo('Копирование', 'Выделите текст и скопируйте его вручную.'); });
  } else showInfo('Копирование', 'Выделите текст и скопируйте его вручную.');
}
$('printCopy').addEventListener('click', function () { copyOutput('printText'); });
$('printClose').addEventListener('click', function () { $('printModal').classList.remove('show'); });

/* ===== ЗАПУСК ===== */
function updatePanelLayout() {
  document.documentElement.style.setProperty('--bottom-bar-height', $('bottomBar').getBoundingClientRect().height + 'px');
  document.querySelectorAll('.modal-overlay.show .modal-box, #logBox, #instBox, #cmdBox, #deleteActions, #selectActions, #pasteActions, #customPlacementActions, #instPickActions').forEach(function (panel) {
    if (!panel.offsetWidth || panel.style.transform !== 'none') return;
    var r = panel.getBoundingClientRect(); placePanelInViewport(panel, r.left, r.top);
  });
}
window.addEventListener('resize', function () { applyView(); positionEditor(); updatePanelLayout(); });
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(updatePanelLayout).observe($('bottomBar'));
// Вне полей ввода браузерное меню не перекрывает меню и подсказки редактора.
document.addEventListener('contextmenu', function (e) {
  if (!e.target.closest('input, textarea, [contenteditable="true"], #printText, #cmdConsole')) e.preventDefault();
});
if (window.visualViewport) {
  window.visualViewport.addEventListener('resize', positionEditor);
  window.visualViewport.addEventListener('scroll', positionEditor);
}
btnUndo.addEventListener('click', undo);
btnRedo.addEventListener('click', redo);

initColorGrid();
makeDraggable(document.querySelector('#colorPalette .modal-box'));
makeDraggable(document.querySelector('#textColorChoice .modal-box'));
makeDraggable(document.querySelector('#arrowModal .modal-box'));
makeDraggable(document.querySelector('#grpModal .modal-box'));
fillEmpties('decoPanel');
fillEmpties('triggersPanel');
loadState(); // ПРАВКА: загрузка сохранённого состояния до первой отрисовки
renderCustomPanel();
baseFontInput.value = String(textBaseFont);
updateButtonStates(); updateUndoRedoUI(); updateTopBarDirUI();
render(); centerOn(0, 0, 1);
updatePanelLayout();

})();
