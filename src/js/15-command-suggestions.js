const CMD_GUIDE = [
  ['Проверка и сохранение', '«Проверить» ищет ошибки во всём черновике. «Сохранить» записывает код и безопасный режим в блок, чтобы его можно было запускать проводом. «Активировать» запускает черновик. «Предпросмотр» отмечает изменения на поле до применения.'],
  ['Координаты и ошибки', 'Координаты принимаются в двух видах: X;Y и X,Y. Например, «создать круг коорд=20,20». Если в коде есть ошибки, «Активировать» не запускает блок и показывает окно ошибки; после исправления нажмите «Проверить» или активируйте его снова.'],
  ['Актуальный синтаксис', 'Цель действия задаётся типом, координатой, группой или их сочетанием: «цвет квадрат коорд=30;0 заливка=#ad2839». «#1» — номер группы, не номер объекта. Переменная задаётся строкой «$имя = выражение» и затем используется как «$имя» в условиях, координатах, параметрах и поиске; в тексте доступны формы «{имя}» и «{$имя}». Старые примеры с позиционной целью следует переписать через «коорд=», «тип=», «область=», «группа=» или название типа. Несколько условий цели выбирают их пересечение.'],
  ['Подсказки к коду', 'Варианты появляются при наборе. Клавиши ↓ и ↑ выбирают вариант, Tab или Enter применяют выделенный вариант, Esc закрывает список. После «если» и «иначе-если» предлагаются готовые условия, операторы, значения и открывающая скобка; после «{» — многострочное тело блока с закрывающей «}», а после «}» — «} иначе-если … {» или «} иначе {». Внутри вложенного блока подсказки снова предлагают команды с правильным отступом. В правой части сравнения «здесь» не предлагается: это адрес для форм «пусто здесь» и «занято здесь», а не лишний аргумент после числа. Палитра открывается уже от одиночного `#` или `rgb` в любом месте редактора; также работают `заливка=#`, `контур=#`, `цвет=#`, `обводка=#` и пробелы вокруг `=`. Оставьте курсор внутри маркера и дождитесь подсказки, либо нажмите «Подсказки к коду» / Ctrl+Пробел. Числовой `#7` остаётся адресом группы. Палитра содержит оттенок, насыщенность, яркость, прозрачность и точные каналы R/G/B/A. Если подсказка открылась автоматически, первым выделен верхний вариант. ПКМ по слову открывает варианты замены.'],
  ['Отладка и правка', '«Выполнить строку» запускает команду под курсором отдельно. Ей доступны значения, которые она может вычислить сама. «Выполнить до строки» запускает код с начала по строку курсора включительно. «Форматировать отступы» ставит два пробела на каждый уровень внутри фигурных скобок. Например, строка внутри «если» получит два пробела. «Вставить координату» отмечает клетку при первом нажатии и вставляет координату при втором нажатии по той же клетке.'],
  ['Файлы и библиотека', '«Скачать код» сохраняет черновик в TXT. «Копировать код» отправляет его в буфер обмена. «В свои объекты» сохраняет шаблон из черновика. Он появится в третьей вкладке с плюсом. Чтобы поставить его на поле, выберите карточку и дважды нажмите на нужную клетку. «Загрузить код» читает файл TXT в черновик.'],
  ['Безопасный режим и консоль', 'Безопасный режим защищает сам блок и просит подтвердить массовое изменение. Нажмите на сообщение консоли, чтобы перейти на его строку. Код примеров можно прочитать в этом окне и отдельно скопировать.']
];
for (const [title, description] of CMD_GUIDE) {
  const section = document.createElement('section');
  const heading = document.createElement('h3'), text = document.createElement('p');
  heading.textContent = title; text.textContent = description;
  section.appendChild(heading); section.appendChild(text);
  $('cmdGuide').appendChild(section);
}

const registrySection = document.createElement('section');
const registryHeading = document.createElement('h3'), registryText = document.createElement('p');
registryHeading.textContent = 'Реестр команд';
registryText.textContent = 'Канонические имена, синонимы, тип воздействия и параметры собраны в CMD_REGISTRY. Текущие формы помечены в реестре, новые формы добавляются в подсказки только после подключения к исполнителю.';
registrySection.append(registryHeading, registryText);
$('cmdGuide').appendChild(registrySection);

const CMD_LINE_SAMPLES = `
сообщить текст="Готово"
печать текст="Результат"
печать текст="Запись" уровень=лог
печать текст="Проверьте поле" уровень=предупреждение
печать текст="Остановка" уровень=ошибка
создать точка коорд=здесь
создать круг коорд=здесь
создать квадрат коорд=здесь
заменить здесь на точка
линия начало=здесь конец=~2;0 стрелка=конец
удалить последнее
очистить выделение
копировать выделение в=~3;0
переместить выделение смещение=~1;0
повернуть выделение угол=90
масштаб выделение значение=2
камера к=здесь
масштаб камера значение=1.5
цвет последнее заливка=#1768b5
цвет квадрат коорд=30;0 заливка=#ad2839
цвет коорд=30;0 контур=#172b4d
контур последнее #172b4d
заливка последнее #1768b5
текст коорд=~1;0 текст="Надпись"
шрифт последнее размер=24
имя последнее значение="объект"
слой последнее вверх
группа добавить выбор=выделение в=&g1
нажать коорд=здесь
зажать коорд=здесь
отжать коорд=здесь
сигнал коорд=здесь
$значение = 0
найти тип=кнопка область=0;0...10;10 сохранить=$кнопки
ждать 0.5
если пусто здесь {
повторить 3 {
шаблон "имя" {
вызвать "имя"
`.trim().split('\n');

