const BUILD_CODE_LIMIT = 1600000;
const BUILD_OBJECT_LIMIT = 5000;
const BUILD_HEADER = 'постройка 1';
const BUILD_RECORDS = { точка: 'points', отрезок: 'segments', объект: 'decorations' };
function buildColor(value) {
  if (/^#[\da-f]{3,8}$/i.test(value) || /^[a-z]{1,24}$/i.test(value)) return true;
  const match = String(value).match(/^rgba?\((.*)\)$/i);
  if (!match) return false;
  const channels = match[1].split(',').map(part => part.trim());
  return (channels.length === 3 || channels.length === 4) &&
    channels.slice(0, 3).every(part => /^\d+$/.test(part) && Number(part) <= 255) &&
    (channels.length === 3 || /^(?:0|1|0?\.\d+)$/.test(channels[3]));
}

function buildCoordinate(value) {
  if (!Number.isFinite(value) || Math.abs(value) > 1e7 || value !== snap05(value)) throw Error('Неверная координата.');
  return value;
}

function buildRecord(value) {
  if (!value || Array.isArray(value) || typeof value !== 'object') throw Error('Ожидалось описание объекта.');
  return value;
}

function buildIds(value) {
  if (value == null) return [];
  if (!Array.isArray(value) || value.length > BUILD_OBJECT_LIMIT || value.some(n => !Number.isSafeInteger(n) || n < 0)) throw Error('Неверные номера групп.');
  return [...new Set(value)];
}

function buildString(value, maxLength = 20000) {
  if (value == null) return null;
  if (typeof value !== 'string' || value.length > maxLength) throw Error('Неверное текстовое свойство.');
  return value;
}

function buildPosition(value) {
  if (value == null) return null;
  return { gx: buildCoordinate(value.gx), gy: buildCoordinate(value.gy) };
}

function readBuildObject(value, kind, budget, depth = 0) {
  if (++budget.count > BUILD_OBJECT_LIMIT || depth > 12) throw Error('Слишком много объектов или вложенных шаблонов.');
  const raw = buildRecord(value);
  const object = { groups: buildIds(raw.groups) };
  for (const prop of ['color', 'strokeColor', 'labelColor', 'labelStrokeColor']) {
    const color = buildString(raw[prop], 24);
    if (color && !buildColor(color)) throw Error('Недопустимый цвет.');
    if (color) object[prop] = color;
  }
  for (const prop of ['name', 'oid', 'textId']) {
    if (raw[prop] != null) object[prop] = buildString(raw[prop], 300);
  }
  if (kind === 'segments') {
    for (const prop of ['ax', 'ay', 'bx', 'by']) object[prop] = buildCoordinate(raw[prop]);
    if (object.ax === object.bx && object.ay === object.by) throw Error('У отрезка совпадают концы.');
    for (const prop of ['isWire', 'arrowA', 'arrowB', 'speedInf', 'autoSplitAtWire']) object[prop] = raw[prop] === true;
    object.attachToTarget = raw.attachToTarget !== false;
    if (object.isWire) {
      object.layer = raw.layer == null ? 1 : raw.layer;
      if (!Number.isSafeInteger(object.layer) || object.layer < 1) throw Error('Недопустимый слой стрелки.');
      object.showWireLayers = raw.showWireLayers === true;
      object.showWireSpeeds = raw.showWireSpeeds === true;
    }
    return object;
  }
  Object.assign(object, buildPosition(raw));
  if (raw.fontSize != null) {
    if (typeof raw.fontSize !== 'number' || !Number.isFinite(raw.fontSize) || raw.fontSize < 0 || raw.fontSize > 500) throw Error('Недопустимый размер текста.');
    object.fontSize = raw.fontSize;
  }
  if (kind === 'points') {
    if (Number.isFinite(raw.rotation)) object.rotation = raw.rotation % 360;
    object.label = buildString(raw.label) ?? '';
    object.noDot = raw.noDot === true;
    object.textDir = ['up', 'down', 'left', 'right'].includes(raw.textDir) ? raw.textDir : 'up';
    object.labelGroups = buildIds(raw.labelGroups);
    return object;
  }
  if (!Object.hasOwn(DECO_NAMES, raw.type)) throw Error('Неизвестный тип блока.');
  object.type = raw.type;
  if (object.type === 'wire') {
    object.ignoreAdjacentSignals = raw.ignoreAdjacentSignals === true;
    object.showWireLayers = raw.showWireLayers === true;
    object.showWireSpeeds = raw.showWireSpeeds === true;
  }
  if (Number.isFinite(raw.rotation) && !TRIGGER_TYPES.includes(raw.type)) object.rotation = raw.rotation % 360;
  object.text = buildString(raw.text);
  object.align = raw.align === 'left' ? 'left' : 'center';
  if (object.type === 'inverter') {
    object.temporaryInversion = raw.temporaryInversion === true;
    object.invertOtherInverters = raw.invertOtherInverters === true;
  }
  if (object.type === 'memory') {
    object.memoryCharge = Number.isSafeInteger(raw.memoryCharge) && raw.memoryCharge >= 0 ? raw.memoryCharge : 0;
    object.memoryBaseCharge = Number.isSafeInteger(raw.memoryBaseCharge) && raw.memoryBaseCharge >= 0 ? raw.memoryBaseCharge : 0;
    object.memoryNoOutput = raw.memoryNoOutput === true;
    object.memoryLimit = raw.memoryLimit == null ? null : normalizeMemoryLimit(raw.memoryLimit);
    object.memoryPassOverflow = raw.memoryPassOverflow !== false;
  }
  if (object.type === 'piston') object.pistonExtended = raw.pistonExtended === true;
  if (object.type === 'command') {
    object.code = buildString(raw.code, 200000) ?? '';
    object.commandSafe = raw.commandSafe === true;
  }
  if (object.type === 'installer') {
    object.tg = buildPosition(raw.tg);
    object.item = readBuildItem(raw.item, budget, depth);
  }
  if (object.type === 'group') {
    object.g1 = buildPosition(raw.g1);
    object.g2 = buildPosition(raw.g2);
    const options = raw.gopt || {};
    object.gopt = { next: options.next === true, parentOn: options.parentOn === true,
      parent: options.parent == null ? null : buildIds([options.parent])[0], subs: buildIds(options.subs) };
    if (raw.targets != null) {
      if (!Array.isArray(raw.targets) || raw.targets.length > BUILD_OBJECT_LIMIT) throw Error('Недопустимый список объектов группы.');
      object.targets = raw.targets.filter(id => id != null).map(id => buildString(id, 300));
    }
  }
  return object;
}

function readBuildItem(value, budget, depth) {
  if (value == null) return null;
  const raw = buildRecord(value);
  if (raw.kind === 'point') return { kind: 'point', text: buildString(raw.text), connect: raw.connect === true, groups: buildIds(raw.groups) };
  if (raw.kind === 'deco' && Object.hasOwn(DECO_NAMES, raw.type)) {
    return { kind: 'deco', type: raw.type, text: buildString(raw.text), groups: buildIds(raw.groups) };
  }
  if (raw.kind !== 'custom') throw Error('Неизвестный предмет установщика.');
  const tpl = buildRecord(raw.tpl);
  const item = { kind: 'custom', tpl: { name: buildString(tpl.name, 300) } };
  for (const kind of Object.values(BUILD_RECORDS)) {
    if (!Array.isArray(tpl[kind]) || tpl[kind].length > BUILD_OBJECT_LIMIT) throw Error('Неверный шаблон установщика.');
    item.tpl[kind] = tpl[kind].map(object => readBuildObject(object, kind, budget, depth + 1));
  }
  return item;
}

function readConstruction(source) {
  if (source.length > BUILD_CODE_LIMIT) throw Error('Код постройки слишком большой.');
  const result = { points: [], segments: [], decorations: [], groups: [] }, budget = { count: 0 };
  let header = false, groupRecord = false, legacyJournalCount = 0;
  source.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line || line.startsWith('//')) return;
    if (!header) {
      if (line !== BUILD_HEADER) throw Error('В начале кода ожидается «' + BUILD_HEADER + '».');
      header = true;
      return;
    }
    const position = line.indexOf(' ');
    const command = line.slice(0, position);
    try {
      if (position < 1) throw Error('Отсутствуют данные команды.');
      const data = JSON.parse(line.slice(position + 1));
      if (command === 'журнал') {
        // Старые файлы обмена могли включать журнал; он не относится к данным постройки.
        if (++legacyJournalCount > 1000 || typeof data !== 'string') throw Error('Неверная запись журнала.');
        return;
      }
      if (command === 'группы' && !groupRecord) {
        groupRecord = true;
        if (!Array.isArray(data) || data.length > BUILD_OBJECT_LIMIT) throw Error('Неверный список групп.');
        result.groups = data.map(pair => {
          if (!Array.isArray(pair) || pair.length !== 2 || pair[0] == null) throw Error('Неверная группа.');
          return [buildIds([pair[0]])[0], pair[1] == null ? null : buildIds([pair[1]])[0]];
        });
        return;
      }
      if (!Object.hasOwn(BUILD_RECORDS, command)) throw Error('Неизвестная команда «' + command + '».');
      const kind = BUILD_RECORDS[command];
      result[kind].push(readBuildObject(data, kind, budget));
    } catch (error) {
      throw Error('Строка ' + (index + 1) + '. ' + error.message);
    }
  });
  if (!header || !budget.count) throw Error('В коде нет объектов для размещения.');
  if (new Map(result.groups).size !== result.groups.length) throw Error('Номера групп повторяются.');
  return result;
}

