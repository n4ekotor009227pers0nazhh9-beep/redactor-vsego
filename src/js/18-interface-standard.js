/* Центрируем только открытие и разворачивание. Перетаскивание не меняет режим окна. */
function centerEditorWindow(panel) {
  panel.style.left = '50%'; panel.style.top = '50%';
  panel.style.transform = 'translate(-50%, -50%)';
}
if (typeof MutationObserver !== 'undefined') {
  for (const id of ['cmdBox', 'instBox', 'logBox']) {
    const panel = $(id), overlay = panel.parentElement;
    let wasOpen = overlay.classList.contains('show');
    let wasMinimized = panel.classList.contains('minimized');
    const sync = () => {
      const open = overlay.classList.contains('show');
      const minimized = panel.classList.contains('minimized');
      if (open && !minimized && (!wasOpen || wasMinimized)) centerEditorWindow(panel);
      wasOpen = open; wasMinimized = minimized;
    };
    const observer = new MutationObserver(sync);
    observer.observe(panel, { attributes: true, attributeFilter: ['class'] });
    observer.observe(overlay, { attributes: true, attributeFilter: ['class'] });
  }
}
// Закрытие всегда проходит через собственную кнопку отмены этого диалога.
const dialogCloseButtons = {
  infoModal: 'infoOk', ideaModal: 'ideaOk', aboutModal: 'aboutOk',
  confirm: 'confirmNo', textColorChoice: 'colorChoiceCancel',
  colorPalette: 'colorPaletteCancel', nameModal: 'templateNameCancel',
  arrowModal: 'arrowCancel', grpModal: 'grpCancel',
  logReadModal: 'logReadClose', cmdReference: 'cmdReferenceClose',
  cmdMessage: 'cmdMessageClose', printModal: 'printClose', exportModal: 'exportExit'
};
document.querySelectorAll('.modal-box').forEach(box => {
  const buttonId = dialogCloseButtons[box.parentElement.id];
  if (!buttonId) return;
  const close = document.createElement('button');
  close.type = 'button'; close.className = 'window-close'; close.textContent = '×';
  close.setAttribute('aria-label', 'Закрыть окно');
  close.addEventListener('pointerdown', event => event.stopPropagation());
  close.addEventListener('click', event => { event.stopPropagation(); $(buttonId).click(); });
  box.prepend(close);
});
// SVG рисуются в единой сетке 24×24 и не зависят от шрифта устройства.
const sectionAppearance = {
  instPlacement: ['#dceeff', '<path d="M12 3v18M3 12h18"/><circle cx="12" cy="12" r="6"/>'],
  instObject: ['#e1efc9', '<path d="m12 3 8 4v10l-8 4-8-4V7Zm-8 4 8 5 8-5M12 12v9"/>'],
  instList: ['#fff0c4', '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>'],
  instCreation: ['#d8f0ed', '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 12h10M12 7v10"/>'],
  instHierarchy: ['#efe0fa', '<rect x="9" y="2" width="6" height="6" rx="1"/><path d="M12 8v5M5 17v-4h14v4"/><rect x="2" y="17" width="6" height="5" rx="1"/><rect x="16" y="17" width="6" height="5" rx="1"/>'],
  cmdAssist: ['#dceeff', '<path d="m4 16 12-12 4 4L8 20H4Zm10-10 4 4M4 20h16"/>'],
  cmdDebug: ['#ffead3', '<rect x="7" y="6" width="10" height="14" rx="5"/><path d="m8 3 2 3m6-3-2 3M3 9h4m10 0h4M3 14h4m10 0h4m-10 4-3 3m13-3 3 3M12 6v14"/>'],
  cmdOutput: ['#f9dfe2', '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 8 4 4-4 4m7 0h5"/>'],
  cmdFiles: ['#e1efc9', '<path d="M5 2h9l5 5v15H5Zm9 0v6h5M8 12h8m-8 4h8"/>'],
  cmdLibrary: ['#efe0fa', '<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="9" y="4" width="5" height="16" rx="1"/><path d="m15 5 4-1 3 15-4 1Z"/>']
};
document.querySelectorAll('.settings-tree button').forEach(button => {
  const appearance = sectionAppearance[button.getAttribute('aria-controls')];
  if (!appearance) return;
  button.style.setProperty('--section-color', appearance[0]);
  const icon = document.createElement('span');
  icon.className = 'section-icon'; icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + appearance[1] + '</svg>';
  button.prepend(icon);
});

$('invClose').addEventListener('click', () => $('invCancel').click());
