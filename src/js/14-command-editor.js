const CMD_LIMIT = 500, CMD_OBJECT_LIMIT = 2000;
let commandTarget = null;
let commandPreviewTarget = null;
function clearCommandPreview() { commandGhosts = []; commandPreviewTarget = null; }
let commandErrors = new Set();
let commandFocusLine = null;
let commandPicking = false;
let commandCoordinate = null;
let commandPreviewTimer;
let commandLayoutObserver;
const commandResults = new WeakMap();
const CMD_EXAMPLES = [
  ['Сообщение', 'сообщить текст="Готово" режим=окно'],
  ['Печать и уровни', 'печать текст="Результат"\nпечать текст="Проверьте поле" уровень=предупреждение'],
  ['Копирование', 'копировать область=0;0...10;5 в=5;7'],
  ['Условие', 'если занято здесь {\n  сообщить текст="Занято"\n} иначе {\n  создать точка коорд=здесь\n}'],
  ['Цикл', 'повторить 3 {\n  сообщить текст="Шаг {i}"\n  ждать 0.2\n}'],
  ['Текст', 'текст коорд=~1;0 текст="Привет" размер=20'],
  ['Поиск', 'найти тип=кнопка область=0;0...10;10 сохранить=$кнопки\nсообщить текст="Кнопок: {кнопки}"'],
  ['Шаблон в коде', 'шаблон "метка" {\n  создать точка коорд=~1;0 текст="A"\n}\nвызвать "метка"'],
  ['Оформление', 'имя выделение значение="место"\nцвет имя="место" заливка=#00aa55\nцвет квадрат коорд=30;0 заливка=#ad2839\nслой имя="место" вверх'],
  ['Группы и сигнал', 'группа добавить выбор=0;0...5;3 в=&g7\nсигнал коорд=2;2'],
  ['Камера', 'камера к=здесь\nмасштаб камера значение=1.5'],
  ['Комментарии', '// строки с двумя косыми чертами игнорируются\nсообщить текст="Комментарий выше"']
];

function cmdCategory(source) {
  const name = source.trim().replace(/^}\s*/, '').split(/\s+/)[0].toLowerCase();
  if (/^\$[\p{L}_][\p{L}\p{N}_]*(?:=|\s|$)/u.test(name)) return 'control';
  if (['сообщить', 'печать', 'лог'].includes(name)) return 'output';
  if (['поставить', 'создать', 'добавить', 'линия', 'заменить'].includes(name)) return 'create';
  if (['удалить', 'очистить', 'ошибка', 'предупредить'].includes(name)) return 'remove';
  if (['цвет', 'заливка', 'контур', 'шрифт', 'текст', 'имя', 'слой'].includes(name)) return 'style';
  if (['если', 'иначе', 'повторить', 'ждать', 'пусть', 'шаблон', 'вызвать', '}'].includes(name)) return 'control';
  if (['камера', 'найти'].includes(name) || /^\s*масштаб\s+камеры/i.test(source)) return 'camera';
  if (['группа', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(name)) return 'trigger';
  if (name.startsWith('//')) return 'comment';
  return 'action';
}

function syncCommandLines() {
  $('cmdNums').scrollTop = $('cmdText').scrollTop;
  $('cmdHighlight').scrollTop = $('cmdText').scrollTop;
  $('cmdHighlight').scrollLeft = $('cmdText').scrollLeft;
}

function syncCommandSelectionOverlay() {
  const input = $('cmdText');
  $('cmdCode').classList.toggle('cmd-selecting', document.activeElement === input && input.selectionStart !== input.selectionEnd);
}

