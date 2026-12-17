// node tests/desktop-interaction.cjs — проверки логики без запуска браузера.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
let code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
new vm.Script(code);
class Element {
  constructor() {
    this.children = []; this.style = {setProperty(k,v){this[k]=v;}}; this.dataset = {};
    this.value = ''; this.textContent = ''; this.events = {}; this.offsetWidth = 100; this.offsetHeight = 40;
    const classes = new Set();
    this.classList = {add:(...v)=>v.forEach(x=>classes.add(x)),remove:(...v)=>v.forEach(x=>classes.delete(x)),contains:x=>classes.has(x),toggle:(x,v)=>{const on=v===undefined?!classes.has(x):v;on?classes.add(x):classes.delete(x);return on;}};
  }
  addEventListener(k,f,options){(this.events[k] ||= []).push({f,options});}
  emit(k,data={}) {
    const e={button:0,pointerId:1,pointerType:'mouse',clientX:150,clientY:120,target:this,preventDefault(){this.prevented=true;},stopPropagation(){},stopImmediatePropagation(){this.stopped=true;},...data};
    for(const {f} of this.events[k]||[]) {f.call(this,e);if(e.stopped)break;}
    return e;
  }
  appendChild(e){this.children.push(e);return e;}
  insertBefore(e){this.children.unshift(e);}
  setAttribute(k,v){this[k]=String(v);}
  getAttribute(k){return this[k];}
  removeAttribute(k){delete this[k];}
  querySelector(){return new Element();}
  querySelectorAll(){return [];}
  closest(){return null;}
  getBoundingClientRect(){return {left:0,top:0,width:this.offsetWidth,height:this.offsetHeight,bottom:this.offsetHeight};}
  append(...nodes){nodes.forEach(node=>this.appendChild(node));}
  prepend(node){this.appendChild(node);}
  blur(){} focus(){} setPointerCapture(){} releasePointerCapture(){}
  set innerHTML(v){this.children=[];this._html=v;} get innerHTML(){return this._html||'';}
}
const nodes = new Map([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>[m[1],new Element()]));
for (const m of code.matchAll(/\$\('([^']+)'\)/g)) assert(nodes.has(m[1]),'Missing DOM ID '+m[1]);
let modal = null, timerId = 0;
const timers = new Map();
const document={documentElement:new Element(),getElementById:id=>nodes.get(id)||null,querySelector:s=>s.includes('.modal-overlay.show')?modal:new Element(),querySelectorAll:()=>[],createElement:()=>new Element(),createElementNS:()=>new Element(),createDocumentFragment:()=>new Element(),createTextNode:t=>({textContent:t}),addEventListener(){}};
const context={document,window:{innerWidth:1200,innerHeight:800,addEventListener(){},navigator:{}},localStorage:{getItem(){},setItem(){}},performance:{now:()=>0},requestAnimationFrame:()=>1,setTimeout:f=>{timers.set(++timerId,f);return timerId;},clearTimeout:id=>timers.delete(id),structuredClone,console};
code=code.replace(/\}\)\(\);\s*$/,`globalThis.api={view,applyView,zoomAt,screenToWorld,placePanelInViewport,attachTooltip,setupCtrlButton,pointers,
  setHit(fn){hitTestAll=fn;},setMenu(fn){showDeleteFor=fn;},setTemplateMenu(fn){showDeleteForTemplate=fn;},
  renderCustomPanel,customSlots,updatePanelLayout,cmdValidate,runCommandBlock,undo,moveFieldObject,cmdSuggestionsFor,pointLinks,readConstruction,makeConstructionCode,pasteConstruction,getLabelOffset,cmdFormatText,triggerIsConfigured,generateCustomIcon,
  getPoint(x,y){return points.get(key(x,y));},getDeco(x,y){return decorations.get(key(x,y));},
  setPoint(p){points.set(key(p.gx,p.gy),p);},setSegment(s){segments.push(s);},setDeco(d){decorations.set(key(d.gx,d.gy),d);},newDeco,key};})();`);
