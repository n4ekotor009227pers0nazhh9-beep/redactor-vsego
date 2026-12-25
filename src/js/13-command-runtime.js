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
function cmdSetText(c, text, size) {
  var k = key(c.gx, c.gy), pt = points.get(k), dec = decorations.get(k);
  if (pt) { pt.label = text; if (size) pt.fontSize = size; return true; }
  if (dec && dec.type === 'text') { dec.text = text; if (size) dec.fontSize = size; return true; }
  var n = newDeco('text', c.gx, c.gy);
  n.text = text; if (size) n.fontSize = size;
  decorations.set(k, n);
  return true;
}

const CMD_TRANSIENT = new Set(['_tx', '_pt', '_on', '_off', '_was', '_runs', '_outputOn', '_signalKey', '_tempUntil', '_tempWasInput', '_tempExpired', '_lastTempInputAt', '_tempDirectInputOn', '_disabledByInverter', '_signalBornAt', '_signalRouteKey', '_memoryKey', '_memoryBornAt', '_memorySeen', '_memoryCredits', '_memoryRuns', '_memoryPendingSends', '_memoryNextSendAt', '_memoryGlowUntil', '_memoryRouteIndex', '_memoryRunSerial', 'active', 'full', 'lit', 'pk', 'isActive', 'pulse', '_pistonAnimAt', '_pistonAnimFrom', '_pistonMoveAt', '_pistonMoveDx', '_pistonMoveDy', '_pistonMoveAx', '_pistonMoveAy', '_pistonMoveBx', '_pistonMoveBy', '_pistonKey', '_pistonBornAt', '_pistonMovedAt', '_pistonSeen', '_pistonQueue', '_signalPulseSerial', '_signalPulseAt', '_buttonRuns']);
const CMD_COLLECTIONS = ['p', 's', 'd'];
let commandRunning = false;
let commandGhosts = [];

function cmdBoard() {
  return { p: points, s: segments, d: decorations, groups: groupReg, view, previews: previewSet };
}

function cmdUseBoard(boardState) {
  points = boardState.p;
  segments = boardState.s;
  decorations = boardState.d;
  groupReg = boardState.groups;
  view = boardState.view;
  previewSet = boardState.previews;
}

function cmdState(object) {
  return safeClone(Object.fromEntries(Object.entries(object).filter(([name]) => !CMD_TRANSIENT.has(name))));
}

function cmdCapture(state, originals = new Map()) {
  const snapshot = { groups: Array.from(state.groups, ([id, group]) => [id, group.parent ?? null]).sort((a, b) => a[0] - b[0]), view: { ...state.view } };
  for (const kind of CMD_COLLECTIONS) {
    snapshot[kind] = Array.from(state[kind].values(), item => ({ ref: originals.get(item) || item, data: cmdState(item) }));
  }
  return snapshot;
}

function cmdSignature(snapshot) {
  return JSON.stringify([snapshot.groups, snapshot.view, ...CMD_COLLECTIONS.map(kind => snapshot[kind].map(item => item.data))]);
}

function cmdRestore(snapshot) {
  const materialize = ({ ref, data }) => {
    if (JSON.stringify(cmdState(ref)) === JSON.stringify(data)) return ref;
    for (const prop of Object.keys(ref)) if (!CMD_TRANSIENT.has(prop) && !Object.hasOwn(data, prop)) delete ref[prop];
    return Object.assign(ref, safeClone(data));
  };
  points = new Map(snapshot.p.map(item => [key(item.data.gx, item.data.gy), materialize(item)]));
  segments = snapshot.s.map(materialize);
  decorations = new Map(snapshot.d.map(item => [key(item.data.gx, item.data.gy), materialize(item)]));
  regRestore(snapshot.groups);
  Object.assign(view, snapshot.view);
  sanitizeGroups();
  applyView();
}

function cmdDiff(before, after) {
  const result = { created: 0, modified: 0, deleted: 0, ghosts: [] };
  for (const kind of CMD_COLLECTIONS) {
    const prior = new Map(before[kind].map(({ ref, data }) => [ref, data]));
    for (const { ref, data } of after[kind]) {
      if (!prior.has(ref)) { result.created++; result.ghosts.push({ data, kind, color: '#087f5b' }); }
      else if (JSON.stringify(prior.get(ref)) !== JSON.stringify(data)) { result.modified++; result.ghosts.push({ data, kind, color: '#1565c0' }); }
      prior.delete(ref);
    }
    for (const data of prior.values()) { result.deleted++; result.ghosts.push({ data, kind, color: '#c92a2a' }); }
  }
  return result;
}