function makeConstructionCode(area = null) {
  const snapshot = [
    ['точка', [...points.values()].filter(p => !area || isInRect(p.gx, p.gy, area))],
    ['отрезок', segments.filter(s => !s._detachedSignalRuntime && (!area || segSel(s, area)))],
    ['объект', [...decorations.values()].filter(d => !area || isInRect(d.gx, d.gy, area))]
  ];
  if (!snapshot.some(([, objects]) => objects.length)) throw Error('Нет объектов для экспорта.');
  const rows = [BUILD_HEADER, 'группы ' + JSON.stringify(regSnap())];
  for (const [command, objects] of snapshot) {
    for (const object of objects) rows.push(command + ' ' + JSON.stringify(cmdState(object)));
  }
  const code = rows.join('\n') + '\n';
  if (code.length > BUILD_CODE_LIMIT) throw Error('Код слишком большой. Экспортируйте выделенную часть поля.');
  return code;
}

function addConstructionGroups(groups) {
  const registry = new Map(regSnap());
  for (const [id, parent] of groups) {
    if (registry.has(id) && registry.get(id) !== parent) throw Error('Группа #' + id + ' уже есть с другой родительской группой.');
    registry.set(id, parent);
  }
  for (const id of registry.keys()) {
    const visited = new Set([id]);
    for (let parent = registry.get(id); parent != null; parent = registry.get(parent)) {
      if (!registry.has(parent) || visited.has(parent)) throw Error('В коде есть неверные связи между группами.');
      visited.add(parent);
    }
  }
  return [...registry];
}