function refreshCommandLines() {
  const numbers = document.createDocumentFragment(), highlighted = document.createDocumentFragment();
  $('cmdText').value.split('\n').forEach((source, i) => {
    const row = i + 1, num = document.createElement('span'), ink = document.createElement('span');
    const error = commandErrors.has(row), focus = commandFocusLine === row;
    num.textContent = String(row);
    renderCommandTokens(ink, source, row);
    num.className = ink.className = error ? 'cmd-error-line' : focus ? 'cmd-active-line' : '';
    ink.classList.add('cmd-cat-' + cmdCategory(source));
    numbers.appendChild(num); highlighted.appendChild(ink);
  });
  $('cmdNums').textContent = ''; $('cmdHighlight').textContent = '';
  $('cmdNums').appendChild(numbers); $('cmdHighlight').appendChild(highlighted);
  syncCommandLines();
}

function updateConsolePanel(lines) {
  const errors = lines.filter(line => line.cls === 'err').length;
  $('cmdCount').textContent = errors ? 'Ошибок: ' + errors : lines.length ? 'Записей: ' + lines.length : 'Пусто';
  $('cmdCount').classList.toggle('has-errors', errors > 0);
  $('cmdClear').disabled = !lines.length;
  if (lines.length) {
    if (!$('cmdDebug').hidden) $('cmdOutput').hidden = false;
    else showSettingsPage('cmdOutput');
  } else if (!$('cmdDebug').hidden) $('cmdOutput').hidden = true;
}

function cmdConsoleClear() {
  updateConsolePanel([]);
  $('cmdConsole').textContent = '';
  commandErrors.clear();
  commandFocusLine = null;
  refreshCommandLines();
}

function cmdGotoLine(line) {
  const input = $('cmdText'), rows = input.value.split('\n');
  if (line < 1 || line > rows.length) return;
  const start = rows.slice(0, line - 1).reduce((sum, part) => sum + part.length + 1, 0);
  commandFocusLine = line;
  input.focus();
  input.setSelectionRange(start, start + rows[line - 1].length);
  input.scrollTop = Math.max(0, (line - 3) * parseFloat(getComputedStyle(input).lineHeight));
  input.scrollLeft = 0;
  refreshCommandLines();
}

function cmdConsoleLines(lines) {
  updateConsolePanel(lines);
  $('cmdConsole').textContent = '';
  commandErrors = new Set();
  for (const item of lines) {
    const row = item.line || Number(item.text.match(/^Строка (\d+):/)?.[1]);
    const entry = document.createElement(row ? 'button' : 'div');
    entry.className = item.cls || 'msg';
    if (item.cls === 'err' && row) commandErrors.add(row);
    entry.textContent = row && !item.text.startsWith('Строка ') ? 'Строка ' + row + ': ' + item.text : item.text;
    if (row) entry.addEventListener('click', () => cmdGotoLine(row));
    $('cmdConsole').appendChild(entry);
  }
  $('cmdConsole').scrollTop = 0;
  refreshCommandLines();
}

function openCommandSettings(dec) {
  commandTarget = dec;
  showSettingsPage('cmdOutput');
  $('cmdText').value = dec.code || '';
  $('cmdSafe').checked = !!dec.commandSafe;
  $('cmdBox').classList.remove('minimized'); $('cmdOverlay').classList.remove('minimized');
  $('cmdOverlay').classList.add('show');
  if (commandLayoutObserver) commandLayoutObserver.disconnect();
  try {
    const saved = JSON.parse(localStorage.getItem('editorCommandWindow'));
    if (saved) {
      // Размер окна зависит от экрана, сохраняем положение и высоту области кода.
      if (saved.height) $('cmdCode').style.height = saved.height + 'px';
      $('cmdBox').style.transform = 'none';
      placePanelInViewport($('cmdBox'), saved.left, saved.top);
    }
  } catch (_) {}
  const saveLayout = () => {
    if (!$('cmdOverlay').classList.contains('show') || $('cmdBox').classList.contains('minimized')) return;
    const rect = $('cmdBox').getBoundingClientRect();
    try { localStorage.setItem('editorCommandWindow', JSON.stringify({ left: rect.left, top: rect.top, height: parseFloat($('cmdCode').style.height) || null })); } catch (_) {}
  };
  if (typeof ResizeObserver !== 'undefined') {
    commandLayoutObserver = new ResizeObserver(saveLayout);
    commandLayoutObserver.observe($('cmdBox'));
    commandLayoutObserver.observe($('cmdCode'));
  }
  $('cmdDragHeader').onpointerup = saveLayout;
  cmdConsoleLines(commandResults.get(dec) || []);
  syncCommandPreviewAvailability();
}

