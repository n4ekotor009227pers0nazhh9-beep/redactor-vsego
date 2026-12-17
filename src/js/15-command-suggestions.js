const CMD_GUIDE = [
  ['Проверка и сохранение', '«Проверить» ищет ошибки во всём черновике. «Сохранить» записывает код и безопасный режим в блок, чтобы его можно было запускать проводом. «Активировать» запускает черновик. «Предпросмотр» отмечает изменения на поле до применения.'],
  ['Координаты и ошибки', 'Координаты принимаются в двух видах: X;Y и X,Y. Например, «создать круг коорд=20,20». Если в коде есть ошибки, «Активировать» не запускает блок и показывает окно ошибки; после исправления нажмите «Проверить» или активируйте его снова.'],
  ['Актуальный синтаксис', 'Цель действия задаётся типом, координатой, группой или их сочетанием: «цвет квадрат коорд=30;0 заливка=#ad2839». «#1» — номер группы, не номер объекта. Переменная задаётся строкой «$имя = выражение» и затем используется как «$имя» в условиях, координатах, параметрах и поиске; в тексте доступны формы «{имя}» и «{$имя}». Старые примеры с позиционной целью следует переписать через «коорд=», «тип=», «область=», «группа=» или название типа. Несколько условий цели выбирают их пересечение.'],
  ['Подсказки к коду', 'Варианты появляются при наборе. Клавиши ↓ и ↑ выбирают вариант, Tab или Enter применяют выделенный вариант, Esc закрывает список. После условия предлагаются операторы, значения и открывающая скобка; после «{» — тело блока с закрывающей «}», а после «}» — ветка «} иначе {». Если подсказка открылась автоматически, первым выделен верхний вариант. ПКМ по слову открывает варианты замены. Также доступны кнопка «Подсказки к коду» и Ctrl+Пробел у курсора.'],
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

const CMD_HINT_TYPES = [...new Set([
  // Все самостоятельные карточки инвентаря. «Линия» и «стрелка для
  // отрезка» намеренно не входят: они создаются отдельными командами.
  'точка', 'стрелка-вверх', 'стрелка-вниз', 'стрелка-влево', 'стрелка-вправо',
  'квадрат', 'круг', 'треугольник', 'вертикальная-палка', 'горизонтальная-палка',
  'троеточие', 'текст', 'кнопка', 'провод', 'установщик', 'группа', 'командный-блок',
  ...[...CMD_TYPES].filter(([alias, type]) => type !== 'segment' && type !== 'arrow-diag' && /[а-яё]/i.test(alias)).map(([alias]) => alias)
])];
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
  создать: ['коорд', 'текст', 'размер', 'заливка', 'контур', 'имя', 'поверх', 'выравнивание'],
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
    } else {
      const match = token.text.match(/^([\p{L}_-]+)=(.*)$/u);
      if (match) {
        const name = document.createElement('span'), val = document.createElement('span');
        name.className = 'cmd-token-param'; name.textContent = match[1];
        val.className = 'cmd-token-' + commandTokenStyle(match[2]); val.textContent = match[2];
        val.dataset.value = 'true';
        part.appendChild(name); part.appendChild(document.createTextNode('=')); part.appendChild(val);
      } else {
        part.classList.add('cmd-token-' + commandTokenStyle(token.text));
        part.textContent = token.text;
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

function cmdSuggestionsFor(source, tokenIndex, valueOnly) {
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
  const conditionValues = ['1', '0', '$значение', 'здесь'];
  const trimmed = source.trim();
  if (trimmed === '}') return make('Продолжение блока', ['} иначе {'], source.search(/\S/), source.length);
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
  if (!command && !trimmed && /^\s{2,}/.test(source)) {
    return make('Внутри блока', [...CMD_LINE_SAMPLES.filter(sample => !sample.endsWith('{')), '}', '} иначе {'], source.length, source.length);
  }
  if (!command || index === 0) {
    if (!command && (source.trimStart().startsWith('//') || source.trim() === '}')) return null;
    if (command === 'иначе') return make('Ветка иначе', [' {', ' {\n  \n}']);
    const indent = source.match(/^\s*/)[0];
    const opens = tokens.at(-1)?.text === '{';
    const samples = opens
      ? CMD_LINE_SAMPLES.filter(sample => sample.endsWith('{'))
      : CMD_LINE_SAMPLES.map(sample => sample.endsWith('{') ? sample + '\n' + indent + '  \n' + indent + '}' : sample);
    const start = tokens[head]?.start ?? source.length;
    return make('Команда', samples, start, tokens.at(-1)?.end ?? start);
  }
  if (text === '}' || index < 0) return null;
  if (!token && tokens.at(-1)?.text === '{' && ['если', 'иначе', 'повторить', 'шаблон'].includes(command)) return blockTail();
  if (command === 'иначе' && !token) return make('Ветка иначе', [' {', ' {\n  \n}']);
  if (command === 'если' && !token) {
    const condition = tokens.slice(head + 1).map(item => item.text);
    const last = condition.at(-1);
    if (last && ['==', '!=', '>', '<', '>=', '<='].includes(last)) return make('Значение условия', conditionValues.map(value => ' ' + value));
    if (condition.length === 1 || condition.length === 2 && ['занято', 'пусто', 'нажата', 'есть'].includes(condition[0])) {
      return make('Оператор условия', conditionOperators);
    }
    if (condition.length >= 2) return make('Блок условия', [' {', ' {\n  \n}']);
  }
  if (!token && command === 'повторить' && index > 1 && tokens.at(-1)?.text !== '{') return make('Блок цикла', [' {', ' {\n  \n}']);
  if (!token && command === 'шаблон' && index > 1 && tokens.at(-1)?.text !== '{') return make('Тело шаблона', [' {', ' {\n  \n}']);
  const param = text.match(/^([\p{L}_-]+)=(.*)$/u);
  const parameterCandidates = CMD_HINT_PARAMS[command] || [];
  const hintValue = key => key === 'значение' && command === 'имя' ? CMD_HINT_VALUES.имя[0] : CMD_HINT_VALUES[key]?.[0];
  const replaceParam = parameterCandidates.filter(key => hintValue(key) !== undefined).map(key => key + '=' + hintValue(key));
  if (param) {
    const key = param[1].toLowerCase();
    if (valueOnly || ['тип', 'имя', 'радиус'].includes(key) || !replaceParam.length) {
      const options = key === 'значение' && command === 'имя' ? CMD_HINT_VALUES.имя : CMD_HINT_VALUES[key];
      return options ? make('Значение · ' + key, options, position + key.length + 1, end) : null;
    }
    return make('Параметр', [...new Set([key, ...parameterCandidates])].filter(key => CMD_HINT_VALUES[key]).map(key => key + '=' + CMD_HINT_VALUES[key][0]));
  }
  const previous = tokens[tokenIndex - 1]?.text;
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
  const needsPrimaryArgument =
    (['создать', 'поставить', 'добавить'].includes(command) && index < 2) ||
    (['линия', 'текст', 'камера', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) && (index === 1 || command === 'линия' && index === 2)) ||
    (['удалить', 'очистить', 'переместить', 'копировать', 'дублировать', 'заменить', 'найти', 'цвет', 'контур', 'заливка', 'слой', 'шрифт', 'имя', 'повернуть'].includes(command) && index === 1) ||
    (command === 'заменить' && previous === 'на');
  if (!token && replaceParam.length && tokens.at(-1)?.text !== '{' && !needsPrimaryArgument) {
    return make('Добавить параметр', replaceParam.map(value => ' ' + value));
  }
  if (['поставить', 'создать', 'добавить'].includes(command) && index === 1 ||
      command === 'заменить' && previous === 'на') return make('Тип объекта', token ? CMD_HINT_TYPES : CMD_HINT_TYPES.map(value => ' ' + value));
  if (command === 'сообщить' && index === 1) {
    if (/^["']/.test(text)) return make('Куда вывести сообщение', CMD_HINT_VALUES.режим.map(mode => mode + ' ' + text));
    return make('Куда вывести сообщение', CMD_HINT_VALUES.режим);
  }
  if (command === 'если' && index === 1) {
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
  icon.textContent = /координат|адрес/i.test(label) ? '⌖' : /групп/i.test(label) ? '#'
    : /число|значение · размер|радиус/i.test(label) ? '123' : /текст/i.test(label) ? 'Aa'
    : str.includes('=') && key ? '=' : /команда/i.test(label) ? '›_' : '⋯';
  return icon;
}

function cmdOpenSuggestions(line, tokenIndex, valueOnly, x, y, automatic = false, offset = 0) {
  const input = $('cmdText'), menu = $('cmdSuggestions');
  const rows = input.value.split('\n'), source = rows[line];
  if (source === undefined) return;
  const suggestions = cmdSuggestionsFor(source, tokenIndex, valueOnly);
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
    const caption = document.createElement('span');
    caption.textContent = value.split('\n')[0].trim();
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
  const source = input.value.split('\n')[line], tokens = commandLineTokens(source);
  if (automatic && (!source.trim() || source.trimStart().startsWith('//') || offset < source.search(/\S/))) return;
  // На границе токена курсор уже начинает следующий фрагмент. Это важно для
  // подсказок после готового условия и после открывающей фигурной скобки.
  const token = tokens.findIndex(item => offset >= item.start && offset < item.end);
  const inputBox = input.getBoundingClientRect();
  const mirrorRow = $('cmdHighlight').children[line];
  const tokenBox = mirrorRow?.querySelector('[data-token="' + token + '"]')?.getBoundingClientRect() || mirrorRow?.getBoundingClientRect() || inputBox;
  if (automatic && (tokenBox.bottom < inputBox.top || tokenBox.bottom > inputBox.bottom)) return;
  const equal = tokens[token]?.text.indexOf('=') ?? -1;
  cmdOpenSuggestions(line, token < 0 ? tokens.length : token, equal > 0 && offset > tokens[token].start + equal,
    Math.max(inputBox.left + 8, tokenBox.left), tokenBox.bottom, automatic, offset);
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
  if (!cmdSuggestionsFor($('cmdText').value.split('\n')[line], index < 0 ? tokens.length : index, value && atX(value))) return;
  event.preventDefault();
  cmdOpenSuggestions(line, index < 0 ? tokens.length : index, value && atX(value), event.clientX, event.clientY);
});
$('cmdHint').addEventListener('click', () => cmdSuggestionsAtCursor());
$('cmdText').addEventListener('input', event => {
  clearTimeout(cmdAutoTimer);
  if (event.isTrusted && !event.isComposing) cmdAutoTimer = setTimeout(() => cmdSuggestionsAtCursor(true), 170);
});
$('cmdText').addEventListener('keydown', event => {
  if (event.ctrlKey && event.code === 'Space') { event.preventDefault(); cmdSuggestionsAtCursor(); return; }
  const menu = $('cmdSuggestions');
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
  if (!$('cmdSuggestions').contains(event.target) && event.target !== $('cmdHint')) {
    clearTimeout(cmdAutoTimer);
    $('cmdSuggestions').hidden = true;
  }
});
