if (typeof MutationObserver !== 'undefined') {
const $ = id => document.getElementById(id);
/* Общие правила окон и навигации. */
function centerEditorWindow(panel) {
  panel.style.left = '50%'; panel.style.top = '50%';
  panel.style.transform = 'translate(-50%, -50%)';
}
for (const id of ['cmdBox', 'instBox', 'logBox']) {
  const panel = $(id);
  const overlay = panel.parentElement;
  new MutationObserver(records => {
    if (records.some(record => record.attributeName === 'class') &&
        overlay.classList.contains('show') && !panel.classList.contains('minimized')) centerEditorWindow(panel);
  }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  new MutationObserver(() => {
    if (overlay.classList.contains('show') && !panel.classList.contains('minimized')) centerEditorWindow(panel);
  }).observe(overlay, { attributes: true, attributeFilter: ['class'] });
}
document.querySelectorAll('.modal-box').forEach(box => {
  const cancel = box.querySelector('.cancel, [id$="Ok"], [id$="Close"]');
  if (!cancel) return;
  const close = document.createElement('button');
  close.className = 'window-close'; close.textContent = '×';
  close.setAttribute('aria-label', 'Закрыть окно');
  close.onclick = () => cancel.click();
  box.prepend(close);
});
const sectionColors = ['#dceeff','#ffead3','#f9dfe2','#e1efc9','#efe0fa','#d8f0ed','#fff0c4','#e5e3fa'];
const icons = ['✎','⚒','≡','▤','▦','⌖','◇','▣'];
document.querySelectorAll('.settings-tree button').forEach((button, index) => {
  button.style.setProperty('--section-color', sectionColors[index % sectionColors.length]);
  const icon = document.createElement('span');
  icon.textContent = icons[index % icons.length]; icon.setAttribute('aria-hidden','true');
  icon.className = 'section-icon'; button.prepend(icon);
});

}
