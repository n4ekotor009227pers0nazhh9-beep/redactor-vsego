/* ===== ГРУППЫ: ОКНО ВЫБОРА (добавление, удаление, родитель, подчиняемые) =====
   Золотая - обычная, малиновая - родитель, белая - подчинённая (под номером номер родителя). */
var grpDlg = null;
function nextGroupNum(reg) { var m = 0; reg.forEach(function (v, k) { if (k > m) m = k; }); return m + 1; }
function fixGroupNum(raw, reg) {
  var n = /^\d+$/.test(raw) ? parseInt(raw, 10) : nextGroupNum(reg);
  if (n < 1) n = nextGroupNum(reg);
  if (!reg.has(n)) return n;
  for (var i = 1; ; i++) {
    if (n - i >= 1 && !reg.has(n - i)) return n - i;
    if (!reg.has(n + i)) return n + i;
  }
}
function ancestorsOf(reg, n) {
  var out = new Set(), cur = reg.get(n) ? reg.get(n).parent : null;
  while (cur != null && !out.has(cur)) { out.add(cur); cur = reg.get(cur) ? reg.get(cur).parent : null; }
  return out;
}
function groupGraphValid(reg) {
  var valid = true;
  reg.forEach(function (entry, n) {
    if (!entry || entry.parent == null) return;
    if (!reg.has(entry.parent) || entry.parent === n || ancestorsOf(reg, entry.parent).has(n)) valid = false;
  });
  return valid;
}
function triggerHierarchyValid(reg, parent, subs) {
  if (parent == null) return true;
  if (!reg.has(parent)) return false;
  var seen = new Set([parent]);
  for (var i = 0; i < subs.length; i++) {
    var n = subs[i];
    if (!reg.has(n) || n === parent || ancestorsOf(reg, n).has(parent) || seen.has(n)) return false;
    seen.add(n);
  }
  return true;
}
function normalizeGroupMembership(reg) {
  var valid = new Set(reg.keys());
  allObjs().forEach(function (obj) { obj.groups = (obj.groups || []).filter(function (n) { return valid.has(n); }); });
}
function groupRole(reg, n) {
  var e = reg.get(n), parent = e && e.parent != null ? e.parent : null;
  var hasChildren = false;
  reg.forEach(function (v) { if (v && v.parent === n) hasChildren = true; });
  return { parent: parent, hasChildren: hasChildren };
}
function makeGroupChip(reg, n, selected, member) {
  var b = document.createElement('button'), role = groupRole(reg, n);
  var cls = role.hasChildren ? 'parent' : role.parent != null ? 'child' : 'gold';
  b.type = 'button';
  b.className = 'grp-item ' + cls + (selected ? ' sel' : '') + (member ? ' member' : '');
  b.dataset.group = String(n);
  b.title = role.parent != null ? 'Группа #' + n + ', родитель #' + role.parent : 'Группа #' + n;
  b.appendChild(document.createTextNode('#' + n));
  if (role.parent != null) { var sub = document.createElement('span'); sub.className = 'sub'; sub.textContent = 'родитель #' + role.parent; b.appendChild(sub); }
  return b;
}
function closeGrpDialog() { grpDlg = null; $('grpModal').classList.remove('show'); }
function renderGrpList() {
  var d = grpDlg; if (!d) return;
  var parents = new Set();
  d.reg.forEach(function (v) { if (v.parent != null) parents.add(v.parent); });
  var all = d.listFn(d).slice().sort(function (a, b) { return a - b; });
  var q = d.query;
  var list = q ? all.filter(function (n) { return String(n).indexOf(q) === 0; }) : all;
  var found = $('grpFound');
  if (q) {
    if (list.length) { found.style.color = '#2e7d32'; found.textContent = 'Найдено ' + list.length + ' совпадений'; }
    else { found.style.color = '#d32f2f'; found.textContent = 'Ничего не найдено'; }
  } else found.textContent = '';
  var box = $('grpList'); box.innerHTML = '';
  if (!all.length) {
    var m = document.createElement('div'); m.className = 'grp-empty';
    m.textContent = d.reg.size === 0 ? 'Ещё нету созданных групп.' : (d.emptyText || 'Нет доступных групп.');
    box.appendChild(m);
  }
  var frag = document.createDocumentFragment();
  list.forEach(function (n) {
    var b = makeGroupChip(d.reg, n, d.sel.has(n), d.memberSet && d.memberSet.has(n));
    b.addEventListener('click', function () {
      if (d.mode === 'create' || d.mode === 'view') return;
      if (d.onPick) { showConfirm(d.confirmTitle, d.confirmText, function () { d.onPick(n); renderGrpList(); }, 'Да', 'Нет'); return; }
      if (d.multi) { if (d.sel.has(n)) d.sel.delete(n); else d.sel.add(n); }
      else { d.sel.clear(); d.sel.add(n); }
      renderGrpList();
    });
    frag.appendChild(b);
  });
  box.appendChild(frag);
  $('grpTotal').textContent = 'Всего создано групп: ' + d.reg.size + (d.multi ? ' · Выбрано: ' + d.sel.size : '');
  const selected = Array.from(d.sel).map(Number);
  $('grpSummary').textContent = selected.length ? selected.map(n => {
    const role = groupRole(d.reg, n);
    const hasMembers = d.memberSet && d.memberSet.has(n);
    return 'Группа #' + n + (role.parent != null ? ', подчинена #' + role.parent : '') +
      (role.hasChildren ? ', родительская' : '') + (d.memberSet ? hasMembers ? ', содержит выбранные объекты' : ', выбранных объектов нет' : '');
  }).join(' · ') : 'Выберите группу для краткой сводки.';
}
function openGrpDialog(o) {
  grpDlg = { mode: o.mode, reg: o.reg, listFn: o.listFn, multi: !!o.multi, allowNew: !!o.allowNew, onDone: o.onDone, onPick: o.onPick,
    confirmTitle: o.confirmTitle, confirmText: o.confirmText, emptyText: o.emptyText, sel: new Set(o.preSel || []), memberSet: new Set(o.members || []), query: '', newNums: [] };
  $('grpTitle').textContent = o.title;
  $('grpNewRow').style.display = o.allowNew ? '' : 'none';
  $('grpDone').style.display = o.hideDone ? 'none' : '';
  $('grpCancel').textContent = o.cancelText || (o.hideDone ? 'Закрыть' : 'Отмена');
  $('grpSearchInput').value = ''; $('grpNewInput').value = '';
  renderGrpList();
  $('grpListWrap').scrollTop = 0;
  $('grpModal').classList.add('show');
}
$('grpSearchBtn').addEventListener('click', function () {
  if (!grpDlg) return;
  grpDlg.query = $('grpSearchInput').value.replace(/\D/g, '');
  $('grpSearchInput').value = grpDlg.query;
  renderGrpList();
});
$('grpSearchClear').addEventListener('click', function () {
  if (!grpDlg) return;
  $('grpSearchInput').value = ''; grpDlg.query = ''; renderGrpList();
});
$('grpSearchInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('grpSearchBtn').click(); } });
$('grpNewInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('grpNewOk').click(); } });
$('grpNewOk').addEventListener('click', function () {
  var d = grpDlg; if (!d || !d.allowNew) return;
  var raw = $('grpNewInput').value.trim();
  var n = fixGroupNum(raw, d.reg);
  d.reg.set(n, { parent: null }); d.newNums.push(n);
  if (d.multi) d.sel.add(n);
  $('grpNewInput').value = '';
  try { $('grpNewInput').blur(); } catch (_) {}
  renderGrpList();
  if (raw !== '' && !(/^\d+$/.test(raw) && parseInt(raw, 10) === n)) showInfo('Номер изменён', 'Номер «' + raw + '» неверный или уже занят. Установлена ближайшая свободная группа: #' + n + '.');
});
$('grpCancel').addEventListener('click', function () {
  var d = grpDlg;
  if (d && (d.mode === 'add' || d.mode === 'create') && d.newNums.length) {
    showConfirm('Закрыть без сохранения?', 'Созданные сейчас группы не сохранятся: ' + fmtGroups(d.newNums, 5) + '.', closeGrpDialog, 'Закрыть', 'Назад');
    return;
  }
  closeGrpDialog();
});
$('grpDone').addEventListener('click', function () {
  var d = grpDlg; if (!d) return;
  var sel = Array.from(d.sel).sort(function (a, b) { return a - b; });
  if (d.mode === 'parent' && sel.length !== 1) { showInfo('Выберите группу', 'Отметьте одну родительскую группу из списка.'); return; }
  if (d.mode === 'subs' && sel.length < 2) { showInfo('Мало групп', 'Выберите минимум 2 подчиняемые группы.'); return; }
  var cb = d.onDone, res = { sel: sel, reg: d.reg, newNums: d.newNums.slice() };
  closeGrpDialog();
  if (cb) cb(res);
});
$('grpHelp').addEventListener('click', function () {
  showInfo('Инструкция по группам', 'Золотая кнопка — обычная группа, малиновая — родительская, белая — подчинённая. Чёрная обводка внутри кнопки показывает текущий выбор в этом окне. Пунктирная рамка на поле выделяет объекты, входящие в выбранные группы.\n\nНажмите группу, чтобы выбрать её для текущего действия; в режиме создания или просмотра нажатия ничего не выбирают. Сводка под списком объясняет роль выбранной группы и наличие выбранных объектов. Строка поиска фильтрует номера. Для иерархии укажите одну родительскую и минимум две подчинённые группы; циклические связи запрещены.');
});

/* ===== ГРУППЫ ОБЪЕКТОВ: «Добавить в группу» и «Убрать из групп» ===== */
function openAddToGroups(obj) {
  var cur = (obj.groups || []).slice();
  openGrpDialog({
    mode: 'add', title: 'В какие группы добавить объект?', reg: cloneReg(groupReg), multi: true, allowNew: true, members: cur,
    emptyText: 'Объект уже состоит во всех группах.',
    listFn: function (d) { var a = []; d.reg.forEach(function (v, k) { if (cur.indexOf(k) === -1) a.push(k); }); return a; },
    onDone: function (r) {
      var nw = cur.concat(r.sel.filter(function (n) { return cur.indexOf(n) === -1; }));
      if (nw.length === cur.length && !r.newNums.length) return;
      var regO = regSnap();
      groupReg = r.reg;
      var regN = regSnap();
      obj.groups = nw;
      pushHistory({ type: 'GROUPS', obj: obj, o: cur, n: nw, regO: regO, regN: regN, msg: 'Объект добавлен в группы ' + fmtGroups(nw.filter(function (n) { return cur.indexOf(n) === -1; }), 4), target: objCenter(obj) });
      render();
    }
  });
}
function openRemoveFromGroups(obj) {
  openGrpDialog({
    mode: 'remove', title: 'Выберите группу, из которой хотите убрать объект', reg: groupReg, hideDone: true, members: obj.groups || [],
    emptyText: 'Объект не состоит ни в одной группе.',
    listFn: function () { return (obj.groups || []).slice(); },
    confirmTitle: 'Убрать из группы?', confirmText: 'Вы точно хотите убрать объект из этой группы?',
    onPick: function (n) {
      var o = (obj.groups || []).slice(), nw = o.filter(function (x) { return x !== n; });
      obj.groups = nw;
      pushHistory({ type: 'GROUPS', obj: obj, o: o, n: nw, msg: 'Объект убран из группы #' + n, target: objCenter(obj) });
      render();
    }
  });
}
function addGroupRows(wrapper, obj) {
  var cnt = (obj.groups || []).length;
  var rg = mkRow('4px');
  var addB = mkBtn('Добавить в группу', '#ffc107', '#111', function () { hideDeleteLayer(); openAddToGroups(obj); });
  addB.style.flex = '1';
  var remB = mkBtn('Убрать из групп', '#e0e0e0', '#333', function () { hideDeleteLayer(); openRemoveFromGroups(obj); });
  remB.style.flex = '1';
  if (!cnt) remB.disabled = true;
  rg.appendChild(addB); rg.appendChild(remB); wrapper.appendChild(rg);

  if (!cnt) return;
  var gt = document.createElement('div');
  gt.className = 'group-members';
  gt.style.cssText = 'font-size:11px;font-weight:600;color:#555;text-align:center;padding:3px 2px;white-space:normal;max-width:260px;';
  var list = (obj.groups || []).slice().sort(function (a, b) { return a - b; });
  gt.textContent = 'В группах: ' + fmtGroups(list.slice(0, 3), 3);
  if (list.length > 3) {
    gt.appendChild(document.createTextNode(' '));
    var more = document.createElement('button');
    more.className = 'grp-more'; more.textContent = 'и ещё ' + (list.length - 3);
    more.onpointerdown = function (e) { e.stopPropagation(); };
    more.onclick = function (e) { e.stopPropagation(); hideDeleteLayer(); openViewGroups(obj); };
    gt.appendChild(more);
  }
  wrapper.appendChild(gt);
}
// только просмотр: поиск, цвета групп, «Выйти»
function openViewGroups(obj) {
  openGrpDialog({
    mode: 'view', title: 'Объект состоит в группах', reg: groupReg, hideDone: true, cancelText: 'Выйти', members: obj.groups || [],
    listFn: function () { return (obj.groups || []).slice(); }
  });
}
function pointLinks(pt) {
  if (pt.noDot || points.get(key(pt.gx, pt.gy)) !== pt) return [];
  return segments.filter(s => !s.isWire && (
    s.ax === pt.gx && s.ay === pt.gy || s.bx === pt.gx && s.by === pt.gy
  ));
}
function deleteLinks(pt) {
  const dS = pointLinks(pt);
  if (!dS.length) return;
  const linked = new Set(dS);
  segments = segments.filter(s => !linked.has(s));
  pushHistory({ type: 'DEL', points: [], segments: dS, decos: [], target: { gx: pt.gx, gy: pt.gy } });
  render();
}