vm.runInNewContext(code,context);
const a=context.api, board=nodes.get('board');
// Сетка покрывает окно после сдвигов, включая координаты за границей прежнего прямоугольника.
for(const k of [.05,.25,1,1.25,20])for(const pan of [-1000000.3,-123.5,0,981.2,1000000.3]) {
  Object.assign(a.view,{x:pan,y:-pan,k});a.applyView();
  const d=nodes.get('gridLines').d;
  assert(!/NaN|Infinity/.test(d));
  const xs=[...d.matchAll(/M([\d.e+-]+),0V/g)].map(m=>Number(m[1]));
  const ys=[...d.matchAll(/M0,([\d.e+-]+)H/g)].map(m=>Number(m[1]));
  let step=48*k;while(step<12)step*=2;
  if(xs.length) { assert(xs[0]>=0&&xs[0]<step+.00001);assert(1200-xs.at(-1)<=step+.00001); }
  else assert(step>1200);
  if(ys.length) { assert(ys[0]>=0&&ys[0]<step+.00001);assert(800-ys.at(-1)<=step+.00001); }
  else assert(step>800);
  for(let i=1;i<xs.length;i++)assert(Math.abs(xs[i]-xs[i-1]-step)<1e-7);
}
// Колесо: направление, нормализация deltaMode, якорь под курсором, пределы масштаба.
Object.assign(a.view,{x:-30,y:17,k:1});
const before=a.screenToWorld(150,120);
assert(board.emit('wheel',{deltaY:-100,deltaX:0,deltaMode:0}).prevented);
assert(a.view.k>1);
let after=a.screenToWorld(150,120);assert(Math.abs(before.wx-after.wx)<1e-9);assert(Math.abs(before.wy-after.wy)<1e-9);
board.emit('wheel',{deltaY:100,deltaMode:0});assert(Math.abs(a.view.k-1)<1e-9);
board.emit('wheel',{deltaY:1,deltaMode:1});assert(a.view.k<1);
board.emit('wheel',{deltaY:0,deltaX:-100,deltaMode:0});assert(a.view.k>1);
a.zoomAt(150,120,1e9);assert.equal(a.view.k,20);a.zoomAt(150,120,1e-9);assert.equal(a.view.k,.05);
modal=new Element();const blocked=a.view.k;board.emit('wheel',{deltaY:-100,deltaMode:0});assert.equal(a.view.k,blocked);modal=null;
// ПКМ не начинает drag/tap; меню открывается один раз.
let menus=0;a.setHit(()=>({kind:'point'}));a.setMenu(()=>menus++);
board.emit('pointerdown',{button:2});assert.equal(a.pointers.size,0);
assert(board.emit('contextmenu',{button:2}).prevented);board.emit('pointerup',{button:2});assert.equal(menus,1);
// Удержание пальцем и масштабирование двумя пальцами остаются рабочими.
Object.assign(a.view,{x:0,y:0,k:1});timers.clear();
board.emit('pointerdown',{pointerType:'touch',clientX:100,clientY:100});
for(const fn of [...timers.values()])fn();assert.equal(menus,2);
board.emit('contextmenu',{pointerType:'touch'});assert.equal(menus,2);
board.emit('pointerup',{pointerType:'touch'});
board.emit('pointerdown',{pointerType:'touch',pointerId:1,clientX:100,clientY:100});
board.emit('pointerdown',{pointerType:'touch',pointerId:2,clientX:200,clientY:100});
board.emit('pointermove',{pointerType:'touch',pointerId:2,clientX:300,clientY:100});assert.equal(a.view.k,2);
board.emit('pointerup',{pointerType:'touch',pointerId:2});board.emit('pointerup',{pointerType:'touch',pointerId:1});
// Подсказка по ПКМ не выполняет основное действие кнопки.
const button=new Element();let actions=0;a.setupCtrlButton(button,'Масштаб',()=>actions++);
button.emit('pointerdown',{button:2});button.emit('contextmenu',{button:2});assert.equal(actions,0);
assert.equal(nodes.get('ctrlTooltip').textContent,'Масштаб');button.emit('click');assert.equal(actions,1);
// ПКМ работает и у динамически созданных своих объектов.
a.customSlots[0]={uid:'test',points:[],segments:[],decorations:[]};
let templateMenus=0;a.setTemplateMenu(()=>templateMenus++);a.renderCustomPanel();
const custom=nodes.get('customPanel').children.find(e=>e.dataset&&e.dataset.customIndex===0);
assert(custom);custom.emit('pointerdown',{button:2});custom.emit('contextmenu',{button:2});assert.equal(templateMenus,1);
const panel=new Element();a.placePanelInViewport(panel,-100,900);assert.equal(panel.style.left,'0px');assert.equal(panel.style.top,'760px');
a.placePanelInViewport(panel,2000,-20);assert.equal(panel.style.left,'1100px');assert.equal(panel.style.top,'0px');
// Командный блок: парсер, кавычки после =, комментарии, копирование поверх, единый undo.
let parsed=a.cmdValidate('поставить точка 3;4 текст="A" // комментарий\nсообщить "ok // not comment"');
assert.equal(parsed.ok,true);
assert.equal(parsed.commands.length,2);
assert.equal(parsed.commands[0].args[0],'текст=A');
assert.equal(parsed.commands[1].text,'ok // not comment');
parsed=a.cmdValidate([
  'создать квадрат коорд=11;1 цвет=rgb(100,200,100)',
  'линия начало=0;0 конец=5;0 стрелка=конец',
  'копировать выделение смещение=~2;0',
  'найти тип=кнопка область=0;0...10;10 сохранить=$кнопки',
  'сообщить текст="Готово" режим=окно'
].join('\n'));
assert.equal(parsed.ok,true,parsed.errors.join('; '));
parsed=a.cmdValidate([
  'создать треугольник заливка=#1768b5 коорд=20,20',
  'создать стрелка-вверх коорд=21,20',
  'линия стрелка=конец начало=20,20 конец=22,20',
  'найти область=20,20...22,20 сохранить=$найдено'
].join('\n'));
assert.equal(parsed.ok,true,parsed.errors.join('; '));
parsed=a.cmdValidate('постваить точка 1;1');
assert.equal(parsed.ok,false);
assert.match(parsed.errors[0],/поставить/);
const cmd=a.newDeco('command',0,0);
assert.equal(a.triggerIsConfigured(cmd),false);
assert.equal(a.triggerIsConfigured({...cmd,code:'// только комментарий'}),false);
assert.equal(a.triggerIsConfigured({...cmd,code:'печать "Готово"'}),true);
assert.equal(a.triggerIsConfigured(a.newDeco('group',1,0)),false);
assert.equal(a.triggerIsConfigured({...a.newDeco('group',1,0),g1:{gx:0,gy:0}}),true);
assert.equal(a.triggerIsConfigured({...a.newDeco('installer',1,0),item:{kind:'point'}}),true);
assert.match(a.generateCustomIcon({points:[],segments:[],decorations:[{...cmd,code:'печать "Готово"'}]}),/>\+<\/text>/);
a.setDeco(cmd);
cmd.code='создать квадрат коорд=30;0\nсоздать круг коорд=31;0\nцвет квадрат заливка=#ad2839 коорд=30;0';
a.runCommandBlock(cmd);
assert.equal(a.getDeco(30,0).color,'#ad2839');
assert.equal(a.getDeco(31,0).color,null);
a.undo();
assert.equal(a.getDeco(30,0),undefined);
for (const source of [
  'цвет заливка=#ad2839 коорд=30;0',
  'цвет #1 заливка=#ad2839 коорд=30;0',
  'удалить квадрат коорд=30;0',
  'копировать тип=квадрат группа=&g1 в=40;0',
  'переместить квадрат область=30;0...31;1 в=40;0',
  'повернуть квадрат угол=90 коорд=30;0',
  'шрифт текст размер=24 коорд=30;0',
  'имя квадрат значение="Дом" коорд=30;0',
  'слой квадрат вверх коорд=30;0',
  'группа добавить квадрат коорд=30;0 в=&g1'
]) assert.equal(a.cmdValidate(source).ok,true,source);
assert.equal(a.cmdValidate('цвет коорд=30;0 заливака=#ad2839').ok,false);
cmd.code='поставить точка 0;0 текст="A"\nпоставить точка 1;0 текст="B"\nкопировать 0;0...0;0 в 1;0\nПечать режим=окно "Готово!\\nДа"';
a.setDeco(cmd);
a.runCommandBlock(cmd);
assert.equal(a.getPoint(1,0).label,'A');
assert.equal(nodes.get('printText').textContent,'Готово!\nДа');
a.undo();
assert.equal(a.getPoint(1,0),undefined);
assert.equal(a.getDeco(0,0).type,'command');
cmd.code='сообщить "Уведомление"';
a.runCommandBlock(cmd);
assert.equal(nodes.get('cmdMessageText').textContent,'Уведомление');
// Новые команды, проверка невыполненной ветки и предпросмотр без записи на поле.
cmd.code = [
  'пусть шаг = 0',
  'если пусто ~2;0 {',
  '  повторить 3 {',
  '    пусть шаг = шаг + 1',
  '  }',
  '  поставить точка ~2;0 текст="Счёт: {шаг}" имя="результат"',
  '} иначе {',
  '  ошибка "Клетка занята"',
  '}',
  'группа добавить имя="результат" #17',
  'цвет #17 заливка=#abc',
].join('\n');
a.runCommandBlock(cmd, { preview: true });
assert.equal(a.getPoint(2, 0), undefined);
a.runCommandBlock(cmd);
assert.equal(a.getPoint(2, 0).label, 'Счёт: 3');
assert.equal(a.getPoint(2, 0).color, '#abc');
assert.equal(a.getPoint(2, 0).groups[0], 17);
a.undo();
assert.equal(a.getPoint(2, 0), undefined);
assert.equal(a.getDeco(0, 0), cmd, 'undo preserves object references used by earlier history');