const CMD_HINT_TYPES = [
  // По одному привычному названию для каждой карточки инвентаря. Другие
  // допустимые синонимы остаются в языке, но не дублируют один объект в списке.
  ['точка', 'point'], ['стрелка-вверх', 'arrow-up'], ['стрелка-вниз', 'arrow-down'],
  ['стрелка-влево', 'arrow-left'], ['стрелка-вправо', 'arrow-right'],
  ['квадрат', 'square'], ['круг', 'circle'], ['треугольник', 'triangle'], ['звезда', 'star'], ['ромб', 'diamond'], ['плюс', 'plus'],
  ['прямоугольный-треугольник', 'right-triangle'], ['9-точек', 'dots-9'],
  ['вертикальная-палка', 'stick-vert'], ['горизонтальная-палка', 'stick-horiz'],
  ['троеточие', 'dots'], ['текст', 'text'], ['кнопка', 'button'], ['провод', 'wire'], ['инвертор', 'inverter'], ['память', 'memory'],
  ['установщик', 'installer'], ['группа', 'group'], ['командный-блок', 'command'],
  ['мировой-триггер', 'world']
].filter(([name, type]) => CMD_TYPES.get(name) === type).map(([name]) => name);
const CMD_HINT_VALUES = {
  стрелка: ['начало', 'конец', 'обе', 'нет'],
  поверх: ['true', 'false'],
  выравнивание: ['слева', 'центр'],
  режим: ['консоль', 'окно', 'оба'],
  уровень: ['обычный', 'лог', 'предупреждение', 'ошибка'],
  значение: ['0', '1', '2', '5', '10'],
  угол: ['45', '90', '180', '270'],
  смещение: ['~1;0', '~0;1', '0;0'],
  начало: ['здесь', '0;0', '~1;0'],
  конец: ['здесь', '1;0', '~2;0'],
  к: ['здесь', '0;0', '~1;0'],
  область: ['0;0...10;10', 'выделение', 'здесь'],
  сохранить: ['$результат', '$найдено'],
  в: ['здесь', '~1;0', '0;0'],
  размер: ['12', '18', '24', '36'],
  радиус: ['1', '2', '3', '5'],
  коорд: ['здесь', '0;0', '~1;0'],
  текст: ['"Надпись"', '""'],
  имя: ['"имя"', '""'],
  тип: CMD_HINT_TYPES,
  заливка: ['#1768b5', '#08794e', '#e9b229', '#ad2839', '#172b4d', '#ffffff']
};
for (const key of ['цвет', 'контур', 'обводка']) CMD_HINT_VALUES[key] = CMD_HINT_VALUES.заливка;
const CMD_HINT_PARAMS = {
  создать: ['коорд', 'текст', 'размер', 'цвет', 'заливка', 'контур', 'имя', 'поверх', 'выравнивание'],
  линия: ['начало', 'конец', 'стрелка', 'заливка', 'контур'],
  цвет: ['коорд', 'тип', 'заливка', 'контур'],
  текст: ['коорд', 'текст', 'размер', 'выравнивание'],
  шрифт: ['размер'],
  имя: ['значение'],
  печать: ['текст', 'уровень', 'режим'],
  сообщить: ['текст', 'режим'],
  найти: ['область', 'сохранить'],
  копировать: ['в', 'смещение'],
  переместить: ['в', 'смещение'],
  дублировать: ['в', 'смещение'],
  масштаб: ['значение'],
  повернуть: ['угол'],
  камера: ['к'],
  нажать: ['коорд'],
  зажать: ['коорд'],
  отжать: ['коорд'],
  сигнал: ['коорд']
};
for (const key of ['лог', 'ошибка', 'предупредить']) CMD_HINT_PARAMS[key] = CMD_HINT_PARAMS.печать;
for (const key of ['поставить', 'добавить', 'заменить']) CMD_HINT_PARAMS[key] = CMD_HINT_PARAMS.создать;
const CMD_HINT_COORDS = ['здесь', '~1;0', '~0;1', '0;0'];
const CMD_HINT_SELECTORS = [...new Set([
  ...CMD_HINT_COORDS, 'выделение', 'последнее', '0;0...2;2', '#1', 'имя="имя"', 'рядом здесь радиус=2',
  ...CMD_HINT_TYPES, ...CMD_HINT_TYPES.map(type => 'тип=' + type), ...CMD_HINT_COORDS.map(coord => 'коорд=' + coord)
])];
for (const name of ['цвет', 'удалить', 'очистить', 'шрифт', 'имя', 'повернуть']) {
  CMD_HINT_PARAMS[name] = [...new Set([...(CMD_HINT_PARAMS[name] || []), 'коорд', 'тип', 'область'])];
}

function commandLineTokens(source) {
  const content = cmdStripComment(source);
  if (!content) return [];
  const start = source.search(/\S/);
  const pattern = /(?:"(?:\\.|[^"\\])*"?|'(?:\\.|[^'\\])*'?|[^\s"'{ }])+|[{}]/g;
  return Array.from(content.matchAll(pattern), match => ({
    text: match[0],
    start: start + match.index,
    end: start + match.index + match[0].length
  }));
}