function cmdCoord(value, ctx) {
  if (typeof value === 'object' && value?.gx != null) return { gx: value.gx, gy: value.gy };
  if (value === 'здесь') return { gx: ctx.block.gx, gy: ctx.block.gy };
  if (value?.startsWith?.('~')) {
    const offset = cmdParseCoord(value.slice(1));
    return { gx: ctx.block.gx + offset.gx, gy: ctx.block.gy + offset.gy };
  }
  if (value?.startsWith?.('$')) {
    const variable = cmdVariable(value.slice(1), ctx);
    if (variable?.gx != null) return cmdCoord(variable, ctx);
  }
  throw Error('ожидалась координата.');
}

function cmdVariable(name, ctx) {
  if (!ctx.vars.has(name)) throw Error('переменная «' + name + '» не задана.');
  return ctx.vars.get(name);
}

function cmdParamValue(value, ctx) {
  const match = typeof value === 'string' && value.match(/^\$([\p{L}_][\p{L}\p{N}_]*)$/u);
  return match ? cmdVariable(match[1], ctx) : value;
}

function cmdColorParam(value, ctx) {
  const resolved = cmdParamValue(value, ctx);
  if (resolved != null) {
    if (typeof resolved !== 'string') throw Error('цвет из переменной должен быть строкой.');
    cmdCheckColor(resolved);
  }
  return resolved;
}

function cmdValue(expression, ctx) {
  if (expression.variable) return cmdVariable(expression.variable, ctx);
  if (expression.coordinate) return cmdCoord(expression.coordinate, ctx);
  if (!expression.operator) return expression.value;
  const a = cmdValue(expression.left, ctx), b = cmdValue(expression.right, ctx);
  if (expression.operator === '+' && (typeof a === 'string' || typeof b === 'string')) return cmdDisplay(a) + cmdDisplay(b);
  if (!Number.isFinite(a) || !Number.isFinite(b)) throw Error('для арифметики нужны числа.');
  const result = { '+': () => a + b, '-': () => a - b, '*': () => a * b, '/': () => a / b }[expression.operator]();
  if (!Number.isFinite(result)) throw Error('арифметическая операция не дала конечного числа.');
  return result;
}

function cmdDisplay(value) {
  if (Array.isArray(value)) return String(value.length);
  if (value?.gx != null) return value.gx + ';' + value.gy;
  if (value?.kind === 'range') {
    const r = value.range;
    return r.x1 + ';' + r.y1 + '...' + r.x2 + ';' + r.y2;
  }
  return String(value);
}

function cmdInterpolate(text, ctx) {
  const expanded = text.replace(/\{(\$?[\p{L}_][\p{L}\p{N}_]*)\}/gu, (match, name) => {
    const key = name.replace(/^\$/, '');
    return ctx.vars.has(key) ? cmdDisplay(ctx.vars.get(key)) : match;
  });
  return expanded.replace(/\$([\p{L}_][\p{L}\p{N}_]*)/gu, (match, name) =>
    ctx.vars.has(name) ? cmdDisplay(ctx.vars.get(name)) : match);
}