cmd.code = 'поставить точка 4;0\nесли 2 < 1 {\n  несуществующая_команда\n}';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(4, 0), undefined, 'invalid syntax in an unchosen branch prevents all edits');
cmd.code = 'поставить точка 5;0\nждать 0.1\nпоставить точка 6;0';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(5, 0), undefined, 'the staged board is private during a wait');
const resume = Array.from(timers.values()).at(-1);
resume();
assert.equal(a.getPoint(5, 0).label, '1');
assert.equal(a.getPoint(6, 0).label, '1');
a.undo();
assert.equal(a.getPoint(5, 0), undefined);
assert.equal(a.getPoint(6, 0), undefined);

cmd.commandSafe = true;
cmd.code = 'поставить точка 7;0\nтекст здесь "Заменить блок"';
a.runCommandBlock(cmd);
assert.equal(a.getDeco(0, 0), cmd, 'safe mode prevents indirect replacement of the executing block');
assert.equal(a.getPoint(7, 0), undefined);
const typeMenu = a.cmdSuggestionsFor('  поставить точка 1;-4', 1, false);
assert(typeMenu.values.includes('круг'));
assert.equal('  поставить точка 1;-4'.slice(typeMenu.start, typeMenu.end), 'точка');
const arrowMenu = a.cmdSuggestionsFor('линия 0;0 2;0 стрелка=конец', 3, true);
assert(arrowMenu.values.includes('обе'));
assert.equal('линия 0;0 2;0 стрелка=конец'.slice(arrowMenu.start, arrowMenu.end), 'конец');
// В автоматический список попадают только исполняемые канонические формы.
const commandMenu = a.cmdSuggestionsFor('', 0, false);
assert(!commandMenu.values.some(value => /^(?:поставить|добавить|дублировать|лог|предупредить|ошибка)\b/.test(value)));
assert(a.cmdSuggestionsFor('создать круг ', 2, false).values.some(value => value.trim() === 'коорд=здесь'));
assert(a.cmdSuggestionsFor('печать ', 1, false).values.some(value => value.trim().startsWith('текст=')));
assert(a.cmdSuggestionsFor('переместить выделение ', 2, false).values.some(value => value.trim() === 'в=здесь'));
assert(a.cmdSuggestionsFor('группа добавить ', 2, false).values.some(value => value.trim() === 'выбор=выделение'));
assert(a.cmdSuggestionsFor('линия ', 1, false).values.some(value => value.trim() === 'начало=здесь'));
assert(a.cmdSuggestionsFor('линия начало=здесь ', 2, false).values.some(value => value.trim() === 'конец=здесь'));
assert(a.cmdSuggestionsFor('текст ', 1, false).values.some(value => value.trim() === 'коорд=здесь'));
assert(a.cmdSuggestionsFor('камера ', 1, false).values.some(value => value.trim() === 'к=здесь'));
assert(a.cmdSuggestionsFor('ждать ', 1, false).values.some(value => value.trim() === '0.5'));
assert(a.cmdSuggestionsFor('повторить ', 1, false).values.some(value => value.trim() === '3 {'));
assert(a.cmdSuggestionsFor('контур последнее ', 2, false).values.some(value => value.trim() === '#1768b5'));
assert(a.cmdSuggestionsFor('слой последнее ', 2, false).values.some(value => value.trim() === 'вверх'));
const allTypes = a.cmdSuggestionsFor('создать ', 1, false).values.map(value => value.trim());
for (const type of ['точка', 'стрелка-вверх', 'стрелка-вниз', 'стрелка-влево', 'стрелка-вправо', 'квадрат', 'круг', 'треугольник', 'вертикальная-палка', 'горизонтальная-палка', 'троеточие', 'текст', 'кнопка', 'провод', 'установщик', 'группа', 'командный-блок']) {
  assert(allTypes.includes(type), 'нет подсказки типа ' + type);
}
assert(a.cmdSuggestionsFor('удалить ', 1, false).values.some(value => value.trim() === 'тип=треугольник'));
assert.equal(a.cmdSuggestionsFor('имя последнее значение=', 2, true).values[0], '"имя"');
for (const sample of [
  'создать квадрат коорд=11;1 цвет=rgb(100,200,100)',
  'копировать выделение в=~3;0',
  'переместить выделение смещение=~1;0',
  'повернуть выделение угол=90',
  'масштаб камера значение=1.5',
  'текст коорд=~1;0 текст="Надпись"',
  'имя последнее значение="объект"',
  'группа добавить выбор=выделение в=&g1',
  'найти тип=кнопка область=0;0...10;10 сохранить=$кнопки',
  'печать текст="Проверка" уровень=предупреждение'
]) assert.equal(a.cmdValidate(sample).ok, true, sample);