function cmdCheckEditor() {
  const parsed = cmdValidate($('cmdText').value);
  cmdConsoleLines(parsed.ok
    ? [{ cls: 'ok', text: 'Синтаксис проверен.' }, ...parsed.warnings]
    : parsed.errors.map(text => ({ cls: 'err', text })).concat(parsed.warnings));
  return parsed;
}

function applyCommandCode() {
  if (!commandTarget || decorations.get(key(commandTarget.gx, commandTarget.gy)) !== commandTarget) return;
  const parsed = cmdCheckEditor();
  if (!parsed.ok) return;
  const block = commandTarget, code = $('cmdText').value, safe = $('cmdSafe').checked;
  const previous = { code: block.code || '', commandSafe: !!block.commandSafe };
  const next = { code, commandSafe: safe };
  if (previous.code !== code || previous.commandSafe !== safe) {
    Object.assign(block, next);
    pushHistory({ type: 'CMD', msg: 'Настроен командный блок', target: objCenter(block), ops: [
      { u: () => Object.assign(block, previous), d: () => Object.assign(block, next) }
    ] });
  }
  cmdConsoleLines([{ cls: 'ok', text: 'Код сохранён.' }, ...parsed.warnings]);
  render();
  return true;
}

function cmdHasPreview(block, code, safe) {
  if (!block || decorations.get(key(block.gx, block.gy)) !== block || !code.trim()) return false;
  const program = cmdValidate(code);
  if (!program.ok || !program.commands.length) return false;
  let visible = false;
  cmdSimulate(program, block, { preview: true, safe }, (state, before, after) => {
    visible = !state.aborted && cmdDiff(before, after).ghosts.length > 0;
  });
  return visible;
}

function syncCommandPreviewAvailability() {
  $('cmdPreview').disabled = commandRunning || !cmdHasPreview(commandTarget, $('cmdText').value, $('cmdSafe').checked);
}

function cmdSetBusy(busy) {
  commandRunning = busy;
  ['cmdRun', 'cmdStep', 'cmdRunTo', 'cmdApply'].forEach(id => { $(id).disabled = busy; });
  syncCommandPreviewAvailability();
}

function cmdPulse(button) {
  if (button._pt) clearTimeout(button._pt);
  button.pulse = true;
  button._pt = setTimeout(() => { button.pulse = false; button._pt = null; render(); }, 1000);
}