function cmdItems(selector, ctx) {
  if (!selector) return [];
  if (selector.kind === 'intersection') {
    const lists = selector.filters.map(filter => cmdItems(filter, ctx));
    return lists[0].filter(item => lists.slice(1).every(list => list.some(other => other.obj === item.obj)))
      .map(item => ({ ...item, asLabel: lists.some(list => list.some(other => other.obj === item.obj && other.asLabel)) }));
  }
  let sel = selector;
  if (sel.kind === 'dynamic') {
    const value = sel.address.startsWith('$') ? cmdVariable(sel.address.slice(1), ctx) : cmdCoord(sel.address, ctx);
    if (Array.isArray(value)) {
      const current = new Set(cmdItems({ kind: 'all' }, ctx).map(item => item.obj));
      return value.filter(item => current.has(item.obj));
    }
    sel = value?.kind === 'range' ? value : { kind: 'coord', coord: cmdCoord(value, ctx) };
  }
  if (sel.kind === 'выделение') {
    if (!ctx.selection) return [];
    sel = { kind: 'range', range: ctx.selection };
  }
  const items = [];
  const inRange = (x, y) => isInRect(x, y, sel.range);
  const center = sel.kind === 'near' ? cmdCoord(sel.center, ctx) : null;
  const near = (x, y) => Math.hypot(x - center.gx, y - center.gy) <= sel.distance;
  function collect(kind, obj) {
    const line = kind === 'segment';
    const match = (fn) => line ? fn(obj.ax, obj.ay) || fn(obj.bx, obj.by) : fn(obj.gx, obj.gy);
    let include;
    switch (sel.kind) {
      case 'coord': include = match((x, y) => x === sel.coord.gx && y === sel.coord.gy); break;
      case 'range': include = line ? segSel(obj, sel.range) : inRange(obj.gx, obj.gy); break;
      case 'group': include = (obj.groups || []).includes(sel.group); break;
      case 'near':
        if (line) {
          const dx = obj.bx - obj.ax, dy = obj.by - obj.ay;
          const t = clamp(((center.gx - obj.ax) * dx + (center.gy - obj.ay) * dy) / (dx * dx + dy * dy || 1), 0, 1);
          include = near(obj.ax + t * dx, obj.ay + t * dy);
        } else include = near(obj.gx, obj.gy);
        break;
      case 'type': {
        const type = line ? (obj.isWire ? 'wire' : 'segment') : obj.type || (obj.noDot ? 'text' : 'point');
        include = sel.type === type || sel.type === 'text' && kind === 'point' && !!obj.label;
        break;
      }
      case 'name': include = obj.name === cmdInterpolate(sel.name, ctx); break;
      case 'последнее': include = obj === ctx.last; break;
      case 'all': include = true; break;
    }
    if (include) items.push({ kind, obj, asLabel: kind === 'point' && sel.kind === 'type' && sel.type === 'text' });
  }
  if (sel.kind === 'coord') {
    const id = key(sel.coord.gx, sel.coord.gy);
    if (points.has(id)) collect('point', points.get(id));
    if (decorations.has(id)) collect('deco', decorations.get(id));
  } else {
    points.forEach(obj => collect('point', obj));
    decorations.forEach(obj => collect('deco', obj));
  }
  segments.forEach(obj => collect('segment', obj));
  return items;
}

function cmdRestrict(items, area, ctx) {
  if (!area) return items;
  const inside = new Set(cmdItems(area, ctx).map(({ obj }) => obj));
  return items.filter(({ obj }) => inside.has(obj));
}

function cmdRemove(items, removeWires = true) {
  const removedSegments = new Set(), removedNodes = new Set();
  for (const { kind, obj } of items) {
    if (kind === 'segment') removedSegments.add(obj);
    else {
      const cell = key(obj.gx, obj.gy);
      (kind === 'point' ? points : decorations).delete(cell);
      if (removeWires && kind === 'deco' && isWireEndpointType(obj.type)) removedNodes.add(cell);
    }
  }
  if (removedSegments.size || removedNodes.size) segments = segments.filter(segment =>
    !removedSegments.has(segment) && (!segment.isWire || !removedNodes.has(key(segment.ax, segment.ay)) && !removedNodes.has(key(segment.bx, segment.by)))
  );
}

