/* ===== ПОДСКАЗКИ (долгое нажатие на кнопки) ===== */
var tooltipHideTimer = null;
function showCtrlTooltip(btn, text) {
  if (tooltipHideTimer) clearTimeout(tooltipHideTimer);
  ctrlTooltip.textContent = text; ctrlTooltip.classList.add('show');
  var r = btn.getBoundingClientRect();
  var l = Math.max(8, Math.min(r.left + r.width / 2 - ctrlTooltip.offsetWidth / 2, window.innerWidth - ctrlTooltip.offsetWidth - 8));
  var t = r.top - ctrlTooltip.offsetHeight - 10; if (t < 8) t = r.bottom + 10;
  t = clamp(t, 8, Math.max(8, window.innerHeight - ctrlTooltip.offsetHeight - 8));
  ctrlTooltip.style.left = l + 'px'; ctrlTooltip.style.top = t + 'px';
  tooltipHideTimer = setTimeout(function () { ctrlTooltip.classList.remove('show'); tooltipHideTimer = null; }, 3000);
}
function hideCtrlTooltip() { if (tooltipHideTimer) clearTimeout(tooltipHideTimer); ctrlTooltip.classList.remove('show'); }

function attachTooltip(btn, text, delay) {
  var pt = null, fired = false;
  btn.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    if (pt) clearTimeout(pt); hideCtrlTooltip(); fired = false;
    pt = setTimeout(function () { pt = null; fired = true; showCtrlTooltip(btn, text); }, delay);
  });
  function cancel() { if (pt) { clearTimeout(pt); pt = null; } }
  btn.addEventListener('contextmenu', function (e) {
    e.preventDefault(); e.stopPropagation();
    if (e.pointerType === 'touch') return;
    cancel(); showCtrlTooltip(btn, text);
  });
  btn.addEventListener('pointerup', cancel); btn.addEventListener('pointerleave', cancel); btn.addEventListener('pointercancel', cancel);
  btn.addEventListener('click', function (e) { if (fired) { fired = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
}
var toolNames = {
  'arrow-up': 'Стрелка вверх', 'arrow-down': 'Стрелка вниз', 'arrow-left': 'Стрелка влево', 'arrow-right': 'Стрелка вправо',
  'arrow-diag': 'Стрелка для отрезка', 'point': 'Точка', 'dots': 'Троеточие', 'dots-9': 'Девять точек', 'square': 'Квадрат', 'circle': 'Круг', 'triangle': 'Треугольник',
  'star': 'Пятиконечная звезда', 'diamond': 'Ромб', 'plus': 'Плюс', 'right-triangle': 'Прямоугольный треугольник',
  'stick-vert': 'Вертикальная палка', 'stick-horiz': 'Горизонтальная палка', 'text': 'Создать текст',
  'rotate': 'Вращение',
  'button': 'Кнопка', 'wire': 'Синий блок провода', 'inverter': 'Инвертирующий блок', 'memory': 'Блок памяти', 'magnet': 'Магнит', 'drill': 'Бур', 'piston': 'Поршень', 'slime': 'Блок слизи', 'installer': 'Установщик блоков', 'group': 'Группы блоков', 'command': 'Командный блок', 'world': 'Мировой триггер', 'select': 'Выделение', 'color': 'Цвета объектов'
};
var tabNames = { tools: 'Инструменты', triggers: 'Триггеры и действия', custom: 'Создать свои объекты' };
document.querySelectorAll('.deco-btn[data-deco], .deco-btn[data-action]').forEach(function (btn) {
  var k = btn.dataset.deco || btn.dataset.action;
  if (toolNames[k]) attachTooltip(btn, toolNames[k], 450);
});
document.querySelectorAll('.tab-btn').forEach(function (btn) { attachTooltip(btn, tabNames[btn.dataset.tab], 450); });

function setupCtrlButton(btn, text, action) {
  attachTooltip(btn, text, 500);
  btn.addEventListener('click', action);
}
setupCtrlButton($('btnIn'), 'Приблизить', function () { zoomAt(window.innerWidth / 2, window.innerHeight / 2, ZOOM_STEP); });
setupCtrlButton($('btnOut'), 'Отдалить', function () { zoomAt(window.innerWidth / 2, window.innerHeight / 2, 1 / ZOOM_STEP); });
setupCtrlButton($('btnReset'), 'Центрировать поле', function () { centerOn(0, 0, 1); });
setupCtrlButton(btnGotoLast, 'Перейти к последнему', goToLastPlaced);

/* ===== ИНСТРУМЕНТЫ ===== */
document.querySelectorAll('.deco-btn[data-deco]').forEach(function (b) { b.addEventListener('click', function () { setPlacementMode(b.dataset.deco); }); });
$('btnSelect').addEventListener('click', function () { setSelectMode(!selectMode); });
btnColor.addEventListener('click', function () { setPlacementMode('color'); });

$('btnClear').addEventListener('click', function () {
  showConfirm('Очистить?', 'Все объекты будут удалены.', function () {
    if (editorTarget) closeEditor(false);
    var op = new Map(points), os = segments.slice(), od = new Map(decorations);
    points.clear(); segments = []; decorations.clear();
    firstPoint = null; secondPoint = null; selectedLabelKey = null; selectedDecoKey = null;
    selectMode = false; selectCorner1 = null; selectCorner2 = null; moveMode = false; moveDrag = null;
    placementMode = null; activeArrowSeg = null; wireStartDeco = null; wireEndDeco = null;
    clearFieldAction();
    lastPlaced = null; lastPlacedTxtKey = null; pendingPaste = null; pasteDrag = null; pendingCustom = null;
    previewSet.clear(); allPreview = false;
    pushHistory({ type: 'CLEAR', points: op, segments: os, decos: od, target: null });
    hideDeleteLayer(); hideSelectOverlay(); pasteOverlay.classList.remove('show'); customOverlay.classList.remove('show');
    updateButtonStates(); render();
  }, 'Очистить');
});

/* ===== ИНФОРМАЦИЯ ===== */
const INFO_TEXTS = {
  tools: {
    t: 'Инструменты',
    x: [
      'Размещение. Выберите точку, фигуру, стрелку или текст и нажмите на поле. Точки и текст ставятся с шагом в половину клетки.',
      'Отрезок. Когда инструмент размещения не выбран, укажите два конца и нажмите на один из них ещё раз. Чтобы добавить наконечник, выберите «Стрелка для отрезка», нажмите на отрезок, затем на нужный конец.',
      'Один объект. ПКМ на компьютере или удержание на телефоне открывает меню. «Переместить» включает перетаскивание одного объекта, «Копировать» показывает копию перед вставкой, «+ Новый объект» сохраняет шаблон в третью вкладку. Ниже находятся действия с группами.',
      'Область. Инструмент «Выделение» позволяет указать два угла и работать сразу с несколькими объектами. Кнопки справа меняют масштаб, возвращают вид к началу координат или к последнему созданному объекту.'
    ].join('\n\n')
  },
  triggers: {
    t: 'Триггеры и действия',
    x: [
      'Кнопка отправляет сигнал при нажатии и удержании. Сигнал идёт к соседним узлам и по синим стрелкам, которые можно начать из меню кнопки или нарисовать между узлами.',
      'Синий блок провода соединяется с другими узлами синими стрелками. Начните протягивание из меню блока, затем выберите второй узел. Кнопка тоже может быть источником сигнала по стрелке. Общая привязка точек к центрам синих блоков включается в параметрах любого такого блока. У стрелки можно менять скорость и слой, а параметры отображения показывают номер слоя или скорость.',
      'Установщик при сигнале ставит предмет в заданную клетку. В «Настройках» выберите клетку и предмет. «Предварительное действие» показывает результат на поле.',
      'Группы блоков управляют группами и родительскими связями. Номер группы начинается с #. В настройках можно выбрать родительскую и подчинённые группы.',
      'Командный блок выполняет сохранённый код при сигнале. Откройте «Настройки», чтобы проверить черновик, посмотреть результат или выполнить код вручную. Инструкция с примерами находится под полем кода.'
    ].join('\n\n')
  },
  custom: {
    t: 'Свои объекты',
    x: [
      'Здесь находятся ваши шаблоны. Чтобы добавить один объект, откройте его меню на поле и нажмите «+ Новый объект». Чтобы сохранить композицию, выделите несколько объектов и нажмите «Новый объект».',
      'Установка. Выберите шаблон, дважды нажмите в одну клетку и нажмите «Установить». В меню ячейки можно переименовать шаблон, изменить фон, создать его копию или удалить.',
      'Шаблон командного блока появляется здесь после сохранения в библиотеку из редактора кода. Чтобы добавить обычный командный блок, откройте вкладку триггеров.'
    ].join('\n\n')
  }
};
const EDITOR_GUIDE = [
  'Редактор поля. Создавайте фигуры, надписи и связи, объединяйте объекты в группы и управляйте сигналами. Работа на поле сохраняется в этом браузере.',
  'Начало работы. На первой вкладке выберите инструмент и нажмите на поле. На второй находятся кнопки, провода, установщик, группы и командный блок. На третьей хранятся ваши шаблоны. Кнопка i в каждой вкладке открывает её справку.',
  'Правка. Откройте меню объекта ПКМ или удержанием. Оттуда можно переместить объект, подготовить копию, сохранить шаблон или изменить группы. Для нескольких объектов используйте выделение.',
  'Импорт текста. Скопируйте команды поля или выделенной области и передайте другому игроку. Вставьте полученный код или откройте TXT, затем выберите исходные координаты или новое место.',
  'Что добавилось в v5. Командные блоки поддерживают условия, циклы, ожидание, переменные и шаблоны. В редакторе кода можно посмотреть примеры, заменить команду или аргумент через ПКМ и увидеть результат до запуска. В истории действий доступны экспорт и просмотр файла.'
];
document.querySelectorAll('.info-btn').forEach(function (btn) {
  btn.addEventListener('click', function (e) {
    e.stopPropagation();
    var i = INFO_TEXTS[btn.dataset.info]; if (i) showInfo(i.t, i.x);
  });
});
infoOk.addEventListener('click', function () { infoModal.classList.remove('show'); });
infoModal.addEventListener('pointerdown', function (e) { if (e.target === infoModal) infoModal.classList.remove('show'); });
btnAbout.addEventListener('click', function () {
  $('aboutText').textContent = EDITOR_GUIDE.join('\n\n');
  $('aboutText').scrollTop = 0;
  aboutModal.classList.add('show');
});
aboutOk.addEventListener('click', function () { aboutModal.classList.remove('show'); });
aboutModal.addEventListener('pointerdown', function (e) { if (e.target === aboutModal) aboutModal.classList.remove('show'); });

/* ===== ВКЛАДКИ ===== */
var tabBtns = document.querySelectorAll('.tab-btn'), panels = document.querySelectorAll('.panel-content');
tabBtns.forEach(function (btn) {
  btn.addEventListener('click', function () {
    tabBtns.forEach(function (b) { b.classList.remove('active'); });
    panels.forEach(function (p) { p.classList.remove('active'); });
    btn.classList.add('active');
    $(btn.dataset.tab === 'tools' ? 'decoPanel' : (btn.dataset.tab === 'triggers' ? 'triggersPanel' : 'customPanel')).classList.add('active');
  });
});
function fillEmpties(panelId) {
  var p = $(panelId);
  for (var n = p.children.length; n < 100; n++) { var e = document.createElement('div'); e.className = 'deco-empty'; p.appendChild(e); }
}

/* ===== ЛОГИ ===== */
btnShowLogs.addEventListener('click', function () {
  renderLogs(); logOverlay.classList.add('show');
  if (!logBox.classList.contains('minimized')) { logBox.style.transform = 'translate(-50%, -50%)'; logBox.style.left = '50%'; logBox.style.top = '50%'; }
});
function closeLogWindow() {
  logOverlay.classList.remove('show');
  if (logBox.classList.contains('minimized')) { logBox.classList.remove('minimized'); logOverlay.classList.remove('minimized'); }
}
logCloseBtn.addEventListener('click', closeLogWindow);
logCloseBtnBottom.addEventListener('click', closeLogWindow);
logOverlay.addEventListener('pointerdown', function (e) { if (e.target === logOverlay) closeLogWindow(); });
logToggleBtn.addEventListener('click', function (e) {
  e.stopPropagation();
  var m = logBox.classList.toggle('minimized'); logOverlay.classList.toggle('minimized', m);
});
$('logScrollTop').addEventListener('click', function () { if (!actionLogs.length) showLogError(); else logContent.scrollTop = 0; });
$('logScrollBottom').addEventListener('click', function () { if (!actionLogs.length) showLogError(); else logContent.scrollTop = logContent.scrollHeight; });
logContent.addEventListener('click', function (e) {
  if (!e.target.classList.contains('log-btn-go')) return;
  var x = parseFloat(e.target.getAttribute('data-x')), y = parseFloat(e.target.getAttribute('data-y'));
  if (!isNaN(x) && !isNaN(y)) { closeLogWindow(); centerOn(x, y, 2.0); }
});
logSearchBtn.addEventListener('click', renderLogs);
logSearchClear.addEventListener('click', function () { logSearchInput.value = ''; renderLogs(); });
logSearchInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); renderLogs(); } });