function runCommandBlock(block, options = {}) {
  if (!block || decorations.get(key(block.gx, block.gy)) !== block || commandRunning) return;
  const editing = !options.triggered && commandTarget === block && $('cmdOverlay').classList.contains('show');
  const program = cmdValidate(editing ? $('cmdText').value : block.code || '');
  if (!program.ok) {
    const lines = program.errors.map(text => ({ cls: 'err', text })).concat(program.warnings);
    commandResults.set(block, lines);
    if (editing) {
      cmdConsoleLines(lines);
      showInfo('Ошибка в коде', 'Командный блок нельзя активировать, пока в коде есть ошибки.\n\n' + program.errors.join('\n'));
    }
    else logOnly(lines[0].text, '#d32f2f', block.gx, block.gy);
    return;
  }
  if (options.single) {
    const line = cmdCursorLine();
    function findStatement(commands) {
      for (const command of commands) {
        if (command.line === line && command.cmd !== 'шаблон') return command;
        const nested = findStatement(command.body || []) || findStatement(command.alternate || []);
        if (nested) return nested;
      }
    }
    const selected = findStatement(program.commands);
    if (!selected) { cmdConsoleLines([{ cls: 'warn', line, text: 'На этой строке нет исполняемой команды.' }]); return; }
    program.commands = [selected];
    options = { ...options, single: false };
  }
  cmdSetBusy(true);
  clearCommandPreview();
  const settings = { safe: editing ? $('cmdSafe').checked : block.commandSafe, canConfirm: editing, ...options };
  settings.progress = (line) => {
    if (commandTarget === block) { commandFocusLine = line; refreshCommandLines(); }
  };
  function finish(context, before, after, originals) {
    if (context.confirmCount && !settings.preview && !context.conflict && !context.aborted && !context.confirmed) {
      showConfirm('Применить изменения?', 'Одна команда затрагивает ' + context.confirmCount + ' объектов.', () => {
        context.confirmed = true;
        if (cmdSignature(cmdCapture(cmdBoard())) !== cmdSignature(before)) {
          context.conflict = context.failed = true;
          context.out.push({ cls: 'err', text: 'Поле изменилось перед подтверждением. Запустите блок снова.' });
        }
        finish(context, before, after, originals);
      }, 'Применить', 'Отмена', () => {
        cmdSetBusy(false);
        if (commandTarget === block) cmdConsoleLines([{ cls: 'warn', text: 'Изменения отменены.' }]);
      });
      return;
    }
    try {
      const diff = cmdDiff(before, after);
      const lines = context.out;
      const warningCount = lines.filter(item => item.cls === 'warn').length;
      const counts = 'Создано: ' + diff.created + ' · Изменено: ' + diff.modified + ' · Удалено: ' + diff.deleted + ' · Предупреждений: ' + warningCount;
      const status = context.conflict || context.aborted ? 'Изменения не применены.' : context.failed ? 'Выполнение остановлено.' : settings.preview ? 'Предпросмотр.' : 'Выполнено команд: ' + context.steps + '.';
      lines.unshift({ cls: context.failed ? 'warn' : 'ok', text: status + (context.conflict || context.aborted ? '' : ' ' + counts) });
      if (settings.preview) {
        if (!context.aborted) commandGhosts = diff.ghosts;
        commandPreviewTarget = commandGhosts.length ? block : null;
        if (commandPreviewTarget && editing && commandTarget === block) {
          $('cmdBox').classList.add('minimized'); $('cmdOverlay').classList.add('minimized');
        }
      } else if (!context.conflict && !context.aborted) {
        if (cmdSignature(before) !== cmdSignature(after)) {
          cmdRestore(after);
          pushHistory({ type: 'CMD', msg: 'Командный блок: выполнено команд ' + context.steps, target: objCenter(block), ops: [
            { u: () => cmdRestore(before), d: () => cmdRestore(after) }
          ] });
        }
        for (const staged of context.pulses) {
          const actual = originals.get(staged) || staged;
          if (decorations.get(key(actual.gx, actual.gy)) === actual) cmdPulse(actual);
        }
        context.logs.forEach(message => logOnly(message, '#607d8b', block.gx, block.gy));
        if (context.prints.length) {
          const existing = $('printModal').classList.contains('show') ? $('printText').textContent : '';
          $('printText').textContent = (existing ? [existing] : []).concat(context.prints).join('\n');
          $('printModal').classList.add('show');
        }
        if (context.dialogs.length) {
          $('cmdMessageText').textContent = context.dialogs.join('\n\n');
          $('cmdMessage').classList.add('show');
        }
      }
      commandResults.set(block, lines);
      if (commandTarget === block) {
        commandFocusLine = context.line;
        cmdConsoleLines(lines);
      } else if (context.failed || context.conflict) {
        const problem = lines.find(item => item.cls === 'err');
        logOnly(problem?.text || status, '#d32f2f', block.gx, block.gy);
      }
      render();
    } finally { cmdSetBusy(false); }
  }
  cmdSimulate(program, block, settings, finish);
}