function cmdTransform(items, origin, transform, copy, ctx) {
  const translated = items.map(({ kind, obj }) => {
    const line = kind === 'segment';
    const from = line ? { gx: obj.ax, gy: obj.ay } : obj;
    const dest = transform(from.gx - origin.gx, from.gy - origin.gy);
    const dx = dest.gx - from.gx, dy = dest.gy - from.gy;
    const clone = (kind === 'point' ? cmdClonePoint : kind === 'deco' ? cmdCloneDeco : cmdCloneSegment)(obj, dx, dy);
    if (obj.name) clone.name = obj.name;
    if (copy) { delete clone.oid; delete clone.textId; }
    if (line) {
      const end = transform(obj.bx - origin.gx, obj.by - origin.gy);
      clone.bx = end.gx; clone.by = end.gy;
    }
    return { kind, obj, clone };
  });
  {
    const moving = new Set(items.map(item => item.obj));
    const destinations = { point: new Set(), deco: new Set() };
    const nodes = new Map(), dots = new Map(), movedLines = new Map();
    for (const { kind, obj, clone } of translated) {
      if (kind === 'segment') { movedLines.set(obj, clone); continue; }
      const cell = key(clone.gx, clone.gy);
      const occupant = (kind === 'point' ? points : decorations).get(cell);
      if (destinations[kind].has(cell) || !copy && occupant && !moving.has(occupant)) throw Error('Клетка ' + clone.gx + ';' + clone.gy + ' занята.');
      destinations[kind].add(cell);
      if (kind === 'deco' && isNode(obj.type)) nodes.set(key(obj.gx, obj.gy), clone);
      if (kind === 'point' && !obj.noDot) dots.set(key(obj.gx, obj.gy), clone);
    }
    if (copy) return cmdTransformCopy(translated, ctx);
    const signatures = new Map(), changed = [];
    for (const line of segments) {
      const locations = line.isWire ? nodes : dots;
      const direct = movedLines.get(line);
      const a = locations.get(key(line.ax, line.ay)), b = locations.get(key(line.bx, line.by));
      const next = direct || { ax: a?.gx ?? line.ax, ay: a?.gy ?? line.ay, bx: b?.gx ?? line.bx, by: b?.gy ?? line.by };
      const from = key(next.ax, next.ay), to = key(next.bx, next.by);
      if ((direct || a || b) && from === to) throw Error('При перемещении концы отрезка совпадут.');
      const ends = line.isWire ? [from, to] : [from, to].sort();
      const id = (line.isWire ? 'wire:' : 'line:') + ends.join(':');
      const moved = !!(direct || a || b);
      if (signatures.has(id) && (moved || signatures.get(id))) throw Error('В этом месте уже есть такой отрезок.');
      signatures.set(id, moved);
      if (!direct && (a || b)) changed.push({ line, next });
    }
    cmdCountObjects(ctx, changed.length);
    changed.forEach(change => Object.assign(change.line, change.next));
    cmdRemove(items, false);
  }
  for (const { kind, obj, clone } of translated) {
    let item = clone;
    if (!copy) {
      item = obj;
      if (kind === 'segment') Object.assign(item, { ax: clone.ax, ay: clone.ay, bx: clone.bx, by: clone.by });
      else {
        item.gx = clone.gx; item.gy = clone.gy;
        for (const prop of ['tg', 'g1', 'g2']) if (clone[prop]) item[prop] = clone[prop];
      }
    }
    if (kind === 'segment') {
      if (copy) segments = segments.filter(s => !(s.ax === item.ax && s.ay === item.ay && s.bx === item.bx && s.by === item.by && !!s.isWire === !!item.isWire));
      segments.push(item);
    } else (kind === 'point' ? points : decorations).set(key(item.gx, item.gy), item);
    if (copy) ctx.last = item;
  }
}

function cmdTransformCopy(translated, ctx) {
  const signatures = new Set();
  for (const { kind, clone } of translated) {
    if (kind !== 'segment') continue;
    const ends = [key(clone.ax, clone.ay), key(clone.bx, clone.by)];
    if (!clone.isWire) ends.sort();
    const signature = (clone.isWire ? 'wire:' : 'line:') + ends.join(':');
    if (signatures.has(signature) || segments.some(s => {
      const current = [key(s.ax, s.ay), key(s.bx, s.by)];
      if (!s.isWire) current.sort();
      return (s.isWire ? 'wire:' : 'line:') + current.join(':') === signature;
    })) throw Error('Такой отрезок уже существует.');
    signatures.add(signature);
  }
  for (const { kind, clone } of translated) {
    if (kind === 'segment') segments.push(clone);
    else (kind === 'point' ? points : decorations).set(key(clone.gx, clone.gy), clone);
    ctx.last = clone;
  }
  translated.forEach(({ kind, clone }) => { if (kind === 'decoration' && (clone.type === 'wire' || clone.type === 'inverter' || clone.type === 'memory')) splitAutoWiresAtBlock(clone); });
}