var isDraggingLog = false, slX, slY, slL, slT;
logDragHeader.addEventListener('pointerdown', function (e) {
  if (e.button !== 0) return;
  if (e.target.closest('.log-icon-btn')) return;
  e.preventDefault(); isDraggingLog = true; logBox.classList.add('dragging');
  slX = e.clientX; slY = e.clientY;
  var r = logBox.getBoundingClientRect(); slL = r.left; slT = r.top;
  logBox.style.left = slL + 'px'; logBox.style.top = slT + 'px'; logBox.style.transform = 'none';
  logDragHeader.setPointerCapture(e.pointerId);
});
logDragHeader.addEventListener('pointermove', function (e) {
  if (!isDraggingLog) return;
  var nl = Math.max(0, Math.min(slL + e.clientX - slX, window.innerWidth - logBox.offsetWidth));
  var nt = Math.max(0, Math.min(slT + e.clientY - slY, window.innerHeight - logBox.offsetHeight));
  logBox.style.left = nl + 'px'; logBox.style.top = nt + 'px';
});
function stopLogDrag(e) {
  if (!isDraggingLog) return;
  isDraggingLog = false; logBox.classList.remove('dragging');
  try { logDragHeader.releasePointerCapture(e.pointerId); } catch (_) {}
}
logDragHeader.addEventListener('pointerup', stopLogDrag);
logDragHeader.addEventListener('pointercancel', stopLogDrag);