function pasteConstruction(source, dx, dy) {
  const groups = addConstructionGroups(source.groups);
  const ids = new Map();
  function translatedId(id) {
    if (!ids.has(id)) ids.set(id, newUid());
    return ids.get(id);
  }
  function offsetObject(item) {
    const result = { ...item };
    if (item.ax != null) {
      Object.assign(result, { ax: buildCoordinate(item.ax + dx), ay: buildCoordinate(item.ay + dy),
        bx: buildCoordinate(item.bx + dx), by: buildCoordinate(item.by + dy) });
    } else {
      result.gx = buildCoordinate(item.gx + dx);
      result.gy = buildCoordinate(item.gy + dy);
    }
    for (const prop of ['tg', 'g1', 'g2']) {
      if (item[prop]) result[prop] = { gx: buildCoordinate(item[prop].gx + dx), gy: buildCoordinate(item[prop].gy + dy) };
    }
    if (item.oid) result.oid = translatedId(item.oid);
    if (item.textId) result.textId = translatedId(item.textId);
    if (item.targets) result.targets = item.targets.map(translatedId);
    if (item.type === 'group' || item.type === 'command' || item.type === 'installer') result._was = true;
    return result;
  }
  const placed = Object.fromEntries(Object.values(BUILD_RECORDS).map(kind => [kind, source[kind].map(offsetObject)]));
  for (const [kind, map] of [['points', points], ['decorations', decorations]]) {
    const cells = new Set(map.keys());
    for (const object of placed[kind]) {
      const cell = key(object.gx, object.gy);
      if (cells.has(cell)) throw Error('Клетка ' + object.gx + ';' + object.gy + ' занята. Выберите другое место.');
      cells.add(cell);
    }
  }
  const lineKey = line => {
    const ends = [key(line.ax, line.ay), key(line.bx, line.by)];
    if (!line.isWire) ends.sort();
    return (line.isWire ? 'wire:' : 'line:') + ends.join(':');
  };
  const existingLines = new Set(segments.map(lineKey));
  for (const line of placed.segments) {
    const id = lineKey(line);
    if (existingLines.has(id)) throw Error('Один из отрезков уже есть. Выберите другое место.');
    existingLines.add(id);
  }
  const before = cmdCapture(cmdBoard());
  regRestore(groups);
  placed.points.forEach(object => points.set(key(object.gx, object.gy), object));
  placed.decorations.forEach(object => { if (object.type === 'memory') object._memoryBornAt = performance.now(); decorations.set(key(object.gx, object.gy), object); });
  segments.push(...placed.segments);
  placed.decorations.forEach(object => { if (object.type === 'wire' || object.type === 'inverter' || object.type === 'memory') splitAutoWiresAtBlock(object); });
  sanitizeGroups();
  const after = cmdCapture(cmdBoard()), previousLast = lastPlaced;
  const first = placed.points[0] || placed.decorations[0] || placed.segments[0];
  const target = objCenter(first);
  const latest = { kind: 'custom', ...target };
  lastPlaced = latest;
  pushHistory({ type: 'IMPORT_BUILD', target, ops: [
    { u() { cmdRestore(before); lastPlaced = previousLast; }, d() { cmdRestore(after); lastPlaced = latest; } }
  ] });
  render();
}