function cmdOrigin(selector, items, ctx) {
  if (selector.kind === 'coord') return selector.coord;
  if (selector.kind === 'dynamic' && !selector.address.startsWith('$')) return cmdCoord(selector.address, ctx);
  const bounds = selector.kind === 'range' ? selector.range : selector.kind === 'выделение' && ctx.selection ? ctx.selection : cmdBoxForItems(items);
  return { gx: bounds.x1, gy: bounds.y1 };
}

function cmdPlace(type, coord, params, ctx) {
  const { gx, gy } = coord;
  const collection = type === 'point' ? points : decorations;
  const occupied = collection.has(key(gx, gy));
  const over = cmdParamValue(params.поверх, ctx);
  if (occupied && ['false', 'нет', false].includes(over)) return;
  if (occupied && !['true', 'да', true].includes(over)) {
    throw Error('Координата ' + gx + ';' + gy + ' уже занята объектом того же типа. Используйте поверх=true или замените объект явно.');
  }
  const item = type === 'point'
    ? { gx, gy, label: '1', fontSize: textBaseFont, color: '#000', strokeColor: null, labelColor: '#fff', labelStrokeColor: '#000', textDir: defaultTextDir, groups: [] }
    : newDeco(type, gx, gy);
  if (params.текст != null) {
    const value = cmdParamValue(params.текст, ctx);
    item[type === 'point' ? 'label' : 'text'] = cmdInterpolate(typeof value === 'string' ? value : cmdDisplay(value), ctx);
  }
  const size = cmdParamValue(params.размер, ctx);
  if (size != null && size !== '') item.fontSize = +size;
  const fill = cmdColorParam(params.заливка ?? params.цвет, ctx);
  if (fill) item.color = fill;
  const stroke = cmdColorParam(params.контур, ctx);
  if (stroke) item.strokeColor = stroke;
  if (params.имя) item.name = cmdInterpolate(params.имя, ctx);
  const align = cmdParamValue(params.выравнивание, ctx);
  if (type === 'text' && align) item.align = align === 'слева' ? 'left' : 'center';
  collection.set(key(gx, gy), item);
  if (type === 'wire' || type === 'inverter' || type === 'memory') splitAutoWiresAtBlock(item);
  ctx.last = item;
}

function cmdEmit(ctx, c, cls, text) {
  ctx.out.push({ line: c.line, cls, text });
}

function cmdCondition(c, ctx) {
  if (c.test === 'есть') return cmdRestrict(cmdItems(c.sel, ctx), c.area, ctx).length > 0;
  if (c.test) {
    const coord = cmdCoord(c.coord, ctx);
    if (c.test === 'нажата') {
      const button = decorations.get(key(coord.gx, coord.gy));
      return button?.type === 'button' && !!(button.toggleState || button.pulse);
    }
    const occupied = cmdItems({ kind: 'coord', coord }, ctx).length > 0;
    return c.test === 'занято' ? occupied : !occupied;
  }
  const a = cmdValue(c.left, ctx), b = cmdValue(c.right, ctx);
  const equal = typeof a === typeof b && (a === b || typeof a === 'object' && !Array.isArray(a) && !Array.isArray(b) && cmdDisplay(a) === cmdDisplay(b));
  if (c.operator === '==') return equal;
  if (c.operator === '!=') return !equal;
  if (typeof a !== typeof b || !['number', 'string'].includes(typeof a)) throw Error('для сравнения порядка нужны два числа или две строки.');
  return { '>': () => a > b, '<': () => a < b, '>=': () => a >= b, '<=': () => a <= b }[c.operator]();
}