function drawCommandGhosts() {
  for (const { data, kind, color } of commandGhosts) {
    if (kind === 's') {
      selectionG.appendChild(mk('line', { x1: data.ax * CELL, y1: data.ay * CELL, x2: data.bx * CELL, y2: data.by * CELL,
        stroke: color, 'stroke-width': 5, 'stroke-dasharray': '7 5', 'pointer-events': 'none' }));
    } else {
      selectionG.appendChild(mk('circle', { cx: data.gx * CELL, cy: data.gy * CELL, r: kind === 'p' ? 13 : 26,
        fill: color, 'fill-opacity': 0.24, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '5 3', 'pointer-events': 'none' }));
    }
  }
}

function cmdCursorLine() {
  const input = $('cmdText');
  return input.value.slice(0, input.selectionStart).split('\n').length;
}

function cmdInsert(value) {
  const input = $('cmdText');
  input.setRangeText(value, input.selectionStart, input.selectionEnd, 'end');
  input.focus();
  refreshCommandLines();
}

function cmdFormatText(source) {
  let indent = 0;
  return source.split('\n').map(raw => {
    const text = raw.trimStart();
    if (!text.trim()) return '';
    const syntax = cmdStripComment(text);
    if (syntax.startsWith('}')) indent = Math.max(0, indent - 1);
    const line = '  '.repeat(indent) + text;
    if (syntax.endsWith('{')) indent++;
    return line;
  }).join('\n');
}

function cmdFormatCode() {
  const input = $('cmdText'), line = cmdCursorLine();
  const formatted = cmdFormatText(input.value);
  if (formatted !== input.value) {
    input.setRangeText(formatted, 0, input.value.length, 'end');
    input.dispatchEvent(new Event('input'));
    cmdGotoLine(line);
  }
  cmdConsoleLines([{ cls: 'ok', text: 'Отступы выровнены: два пробела на уровень.' }]);
}

function stopCommandCoordinate() {
  commandPicking = false;
  commandCoordinate = null;
  $('cmdCoordinateBar').hidden = true;
}

function cmdPickCoordinate(cx, cy) {
  const world = screenToWorld(cx, cy);
  const cell = worldToGrid(world.wx, world.wy);
  const value = cell.gx + ';' + cell.gy;
  if (samePoint(cell, commandCoordinate)) {
    stopCommandCoordinate();
    $('cmdBox').classList.remove('minimized'); $('cmdOverlay').classList.remove('minimized');
    cmdInsert(value);
  } else {
    commandCoordinate = cell;
    $('cmdCoordinateStatus').textContent = '1/2 · ' + value + ' · Нажмите эту клетку ещё раз';
  }
  render();
}

