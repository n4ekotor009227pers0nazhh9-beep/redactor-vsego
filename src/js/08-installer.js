/* ===== УСТАНОВЩИК БЛОКОВ И ГРУППЫ БЛОКОВ: ОКНО НАСТРОЕК ===== */
// шаблон-описание предмета для иконки (одиночный предмет стоит в точке 0,0)
function itemTpl(item) {
  if (item.kind === 'custom') return item.tpl;
  if (item.kind === 'point') return { points: [{ gx: 0, gy: 0, color: '#000' }], segments: [], decorations: [] };
  return { points: [], segments: [], decorations: [{ gx: 0, gy: 0, type: item.type, text: null, color: null, strokeColor: null, isActive: false }] };
}
function resetInstBoxPos() { instBox.style.left = '50%'; instBox.style.top = '50%'; instBox.style.transform = 'translate(-50%, -50%)'; }
function updateInstUI() {
  var s = instSession; if (!s) return;
  if (s.mode === 'world') {
    $('placeTree').hidden = true; $('groupTree').hidden = true; $('worldTree').hidden = false;
    return;
  }
  $('worldTree').hidden = true;
  var isG = (s.mode === 'group');
  const draft = { ...s.dec, tg: s.tg, item: s.item, gopt: s.gopt, g1: s.g1, g2: s.g2, targets: s.targets };
  $('instActivate').disabled = $('groupActivate').disabled = !triggerHasPreview(draft);
  $('placeTree').hidden = isG;
  $('groupTree').hidden = !isG;
  if (isG) {
    $('instConnectRow').style.display = 'none'; $('instTextRow').style.display = 'none';
    var g = s.gopt;
    const targets = targetObjs(s.targets);
    $('targetList').hidden = !g.next || !targets.length;
    $('targetEntries').replaceChildren();
    for (const obj of targets) {
      const row = document.createElement('div'), pos = objCenter(obj);
      const name = obj.isLabel ? 'Подпись' : obj.ax != null ? (obj.isWire ? 'Синяя стрелка провода' : 'Отрезок') :
        obj.type ? DECO_NAMES[obj.type] : 'Точка';
      row.textContent = name + ' ' + fmtXY(pos.gx, pos.gy);
      const remove = mkBtn('Убрать', '#e53935', '#fff', () => {
        s.targets = s.targets.filter(id => id !== oidOf(obj));
        updateInstUI();
      });
      row.append(remove);
      $('targetEntries').append(row);
    }
    $('instGrpPicked').textContent = 'Область: ' + (s.g1 && s.g2 ? fmtXY(s.g1.gx, s.g1.gy) + ' — ' + fmtXY(s.g2.gx, s.g2.gy) : 'не задана') + ' · Объектов в списке: ' + targets.length;
    $('instGrpTotal').textContent = s.reg.size;
    const list = $('groupEntries');
    list.textContent = '';
    if (!s.reg.size) list.textContent = 'Групп пока нет';
    else {
      list.className = 'group-chip-list';
      const triggerGroups = new Set(s.dec.groups || []);
      [...s.reg.keys()].sort((a, b) => a - b).forEach(num => {
        const chip = makeGroupChip(s.reg, num, false, triggerGroups.has(num));
        chip.disabled = true;
        list.append(chip);
      });
      const configured = [...triggerGroups].filter(num => s.reg.has(num)).sort((a, b) => a - b);
      $('instGrpSummary').textContent = configured.length
        ? 'Группы триггера: ' + configured.map(num => {
          const role = groupRole(s.reg, num);
          return '#' + num + (role.parent != null ? ' · подчинённая #' + role.parent : role.hasChildren ? ' · родительская' : '');
        }).join(', ')
        : 'Группы триггера пока не выбраны.';
    }
    if (!s.reg.size) $('instGrpSummary').textContent = 'Группы триггера пока не выбраны.';
    $('clearGroupArea').hidden = !g.next || !s.g1;
    $('instGrpPicked').hidden = !g.next;
    $('instGrpNext').checked = !!g.next;
    $('instGrpNextBtns').style.display = g.next ? 'flex' : 'none';
    $('instGrpParent').checked = !!g.parentOn;
    $('instGrpParentBox').style.display = g.parentOn ? 'flex' : 'none';
    $('instGrpParentTxt').textContent = g.parent != null ? 'Родительская группа: #' + g.parent : 'Родительская группа не выбрана';
    var sb = g.subs.slice().sort(function (a, b) { return a - b; });
    $('instGrpSubsTxt').textContent = sb.length ? 'Подчиняемые: ' + sb.map(function (n) { return '#' + n; }).join(', ') : 'Подчиняемые группы не выбраны';
    return;
  }
  instCoords.textContent = s.tg ? 'Клетка: (' + s.tg.gx + '; ' + s.tg.gy + ')' : 'Клетка не выбрана';
  var it = s.item;
  $('instItemName').textContent = it ? itemText(it) : 'Не выбран';
  instPreview.hidden = !it;
  var isPt = !!(it && it.kind === 'point'), isTx = !!(it && it.kind === 'deco' && it.type === 'text');
  $('instOptions').hidden = !isPt && !isTx;
  if (it) {
    // одиночный предмет: окно ровно 1,5 x 1,5 клетки, предмет по центру в натуральную величину;
    // свой объект: подгоняется по размеру и центрируется (не меньше 1,5 клетки)
    instPreview.innerHTML = generateCustomIcon(itemTpl(it), it.kind === 'custom' ? { minSide: 1.5 } : { fixed: 1.5 });
    instPreview.style.borderStyle = 'solid';
    instPreview.style.background = (it.kind === 'custom' && it.tpl.groupColor) ? it.tpl.groupColor : '#e0e0e0';
  } else {
    instPreview.innerHTML = ''; instPreview.style.borderStyle = 'dashed'; instPreview.style.background = '#f9f9f9';
  }
  // точка: галочка соединения и текст; текст: только ввод текста
  $('instConnectRow').style.display = isPt ? 'flex' : 'none';
  $('instConnect').checked = isPt && !!it.connect;
  $('instTextRow').style.display = (isPt || isTx) ? 'block' : 'none';
  $('instTextLbl').textContent = 'Введите текст (базово - ' + (isTx ? 'txt' : '1') + '):';
  $('instTextInput').value = ((isPt || isTx) && it.text != null) ? it.text : '';
}
function openInstSettings(dec) {
  var isG = (dec.type === 'group'), isWorld = (dec.type === 'world');
  instSession = {
    dec: dec, mode: isWorld ? 'world' : isG ? 'group' : 'inst',
    tg: dec.tg ? { gx: dec.tg.gx, gy: dec.tg.gy } : null, item: dec.item ? safeClone(dec.item) : null,
    reg: cloneReg(groupReg), gopt: safeClone(dec.gopt || defaultGopt()),
    g1: safeClone(dec.g1 || null), g2: safeClone(dec.g2 || null), targets: (dec.targets || []).slice()
  };
  showSettingsPage(isWorld ? 'worldSettings' : isG ? 'instList' : 'instPlacement');
  $('instOptions').open = true;
  instBox.querySelector('.log-title').textContent = isWorld ? 'Мировой триггер' : isG ? 'Группы блоков' : 'Установщик блоков';
  instBox.classList.remove('minimized'); instOverlay.classList.remove('minimized');
  resetInstBoxPos(); updateInstUI();
  instOverlay.classList.add('show');
}
function closeInstSession() {
  instSession = null; instPick = null;
  closeGrpDialog();
  instOverlay.classList.remove('show'); instOverlay.classList.remove('minimized'); instBox.classList.remove('minimized');
  instPickOverlay.classList.remove('show'); resetFloatingPanel(instPickActions);
  closeInvPicker();
  resetInstBoxPos(); render();
}
function endInstPick() {
  instPick = null;
  instPickOverlay.classList.remove('show'); resetFloatingPanel(instPickActions);
  instBox.classList.remove('minimized'); instOverlay.classList.remove('minimized');
  resetInstBoxPos(); updateInstUI(); render();
}
$('instToggleBtn').addEventListener('click', function (e) {
  e.stopPropagation();
  if (instPick) { endInstPick(); return; }
  var m = instBox.classList.toggle('minimized'); instOverlay.classList.toggle('minimized', m);
});
$('instWhereBtn').addEventListener('click', () => beginInstPick('cell'));
function beginInstPick(mode) {
  if (!instSession) return;
  instBox.classList.add('minimized'); instOverlay.classList.add('minimized');
  instBox.style.transform = 'none';
  instBox.style.left = Math.max(0, (window.innerWidth - 280) / 2) + 'px';
  instBox.style.top = 'calc(120px + env(safe-area-inset-top, 0px))';
  closePaste(); closeCustomPlacement();
  if (selectMode) setSelectMode(false);
  placementMode = null; firstPoint = null; secondPoint = null; updateButtonStates();
  instPick = { mode, gx: null, gy: null, clickCount: 0 };
  if (mode === 'objects') instPick.sel = new Set(targetObjs(instSession.targets));
  $('instPickHint').textContent = mode === 'objects' ? 'Выбрано: ' + instPick.sel.size :
    mode === 'area' ? 'Первый угол · два нажатия' : 'Клетка: два нажатия';
  resetFloatingPanel(instPickActions); instPickOverlay.classList.add('show');
  render();
}
$('instPickCancel').addEventListener('click', function (e) { e.stopPropagation(); endInstPick(); });
$('instPickConfirm').addEventListener('click', function (e) {
  e.stopPropagation();
  if (!instPick || !instSession) return;
  if (instPick.mode === 'objects') {
    instSession.targets = Array.from(instPick.sel, ensureOid);
    endInstPick(); return;
  }
  if (instPick.gx == null || instPick.clickCount < 2) { showInfo('Ещё клик', 'Кликните второй раз в ту же клетку: появится «2/2».'); return; }
  const cell = { gx: instPick.gx, gy: instPick.gy };
  if (instPick.mode === 'area') {
    instSession.g1 = instPick.first;
    instSession.g2 = cell;
  } else instSession.tg = cell;
  endInstPick();
});
$('instWhatBtn').addEventListener('click', function () { if (instSession) openInvPicker(); });
// галочка «Соединить с ближайшими точками» записывается сразу в рабочую копию
$('instConnect').addEventListener('change', function () {
  if (instSession && instSession.item && instSession.item.kind === 'point') instSession.item.connect = this.checked;
});
// текст предмета сохраняется ТОЛЬКО по кнопке «Ок»; без неё он не запишется
$('instTextInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('instTextOk').click(); } });
$('instTextOk').addEventListener('click', function () {
  var b = this;
  if (instSession && instSession.item) {
    var tv = $('instTextInput').value;
    instSession.item.text = tv === '' ? null : tv;
  }
  try { $('instTextInput').blur(); } catch (_) {}
  b.textContent = '✓';
  setTimeout(function () { b.textContent = 'Ок'; }, 800);
});

/* --- настройки триггера «Группы блоков» --- */
// «Добавить группу»: окно со всеми созданными группами и полем новой группы (создаётся по «Ок», применяется по «Готово»)
$('instGrpAddBtn').addEventListener('click', function () {
  var s = instSession; if (!s || s.mode !== 'group') return;
  openGrpDialog({
    mode: 'create', title: 'Добавить группу', reg: cloneReg(s.reg), allowNew: true,
    listFn: function (d) { return Array.from(d.reg.keys()); },
    onDone: function (r) { s.reg = r.reg; updateInstUI(); }
  });
});
// «Удалить группу»: тап по группе → «Вы точно хотите удалить эту группу?»; она пропадёт и у всех объектов (после «Готово» в окне триггера)
$('instGrpDelBtn').addEventListener('click', function () {
  var s = instSession; if (!s || s.mode !== 'group') return;
  openGrpDialog({
    mode: 'delete', title: 'Выберите группу, которую хотите удалить', reg: s.reg, hideDone: true,
    listFn: function (d) { return Array.from(d.reg.keys()); },
    confirmTitle: 'Удалить группу?', confirmText: 'Вы точно хотите удалить эту группу? Она будет убрана у всех объектов.',
    onPick: function (n) {
      s.reg.delete(n);
      s.reg.forEach(function (v) { if (v.parent === n) v.parent = null; });
      if (s.gopt.parent === n) s.gopt.parent = null;
      s.gopt.subs = s.gopt.subs.filter(function (x) { return x !== n; });
      updateInstUI();
    }
  });
});
$('instGrpHelp').addEventListener('click', function () {
  showInfo('Инструкция по группам', 'Золотой чип — обычная группа, малиновый — родительская, белый — подчинённая. Чёрная обводка показывает группы, настроенные у этого триггера. Список содержит все существующие группы и прокручивается по горизонтали; сводка под ним показывает выбранные группы и их роль. Для иерархии сначала выберите родительскую группу, затем минимум две подчинённые. Циклические связи запрещены.');
});
$('instGrpNext').addEventListener('change', function () {
  if (!instSession || instSession.mode !== 'group') return;
  instSession.gopt.next = this.checked; updateInstUI();
});
$('instGrpAreaBtn').addEventListener('click', () => beginInstPick('area'));
$('instGrpObjBtn').addEventListener('click', () => beginInstPick('objects'));
$('clearGroupArea').addEventListener('click', () => {
  instSession.g1 = instSession.g2 = null;
  updateInstUI();
});
$('instGrpParent').addEventListener('change', function () {
  if (!instSession || instSession.mode !== 'group') return;
  instSession.gopt.parentOn = this.checked; updateInstUI();
});
// «Родительская группа»: выбор одной группы из существующих (без поля новой группы)
$('instGrpParentBtn').addEventListener('click', function () {
  var s = instSession; if (!s || s.mode !== 'group') return;
  openGrpDialog({
    mode: 'parent', title: 'Выберите родительскую группу из существующих', reg: s.reg, multi: false,
    preSel: s.gopt.parent != null ? [s.gopt.parent] : [],
    listFn: function (d) { return Array.from(d.reg.keys()); },
    onDone: function (r) {
      var p = r.sel[0];
      if (p == null) return;
      s.gopt.parent = p;
      var anc = ancestorsOf(s.reg, p);
      s.gopt.subs = s.gopt.subs.filter(function (x) { return x !== p && !anc.has(x); });
      updateInstUI();
    }
  });
});
// «Список подчиняемых групп»: от 2 до всех возможных (сама родительская группа и её родители не показываются)
$('instGrpSubsBtn').addEventListener('click', function () {
  var s = instSession; if (!s || s.mode !== 'group') return;
  var p = s.gopt.parent;
  if (p == null) { showInfo('Сначала родительская группа', 'Нажмите «Родительская группа» и выберите группу, затем выберите подчиняемые.'); return; }
  openGrpDialog({
    mode: 'subs', title: 'Выберите подчиняемые группы (минимум 2)', reg: s.reg, multi: true,
    preSel: s.gopt.subs, emptyText: 'Нет доступных групп. Создайте ещё группы.',
    listFn: function (d) {
      var anc = ancestorsOf(d.reg, p), a = [];
      d.reg.forEach(function (v, k) { if (k !== p && !anc.has(k)) a.push(k); });
      return a;
    },
    onDone: function (r) { s.gopt.subs = r.sel; updateInstUI(); }
  });
});
function requestCloseInstSettings() {
  const draft = instSession;
  if (!draft) return;
  const original = draft.dec;
  const changed = draft.mode === 'group'
    ? JSON.stringify([draft.g1, draft.g2, draft.targets, draft.gopt, Array.from(draft.reg)]) !==
      JSON.stringify([original.g1 || null, original.g2 || null, original.targets || [], original.gopt || defaultGopt(), Array.from(groupReg)])
    : JSON.stringify([draft.tg, draft.item]) !== JSON.stringify([original.tg || null, original.item || null]);
  if (changed) {
    showConfirm('Сохранить настройки?', 'Можно сохранить настройки или выйти без сохранения.', closeInstSession, 'Выйти без сохранения');
    $('confirmSave').hidden = false;
    $('confirmSave').onclick = () => {
      confirmEl.classList.remove('show'); confirmAction = confirmCancelAction = null;
      $('instDone').click();
    };
  }
  else closeInstSession();
}
$('instExit').addEventListener('click', requestCloseInstSettings);
$('instCloseBtn').addEventListener('click', requestCloseInstSettings);
// «Готово» у группы: проверяет родителя и подчиняемых, применяет реестр групп, связи и удаление групп у объектов
function finishGroup(s) {
  var dec = s.dec, g = s.gopt;
  if (g.parent != null && !s.reg.has(g.parent)) g.parent = null;
  g.subs = g.subs.filter(function (n) { return s.reg.has(n) && n !== g.parent; });
  if (!groupGraphValid(s.reg) || (g.parentOn && !triggerHierarchyValid(s.reg, g.parent, g.subs))) { showInfo('Неверная иерархия', 'Нельзя создать циклическую связь между группами.'); return; }
  if (g.parentOn) {
    if (g.parent == null) { showInfo('Не выбрана родительская группа', 'Нажмите «Родительская группа» и выберите группу из существующих.'); return; }
    if (g.subs.length < 2) { showInfo('Мало подчиняемых групп', 'Нажмите «Список подчиняемых групп» и выберите минимум 2 группы.'); return; }
  }
  if (decorations.get(key(dec.gx, dec.gy)) === dec) {
    var og = safeClone(dec.gopt || defaultGopt()), ng = safeClone(g);
    var regO = regSnap();
    var draft = cloneReg(s.reg);
    if (og.parentOn && og.parent != null) og.subs.forEach(function (n) { var e = draft.get(n); if (e && e.parent === og.parent) e.parent = null; });
    if (ng.parentOn && ng.parent != null) ng.subs.forEach(function (n) { var e = draft.get(n); if (e) e.parent = ng.parent; });
    var removed = [];
    groupReg.forEach(function (v, k) { if (!draft.has(k)) removed.push(k); });
    var objs = [];
    if (removed.length) {
      var strip = function (o) {
        var cur = o.groups || [], nw = cur.filter(function (n) { return removed.indexOf(n) === -1; });
        if (nw.length !== cur.length) { objs.push({ obj: o, o: cur.slice(), n: nw }); o.groups = nw; }
      };
      allObjs().forEach(strip);
    }
    groupReg = draft;
    normalizeGroupMembership(groupReg);
    var regN = regSnap();
    var changed = JSON.stringify([og, regO, dec.g1, dec.g2, dec.targets || []]) !== JSON.stringify([ng, regN, s.g1, s.g2, s.targets]) || objs.length > 0;
    dec.gopt = safeClone(ng);
    if (changed) {
      var ar = dec.g1 ? safeClone(dec.g1) : null, br = dec.g2 ? safeClone(dec.g2) : null;
      pushHistory({ type: 'EDIT_GROUP', dec: dec, o: { g1: ar, g2: br, gopt: og, targets: (dec.targets || []).slice() }, n: { g1: s.g1, g2: s.g2, gopt: ng, targets: s.targets.slice() },
        regO: regO, regN: regN, objs: objs, target: { gx: dec.gx, gy: dec.gy } });
      dec.g1 = safeClone(s.g1); dec.g2 = safeClone(s.g2); dec.targets = s.targets.slice();
    }
  }
  closeInstSession();
}
$('instDone').addEventListener('click', function () {
  var s = instSession; if (!s) return;
  if (s.mode === 'world') { closeInstSession(); return; }
  if (s.mode === 'group') { finishGroup(s); return; }
  var dec = s.dec;
  if (decorations.get(key(dec.gx, dec.gy)) === dec) {
    var oldTg = dec.tg ? safeClone(dec.tg) : null, oldItem = dec.item ? safeClone(dec.item) : null;
    var newTg = s.tg ? safeClone(s.tg) : null, newItem = s.item ? safeClone(s.item) : null;
    if (JSON.stringify([oldTg, oldItem]) !== JSON.stringify([newTg, newItem])) {
      dec.tg = safeClone(newTg); dec.item = safeClone(newItem);
      pushHistory({ type: 'EDIT_INSTALLER', dec: dec, oldTg: oldTg, newTg: newTg, oldItem: oldItem, newItem: newItem, target: { gx: dec.gx, gy: dec.gy } });
    }
  }
  closeInstSession();
});

// перетаскивание окна настроек за шесть точек / заголовок
(function () {
  var hd = $('instDragHeader'), drag = false, sx, sy, sl, st;
  hd.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    if (e.target.closest('.log-icon-btn')) return;
    e.preventDefault(); drag = true; instBox.classList.add('dragging');
    sx = e.clientX; sy = e.clientY;
    var r = instBox.getBoundingClientRect(); sl = r.left; st = r.top;
    instBox.style.left = sl + 'px'; instBox.style.top = st + 'px'; instBox.style.transform = 'none';
    hd.setPointerCapture(e.pointerId);
  });
  hd.addEventListener('pointermove', function (e) {
    if (!drag) return;
    instBox.style.left = Math.max(0, Math.min(sl + e.clientX - sx, window.innerWidth - instBox.offsetWidth)) + 'px';
    instBox.style.top = Math.max(0, Math.min(st + e.clientY - sy, window.innerHeight - instBox.offsetHeight)) + 'px';
  });
  function stop(e) { if (!drag) return; drag = false; instBox.classList.remove('dragging'); try { hd.releasePointerCapture(e.pointerId); } catch (_) {} }
  hd.addEventListener('pointerup', stop); hd.addEventListener('pointercancel', stop);
})();