function cmdApplyOperation(c, ctx) {
  const items = c.sel ? cmdItems(c.sel, ctx) : [];
  const emit = (cls, message) => cmdEmit(ctx, c, cls, message);
  const text = () => cmdInterpolate(c.text, ctx);
  const coord = () => cmdCoord(c.coord, ctx);
  const mutating = ['удалить', 'очистить', 'копировать', 'дублировать', 'переместить', 'заменить', 'цвет', 'заливка', 'контур', 'текст', 'шрифт', 'имя', 'группа', 'слой', 'повернуть', 'масштаб'];
  if (c.sel && !items.length && mutating.includes(c.cmd)) emit('warn', 'Объекты по указанным условиям не найдены. #N — номер группы; для клетки используйте коорд=X;Y.');
  if (mutating.includes(c.cmd)) {
    if (ctx.safe && ['удалить', 'очистить', 'заменить'].includes(c.cmd) && items.some(item => item.obj === ctx.block)) {
      throw Error('безопасный режим запрещает удаление или замену выполняемого блока.');
    }
    if (ctx.safe && items.length > 50) {
      if (!ctx.canConfirm && !ctx.preview) throw Error('для изменения более 50 объектов запустите блок вручную.');
      ctx.confirmCount = Math.max(ctx.confirmCount || 0, items.length);
    }
    cmdCountObjects(ctx, items.length);
  }
  switch (c.cmd) {
    case 'сообщить':
      if (c.mode !== 'окно') emit('msg', text());
      if (c.mode !== 'консоль') ctx.dialogs.push(text());
      break;
    case 'лог': emit('msg', text()); ctx.logs.push(text()); break;
    case 'предупредить': emit('warn', text()); break;
    case 'ошибка': throw Error(text());
    case 'печать':
      if (c.mode === 'окно') ctx.prints.push(text());
      else {
        const level = c.level || 'обычный';
        if (level === 'ошибка') emit('err', text());
        else if (level === 'предупреждение' || level === 'предупредить') emit('warn', text());
        else { emit('msg', text()); if (level === 'лог') ctx.logs.push(text()); }
      }
      break;
    case 'поставить': case 'создать': case 'добавить':
      cmdCountObjects(ctx, 1); cmdPlace(c.type, coord(), c.params, ctx);
      break;
    case 'линия': {
      cmdCountObjects(ctx, 1);
      const a = cmdCoord(c.a, ctx), b = cmdCoord(c.b, ctx), arrow = cmdParamValue(c.params.стрелка, ctx);
      if (samePoint(a, b)) throw Error('У отрезка должны быть разные концы.');
      if (segmentExists(a, b)) { emit('warn', 'Такой отрезок уже есть.'); break; }
      const fill = cmdColorParam(c.params.заливка ?? c.params.цвет, ctx);
      const stroke = cmdColorParam(c.params.контур, ctx);
      const s = { ax: a.gx, ay: a.gy, bx: b.gx, by: b.gy, color: fill || null, strokeColor: stroke || null, arrowA: ['начало', 'обе'].includes(arrow), arrowB: ['конец', 'обе'].includes(arrow), isWire: false, speedInf: false, groups: [] };
      segments.push(s); ctx.last = s;
      break;
    }
    case 'заменить': {
      const locations = new Map();
      for (const { obj } of items) {
        const gx = obj.gx ?? obj.ax, gy = obj.gy ?? obj.ay;
        locations.set(key(gx, gy), { gx, gy });
      }
      cmdCountObjects(ctx, locations.size);
      cmdRemove(items);
      locations.forEach(at => cmdPlace(c.type, at, c.params, ctx));
      break;
    }
    case 'удалить': case 'очистить': cmdRemove(items); break;
    case 'копировать': case 'дублировать': case 'переместить': case 'масштаб': case 'повернуть': {
      if (!items.length) break;
      const origin = cmdOrigin(c.sel, items, ctx);
      let dest = c.dest ? cmdCoord(c.dest.address, ctx) : origin;
      // «смещение=~X;Y» задаёт вектор от начала выбранного объекта/области.
      // Раньше относительный адрес считался от командного блока, из-за чего
      // перемещение выделения зависело от положения самого блока.
      if (c.dest?.relative && String(c.dest.address).startsWith('~')) {
        const offset = cmdParseCoord(String(c.dest.address).slice(1));
        dest = { gx: origin.gx + offset.gx, gy: origin.gy + offset.gy };
      }
      if (c.cmd === 'переместить' && c.sel.kind === 'group') dest = { gx: origin.gx + dest.gx, gy: origin.gy + dest.gy };
      const scale = c.scale || 1, angle = (c.angle || 0) * Math.PI / 180;
      const cos = Math.cos(angle) * scale, sin = Math.sin(angle) * scale;
      const transform = (x, y) => ({ gx: snap05(dest.gx + x * cos - y * sin), gy: snap05(dest.gy + x * sin + y * cos) });
      cmdTransform(items, origin, transform, c.cmd === 'копировать' || c.cmd === 'дублировать', ctx);
      break;
    }
    case 'цвет': case 'заливка': case 'контур':
      for (const { obj, asLabel } of items) {
        if (TRIGGER_TYPES.includes(obj.type)) { emit('warn', 'Технический объект пропущен: ' + (DECO_NAMES[obj.type] || obj.type)); continue; }
        const fill = cmdColorParam(c.params.заливка ?? c.params.цвет, ctx), stroke = cmdColorParam(c.params.контур ?? c.params.обводка, ctx);
        if (fill) obj[asLabel ? 'labelColor' : 'color'] = fill;
        if (stroke) obj[asLabel ? 'labelStrokeColor' : 'strokeColor'] = stroke;
      }
      break;
    case 'текст': {
      const at = coord();
      cmdCountObjects(ctx, 1);
      const existing = points.get(key(at.gx, at.gy)) || decorations.get(key(at.gx, at.gy));
      cmdSetText(at, text(), +(cmdParamValue(c.params.размер, ctx) || 0));
      const label = decorations.get(key(at.gx, at.gy));
      const align = cmdParamValue(c.params.выравнивание, ctx);
      if (!points.has(key(at.gx, at.gy)) && label?.type === 'text' && align) {
        label.align = align === 'слева' ? 'left' : 'center';
      }
      if (!existing || (existing.type && existing.type !== 'text')) ctx.last = decorations.get(key(at.gx, at.gy));
      break;
    }
    case 'шрифт': items.filter(({ obj }) => 'label' in obj || obj.type === 'text').forEach(({ obj }) => { obj.fontSize = +cmdParamValue(c.params.размер, ctx); }); break;
    case 'имя': items.forEach(({ obj }) => { obj.name = text(); }); break;
    case 'слой': {
      for (const kind of ['point', 'deco', 'segment']) {
        const selected = new Set(items.filter(item => item.kind === kind).map(item => item.obj));
        if (!selected.size) continue;
        const collection = kind === 'point' ? points : kind === 'deco' ? decorations : segments;
        const order = Array.from(collection.values());
        const a = order.filter(item => selected.has(item)), b = order.filter(item => !selected.has(item));
        const combined = cmdParamValue(c.direction, ctx) === 'вверх' ? b.concat(a) : a.concat(b);
        if (kind === 'segment') segments = combined;
        else {
          collection.clear();
          combined.forEach(item => collection.set(key(item.gx, item.gy), item));
        }
      }
      break;
    }
    case 'группа':
      if (c.action !== 'убрать' && !groupReg.has(c.group)) groupReg.set(c.group, { parent: null });
      for (const { obj } of items) {
        const list = (obj.groups || []).filter(group => group !== c.group);
        if (c.action === 'добавить') list.push(c.group);
        obj.groups = list;
      }
      break;
    case 'камера': {
      const at = coord();
      view.x = window.innerWidth / 2 - at.gx * CELL * view.k;
      view.y = window.innerHeight / 2 - at.gy * CELL * view.k;
      break;
    }
    case 'масштаб камеры': {
      const center = screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
      view.k = clamp(c.scale, MIN_K, MAX_K);
      view.x = window.innerWidth / 2 - center.wx * view.k;
      view.y = window.innerHeight / 2 - center.wy * view.k;
      break;
    }
    case 'нажать': case 'зажать': case 'отжать': case 'сигнал': {
      const at = coord(), button = decorations.get(key(at.gx, at.gy));
      if (button?.type !== 'button') { emit('warn', 'В этой координате нет кнопки.'); break; }
      cmdCountObjects(ctx, 1);
      if (c.cmd === 'нажать' || c.cmd === 'сигнал') { button.pulse = true; ctx.pulses.add(button); }
      else { button.toggleState = c.cmd === 'зажать'; if (!button.toggleState) { button.pulse = false; ctx.pulses.delete(button); } }
      break;
    }
    case 'найти': {
      const matches = cmdRestrict(items, c.area, ctx);
      ctx.vars.set(c.variable, matches);
      emit('ok', 'Найдено объектов: ' + matches.length + '.');
      break;
    }
    case 'пусть': ctx.vars.set(c.variable, cmdValue(c.expression, ctx)); break;
  }
}