function downloadEditorFile(name, text, mime = 'text/plain') {
  const url = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('cmdText').addEventListener('input', () => {
  $('cmdSuggestions').hidden = true; commandErrors.clear(); commandFocusLine = null; refreshCommandLines();
  syncCommandSelectionOverlay();
  clearTimeout(commandPreviewTimer);
  commandPreviewTimer = setTimeout(syncCommandPreviewAvailability, 200);
});
$('cmdText').addEventListener('select', syncCommandSelectionOverlay);
$('cmdText').addEventListener('keyup', syncCommandSelectionOverlay);
$('cmdText').addEventListener('pointerup', syncCommandSelectionOverlay);
$('cmdText').addEventListener('focus', syncCommandSelectionOverlay);
$('cmdText').addEventListener('blur', syncCommandSelectionOverlay);
document.addEventListener('selectionchange', syncCommandSelectionOverlay);
$('cmdSafe').addEventListener('change', syncCommandPreviewAvailability);
$('cmdText').addEventListener('scroll', () => { $('cmdSuggestions').hidden = true; syncCommandLines(); });
$('cmdCheck').addEventListener('click', cmdCheckEditor);
$('cmdApply').addEventListener('click', applyCommandCode);
$('cmdRun').addEventListener('click', () => runCommandBlock(commandTarget));
$('cmdStep').addEventListener('click', () => runCommandBlock(commandTarget, { single: true }));
$('cmdRunTo').addEventListener('click', () => runCommandBlock(commandTarget, { until: cmdCursorLine() }));
$('cmdPreview').addEventListener('click', () => runCommandBlock(commandTarget, { preview: true }));
$('cmdFormat').addEventListener('click', cmdFormatCode);
$('cmdClear').addEventListener('click', cmdConsoleClear);
$('cmdMessageClose').addEventListener('click', () => $('cmdMessage').classList.remove('show'));
$('cmdExport').addEventListener('click', () => downloadEditorFile('command-block.txt', $('cmdText').value));
$('cmdImport').addEventListener('change', async (event) => {
  const file = event.target.files[0], target = commandTarget, original = $('cmdText').value;
  event.target.value = '';
  if (!file) return;
  if (file.size > 200000) { cmdConsoleLines([{ cls: 'err', text: 'Файл кода слишком большой.' }]); return; }
  try {
    const code = await file.text();
    if (commandTarget !== target || $('cmdText').value !== original) return;
    const replace = () => { $('cmdText').value = code; cmdCheckEditor(); };
    if (original && original !== (target?.code || '')) showConfirm('Заменить черновик?', 'Текущий черновик будет заменён содержимым файла.', replace);
    else replace();
  } catch (_) { cmdConsoleLines([{ cls: 'err', text: 'Не удалось прочитать файл.' }]); }
});
$('cmdCopy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('cmdText').value); }
  catch (_) { $('cmdText').select(); cmdConsoleLines([{ cls: 'warn', text: 'Код выделен. Скопируйте его с клавиатуры.' }]); }
});
$('cmdHelp').addEventListener('click', () => $('cmdReference').classList.add('show'));
$('cmdReferenceClose').addEventListener('click', () => $('cmdReference').classList.remove('show'));
for (const [label, code] of CMD_EXAMPLES) {
  const example = document.createElement('article');
  example.className = 'cmd-example cmd-cat-' + cmdCategory(code);
  const title = document.createElement('h3'), source = document.createElement('pre');
  title.textContent = label;
  source.textContent = code;
  const copy = document.createElement('button');
  copy.type = 'button'; copy.textContent = 'Копировать пример';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(code);
      copy.textContent = 'Скопировано';
    } catch (_) {
      const range = document.createRange();
      range.selectNodeContents(source);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      copy.textContent = 'Текст выделен';
    }
  });
  example.appendChild(title); example.appendChild(source); example.appendChild(copy);
  $('cmdExamples').appendChild(example);
}
$('cmdCoordinate').addEventListener('click', () => {
  if (typeof cmdCloseColorPicker === 'function') cmdCloseColorPicker();
  commandPicking = true;
  commandCoordinate = null;
  $('cmdCoordinateStatus').textContent = '0/2 · Нажмите на нужную клетку';
  $('cmdCoordinateBar').hidden = false;
  $('cmdBox').classList.add('minimized'); $('cmdOverlay').classList.add('minimized');
});
$('cmdCoordinateCancel').addEventListener('click', () => {
  stopCommandCoordinate();
  $('cmdBox').classList.remove('minimized'); $('cmdOverlay').classList.remove('minimized');
  render();
});
$('cmdToggleBtn').addEventListener('click', () => {
  if (typeof cmdCloseColorPicker === 'function') cmdCloseColorPicker();
  stopCommandCoordinate();
  const minimized = $('cmdBox').classList.toggle('minimized');
  $('cmdOverlay').classList.toggle('minimized', minimized);
  if (!minimized) { clearCommandPreview(); render(); }
});
$('cmdCloseBtn').addEventListener('click', () => {
  const close = () => {
    $('cmdOverlay').classList.remove('show'); $('cmdSuggestions').hidden = true; if (typeof cmdCloseColorPicker === 'function') cmdCloseColorPicker(); commandTarget = null;
    stopCommandCoordinate(); clearCommandPreview(); render();
  };
  if (commandTarget && ($('cmdText').value !== (commandTarget.code || '') || $('cmdSafe').checked !== !!commandTarget.commandSafe)) {
    const checked = cmdCheckEditor();
    showConfirm('Сохранить изменения?', 'Можно сохранить код перед закрытием или выйти без сохранения.', close, 'Выйти без сохранения');
    $('confirmSave').hidden = false;
    $('cmdErrorExitRow').hidden = checked.ok || !commandErrors.size;
    $('confirmSave').onclick = () => {
      confirmEl.classList.remove('show'); confirmAction = confirmCancelAction = null;
      if (applyCommandCode()) close();
    };
  } else close();
});
$('cmdErrorExit').addEventListener('click', () => {
  cmdCheckEditor();
  if (!commandErrors.size) { $('cmdErrorExitRow').hidden = true; return; }
  const rows = $('cmdText').value.split('\n');
  commandErrors.forEach(row => {
    if (row < 1 || row > rows.length || /^\s*\/\//.test(rows[row - 1])) return;
    rows[row - 1] = rows[row - 1].replace(/^(\s*)/, '$1// ');
  });
  $('cmdText').value = rows.join('\n');
  $('cmdText').dispatchEvent(new Event('input', { bubbles: true }));
  confirmEl.classList.remove('show'); confirmAction = confirmCancelAction = null;
  if (applyCommandCode()) {
    $('cmdErrorExitRow').hidden = true;
    $('cmdOverlay').classList.remove('show'); $('cmdSuggestions').hidden = true;
    if (typeof cmdCloseColorPicker === 'function') cmdCloseColorPicker();
    commandTarget = null; stopCommandCoordinate(); clearCommandPreview(); render();
  }
});
makeDraggablePanel($('cmdBox'), $('cmdDragHeader'));

$('logExport').addEventListener('click', () => {
  const format = $('logExportFormat').value;
  const stamp = new Date().toISOString().slice(0, 16).replace('T', '-').replace(':', '-');
  const rows = actionLogs.map(item => ({ time: item.time, type: item.type || 'EVENT', message: item.msg, ...(item.hasPlace === false ? {} : { x: item.tx, y: item.ty }) }));
  const lines = rows.map(row => row.time + ' — ' + row.message + (row.x == null ? '' : ' (' + row.x + ';' + row.y + ')'));
  const markdown = lines.map(line => '- ' + line.replace(/\n/g, ' '));
  const content = format === 'json' ? JSON.stringify(rows, null, 2) + '\n' : format === 'md' ? '# История действий\n\n' + markdown.join('\n') + '\n' : lines.join('\n') + '\n';
  downloadEditorFile('hierarchy-editor-history-' + stamp + '.' + format, content, format === 'json' ? 'application/json' : 'text/plain');
});

$('cmdSaveTemplate').addEventListener('click', () => {
  if (!commandTarget || !cmdCheckEditor().ok) return;
  const slot = customSlots.indexOf(null);
  if (slot < 0) { showInfo('Нет места', 'Освободите ячейку в пользовательских объектах.'); return; }
  const dec = snapDeco(commandTarget);
  Object.assign(dec, { gx: 0, gy: 0, code: $('cmdText').value, commandSafe: $('cmdSafe').checked });
  const template = {
    points: [], segments: [], decorations: [dec], name: dec.name || 'Шаблон команды',
    groupColor: null, uid: newUid()
  };
  customSlots[slot] = template;
  renderCustomPanel();
  pushHistory({ type: 'CREATE_TEMPLATE', uid: template.uid, template, slot, target: null });
  cmdConsoleLines([{ cls: 'ok', text: 'Шаблон сохранён. Чтобы поставить его на поле, откройте третью вкладку «Свои объекты».' }]);
});

$('logReadClose').addEventListener('click', () => $('logReadModal').classList.remove('show'));
$('logImport').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (file.size > 2000000) { showInfo('История действий', 'Размер файла превышает 2 МБ.'); return; }
  try {
    $('logReadText').textContent = await file.text();
    $('logReadModal').classList.add('show');
  } catch (_) { showInfo('История действий', 'Не удалось прочитать файл.'); }
});