/* ===== «ПРЕДВАРИТЕЛЬНОЕ ДЕЙСТВИЕ» УСТАНОВЩИКА И ГРУППЫ ===== */
// оно не отключается само: только кнопкой «Отключить действие» в панели триггера
function hideInstPreview(dec) { previewSet.delete(dec); render(); }
function triggerHasPreview(dec) {
  if (dec.type === 'group') {
    if (!dec.gopt?.next) return false;
    const area = groupTriggerArea(dec);
    return targetObjs(dec.targets).length > 0 || !!area && allObjs().some(obj => inArea(obj, area));
  }
  if (dec.type !== 'installer' || !dec.tg || !dec.item) return false;
  const { gx, gy } = dec.tg;
  const id = key(gx, gy), item = dec.item;
  if (item.kind === 'point') return !points.has(id);
  if (item.kind === 'deco') return !decorations.has(id);
  if (item.kind !== 'custom' || !item.tpl) return false;
  const freedom = p => key(snap05(p.gx + gx), snap05(p.gy + gy));
  return item.tpl.points.some(p => !points.has(freedom(p))) ||
    item.tpl.decorations.some(p => !decorations.has(freedom(p))) ||
    item.tpl.segments.some(seg => {
      const a = { gx: snap05(gx + seg.ax), gy: snap05(gy + seg.ay) };
      const b = { gx: snap05(gx + seg.bx), gy: snap05(gy + seg.by) };
      return seg.isWire ? !wireExists(a.gx, a.gy, b.gx, b.gy) : !segmentExists(a, b);
    });
}
function showInstPreview(dec) {
  if (!triggerHasPreview(dec)) return;
  var c;
  if (dec.type === 'group') {
    if ((!dec.g1 || !dec.g2) && !targetObjs(dec.targets).length) {
      showInfo('Область не задана', 'Выберите область или добавьте объекты в настройках группы.');
      return;
    }
    c = dec.g1 && dec.g2 ? { gx: (dec.g1.gx + dec.g2.gx) / 2, gy: (dec.g1.gy + dec.g2.gy) / 2 } : objCenter(targetObjs(dec.targets)[0]);
  } else {
    if (!dec.tg || !dec.item) { showInfo('Установщик не настроен', 'Откройте «Настройки»: выберите клетку и предмет.'); return; }
    var it = dec.item, k = key(dec.tg.gx, dec.tg.gy);
    if ((it.kind === 'point' && points.has(k)) || (it.kind === 'deco' && decorations.has(k))) {
      showInfo('Клетка занята', 'Там уже стоит объект: установщик ничего не поставит.'); return;
    }
    c = dec.tg;
  }
  previewSet.add(dec);
  var sx = view.x + c.gx * CELL * view.k, sy = view.y + c.gy * CELL * view.k;
  if (sx < 0 || sx > window.innerWidth || sy < 0 || sy > window.innerHeight) centerOn(c.gx, c.gy, view.k);
  render();
}

