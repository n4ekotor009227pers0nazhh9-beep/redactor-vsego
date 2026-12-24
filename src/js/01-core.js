
    (function () {
'use strict';

/* ===== КОНСТАНТЫ ===== */
var CELL = 48, MIN_K = 0.05, MAX_K = 20, ZOOM_STEP = 1.5, LINE_W = 3, PT_R = 4.5, LABEL_HIT_H = 30;
var TEXT_FONT_DEFAULT = 18, textBaseFont = TEXT_FONT_DEFAULT;
var SEL_COLOR = '#1e88e5', SEL_FILL = 'rgba(30,136,229,0.12)', SEL_STROKE = 'rgba(30,136,229,0.9)';
var defaultTextDir = 'up';
var SHAPE_FILL = '#cfcfcf', SHAPE_STROKE = '#555555';
var STICK_FILL = '#b0b0b0', STICK_STROKE = '#4a4a4a';
var BTN_FILL = '#f44336', BTN_BASE = '#333333', BTN_ACTIVE = '#4caf50';
var WIRE_FILL = '#2196f3', WIRE_STROKE = '#0d47a1', WIRE_ON_FILL = '#81d4fa', WIRE_ON_STROKE = '#2196f3', WIRE_MAGNET_STROKE = '#8bc34a';
var INVERTER_FILL = '#fb8c00', INVERTER_STROKE = '#a64b00';
var INVERTER_TEMP_FILL = '#ce93d8', INVERTER_TEMP_STROKE = '#6a1b9a';
var INVERTER_DISABLED_FILL = '#174a7a', INVERTER_DISABLED_STROKE = '#061d35';
var INST_FILL = '#b2f23c', INST_STROKE = '#3f8f1c', INST_ON = '#00e676';
var GRP_FILL = '#81d4fa', GRP_STROKE = '#1a4f9c', GRP_LINE = '#1565c0', GRP_ON = '#00b0ff';
var SIGNAL_SPEED = 5;
var PROX = 1;
var CONNECT_R = 1;
var INF = Infinity, MAX_EVENTS = 40000;
var LIBRARY_SIZE = 179;
var CELL_TYPES = [];
var COLOR_PROPS = ['color', 'strokeColor', 'labelColor', 'labelStrokeColor'];
var TRIGGER_TYPES = ['button', 'wire', 'inverter', 'memory', 'installer', 'group', 'command', 'world'];
var MEMORY_FILL = '#4caf50', MEMORY_STROKE = '#1b5e20', MEMORY_ON_FILL = '#a5d6a7', MEMORY_ON_STROKE = '#66bb6a';
var MEMORY_LIMIT_MAX_TEXT = '18446744073709551616';
var CMD_FILL = '#d9692f', CMD_STROKE = '#b8561a';
var WORLD_TRIGGER_FILL = '#ec407a', WORLD_TRIGGER_STROKE = '#ad1457';
var BRIGHT_COLORS = ['#e53935','#fb8c00','#fdd835','#43a047','#2e7d32','#00897b','#039be5','#1e88e5',
  '#3949ab','#8e24aa','#d81b60','#6d4c41','#8e0000','#ffffff','#9e9e9e','#000000'];
var DECO_NAMES = {
  'arrow-up': 'стрелка вверх', 'arrow-down': 'стрелка вниз', 'arrow-left': 'стрелка влево', 'arrow-right': 'стрелка вправо',
  'dots': 'троеточие', 'dots-9': '9 точек', 'square': 'квадрат', 'circle': 'круг', 'triangle': 'треугольник',
  'star': 'пятиконечная звезда', 'diamond': 'ромб', 'plus': 'плюс', 'right-triangle': 'прямоугольный треугольник',
  'stick-vert': 'вертикальная палка', 'stick-horiz': 'горизонтальная палка', 'text': 'текст', 'button': 'кнопка', 'wire': 'Синий блок провода', 'inverter': 'инвертирующий блок', 'memory': 'блок памяти',
  'magnet': 'магнит', 'drill': 'бур', 'piston': 'поршень', 'slime': 'блок слизи',
  'installer': 'установщик блоков', 'group': 'группы блоков', 'command': 'командный блок', 'world': 'мировой триггер'
};
var LW_ICON = LINE_W / CELL, R_ICON = PT_R / CELL, ARROW_LW_ICON = 3.5 / CELL, DOTS_R_ICON = 4.5 / CELL;

function normalizeMemoryLimit(value) {
  if (value == null) return null;
  if (typeof value === 'number') return Number.isSafeInteger(value) && value >= 0 ? value : null;
  var text = String(value).trim();
  if (/^2\s*\^\s*64$/.test(text)) return MEMORY_LIMIT_MAX_TEXT;
  if (!/^(0|[1-9]\d*)$/.test(text)) return null;
  if (text.length > MEMORY_LIMIT_MAX_TEXT.length ||
      (text.length === MEMORY_LIMIT_MAX_TEXT.length && text > MEMORY_LIMIT_MAX_TEXT)) return null;
  var safeMaxText = String(Number.MAX_SAFE_INTEGER);
  if (text.length < safeMaxText.length || (text.length === safeMaxText.length && text <= safeMaxText)) return Number(text);
  return text;
}

function formatMemoryLimit(value) {
  if (value == null) return 'нету';
  var normalized = normalizeMemoryLimit(value);
  if (normalized == null) return String(value);
  return normalized === MEMORY_LIMIT_MAX_TEXT ? '2^64' : String(normalized);
}

function escapeXml(v) {
  return String(v == null ? '' : v).replace(/[<>&"']/g, function (c) {
    return { '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c];
  });
}

/* ===== DOM ===== */
function $(id) { return document.getElementById(id); }
var board = $('board'), world = $('world');
var selectionG = $('selectionLayer'), decoG = $('decorations'), segG = $('segments'), ptsG = $('points'), markersG = $('markers'), labelsG = $('labels');
var confirmEl = $('confirm'), deleteLayer = $('deleteLayer'), deleteActions = $('deleteActions');
var selectOverlay = $('selectOverlay'), selectCancel = $('selectCancel'), selectCopy = $('selectCopy'), selectMoveBtn = $('selectMove'), selectDelete = $('selectDelete');
var selectNewObjBtn = $('selectNewObjBtn'), newObjRow = $('newObjRow'), selectActionsPanel = $('selectActions'), selectDragHandle = $('selectDragHandle'), selectColorBtn = $('selectColor');
var pasteOverlay = $('pasteOverlay'), pasteCancel = $('pasteCancel'), pasteInsert = $('pasteInsert'), pasteActionsPanel = $('pasteActions'), pasteDragHandle = $('pasteDragHandle');
var customOverlay = $('customPlacementOverlay'), customActionsPanel = $('customPlacementActions');
var instPickOverlay = $('instPickOverlay'), instPickActions = $('instPickActions');
var instOverlay = $('instOverlay'), instBox = $('instBox'), instCoords = $('instCoords'), instPreview = $('instPreview');
var invPicker = $('invPicker'), invBody = $('invBody');
var editorInput = $('labelEditor'), editorWrap = $('editorWrap');
var fontDec = $('fontDec'), fontInc = $('fontInc'), fontSetBase = $('fontSetBase');
var alignLeftBtn = $('alignLeft'), alignCenterBtn = $('alignCenter'), insertNewlineBtn = $('insertNewline');
var baseFontInput = $('baseFontInput'), baseFontOk = $('baseFontOk'), applyFontAllBtn = $('applyFontAllBtn'), hideTextToggle = $('hideTextToggle'), applyDirAllBtn = $('applyDirAllBtn');
var btnGotoLast = $('btnGotoLast'), btnColor = $('btnColor'), ctrlTooltip = $('ctrlTooltip');
var btnUndo = $('btnUndo'), btnRedo = $('btnRedo');
var textColorChoice = $('textColorChoice'), colorPalette = $('colorPalette'), colorGrid = $('colorGrid');
var colorPaletteCancel = $('colorPaletteCancel'), colorPaletteOk = $('colorPaletteOk');
var infoModal = $('infoModal'), infoText = $('infoText'), infoOk = $('infoOk');
var aboutModal = $('aboutModal'), btnAbout = $('btnAbout'), aboutOk = $('aboutOk');
var nameModal = $('nameModal'), nameInput = $('templateNameInput'), nameCancel = $('templateNameCancel'), nameOk = $('templateNameOk');
var arrowModal = $('arrowModal'), arrowPick1 = $('arrowPick1'), arrowPick2 = $('arrowPick2'), arrowDone = $('arrowDone'), arrowCancel = $('arrowCancel'), arrowAutoFirst = $('arrowAutoFirst');
var logOverlay = $('logOverlay'), logBox = $('logBox'), logContent = $('logContent');
var logCloseBtn = $('logCloseBtn'), logCloseBtnBottom = $('logCloseBtnBottom'), btnShowLogs = $('btnShowLogs');
var logToggleBtn = $('logToggleBtn'), logDragHeader = $('logDragHeader');
var logSearchInput = $('logSearchInput'), logSearchClear = $('logSearchClear'), logSearchBtn = $('logSearchBtn');

var NS = 'http://www.w3.org/2000/svg';
function mk(tag, attrs) { var e = document.createElementNS(NS, tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }
function key(gx, gy) { return gx + ',' + gy; }
function samePoint(a, b) { return a && b && a.gx === b.gx && a.gy === b.gy; }
function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function snap05(v) { return Math.round(v * 2) / 2; }
function safeClone(obj) {
  if (typeof structuredClone === 'function') { try { return structuredClone(obj); } catch (_) {} }
  return JSON.parse(JSON.stringify(obj));
}
function isNode(t) { return t === 'wire' || t === 'inverter' || t === 'memory' || t === 'installer' || t === 'group' || t === 'command' || t === 'world' || t === 'piston'; }
function isWireSourceType(t) { return t === 'button' || t === 'wire' || t === 'inverter' || t === 'memory'; }
function isWireEndpointType(t) { return t === 'button' || isNode(t); }

/* ===== СОСТОЯНИЕ ===== */
var points = new Map(), segments = [], decorations = new Map();
var firstPoint = null, secondPoint = null;
var selectedLabelKey = null, selectedDecoKey = null;
var editorTarget = null, editorOriginal = null;
var placementMode = null, selectMode = false, selectCorner1 = null, selectCorner2 = null;
var moveMode = false, moveDrag = null, pendingDelete = null;
var lastPlaced = null, lastPlacedTxtKey = null;
var pendingPaste = null, pasteDrag = null, pendingCustom = null;
var activeArrowSeg = null, wireStartDeco = null, wireEndDeco = null;
var arrowSession = null;
var instSession = null;
var instPick = null;
var previewSet = new Set(), allPreview = false;
var animUntil = 0, animReq = 0;
var customSlots = new Array(LIBRARY_SIZE).fill(null);
var colorSession = null;
var textColorMode = 'both';
var paletteMode = null;
var templateBgTarget = -1;
var nameTargetSlot = -1;
var undoStack = [], redoStack = [], actionLogs = [], redoLogs = [];
var instFirst = true;       // при первом кадре установщики не срабатывают от уже зажатых кнопок
var showGrpBadges = true;   // значки членства в группах на поле
var wireCreateTopLayer = true;
var wireShowLayers = false, wireShowSpeeds = false;
var wireMagnetizePoints = false;

/* ===== РЕЕСТР ГРУПП ОБЪЕКТОВ =====
   groupReg: номер группы -> { parent }. У любого объекта есть obj.groups - номера его групп.
   «Цвет ячейки» своих объектов (tpl.groupColor) - не группа, только цвет кнопки во вкладке 3. */
var groupReg = new Map();
function regSnap() {
  var a = [];
  groupReg.forEach(function (v, k) { a.push([k, v.parent == null ? null : v.parent]); });
  a.sort(function (x, y) { return x[0] - y[0]; });
  return a;
}
function regRestore(arr) {
  groupReg = new Map();
  arr.forEach(function (p) {
    // Старые черновики иногда сохраняли вторую часть пары как {parent: ...}.
    // Принимаем оба формата, но в памяти держим единый числовой parent.
    var parent = p[1] && typeof p[1] === 'object' ? p[1].parent : p[1];
    groupReg.set(p[0], { parent: parent == null ? null : parent });
  });
}
// убирает дубли и номера, которых нет в реестре; гарантирует массив groups у каждого объекта
function sanitizeGroups() {
  function fix(o) {
    var seen = {};
    o.groups = (o.groups || []).filter(function (n) { if (seen[n] || !groupReg.has(n)) return false; seen[n] = 1; return true; });
  }
  points.forEach(function (p) {
    fix(p);
    var seen = {};
    p.labelGroups = (p.labelGroups || []).filter(function (n) { if (seen[n] || !groupReg.has(n)) return false; seen[n] = 1; return true; });
  });
  segments.forEach(fix); decorations.forEach(fix);
}

/* ===== ТОЧКА И ЕЁ ТЕКСТ - ДВА РАЗНЫХ ОБЪЕКТА =====
   Запись в points хранит оба: точка (color, strokeColor, groups) и текст (label, labelColor, labelStrokeColor, labelGroups).
   pt.noDot = true - точку удалили, остался только текст.
   textObj(pt) - объект «текст точки» для групп, цвета и выделения. */
function textObj(pt) {
  if (!pt._tx) {
    var t = { isLabel: true, pt: pt };
    Object.defineProperty(t, 'groups', { get: function () { return pt.labelGroups || []; }, set: function (v) { pt.labelGroups = v; } });
    Object.defineProperty(t, 'gx', { get: function () { return pt.gx; } });
    Object.defineProperty(t, 'gy', { get: function () { return pt.gy; } });
    Object.defineProperty(pt, '_tx', { value: t, configurable: true });
  }
  return pt._tx;
}
// все объекты поля: точки, тексты точек, отрезки, декорации
function allObjs() {
  var a = [];
  points.forEach(function (p) { if (!p.noDot) a.push(p); if (p.label) a.push(textObj(p)); });
  segments.forEach(function (s) { a.push(s); });
  decorations.forEach(function (d) { a.push(d); });
  return a;
}
// вид группы: родитель (малиновая) важнее подчинённой (белая), та важнее обычной (золотая)
function groupKind(n) {
  var isParent = false;
  groupReg.forEach(function (v) { if (v.parent === n) isParent = true; });
  if (isParent) return 'parent';
  var e = groupReg.get(n);
  return (e && e.parent != null) ? 'child' : 'gold';
}
var KIND_RANK = { parent: 0, child: 1, gold: 2 };
// главная группа объекта: по приоритету вида, затем меньший номер
function mainGroup(o, kinds) {
  var best = null;
  (o.groups || []).forEach(function (n) {
    var k = kinds.get(n);
    if (k == null) { k = groupKind(n); kinds.set(n, k); }
    if (!best || KIND_RANK[k] < KIND_RANK[best.kind] || (KIND_RANK[k] === KIND_RANK[best.kind] && n < best.n)) best = { n: n, kind: k };
  });
  return best;
}
// «#1, #2, #3 и ещё 5»
function fmtGroups(arr, max) {
  var a = (arr || []).slice().sort(function (x, y) { return x - y; }).map(function (n) { return '#' + n; });
  if (!a.length) return 'нет';
  return a.length <= max ? a.join(', ') : a.slice(0, max).join(', ') + ' и ещё ' + (a.length - max);
}

/* ===== ИСТОРИЯ И ЛОГИ ===== */
function objCenter(o) {
  if (!o) return null;
  if (o.gx != null) return { gx: o.gx, gy: o.gy };
  if (o.ax != null) return { gx: (o.ax + o.bx) / 2, gy: (o.ay + o.by) / 2 };
  return null;
}
function actionCenter(a) {
  if (a.target && a.target.gx != null) return a.target;
  if (a.points && a.points.length) return objCenter(a.points[0].obj || a.points[0]);
  if (a.segments && a.segments.length) return objCenter(a.segments[0].obj || a.segments[0]);
  if (a.decos && a.decos.length) return objCenter(a.decos[0].obj || a.decos[0]);
  if (a.changes && a.changes.length) return objCenter(a.changes[0].obj || a.changes[0].pt);
  return null;
}
function decoLogColor(t) {
  if (t === 'text') return '#4caf50';
  if (t.indexOf('arrow') === 0) return '#ff5252';
  if (t === 'button' || t === 'wire' || t === 'installer' || t === 'group') return '#2196f3';
  if (t === 'inverter') return INVERTER_FILL;
  if (t === 'memory') return MEMORY_FILL;
  if (t === 'world') return WORLD_TRIGGER_FILL;
  return '#fbc02d';
}
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

function describeAction(a) {
  var m = '', c = '#333', T = a.type;
  if (T === 'ADD') {
    if (a.segments.length && !a.decos.length) {
      var allW = a.segments.every(function (s) { return s.isWire; });
      if (allW) { m = a.segments.length === 1 ? 'Протянута синяя стрелка провода' : 'Протянуто синих стрелок провода: ' + a.segments.length; c = '#173f70'; }
      else { m = a.segments.length === 1 ? 'Добавлена линия' : 'Добавлено линий: ' + a.segments.length; c = '#ff5252'; }
    } else if (a.decos.length === 1 && !a.segments.length && !a.points.length) {
      m = 'Добавлено: ' + (DECO_NAMES[a.decos[0].type] || 'объект'); c = decoLogColor(a.decos[0].type);
    } else if (a.points.length && !a.decos.length && !a.segments.length) {
      m = a.points.length === 1 ? 'Добавлена точка' : 'Добавлено точек: ' + a.points.length; c = '#fbc02d';
    } else { m = 'Добавлено объектов: ' + (a.points.length + a.segments.length + a.decos.length); c = '#4caf50'; }
  } else if (T === 'ADD_CUSTOM') { m = 'Установлен свой объект'; c = '#fb8c00'; }
  else if (T === 'DEL') {
    var hp = a.points.length, hs = a.segments.length, hd = a.decos.length;
    if (hp && !hs && !hd) m = hp === 1 ? 'Удалена точка' : 'Удалено точек: ' + hp;
    else if (hs && !hp && !hd) m = hs === 1 ? (a.segments[0].isWire ? 'Удалена синяя стрелка провода' : 'Удалена линия') : 'Удалено линий: ' + hs;
    else if (hd && !hp && !hs && hd === 1) m = 'Удалено: ' + (DECO_NAMES[a.decos[0].type] || 'объект');
    else {
      var parts = [];
      if (hp) parts.push(hp + ' точ.');
      if (hs) parts.push(hs + ' лин.');
      if (hd) parts.push(hd + ' об.');
      m = 'Удалено (' + parts.join(', ') + ')';
    }
    c = '#d32f2f';
  }
  else if (T === 'MOVE') { m = 'Перемещение (dx:' + a.dx + ', dy:' + a.dy + ')'; c = '#2196f3'; }
  else if (T === 'IMPORT_BUILD') { m = 'Вставлена постройка'; c = '#08794e'; }
  else if (T === 'MOVE_OBJECT') { m = 'Перемещён объект'; c = '#2196f3'; }
  else if (T === 'EDIT_TEXT') { m = 'Изменение текста'; c = '#4caf50'; }
  else if (T === 'DEL_DOT') { m = 'Удалена точка (текст остался)'; c = '#d32f2f'; }
  else if (T === 'ADD_DOT') { m = 'Добавлена точка'; c = '#fbc02d'; }
  else if (T === 'DEL_TEXT') { m = 'Удалён текст точки'; c = '#d32f2f'; }
  else if (T === 'EDIT_TEXT_DIR') { m = 'Смена положения текста: ' + a.newDir; c = '#fbc02d'; }
  else if (T === 'DIR_ALL') { m = 'Глобальная смена положения текста'; c = '#fbc02d'; }
  else if (T === 'FONT_ALL') { m = 'Глобальная смена шрифта (размер: ' + a.newSize + ')'; c = '#4caf50'; }
  else if (T === 'CHANGE_COLOR_SELECTION') { m = 'Смена цвета (' + a.changes.length + ' об.)'; c = '#8e24aa'; }
  else if (T === 'CLEAR') { m = 'Очистка холста'; c = '#d32f2f'; }
  else if (T === 'SET_ARROW') { m = 'Изменение стрелки отрезка'; c = '#ff5252'; }
  else if (T === 'SET_WIRE_ARROW') { m = 'Изменение наконечника стрелки между блоками'; c = '#ff5252'; }
  else if (T === 'SET_SPEED') { m = 'Скорость стрелки: ' + (a.newVal ? 'ω клеток/сек' : '5 клеток/сек'); c = '#2196f3'; }
  else if (T === 'SPEED_ALL') { m = 'Скорость всех стрелок (' + a.changes.length + ' шт.): ' + (a.newVal ? 'ω клеток/сек' : '5 клеток/сек'); c = '#2196f3'; }
  else if (T === 'SET_WIRE_LAYER') { m = 'Изменён слой синей стрелки провода: ' + a.newVal; c = '#8e24aa'; }
  else if (T === 'SET_WIRE_PROPERTY') { m = 'Изменены параметры синего провода'; c = '#173f70'; }
  else if (T === 'SET_WIRE_DISPLAY') { m = (a.newVal ? 'Включено' : 'Выключено') + ' отображение ' + (a.property === 'showWireLayers' ? 'слоёв синих стрелок' : 'скорости синих стрелок'); c = '#173f70'; }
  else if (T === 'SET_WIRE_MAGNETIZE') { m = (a.newVal ? 'Включено' : 'Выключено') + ' примагничивание точек для синих стрелок'; c = '#173f70'; }
  else if (T === 'RESET_WIRE_DISPLAYS') { m = 'Отключены отображения синих проводов'; c = '#555'; }
  else if (T === 'CREATE_TEMPLATE') { m = 'Создан свой объект'; c = '#fb8c00'; }
  else if (T === 'COPY_TEMPLATE') { m = 'Скопирован свой объект'; c = '#2196f3'; }
  else if (T === 'DELETE_TEMPLATE') { m = 'Удалён свой объект'; c = '#d32f2f'; }
  else if (T === 'DELETE_ALL_TEMPLATES') { m = 'Удалены все свои объекты'; c = '#d32f2f'; }
  else if (T === 'EDIT_TEMPLATE') { m = a.msg || 'Изменён свой объект'; c = '#4caf50'; }
  else if (T === 'TOGGLE_BUTTON') { m = a.newState ? 'Кнопка зажата' : 'Кнопка отжата'; c = '#4caf50'; }
  else if (T === 'EDIT_INSTALLER') { m = 'Настройка установщика блоков'; c = '#7cb342'; }
  else if (T === 'EDIT_GROUP') { m = 'Настройка группы блоков'; c = '#1565c0'; }
  else if (T === 'CMD') { m = a.msg || 'Командный блок'; c = '#d9692f'; }
  else if (T === 'EDIT_CMD') { m = 'Изменён код командного блока'; c = '#d9692f'; }
  else if (T === 'GROUPS_BULK') { m = a.msg || 'Массовое изменение групп'; c = '#ffb300'; }
  else if (T === 'GROUPS') { m = a.msg || 'Изменён состав групп объекта'; c = '#ffb300'; }
  return { msg: m, color: c };
}

function makeTimeStamp() {
  var d = new Date();
  return {
    time: d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString('ru-RU'),
    timeOnly: d.toLocaleTimeString('ru-RU')
  };
}

function pushHistory(action) {
  if (action.type === 'DEL' && typeof detachDeletedButtonSignals === 'function') detachDeletedButtonSignals(action);
  undoStack.push(action);
  if (undoStack.length > 100) undoStack.shift();
  redoStack = []; redoLogs = [];
  updateUndoRedoUI();
  var ctr = actionCenter(action);
  var noPlace = (action.type === 'COPY_TEMPLATE' || action.type === 'CREATE_TEMPLATE' || action.type === 'DELETE_TEMPLATE' ||
    action.type === 'DELETE_ALL_TEMPLATES' || action.type === 'EDIT_TEMPLATE' || action.type === 'CLEAR' || !ctr);
  var d = describeAction(action), ts = makeTimeStamp();
  var entry = { type: action.type, time: ts.time, timeOnly: ts.timeOnly, msg: d.msg, color: d.color, tx: ctr ? ctr.gx : 0, ty: ctr ? ctr.gy : 0, hasPlace: !noPlace };
  actionLogs.push(entry); action.logEntry = entry;
  journalFromAction(action, '');
  if (actionLogs.length > 1000) actionLogs.shift();
  if (logOverlay.classList.contains('show')) renderLogs();
}

function logOnly(msg, color, gx, gy) {
  var ts = makeTimeStamp();
  actionLogs.push({ time: ts.time, timeOnly: ts.timeOnly, msg: msg, color: color, tx: gx, ty: gy, hasPlace: true });
  if (msg.indexOf('Установщик') !== 0) journalAdd('Сигналы и события', msg + ' ' + fmtXY(gx, gy), []);
  if (actionLogs.length > 1000) actionLogs.shift();
  if (logOverlay.classList.contains('show')) renderLogs();
}

function renderLogs() {
  logContent.textContent = '';
  var q = logSearchInput.value.trim();
  var list = actionLogs;
  if (q) list = actionLogs.filter(function (l) { return (l.timeOnly || '').indexOf(q) !== -1; });
  var frag = document.createDocumentFragment();
  if (q) {
    var h = document.createElement('div');
    h.className = 'log-card'; h.style.textAlign = 'center'; h.style.padding = '10px'; h.style.fontWeight = '800';
    if (list.length) { h.style.color = '#2e7d32'; h.textContent = 'Найдено ' + list.length + ' совпадений'; }
    else { h.style.color = '#d32f2f'; h.textContent = 'Ничего не найдено'; }
    frag.appendChild(h);
  }
  if (!list.length && !q) {
    var ec = document.createElement('div');
    ec.className = 'log-card log-empty-card'; ec.style.textAlign = 'center'; ec.style.padding = '20px';
    var em = document.createElement('div'); em.className = 'log-msg'; em.style.color = '#666';
    em.textContent = 'Вы не совершили никаких действий в редакторе.';
    ec.appendChild(em); logContent.appendChild(ec); return;
  }
  list.forEach(function (log) {
    var card = document.createElement('div'); card.className = 'log-card';
    var info = document.createElement('div'); info.className = 'log-info';
    var t = document.createElement('div'); t.className = 'log-time'; t.textContent = '[' + log.time + ']';
    var m = document.createElement('div'); m.className = 'log-msg'; m.style.color = log.color; m.textContent = log.msg;
    info.appendChild(t); info.appendChild(m); card.appendChild(info);
    if (log.hasPlace !== false) {
      var b = document.createElement('button'); b.className = 'log-btn-go';
      b.dataset.x = String(log.tx); b.dataset.y = String(log.ty); b.textContent = 'К месту'; card.appendChild(b);
    }
    frag.appendChild(card);
  });
  logContent.appendChild(frag);
  if (!q) logContent.scrollTop = logContent.scrollHeight;
}

var logErrorTimer = null;
function showLogError() {
  if (logErrorTimer) clearTimeout(logErrorTimer);
  var ec = logContent.querySelector('.log-empty-card'); if (!ec) return;
  var md = ec.querySelector('.log-msg'); if (!md) return;
  md.textContent = 'Некуда переместиться! Нет действий.'; md.style.color = '#d32f2f';
  logErrorTimer = setTimeout(function () {
    if (actionLogs.length === 0) { md.textContent = 'Вы не совершили никаких действий в редакторе.'; md.style.color = '#666'; }
  }, 5000);
}

function updateUndoRedoUI() { btnUndo.disabled = undoStack.length === 0; btnRedo.disabled = redoStack.length === 0; scheduleSave(); }

function undo() {
  if (!undoStack.length) return;
  var a = undoStack.pop(); applyAction(a, 'undo'); redoStack.push(a);
  journalFromAction(a, 'undo');
  var li = actionLogs.indexOf(a.logEntry);
  if (li !== -1) redoLogs.push(actionLogs.splice(li, 1)[0]);
  updateUndoRedoUI(); render(); if (logOverlay.classList.contains('show')) renderLogs();
}
function redo() {
  if (!redoStack.length) return;
  var a = redoStack.pop(); applyAction(a, 'redo'); undoStack.push(a);
  journalFromAction(a, 'redo');
  if (redoLogs.length) { actionLogs.push(redoLogs.pop()); if (actionLogs.length > 1000) actionLogs.shift(); }
  updateUndoRedoUI(); render(); if (logOverlay.classList.contains('show')) renderLogs();
}
