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
  var tokens = [], quoted = new Set(), cur = '', quote = null, esc = false;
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
      else if (ch === quote) { quoted.add(tokens.length); tokens.push(cur); cur = ''; quote = null; }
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
  tokens.quoted = quoted;
  return tokens;
}
function cmdParseNum(v) {
  if (!/^-?\d+(?:\.\d+)?$/.test(v)) return null;
  const number = Number(v);
  return Number.isFinite(number) ? number : null;
}
function cmdParseCoord(v) {
  // Координаты пишутся как X;Y (канонический вид) или X,Y (короткий вид).
  // Разделитель допускается и в относительных адресах: ~1,0.
  var m = String(v || '').match(/^(-?\d+(?:\.\d+)?)[;,](-?\d+(?:\.\d+)?)$/);
  if (!m || m.slice(1).some(n => !Number.isFinite(Number(n)) || Math.abs(Number(n)) > 1e7)) return null;
  return { gx: snap05(Number(m[1])), gy: snap05(Number(m[2])) };
}
function cmdParseRange(v) {
  var m = String(v || '').match(/^(-?\d+(?:\.\d+)?)[;,](-?\d+(?:\.\d+)?)\.\.\.(-?\d+(?:\.\d+)?)[;,](-?\d+(?:\.\d+)?)$/);
  if (!m || m.slice(1).some(n => !Number.isFinite(Number(n)) || Math.abs(Number(n)) > 1e7)) return null;
  var x1 = snap05(Number(m[1])), y1 = snap05(Number(m[2])), x2 = snap05(Number(m[3])), y2 = snap05(Number(m[4]));
  return { x1: Math.min(x1, x2), y1: Math.min(y1, y2), x2: Math.max(x1, x2), y2: Math.max(y1, y2) };
}
function cmdParseGroup(v) {
  var m = String(v || '').match(/^(?:#|&g)(\d+)$/i);
  return m && Number.isSafeInteger(Number(m[1])) ? Number(m[1]) : null;
}
function cmdSelector(v) {
  var r = cmdParseRange(v), c = cmdParseCoord(v), g = cmdParseGroup(v);
  if (r) return { kind: 'range', range: r };
  if (c) return { kind: 'coord', coord: c };
  if (g != null) return { kind: 'group', group: g };
  return null;
}

const CMD_TYPES = new Map([
  ['точка', 'point'], ['линия', 'segment'], ['текст', 'text'], ['кнопка', 'button'],
  ['звезда', 'star'],
  ['провод', 'wire'], ['инвертор', 'inverter'], ['блок-памяти', 'memory'], ['память', 'memory'], ['команда', 'command'], ['командный-блок', 'command'],
  ['группа', 'group'], ['установщик', 'installer']
]);

// Единый публичный реестр языка. Парсер сохраняет короткие формы для
// совместимости, а редактор, подсказки и документация используют эти записи
// как источник названий, параметров и примеров.
const CMD_REGISTRY = [
  { name: 'создать', aliases: ['поставить', 'добавить'], category: 'create', target: 'тип + коорд', params: ['текст', 'размер', 'цвет', 'заливка', 'контур', 'имя', 'поверх', 'выравнивание'], example: 'создать квадрат коорд=11;1 цвет=#64c864' },
  { name: 'линия', aliases: [], category: 'create', target: 'начало + конец', params: ['стрелка', 'цвет', 'заливка', 'контур'], example: 'линия начало=0;0 конец=5;0 стрелка=конец' },
  { name: 'копировать', aliases: ['дублировать'], category: 'create', target: 'объект или выбор', params: ['в', 'смещение'], example: 'копировать выделение в=5;7' },
  { name: 'удалить', aliases: ['очистить'], category: 'remove', target: 'объект или область', params: [], example: 'удалить область=0;0...5;3' },
  { name: 'сообщить', aliases: [], category: 'output', target: 'текст', params: ['режим', 'уровень'], example: 'сообщить текст="Готово" режим=окно' },
  { name: 'печать', aliases: ['лог', 'предупредить', 'ошибка'], category: 'output', target: 'текст', params: ['режим', 'уровень'], example: 'печать текст="Проверка" уровень=предупреждение' },
  { name: 'отобразить', aliases: [], category: 'style', target: 'объект или выбор', params: ['видимость', 'подпись', 'режим'], example: 'отобразить выделение видимость=true' },
  { name: 'изменить', aliases: [], category: 'style', target: 'объект или выбор', params: ['тип', 'свойство', 'значение'], example: 'изменить #7 тип=круг' },
  { name: 'имя', aliases: [], category: 'style', target: 'объект или выбор', params: ['значение'], example: 'имя #7 значение="Дверь"' },
  { name: 'окрасить', aliases: ['цвет', 'заливка', 'контур'], category: 'style', target: 'объект или выбор', params: ['заливка', 'контур'], example: 'окрасить #7 заливка=rgb(100,200,100)' },
  { name: 'переместить', aliases: [], category: 'action', target: 'объект или выбор', params: ['в', 'смещение'], example: 'переместить выделение смещение=~2;0' },
  { name: 'повернуть', aliases: [], category: 'action', target: 'объект или выбор', params: ['угол'], example: 'повернуть #7 угол=90' },
  { name: 'масштаб', aliases: [], category: 'camera', target: 'камера, объект или выбор', params: ['значение'], example: 'масштаб камера значение=1.5' },
  { name: 'группа', aliases: [], category: 'trigger', target: 'объект, выбор или группа', params: ['номер', 'имя', 'в', 'из'], example: 'группа добавить выбор=выделение в=&g7' },
  { name: 'найти', aliases: [], category: 'camera', target: 'условие поиска', params: ['тип', 'имя', 'область', 'сохранить', 'камера'], example: 'найти тип=кнопка область=0;0...10;10 сохранить=$кнопки' },
  { name: 'нажать', aliases: ['зажать', 'отжать', 'сигнал'], category: 'trigger', target: 'кнопка или триггер', params: ['коорд', 'объект'], example: 'нажать коорд=2;2' },
  { name: 'камера', aliases: [], category: 'camera', target: 'координата или объект', params: ['к'], example: 'камера к=2;1' },
  { name: 'параметры', aliases: [], category: 'action', target: 'объект или выбор', params: ['свойство', 'сохранить'], example: 'параметры объект=#7 свойство=имя сохранить=$имя' },
  { name: '$имя =', aliases: ['пусть'], category: 'control', target: 'переменная', params: [], example: '$тест = 5' },
  { name: 'если', aliases: [], category: 'control', target: 'условие', params: [], example: 'если пусто здесь {' },
  { name: 'иначе', aliases: ['иначе-если'], category: 'control', target: 'ветка условия', params: [], example: '} иначе {' },
  { name: 'цикл', aliases: ['повторить'], category: 'control', target: 'число или коллекция', params: ['раз', 'для', 'из', 'пока'], example: 'цикл раз=3 {' },
  { name: 'ждать', aliases: [], category: 'control', target: 'время', params: [], example: 'ждать время=0.5с' },
  { name: 'функция', aliases: ['шаблон'], category: 'control', target: 'имя функции', params: [], example: 'функция метка() {' },
  { name: 'вызвать', aliases: [], category: 'control', target: 'функция', params: [], example: 'вызвать метка()' },
  { name: 'стоп', aliases: [], category: 'control', target: 'область выполнения', params: [], example: 'стоп цикл' },
  { name: 'вернуть', aliases: [], category: 'control', target: 'значение', params: [], example: 'вернуть true' }
];
const CMD_COMMAND_NAMES = [...new Set(CMD_REGISTRY.flatMap(item => [item.name, ...item.aliases]))];
Object.entries(DECO_NAMES).forEach(([type, label]) => {
  CMD_TYPES.set(type, type);
  CMD_TYPES.set(label.toLowerCase().replace(/\s+/g, '-'), type);
});

function cmdAddress(value) {
  return cmdParseCoord(value) || (value === 'здесь' || /^~/.test(value) && cmdParseCoord(value.slice(1)) ? value : null)
    || (/^\$[\p{L}_][\p{L}\p{N}_]*$/u.test(value) ? value : null);
}

function cmdReadSelector(tokens) {
  let value = tokens.shift();
  const keyed = String(value || '').match(/^([^=]+)=(.*)$/s);
  if (keyed && ['объект', 'выбор', 'область', 'коорд', 'координаты', 'группа'].includes(keyed[1].toLowerCase())) {
    value = keyed[2];
  }
  if (value === 'рядом') {
    const center = cmdAddress(tokens.shift());
    const radius = tokens[0]?.match(/^радиус=(.+)$/i);
    if (radius) tokens.shift();
    const distance = radius ? cmdParseNum(radius[1]) : 1;
    if (!center || distance === null || distance < 0) throw Error('пример: рядом здесь радиус=2.');
    return { kind: 'near', center, distance };
  }
  if (value === 'выделение' || value === 'последнее') return { kind: value };
  if (value?.startsWith('имя=') && value.length > 4) return { kind: 'name', name: value.slice(4) };
  if (value?.startsWith('тип=')) {
    const type = CMD_TYPES.get(value.slice(4).toLowerCase());
    if (type) return { kind: 'type', type };
    throw Error('неизвестный тип объекта.');
  }
  if (CMD_TYPES.has(value?.toLowerCase())) return { kind: 'type', type: CMD_TYPES.get(value.toLowerCase()) };
  const address = cmdAddress(value);
  if (typeof address === 'string') return { kind: 'dynamic', address };
  const selector = cmdSelector(value);
  if (!selector) throw Error('неверный адрес объекта.');
  return selector;
}

function cmdExpression(tokens, quoted = new Set(), offset = 0) {
  const operand = (token, index) => {
    if (quoted.has(index + offset)) return { value: token };
    const number = cmdParseNum(token);
    if (number !== null) return { value: number };
    const range = cmdParseRange(token);
    if (range) return { value: { kind: 'range', range } };
    const coordinate = cmdAddress(token);
    if (coordinate && !String(coordinate).startsWith('$')) return { coordinate };
    if (/^\$?[\p{L}_][\p{L}\p{N}_]*$/u.test(token || '')) return { variable: token.replace(/^\$/, '') };
    throw Error('неверное выражение.');
  };
  if (tokens.length === 1) return operand(tokens[0], 0);
  if (tokens.length === 3 && ['+', '-', '*', '/'].includes(tokens[1])) {
    return { left: operand(tokens[0], 0), operator: tokens[1], right: operand(tokens[2], 2) };
  }
  throw Error('пример выражения: очки + 1.');
}

function cmdValidate(code) {
  const commands = [], errors = [], warnings = [], templates = new Map();
  if (code.length > 200000) return { ok: false, commands, errors: ['Максимальный размер кода — 200 000 символов.'], warnings, templates };
  const stack = [{ body: commands }], lines = code.split(/\r?\n/);
  let count = 0;
  let previousBranch = null;
  const fail = (message) => { throw Error(message); };
  // Условие разбирается одинаково для «если» и для каждой ветки
  // «иначе-если». Раньше ветка проверялась только в switch, поэтому новая
  // форма иначе-если считалась неизвестной командой, а одна ошибка в первой
  // строке блока превращала все последующие скобки в каскад ложных ошибок.
  const parseCondition = (parts, quoted, quotedOffset, opening) => {
    if (!opening) fail('ожидалась «{».');
    const result = {};
    if (['занято', 'пусто', 'нажата', 'есть'].includes(parts[0])) {
      result.test = parts.shift();
      if (result.test === 'есть') {
        result.sel = cmdReadSelector(parts);
        if (parts.length) {
          if (parts.shift()?.toLowerCase() !== 'в') fail('после условия «есть» ожидалось «в».');
          result.area = cmdReadSelector(parts);
        }
      } else {
        result.coord = cmdAddress(parts.shift()) || fail('ожидалась координата в формате X;Y или X,Y, например 20,20.');
      }
    } else {
      const comparison = parts.findIndex((t, i) => !quoted.has(i + quotedOffset) && ['==', '!=', '>', '<', '>=', '<='].includes(t));
      if (comparison < 1) fail('неверное условие. Пример: если $значение == 1 {');
      const right = parts.slice(comparison + 1);
      if (right.includes('здесь') && right.length > 1) fail('после сравнения не нужно «здесь»; используйте одно значение.');
      result.left = cmdExpression(parts.slice(0, comparison), quoted, quotedOffset);
      result.operator = parts[comparison];
      result.right = cmdExpression(right, quoted, quotedOffset + comparison + 1);
      parts.length = 0;
    }
    if (parts.length) fail('лишние части условия: ' + parts.join(' ') + '.');
    return result;
  };
  lines.forEach((raw, index) => {
    const line = index + 1;
    const source = cmdStripComment(raw);
    if (!source) return;
    try {
      if (++count > CMD_LIMIT) {
        if (count === CMD_LIMIT + 1) fail('слишком много строк программы.');
        return;
      }
      const closing = source.startsWith('}');
      const opening = source.endsWith('{');
      const body = source.slice(closing ? 1 : 0, opening ? -1 : undefined).trim();
      const tokens = cmdTokenize(body, line);
      const quoted = tokens.quoted;
      const rawName = tokens.shift();
      const name = rawName?.toLowerCase();
      if (closing) {
        if (stack.length === 1) fail('лишняя закрывающая скобка.');
        previousBranch = stack.pop().node;
      }
      if (!name) {
        if (!closing) fail('ожидалась команда.');
        return;
      }
      const isElseIf = name === 'иначе-если' || name === 'иначе' && tokens[0]?.toLowerCase() === 'если';
      if (name === 'иначе' || isElseIf) {
        if (isElseIf) {
          if (name === 'иначе') tokens.shift();
          if (previousBranch?.cmd !== 'если' || previousBranch.alternate) fail('ожидалось «иначе-если» после блока «если».');
          const nested = { line, cmd: 'если' };
          Object.assign(nested, parseCondition(tokens, quoted, name === 'иначе' ? 2 : 1, opening));
          nested.body = [];
          previousBranch.alternate = [nested];
          stack.push({ body: nested.body, node: nested });
          previousBranch = null;
          return;
        }
        if (!opening || tokens.length || previousBranch?.cmd !== 'если' || previousBranch.alternate) fail('ожидалось «иначе {» после блока «если».');
        previousBranch.alternate = [];
        stack.push({ body: previousBranch.alternate, node: { line, cmd: 'иначе' } });
        previousBranch = null;
        return;
      }
      if (closing) fail('после закрывающей скобки допускается «иначе {».');
      previousBranch = null;
      // Переменная — самостоятельная форма строки, а не имя команды:
      // `$имя = выражение`. Старый вариант «пусть имя = выражение» остаётся
      // ниже как совместимый алиас, но канонический синтаксис начинается с $.
      if (rawName?.startsWith('$')) {
        if (opening) fail('у присваивания переменной нет блока.');
        let variableToken = rawName;
        let expressionTokens = [];
        let expressionQuoted = quoted;
        let expressionOffset = 2;
        const inline = String(rawName).match(/^(\$[\p{L}_][\p{L}\p{N}_]*)=([\s\S]*)$/u);
        if (inline) {
          variableToken = inline[1];
          expressionTokens = [inline[2]];
          expressionQuoted = quoted.has(0) ? new Set([0]) : new Set();
          expressionOffset = 0;
        } else {
          if (tokens.shift() !== '=') fail('после имени переменной ожидался знак «=».');
          expressionTokens = tokens.splice(0);
        }
        const assignment = { line, cmd: 'пусть', variable: cmdReadVariable(variableToken) };
        assignment.expression = cmdExpression(expressionTokens, expressionQuoted, expressionOffset);
        stack.at(-1).body.push(assignment);
        return;
      }
      const c = { line, cmd: name };
      const coordinateError = () => fail('ожидалась координата в формате X;Y или X,Y, например 20,20.');
      const address = (keys = ['коорд', 'координаты', 'к']) => {
        let token = tokens.shift();
        const match = String(token || '').match(/^([^=]+)=(.*)$/s);
        if (match && keys.includes(match[1].toLowerCase())) token = match[2];
        return cmdAddress(token) || coordinateError();
      };
      const pullCoordinate = () => {
        const index = tokens.findIndex(token => {
          const match = String(token || '').match(/^([^=]+)=(.*)$/s);
          if (match && ['коорд', 'координаты', 'к'].includes(match[1].toLowerCase())) return true;
          return !!cmdAddress(token);
        });
        if (index < 0) return coordinateError();
        const token = tokens.splice(index, 1)[0];
        const match = String(token || '').match(/^([^=]+)=(.*)$/s);
        const value = match && ['коорд', 'координаты', 'к'].includes(match[1].toLowerCase()) ? match[2] : token;
        return cmdAddress(value) || coordinateError();
      };
      const lineEndpoints = () => {
        let a = null, b = null, rest = [];
        for (const token of tokens.splice(0)) {
          const match = String(token || '').match(/^([^=]+)=(.*)$/s);
          const key = match?.[1].toLowerCase(), value = match?.[2];
          if (match && ['начало', 'а', 'коорд'].includes(key)) {
            if (a) { rest.push(token); continue; }
            a = cmdAddress(value) || coordinateError();
          } else if (match && ['конец', 'б'].includes(key)) {
            if (b) { rest.push(token); continue; }
            b = cmdAddress(value) || coordinateError();
          } else if (cmdAddress(token)) {
            if (!a) a = cmdAddress(token);
            else if (!b) b = cmdAddress(token);
            else rest.push(token);
          } else rest.push(token);
        }
        tokens.push(...rest);
        if (!a || !b) coordinateError();
        return { a, b };
      };
      const selector = () => {
        // Именованные ограничения цели объединяются пересечением, в любом
        // порядке относительно параметров действия. Назначение «в=» отдельно.
        const keys = ['тип', 'коорд', 'координаты', 'объект', 'выбор'];
        if (name !== 'группа') keys.push('группа');
        if (name !== 'найти' && name !== 'если') keys.push('область');
        const isTarget = token => keys.includes(String(token).split('=')[0].toLowerCase()) && token.includes('=');
        if (tokens[0]?.includes('=') && !isTarget(tokens[0]) && !tokens[0].startsWith('имя=')) {
          const at = tokens.findIndex(isTarget);
          if (at >= 0) tokens.unshift(tokens.splice(at, 1)[0]);
        }
        const filters = [cmdReadSelector(tokens)];
        const end = name === 'заменить' ? tokens.indexOf('на') : tokens.length;
        for (let i = (end < 0 ? tokens.length : end) - 1; i >= 0; i--) {
          // Старое коорд= в перемещении остаётся назначением.
          if (['копировать', 'переместить', 'дублировать'].includes(name) && /^(коорд|координаты)=/.test(tokens[i])) continue;
          if (isTarget(tokens[i])) filters.push(cmdReadSelector([tokens.splice(i, 1)[0]]));
        }
        return filters.length === 1 ? filters[0] : { kind: 'intersection', filters };
      };
      const word = (expected) => { if (tokens.shift()?.toLowerCase() !== expected) fail('ожидалось «' + expected + '».'); };
      const text = () => tokens.length ? tokens.shift() : fail('нужен текст.');
      const keyedText = (keys = ['текст', 'значение']) => {
        const token = tokens[0];
        const match = String(token || '').match(/^([^=]+)=(.*)$/s);
        if (match && keys.includes(match[1].toLowerCase())) { tokens.shift(); return match[2]; }
        return text();
      };
      const destination = () => {
        const head = String(tokens[0] || '').toLowerCase();
        if (head === 'в' || head === 'на') { tokens.shift(); return { address: address(), relative: false }; }
        const match = head.match(/^(в|на|смещение|коорд|координаты)=(.*)$/s);
        if (match) {
          tokens.shift();
          return { address: cmdAddress(match[2]) || fail('неверное назначение.'), relative: match[1] === 'смещение' };
        }
        return { address: address(), relative: false };
      };
      const groupNumber = () => {
        const token = tokens.shift();
        const match = String(token || '').match(/^(?:в|группа|номер)=(.*)$/s);
        const value = match ? match[1] : token;
        return cmdParseGroup(value) ?? fail('нужен номер группы #N или &gN.');
      };
      const params = (allowed) => {
        c.args = [];
        c.params = {};
        for (const token of tokens.splice(0)) {
          const match = token.match(/^([^=]+)=([\s\S]*)$/);
          if (!match) fail('ожидался параметр ключ=значение.');
          const [, rawKey, val] = match;
          const key = rawKey.toLowerCase();
          if (!allowed.includes(key)) {
            fail('Неизвестный параметр «' + key + '». Допустимы: ' + allowed.join(', ') + '.');
          }
          const variable = /^\$[\p{L}_][\p{L}\p{N}_]*$/u.test(val);
          if (['размер', 'масштаб'].includes(key) && !variable && (!(cmdParseNum(val) > 0) || Number(val) > 500)) fail('параметр «' + key + '» должен быть числом от 0 до 500.');
          if (['заливка', 'контур', 'цвет', 'обводка'].includes(key) && !variable) cmdCheckColor(val);
          if (key === 'поверх' && !variable && !['true', 'false', 'да', 'нет'].includes(val)) fail('поверх: true, false, да или нет.');
          if (key === 'выравнивание' && !variable && !['слева', 'центр'].includes(val)) fail('выравнивание: слева или центр.');
          if (key === 'стрелка' && !variable && !['начало', 'конец', 'обе', 'нет'].includes(val)) fail('стрелка: начало, конец, обе или нет.');
          c.params[key] = val; c.args.push(token);
        }
      };
      if (opening && !['если', 'повторить', 'шаблон'].includes(name)) fail('у этой команды нет блока.');
      switch (name) {
        case 'сообщить': {
          // «Сообщить» — пользовательское уведомление; для одной консоли
          // предназначена команда «печать» или явный режим=консоль.
          c.mode = 'окно';
          const parts = [];
          for (const token of tokens.splice(0)) {
            const match = token.match(/^([^=]+)=(.*)$/s);
            const k = match?.[1].toLowerCase(), v = match?.[2];
            if (k === 'режим') {
              if (!['окно', 'консоль', 'оба'].includes(v.toLowerCase())) fail('режим: окно, консоль или оба.');
              c.mode = v.toLowerCase();
            } else if (k === 'текст') parts.push(v);
            else if (!parts.length && ['окно', 'консоль', 'оба'].includes(token.toLowerCase())) c.mode = token.toLowerCase();
            else parts.push(token);
          }
          if (!parts.length) fail('нужен текст.');
          c.text = parts.join(' ');
          break;
        }
        case 'печать': case 'лог': case 'ошибка': case 'предупредить': {
          c.mode = 'консоль';
          const parts = [];
          for (const token of tokens.splice(0)) {
            const match = token.match(/^([^=]+)=(.*)$/s);
            if (match?.[1].toLowerCase() === 'текст') parts.push(match[2]);
            else if (match?.[1].toLowerCase() === 'уровень') {
              const level = match[2].toLowerCase();
              if (!['обычный', 'лог', 'предупреждение', 'предупредить', 'ошибка'].includes(level)) {
                fail('уровень: обычный, лог, предупреждение или ошибка.');
              }
              c.level = level;
            }
            else if (match?.[1].toLowerCase() === 'режим') {
              if (!['окно', 'консоль'].includes(match[2].toLowerCase())) fail('режим: окно или консоль.');
              c.mode = match[2].toLowerCase();
            }
            else parts.push(token);
          }
          if (!parts.length) fail('нужен текст.');
          c.text = parts.join(' ');
          break;
        }
        case 'поставить': case 'создать': case 'добавить': case 'заменить':
          if (name === 'заменить') { c.sel = selector(); word('на'); }
          c.type = CMD_TYPES.get(tokens.shift()?.toLowerCase());
          if (!c.type || c.type === 'segment') fail('неизвестный тип. Для отрезка используйте «линия».');
          if (name !== 'заменить') c.coord = pullCoordinate();
          params(['текст', 'размер', 'цвет', 'заливка', 'контур', 'имя', 'поверх', 'выравнивание']);
          break;
        case 'линия':
          ({ a: c.a, b: c.b } = lineEndpoints());
          params(['стрелка', 'цвет', 'заливка', 'контур']);
          break;
        case 'удалить': case 'очистить':
          c.sel = selector();
          break;
        case 'копировать': case 'дублировать': case 'переместить':
          c.sel = selector(); c.dest = destination();
          break;
        case 'цвет':
          c.sel = selector(); params(['заливка', 'контур', 'цвет', 'обводка']);
          break;
        case 'контур': case 'заливка':
          c.sel = selector(); c.params = { [name]: cmdCheckColor(text()) };
          break;
        case 'текст':
          c.coord = address(); c.text = keyedText(); params(['размер', 'выравнивание']);
          break;
        case 'шрифт':
          c.sel = selector(); params(['размер']);
          if (!c.params.размер) fail('пример: шрифт здесь размер=24.');
          break;
        case 'имя':
          c.sel = selector(); c.text = keyedText();
          break;
        case 'слой':
          c.sel = selector(); c.direction = text();
          if (!['вверх', 'вниз'].includes(c.direction)) fail('укажите «вверх» или «вниз».');
          break;
        case 'группа':
          c.action = text().toLowerCase();
          if (!['добавить', 'убрать', 'создать'].includes(c.action)) fail('группа: добавить, убрать или создать.');
          if (c.action !== 'создать') c.sel = selector();
          c.group = groupNumber();
          break;
        case 'масштаб':
          if (tokens[0] === 'камеры' || tokens[0] === 'камера') {
            tokens.shift(); c.cmd = 'масштаб камеры';
            const scaleToken = tokens.shift(), scaleMatch = String(scaleToken || '').match(/^значение=(.*)$/s);
            c.scale = cmdParseNum(scaleMatch ? scaleMatch[1] : scaleToken);
          } else {
            c.sel = selector();
            const scaleToken = tokens.shift(), scaleMatch = String(scaleToken || '').match(/^значение=(.*)$/s);
            c.scale = cmdParseNum(scaleMatch ? scaleMatch[1] : scaleToken);
          }
          if (!(c.scale > 0 && c.scale <= 20)) fail('масштаб должен быть больше 0 и не больше 20.');
          break;
        case 'повернуть':
          c.sel = selector();
          const angleToken = tokens.shift(), angleMatch = String(angleToken || '').match(/^угол=(.*)$/s);
          c.angle = cmdParseNum(angleMatch ? angleMatch[1] : angleToken);
          if (c.angle === null) fail('нужен угол в градусах.');
          break;
        case 'камера': case 'нажать': case 'зажать': case 'отжать': case 'сигнал':
          c.coord = address();
          break;
        case 'пусть':
          c.variable = cmdReadVariable(tokens.shift()); word('=');
          c.expression = cmdExpression(tokens.splice(0), quoted, 3);
          break;
        case 'найти':
          c.sel = selector();
          if (tokens[0]?.match(/^область=/i)) c.area = selector();
          else if (tokens[0] === 'в' && (tokens[1]?.includes('...') || tokens[1] === 'выделение' || tokens[1]?.match(/^(?:коорд|область|объект)=/i))) { tokens.shift(); c.area = selector(); }
          if (tokens.length) {
            const save = tokens.shift();
            if (save === 'в') c.variable = cmdReadVariable(tokens.shift());
            else {
              const saveMatch = String(save).match(/^сохранить=(.*)$/s);
              if (!saveMatch) fail('ожидалось «в» или «сохранить=$переменная».');
              c.variable = cmdReadVariable(saveMatch[1]);
            }
          }
          else c.variable = 'найдено';
          break;
        case 'ждать': case 'повторить':
          c.expression = cmdExpression(tokens.splice(0), quoted, 1);
          if (name === 'повторить' && !opening) fail('ожидалась «{».');
          if (Object.hasOwn(c.expression, 'value')) {
            const n = c.expression.value;
            if (name === 'повторить' && (!Number.isInteger(n) || n < 0 || n > CMD_LIMIT)) fail('нужно целое число повторов от 0 до ' + CMD_LIMIT + '.');
            if (name === 'ждать' && (!Number.isFinite(n) || n < 0 || n > 30)) fail('время ожидания должно быть от 0 до 30 секунд.');
          }
          break;
        case 'если':
          Object.assign(c, parseCondition(tokens, quoted, 1, opening));
          break;
        case 'шаблон':
          if (!opening) fail('ожидалась «{».');
          c.name = text();
          if (templates.has(c.name)) fail('шаблон с таким именем уже есть.');
          templates.set(c.name, c);
          break;
        case 'вызвать':
          c.name = text();
          break;
        default: fail('нет команды «' + name + '».' + (name === 'постваить' ? ' Может быть, «поставить»?' : ''));
      }
      if (tokens.length) fail('лишние аргументы: ' + tokens.join(' ') + '.');
      stack.at(-1).body.push(c);
      if (stack.length >= 40 && opening) fail('слишком глубокая вложенность.');
      if (opening) { c.body = []; stack.push({ body: c.body, node: c }); }
    } catch (error) {
      errors.push(error.message.startsWith('Строка ') ? error.message : 'Строка ' + line + ': ' + error.message);
    }
  });
  stack.slice(1).forEach(({ node }) => errors.push('Строка ' + node.line + ': блок не закрыт.'));
  function checkCalls(list) {
    for (const c of list) {
      if (c.cmd === 'вызвать' && !templates.has(c.name)) errors.push('Строка ' + c.line + ': неизвестный шаблон «' + c.name + '».');
      if (c.body) checkCalls(c.body);
      if (c.alternate) checkCalls(c.alternate);
    }
  }
  checkCalls(commands);
  return { ok: !errors.length, commands, errors, warnings, templates };
}

function cmdReadVariable(name) {
  const normalized = String(name || '').replace(/^\$/, '');
  if (!/^[\p{L}_][\p{L}\p{N}_]*$/u.test(normalized)) throw Error('неверное имя переменной.');
  return normalized;
}

function cmdCheckColor(value) {
  const hex = /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(value);
  const rgbMatch = String(value).match(/^rgba?\((.*)\)$/i);
  const channels = rgbMatch ? rgbMatch[1].split(',').map(part => part.trim()) : [];
  const rgb = !!rgbMatch && (channels.length === 3 || channels.length === 4) &&
    channels.slice(0, 3).every(part => /^\d+$/.test(part) && Number(part) <= 255) &&
    (channels.length === 3 || /^(?:0|1|0?\.\d+)$/.test(channels[3]));
  const named = typeof CSS !== 'undefined' && /^[a-z]+$/i.test(value) && CSS.supports('color', value);
  if (!hex && !rgb && !named) throw Error('неверный цвет: «' + value + '».');
  return value;
}