function commandTokenStyle(text) {
  if (/^["']/.test(text)) return 'string';
  if (/^(~?-?\d+(?:\.\d+)?[;,]|здесь$|выделение$|последнее$|\$[\p{L}_][\p{L}\p{N}_]*$|#\d+$)/iu.test(text)) return 'address';
  if (/^-?\d/.test(text)) return 'number';
  return 'argument';
}

function renderCommandTokens(row, source, line) {
  const tokens = commandLineTokens(source);
  row.dataset.line = line;
  if (!tokens.length) {
    row.textContent = source || '\u00a0';
    return;
  }
  let end = 0;
  let foundCommand = false;
  tokens.forEach((token, index) => {
    row.appendChild(document.createTextNode(source.slice(end, token.start)));
    const part = document.createElement('span');
    part.className = 'cmd-token';
    part.dataset.token = index;
    if (['{', '}'].includes(token.text)) {
      part.classList.add('cmd-token-brace');
      part.textContent = token.text;
    } else if (!foundCommand) {
      foundCommand = true;
      part.classList.add('cmd-keyword');
      part.textContent = token.text;
      setCommandTokenColor(part, token.text);
    } else {
      const match = token.text.match(/^([\p{L}_-]+)=(.*)$/u);
      if (match) {
        const name = document.createElement('span'), val = document.createElement('span');
        name.className = 'cmd-token-param'; name.textContent = match[1];
        val.className = 'cmd-token-' + commandTokenStyle(match[2]); val.textContent = match[2];
        val.dataset.value = 'true';
        setCommandTokenColor(val, match[2]);
        part.appendChild(name); part.appendChild(document.createTextNode('=')); part.appendChild(val);
      } else {
        part.classList.add('cmd-token-' + commandTokenStyle(token.text));
        part.textContent = token.text;
        setCommandTokenColor(part, token.text);
      }
    }
    row.appendChild(part);
    end = token.end;
  });
  const tail = document.createElement('span');
  tail.className = 'cmd-line-tail';
  tail.textContent = source.slice(end);
  row.appendChild(tail);
}

function cmdCheckConditionSelector(value) {
  try { return !!cmdReadSelector([value]); } catch (_) { return false; }
}

const CMD_COLOR_KEYS = new Set(['цвет', 'заливка', 'контур', 'обводка']);
const CMD_COLOR_FALLBACK = { r: 23, g: 104, b: 181, a: 1 };
let cmdColorSession = null;
let cmdActiveColorSwatch = null, cmdColorSwatchTimer = 0, cmdHoveredColorToken = null;

function cmdColorClamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

function cmdColorParse(value) {
  const raw = String(value || '').trim().toLowerCase();
  if (/^#/.test(raw)) {
    const body = raw.slice(1);
    if (/^[\da-f]{3,4}$/.test(body) || /^[\da-f]{6}(?:[\da-f]{2})?$/.test(body)) {
      const expanded = body.length <= 4 ? body.split('').map(ch => ch + ch).join('') : body;
      return {
        r: parseInt(expanded.slice(0, 2), 16), g: parseInt(expanded.slice(2, 4), 16), b: parseInt(expanded.slice(4, 6), 16),
        a: expanded.length === 8 ? parseInt(expanded.slice(6, 8), 16) / 255 : 1, format: 'hex', valid: true
      };
    }
  }
  const rgb = raw.match(/^rgba?\((.*)\)$/i);
  if (rgb) {
    const parts = rgb[1].split(',').map(part => part.trim());
    if ((parts.length === 3 || parts.length === 4) && parts.slice(0, 3).every(part => /^\d+$/.test(part))) {
      const channels = parts.slice(0, 3).map(Number);
      if (channels.every(channel => channel <= 255)) {
        const alpha = parts.length === 4 ? Number(parts[3]) : 1;
        if (Number.isFinite(alpha) && alpha >= 0 && alpha <= 1) return { r: channels[0], g: channels[1], b: channels[2], a: alpha, format: 'rgb', valid: true };
      }
    }
  }
  return { ...CMD_COLOR_FALLBACK, format: /^rgba?/i.test(raw) ? 'rgb' : /^#/.test(raw) ? 'hex' : 'hex', valid: false };
}

function setCommandTokenColor(element, value) {
  const parsed = cmdColorParse(value);
  if (!parsed.valid) return;
  const color = cmdColorFormat(parsed);
  element.classList.add('cmd-token-color');
  element.style.setProperty('--cmd-token-color', color);
  const swatch = document.createElement('button');
  swatch.type = 'button';
  swatch.className = 'cmd-token-swatch';
  swatch.title = 'Нажмите, чтобы изменить цвет';
  swatch.setAttribute('aria-label', 'Изменить цвет ' + value);
  swatch.style.setProperty('--cmd-token-color', color);
  element.appendChild(swatch);
}

function cmdHideColorSwatch() {
  if (cmdColorSwatchTimer) clearTimeout(cmdColorSwatchTimer);
  cmdColorSwatchTimer = 0;
  cmdActiveColorSwatch?.classList.remove('cmd-token-swatch-active');
  cmdActiveColorSwatch = null;
}

function cmdShowColorSwatch(token) {
  if (!token || cmdActiveColorSwatch === token) return;
  cmdHideColorSwatch();
  cmdActiveColorSwatch = token;
  token.classList.add('cmd-token-swatch-active');
  cmdColorSwatchTimer = setTimeout(cmdHideColorSwatch, 2000);
}

function cmdColorTokenAtPointer(x, y) {
  const rows = Array.from($('cmdHighlight').children);
  const row = rows.find(element => {
    const box = element.getBoundingClientRect();
    return y >= box.top && y <= box.bottom;
  });
  if (!row) return null;
  return Array.from(row.querySelectorAll('.cmd-token-color')).find(token => {
    const box = token.getBoundingClientRect();
    return x >= box.left && x <= box.right;
  }) || null;
}

function cmdColorRgbToHsv(r, g, b, oldHue = 210) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  let hue = oldHue;
  if (delta) {
    if (max === r) hue = 60 * (((g - b) / delta) % 6);
    else if (max === g) hue = 60 * ((b - r) / delta + 2);
    else hue = 60 * ((r - g) / delta + 4);
    if (hue < 0) hue += 360;
  }
  return { h: hue, s: max ? delta / max : 0, v: max };
}

function cmdColorHsvToRgb(h, s, v) {
  const c = v * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
}

function cmdColorFormat(state) {
  const r = Math.round(cmdColorClamp(state.r, 0, 255)), g = Math.round(cmdColorClamp(state.g, 0, 255)), b = Math.round(cmdColorClamp(state.b, 0, 255));
  const a = cmdColorClamp(state.a, 0, 1);
  if (state.format === 'rgb') return a >= 1 ? `rgb(${r},${g},${b})` : `rgba(${r},${g},${b},${Number(a.toFixed(6))})`;
  const hex = [r, g, b].map(channel => channel.toString(16).padStart(2, '0')).join('');
  return a >= 1 ? '#' + hex : '#' + hex + Math.round(a * 255).toString(16).padStart(2, '0');
}

function cmdColorContext(source, offset, tokens) {
  const token = tokens.find(item => offset >= item.start && offset <= item.end);
  if (!token) return null;
  const colorStart = /^(?:#|rgba?)/i;
  const context = (valueToken, value, valueStart) => ({ token: valueToken, value, valueStart, valueEnd: valueToken.end });
  const tokenIndex = tokens.indexOf(token);
  const command = tokens[0]?.text.toLowerCase();
  // Полностью цифровые 6/8-значные HEX неотличимы от адреса группы только
  // по содержимому. В начале строки и в командах заливки/контура это цвет;
  // короткие #N и селекторы в командах остаются адресами.
  if (/^#(?:\d{6}|\d{8})$/.test(token.text) && (tokenIndex === 0 || ['контур', 'заливка'].includes(command))) {
    return context(token, token.text, token.start);
  }
  // Самостоятельный цветовой маркер тоже является поводом открыть палитру.
  // Числовые формы #N оставляем адресами групп; если пользователь начинает
  // шестнадцатеричный цвет с буквы, палитра открывается сразу.
  if (token.text === '#' || (/^#(?=[\da-f]{1,8}$)[\da-f]*[a-f][\da-f]*$/i.test(token.text)) || /^rgba?(?:\(|$)/i.test(token.text)) {
    return context(token, token.text, token.start);
  }
  const match = token.text.match(/^([\p{L}_-]+)=(.*)$/u);
  if (match && CMD_COLOR_KEYS.has(match[1].toLowerCase()) && colorStart.test(match[2])) {
    return context(token, match[2], token.start + match[1].length + 1);
  }
  if (['контур', 'заливка'].includes(command) && colorStart.test(token.text)) {
    return context(token, token.text, token.start);
  }
  // Разрешаем привычную запись с пробелами вокруг «=»: «заливка = #» или
  // «контур = rgb». Парсер по-прежнему предлагает каноническую форму без
  // пробелов, но палитра не должна зависеть от того, как пользователь набрал
  // незавершённое значение.
  const index = tokenIndex;
  if (index >= 2 && tokens[index - 1].text === '=' && CMD_COLOR_KEYS.has(tokens[index - 2].text.toLowerCase()) && colorStart.test(token.text)) {
    return context(token, token.text, token.start);
  }
  const previous = tokens[index - 1]?.text.match(/^([\p{L}_-]+)=(.*)$/u);
  if (previous && CMD_COLOR_KEYS.has(previous[1].toLowerCase()) && colorStart.test(token.text)) {
    return context(token, token.text, token.start);
  }
  return null;
}

function cmdColorSync() {
  if (!cmdColorSession) return;
  const state = cmdColorSession;
  const preview = $('cmdColorPreview'), output = $('cmdColorOutput'), sv = $('cmdColorSV'), hue = $('cmdColorHue'), alpha = $('cmdColorAlpha');
  const rgb = `rgb(${Math.round(state.r)},${Math.round(state.g)},${Math.round(state.b)})`;
  const hueRgb = cmdColorHsvToRgb(state.h, 1, 1);
  const pureHue = `rgb(${hueRgb.r},${hueRgb.g},${hueRgb.b})`;
  preview.style.backgroundColor = `rgba(${Math.round(state.r)},${Math.round(state.g)},${Math.round(state.b)},${state.a})`;
  output.textContent = cmdColorFormat(state);
  // The square is a slice at the current hue; using the current RGB here
  // collapses it toward white whenever saturation is low.
  sv.style.backgroundImage = 'linear-gradient(to bottom,#0000,#000),linear-gradient(to right,#fff,' + pureHue + ')';
  alpha.style.setProperty('--cmd-alpha-color', rgb);
  sv.querySelector('i').style.left = `calc(7px + ${state.s * 100}% - ${state.s * 14}px)`;
  sv.querySelector('i').style.top = `calc(7px + ${(1 - state.v) * 100}% - ${(1 - state.v) * 14}px)`;
  hue.querySelector('i').style.left = `calc(7px + ${state.h / 360 * 100}% - ${state.h / 360 * 14}px)`;
  hue.querySelector('i').style.backgroundColor = pureHue;
  alpha.querySelector('i').style.left = `calc(7px + ${state.a * 100}% - ${state.a * 14}px)`;
  $('cmdColorR').value = String(Math.round(state.r)); $('cmdColorG').value = String(Math.round(state.g));
  $('cmdColorB').value = String(Math.round(state.b)); $('cmdColorA').value = String(Number(state.a.toFixed(6)));
  sv.setAttribute('aria-valuenow', Math.round(state.s * 100)); hue.setAttribute('aria-valuenow', Math.round(state.h)); alpha.setAttribute('aria-valuenow', String(Math.round(state.a * 100) / 100));
}

function cmdColorSetRgb(r, g, b, a = cmdColorSession?.a ?? 1) {
  if (!cmdColorSession) return;
  const hsv = cmdColorRgbToHsv(r, g, b, cmdColorSession.h);
  Object.assign(cmdColorSession, { r, g, b, a: cmdColorClamp(a, 0, 1), ...hsv });
  cmdColorSync();
}

function cmdColorPointer(element, event, kind) {
  if (!cmdColorSession) return;
  const rect = element.getBoundingClientRect();
  // Map pointer movement to the marker's usable center range so the marker
  // stays fully inside its control and reaches exact endpoints.
  const inset = Math.min(7, rect.width / 2, rect.height / 2);
  const x = cmdColorClamp((event.clientX - rect.left - inset) / Math.max(1, rect.width - inset * 2), 0, 1);
  const y = cmdColorClamp((event.clientY - rect.top - inset) / Math.max(1, rect.height - inset * 2), 0, 1);
  if (kind === 'sv') {
    cmdColorSession.s = x; cmdColorSession.v = 1 - y;
    Object.assign(cmdColorSession, cmdColorHsvToRgb(cmdColorSession.h, cmdColorSession.s, cmdColorSession.v));
    cmdColorSync();
  } else if (kind === 'hue') {
    cmdColorSession.h = x * 360;
    Object.assign(cmdColorSession, cmdColorHsvToRgb(cmdColorSession.h, cmdColorSession.s, cmdColorSession.v));
    cmdColorSync();
  } else cmdColorSetRgb(cmdColorSession.r, cmdColorSession.g, cmdColorSession.b, x);
}

function cmdColorBindAxis(id, kind) {
  const element = $(id); let dragging = false;
  const update = event => { event.preventDefault(); cmdColorPointer(element, event, kind); };
  element.addEventListener('pointerdown', event => { if (event.button > 0) return; dragging = true; element.setPointerCapture?.(event.pointerId); update(event); });
  element.addEventListener('pointermove', event => { if (dragging) update(event); });
  element.addEventListener('pointerup', () => { dragging = false; }); element.addEventListener('pointercancel', () => { dragging = false; });
  element.addEventListener('keydown', event => {
    if (!cmdColorSession || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    const dir = event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 1;
    if (kind === 'hue') cmdColorSession.h = (cmdColorSession.h + dir * 5 + 360) % 360;
    else if (kind === 'alpha') cmdColorSession.a = cmdColorClamp(cmdColorSession.a + dir * .01, 0, 1);
    else {
      cmdColorSession.s = cmdColorClamp(cmdColorSession.s + (event.key === 'ArrowLeft' ? -.01 : event.key === 'ArrowRight' ? .01 : 0), 0, 1);
      cmdColorSession.v = cmdColorClamp(cmdColorSession.v + (event.key === 'ArrowUp' ? .01 : event.key === 'ArrowDown' ? -.01 : 0), 0, 1);
    }
    Object.assign(cmdColorSession, cmdColorHsvToRgb(cmdColorSession.h, cmdColorSession.s, cmdColorSession.v)); cmdColorSync();
  });
}

function cmdOpenColorPicker(context, line, left, top) {
  const parsed = cmdColorParse(context.value), hsv = cmdColorRgbToHsv(parsed.r, parsed.g, parsed.b);
  const input = $('cmdText'), rows = input.value.split('\n'), lineStart = rows.slice(0, line).reduce((sum, row) => sum + row.length + 1, 0);
  cmdColorSession = { ...parsed, ...hsv, line, start: lineStart + context.valueStart, end: lineStart + context.valueEnd };
  $('cmdSuggestions').hidden = true; cmdColorPicker.hidden = false; cmdColorSync();
  placePanelInViewport(cmdColorPicker, left, top);
}

function cmdCloseColorPicker() { cmdColorSession = null; cmdColorPicker.hidden = true; }

const cmdColorPicker = $('cmdColorPicker');
cmdColorBindAxis('cmdColorSV', 'sv'); cmdColorBindAxis('cmdColorHue', 'hue'); cmdColorBindAxis('cmdColorAlpha', 'alpha');
for (const id of ['cmdColorR', 'cmdColorG', 'cmdColorB', 'cmdColorA']) $(id).addEventListener('input', () => {
  if (!cmdColorSession) return;
  const value = id === 'cmdColorA' ? cmdColorClamp(Number($(id).value) || 0, 0, 1) : cmdColorClamp(Number($(id).value) || 0, 0, 255);
  const next = { r: cmdColorSession.r, g: cmdColorSession.g, b: cmdColorSession.b, a: cmdColorSession.a };
  next[id === 'cmdColorA' ? 'a' : id.slice(-1).toLowerCase()] = value; cmdColorSetRgb(next.r, next.g, next.b, next.a);
});
$('cmdColorCancel').addEventListener('click', () => { cmdCloseColorPicker(); $('cmdText').focus(); });
$('cmdColorApply').addEventListener('click', () => {
  if (!cmdColorSession) return;
  const input = $('cmdText'); input.setRangeText(cmdColorFormat(cmdColorSession), cmdColorSession.start, cmdColorSession.end, 'end');
  cmdCloseColorPicker(); input.focus(); input.dispatchEvent(new Event('input'));
});
$('cmdHighlight').addEventListener('click', event => {
  const swatch = event.target.closest('.cmd-token-swatch');
  if (!swatch || !swatch.closest('.cmd-token-color')?.classList.contains('cmd-token-swatch-active')) return;
  const tokenElement = swatch.closest('.cmd-token');
  const lineElement = tokenElement?.parentElement;
  const line = Number(lineElement?.dataset.line) - 1;
  const tokenIndex = Number(tokenElement?.dataset.token);
  const source = $('cmdText').value.split('\n')[line];
  if (source == null || !Number.isInteger(tokenIndex)) return;
  const tokens = commandLineTokens(source), token = tokens[tokenIndex];
  const context = token && cmdColorContext(source, token.end, tokens);
  if (!context) return;
  const rect = swatch.getBoundingClientRect();
  cmdOpenColorPicker(context, line, rect.left, rect.bottom);
});
$('cmdText').addEventListener('pointermove', event => {
  const token = cmdColorTokenAtPointer(event.clientX, event.clientY);
  if (token === cmdHoveredColorToken) return;
  cmdHoveredColorToken = token;
  if (token) cmdShowColorSwatch(token);
});
$('cmdText').addEventListener('pointerleave', () => { cmdHoveredColorToken = null; });

function cmdSuggestionsFor(source, tokenIndex, valueOnly, blockDepth = 0) {
  const tokens = commandLineTokens(source);
  const head = tokens[0]?.text === '}' ? 1 : 0;
  const token = tokens[tokenIndex];
  const command = tokens[head]?.text.toLowerCase();
  const index = tokenIndex - head;
  const text = token?.text || '';
  const position = token?.start ?? tokens.at(-1)?.end ?? source.trimEnd().length;
  const end = token?.end ?? position;
  const make = (label, values, start = position, stop = end) => ({ label, values, start, end: stop });
  const bodySamples = [
    '\n  сообщить текст="Готово"\n}',
    '\n  печать текст="Результат"\n}',
    '\n  создать точка коорд=здесь\n}',
    '\n  если пусто здесь {\n    сообщить текст="Пусто"\n  }\n}',
    '\n}'
  ];
  const blockTail = () => make('Тело блока', bodySamples);
  const conditionOperators = [' == ', ' != ', ' > ', ' < ', ' >= ', ' <= '];
  // «здесь» — адрес для унарных условий, но не правая часть сравнения.
  // Его прежнее присутствие здесь подсказывало ошибочную конструкцию
  // «если число == 5 здесь {».
  const conditionValues = ['1', '0', '$значение'];
  const branchCondition = command === 'иначе-если' || command === 'иначе' && tokens[head + 1]?.text.toLowerCase() === 'если';
  const conditionStart = branchCondition && command === 'иначе' ? head + 2 : head + 1;
  const trimmed = source.trim();
  if (trimmed === '}') return make('Продолжение блока', ['} иначе-если 1 == 1 {', '} иначе {'], source.search(/\S/), source.length);
  if (command?.startsWith('$')) {
    const variable = tokens[head]?.text || '';
    const inline = variable.match(/^\$[\p{L}_][\p{L}\p{N}_]*=/u);
    if (index === 0 || variable === '$') {
      return make('Переменная', ['$значение = 0', '$текст = ""', '$коорд = здесь'], tokens[head]?.start ?? 0, tokens[head]?.end ?? source.length);
    }
    if (!token && (tokens[tokenIndex - 1]?.text === '=' || inline)) {
      return make('Значение переменной', [' 0', ' 1', ' ""', ' здесь', ' $другая'], position, position);
    }
  }
  if (!command && !trimmed && (blockDepth > 0 || /^\s{2,}/.test(source))) {
    return make('Внутри блока', [...CMD_LINE_SAMPLES.filter(sample => !sample.endsWith('{')), '}', '} иначе {'], source.length, source.length);
  }
  if (!command || index === 0) {
    if (!command && (source.trimStart().startsWith('//') || source.trim() === '}')) return null;
    if (command === 'иначе' && !branchCondition) return make('Ветка иначе', [' {', ' {\n  \n}']);
    const indent = source.match(/^\s*/)[0];
    const opens = tokens.at(-1)?.text === '{';
    const samples = opens
      ? CMD_LINE_SAMPLES.filter(sample => sample.endsWith('{'))
      : CMD_LINE_SAMPLES.map(sample => sample.endsWith('{') ? sample + '\n' + indent + '  \n' + indent + '}' : sample);
    const start = tokens[head]?.start ?? source.length;
    return make('Команда', samples, start, tokens.at(-1)?.end ?? start);
  }
  if (text === '}' || index < 0) return null;
  if (!token && tokens.at(-1)?.text === '{' && (command === 'если' || command === 'иначе-если' || branchCondition || ['повторить', 'шаблон'].includes(command))) return blockTail();
  if (command === 'иначе' && !branchCondition && !token) return make('Ветка иначе', [' {', ' {\n  \n}']);
  if ((command === 'если' || branchCondition) && !token) {
    const condition = tokens.slice(conditionStart).map(item => item.text);
    const last = condition.at(-1);
    if (last && ['==', '!=', '>', '<', '>=', '<='].includes(last)) return make('Значение условия', conditionValues.map(value => ' ' + value));
    if (!condition.length) return make('Условие', [' пусто здесь', ' занято здесь', ' нажата здесь', ' есть тип=кнопка', ' 1 == 1']);
    if (condition.length === 1 || condition.length === 2 && ['занято', 'пусто', 'нажата', 'есть'].includes(condition[0])) {
      return make('Оператор условия', conditionOperators);
    }
    if (condition.length >= 2) return make('Блок условия', [' {', ' {\n  \n}']);
  }
  if (!token && command === 'повторить' && index > 1 && tokens.at(-1)?.text !== '{') return make('Блок цикла', [' {', ' {\n  \n}']);
  if (!token && command === 'шаблон' && index > 1 && tokens.at(-1)?.text !== '{') return make('Тело шаблона', [' {', ' {\n  \n}']);
  const previous = tokens[tokenIndex - 1]?.text;
  const param = text.match(/^([\p{L}_-]+)=(.*)$/u);
  const parameterCandidates = CMD_HINT_PARAMS[command] || [];
  const hintValue = key => key === 'значение' && command === 'имя' ? CMD_HINT_VALUES.имя[0] : CMD_HINT_VALUES[key]?.[0];
  const replaceParam = parameterCandidates.filter(key => hintValue(key) !== undefined).map(key => key + '=' + hintValue(key));
  const needsPrimaryArgument =
    (['создать', 'поставить', 'добавить'].includes(command) && index < 2) ||
    (['линия', 'текст', 'камера', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) && (index === 1 || command === 'линия' && index === 2)) ||
    (['удалить', 'очистить', 'переместить', 'копировать', 'дублировать', 'заменить', 'найти', 'цвет', 'контур', 'заливка', 'слой', 'шрифт', 'имя', 'повернуть'].includes(command) && index === 1) ||
    (command === 'заменить' && previous === 'на');
  if (token && !param && !valueOnly && !needsPrimaryArgument) {
    const partialParams = parameterCandidates.filter(key => key.startsWith(text.toLowerCase()) && hintValue(key) !== undefined);
    if (partialParams.length) return make('Параметр', partialParams.map(key => key + '=' + hintValue(key)));
  }
  if (param) {
    const key = param[1].toLowerCase();
    if (valueOnly || ['тип', 'имя', 'радиус'].includes(key) || !replaceParam.length) {
      const options = key === 'значение' && command === 'имя' ? CMD_HINT_VALUES.имя : CMD_HINT_VALUES[key];
      return options ? make('Значение · ' + key, options, position + key.length + 1, end) : null;
    }
    return make('Параметр', [...new Set([key, ...parameterCandidates])].filter(key => CMD_HINT_VALUES[key]).map(key => key + '=' + CMD_HINT_VALUES[key][0]));
  }
  if (command === 'масштаб' && index === 1) {
    return make('Область масштабирования', ['камеры 1.5', 'выделение 2', 'последнее 2', '#1 2'], position, tokens.at(-1)?.end ?? end);
  }
  if (!token && command === 'ждать' && index === 1) {
    return make('Время ожидания', [' 0.1', ' 0.5', ' 1', ' 2']);
  }
  if (!token && command === 'повторить' && index === 1) {
    return make('Число повторов', [' 2 {', ' 3 {', ' 5 {', ' 10 {']);
  }
  if (!token && command === 'шаблон' && index === 1) {
    return make('Имя шаблона', [' "имя" {', ' "метка" {']);
  }
  if (!token && command === 'вызвать' && index === 1) {
    return make('Имя шаблона', [' "имя"', ' "метка"']);
  }
  if (command === 'рядом' || previous === 'рядом') return make('Координата', CMD_HINT_COORDS);
  if (!token && command === 'линия' && index === 1) {
    return make('Начало линии', ['начало=здесь', 'начало=0;0', 'начало=~1;0'].map(value => ' ' + value));
  }
  if (!token && command === 'линия' && index === 2) {
    return make('Конец линии', ['конец=здесь', 'конец=1;0', 'конец=~2;0'].map(value => ' ' + value));
  }
  if (!token && ['текст', 'камера', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) && index === 1) {
    const key = command === 'камера' ? 'к' : 'коорд';
    return make('Координата', CMD_HINT_VALUES[key].map(value => ' ' + key + '=' + value));
  }
  if (!token && ['камера', 'линия', 'текст', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) &&
      (index === 1 || command === 'линия' && index === 2)) {
    return make('Координата', CMD_HINT_COORDS.map(value => ' ' + value));
  }
  if (!token && replaceParam.length && tokens.at(-1)?.text !== '{' && !needsPrimaryArgument) {
    return make('Добавить параметр', replaceParam.map(value => ' ' + value));
  }
  if (['поставить', 'создать', 'добавить'].includes(command) && index === 1 ||
      command === 'заменить' && previous === 'на') return make('Тип объекта', token ? CMD_HINT_TYPES : CMD_HINT_TYPES.map(value => ' ' + value));
  if (command === 'сообщить' && index === 1) {
    if (/^["']/.test(text)) return make('Куда вывести сообщение', CMD_HINT_VALUES.режим.map(mode => mode + ' ' + text));
    return make('Куда вывести сообщение', CMD_HINT_VALUES.режим);
  }
  if ((command === 'если' || branchCondition) && index === (conditionStart - head)) {
    const operand = tokens[tokenIndex + 1]?.text || 'здесь';
    const coord = cmdAddress(operand) ? operand : 'здесь';
    const selector = cmdCheckConditionSelector(operand) ? operand : 'тип=кнопка';
    const stop = tokens.at(-1)?.text === '{' ? tokens.at(-2).end : tokens.at(-1).end;
    return make('Условие', ['занято ' + coord, 'пусто ' + coord, 'нажата ' + coord, 'есть ' + selector, '1 == 1'], position, stop);
  }
  if (command === 'группа' && index === 1) {
    const rest = tokens.slice(tokenIndex + 1).map(token => token.text);
    const group = rest.at(-1) || '#1';
    const selector = rest.slice(0, -1).join(' ') || 'выделение';
    const pad = token ? '' : ' ';
    return make('Действие с группой', ['добавить выбор=' + selector + ' в=&g1', 'убрать выбор=' + selector + ' в=&g1', 'создать в=&g1'].map(value => pad + value), position, tokens.at(-1)?.end ?? end);
  }
  if (command === 'группа' && index === 2 && ['добавить', 'убрать'].includes(previous)) {
    const pad = token ? '' : ' ';
    return make('Объект группы', ['выбор=выделение', 'выбор=последнее', 'выбор=0;0...2;2'].map(value => pad + value));
  }
  if (command === 'группа' && index === 3) {
    const pad = token ? '' : ' ';
    return make('Номер группы', ['в=&g1', 'в=&g2', 'в=&g3'].map(value => pad + value));
  }
  if (!token && ['контур', 'заливка'].includes(command) && index === 2) {
    return make('Цвет', CMD_HINT_VALUES.заливка.map(value => ' ' + value));
  }
  if (!token && command === 'слой' && index === 2) {
    return make('Порядок слоя', [' вверх', ' вниз']);
  }
  if (command === 'слой' && ['вверх', 'вниз'].includes(text)) return make('Порядок слоя', ['вверх', 'вниз']);
  if (['==', '!=', '>', '<', '>=', '<='].includes(text)) return make('Сравнение', ['==', '!=', '>', '<', '>=', '<=']);
  if (['+', '-', '*', '/'].includes(text)) return make('Операция', ['+', '-', '*', '/']);
  if (/^#[\da-f]{3,8}$/i.test(text) && ['контур', 'заливка'].includes(command)) return make('Цвет', CMD_HINT_VALUES.заливка);
  if (/^#\d+$/.test(text)) return make('Номер группы', [...new Set([text, ...Array.from(groupReg.keys(), n => '#' + n), '#1', '#2', '#3'])]);
  if (['ждать', 'повторить', 'повернуть', 'масштаб'].includes(command) && /^-?\d/.test(text) && !text.includes(';')) {
    const values = { ждать: ['0.1', '0.5', '1', '2'], повторить: ['2', '3', '5', '10'], повернуть: ['45', '90', '180'], масштаб: ['0.5', '1', '2'] };
    return make('Число', values[command]);
  }
  if (['камера', 'линия', 'текст', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) && (index === 1 || command === 'линия' && index === 2) ||
      ['поставить', 'создать', 'добавить'].includes(command) && index === 2 ||
      ['на', 'в'].includes(previous) && ['копировать', 'переместить', 'дублировать'].includes(command)) return make('Координата', token ? CMD_HINT_COORDS : CMD_HINT_COORDS.map(value => ' ' + value));
  if (index === 1 && ['удалить', 'очистить', 'переместить', 'копировать', 'дублировать', 'заменить', 'найти', 'цвет', 'контур', 'заливка', 'слой', 'шрифт', 'имя', 'повернуть'].includes(command)) {
    return make('Адрес объекта', token ? CMD_HINT_SELECTORS : CMD_HINT_SELECTORS.map(value => ' ' + value));
  }
  if (/[,;]|^(здесь|выделение|последнее)$|^\$/.test(text)) return make('Адрес объекта', CMD_HINT_SELECTORS);
  if (/^["']/.test(text)) return make('Текст', ['"Надпись"', '"Готово"', '""']);
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return make('Число', ['0', '1', '2', '5', '10']);
  return null;
}

let cmdAutoTimer;
let cmdActiveSuggestion = -1;

function cmdSuggestionIcon(value, label) {
  const icon = document.createElement('span');
  icon.className = 'cmd-suggestion-icon';
  icon.setAttribute('aria-hidden', 'true');
  const str = value.trim(), key = str.split('=')[0];
  const typeText = label === 'Тип объекта' || label === 'Значение · тип' ? str
    : /^(?:создать|поставить|добавить)\s+(\S+)/.exec(str)?.[1];
  const type = CMD_TYPES.get(typeText);
  if (type && type !== 'segment') {
    icon.innerHTML = generateCustomIcon(itemTpl(type === 'point' ? { kind: 'point' } : { kind: 'deco', type }), { fixed: 1.5 });
    return icon;
  }
  const swatch = /#[\da-f]{6}\b/i.exec(str);
  if (swatch) { icon.style.background = swatch[0]; icon.classList.add('cmd-swatch'); return icon; }
  icon.textContent = value.includes('\n') ? '↳' : /координат|адрес/i.test(label) ? '⌖' : /групп/i.test(label) ? '#'
    : /число|значение · размер|радиус/i.test(label) ? '123' : /текст/i.test(label) ? 'Aa'
    : str.includes('=') && key ? '=' : /команда/i.test(label) ? '›_' : '⋯';
  return icon;
}

function cmdOpenSuggestions(line, tokenIndex, valueOnly, x, y, automatic = false, offset = 0, blockDepth = 0) {
  const input = $('cmdText'), menu = $('cmdSuggestions');
  cmdCloseColorPicker();
  const rows = input.value.split('\n'), source = rows[line];
  if (source === undefined) return;
  const suggestions = cmdSuggestionsFor(source, tokenIndex, valueOnly, blockDepth);
  if (!suggestions?.values.length) { menu.hidden = true; return; }
  let values = suggestions.values;
  if (automatic) {
    const prefix = source.slice(suggestions.start, offset).trim().toLowerCase();
    values = values.filter(value => value.trim().toLowerCase().startsWith(prefix) && value.trim().toLowerCase() !== prefix);
    if (!values.length) { menu.hidden = true; return; }
  }
  const lineStart = rows.slice(0, line).reduce((sum, row) => sum + row.length + 1, 0);
  const original = input.value;
  // Первая подсказка уже выбрана и при ручном открытии: стрелки меняют её,
  // а Tab/Enter сразу применяют ожидаемый вариант.
  cmdActiveSuggestion = 0;
  menu.textContent = '';
  const title = document.createElement('strong');
  title.textContent = suggestions.label;
  menu.appendChild(title);
  for (const [valueIndex, value] of values.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    const category = suggestions.label === 'Команда' ? cmdCategory(value)
      : /цвет|заливка|контур|параметр|текст/i.test(suggestions.label) ? 'style'
      : /объект|тип/i.test(suggestions.label) ? 'create'
      : /координат|адрес/i.test(suggestions.label) ? 'camera'
      : /групп/i.test(suggestions.label) ? 'trigger' : 'control';
    button.className = 'cmd-cat-' + category + (valueIndex === cmdActiveSuggestion ? ' selected' : '');
    if (value.includes('\n')) button.classList.add('cmd-multiline');
    const caption = document.createElement('span');
    caption.className = 'cmd-suggestion-caption';
    caption.textContent = value.replace(/^\n/, '');
    button.appendChild(cmdSuggestionIcon(value, suggestions.label));
    button.appendChild(caption);
    button.addEventListener('pointerdown', event => { if (event.pointerType === 'mouse') event.preventDefault(); });
    button.addEventListener('click', () => {
      menu.hidden = true;
      if (input.value !== original) return;
      const ends = automatic && tokenIndex >= commandLineTokens(source).length ? Math.max(suggestions.end, offset) : suggestions.end;
      const replacement = source.trim() ? value : value.trimStart();
      input.setRangeText(replacement, lineStart + suggestions.start, lineStart + ends, 'end');
      input.focus();
      input.dispatchEvent(new Event('input'));
    });
    menu.appendChild(button);
  }
  menu.hidden = false;
  placePanelInViewport(menu, x, y);
  if (!automatic) menu.querySelector('button').focus({ preventScroll: true });
}

function cmdSuggestionsAtCursor(automatic = false) {
  const input = $('cmdText'), before = input.value.slice(0, input.selectionStart);
  if (automatic && (document.activeElement !== input || input.selectionStart !== input.selectionEnd)) return;
  const line = before.split('\n').length - 1, offset = before.length - (before.lastIndexOf('\n') + 1);
  const rows = input.value.split('\n'), source = rows[line], tokens = commandLineTokens(source);
  const blockDepth = rows.slice(0, line).reduce((depth, row) => commandLineTokens(row).reduce((value, token) => value + (token.text === '{' ? 1 : token.text === '}' ? -1 : 0), depth), 0);
  if (automatic && ((!source.trim() && blockDepth <= 0) || source.trimStart().startsWith('//') || offset < source.search(/\S/))) return;
  // На границе токена курсор уже начинает следующий фрагмент. Это важно для
  // подсказок после готового условия и после открывающей фигурной скобки.
  const token = tokens.findIndex(item => offset >= item.start && offset <= item.end);
  const inputBox = input.getBoundingClientRect();
  const mirrorRow = $('cmdHighlight').children[line];
  const tokenBox = mirrorRow?.querySelector('[data-token="' + token + '"]')?.getBoundingClientRect() || mirrorRow?.getBoundingClientRect() || inputBox;
  if (automatic && (tokenBox.bottom < inputBox.top || tokenBox.bottom > inputBox.bottom)) return;
  const colorContext = cmdColorContext(source, offset, tokens);
  if (colorContext) {
    cmdOpenColorPicker(colorContext, line, Math.max(inputBox.left + 8, tokenBox.left), tokenBox.bottom);
    return;
  }
  cmdCloseColorPicker();
  const equal = tokens[token]?.text.indexOf('=') ?? -1;
  cmdOpenSuggestions(line, token < 0 ? tokens.length : token, equal > 0 && offset > tokens[token].start + equal,
    Math.max(inputBox.left + 8, tokenBox.left), tokenBox.bottom, automatic, offset, blockDepth);
}
$('cmdText').addEventListener('contextmenu', event => {
  clearTimeout(cmdAutoTimer);
  const highlighted = $('cmdHighlight');
  const rect = highlighted.getBoundingClientRect();
  const line = Math.floor((event.clientY - rect.top + highlighted.scrollTop - 8) / parseFloat(getComputedStyle(highlighted).lineHeight));
  const row = highlighted.children[line];
  if (!row) return;
  const atX = element => {
    const box = element.getBoundingClientRect();
    return event.clientX >= box.left && event.clientX <= box.right;
  };
  const tokens = Array.from(row.querySelectorAll('.cmd-token'));
  const index = tokens.findIndex(atX);
  const value = tokens[index]?.querySelector('[data-value]');
  const rows = $('cmdText').value.split('\n');
  const blockDepth = rows.slice(0, line).reduce((depth, row) => commandLineTokens(row).reduce((value, token) => value + (token.text === '{' ? 1 : token.text === '}' ? -1 : 0), depth), 0);
  const source = rows[line], sourceTokens = commandLineTokens(source), colorContext = cmdColorContext(source, sourceTokens[index]?.end ?? -1, sourceTokens);
  if (colorContext) {
    event.preventDefault();
    cmdOpenColorPicker(colorContext, line, event.clientX, event.clientY);
    return;
  }
  if (!cmdSuggestionsFor(rows[line], index < 0 ? tokens.length : index, value && atX(value), blockDepth)) return;
  event.preventDefault();
  cmdOpenSuggestions(line, index < 0 ? tokens.length : index, value && atX(value), event.clientX, event.clientY, false, 0, blockDepth);
});
$('cmdHint').addEventListener('click', () => cmdSuggestionsAtCursor());
$('cmdText').addEventListener('input', event => {
  clearTimeout(cmdAutoTimer);
  if (event.isTrusted && !event.isComposing) cmdAutoTimer = setTimeout(() => cmdSuggestionsAtCursor(true), 170);
});
$('cmdText').addEventListener('keydown', event => {
  if (event.ctrlKey && event.code === 'Space') { event.preventDefault(); cmdSuggestionsAtCursor(); return; }
  const menu = $('cmdSuggestions');
  if (!cmdColorPicker.hidden && event.key === 'Escape') { event.preventDefault(); cmdCloseColorPicker(); $('cmdText').focus(); return; }
  if (menu.hidden) return;
  if (event.key === 'Escape') { event.preventDefault(); menu.hidden = true; return; }
  const buttons = Array.from(menu.querySelectorAll('button'));
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    let next = cmdActiveSuggestion + (event.key === 'ArrowDown' ? 1 : -1);
    if (cmdActiveSuggestion < 0 && event.key === 'ArrowUp') next = buttons.length - 1;
    cmdActiveSuggestion = (next + buttons.length) % buttons.length;
    buttons.forEach((button, index) => button.classList.toggle('selected', index === cmdActiveSuggestion));
    buttons[cmdActiveSuggestion].scrollIntoView({ block: 'nearest' });
  } else if (['Enter', 'Tab'].includes(event.key) && cmdActiveSuggestion >= 0) {
    event.preventDefault();
    buttons[cmdActiveSuggestion].click();
  }
});
$('cmdSuggestions').addEventListener('keydown', event => {
  if (event.key === 'Escape') { event.preventDefault(); $('cmdSuggestions').hidden = true; $('cmdText').focus(); return; }
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const buttons = Array.from($('cmdSuggestions').querySelectorAll('button'));
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    buttons[(buttons.indexOf(document.activeElement) + offset + buttons.length) % buttons.length]?.focus();
    return;
  }
  if (['Enter', 'Tab'].includes(event.key) && cmdActiveSuggestion >= 0) {
    event.preventDefault();
    $('cmdSuggestions').querySelectorAll('button')[cmdActiveSuggestion]?.click();
  }
});
document.addEventListener('pointerdown', event => {
  if (!$('cmdSuggestions').contains(event.target) && !$('cmdColorPicker').contains(event.target) && event.target !== $('cmdHint')) {
    clearTimeout(cmdAutoTimer);
    $('cmdSuggestions').hidden = true;
    cmdCloseColorPicker();
  }
});