const labeled = { gx: 10, gy: 2, label: 'Надпись', groups: [17], labelGroups: [] };
const adjacent = { gx: 11, gy: 2, label: '', groups: [] };
a.setPoint(labeled); a.setPoint(adjacent);
assert(a.moveFieldObject({ kind: 'label', point: labeled }, 0, 1));
assert.equal(a.getPoint(10, 2), labeled);
assert.equal(labeled.label, '');
assert.equal(a.getPoint(10, 3).label, 'Надпись');
assert.equal(a.getPoint(10, 3).noDot, true);
assert.equal(a.getPoint(11, 2), adjacent);
a.undo();
assert.equal(labeled.label, 'Надпись');
assert.equal(a.getPoint(10, 3), undefined);
const link = { ax: 10, ay: 2, bx: 11, by: 2, groups: [] };
a.setSegment(link);
assert.equal(a.pointLinks(labeled).length, 1);
assert(a.moveFieldObject({ kind: 'segment', segment: link }, 0, 1));
assert.equal(a.pointLinks(labeled).length, 0);
a.undo();
assert.equal(a.pointLinks(labeled).length, 1);
assert.equal(a.getLabelOffset({ noDot: true, textDir: 'left' }).dx, 0);
assert.equal(a.getLabelOffset({ noDot: true, textDir: 'up' }).dy, 0);
assert.equal(a.cmdFormatText('если пусто здесь {\nпоставить точка здесь\n}'), 'если пусто здесь {\n  поставить точка здесь\n}');

const exported = a.makeConstructionCode();
const construction = a.readConstruction(exported);
assert.match(exported, /^постройка 1/);
assert.match(exported, /журнал "/);
assert(construction.journal.length > 0);
assert.throws(() => a.readConstruction('постройка 1\nточка {"gx":1.1,"gy":0}'), /координата/);
assert.throws(() => a.pasteConstruction(construction, 0, 0), /занята/);
a.pasteConstruction(construction, 100, 100);
assert.equal(a.getPoint(110, 102).label, 'Надпись');
assert.equal(a.getDeco(100, 100).type, 'command');
a.undo();
assert.equal(a.getPoint(110, 102), undefined);
assert.equal(a.getDeco(100, 100), undefined);
console.log('PASS: syntax/DOM IDs, grid coverage and spacing, wheel zoom, right-click/touch interactions, panel bounds, command parser, preview, execution, wait, safe mode, token suggestions, single-object movement, links, construction exchange and undo. DOM is mocked; visual rendering is not tested.');
