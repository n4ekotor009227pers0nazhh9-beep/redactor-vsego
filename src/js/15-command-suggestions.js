const CMD_GUIDE = [
  ['Проверка и сохранение', '«Проверить» ищет ошибки во всём черновике. «Сохранить» записывает код и безопасный режим в блок, чтобы его можно было запускать проводом. «Выполнить сейчас» запускает черновик. «Предпросмотр» отмечает изменения на поле до применения.'],
  ['Подсказки к коду', 'Нажмите ПКМ по слову в коде. Например, в «поставить точка 1;-4» нажмите по слову «точка», чтобы выбрать круг, квадрат или другой объект. В параметре «стрелка=конец» нажмите по слову «конец», чтобы поменять наконечник. Также доступны кнопка «Подсказки к коду» и Ctrl+Пробел у курсора.'],
  ['Отладка и правка', '«Выполнить строку» запускает команду под курсором отдельно. Ей доступны значения, которые она может вычислить сама. «Выполнить до строки» запускает код с начала по строку курсора включительно. «Форматировать» выравнивает отступы. «Вставить координату» сворачивает окно до нажатия на поле.'],
  ['Файлы и библиотека', '«Скачать код» сохраняет черновик в TXT. «Копировать код» отправляет его в буфер обмена. «В библиотеку» добавляет шаблон в третью вкладку. «Загрузить код» читает файл TXT в черновик.'],
  ['Безопасный режим и консоль', 'Безопасный режим защищает сам блок и просит подтвердить массовое изменение. Нажмите на сообщение консоли, чтобы перейти на его строку. Примеры ниже вставляются у курсора.']
];
for (const [title, description] of CMD_GUIDE) {
  const section = document.createElement('section');
  const heading = document.createElement('h3'), text = document.createElement('p');
  heading.textContent = title; text.textContent = description;
  section.appendChild(heading); section.appendChild(text);
  $('cmdGuide').appendChild(section);
}

const CMD_LINE_SAMPLES = `
сообщить "Готово"
печать "Результат"
лог "Запись"
предупредить "Проверьте поле"
ошибка "Остановка"
поставить точка здесь
создать круг здесь
добавить квадрат здесь
заменить здесь на точка
линия здесь ~2;0 стрелка=конец
удалить последнее
очистить выделение
копировать 0;0...2;2 в ~3;0
дублировать последнее на ~1;0
переместить выделение на ~1;0
повернуть выделение 90
масштаб выделение 2
камера здесь
цвет последнее заливка=#1768b5
контур последнее #172b4d
заливка последнее #1768b5
текст ~1;0 "Надпись"
шрифт последнее размер=24
имя последнее "объект"
слой последнее вверх
группа добавить выделение #1
нажать здесь
зажать здесь
отжать здесь
сигнал здесь
пусть значение = 0
найти тип=кнопка
ждать 0.5
если пусто здесь {
повторить 3 {
шаблон "имя" {
вызвать "имя"
`.trim().split('\n');