function cmdCountObjects(ctx, count) {
  if (ctx.touched + count > CMD_OBJECT_LIMIT) throw Error('превышен лимит изменений объектов.');
  ctx.touched += count;
}

function* cmdSteps(commands, ctx, depth = 0) {
  if (depth > 40) throw Error('превышена глубина вызовов.');
  for (const c of commands) {
    if (ctx.stop) return;
    if (ctx.until != null && c.line > ctx.until) continue;
    if (decorations.get(key(ctx.block.gx, ctx.block.gy)) !== ctx.block) {
      cmdEmit(ctx, c, 'warn', 'Командный блок удалён, выполнение остановлено.');
      ctx.stop = true;
      return;
    }
    ctx.line = c.line;
    if (++ctx.steps > CMD_LIMIT) throw Error('превышен лимит шагов.');
    if (performance.now() > ctx.deadline) throw Error('превышен лимит времени выполнения.');
    if (c.cmd === 'шаблон') continue;
    if (c.cmd === 'если') yield* cmdSteps(cmdCondition(c, ctx) ? c.body : c.alternate || [], ctx, depth + 1);
    else if (c.cmd === 'повторить') {
      const count = cmdValue(c.expression, ctx);
      if (!Number.isInteger(count) || count < 0 || count > CMD_LIMIT) throw Error('число повторов должно быть целым от 0 до ' + CMD_LIMIT + '.');
      const hadIndex = ctx.vars.has('i'), previous = ctx.vars.get('i');
      for (let i = 1; i <= count && !ctx.stop; i++) {
        ctx.vars.set('i', i);
        yield* cmdSteps(c.body, ctx, depth + 1);
      }
      if (hadIndex) ctx.vars.set('i', previous);
      else ctx.vars.delete('i');
    } else if (c.cmd === 'вызвать') yield* cmdSteps(ctx.templates.get(c.name).body, ctx, depth + 1);
    else if (c.cmd === 'ждать') {
      const seconds = cmdValue(c.expression, ctx);
      if (!Number.isFinite(seconds) || seconds < 0 || ctx.delay + seconds > 30) throw Error('суммарное ожидание должно быть от 0 до 30 секунд.');
      ctx.delay += seconds;
      if (!ctx.preview && seconds) yield seconds * 1000;
    } else cmdApplyOperation(c, ctx);
    if (ctx.safe && decorations.get(key(ctx.block.gx, ctx.block.gy)) !== ctx.block) {
      ctx.aborted = true;
      throw Error('безопасный режим запрещает перезапись выполняемого блока.');
    }
  }
}

