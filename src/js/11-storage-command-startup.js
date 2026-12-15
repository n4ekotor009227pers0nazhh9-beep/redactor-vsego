/* ===== АВТОСОХРАНЕНИЕ (новый блок) ===== */
var saveReady = false, saveTimer = null;
function saveState() {
  if (!saveReady) return;
  try {
    var o = { v: 1, p: [], s: [], d: [], c: customSlots, g: regSnap(), f: textBaseFont };
    points.forEach(function (v) { o.p.push(v); });
    segments.forEach(function (s) {
      var c = Object.assign({}, s);
      delete c.active; delete c.full; delete c.lit; delete c.pk;
      o.s.push(c);
    });
    decorations.forEach(function (d) {
      var c = Object.assign({}, d);
      ['_on', '_off', '_pt', '_was', 'isActive', 'pulse'].forEach(function (k) { delete c[k]; });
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
      o.s.forEach(function (s) { s.active = false; ns.push(s); });
      o.d.forEach(function (d) { d.isActive = false; nd.set(key(d.gx, d.gy), d); });
      points = np; segments = ns; decorations = nd;
      if (Array.isArray(o.c) && o.c.length === LIBRARY_SIZE) customSlots = o.c;
      regRestore(o.g || []);
      if (o.f != null) textBaseFont = o.f;
      sanitizeGroups();
    }
  } catch (_) {}
  saveReady = true;
}
window.addEventListener('pagehide', saveState);
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') saveState(); });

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
$('btnImport').addEventListener('click', function () {
  showInfo('Импорт текста', 'Эта новая функция 5_2 пока не восстановлена.');
});
$('exportExit').addEventListener('click', function () { $('exportModal').classList.remove('show'); });
function copyOutput(id) {
  var value = $(id).textContent;
  if (window.navigator.clipboard && window.navigator.clipboard.writeText) {
    window.navigator.clipboard.writeText(value).catch(function () { showInfo('Копирование', 'Выделите текст и скопируйте его вручную.'); });
  } else showInfo('Копирование', 'Выделите текст и скопируйте его вручную.');
}
$('exportCopy').addEventListener('click', function () { copyOutput('exportText'); });
$('printCopy').addEventListener('click', function () { copyOutput('printText'); });
$('printClose').addEventListener('click', function () { $('printModal').classList.remove('show'); });

/* ===== КОМАНДНЫЙ БЛОК: РЕДАКТОР КОДА ===== */
/* План расширения языка и подсветки: docs/command-block-roadmap.md */
var commandTarget = null;
var commandPrintBuffer = '';
var CMD_LIMIT = 500, CMD_OBJECT_LIMIT = 2000;
function syncCommandLines() {
  $('cmdNums').textContent = $('cmdText').value.split('\n').map(function (_, i) { return i + 1; }).join('\n');
  $('cmdNums').scrollTop = $('cmdText').scrollTop;
}
function openCommandSettings(dec) {
  commandTarget = dec; $('cmdText').value = dec.code || ''; syncCommandLines();
  $('cmdBox').classList.remove('minimized'); $('cmdOverlay').classList.remove('minimized');
  $('cmdOverlay').classList.add('show');
}
function cmdConsoleClear() { $('cmdConsole').textContent = ''; }
function cmdConsoleLine(cls, text) {
  var line = document.createElement('div');
  line.className = cls || 'msg';
  line.textContent = text;
  $('cmdConsole').appendChild(line);
  $('cmdConsole').scrollTop = $('cmdConsole').scrollHeight;
}
function cmdConsoleLines(lines) {
  cmdConsoleClear();
  lines.forEach(function (x) { cmdConsoleLine(x.cls, x.text); });
}
function cmdStripComment(line) {
  var out = '', quote = null, esc = false;
  for (var i = 0; i < line.length; i++) {
    var ch = line.charAt(i), next = line.charAt(i + 1);
    if (esc) { out += ch; esc = false; continue; }
    if (ch === '\\') { out += ch; esc = true; continue; }
    if (quote) {
      out += ch;
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; out += ch; continue; }
    if (ch === '/' && next === '/') break;
    out += ch;
  }
  return out.trim();
}
function cmdTokenize(line, lineNo) {
  var tokens = [], cur = '', quote = null, esc = false;
  function push() { if (cur.length) { tokens.push(cur); cur = ''; } }
  for (var i = 0; i < line.length; i++) {
    var ch = line.charAt(i);
    if (quote) {
      if (esc) {
        if (ch === 'n') cur += '\n';
        else if (ch === '"' || ch === "'" || ch === '\\') cur += ch;
        else cur += ch;
        esc = false;
      } else if (ch === '\\') esc = true;
      else if (ch === quote) { tokens.push(cur); cur = ''; quote = null; }
      else cur += ch;
      continue;
    }
    if (/\s/.test(ch)) { push(); continue; }
    if (ch === '"' || ch === "'") { if (cur && cur.charAt(cur.length - 1) !== '=') push(); quote = ch; continue; }
    cur += ch;
  }
  if (quote) throw new Error('Строка ' + lineNo + ': не закрыта кавычка.');
  if (esc) cur += '\\';
  push();
  return tokens;
}
function cmdParseNum(v) {
  if (!/^-?\d+(?:\.\d+)?$/.test(v)) return null;
  return Number(v);
}
function cmdParseCoord(v) {
  var m = String(v || '').match(/^(-?\d+(?:\.\d+)?);(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  return { gx: snap05(Number(m[1])), gy: snap05(Number(m[2])) };
}
function cmdParseRange(v) {
  var m = String(v || '').match(/^(-?\d+(?:\.\d+)?);(-?\d+(?:\.\d+)?)\.\.\.(-?\d+(?:\.\d+)?);(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  var x1 = snap05(Number(m[1])), y1 = snap05(Number(m[2])), x2 = snap05(Number(m[3])), y2 = snap05(Number(m[4]));
  return { x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2) };
}
function cmdParseGroup(v) {
  var m = String(v || '').match(/^#(\d+)$/);
  return m ? Number(m[1]) : null;
}
function cmdSelector(v) {
  var r = cmdParseRange(v), c = cmdParseCoord(v), g = cmdParseGroup(v);
  if (r) return { kind: 'range', range: r };
  if (c) return { kind: 'coord', coord: c };
  if (g != null) return { kind: 'group', group: g };
  return null;
}
function cmdObjectsBySelector(sel) {
  var out = [];
  if (!sel) return out;
  if (sel.kind === 'coord') {
    var k = key(sel.coord.gx, sel.coord.gy), p = points.get(k), d = decorations.get(k);
    if (p) out.push({ kind: 'point', obj: p });
    if (d) out.push({ kind: 'deco', obj: d });
    segments.forEach(function (s) {
      if ((s.ax === sel.coord.gx && s.ay === sel.coord.gy) || (s.bx === sel.coord.gx && s.by === sel.coord.gy)) out.push({ kind: 'segment', obj: s });
    });
    return out;
  }
  if (sel.kind === 'range') {
    var r = sel.range;
    points.forEach(function (p) { if (isInRect(p.gx, p.gy, r)) out.push({ kind: 'point', obj: p }); });
    decorations.forEach(function (d) { if (isInRect(d.gx, d.gy, r)) out.push({ kind: 'deco', obj: d }); });
    segments.forEach(function (s) { if (segSel(s, r)) out.push({ kind: 'segment', obj: s }); });
    return out;
  }
  allObjs().forEach(function (o) {
    if ((o.groups || []).indexOf(sel.group) === -1) return;
    if (o.isLabel) return;
    out.push({ kind: o.ax != null ? 'segment' : (o.type ? 'deco' : 'point'), obj: o });
  });
  return out;
}
function cmdSnapshotBoard() {
  var p = [], s = [], d = [];
  points.forEach(function (pt) { p.push(safeClone(pt)); });
  segments.forEach(function (seg) { s.push(safeClone(seg)); });
  decorations.forEach(function (dec) { d.push(safeClone(dec)); });
  return { p: p, s: s, d: d, g: regSnap(), v: { x: view.x, y: view.y, k: view.k } };
}
function cmdRestoreBoard(snap) {
  var np = new Map(), nd = new Map();
  snap.p.forEach(function (pt) { np.set(key(pt.gx, pt.gy), pt); });
  snap.d.forEach(function (dec) { dec.isActive = false; nd.set(key(dec.gx, dec.gy), dec); });
  points = np;
  segments = snap.s.map(function (seg) { seg.active = false; return seg; });
  decorations = nd;
  regRestore(snap.g || []);
  view.x = snap.v.x; view.y = snap.v.y; view.k = snap.v.k; applyView();
  sanitizeGroups();
}
function cmdWritePrint(text) {
  commandPrintBuffer += (commandPrintBuffer ? '\n' : '') + text;
  $('printText').textContent = commandPrintBuffer;
  $('printModal').classList.add('show');
}
function cmdClonePoint(pt, dx, dy) {
  var n = safeClone(pt);
  n.gx = snap05(n.gx + dx); n.gy = snap05(n.gy + dy);
  delete n._tx;
  return n;
}
function cmdCloneDeco(dec, dx, dy) { return makeDeco(snapDeco(dec), snap05(dec.gx + dx), snap05(dec.gy + dy), dx, dy); }
function cmdCloneSegment(seg, dx, dy) {
  var n = safeClone(seg);
  n.ax = snap05(n.ax + dx); n.ay = snap05(n.ay + dy); n.bx = snap05(n.bx + dx); n.by = snap05(n.by + dy);
  delete n.active; delete n.full; delete n.lit; delete n.pk;
  return n;
}
function cmdDeleteAtCoord(c) {
  var k = key(c.gx, c.gy), d = decorations.get(k);
  points.delete(k);
  if (d) { decorations.delete(k); previewSet.delete(d); }
  segments = segments.filter(function (s) {
    return !((s.ax === c.gx && s.ay === c.gy) || (s.bx === c.gx && s.by === c.gy));
  });
}
function cmdDeleteSelector(sel) {
  cmdObjectsBySelector(sel).forEach(function (it) {
    if (it.kind === 'point') points.delete(key(it.obj.gx, it.obj.gy));
    else if (it.kind === 'deco') { decorations.delete(key(it.obj.gx, it.obj.gy)); previewSet.delete(it.obj); }
    else if (it.kind === 'segment') segments = segments.filter(function (s) { return s !== it.obj; });
  });
}
function cmdCopyRange(r, dest) {
  var dx = dest.gx - r.x1, dy = dest.gy - r.y1, made = 0, addSegs = [];
  var srcPoints = [], srcDecos = [], srcSegs = [];
  points.forEach(function (pt) { if (isInRect(pt.gx, pt.gy, r)) srcPoints.push(pt); });
  decorations.forEach(function (dec) { if (isInRect(dec.gx, dec.gy, r)) srcDecos.push(dec); });
  segments.forEach(function (seg) { if (segSel(seg, r)) srcSegs.push(seg); });
  srcPoints.forEach(function (pt) {
    var n = cmdClonePoint(pt, dx, dy);
    points.set(key(n.gx, n.gy), n); made++;
  });
  srcDecos.forEach(function (dec) {
    var n = cmdCloneDeco(dec, dx, dy), k = key(n.gx, n.gy), old = decorations.get(k);
    if (old) previewSet.delete(old);
    decorations.set(k, n); made++;
  });
  srcSegs.forEach(function (seg) { addSegs.push(cmdCloneSegment(seg, dx, dy)); });
  addSegs.forEach(function (n) {
    segments = segments.filter(function (s) { return !(s.ax === n.ax && s.ay === n.ay && s.bx === n.bx && s.by === n.by && !!s.isWire === !!n.isWire); });
    segments.push(n); made++;
  });
  return made;
}
function cmdMoveSelector(sel, dest, groupOffset) {
  var items = cmdObjectsBySelector(sel), dx = 0, dy = 0, moved = 0;
  if (!items.length) return 0;
  if (groupOffset) { dx = dest.gx; dy = dest.gy; }
  else if (sel.kind === 'coord') { dx = dest.gx - sel.coord.gx; dy = dest.gy - sel.coord.gy; }
  else if (sel.kind === 'range') { dx = dest.gx - sel.range.x1; dy = dest.gy - sel.range.y1; }
  else {
    var box = cmdBoxForItems(items);
    dx = dest.gx - box.x1; dy = dest.gy - box.y1;
  }
  items.forEach(function (it) {
    if (it.kind === 'point' || it.kind === 'deco') { it.obj.gx = snap05(it.obj.gx + dx); it.obj.gy = snap05(it.obj.gy + dy); moved++; }
    else { it.obj.ax = snap05(it.obj.ax + dx); it.obj.ay = snap05(it.obj.ay + dy); it.obj.bx = snap05(it.obj.bx + dx); it.obj.by = snap05(it.obj.by + dy); moved++; }
  });
  var np = new Map(); points.forEach(function (v) { np.set(key(v.gx, v.gy), v); }); points = np;
  var nd = new Map(); decorations.forEach(function (v) { nd.set(key(v.gx, v.gy), v); }); decorations = nd;
  return moved;
}
function cmdBoxForItems(items) {
  var r = { x1: INF, y1: INF, x2: -INF, y2: -INF };
  items.forEach(function (it) {
    var o = it.obj;
    if (it.kind === 'segment') {
      r.x1 = Math.min(r.x1, o.ax, o.bx); r.y1 = Math.min(r.y1, o.ay, o.by); r.x2 = Math.max(r.x2, o.ax, o.bx); r.y2 = Math.max(r.y2, o.ay, o.by);
    } else {
      r.x1 = Math.min(r.x1, o.gx); r.y1 = Math.min(r.y1, o.gy); r.x2 = Math.max(r.x2, o.gx); r.y2 = Math.max(r.y2, o.gy);
    }
  });
  return r;
}
function cmdSetColor(sel, args, out) {
  var fill = null, stroke = null;
  args.forEach(function (a) {
    var p = a.split('='), k = (p[0] || '').toLowerCase(), v = p.slice(1).join('=');
    if (k === 'заливка' || k === 'цвет') fill = v;
    if (k === 'контур' || k === 'обводка') stroke = v;
  });
  cmdObjectsBySelector(sel).forEach(function (it) {
    var o = it.obj;
    if (it.kind === 'segment') { if (fill) o.color = fill; if (stroke) o.strokeColor = stroke; return; }
    if (o.type === 'installer' || o.type === 'group' || o.type === 'command' || o.type === 'wire' || o.type === 'button') {
      out.push({ cls: 'warn', text: 'Технический объект ' + (DECO_NAMES[o.type] || o.type) + ' пропущен командой цвет.' });
      return;
    }
    if (fill) o.color = fill;
    if (stroke) o.strokeColor = stroke;
  });
}
function cmdSetText(c, text, size) {
  var k = key(c.gx, c.gy), pt = points.get(k), dec = decorations.get(k);
  if (pt) { pt.label = text; if (size) pt.fontSize = size; return true; }
  if (dec && dec.type === 'text') { dec.text = text; if (size) dec.fontSize = size; return true; }
  var n = newDeco('text', c.gx, c.gy);
  n.text = text; if (size) n.fontSize = size;
  decorations.set(k, n);
  return true;
}
function cmdValidate(code) {
  var lines = code.split(/\r?\n/), commands = [], errors = [];
  lines.forEach(function (raw, idx) {
    var lineNo = idx + 1, line = cmdStripComment(raw);
    if (!line) return;
    var tokens;
    try { tokens = cmdTokenize(line, lineNo); } catch (e) { errors.push(e.message); return; }
    if (!tokens.length) return;
    var name = tokens[0].toLowerCase();
    function err(msg) { errors.push('Строка ' + lineNo + ': ' + msg); }
    function need(n, hint) { if (tokens.length < n) { err(hint); return false; } return true; }
    if (name === 'сообщить' || name === 'печать') { if (need(2, 'нужен текст в кавычках.')) commands.push({ line: lineNo, cmd: name, text: tokens.slice(1).join(' ') }); }
    else if (name === 'поставить') {
      if (!need(3, 'пример: поставить точка 3;4 текст=\"A\".')) return;
      if (tokens[1].toLowerCase() !== 'точка') { err('пока можно поставить только точку.'); return; }
      var pc = cmdParseCoord(tokens[2]); if (!pc) { err('неверная координата.'); return; }
      commands.push({ line: lineNo, cmd: 'поставить', coord: pc, args: tokens.slice(3) });
    } else if (name === 'линия') {
      if (!need(3, 'пример: линия 0;0 3;0 стрелка=конец.')) return;
      var a = cmdParseCoord(tokens[1]), b = cmdParseCoord(tokens[2]); if (!a || !b) { err('нужны две координаты.'); return; }
      commands.push({ line: lineNo, cmd: 'линия', a: a, b: b, args: tokens.slice(3) });
    } else if (name === 'удалить') {
      if (!need(2, 'нужна координата, диапазон или группа #N.')) return;
      var ds = cmdSelector(tokens[1]); if (!ds) { err('не понял адрес объекта.'); return; }
      commands.push({ line: lineNo, cmd: 'удалить', sel: ds });
    } else if (name === 'копировать') {
      if (!need(4, 'пример: копировать 0;0...10;5 в 5;7.')) return;
      var cr = cmdParseRange(tokens[1]), cc = cmdParseCoord(tokens[3]); if (!cr || tokens[2].toLowerCase() !== 'в' || !cc) { err('пример: копировать 0;0...10;5 в 5;7.'); return; }
      commands.push({ line: lineNo, cmd: 'копировать', range: cr, dest: cc });
    } else if (name === 'переместить') {
      if (!need(4, 'пример: переместить 0;0...3;3 на 5;7.')) return;
      var ms = cmdSelector(tokens[1]), mc = cmdParseCoord(tokens[3]); if (!ms || tokens[2].toLowerCase() !== 'на' || !mc) { err('пример: переместить #1 на 2;0.'); return; }
      commands.push({ line: lineNo, cmd: 'переместить', sel: ms, dest: mc });
    } else if (name === 'цвет') {
      if (!need(3, 'пример: цвет 3;4 заливка=#ff0000 контур=#000.')) return;
      var cs = cmdSelector(tokens[1]); if (!cs) { err('не понял адрес для цвета.'); return; }
      commands.push({ line: lineNo, cmd: 'цвет', sel: cs, args: tokens.slice(2) });
    } else if (name === 'текст') {
      if (!need(3, 'пример: текст 3;4 \"Привет\" размер=20.')) return;
      var tc = cmdParseCoord(tokens[1]); if (!tc) { err('неверная координата текста.'); return; }
      var sz = null;
      tokens.slice(3).forEach(function (a) { var p = a.split('='); if (p[0].toLowerCase() === 'размер') sz = cmdParseNum(p[1]); });
      commands.push({ line: lineNo, cmd: 'текст', coord: tc, text: tokens[2], size: sz });
    } else if (name === 'группа') {
      if (!need(4, 'пример: группа добавить 0;0...5;3 #7.')) return;
      var gr = cmdParseRange(tokens[2]), gn = cmdParseGroup(tokens[3]); if (tokens[1].toLowerCase() !== 'добавить' || !gr || gn == null) { err('пример: группа добавить 0;0...5;3 #7.'); return; }
      commands.push({ line: lineNo, cmd: 'группа', range: gr, group: gn });
    } else if (name === 'камера') {
      if (!need(2, 'нужна координата камеры.')) return;
      var vc = cmdParseCoord(tokens[1]); if (!vc) { err('неверная координата камеры.'); return; }
      commands.push({ line: lineNo, cmd: 'камера', coord: vc });
    } else if (name === 'нажать' || name === 'зажать' || name === 'отжать') {
      if (!need(2, 'нужна координата кнопки.')) return;
      var bc = cmdParseCoord(tokens[1]); if (!bc) { err('неверная координата кнопки.'); return; }
      commands.push({ line: lineNo, cmd: name, coord: bc });
    } else if (name === 'ждать' || name === 'повторить' || name === 'если') {
      err('эта сложная команда заложена на следующий этап и пока не выполняется.');
    } else {
      var hint = name === 'постваить' ? ' Может быть, \"поставить\"?' : '';
      err('нет команды \"' + tokens[0] + '\".' + hint);
    }
  });
  if (commands.length > CMD_LIMIT) errors.push('Слишком много команд: максимум ' + CMD_LIMIT + '.');
  return { ok: !errors.length, commands: commands, errors: errors };
}
function cmdExecute(commands, dec) {
  var out = [], changed = 0;
  commandPrintBuffer = $('printModal').classList.contains('show') ? $('printText').textContent : '';
  for (var i = 0; i < commands.length; i++) {
    var c = commands[i], stillHere = decorations.get(key(dec.gx, dec.gy)) === dec;
    if (!stillHere) { out.push({ cls: 'warn', text: 'Строка ' + c.line + ': командный блок удалён, выполнение остановлено.' }); break; }
    if (changed > CMD_OBJECT_LIMIT) { out.push({ cls: 'err', text: 'Лимит изменений превышен, выполнение остановлено.' }); break; }
    if (c.cmd === 'сообщить') out.push({ cls: 'msg', text: c.text });
    else if (c.cmd === 'печать') cmdWritePrint(c.text);
    else if (c.cmd === 'поставить') {
      var text = null;
      c.args.forEach(function (a) { var p = a.split('='); if (p[0].toLowerCase() === 'текст') text = p.slice(1).join('='); });
      var pt = { gx: c.coord.gx, gy: c.coord.gy, label: text == null ? '1' : text, fontSize: textBaseFont, color: '#000', strokeColor: null, labelColor: '#fff', labelStrokeColor: '#000', textDir: defaultTextDir, groups: [] };
      points.set(key(pt.gx, pt.gy), pt); changed++;
    } else if (c.cmd === 'линия') {
      var seg = { ax: c.a.gx, ay: c.a.gy, bx: c.b.gx, by: c.b.gy, color: null, strokeColor: null, arrowA: false, arrowB: false, isWire: false, speedInf: false, groups: [] };
      c.args.forEach(function (a) { var p = a.split('='); if (p[0].toLowerCase() === 'стрелка' && p[1] === 'конец') seg.arrowB = true; });
      segments.push(seg); changed++;
    } else if (c.cmd === 'удалить') { cmdDeleteSelector(c.sel); changed++; }
    else if (c.cmd === 'копировать') changed += cmdCopyRange(c.range, c.dest);
    else if (c.cmd === 'переместить') changed += cmdMoveSelector(c.sel, c.dest, c.sel.kind === 'group');
    else if (c.cmd === 'цвет') { cmdSetColor(c.sel, c.args, out); changed++; }
    else if (c.cmd === 'текст') { cmdSetText(c.coord, c.text, c.size); changed++; }
    else if (c.cmd === 'группа') {
      if (!groupReg.has(c.group)) groupReg.set(c.group, { parent: null });
      cmdObjectsBySelector({ kind: 'range', range: c.range }).forEach(function (it) {
        var o = it.obj, arr = (o.groups || []).slice();
        if (arr.indexOf(c.group) === -1) { arr.push(c.group); o.groups = arr; changed++; }
      });
    } else if (c.cmd === 'камера') {
      view.x = window.innerWidth / 2 - c.coord.gx * CELL * view.k;
      view.y = window.innerHeight / 2 - c.coord.gy * CELL * view.k;
      applyView();
    } else if (c.cmd === 'нажать' || c.cmd === 'зажать' || c.cmd === 'отжать') {
      var d = decorations.get(key(c.coord.gx, c.coord.gy));
      if (!d || d.type !== 'button') out.push({ cls: 'warn', text: 'Строка ' + c.line + ': в этой координате нет кнопки.' });
      else if (c.cmd === 'нажать') {
        if (d._pt) clearTimeout(d._pt);
        d.pulse = true;
        d._pt = setTimeout(function (btn) { return function () { btn.pulse = false; btn._pt = null; render(); }; }(d), 500);
        changed++;
      }
      else { d.toggleState = c.cmd === 'зажать'; changed++; }
    }
  }
  return { changed: changed, out: out };
}
function commandValidateAndMaybeSave(showOk) {
  if (!commandTarget || decorations.get(key(commandTarget.gx, commandTarget.gy)) !== commandTarget) return;
  var parsed = cmdValidate($('cmdText').value);
  if (!parsed.ok) {
    cmdConsoleLines(parsed.errors.map(function (e) { return { cls: 'err', text: e }; }));
    return null;
  }
  var before = commandTarget.code || '', after = $('cmdText').value;
  if (before !== after) {
    commandTarget.code = after;
    pushHistory({ type: 'EDIT_CMD', dec: commandTarget, o: before, n: after, target: objCenter(commandTarget) });
  }
  if (showOk) cmdConsoleLines([{ cls: 'ok', text: 'Код проверен и сохранён. Команд: ' + parsed.commands.length + '.' }]);
  return parsed;
}
function applyCommandCode() {
  commandValidateAndMaybeSave(true);
}
function runCommandBlock(dec) {
  if (!dec || decorations.get(key(dec.gx, dec.gy)) !== dec) return;
  var code = ($('cmdOverlay').classList.contains('show') && commandTarget === dec) ? $('cmdText').value : (dec.code || '');
  var parsed = cmdValidate(code);
  if (!parsed.ok) {
    var errs = parsed.errors.map(function (e) { return { cls: 'err', text: e }; });
    if ($('cmdOverlay').classList.contains('show') && commandTarget === dec) cmdConsoleLines(errs);
    else logOnly('Командный блок: ошибка проверки кода', '#d32f2f', dec.gx, dec.gy);
    return;
  }
  if ($('cmdOverlay').classList.contains('show') && commandTarget === dec && dec.code !== code) dec.code = code;
  var before = cmdSnapshotBoard(), result = cmdExecute(parsed.commands, dec), after = cmdSnapshotBoard();
  var lines = result.out.slice();
  lines.unshift({ cls: 'ok', text: 'Выполнено команд: ' + parsed.commands.length + '. Изменений: ' + result.changed + '.' });
  if ($('cmdOverlay').classList.contains('show') && commandTarget === dec) cmdConsoleLines(lines);
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    pushHistory({ type: 'CMD', msg: 'Командный блок: выполнено команд ' + parsed.commands.length, ops: [
      { u: function () { cmdRestoreBoard(before); }, d: function () { cmdRestoreBoard(after); } }
    ], target: { gx: dec.gx, gy: dec.gy } });
  } else if (!$('cmdOverlay').classList.contains('show')) logOnly('Командный блок: выполнено без изменений', '#d9692f', dec.gx, dec.gy);
  render();
}
$('cmdText').addEventListener('input', syncCommandLines);
$('cmdText').addEventListener('scroll', syncCommandLines);
$('cmdApply').addEventListener('click', applyCommandCode);
$('cmdRun').addEventListener('click', function () { if (commandTarget) runCommandBlock(commandTarget); });
$('cmdHelp').addEventListener('click', function () { showInfo('Командный блок', 'Команды пишутся по одной на строку. Комментарии начинаются с //.\n\nПримеры:\nсообщить \"Готово\"\nПечать \"Готово!\\nСкопировано\"\nпоставить точка 3;4 текст=\"A\"\nлиния 0;0 3;0 стрелка=конец\nудалить 3;4\nкопировать 0;0...10;5 в 5;7\nпереместить #1 на 2;0\nцвет 3;4 заливка=#ff0000 контур=#000\nтекст 3;4 \"Привет\" размер=20\nгруппа добавить 0;0...5;3 #7\nнажать 2;2\nзажать 2;2\nотжать 2;2\nкамера 10;5\n\nСложные команды ждать/повторить/если зарезервированы для следующего этапа.'); });
$('cmdClear').addEventListener('click', cmdConsoleClear);
$('cmdCloseBtn').addEventListener('click', function () {
  function close() { $('cmdOverlay').classList.remove('show'); commandTarget = null; }
  if (commandTarget && $('cmdText').value !== (commandTarget.code || '')) showConfirm('Закрыть без сохранения?', 'Изменения кода не сохранятся.', close);
  else close();
});
$('cmdToggleBtn').addEventListener('click', function () {
  var minimized = $('cmdBox').classList.toggle('minimized'); $('cmdOverlay').classList.toggle('minimized', minimized);
});
makeDraggablePanel($('cmdBox'), $('cmdDragHeader'));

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
  if (!e.target.closest('input, textarea, [contenteditable="true"], #printText, #exportText, #cmdConsole')) e.preventDefault();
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