const CMD_HINT_TYPES = Array.from(new Map(
  [...CMD_TYPES].filter(([alias, type]) => type !== 'segment' && /[а-яё]/i.test(alias)).map(([alias, type]) => [type, alias])
).values());
const CMD_HINT_VALUES = {
  стрелка: ['начало', 'конец', 'обе', 'нет'],
  поверх: ['true', 'false'],
  выравнивание: ['слева', 'центр'],
  режим: ['консоль', 'окно', 'оба'],
  размер: ['12', '18', '24', '36'],
  радиус: ['1', '2', '3', '5'],
  текст: ['"Надпись"', '""'],
  имя: ['"имя"', '""'],
  тип: CMD_HINT_TYPES,
  заливка: ['#1768b5', '#08794e', '#e9b229', '#ad2839', '#172b4d', '#ffffff']
};
for (const key of ['цвет', 'контур', 'обводка']) CMD_HINT_VALUES[key] = CMD_HINT_VALUES.заливка;
const CMD_HINT_PARAMS = {
  поставить: ['текст', 'размер', 'заливка', 'контур', 'имя', 'поверх', 'выравнивание'],
  линия: ['стрелка', 'заливка', 'контур'],
  цвет: ['заливка', 'контур'],
  текст: ['размер', 'выравнивание'],
  шрифт: ['размер'],
  сообщить: ['режим']
};
for (const key of ['создать', 'добавить', 'заменить']) CMD_HINT_PARAMS[key] = CMD_HINT_PARAMS.поставить;
const CMD_HINT_COORDS = ['здесь', '~1;0', '~0;1', '0;0'];
const CMD_HINT_SELECTORS = [...CMD_HINT_COORDS, 'выделение', 'последнее', '0;0...2;2', '#1', 'тип=кнопка', 'имя="имя"', 'рядом здесь радиус=2'];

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
  if (/^(~?-?\d+(?:\.\d+)?;|здесь$|выделение$|последнее$|\$|#\d+$)/i.test(text)) return 'address';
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
  if (!command || index === 0) {
    if (!command && (source.trimStart().startsWith('//') || source.trim() === '}')) return null;
    if (command === 'иначе') return null;
    const indent = source.match(/^\s*/)[0];
    const opens = tokens.at(-1)?.text === '{';
    const samples = opens
      ? CMD_LINE_SAMPLES.filter(sample => sample.endsWith('{'))
      : CMD_LINE_SAMPLES.map(sample => sample.endsWith('{') ? sample + '\n' + indent + '  \n' + indent + '}' : sample);
    const start = tokens[head]?.start ?? source.length;
    return make('Команда', samples, start, tokens.at(-1)?.end ?? start);
  }
  if (text === '{' || text === '}' || index < 0) return null;
  const param = text.match(/^([\p{L}_-]+)=(.*)$/u);
  const parameterCandidates = CMD_HINT_PARAMS[command] || [];
  const replaceParam = parameterCandidates.map(key => key + '=' + CMD_HINT_VALUES[key][0]);
  if (param) {
    const key = param[1].toLowerCase();
    if (valueOnly || ['тип', 'имя', 'радиус'].includes(key) || !replaceParam.length) {
      const options = CMD_HINT_VALUES[key];
      return options ? make('Значение · ' + key, options, position + key.length + 1, end) : null;
    }
    return make('Параметр', [...new Set([key, ...parameterCandidates])].filter(key => CMD_HINT_VALUES[key]).map(key => key + '=' + CMD_HINT_VALUES[key][0]));
  }
  if (!token && replaceParam.length && tokens.at(-1)?.text !== '{') return make('Добавить параметр', replaceParam.map(value => ' ' + value));
  const previous = tokens[tokenIndex - 1]?.text;
  if (['поставить', 'создать', 'добавить'].includes(command) && index === 1 ||
      command === 'заменить' && previous === 'на') return make('Тип объекта', CMD_HINT_TYPES);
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
    return make('Действие с группой', ['добавить ' + selector + ' ' + group, 'убрать ' + selector + ' ' + group, 'создать ' + group], position, tokens.at(-1).end);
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
  if (['камера', 'линия', 'текст', 'нажать', 'зажать', 'отжать', 'сигнал'].includes(command) && /;|^здесь$|^\$/.test(text) ||
      ['поставить', 'создать', 'добавить'].includes(command) && index === 2 ||
      ['на', 'в'].includes(previous) && ['копировать', 'переместить', 'дублировать'].includes(command)) return make('Координата', CMD_HINT_COORDS);
  if (/;|^(здесь|выделение|последнее)$|^\$/.test(text)) return make('Адрес объекта', CMD_HINT_SELECTORS);
  if (/^["']/.test(text)) return make('Текст', ['"Надпись"', '"Готово"', '""']);
  if (/^-?\d+(?:\.\d+)?$/.test(text)) return make('Число', ['0', '1', '2', '5', '10']);
  return null;
}

function cmdOpenSuggestions(line, tokenIndex, valueOnly, x, y) {
  const input = $('cmdText'), menu = $('cmdSuggestions');
  const rows = input.value.split('\n'), source = rows[line];
  if (source === undefined) return;
  const suggestions = cmdSuggestionsFor(source, tokenIndex, valueOnly);
  if (!suggestions?.values.length) { menu.hidden = true; return; }
  const lineStart = rows.slice(0, line).reduce((sum, row) => sum + row.length + 1, 0);
  const original = input.value;
  menu.textContent = '';
  const title = document.createElement('strong');
  title.textContent = suggestions.label;
  menu.appendChild(title);
  for (const value of suggestions.values) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = value.split('\n')[0];
    button.addEventListener('click', () => {
      menu.hidden = true;
      if (input.value !== original) return;
      input.setRangeText(value, lineStart + suggestions.start, lineStart + suggestions.end, 'end');
      input.focus();
      input.dispatchEvent(new Event('input'));
    });
    menu.appendChild(button);
  }
  menu.hidden = false;
  placePanelInViewport(menu, x, y);
  menu.querySelector('button').focus({ preventScroll: true });
}

function cmdSuggestionsAtCursor() {
  const input = $('cmdText'), before = input.value.slice(0, input.selectionStart);
  const line = before.split('\n').length - 1, offset = before.length - (before.lastIndexOf('\n') + 1);
  const source = input.value.split('\n')[line], tokens = commandLineTokens(source);
  const token = tokens.findIndex(item => offset >= item.start && offset <= item.end);
  const box = input.getBoundingClientRect();
  const equal = tokens[token]?.text.indexOf('=') ?? -1;
  cmdOpenSuggestions(line, token < 0 ? tokens.length : token, equal > 0 && offset > tokens[token].start + equal, box.left + 12, box.top + 26);
}
$('cmdText').addEventListener('contextmenu', event => {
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
$('cmdHint').addEventListener('click', cmdSuggestionsAtCursor);
$('cmdText').addEventListener('keydown', event => {
  if (event.ctrlKey && event.code === 'Space') { event.preventDefault(); cmdSuggestionsAtCursor(); }
});
$('cmdSuggestions').addEventListener('keydown', event => {
  if (event.key === 'Escape') { $('cmdSuggestions').hidden = true; $('cmdText').focus(); }
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
    event.preventDefault();
    const buttons = Array.from($('cmdSuggestions').querySelectorAll('button'));
    const offset = event.key === 'ArrowDown' ? 1 : -1;
    buttons[(buttons.indexOf(document.activeElement) + offset + buttons.length) % buttons.length]?.focus();
  }
});
document.addEventListener('pointerdown', event => {
  if (!$('cmdSuggestions').contains(event.target) && event.target !== $('cmdHint')) $('cmdSuggestions').hidden = true;
});