function cmdSimulate(program, block, options, complete) {
  const live = cmdBoard(), snapshot = cmdCapture(live), source = cmdSignature(snapshot);
  const originals = new Map(), copies = new Map();
  function clone(item) {
    const duplicate = { ...cmdState(item), pulse: item.pulse };
    copies.set(item, duplicate); originals.set(duplicate, item);
    return duplicate;
  }
  let stage = {
    p: new Map(Array.from(live.p, ([k, v]) => [k, clone(v)])),
    s: live.s.map(clone), d: new Map(Array.from(live.d, ([k, v]) => [k, clone(v)])),
    view: { ...live.view }, groups: cloneReg(live.groups), previews: new Set()
  };
  const ctx = {
    block: copies.get(block), vars: new Map(), last: null, selection: getSelectionRect(),
    templates: program.templates, line: 0, steps: 0, touched: 0, delay: 0, deadline: performance.now() + 35000,
    out: program.warnings.slice(), dialogs: [], prints: [], logs: [], pulses: new Set(), ...options
  };
  const iterator = cmdSteps(program.commands, ctx);
  function advance() {
    const current = cmdBoard();
    let next;
    cmdUseBoard(stage);
    try { next = iterator.next(); }
    catch (error) {
      ctx.failed = true;
      ctx.out.push({ cls: 'err', line: ctx.line, text: error.message });
      next = { done: true };
    } finally { stage = cmdBoard(); cmdUseBoard(current); }
    if (!next.done) {
      if (options.progress) options.progress(ctx.line);
      setTimeout(advance, next.value);
      return;
    }
    const after = cmdCapture(stage, originals);
    if (!options.preview && cmdSignature(cmdCapture(current)) !== source) {
      ctx.failed = true;
      ctx.conflict = true;
      ctx.out.push({ cls: 'err', text: 'Поле изменилось во время ожидания. Запустите блок снова.' });
    }
    complete(ctx, snapshot, after, originals);
  }
  advance();
}