/* ===== УСТАНОВЩИК БЛОКОВ: ИНВЕНТАРЬ НА ВЕСЬ ЭКРАН ===== */
var invTabBtns = document.querySelectorAll('.inv-tab');
var invDraft = null;
function openInvPicker() {
  invDraft = instSession.item ? safeClone(instSession.item) : null;
  invPicker.classList.add('show');
  const tab = invDraft?.kind === 'custom' ? 'custom'
    : ['button', 'wire', 'inverter', 'memory', 'installer', 'group', 'command', 'world'].includes(invDraft?.type) ? 'triggers' : 'tools';
  showInvTab(tab);
}
function closeInvPicker() { invPicker.classList.remove('show'); invDraft = null; }
function invItemKey(item) {
  if (!item) return '';
  if (item.kind === 'custom') return 'custom:' + (item.tpl.uid || JSON.stringify(item.tpl));
  return item.kind + ':' + (item.type || '');
}
function updateInvSelection() {
  const active = invItemKey(invDraft);
  invBody.querySelectorAll('.inv-item').forEach(button => {
    const selected = button.dataset.item === active;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('invApply').disabled = !invDraft;
}
function renderInvItem(item) {
  const card = document.createElement('button');
  card.className = 'inv-item';
  card.type = 'button';
  card.dataset.item = invItemKey(item);
  const title = cap(itemText(item));
  card.title = title;
  const preview = document.createElement('span');
  preview.className = 'inv-preview';
  preview.innerHTML = generateCustomIcon(itemTpl(item), item.kind === 'custom' ? { minSide: 1.15 } : { fixed: 1.15 });
  const label = document.createElement('span');
  label.className = 'inv-name'; label.textContent = title;
  card.appendChild(preview); card.appendChild(label);
  card.addEventListener('click', () => {
    if (invItemKey(invDraft) !== card.dataset.item) invDraft = safeClone(item);
    updateInvSelection();
  });
  invBody.appendChild(card);
}
function showInvTab(tab) {
  invTabBtns.forEach(button => {
    const active = button.dataset.t === tab;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  invBody.textContent = '';
  if (tab === 'custom') {
    const templates = customSlots.filter(Boolean);
    for (const tpl of templates) renderInvItem({ kind: 'custom', tpl });
    if (!templates.length) {
      const empty = document.createElement('div');
      empty.className = 'inv-empty'; empty.textContent = 'У вас пока нет своих объектов.';
      invBody.appendChild(empty);
    }
  } else {
    $(tab === 'tools' ? 'decoPanel' : 'triggersPanel').querySelectorAll('.deco-btn[data-deco]').forEach(button => {
      const type = button.dataset.deco;
      if (type !== 'arrow-diag') renderInvItem(type === 'point' ? { kind: 'point', connect: false, text: null } : { kind: 'deco', type, text: null });
    });
  }
  updateInvSelection();
}
invTabBtns.forEach(button => button.addEventListener('click', () => showInvTab(button.dataset.t)));
$('invCancel').addEventListener('click', closeInvPicker);
$('invApply').addEventListener('click', () => {
  if (!instSession || !invDraft) return;
  instSession.item = invDraft;
  closeInvPicker();
  updateInstUI();
});

// Ручной запуск использует текущие поля формы. Сохранение настроек остаётся отдельным действием.
function activateInstallerDraft() {
  const s = instSession;
  if (!s || decorations.get(key(s.dec.gx, s.dec.gy)) !== s.dec) return;
  const draft = { ...s.dec, tg: s.tg, item: s.item, gopt: s.gopt, g1: s.g1, g2: s.g2, targets: s.targets };
  if (!triggerHasPreview(draft)) return;
  if (s.mode === 'group') {
    const existing = new Set(groupReg.keys());
    fireGroupTrigger(draft);
    // Включаем реально созданную группу в незавершённую форму, сохраняя её остальные изменения.
    groupReg.forEach((value, id) => { if (!existing.has(id)) s.reg.set(id, { ...value }); });
  } else {
    const before = cmdCapture(cmdBoard());
    if (installItem(s.item, s.tg.gx, s.tg.gy)) {
      const after = cmdCapture(cmdBoard());
      pushHistory({ type: 'CMD', msg: 'Установщик активирован вручную', target: objCenter(s.dec),
        ops: [{ u: () => cmdRestore(before), d: () => cmdRestore(after) }] });
    }
  }
  updateInstUI(); render();
}
$('instActivate').addEventListener('click', activateInstallerDraft);
$('groupActivate').addEventListener('click', activateInstallerDraft);