function placeConstruction(cx, cy) {
  if (fieldAction?.kind !== 'construction') return false;
  const world = screenToWorld(cx, cy), cell = worldToGrid(world.wx, world.wy);
  if (!fieldAction.cell || fieldAction.cell.gx !== cell.gx || fieldAction.cell.gy !== cell.gy) {
    fieldAction.cell = cell;
    fieldAction.ready = false;
    $('constructionInstall').disabled = true;
    $('fieldActionBar').querySelector('span').textContent = '1/2 · Нажмите ещё раз на клетку (' + cell.gx + '; ' + cell.gy + ')';
    render();
    drawPlaceMarker(cell.gx, cell.gy, '1/2');
    return true;
  }
  fieldAction.ready = true;
  $('constructionInstall').disabled = false;
  $('fieldActionHint').textContent = '2/2 · Нажмите «Установить»';
  render();
  return true;
}
$('constructionInstall').addEventListener('click', () => {
  if (fieldAction?.kind !== 'construction' || !fieldAction.ready) return;
  const { data, anchor, cell } = fieldAction;
  try {
    pasteConstruction(data, cell.gx - anchor.gx, cell.gy - anchor.gy);
    clearFieldAction();
  } catch (error) {
    showInfo('Не удалось разместить постройку', error.message);
  }
});

function buildAnchor(data) {
  const entries = [...data.points, ...data.decorations, ...data.segments.flatMap(
    line => [{ gx: line.ax, gy: line.ay }, { gx: line.bx, gy: line.by }]
  )];
  const grid = data.decorations.some(object => CELL_TYPES.includes(object.type)) ? Math.floor : value => value;
  return { gx: grid(Math.min(...entries.map(item => item.gx))), gy: grid(Math.min(...entries.map(item => item.gy))) };
}

function reportBuildStatus(message, bad = false) {
  $('importTextStatus').textContent = message;
  $('importTextStatus').classList.toggle('error', bad);
}

function showConstructionCode(area) {
  try {
    $('importText').value = makeConstructionCode(area);
    reportBuildStatus('Код готов. Скопируйте его или скачайте TXT.');
  } catch (error) { reportBuildStatus(error.message, true); }
}

let constructionSelection = null;
$('btnImport').addEventListener('click', () => {
  constructionSelection = getSelectionRect();
  $('constructionExportSelection').disabled = !constructionSelection;
  $('exportModal').classList.add('show');
  if (points.size || segments.length || decorations.size) showConstructionCode(constructionSelection);
  else reportBuildStatus('Вставьте полученный код или откройте файл TXT.');
  $('importText').focus();
});
$('exportExit').addEventListener('click', () => $('exportModal').classList.remove('show'));
$('constructionExport').addEventListener('click', () => showConstructionCode(null));
$('constructionExportSelection').addEventListener('click', () => showConstructionCode(constructionSelection));
$('constructionCopy').addEventListener('click', async () => {
  const input = $('importText');
  if (!input.value.trim()) return;
  try {
    await navigator.clipboard.writeText(input.value);
    reportBuildStatus('Код скопирован.');
  } catch (_) {
    input.focus(); input.select();
    reportBuildStatus('Код выделен. Скопируйте его с клавиатуры.');
  }
});
$('constructionDownload').addEventListener('click', () => {
  if ($('importText').value.trim()) downloadEditorFile('redactor-build.txt', $('importText').value);
});

function beginConstructionImport(atOriginalLocation) {
  try {
    const data = readConstruction($('importText').value);
    if (atOriginalLocation) pasteConstruction(data, 0, 0);
    else beginFieldAction({ kind: 'construction', data, anchor: buildAnchor(data) }, 'Укажите левый верхний угол постройки');
    $('exportModal').classList.remove('show');
  } catch (error) { reportBuildStatus(error.message, true); }
}
$('importTextPlace').addEventListener('click', () => beginConstructionImport(false));
$('importTextOriginal').addEventListener('click', () => beginConstructionImport(true));
$('importTextFile').addEventListener('change', async event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const before = $('importText').value;
  try {
    if (file.size > BUILD_CODE_LIMIT * 4) throw Error('Файл слишком большой.');
    const text = await file.text();
    if (!$('exportModal').classList.contains('show') || $('importText').value !== before) return;
    if (text.length > BUILD_CODE_LIMIT) throw Error('Файл слишком большой.');
    $('importText').value = text;
    reportBuildStatus('Файл открыт.');
  } catch (error) { reportBuildStatus(error.message || 'Не удалось прочитать файл.', true); }
});
