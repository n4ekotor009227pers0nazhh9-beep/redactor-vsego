// node tests/desktop-interaction.cjs — проверки логики без запуска браузера.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const mainCss = fs.readFileSync(path.join(__dirname, 'src/css/01-main.css'), 'utf8');
assert.match(mainCss,/\.deco-btn\[data-deco="inverter"\]\s*\{\s*background:\s*#bbdefb;/,'the inverter inventory tile shares the blue button/wire background');
assert.match(mainCss,/\.info-box\.compact\s*\{[^}]*width:\s*fit-content/,'compact info dialogs size to their contents');
let code = html.match(/<script>([\s\S]*?)<\/script>/)[1];
assert.match(code,/mkCheck\('Стрелки прикрепляются к блокам, к которым направлены',\s*sg\.attachToTarget !== false\)/,'arrow attachment defaults on and appears in its wire settings');
assert.match(code,/function schedulePistonSignalWake\(piston, readyAt\)/,'the published bundle includes the piston signal wake-up after movement');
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
  appendChild(e){this.children.push(e);if(e&&typeof e==='object')e.parentNode=this;return e;}
  insertBefore(e,ref){const i=this.children.indexOf(ref);this.children.splice(i<0?0:i,0,e);e.parentNode=this;}
  after(e){if(!this.parentNode)return;const i=this.parentNode.children.indexOf(this);this.parentNode.children.splice(i+1,0,e);e.parentNode=this.parentNode;}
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
const infoBoxNode = new Element();
nodes.get('infoModal').querySelector = selector => selector === '.info-box' ? infoBoxNode : new Element();
for (const m of code.matchAll(/\$\('([^']+)'\)/g)) assert(nodes.has(m[1]),'Missing DOM ID '+m[1]);
let modal = null, timerId = 0;
let testNow = 0;
const timers = new Map();
const timerDelays = new Map();
const document={documentElement:new Element(),events:{},visibilityState:'visible',getElementById:id=>nodes.get(id)||null,querySelector:s=>s.includes('.modal-overlay.show')?modal:new Element(),querySelectorAll:()=>[],createElement:tag=>Object.assign(new Element(),{tagName:tag}),createElementNS:(ns,tag)=>Object.assign(new Element(),{tagName:tag}),createDocumentFragment:()=>new Element(),createTextNode:t=>({textContent:t}),addEventListener(k,f){(this.events[k] ||= []).push(f);},emit(k){(this.events[k]||[]).forEach(f=>f());}};
const storedValues = new Map();
const context={document,innerWidth:1200,innerHeight:800,window:{innerWidth:1200,innerHeight:800,events:{},addEventListener(k,f){(this.events[k] ||= []).push(f);},navigator:{}},localStorage:{getItem:k=>storedValues.get(k),setItem:(k,v)=>storedValues.set(k,v)},performance:{now:()=>testNow},requestAnimationFrame:()=>1,setTimeout:(f,ms)=>{const id=++timerId;timers.set(id,f);timerDelays.set(id,ms);return id;},clearTimeout:id=>timers.delete(id),structuredClone,console};
code=code.replace(/\}\)\(\);\s*$/,`globalThis.api={view,applyView,zoomAt,screenToWorld,placePanelInViewport,attachTooltip,setupCtrlButton,pointers,
  setHit(fn){hitTestAll=fn;},setMenu(fn){showDeleteFor=fn;},setTemplateMenu(fn){showDeleteForTemplate=fn;},
  renderCustomPanel,customSlots,updatePanelLayout,cmdValidate,runCommandBlock,undo,moveFieldObject,cmdSuggestionsFor,cmdSuggestionsAtCursor,commandLineTokens,cmdColorContext,cmdColorParse,cmdColorFormat,cmdColorRgbToHsv,cmdColorHsvToRgb,cmdColorPointer,cmdOpenColorPicker,cmdCloseColorPicker,pointLinks,readConstruction,makeConstructionCode,pasteConstruction,getLabelOffset,cmdFormatText,triggerIsConfigured,generateCustomIcon,
  getColorSession:()=>cmdColorSession,
  getRender:()=>render,setRender(fn){render=fn;},
  resumeAfterTabVisibility,getRenderQueued:()=>renderQueued,getSignalCacheSignature:()=>activeSignalCacheSignature,
  objBox,recomputeActive,showInfo,saveState,loadState,placeDecorationAt,applyMove,setSegAttachToTarget,
  setMoveSelectionForTest(x1,y1,x2,y2){selectCorner1=x1==null?null:{gx:x1,gy:y1};selectCorner2=x2==null?null:{gx:x2,gy:y2};},
  applyAction,setInverterTemporaryMode,setInverterLinkMode,decoColors,drawDecoration,snapDeco,makeDeco,normalizeMemoryLimit,formatMemoryLimit,firePiston,processInstallers,
  originalShowDeleteFor:showDeleteFor,
  openContextMenu:(hit,cx=120,cy=120)=>showDeleteFor(hit,cx,cy),
  snapshotBoard:()=>({p:new Map(points),s:segments.slice(),d:new Map(decorations)}),
  clearBoardForTest(){points=new Map();segments=[];decorations=new Map();activeSignalCacheSignature=null;activeSignalCacheUntil=0;},
  restoreBoardForTest(snapshot){points=snapshot.p;segments=snapshot.s;decorations=snapshot.d;activeSignalCacheSignature=null;activeSignalCacheUntil=0;},
  setMovePreview(target,dx,dy){fieldAction={kind:'move',target,drag:{dx,dy}};segG.children=[];drawFieldObjectAction();fieldAction=null;return segG.children.at(-1);},
  pressButton,
  startArrowSession,getArrowSession:()=>arrowSession,getSegments:()=>segments,
  getCommandResults:block=>commandResults.get(block)||[],isCommandRunning:()=>commandRunning,
  getPoint(x,y){return points.get(key(x,y));},getDeco(x,y){return decorations.get(key(x,y));},
  setPoint(p){points.set(key(p.gx,p.gy),p);},setSegment(s){segments.push(s);},setDeco(d){decorations.set(key(d.gx,d.gy),d);},deleteDeco(d){decorations.delete(key(d.gx,d.gy));},newDeco,key};})();`);
vm.runInNewContext(code,context);
const a=context.api, board=nodes.get('board');
a.showInfo('Циклов нет','От этой кнопки циклов не обнаружено.');
assert.equal(infoBoxNode.classList.contains('compact'),true,'the no-cycles dialog uses compact sizing');
a.showInfo('Копирование','Выделите текст и скопируйте его вручную.');
assert.equal(infoBoxNode.classList.contains('compact'),false,'other informational dialogs keep their normal layout');
assert(nodes.has('instGrpListSeparator'));
assert(nodes.has('instGrpHelp'));
// Возврат из фоновой вкладки сбрасывает застрявший RAF/cache и запускает отрисовку сам.
a.recomputeActive(); assert.notEqual(a.getSignalCacheSignature(),null);
const renderBeforeVisibilityTest = a.getRender(); let visibilityRefreshes = 0;
a.setRender(()=>{visibilityRefreshes++;});
document.visibilityState='hidden'; document.emit('visibilitychange');
assert.equal(visibilityRefreshes,0,'hiding the tab only saves state');
document.visibilityState='visible'; document.emit('visibilitychange');
assert.equal(visibilityRefreshes,1,'returning to the tab triggers rendering without user input');
assert.equal(a.getSignalCacheSignature(),null,'returning invalidates the stale signal cache');
assert.equal(a.getRenderQueued(),false,'a suspended render frame cannot leave the queue locked');
a.setRender(renderBeforeVisibilityTest);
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
assert.equal(a.cmdValidate('создать точка 1;1 цвет=rgb(256,0,0)').ok,false);
assert.equal(a.cmdValidate('создать инвертор коорд=400;0').ok,true);
assert.equal(a.cmdValidate('создать точка 1;1 цвет=rgba(0,0,0,1.2)').ok,false);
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
// Каноническое присваивание начинается с доллара и должно исполняться как
// обычная строка программы, в том числе внутри условия. Вариант без пробелов
// вокруг «=» и интерполяция {$имя} проверяются отдельно.
parsed = a.cmdValidate('$аб = 1\nесли $аб == 1 {\n  создать точка коорд=500;0 текст="{$аб}"\n}');
assert.equal(parsed.ok, true, parsed.errors.join('; '));
assert.equal(a.cmdValidate('$строка="Готово"').ok, true);
assert.equal(a.cmdValidate('$ошибка = 1 {').ok, false);
// Ветки условия принимают и отдельные строки, и цепочку иначе-если. Слово
// «здесь» после правой части сравнения намеренно считается ошибкой: это был
// старый синтаксис, из-за которого одна строка ломала все последующие скобки.
parsed = a.cmdValidate('$тест = 1\nесли $тест == 5 {\n  сообщить "нет"\n}\nиначе-если $тест == 1 {\n  сообщить "да"\n}\nиначе {\n  сообщить "тоже нет"\n}');
assert.equal(parsed.ok, true, parsed.errors.join('; '));
assert.equal(a.cmdValidate('$тест = 1\nесли $тест == 5 здесь {\n}').ok, false);
assert.equal(a.cmdValidate('если 1 == 1 {\n}\nиначе если 1 == 2 {\n}\nиначе {\n}').ok, true);
const cmd=a.newDeco('command',0,0);
assert.equal(a.triggerIsConfigured(cmd),false);
assert.equal(a.triggerIsConfigured({...cmd,code:'// только комментарий'}),false);
assert.equal(a.triggerIsConfigured({...cmd,code:'печать "Готово"'}),true);
assert.equal(a.triggerIsConfigured(a.newDeco('group',1,0)),false);
assert.equal(a.triggerIsConfigured({...a.newDeco('group',1,0),g1:{gx:0,gy:0}}),true);
assert.equal(a.triggerIsConfigured({...a.newDeco('installer',1,0),item:{kind:'point'}}),true);
assert.match(a.generateCustomIcon({points:[],segments:[],decorations:[{...cmd,code:'печать "Готово"'}]}),/y="0\.1458"[^>]*>\+<\/text>/);
a.setDeco(cmd);
cmd.code='создать квадрат коорд=30;0\nсоздать круг коорд=31;0\nцвет квадрат заливка=#ad2839 коорд=30;0';
a.runCommandBlock(cmd);
assert.equal(a.getDeco(30,0).color,'#ad2839');
assert.equal(a.getDeco(31,0).color,null);
a.undo();
assert.equal(a.getDeco(30,0),undefined);
cmd.code='$аб = 1\nесли $аб == 1 {\n  создать точка коорд=500;0 текст="{$аб}"\n}';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(500,0).label, '1');
a.undo();
assert.equal(a.getPoint(500,0), undefined);
cmd.code='$ветка = 2\nесли $ветка == 1 {\n  создать точка коорд=502;0\n} иначе-если $ветка == 2 {\n  создать точка коорд=503;0 текст="else-if"\n} иначе {\n  создать точка коорд=504;0\n}';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(502,0), undefined);
assert.equal(a.getPoint(503,0).label, 'else-if');
assert.equal(a.getPoint(504,0), undefined);
a.undo();
assert.equal(a.getPoint(503,0), undefined);
cmd.code='$цвет = "#ad2839"\n$размер = 24\nсоздать квадрат коорд=501;0 заливка=$цвет размер=$размер текст="Цвет $цвет"';
a.runCommandBlock(cmd);
assert.equal(a.getDeco(501,0).color, '#ad2839');
assert.equal(a.getDeco(501,0).fontSize, 24);
assert.equal(a.getDeco(501,0).text, 'Цвет #ad2839');
a.undo();
assert.equal(a.getDeco(501,0), undefined);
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
// Смещение считается от начала цели, а не от координаты командного блока.
cmd.code = 'поставить точка 20;0\nпереместить 20;0 смещение=~1;0';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(20, 0), undefined);
assert.equal(a.getPoint(21, 0).label, '1');
a.undo();
assert.equal(a.getPoint(20, 0), undefined);
assert.equal(a.getPoint(21, 0), undefined);
// Порядок фильтров не меняет смысл цели: текстовая точка получает цвет
// подписи и при «коорд=... тип=текст», и при обратном порядке.
a.setPoint({ gx: 180, gy: 0, label: 'подпись', fontSize: 18, color: '#000', strokeColor: null, labelColor: '#fff', labelStrokeColor: '#000', groups: [] });
cmd.code = 'цвет коорд=180;0 тип=текст заливка=#abc';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(180, 0).labelColor, '#abc');
assert.equal(a.getPoint(180, 0).color, '#000');
a.undo();
cmd.code = 'цвет тип=текст коорд=180;0 заливка=#def';
a.runCommandBlock(cmd);
assert.equal(a.getPoint(180, 0).labelColor, '#def');
assert.equal(a.getPoint(180, 0).color, '#000');
a.undo();
assert.equal(a.getPoint(180, 0).labelColor, '#fff');
// В автоматический список попадают только исполняемые канонические формы.
const commandMenu = a.cmdSuggestionsFor('', 0, false);
assert(!commandMenu.values.some(value => /^(?:поставить|добавить|дублировать|лог|предупредить|ошибка)\b/.test(value)));
assert(a.cmdSuggestionsFor('создать круг ', 2, false).values.some(value => value.trim() === 'коорд=здесь'));
assert(a.cmdSuggestionsFor('$', 0, false).values.includes('$значение = 0'));
assert(a.cmdSuggestionsFor('$аб = ', 2, false).values.includes(' 1'));
const parsedColor = a.cmdColorParse('#33669980');
assert.equal(parsedColor.r, 51); assert.equal(parsedColor.g, 102); assert.equal(parsedColor.b, 153); assert.equal(parsedColor.format, 'hex');
assert.equal(parsedColor.a, 128 / 255);
assert.equal(a.cmdColorFormat({ r: 51, g: 102, b: 153, a: 0.5, format: 'rgb' }), 'rgba(51,102,153,0.5)');
assert.equal(a.cmdColorFormat({ r: 51, g: 102, b: 153, a: 1, format: 'hex' }), '#336699');
const sampleHex = a.cmdColorParse('#4383c07a');
assert.equal(sampleHex.r, 67); assert.equal(sampleHex.g, 131); assert.equal(sampleHex.b, 192);
assert.equal(sampleHex.a, 122 / 255);
assert.equal(a.cmdColorFormat(sampleHex), '#4383c07a');
assert.equal(a.cmdColorFormat({ ...sampleHex, format: 'rgb' }), 'rgba(67,131,192,0.478431)');
const sampleRgb = a.cmdColorParse('rgb(233,39,117)');
assert.equal(a.cmdColorFormat({ ...sampleRgb, format: 'hex' }), '#e92775');
for (let alphaByte = 0; alphaByte <= 255; alphaByte++) {
  const alphaHex = alphaByte.toString(16).padStart(2, '0');
  const expectedHex = alphaByte === 255 ? '#123456' : '#123456' + alphaHex;
  assert.equal(a.cmdColorFormat(a.cmdColorParse('#123456' + alphaHex)), expectedHex, `8-digit hex alpha ${alphaHex} must round-trip exactly`);
}
const extraColorChecks = [
  ['black HEX and HSV round-trip', () => {
    const color = a.cmdColorParse('#000000'), hsv = a.cmdColorRgbToHsv(color.r, color.g, color.b);
    const rgb = a.cmdColorHsvToRgb(hsv.h, hsv.s, hsv.v);
    assert.deepEqual([rgb.r, rgb.g, rgb.b], [0, 0, 0]);
  }],
  ['white HEX and HSV round-trip', () => {
    const color = a.cmdColorParse('#ffffff'), hsv = a.cmdColorRgbToHsv(color.r, color.g, color.b);
    const rgb = a.cmdColorHsvToRgb(hsv.h, hsv.s, hsv.v);
    assert.deepEqual([rgb.r, rgb.g, rgb.b], [255, 255, 255]);
  }],
  ['3-digit shorthand expansion', () => {
    const color = a.cmdColorParse('#abc');
    assert.equal(a.cmdColorFormat(color), '#aabbcc');
  }],
  ['4-digit shorthand alpha expansion', () => {
    const color = a.cmdColorParse('#abcd');
    assert.equal(a.cmdColorFormat(color), '#aabbccdd');
    assert.equal(color.a, 221 / 255);
  }],
  ['sample 8-digit HEX channels', () => {
    const color = a.cmdColorParse('#4383c07a');
    assert.deepEqual([color.r, color.g, color.b], [67, 131, 192]);
    assert.equal(a.cmdColorFormat(color), '#4383c07a');
  }],
  ['RGB channel lower and upper bounds', () => {
    const color = a.cmdColorParse('rgb(0,128,255)');
    assert.deepEqual([color.r, color.g, color.b], [0, 128, 255]);
    assert.equal(a.cmdColorFormat({ ...color, format: 'hex' }), '#0080ff');
  }],
  ['fractional RGBA alpha preserved', () => {
    const color = a.cmdColorParse('rgba(233,39,117,0.213)');
    assert.equal(a.cmdColorFormat(color), 'rgba(233,39,117,0.213)');
  }],
  ['minimum nonzero alpha survives RGB conversion', () => {
    const color = a.cmdColorParse('#12345601');
    const rgb = a.cmdColorFormat({ ...color, format: 'rgb' });
    assert.equal(rgb, 'rgba(18,52,86,0.003922)');
    assert.equal(a.cmdColorFormat({ ...a.cmdColorParse(rgb), format: 'hex' }), '#12345601');
  }],
  ['near-opaque alpha remains translucent', () => {
    const color = a.cmdColorParse('#123456fe');
    const rgb = a.cmdColorFormat({ ...color, format: 'rgb' });
    assert.equal(rgb, 'rgba(18,52,86,0.996078)');
    assert.equal(a.cmdColorFormat({ ...a.cmdColorParse(rgb), format: 'hex' }), '#123456fe');
  }],
  ['out-of-range RGB is rejected', () => {
    assert.equal(a.cmdColorParse('rgb(256,0,0)').valid, false);
  }]
];
for (const [label, check] of extraColorChecks) {
  try { check(); }
  catch (error) { error.message = `Palette check failed: ${label}: ${error.message}`; throw error; }
}
assert.equal(extraColorChecks.length, 10, 'all ten additional palette checks must run');
const hsvBlue = a.cmdColorRgbToHsv(0, 0, 255);
assert(Math.abs(hsvBlue.h - 240) < 1e-9 && Math.abs(hsvBlue.s - 1) < 1e-9 && Math.abs(hsvBlue.v - 1) < 1e-9);
const rgbBlue = a.cmdColorHsvToRgb(hsvBlue.h, hsvBlue.s, hsvBlue.v);
assert.equal(rgbBlue.r, 0); assert.equal(rgbBlue.g, 0); assert.equal(rgbBlue.b, 255);
// 30 независимых сценариев работы с палитрой: меняем оттенок мышью,
// насыщенность/яркость в квадрате и альфу на отдельной шкале для разных цветов.
const paletteCases = [
  [0,0,1],[12,.25,.95],[24,.5,.9],[36,.75,.85],[48,1,.8],
  [60,.2,.75],[72,.4,.7],[84,.6,.65],[96,.8,.6],[108,1,.55],
  [120,.15,.5],[132,.35,.45],[144,.55,.4],[156,.75,.35],[168,.95,.3],
  [180,.1,.25],[192,.3,.2],[204,.5,.15],[216,.7,.1],[228,.9,.05],
  [240,.25,1],[252,.45,.9],[264,.65,.8],[276,.85,.7],[288,.05,.6],
  [300,.25,.5],[312,.45,.4],[324,.65,.3],[336,.85,.2],[348,1,.1]
];
let paletteScenarioCount = 0;
for (const [h, saturation, brightness] of paletteCases) {
  const starting = a.cmdColorHsvToRgb((h + 47) % 360, .62, .73);
  const token = a.cmdColorFormat({ ...starting, a: .8, format: 'hex' });
  a.cmdOpenColorPicker({ value: token, valueStart: 0, valueEnd: token.length }, 0, 0, 0);
  const hueNode = nodes.get('cmdColorHue'), svNode = nodes.get('cmdColorSV'), alphaNode = nodes.get('cmdColorAlpha');
  const pos = (ratio, size) => 7 + ratio * (size - 14);
  a.cmdColorPointer(hueNode, { clientX: pos(h / 360, hueNode.offsetWidth), clientY: 20 }, 'hue');
  let state = a.getColorSession();
  assert(Math.abs(state.h - h) < 1e-8, `scenario ${paletteScenarioCount + 1}: hue track did not select ${h}`);
  a.cmdColorPointer(svNode, { clientX: pos(saturation, svNode.offsetWidth), clientY: pos(1 - brightness, svNode.offsetHeight) }, 'sv');
  state = a.getColorSession();
  const expected = a.cmdColorHsvToRgb(h, saturation, brightness);
  assert([state.r, state.g, state.b].every((channel, i) => Math.abs(Math.round(channel) - [expected.r, expected.g, expected.b][i]) <= 1), `scenario ${paletteScenarioCount + 1}: SV square mismatch`);
  assert.equal(nodes.get('cmdColorHue').getAttribute('aria-valuenow'), String(h));
  assert.equal(nodes.get('cmdColorSV').getAttribute('aria-valuenow'), String(Math.round(saturation * 100)));
  const alpha = (paletteScenarioCount % 11) / 10;
  a.cmdColorPointer(alphaNode, { clientX: pos(alpha, alphaNode.offsetWidth), clientY: 20 }, 'alpha');
  state = a.getColorSession();
  assert(Math.abs(state.a - alpha) < 1e-8, `scenario ${paletteScenarioCount + 1}: alpha track mismatch`);
  assert.equal(nodes.get('cmdColorAlpha').getAttribute('aria-valuenow'), String(Math.round(alpha * 100) / 100));
  paletteScenarioCount++;
  a.cmdCloseColorPicker();
}
assert.equal(paletteScenarioCount, 30, 'all 30 palette interaction scenarios must run');
// 200 дополнительных проверок color hints: десять синтаксических контекстов,
// десять полных и незавершённых цветовых значений и два пути показа меню.
const COLOR_MARKER = '__COLOR__';
const colorHintContexts = [
  `создать круг заливка=${COLOR_MARKER}`,
  `создать квадрат контур=${COLOR_MARKER}`,
  `создать точка цвет=${COLOR_MARKER}`,
  `линия начало=0;0 конец=1;1 цвет=${COLOR_MARKER}`,
  `окрасить #7 заливка=${COLOR_MARKER}`,
  `окрасить #7 контур = ${COLOR_MARKER}`,
  `заливка ${COLOR_MARKER}`,
  `контур ${COLOR_MARKER}`,
  `создать круг заливка = ${COLOR_MARKER} // inline comment`,
  `если 1 == 1 {\n  создать круг заливка=${COLOR_MARKER}\n}`
];
const colorHintValues = ['#', '#a', '#000000', '#123456', '#4383c07a', 'rgb', 'rgb(', 'RGB(233,39,117)', 'rgba(', 'rgba(0,128,255,0.213)'];
const colorInput = nodes.get('cmdText');
document.activeElement = colorInput;
let colorHintTestCount = 0;
for (const template of colorHintContexts) {
  for (const value of colorHintValues) {
    const valueStart = template.indexOf(COLOR_MARKER);
    const source = template.replace(COLOR_MARKER, value);
    const valueEnd = valueStart + value.length;
    const line = source.slice(0, valueStart).split('\n').length - 1;
    const lineStart = source.lastIndexOf('\n', valueStart - 1) + 1;
    const lineEnd = source.indexOf('\n', valueEnd);
    const lineSource = source.slice(lineStart, lineEnd < 0 ? source.length : lineEnd);
    const tokens = a.commandLineTokens(lineSource);
    const localStart = valueStart - lineStart;
    const targetToken = tokens.find(token => localStart >= token.start && localStart <= token.end);
    assert(targetToken, `scenario ${colorHintTestCount + 1}: color value must be tokenized`);

    // Automatic path: sample cursor at start, inside or end of the value.
    colorInput.value = source;
    const cursorChoices = [0, Math.min(1, value.length), Math.floor(value.length / 2), value.length];
    const localCursor = localStart + cursorChoices[colorHintTestCount % cursorChoices.length];
    colorInput.selectionStart = colorInput.selectionEnd = lineStart + localCursor;
    a.cmdCloseColorPicker();
    a.cmdSuggestionsAtCursor(true);
    assert.equal(nodes.get('cmdColorPicker').hidden, false, `automatic hint scenario ${colorHintTestCount + 1} failed: ${template} | ${value}`);
    a.cmdCloseColorPicker();
    colorHintTestCount++;

    // Context-menu path: this is the same token offset used by the ПКМ handler.
    const colorContext = a.cmdColorContext(lineSource, targetToken.end, tokens);
    assert(colorContext, `context-menu scenario ${colorHintTestCount + 1} failed to find color: ${template} | ${value}`);
    assert.equal(colorContext.value, value, `context-menu scenario ${colorHintTestCount + 1} selected the wrong token`);
    a.cmdOpenColorPicker(colorContext, line, 0, 0);
    assert.equal(nodes.get('cmdColorPicker').hidden, false, `context-menu scenario ${colorHintTestCount + 1} failed to open the palette`);
    a.cmdCloseColorPicker();
    colorHintTestCount++;
  }
}
assert.equal(colorHintTestCount, 200, 'all 200 color hint scenarios must run');
document.activeElement = null;
const bodyHints = a.cmdSuggestionsFor('если 1 == 1 {', 5, false).values;
assert(bodyHints.every(value => value.trim().length > 0), 'многострочные подсказки не должны быть пустыми');
const colorEditor = nodes.get('cmdText');
colorEditor.value = 'создать квадрат заливка=#'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'палитра должна открываться для # в параметре цвета');
nodes.get('cmdColorCancel').emit('click');
assert.equal(nodes.get('cmdColorPicker').hidden, true);
colorEditor.value = 'контур последнее #'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'палитра должна работать и для позиционного цвета');
nodes.get('cmdColorCancel').emit('click');
colorEditor.value = 'создать квадрат заливка = #'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'палитра должна открываться и при пробеле вокруг =');
nodes.get('cmdColorCancel').emit('click');
colorEditor.value = 'создать квадрат заливка=rgb'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'палитра должна открываться для незавершённого rgb');
nodes.get('cmdColorCancel').emit('click');
colorEditor.value = '#'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'одиночный # должен открывать палитру вне команды');
nodes.get('cmdColorCancel').emit('click');
colorEditor.value = 'rgb'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, false, 'rgb должен открывать палитру вне команды');
nodes.get('cmdColorCancel').emit('click');
colorEditor.value = '#7'; colorEditor.selectionStart = colorEditor.selectionEnd = colorEditor.value.length;
a.cmdSuggestionsAtCursor(false);
assert.equal(nodes.get('cmdColorPicker').hidden, true, '#N должен оставаться адресом группы');
assert(a.cmdSuggestionsFor('печать ', 1, false).values.some(value => value.trim().startsWith('текст=')));
for (const alias of ['лог', 'ошибка', 'предупредить']) {
  assert(a.cmdSuggestionsFor(alias + ' ', 1, false).values.some(value => value.trim().startsWith('текст=')), alias + ': no text hint');
}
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
assert(a.cmdSuggestionsFor('если 1 == 1', 4, false).values.includes(' {'));
assert(a.cmdSuggestionsFor('если 1 ', 2, false).values.includes(' == '));
assert(a.cmdSuggestionsFor('если 1 == ', 3, false).values.includes(' 1'));
assert(!a.cmdSuggestionsFor('если 1 == ', 3, false).values.includes(' здесь'));
assert(a.cmdSuggestionsFor('иначе-если ', 1, false).values.some(value => value.trim() === '1 == 1'));
assert(a.cmdSuggestionsFor('} иначе-если 1 == 1', 5, false).values.includes(' {'));
assert(a.cmdSuggestionsFor('если 1 == 1 {', 5, false).values.some(value => value.includes('сообщить')));
assert(a.cmdSuggestionsFor('}', 0, false).values.includes('} иначе {'));
assert(a.cmdSuggestionsFor('', 0, false, 1).values.some(value => value.includes('сообщить')));
assert(a.cmdSuggestionsFor('} иначе', 2, false).values.includes(' {'));
assert(a.cmdSuggestionsFor('повторить 3 {', 3, false).values.some(value => value.includes('\n}')));
const allTypes = a.cmdSuggestionsFor('создать ', 1, false).values.map(value => value.trim());
for (const type of ['точка', 'стрелка-вверх', 'стрелка-вниз', 'стрелка-влево', 'стрелка-вправо', 'квадрат', 'круг', 'треугольник', 'вертикальная-палка', 'горизонтальная-палка', 'троеточие', 'текст', 'кнопка', 'провод', 'установщик', 'группа', 'командный-блок']) {
  assert(allTypes.includes(type), 'нет подсказки типа ' + type);
}
assert(allTypes.includes('мировой-триггер'));
assert.equal(new Set(allTypes).size, allTypes.length, 'варианты типов не должны дублироваться');
const autoEditor = nodes.get('cmdText'), autoMenu = nodes.get('cmdSuggestions');
context.document.activeElement = autoEditor;
function showAutomaticHint(source) {
  autoEditor.value = source;
  autoEditor.selectionStart = autoEditor.selectionEnd = source.length;
  autoMenu.children.length = 0;
  const previousTimer = timerId;
  autoEditor.emit('input', { isTrusted: true, isComposing: false });
  assert(timerId > previousTimer, 'ввод должен запланировать автоподсказку');
  timers.get(timerId)();
  return autoMenu.children.slice(1).map(button => button.children[1]?.textContent);
}
const partialCommands = showAutomaticHint('соз');
assert(!autoMenu.hidden && partialCommands.some(value => value.startsWith('создать ')), 'имя команды должно дополняться с первого символа');
const partialTypes = showAutomaticHint('создать к');
assert(!autoMenu.hidden, 'часть типа должна открывать список автоматически');
assert(partialTypes.includes('квадрат') && partialTypes.includes('круг'), JSON.stringify(partialTypes));
assert(partialTypes.every(value => value.trim().toLowerCase().startsWith('к')));
assert.equal(new Set(partialTypes).size, partialTypes.length);
assert.deepEqual(showAutomaticHint('создать круг ц'), ['цвет=#1768b5']);
assert.deepEqual(showAutomaticHint('создать круг коорд=з'), ['здесь']);
assert.deepEqual(showAutomaticHint('печать ур'), ['уровень=обычный']);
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
// Входящая стрелка по умолчанию следует за своим блоком; выключенный параметр оставляет её конец на месте.
const boardBeforeAttachTests = a.snapshotBoard();
a.clearBoardForTest();
const attachBlock = a.newDeco('memory', 300, 300); a.setDeco(attachBlock);
const attachedArrow = { ax: 299, ay: 300, bx: 300, by: 300, isWire: true, arrowA: false, arrowB: true, groups: [] };
a.setSegment(attachedArrow);
assert.equal(attachedArrow.attachToTarget, undefined, 'legacy arrows default to attached');
assert(a.moveFieldObject({ kind: 'decoration', deco: attachBlock }, 1, 0));
assert.equal(attachedArrow.bx, 301, 'context-menu move carries the arrowhead endpoint with its target');
a.undo(); assert.equal(attachedArrow.bx, 300);
a.setSegAttachToTarget(attachedArrow, false);
assert(a.moveFieldObject({ kind: 'decoration', deco: attachBlock }, 1, 0));
assert.equal(attachedArrow.bx, 300, 'unchecked setting leaves the incoming arrow endpoint fixed');
a.undo();
a.setSegAttachToTarget(attachedArrow, true); assert.equal(attachedArrow.attachToTarget, true);
a.undo(); assert.equal(attachedArrow.attachToTarget, false, 'attachment setting supports undo');

a.clearBoardForTest();
const selectionBlock = a.newDeco('memory', 310, 310); a.setDeco(selectionBlock);
const selectedArrow = { ax: 309, ay: 310, bx: 310, by: 310, isWire: true, arrowA: false, arrowB: true, groups: [], attachToTarget: false };
a.setSegment(selectedArrow); a.setMoveSelectionForTest(309.5, 309.5, 310.5, 310.5);
a.applyMove(1, 0); assert.equal(selectionBlock.gx, 311); assert.equal(selectedArrow.bx, 310, 'selection move respects the per-arrow attachment setting');
a.undo(); assert.equal(selectionBlock.gx, 310); assert.equal(selectedArrow.bx, 310);
selectedArrow.attachToTarget = true; a.applyMove(1, 0);
assert.equal(selectedArrow.bx, 311, 'selection move carries an attached arrow endpoint');
a.undo(); assert.equal(selectedArrow.bx, 310);
a.setMoveSelectionForTest(null,null,null,null); a.restoreBoardForTest(boardBeforeAttachTests);
assert.equal(a.cmdFormatText('если пусто здесь {\nпоставить точка здесь\n}'), 'если пусто здесь {\n  поставить точка здесь\n}');

const exported = a.makeConstructionCode();
const construction = a.readConstruction(exported);
assert.match(exported, /^постройка 1/);
assert.doesNotMatch(exported, /журнал "/);
assert.equal(Object.hasOwn(construction, 'journal'), false);
assert.equal(a.readConstruction(exported + 'журнал "старая запись"\n').points.length, construction.points.length);
const rgbPoint = { gx: 250, gy: 250, label: 'rgb', fontSize: 18, color: 'rgb(100,200,100)', strokeColor: null, labelColor: '#fff', labelStrokeColor: '#000', groups: [] };
a.setPoint(rgbPoint);
const rgbConstruction = a.readConstruction(a.makeConstructionCode());
assert.equal(rgbConstruction.points.find(point => point.gx === 250 && point.gy === 250).color, 'rgb(100,200,100)');
assert.throws(() => a.readConstruction('постройка 1\nточка {"gx":1.1,"gy":0}'), /координата/);
assert.throws(() => a.pasteConstruction(construction, 0, 0), /занята/);
a.pasteConstruction(construction, 100, 100);
assert.equal(a.getPoint(110, 102).label, 'Надпись');
assert.equal(a.getDeco(100, 100).type, 'command');
a.undo();
assert.equal(a.getPoint(110, 102), undefined);
assert.equal(a.getDeco(100, 100), undefined);
// Полный аудит синтаксиса: десять независимых сценариев на каждую
// исполняемую форму команды. В каждой строке проверяется и положительный,
// и отрицательный путь парсера; aliases прогоняются тем же набором случаев.
const commandAuditFamilies = [
  { name: 'сообщить', aliases: [], rows: [
    ['сообщить "ok"', true], ['сообщить текст="ok"', true], ['сообщить консоль "ok"', true],
    ['сообщить "ok" режим=окно', true], ['сообщить "a b // c"', true], ['сообщить текст="a" режим=оба', true],
    ['сообщить "ok" // комментарий', true], ['сообщить', false], ['сообщить "ok" режим=bad', false], ['сообщить "bad', false]
  ]},
  { name: 'печать', aliases: ['лог', 'ошибка', 'предупредить'], rows: [
    ['печать "ok"', true], ['печать текст="ok"', true], ['печать "ok" уровень=лог', true],
    ['печать "ok" уровень=предупреждение', true], ['печать "ok" уровень=ошибка', true], ['печать "ok" режим=окно', true],
    ['печать "a b // c" // комментарий', true], ['печать', false], ['печать "ok" уровень=bad', false], ['печать "bad', false]
  ]},
  { name: 'создать', aliases: ['поставить', 'добавить'], rows: [
    ['создать точка 101;0', true], ['создать квадрат коорд=102,0', true], ['создать круг 103;0 цвет=#ffffff', true],
    ['создать текст 104;0 текст="A B"', true], ['создать кнопка 105;0 поверх=true', true],
    ['создать треугольник 106;0 заливка=rgb(100,200,100)', true], ['создать точка 107;0 // комментарий', true],
    ['создать точка', false], ['создать неизвестный 108;0', false], ['создать точка коорд=bad', false]
  ]},
  { name: 'заменить', aliases: [], rows: [
    ['заменить 101;0 на точка', true], ['заменить коорд=102;0 на квадрат', true], ['заменить 103;0 на круг цвет=#fff', true],
    ['заменить область=101;0...103;0 на текст текст="X"', true], ['заменить тип=точка на треугольник', true],
    ['заменить последнее на кнопка', true], ['заменить 101;0 на точка // комментарий', true],
    ['заменить 101;0 точка', false], ['заменить bad на точка', false], ['заменить 101;0 на неизвестный', false]
  ]},
  { name: 'линия', aliases: [], rows: [
    ['линия 110;0 111;0', true], ['линия начало=112;0 конец=113;0', true], ['линия а=114;0 б=115;0 стрелка=конец', true],
    ['линия 116,0 117,0 стрелка=обе цвет=#fff', true], ['линия начало=118;0 конец=~2;0 контур=#000000', true],
    ['линия 119;0 120;0 // комментарий', true], ['линия 121;0 122;0 стрелка=нет', true],
    ['линия 123;0', false], ['линия bad 124;0', false], ['линия 125;0 125;0', true]
  ]},
  { name: 'удалить', aliases: ['очистить'], rows: [
    ['удалить 101;0', true], ['удалить область=101;0...103;0', true], ['удалить тип=круг', true],
    ['удалить группа=#1', true], ['удалить рядом здесь радиус=2', true], ['удалить выделение', true],
    ['удалить последнее // комментарий', true], ['удалить', false], ['удалить bad', false], ['удалить область=bad', false]
  ]},
  { name: 'копировать', aliases: ['дублировать'], rows: [
    ['копировать 101;0 в 130;0', true], ['копировать выделение в=131;0', true], ['копировать 101;0 смещение=~1;0', true],
    ['копировать область=101;0...103;0 в=132,0', true], ['копировать тип=круг в 133;0', true],
    ['копировать рядом здесь радиус=2 в 134;0', true], ['копировать последнее в=135;0 // комментарий', true],
    ['копировать 101;0', false], ['копировать bad в 136;0', false], ['копировать 101;0 в bad', false]
  ]},
  { name: 'переместить', aliases: [], rows: [
    ['переместить 101;0 в 140;0', true], ['переместить выделение в=141;0', true], ['переместить 101;0 смещение=~1;0', true],
    ['переместить область=101;0...103;0 в=142,0', true], ['переместить тип=круг в 143;0', true],
    ['переместить рядом здесь радиус=2 в 144;0', true], ['переместить последнее смещение=~0;1 // комментарий', true],
    ['переместить 101;0', false], ['переместить bad в 145;0', false], ['переместить 101;0 в bad', false]
  ]},
  { name: 'цвет', aliases: [], rows: [
    ['цвет 101;0 заливка=#ffffff', true], ['цвет тип=круг заливка=rgb(1,2,3)', true], ['цвет область=101;0...103;0 контур=#000', true],
    ['цвет группа=#1 цвет=#abc', true], ['цвет последнее заливка=#123456 контур=#654321', true],
    ['цвет рядом здесь радиус=2 заливка=#fff', true], ['цвет 101;0 цвет=#fff // комментарий', true],
    ['цвет заливка=bad 101;0', false], ['цвет заливка=#fff', false], ['цвет bad заливка=#fff', false]
  ]},
  { name: 'контур', aliases: [], rows: [
    ['контур 101;0 #ffffff', true], ['контур последнее #123456', true], ['контур тип=круг #abc', true],
    ['контур область=101;0...103;0 rgb(1,2,3)', true], ['контур группа=#1 #000', true],
    ['контур рядом здесь радиус=2 #fff', true], ['контур 101;0 #fff // комментарий', true],
    ['контур 101;0 bad', false], ['контур bad #fff', false], ['контур 101;0', false]
  ]},
  { name: 'заливка', aliases: [], rows: [
    ['заливка 101;0 #ffffff', true], ['заливка последнее #123456', true], ['заливка тип=круг #abc', true],
    ['заливка область=101;0...103;0 rgb(1,2,3)', true], ['заливка группа=#1 #000', true],
    ['заливка рядом здесь радиус=2 #fff', true], ['заливка 101;0 #fff // комментарий', true],
    ['заливка 101;0 bad', false], ['заливка bad #fff', false], ['заливка 101;0', false]
  ]},
  { name: 'текст', aliases: [], rows: [
    ['текст 150;0 "A"', true], ['текст коорд=151,0 текст="A B"', true], ['текст 152;0 "A" размер=24', true],
    ['текст 153;0 текст="A" выравнивание=центр', true], ['текст 154;0 "A" размер=12 выравнивание=слева', true],
    ['текст ~5;0 "A // B"', true], ['текст 155;0 текст="A" // комментарий', true],
    ['текст 156;0', false], ['текст bad "A"', false], ['текст 157;0 "A" размер=0', false]
  ]},
  { name: 'шрифт', aliases: [], rows: [
    ['шрифт 150;0 размер=24', true], ['шрифт последнее размер=12', true], ['шрифт тип=текст размер=18', true],
    ['шрифт область=150;0...155;0 размер=36', true], ['шрифт группа=#1 размер=20', true],
    ['шрифт рядом здесь радиус=2 размер=10', true], ['шрифт 150;0 размер=24 // комментарий', true],
    ['шрифт 150;0', false], ['шрифт 150;0 размер=0', false], ['шрифт bad размер=20', false]
  ]},
  { name: 'имя', aliases: [], rows: [
    ['имя 150;0 "A"', true], ['имя последнее значение="объект"', true], ['имя тип=круг значение="круг"', true],
    ['имя область=150;0...155;0 значение="область"', true], ['имя группа=#1 значение="группа"', true],
    ['имя рядом здесь радиус=2 "рядом"', true], ['имя 150;0 значение="A" // комментарий', true],
    ['имя 150;0', false], ['имя bad "A"', false], ['имя 150;0 значение=', true]
  ]},
  { name: 'слой', aliases: [], rows: [
    ['слой 150;0 вверх', true], ['слой последнее вниз', true], ['слой тип=круг вверх', true],
    ['слой область=150;0...155;0 вниз', true], ['слой группа=#1 вверх', true],
    ['слой рядом здесь радиус=2 вниз', true], ['слой 150;0 вверх // комментарий', true],
    ['слой 150;0', false], ['слой bad вверх', false], ['слой 150;0 боком', false]
  ]},
  { name: 'группа', aliases: [], rows: [
    ['группа создать #1', true], ['группа создать номер=#2', true], ['группа добавить 150;0 в=&g3', true],
    ['группа добавить выбор=выделение в=#4', true], ['группа убрать последнее #5', true],
    ['группа добавить тип=круг группа=#6', true], ['группа добавить рядом здесь радиус=2 в=&g7', true],
    ['группа', false], ['группа добавить 150;0', false], ['группа удалить 150;0 #1', false]
  ]},
  { name: 'масштаб', aliases: [], rows: [
    ['масштаб 150;0 значение=2', true], ['масштаб последнее 1.5', true], ['масштаб выделение значение=0.5', true],
    ['масштаб тип=круг значение=3', true], ['масштаб область=150;0...155;0 значение=1.25', true],
    ['масштаб камера значение=1.5', true], ['масштаб камера 2', true],
    ['масштаб 150;0', false], ['масштаб 150;0 значение=0', false], ['масштаб bad значение=2', false]
  ]},
  { name: 'повернуть', aliases: [], rows: [
    ['повернуть 150;0 угол=90', true], ['повернуть последнее 180', true], ['повернуть выделение угол=-90', true],
    ['повернуть тип=стрелка-вверх угол=270', true], ['повернуть область=150;0...155;0 угол=45', true],
    ['повернуть группа=#1 угол=360', true], ['повернуть 150;0 угол=90 // комментарий', true],
    ['повернуть 150;0', false], ['повернуть 150;0 угол=bad', false], ['повернуть bad угол=90', false]
  ]},
  { name: 'камера', aliases: [], rows: [
    ['камера 1;1', true], ['камера к=2,3', true], ['камера здесь', true], ['камера ~1;0', true],
    ['камера к=0;0 // комментарий', true], ['камера координаты=4;5', true], ['камера к=~2;3', true],
    ['камера', false], ['камера bad', false], ['камера к=bad', false]
  ]},
  { name: 'нажать', aliases: ['зажать', 'отжать', 'сигнал'], rows: [
    ['нажать 160;0', true], ['нажать коорд=161,0', true], ['нажать к=162;0', true], ['нажать здесь', true],
    ['нажать ~1;0', true], ['нажать координаты=163;0', true], ['нажать 164;0 // комментарий', true],
    ['нажать', false], ['нажать bad', false], ['нажать коорд=bad', false]
  ]},
  { name: 'найти', aliases: [], rows: [
    ['найти 150;0', true], ['найти тип=кнопка', true], ['найти тип=кнопка область=0;0...10;10', true],
    ['найти имя="объект" сохранить=$найдено', true], ['найти область=150;0...155;0 сохранить=$часть', true],
    ['найти рядом здесь радиус=2 в $рядом', true], ['найти последнее сохранить=$последнее // комментарий', true],
    ['найти', false], ['найти тип=несуществующий', false], ['найти 150;0 сохранить=результат', true]
  ]},
  { name: 'пусть', aliases: [], rows: [
    ['пусть $x = 1', true], ['пусть имя = "текст"', true], ['пусть $x = 1 + 2', true],
    ['пусть $x = $y', true], ['пусть $x = ~1;0', true], ['пусть $x = 1 // комментарий', true],
    ['пусть x = 1', true], ['пусть', false], ['пусть $x', false], ['пусть $x = bad value', false]
  ]},
  { name: 'ждать', aliases: [], rows: [
    ['ждать 0', true], ['ждать 0.1', true], ['ждать 1', true], ['ждать $секунды', true],
    ['ждать 0.5 // комментарий', true], ['ждать 30', true], ['ждать 0.25', true],
    ['ждать', false], ['ждать -1', false], ['ждать 31', false]
  ]},
  { name: 'повторить', aliases: [], rows: [
    ['повторить 0 {\n}', true], ['повторить 1 {\n  сообщить "x"\n}', true], ['повторить 3 {\n  ждать 0\n}', true],
    ['повторить $n {\n}', true], ['повторить 2 {\n  пусть $i = 1\n}', true], ['повторить 1 { // комментарий\n}', true],
    ['повторить 4 {\n  создать точка 170;0\n}', true], ['повторить 1', false], ['повторить -1 {\n}', false], ['повторить 1 {', false]
  ]},
  { name: 'если', aliases: [], rows: [
    ['если 1 == 1 {\n}', true], ['если 1 != 2 {\n}', true], ['если 2 > 1 {\n}', true],
    ['если пусто 170;0 {\n}', true], ['если занято здесь {\n}', true], ['если есть тип=кнопка {\n}', true],
    ['если $x == 1 {\n  сообщить "x"\n} иначе {\n  сообщить "y"\n}', true],
    ['если {\n}', false], ['если 1 ??? 2 {\n}', false], ['если 1 == 1', false]
  ]},
  { name: 'шаблон', aliases: [], rows: [
    ['шаблон "x" {\n}', true], ['шаблон метка {\n  сообщить "x"\n}', true], ['шаблон "x" {\n  пусть $n = 1\n}', true],
    ['шаблон "x" { // комментарий\n}', true], ['шаблон $имя {\n}', true], ['шаблон "x" {\n  создать точка 170;0\n}', true],
    ['шаблон "x" {\n  вернуть 1\n}', false], ['шаблон {\n}', false], ['шаблон "x"', false], ['шаблон "x" {\n} шаблон', false]
  ]},
  { name: 'вызвать', aliases: [], rows: [
    ['шаблон "x" {\n}\nвызвать "x"', true], ['шаблон метка {\n}\nвызвать метка', true], ['шаблон "x" {\n  сообщить "ok"\n}\nвызвать "x"', true],
    ['шаблон "a b" {\n}\nвызвать "a b"', true], ['шаблон $имя {\n}\nвызвать $имя', true],
    ['шаблон "цикл" {\n  повторить 1 {\n    сообщить "x"\n  }\n}\nвызвать "цикл"', true], ['шаблон "ветка" {\n  если 1 == 1 {\n    сообщить "x"\n  }\n}\nвызвать "ветка"', true], ['вызвать', false], ['вызвать "', false], ['вызвать "неизвестный"', false]
  ]}
];
let auditCases = 0, auditCommands = 0;
for (const family of commandAuditFamilies) {
  assert.equal(family.rows.length, 10, family.name + ': audit must contain ten scenarios');
  for (const [source, expected] of family.rows) {
    const result = a.cmdValidate(source);
    assert.equal(result.ok, expected, family.name + ': ' + source);
    auditCases++;
  }
  auditCommands++;
  for (const alias of family.aliases) {
    for (const [source, expected] of family.rows) {
      const aliased = source.replace(new RegExp('^' + family.name), alias);
      const result = a.cmdValidate(aliased);
      assert.equal(result.ok, expected, alias + ': ' + aliased);
      auditCases++;
    }
    auditCommands++;
  }
}
assert.equal(a.cmdValidate('печать "x" уровень=неизвестный').ok, false);

// Окно выбора направления провода остаётся ручным по умолчанию. При включённой
// настройке применяется первое доступное направление, включая вариант 2, если
// на первом конце нет проводного блока.
const arrowAuto = nodes.get('arrowAutoFirst');
assert(arrowAuto);
assert(!arrowAuto.checked, 'automatic arrow selection defaults to off');
const arrowStyles = fs.readFileSync(path.join(__dirname, 'src/css/01-main.css'), 'utf8');
assert.match(arrowStyles, /\.modal-box \.arrow-actions\s*\{[^}]*flex-wrap:\s*nowrap/);
assert.match(arrowStyles, /\.modal-box \.arrow-actions button\s*\{[^}]*flex:\s*0 0 auto/);
const arrowModal = nodes.get('arrowModal');
const segmentCountBeforeArrow = a.getSegments().length;
a.startArrowSession({gx: 30, gy: 2}, {gx: 31, gy: 2}, {type: 'wire'}, {type: 'wire'});
assert(arrowModal.classList.contains('show'), 'manual selection opens the direction dialog');
assert.equal(a.getArrowSession().choice, 1);
nodes.get('arrowCancel').emit('click');
assert.equal(a.getArrowSession(), null);
assert.equal(a.getSegments().length, segmentCountBeforeArrow, 'cancel removes the provisional wire');
arrowAuto.checked = true;
a.startArrowSession({gx: 32, gy: 2}, {gx: 33, gy: 2}, {type: 'installer'}, {type: 'wire', color: '#123456'});
assert(!arrowModal.classList.contains('show'), 'automatic selection skips the direction dialog');
assert.equal(a.getArrowSession(), null, 'automatic choice commits immediately');
assert.equal(a.getSegments().length, segmentCountBeforeArrow + 1);
assert.deepEqual(
  (({ax, ay, bx, by, color}) => ({ax, ay, bx, by, color}))(a.getSegments().at(-1)),
  {ax: 33, ay: 2, bx: 32, by: 2, color: '#123456'},
  'automatic selection uses the first available endpoint direction and its color'
);
arrowAuto.checked = false;
a.startArrowSession({gx: 34, gy: 2}, {gx: 35, gy: 2}, {type: 'button'}, {type: 'piston'});
assert(!arrowModal.classList.contains('show'), 'one valid wire direction needs no dialog');
assert.equal(a.getArrowSession(), null, 'the sole valid direction commits immediately');
console.log('PASS: wire direction dialog defaults to manual choice, auto-select commits the first valid direction, and the four controls stay in one compact row.');

// Контур группы вокруг провода следует видимой стрелке между гранями блоков,
// включая наклонные и обратные направления. Обычный отрезок сохраняет прежнюю рамку.
const box = (segment, adx = 0, ady = 0, bdx = 0, bdy = 0) => Object.fromEntries(
  Object.entries(a.objBox(segment, adx, ady, bdx, bdy)).map(([key, value]) => [key, Number(value.toFixed(6))])
);
assert.deepEqual(box({ax: 0, ay: 0, bx: 4, by: 0, isWire: true}), {x1: 11, y1: -9, x2: 181, y2: 9});
assert.deepEqual(box({ax: 0, ay: 0, bx: 4, by: 3, isWire: true}), {x1: 11, y1: 6, x2: 181, y2: 138});
assert.deepEqual(box({ax: 4, ay: 3, bx: 0, by: 0, isWire: true}), {x1: 11, y1: 6, x2: 181, y2: 138});
assert.deepEqual(box({ax: 0, ay: 0, bx: 4, by: 0, isWire: true}, 1), {x1: 59, y1: -9, x2: 181, y2: 9});
assert.deepEqual(box({ax: 0, ay: 0, bx: 4, by: 0}), {x1: -9, y1: -9, x2: 201, y2: 9});
console.log('PASS: group outlines fit horizontal, diagonal, reversed and moved wires without extending to block centers.');

// Изолированные сценарии сигналов инвертора; отдельное поле не затрагивает
// последующие проверки команд и истории.
const inverterBoardSnapshot = a.snapshotBoard();
a.clearBoardForTest();
let inverterNow = Math.max(testNow, 20000);
function freshInverterBoard() { a.clearBoardForTest(); inverterNow += 5000; testNow = inverterNow; return inverterNow; }
function addInverter(type, gx, gy) { const d = a.newDeco(type, gx, gy); a.setDeco(d); return d; }
function addWire(ax, ay, bx, by, speedInf=false, arrowA=false, arrowB=true) {
  const s = {ax,ay,bx,by,isWire:true,speedInf,arrowA,arrowB,groups:[]}; a.setSegment(s); return s;
}

// Базовый выход и задержка: отрисованный пакет доходит до конечного блока.
let base = freshInverterBoard();
let inv = addInverter('inverter',0,0), outputBlock = addInverter('wire',4,0);
let invWire = addWire(0,0,4,0);
assert.equal(a.recomputeActive(),true); assert.equal(inv.isActive,true);
testNow=base+1000; a.recomputeActive();
assert.equal(outputBlock.isActive,true,'default inverter output reaches a wire block');
assert.equal(invWire.full,true,'the settled inverter wire keeps its designed thickness and full state');

// Удержание гасит выход немедленно, а отпускание восстанавливает его.
base=freshInverterBoard(); inv=addInverter('inverter',0,0);
const held=addInverter('button',0,1); held.toggleState=true;
testNow=base; a.recomputeActive(); assert.equal(inv.isActive,false);
for (const dt of [50,500,5000,30000]) { testNow=base+dt; a.recomputeActive(); assert.equal(inv.isActive,false,'held input remains dominant at '+dt+'ms'); }
held.toggleState=false; testNow=base+30001; a.recomputeActive(); assert.equal(inv.isActive,true,'release restores a normal inverter');

// Повторное нажатие кнопки длится одну секунду, не теряет фронт и не залипает.
base=freshInverterBoard(); inv=addInverter('inverter',0,0);
const pulse=addInverter('button',0,1); a.pressButton(pulse);
assert.equal(timerDelays.get(pulse._pt),1000,'a click pulse lasts one second');
testNow=base+100; a.recomputeActive(); assert.equal(inv.isActive,false);
testNow=base+999; a.recomputeActive(); assert.equal(inv.isActive,false,'the full one-second press still suppresses the inverter');
const pulseTimer=pulse._pt; testNow=base+1000; timers.get(pulseTimer)();
a.recomputeActive(); assert.equal(inv.isActive,true,'the inverter restores when the timed press ends');

// Несколько кнопок объединяются логическим ИЛИ: выход возвращается только после отпускания всех.
base=freshInverterBoard(); inv=addInverter('inverter',0,0);
const h1=addInverter('button',0,1), h2=addInverter('button',1,0); h1.toggleState=h2.toggleState=true;
testNow=base; a.recomputeActive(); assert.equal(inv.isActive,false);
h1.toggleState=false; testNow=base+100; a.recomputeActive(); assert.equal(inv.isActive,false,'one of two held inputs remains');
h2.toggleState=false; testNow=base+200; a.recomputeActive(); assert.equal(inv.isActive,true,'all released inputs restore the output');

// Провод передаёт на вход инвертора как мгновенно, так и с задержкой.
let routedInputCases=0;
for (const speedInf of [false,true]) for (const distance of [0.5,1,2,4]) {
  base=freshInverterBoard();
  const button=addInverter('button',-1,0); addInverter('wire',0,0); addInverter('wire',distance,0);
  const target=addInverter('inverter',distance+1,0); button.toggleState=true;
  addWire(0,0,distance,0,speedInf);
  testNow=base; a.recomputeActive();
  testNow=base+Math.max(10,Math.ceil(distance/5*1000)+10); a.recomputeActive();
  assert.equal(target.isActive,false,'routed input suppresses inverter; speedInf='+speedInf+', distance='+distance);
  routedInputCases++;
}
assert.equal(routedInputCases,8);

// Выходная стрелка работает в обоих направлениях осей, по диагонали и с обоими режимами скорости.
let outputRouteCases=0;
for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]) {
  for (const speedInf of [false,true]) {
    base=freshInverterBoard(); inv=addInverter('inverter',0,0);
    const target=addInverter('wire',dx*2,dy*2), seg=addWire(0,0,dx*2,dy*2,speedInf);
    testNow=base; a.recomputeActive();
    testNow=base+1000; a.recomputeActive();
    assert.equal(target.isActive,true,'inverter output route '+dx+','+dy+' speedInf='+speedInf);
    assert.equal(seg.full,true);
    outputRouteCases++;
  }
}
assert.equal(outputRouteCases,16);

// Принудительный сброс уже запущенного сигнала на длинном проводе.
base=freshInverterBoard(); inv=addInverter('inverter',0,0);
const stop=addInverter('button',0,1), farWire=addInverter('wire',4,0);
addWire(0,0,4,0,false);
testNow=base; a.recomputeActive(); testNow=base+1000; a.recomputeActive(); assert.equal(farWire.isActive,true);
stop.toggleState=true; testNow=base+1100; a.recomputeActive(); assert.equal(inv.isActive,false);
testNow=base+2000; a.recomputeActive(); assert.equal(farWire.isActive,false,'the old travelling packet drains after the wire delay');
testNow=base+10000; a.recomputeActive(); assert.equal(inv.isActive,false,'a long hold keeps output cleared');
stop.toggleState=false; testNow=base+10001; a.recomputeActive(); assert.equal(inv.isActive,true);
testNow=base+11000; a.recomputeActive(); assert.equal(farWire.isActive,true,'release sends a fresh full-strength packet');

// Инверторы питают соседние проводные блоки и триггеры, но не гасят себя.
base=freshInverterBoard(); inv=addInverter('inverter',0,0);
const adjacentWire=addInverter('wire',1,0), adjacentTrigger=addInverter('world',0,1);
testNow=base; a.recomputeActive(); testNow=base+100; a.recomputeActive();
assert.equal(inv.isActive,true); assert.equal(adjacentWire.isActive,true); assert.equal(adjacentTrigger.isActive,true);

// Обычный инвертор не отключает другой инвертор без специальной настройки.
base=freshInverterBoard(); const first=addInverter('inverter',0,0), second=addInverter('inverter',1,0);
testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(first.isActive,true); assert.equal(second.isActive,true,'inverter-to-inverter control is off by default');
first.invertOtherInverters=true; testNow=base+20; a.recomputeActive();
assert.equal(second.isActive,false,'an enabled inverter control disables a neighboring inverter');
assert.deepEqual({...a.decoColors(second)},{fill:'#174a7a',stroke:'#061d35'},'disabled inverter uses the dark blue state');
const blueTarget=addInverter('wire',4,0); addWire(0,0,4,0,true);
testNow=base+30; a.recomputeActive();
const blueOutput=a.getSegments().at(-1); assert.equal(blueOutput.color,undefined); assert.equal(blueOutput.strokeColor,undefined);
base=freshInverterBoard(); const rightSource=addInverter('inverter',1,0), leftTarget=addInverter('inverter',0,0);
rightSource.invertOtherInverters=true; testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(leftTarget._disabledByInverter,true,'direct inverter control works in either coordinate direction');

// Самопетля не может выключить источник; цикл из двух инверторов ограничен MAX_EVENTS.
base=freshInverterBoard(); inv=addInverter('inverter',0,0); addInverter('wire',1,0);
addWire(0,0,1,0,true); addWire(1,0,0,0,true);
testNow=base; a.recomputeActive(); testNow=base+20; a.recomputeActive(); assert.equal(inv.isActive,true,'an inverter ignores its own returning packet');
base=freshInverterBoard(); const loopA=addInverter('inverter',0,0), loopB=addInverter('inverter',1,0); loopA.invertOtherInverters=true;
testNow=base; a.recomputeActive(); testNow=base+20; a.recomputeActive();
assert.equal(loopA.isActive,true); assert.equal(loopB.isActive,false);
base=freshInverterBoard(); const mutualA=addInverter('inverter',0,0), mutualB=addInverter('inverter',1,0);
mutualA.invertOtherInverters=mutualB.invertOtherInverters=true;
for(let dt=0;dt<500;dt+=25) { testNow=base+dt; a.recomputeActive(); }
assert.equal(mutualA.isActive,true,'mutual inverter links settle to a deterministic stable state');
assert.equal(mutualB.isActive,false,'mutual inverter links do not alternate every frame');

// Замкнутый провод повторяет короткий входной импульс, а инвертор переключается
// по приходу каждого пакета, сохраняя интервалы между циклами.
base=freshInverterBoard();
const cycleButton=addInverter('button',0,1), cycleWireA=addInverter('wire',0,0);
const cycleWireB=addInverter('wire',2,0), cycleInverter=addInverter('inverter',2,1);
addWire(0,0,2,0,false); addWire(2,0,0,0,false); cycleButton.pulse=true;
testNow=base; a.recomputeActive(); cycleButton.pulse=false;
testNow=base+100; a.recomputeActive();
testNow=base+450; a.recomputeActive(); assert.equal(cycleInverter.isActive,false,'the first loop packet suppresses the inverter');
testNow=base+800; a.recomputeActive(); assert.equal(cycleInverter.isActive,true,'the inverter restores between loop packets');
testNow=base+1250; a.recomputeActive(); assert.equal(cycleInverter.isActive,false,'the next loop packet suppresses it again');

// Временный режим сам не запускается: только новый сигнал открывает секундное окно.
base=freshInverterBoard(); const temporary=addInverter('inverter',0,0), tempTarget=addInverter('wire',1,0);
a.setInverterTemporaryMode(temporary,true);
assert.deepEqual({...a.decoColors(temporary)},{fill:'#ce93d8',stroke:'#6a1b9a'});
testNow=base; a.recomputeActive(); assert.equal(temporary.isActive,false,'changing the mode alone does not start inversion');
testNow=base+5000; a.recomputeActive(); assert.equal(temporary.isActive,false,'temporary mode remains idle until an input arrives');
const tempTrigger=addInverter('button',0,1); tempTrigger.toggleState=true;
testNow=base+5100; a.recomputeActive(); assert.equal(temporary.isActive,true,'a received signal starts the temporary output immediately');
tempTrigger.toggleState=false; testNow=base+5101; a.recomputeActive();
testNow=base+6099; a.recomputeActive(); assert.equal(temporary.isActive,true,'temporary output lasts one second from the signal');
testNow=base+6101; a.recomputeActive(); assert.equal(temporary.isActive,false,'temporary output turns off after its one-second window');
testNow=base+6118; a.recomputeActive(); assert.equal(tempTarget.isActive,false,'downstream output clears after the temporary window');
base=freshInverterBoard(); const resumedTemporary=addInverter('inverter',0,0);
a.setInverterTemporaryMode(resumedTemporary,true); testNow=base; a.recomputeActive();
testNow=base+5000; a.recomputeActive();
assert.equal(resumedTemporary.isActive,false,'a paused page does not start temporary inversion without an input');

// Удерживаемый вход запускает одно окно, не перезапуская его на каждом кадре.
base=freshInverterBoard(); const tempHeld=addInverter('inverter',0,0), tempButton=addInverter('button',0,1);
a.setInverterTemporaryMode(tempHeld,true); tempButton.toggleState=true;
testNow=base; a.recomputeActive(); assert.equal(tempHeld.isActive,true,'a held button starts temporary inversion');
testNow=base+999; a.recomputeActive(); assert.equal(tempHeld.isActive,true,'held input does not suppress the active temporary window');
testNow=base+1001; a.recomputeActive(); assert.equal(tempHeld.isActive,false,'held input does not restart the one-second window');
tempButton.toggleState=false; testNow=base+5000; a.recomputeActive(); assert.equal(tempHeld.isActive,false,'release does not trigger a new temporary window');

// Новый импульс продлевает окно; отключение режима сразу возвращает постоянную палитру и работу.
base=freshInverterBoard(); const tempPulse=addInverter('inverter',0,0), pulseInput=addInverter('button',0,1);
a.setInverterTemporaryMode(tempPulse,true); testNow=base; a.recomputeActive();
testNow=base+1200; a.recomputeActive(); assert.equal(tempPulse.isActive,false);
pulseInput.toggleState=true; testNow=base+1300; a.recomputeActive();
assert.equal(tempPulse.isActive,true);
pulseInput.toggleState=false; testNow=base+1400; a.recomputeActive(); assert.equal(tempPulse.isActive,true);
pulseInput.toggleState=true; testNow=base+2000; a.recomputeActive();
assert.equal(tempPulse.isActive,true,'a second signal retriggers the one-second window');
pulseInput.toggleState=false; testNow=base+2050; a.recomputeActive();
testNow=base+2999; a.recomputeActive(); assert.equal(tempPulse.isActive,true);
testNow=base+3001; a.recomputeActive(); assert.equal(tempPulse.isActive,false);
a.setInverterTemporaryMode(tempPulse,false); testNow=base+2500; a.recomputeActive();
assert.equal(tempPulse.isActive,true,'unchecking temporary mode restores continuous inversion');

// Контекстное меню, история отмены, копирование и оттенки режима.
base=freshInverterBoard(); const menuInv=addInverter('inverter',0,0);
a.originalShowDeleteFor({kind:'deco',deco:menuInv},120,120);
function walkElements(el,out=[]) { if(!el||typeof el!=='object')return out;out.push(el);(el.children||[]).forEach(ch=>walkElements(ch,out));return out; }
const menuNodes=walkElements(nodes.get('deleteActions'));
const inverterChecks=menuNodes.filter(el=>el.type==='checkbox');
const tempCheck=inverterChecks[0]; const linkedCheck=inverterChecks[1];
assert(tempCheck && linkedCheck,'the inverter context menu has both mode checkboxes');
assert(menuNodes.some(el=>el.textContent==='Временное инвертирование'));
assert(menuNodes.some(el=>el.textContent==='Инвертировать саму работу инвертаторов (работает по синей стрелке провода от одного инвертора к другому)'));
const normalRender=a.getRender(); let renderRequests=0; a.setRender(()=>{renderRequests++;});
tempCheck.checked=true; tempCheck.onchange(); assert.equal(menuInv.temporaryInversion,true);
assert.equal(renderRequests,1,'checking temporary inversion requests an immediate field redraw');
assert.deepEqual({...a.decoColors(menuInv)},{fill:'#ce93d8',stroke:'#6a1b9a'},'temporary checkbox updates the block colors immediately');
assert.equal(a.drawDecoration(menuInv,false,0,0).children[0].getAttribute('fill'),'#ce93d8','the field renderer paints the temporary color');
tempCheck.checked=false; tempCheck.onchange(); assert.equal(menuInv.temporaryInversion,false);
assert.equal(renderRequests,2,'unchecking temporary inversion requests an immediate field redraw');
assert.deepEqual({...a.decoColors(menuInv)},{fill:'#fb8c00',stroke:'#a64b00'},'unchecking temporary mode restores the normal colors immediately');
assert.equal(a.drawDecoration(menuInv,false,0,0).children[0].getAttribute('fill'),'#fb8c00','the field renderer restores the normal color');
tempCheck.checked=true; tempCheck.onchange();
assert.equal(renderRequests,3);
assert.equal(linkedCheck.checked,false,'inverter link control is off initially');
linkedCheck.checked=true; linkedCheck.onchange(); assert.equal(menuInv.invertOtherInverters,true); assert.equal(renderRequests,4);
linkedCheck.checked=false; linkedCheck.onchange(); assert.equal(menuInv.invertOtherInverters,false); assert.equal(renderRequests,5);
a.setRender(normalRender);
const sections=walkElements(nodes.get('deleteActions')).filter(el=>el.tagName==='details');
assert.equal(sections.length,2,'inverter settings appear above the Groups section');
menuInv.invertOtherInverters=true;
const copied=a.makeDeco(a.snapDeco(menuInv),4,0,4,0); assert.equal(copied.temporaryInversion,true); assert.equal(copied.invertOtherInverters,true);
const importedMode=a.readConstruction(a.makeConstructionCode()).decorations.find(d=>d.type==='inverter');
assert.equal(importedMode.temporaryInversion,true,'construction export/import preserves the temporary mode');
assert.equal(importedMode.invertOtherInverters,true,'construction export/import preserves inverter link control');
a.applyAction({type:'SET_INVERTER_MODE',dec:menuInv,oldMode:false,newMode:true},'undo'); assert.equal(menuInv.temporaryInversion,false);
a.applyAction({type:'SET_INVERTER_MODE',dec:menuInv,oldMode:false,newMode:true},'redo'); assert.equal(menuInv.temporaryInversion,true);
a.applyAction({type:'SET_INVERTER_LINK_MODE',dec:menuInv,oldMode:false,newMode:true},'undo'); assert.equal(menuInv.invertOtherInverters,false);
a.applyAction({type:'SET_INVERTER_LINK_MODE',dec:menuInv,oldMode:false,newMode:true},'redo'); assert.equal(menuInv.invertOtherInverters,true);
function inverterMenuTitle(dec) {
  a.originalShowDeleteFor({kind:'deco',deco:dec},120,120);
  return walkElements(nodes.get('deleteActions')).find(el=>el.className==='log-title').textContent;
}
menuInv._disabledByInverter=false; menuInv.temporaryInversion=false;
assert.equal(inverterMenuTitle(menuInv),'инвертирующий блок');
menuInv.temporaryInversion=true;
assert.equal(inverterMenuTitle(menuInv),'инвертирующий блок (временный)');
menuInv._disabledByInverter=true;
assert.equal(inverterMenuTitle(menuInv),'инвертирующий блок (выключенный временный)');
menuInv.temporaryInversion=false;
assert.equal(inverterMenuTitle(menuInv),'инвертирующий блок (выключенный постоянный)');
menuInv._disabledByInverter=false; menuInv.temporaryInversion=true;

// Внешнее управление вновь включает инвертор; отключённый инвертор пропускает сигнал дальше.
base=freshInverterBoard(); const linkSource=addInverter('inverter',0,0), linkTarget=addInverter('inverter',4,0);
linkSource.invertOtherInverters=true; addWire(0,0,4,0,true); const reenableButton=addInverter('button',0,1);
testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(linkTarget._disabledByInverter,true,'inverter signal disables a downstream inverter');
reenableButton.toggleState=true; testNow=base+20; a.recomputeActive();
assert.equal(linkSource.isActive,false,'button input suppresses the controlling inverter');
testNow=base+30; a.recomputeActive();
assert.equal(linkTarget._disabledByInverter,false,'the target regains its inverter ability when the source turns off');
assert.equal(linkTarget.isActive,true,'the re-enabled target resumes normal inversion');

base=freshInverterBoard(); const forwardingSource=addInverter('inverter',0,0), forwardingTarget=addInverter('inverter',4,0);
const forwardingEnd=addInverter('wire',8,0); forwardingSource.invertOtherInverters=true;
addWire(0,0,4,0,true); addWire(4,0,8,0,true);
testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(forwardingTarget._disabledByInverter,true);
testNow=base+20; a.recomputeActive();
assert.equal(forwardingEnd.isActive,false,'the signal that disables an inverter does not leak through it to a trigger');
const forwardingButton=addInverter('button',4,1); forwardingButton.toggleState=true;
testNow=base+30; a.recomputeActive();
assert.equal(forwardingEnd.isActive,true,'an ordinary button signal still passes through a disabled inverter');

// Временный инвертор, выключенный управляющим сигналом, убирает свой выход
// и не подменяет его сигналом контроллера на соседнем мировом триггере.
base=freshInverterBoard(); const temporaryTarget=addInverter('inverter',0,0), worldAfterTemporary=addInverter('world',1,0);
const triggerButton=addInverter('button',1,3), temporaryController=addInverter('inverter',-3,0);
temporaryTarget.temporaryInversion=true;
addInverter('wire',0,3); addWire(0,3,0,0,true); addWire(-3,0,0,0,true);
triggerButton.toggleState=true;
testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(temporaryTarget.isActive,true,'the temporary inverter activates on the button signal');
assert.equal(worldAfterTemporary.isActive,true,'the temporary output initially activates the world trigger');
triggerButton.toggleState=false; testNow=base+11; a.recomputeActive();
temporaryController.invertOtherInverters=true; testNow=base+20; a.recomputeActive();
assert.equal(temporaryTarget._disabledByInverter,true,'the controller disables the temporary inverter');
testNow=base+30; a.recomputeActive();
assert.equal(worldAfterTemporary.isActive,false,'the disabled temporary inverter no longer keeps the world trigger active');

base=freshInverterBoard(); const disabledTempSource=addInverter('inverter',0,0), disabledTemp=addInverter('inverter',4,0);
disabledTempSource.invertOtherInverters=true; disabledTemp.temporaryInversion=true; addWire(0,0,4,0,true);
testNow=base; a.recomputeActive(); testNow=base+10; a.recomputeActive();
assert.equal(disabledTemp._disabledByInverter,true);
assert.deepEqual({...a.decoColors(disabledTemp)},{fill:'#174a7a',stroke:'#061d35'},'inverter control also darkens a temporary inverter');

// У активных установщика, группового, командного и мирового триггеров рисуется контур выделения.
function renderChildren(type) { const d=addInverter(type,0,0); d.isActive=true; return a.drawDecoration(d,false,0,0).children; }
for(const type of ['installer','group']) {
  const children=renderChildren(type); assert.equal(children[0].tagName,'circle');
  assert.equal(children[0].getAttribute('r'),'19');
}
const commandHighlight=renderChildren('command');
assert.equal(commandHighlight[0].tagName,'rect'); assert.equal(commandHighlight[0].getAttribute('width'),'38');
const worldHighlight=renderChildren('world');
assert.equal(worldHighlight[0].tagName,'polygon'); assert.equal(worldHighlight[0].getAttribute('stroke'),'#d81b60');

// Перетаскиваемая стрелка использует геометрию провода (корпус 7.5px и головка),
// а не тонкую линию с увеличенной длиной.
let arrowPreviewCases=0;
for (const [dx,dy] of [[4,0],[0,4],[4,3],[-4,-3]]) {
  freshInverterBoard();
  const arrow={ax:0,ay:0,bx:dx,by:dy,isWire:true,arrowB:true,groups:[]}; a.setSegment(arrow);
  const preview=a.setMovePreview({kind:'segment',segment:arrow},1,-1);
  assert(preview,'wire movement draws a preview');
  const body=preview.children.find(el=>el.height==='7.5');
  assert(body,'preview retains the standard 7.5px wide wire body');
  assert.equal(preview.children.some(el=>String(el.d||'').includes('L')),true,'preview retains its arrow head');
  assert.match(preview.transform,/rotate\(/); arrowPreviewCases++;
}
assert.equal(arrowPreviewCases,4);

// Стабильная сеть из многих постоянно активных инверторов кэшируется:
// повторные перерисовки не пересчитывают маршруты и циклы.
freshInverterBoard();
for (let i=0;i<250;i++) addInverter('inverter',i*3,0);
testNow=inverterNow; a.recomputeActive(); testNow=inverterNow+100; a.recomputeActive();
testNow=inverterNow+1000; assert.equal(a.recomputeActive(),false,'settled permanent inverter network takes the cached path');
for (let i=1;i<=100;i++) { testNow=inverterNow+1000+i*10; assert.equal(a.recomputeActive(),false,'cached network render '+i); }
const invalidateCacheButton=addInverter('button',0,1); invalidateCacheButton.toggleState=true;
testNow=inverterNow+3000; assert.equal(a.recomputeActive(),true,'a new active input invalidates the steady-state cache');
assert.equal(a.getDeco(0,0).isActive,false);
invalidateCacheButton.toggleState=false; testNow=inverterNow+4000; assert.equal(a.recomputeActive(),true);
assert.equal(a.getDeco(0,0).isActive,true,'releasing the new input restores the cached network result');

a.restoreBoardForTest(inverterBoardSnapshot);
console.log('PASS: inverter audit — 35+ signal scenarios for holds, one-second pulses, release, delayed wires, proximity, chains, loops, temporary mode, menu/history, drag geometry and cached steady-state load.');

const memoryBoardSnapshot = a.snapshotBoard();
assert.match(html, /data-deco="memory" aria-label="Блок памяти"/, 'the inventory includes the memory block');
assert.match(mainCss, /\.deco-btn\[data-deco="memory"\]\s*\{\s*background:\s*#bbdefb;/, 'the memory inventory tile has the blue electrical background');
function freshMemoryBoard() { a.clearBoardForTest(); testNow += 10000; return testNow; }
function memoryNode(type, gx, gy) { const d = a.newDeco(type, gx, gy); a.setDeco(d); return d; }
let memoryBase = freshMemoryBoard();
const emptyMemory = memoryNode('memory', 0, 0), emptyTarget = memoryNode('wire', 1, 0);
a.recomputeActive(); assert.equal(emptyMemory.memoryCharge, 0); assert.equal(emptyTarget.isActive, false);
addWire(0, 0, 1, 0);
a.recomputeActive();
assert.equal(emptyMemory.memoryCharge, 0, 'connecting an outgoing arrow does not charge empty memory');
assert.equal(emptyMemory.isActive, false, 'connecting an outgoing arrow does not light empty memory');
assert.equal(emptyTarget.isActive, false, 'connecting an outgoing arrow does not power its target');
assert.equal(a.getSegments().at(-1).active, false, 'the empty memory arrow itself remains unpowered');
testNow += 2000; a.recomputeActive();
assert.equal(emptyMemory.memoryCharge, 0, 'waiting does not create charge from an outgoing arrow');
assert.equal(emptyTarget.isActive, false, 'waiting does not activate the target');

memoryBase = freshMemoryBoard();
const emptyArrowMemory = memoryNode('memory', 0, 0), independentInverter = memoryNode('inverter', 4, 0);
const emptyArrow = addWire(0, 0, 4, 0);
a.recomputeActive(); testNow++; a.recomputeActive();
assert.equal(independentInverter.isActive, true, 'the distant inverter keeps its own normal state');
assert.equal(emptyArrowMemory.memoryCharge, 0, 'an inverter at the arrow destination does not send energy backwards');
assert.equal(emptyArrowMemory.isActive, false);
assert.equal(emptyArrow.active, false, 'the arrow from empty memory stays dark');

memoryBase = freshMemoryBoard();
const emptyWireSource = memoryNode('wire', 0, 0), emptyWireTarget = memoryNode('wire', 4, 0);
const emptyWireArrow = addWire(0, 0, 4, 0);
a.recomputeActive(); testNow += 2000; a.recomputeActive();
assert.equal(emptyWireSource.isActive, false, 'an isolated wire block does not generate energy');
assert.equal(emptyWireTarget.isActive, false, 'an outgoing arrow cannot power an isolated wire target');
assert.equal(emptyWireArrow.active, false, 'an isolated wire arrow stays unpowered');

memoryBase = freshMemoryBoard();
const pickedMemory = memoryNode('memory', 0, 0), pickedWire = memoryNode('wire', 4, 0);
a.startArrowSession({ gx: 0, gy: 0 }, { gx: 4, gy: 0 }, pickedMemory, pickedWire);
assert.equal(pickedMemory.memoryCharge, 0, 'the field arrow creation dialog does not spend or create charge');
assert.equal(pickedMemory.isActive, false);
assert.equal(pickedWire.isActive, false);
assert.equal(a.drawDecoration(emptyMemory, false, 0, 0).children[0].getAttribute('fill'), '#4caf50');
assert.equal(a.drawDecoration(emptyMemory, false, 0, 0).children[1].textContent, '0', 'the field shows its own charge');
emptyMemory.memoryCharge = 3; emptyMemory.memoryLimit = 12;
assert.equal(a.drawDecoration(emptyMemory, false, 0, 0).children[1].textContent, '3/12', 'the field shows charge and limit');
assert.match(a.generateCustomIcon({ points: [], segments: [], decorations: [{ type: 'memory', gx: 0, gy: 0, memoryCharge: 3, memoryLimit: 12 }] }), />3\/12<\/text>/, 'memory thumbnails show charge and limit');
emptyMemory.memoryCharge = 0; emptyMemory.memoryLimit = null;
assert.equal(a.decoColors({ ...emptyMemory, isActive: true }, false, null).fill, '#a5d6a7', 'receiving charge lights the block green');
assert.equal(a.decoColors({ ...emptyMemory, isActive: true }, false, null).stroke, '#66bb6a', 'receiving charge lights the border');

memoryBase = freshMemoryBoard();
const stored = memoryNode('memory', 0, 0), heldSource = memoryNode('button', -1, 0); heldSource.toggleState = true;
a.recomputeActive(); assert.equal(stored.memoryCharge, 1); assert.equal(stored.isActive, true);
testNow = memoryBase + 5000; a.recomputeActive(); assert.equal(stored.memoryCharge, 1, 'a held input gives one charge');
heldSource.toggleState = false; testNow++; a.recomputeActive();
testNow += 1100; a.recomputeActive(); assert.equal(stored.isActive, false);
heldSource.toggleState = true; testNow++; a.recomputeActive(); assert.equal(stored.memoryCharge, 2, 'a new activation adds one charge');
assert.equal(a.makeDeco(a.snapDeco(stored), 5, 5, 0, 0).memoryCharge, 2, 'copy preserves the stored count');
assert.equal(a.readConstruction(a.makeConstructionCode()).decorations.find(d => d.type === 'memory').memoryCharge, 2, 'construction export preserves the count');

memoryBase = freshMemoryBoard();
const concurrent = memoryNode('memory', 0, 0);
memoryNode('button', -1, 0).toggleState = true; memoryNode('button', 1, 0).toggleState = true;
a.recomputeActive(); assert.equal(concurrent.memoryCharge, 2, 'simultaneous sources each add one charge');

memoryBase = freshMemoryBoard();
const savedMemory = memoryNode('memory', 0, 0), savedTarget = memoryNode('world', 4, 0);
savedMemory.memoryCharge = 3; const savedArrow = addWire(0, 0, 4, 0);
a.recomputeActive(); testNow = memoryBase + 5000; a.recomputeActive();
assert.equal(savedMemory.memoryCharge, 3, 'connecting an arrow cannot spend previously stored energy');
assert.equal(savedTarget.isActive, false); assert.equal(savedArrow.active, false);
const savedButton = memoryNode('button', -1, 0); savedButton.toggleState = true;
testNow++; a.recomputeActive(); assert.equal(savedMemory.memoryCharge, 3, 'new input immediately releases one earlier charge');
assert.equal(savedTarget.isActive, false, 'finite-speed arrow still needs transit time');
testNow += 900; a.recomputeActive(); assert.equal(savedTarget.isActive, true, 'released charge reaches the arrow target');

memoryBase = freshMemoryBoard();
const picturedMemory = memoryNode('memory', 0, 0), picturedWire = memoryNode('wire', 4, 0), picturedButton = memoryNode('button', -1, 0);
picturedMemory.memoryCharge = 1;
const picturedArrow = addWire(0, 0, 4, 0);
a.recomputeActive(); picturedButton.toggleState = true; testNow++; a.recomputeActive();
testNow += 100; a.recomputeActive();
assert.equal(picturedMemory.memoryCharge, 1, 'a new input releases one earlier charge immediately');
assert.equal(picturedArrow.active, true, 'the outgoing arrow starts lighting without a one-second wait');
assert.equal(picturedWire.isActive, false, 'the wire block waits for the arrow travel time');
testNow += 800; a.recomputeActive();
assert.equal(picturedWire.isActive, true, 'the blue block receives the memory pulse after transit');

memoryBase = freshMemoryBoard();
const reproducedMemory = memoryNode('memory', 0, 0), reproducedButton = memoryNode('button', -1, 0);
for (let press = 0; press < 4; press++) {
  reproducedButton.toggleState = true; testNow++; a.recomputeActive();
  reproducedButton.toggleState = false; testNow++; a.recomputeActive();
}
assert.equal(reproducedMemory.memoryCharge, 4);
a.deleteDeco(reproducedButton);
const reproducedWire = memoryNode('wire', 4, 0);
const reproducedArrow = addWire(0, 0, 4, 0);
testNow += 2000; a.recomputeActive();
assert.equal(reproducedMemory.memoryCharge, 4, 'connecting the arrow after charging cannot drain memory');
assert.equal(reproducedWire.isActive, false);
assert.equal(reproducedArrow.active, false);

memoryBase = freshMemoryBoard();
const leftStore = memoryNode('memory', 0, 0), relayBlock = memoryNode('wire', 1, 0), rightStore = memoryNode('memory', 5, 0);
leftStore.memoryCharge = 1; const leftButton = memoryNode('button', -1, 0);
a.recomputeActive(); leftButton.toggleState = true; testNow++; a.recomputeActive();
testNow = memoryBase + 1100; a.recomputeActive();
leftButton.toggleState = false; testNow++; a.recomputeActive();
testNow = memoryBase + 2300; a.recomputeActive();
assert.equal(relayBlock.isActive, false); assert.equal(rightStore.memoryCharge, 0);
addWire(1, 0, 5, 0);
a.recomputeActive();
assert.equal(rightStore.memoryCharge, 0, 'a new arrow cannot carry an already finished memory pulse');

let memoryTopologyCases = 0;
for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
  for (let initialCharge = 1; initialCharge <= 5; initialCharge++) {
    for (let distance = 2; distance <= 6; distance++) {
      memoryBase = freshMemoryBoard();
      const source = memoryNode('memory', 0, 0);
      const relay = memoryNode('wire', dx, dy);
      const destination = memoryNode('memory', dx * (distance + 1), dy * (distance + 1));
      const sourceButton = memoryNode('button', -dx, -dy);
      source.memoryCharge = initialCharge;
      a.recomputeActive();
      sourceButton.toggleState = true; testNow++; a.recomputeActive();
      testNow = memoryBase + 1100; a.recomputeActive();
      sourceButton.toggleState = false; testNow++; a.recomputeActive();
      testNow = memoryBase + 2300; a.recomputeActive();
      assert.equal(relay.isActive, false);
      a.deleteDeco(sourceButton);
      const newArrow = addWire(dx, dy, dx * (distance + 1), dy * (distance + 1));
      a.recomputeActive();
      assert.equal(source.memoryCharge, initialCharge, 'historical input cannot drain stored charge after a new arrow');
      assert.equal(destination.memoryCharge, 0, 'historical output cannot enter a newly built arrow');
      assert.equal(newArrow.active, false, 'a newly built arrow cannot glow from an expired pulse');
      memoryTopologyCases++;
    }
  }
}
assert.equal(memoryTopologyCases, 100, 'the topology matrix covers one hundred placements');

memoryBase = freshMemoryBoard();
const oldSource = memoryNode('memory', 0, 0), oldRelay = memoryNode('wire', 1, 0);
oldSource.memoryCharge = 1; const oldButton = memoryNode('button', -1, 0);
a.recomputeActive(); oldButton.toggleState = true; testNow++; a.recomputeActive();
testNow = memoryBase + 1100; a.recomputeActive();
oldButton.toggleState = false; testNow++; a.recomputeActive();
testNow = memoryBase + 2300; a.recomputeActive();
const newRelay = memoryNode('wire', 2, 0), finalMemory = memoryNode('memory', 5, 0);
addWire(2, 0, 5, 0); a.recomputeActive();
assert.equal(newRelay.isActive, false, 'a newly placed relay cannot inherit an expired pulse');
assert.equal(finalMemory.memoryCharge, 0, 'an expired pulse cannot traverse a newly placed relay');

function auditInput(kind) {
  if (kind === 'button' || kind === 'diagonal') {
    const b = memoryNode('button', -1, kind === 'diagonal' ? -1 : 0);
    return { on() { b.toggleState = true; testNow++; a.recomputeActive(); }, off() { b.toggleState = false; testNow++; a.recomputeActive(); } };
  }
  if (kind === 'remote') {
    const b = memoryNode('button', -5, 0);
    memoryNode('wire', -4, 0); addWire(-4, 0, 0, 0, true);
    return { on() { b.toggleState = true; testNow++; a.recomputeActive(); }, off() { b.toggleState = false; testNow++; a.recomputeActive(); } };
  }
  const inv = memoryNode('inverter', -1, 0), b = memoryNode('button', -2, 0);
  inv.temporaryInversion = kind === 'temporary';
  if (kind === 'inverter') b.toggleState = true;
  a.recomputeActive();
  return kind === 'inverter'
    ? { on() { b.toggleState = false; testNow++; a.recomputeActive(); testNow++; a.recomputeActive(); }, off() { b.toggleState = true; testNow++; a.recomputeActive(); } }
    : { on() { b.toggleState = true; testNow++; a.recomputeActive(); testNow++; a.recomputeActive(); }, off() { b.toggleState = false; testNow++; a.recomputeActive(); } };
}
let memoryInteractionCases = 0;
for (const sourceType of ['button', 'diagonal', 'remote', 'inverter', 'temporary']) {
  for (const targetType of ['wire', 'world', 'memory', 'group', 'command']) {
    for (const workflow of ['output-first', 'input-first', 'empty-first', 'two-inputs']) {
      memoryBase = freshMemoryBoard();
      const gate = memoryNode('memory', 0, 0);
      gate.memoryCharge = workflow === 'empty-first' || workflow === 'two-inputs' ? 0 : 1;
      const input = auditInput(sourceType);
      if (workflow !== 'input-first') { memoryNode(targetType, 4, 0); addWire(0, 0, 4, 0, true); }
      a.recomputeActive();
      input.on();
      if (workflow === 'input-first') {
        input.off(); testNow += 2200; a.recomputeActive();
        const target = memoryNode(targetType, 4, 0); const arrow = addWire(0, 0, 4, 0, true);
        a.recomputeActive();
        assert.equal(target.isActive, false, `${sourceType}/${targetType}: past input cannot use a later output`);
        assert.equal(arrow.active, false);
        assert.equal(gate.memoryCharge, 2);
      } else {
        if (workflow === 'two-inputs') { input.off(); testNow += 1200; a.recomputeActive(); input.on(); }
        testNow += 100; a.recomputeActive();
        const target = a.getDeco(4, 0);
        const sends = workflow !== 'empty-first';
        assert.equal(target.isActive, sends, `${sourceType}/${targetType}/${workflow}: target activity`);
        assert.equal(gate.memoryCharge, 1, `${sourceType}/${targetType}/${workflow}: charge conservation`);
      }
      memoryInteractionCases++;
    }
  }
}
assert.equal(memoryInteractionCases, 100, 'one hundred source/target/timing interactions were exercised');

memoryBase = freshMemoryBoard();
const rapidTempMemory = memoryNode('memory', 1, 0), rapidTemp = memoryNode('inverter', 0, 0), rapidTempButton = memoryNode('button', -1, 0);
rapidTemp.temporaryInversion = true;
a.recomputeActive();
rapidTempButton.toggleState = true; testNow++; a.recomputeActive(); testNow++; a.recomputeActive();
assert.equal(rapidTempMemory.memoryCharge, 1);
rapidTempButton.toggleState = false; testNow++; a.recomputeActive();
rapidTempButton.toggleState = true; testNow++; a.recomputeActive(); testNow++; a.recomputeActive();
assert.equal(rapidTempMemory.memoryCharge, 2, 'a quick second temporary inverter activation gives a second impulse');

memoryBase = freshMemoryBoard();
const firstMemory = memoryNode('memory', 0, 0), firstWorld = memoryNode('world', 1, 0), firstButton = memoryNode('button', -1, 0);
firstButton.toggleState = true; a.recomputeActive();
testNow += 2000; a.recomputeActive(); assert.equal(firstMemory.memoryCharge, 1, 'first input is stored');
assert.equal(firstWorld.isActive, false, 'first input does not immediately pass through empty memory');
firstButton.toggleState = false; testNow++; a.recomputeActive();
firstButton.toggleState = true; testNow++; a.recomputeActive();
testNow += 100; a.recomputeActive(); assert.equal(firstMemory.memoryCharge, 1, 'second input releases exactly one earlier charge');
assert.equal(firstWorld.isActive, true);

memoryBase = freshMemoryBoard();
const nearMemory = memoryNode('memory', 0, 0), nearWorld = memoryNode('world', 1, 0);
nearMemory.memoryCharge = 2; a.recomputeActive(); testNow += 3000; a.recomputeActive();
assert.equal(nearMemory.memoryCharge, 2, 'proximity alone does not drain stored charge');
assert.equal(nearWorld.isActive, false);
const nearButton = memoryNode('button', -1, 0); nearButton.toggleState = true;
testNow++; a.recomputeActive(); testNow += 100; a.recomputeActive();
assert.equal(nearMemory.memoryCharge, 2); assert.equal(nearWorld.isActive, true, 'new input triggers nearby output');

memoryBase = freshMemoryBoard();
const chainSource = memoryNode('memory', 0, 0), chainReceiver = memoryNode('memory', 1, 0);
chainSource.memoryCharge = 2; const chainButton = memoryNode('button', -1, 0);
a.recomputeActive(); chainButton.toggleState = true; testNow++; a.recomputeActive();
testNow += 1100; a.recomputeActive();
assert.equal(chainSource.memoryCharge, 2); assert.equal(chainReceiver.memoryCharge, 1, 'memory can charge another memory');
testNow += 2000; a.recomputeActive(); assert.equal(chainReceiver.memoryCharge, 1, 'the receiving memory waits for its own new input');

memoryBase = freshMemoryBoard();
const inverterMemory = memoryNode('memory', 0, 0); memoryNode('inverter', -1, 0);
a.recomputeActive(); testNow++; a.recomputeActive();
assert.equal(inverterMemory.memoryCharge, 1, 'an inverter activation gives one charge');
testNow += 5000; a.recomputeActive(); assert.equal(inverterMemory.memoryCharge, 1, 'a permanent inverter counts only once');

memoryBase = freshMemoryBoard();
const delayedMemory = memoryNode('memory', 4, 0);
memoryNode('button', 0, 0).toggleState = true; memoryNode('wire', 1, 0); addWire(1, 0, 4, 0);
a.recomputeActive(); testNow += 400; a.recomputeActive(); assert.equal(delayedMemory.memoryCharge, 0);
testNow += 250; a.recomputeActive(); assert.equal(delayedMemory.memoryCharge, 1, 'wire input charges after transit');

memoryBase = freshMemoryBoard();
const instantMemory = memoryNode('memory', 4, 0);
memoryNode('button', 0, 0).toggleState = true; memoryNode('wire', 1, 0); addWire(1, 0, 4, 0, true);
a.recomputeActive(); assert.equal(instantMemory.memoryCharge, 1, 'instant wire input charges immediately');

memoryBase = freshMemoryBoard();
const fastMemory = memoryNode('memory', 0, 0), fastButton = memoryNode('button', -1, 0);
for (let cycle = 0; cycle < 5; cycle++) {
  fastButton.toggleState = true; testNow++; a.recomputeActive();
  fastButton.toggleState = false; testNow++; a.recomputeActive();
}
assert.equal(fastMemory.memoryCharge, 5, 'five rapid on/off pulses each add one charge');

memoryBase = freshMemoryBoard();
const independentA = memoryNode('memory', 0, 0), independentB = memoryNode('memory', 0, 1);
memoryNode('button', -1, 0).toggleState = true;
a.recomputeActive(); assert.equal(independentA.memoryCharge, 1); assert.equal(independentB.memoryCharge, 1);

memoryBase = freshMemoryBoard();
const departedButton = memoryNode('button', 0, 0);
memoryNode('world', 0, 1);
departedButton.toggleState = true; a.recomputeActive();
departedButton.toggleState = false; testNow += 10; a.recomputeActive();
const lateMemory = memoryNode('memory', 1, 0);
testNow += 10; a.recomputeActive();
assert.equal(lateMemory.memoryCharge, 0, 'memory placed after a pulse cannot collect it retroactively');

memoryBase = freshMemoryBoard();
const configuredMemory = memoryNode('memory', 0, 0);
assert.equal(configuredMemory.memoryCharge, 0); assert.equal(configuredMemory.memoryLimit, null);
assert.equal(configuredMemory.memoryNoOutput, false); assert.equal(configuredMemory.memoryPassOverflow, true);
a.originalShowDeleteFor({ kind: 'deco', deco: configuredMemory }, 120, 120);
const memoryMenuNodes = walkElements(nodes.get('deleteActions'));
assert.equal(memoryMenuNodes.filter(el => el.tagName === 'details').length, 2, 'memory settings appear before Groups');
const memoryInputs = memoryMenuNodes.filter(el => el.type === 'text');
const memoryChecks = memoryMenuNodes.filter(el => el.type === 'checkbox');
const memoryOk = memoryMenuNodes.filter(el => el.textContent === 'ОК');
assert.equal(memoryInputs.length, 2); assert.equal(memoryChecks.length, 2); assert.equal(memoryOk.length, 2);
memoryInputs[0].value = '7'; memoryOk[0].onclick({ stopPropagation() {} });
assert.equal(configuredMemory.memoryBaseCharge, 7); assert.equal(configuredMemory.memoryCharge, 7);
memoryInputs[1].value = '2'; memoryOk[1].onclick({ stopPropagation() {} }); assert.equal(configuredMemory.memoryLimit, 2);
memoryInputs[1].value = 'нету'; memoryOk[1].onclick({ stopPropagation() {} }); assert.equal(configuredMemory.memoryLimit, null);
memoryInputs[1].value = '2'; memoryOk[1].onclick({ stopPropagation() {} });
memoryInputs[0].value = '-1'; memoryOk[0].onclick({ stopPropagation() {} });
assert.equal(configuredMemory.memoryCharge, 7, 'invalid base number is not applied');
memoryChecks[0].checked = true; memoryChecks[0].onchange();
assert.equal(configuredMemory.memoryNoOutput, true);
assert.equal(a.decoColors(configuredMemory, false, null).fill, '#e53935');
memoryChecks[0].checked = false; memoryChecks[0].onchange();
assert.equal(a.decoColors(configuredMemory, false, null).fill, '#4caf50');
memoryChecks[1].checked = false; memoryChecks[1].onchange();
assert.equal(configuredMemory.memoryPassOverflow, false);
assert.equal(a.makeDeco(a.snapDeco(configuredMemory), 4, 0, 4, 0).memoryLimit, 2);
assert.equal(a.readConstruction(a.makeConstructionCode()).decorations.find(d => d.type === 'memory').memoryPassOverflow, false);
assert.equal(a.normalizeMemoryLimit('2^64'), '18446744073709551616', 'the 2^64 shortcut is stored exactly');
assert.equal(a.normalizeMemoryLimit('18446744073709551616'), '18446744073709551616', 'the exact decimal form is accepted');
assert.equal(a.normalizeMemoryLimit('18446744073709551617'), null, 'limits above 2^64 are rejected');
memoryInputs[1].value = '2^64'; memoryOk[1].onclick({ stopPropagation() {} });
assert.equal(configuredMemory.memoryLimit, '18446744073709551616'); assert.equal(memoryInputs[1].value, '2^64');
assert.equal(a.drawDecoration(configuredMemory, false, 0, 0).children.at(-1).textContent, '7/2^64', 'the field view displays the large limit without rounding');
assert.match(a.generateCustomIcon({ points: [], segments: [], decorations: [configuredMemory] }), />7\/2\^64<\/text>/, 'custom inventory icons show the same limit');
assert.equal(a.readConstruction(a.makeConstructionCode()).decorations.find(d => d.type === 'memory').memoryLimit,
  '18446744073709551616', 'construction exchange preserves the exact large limit');
a.saveState();
assert.equal(JSON.parse(storedValues.get('setka5_2_v1')).d.find(d => d.type === 'memory').memoryLimit,
  '18446744073709551616', 'autosave preserves the exact large limit');
a.loadState();
assert.equal(a.getDeco(0, 0).memoryLimit, '18446744073709551616', 'reload preserves the exact large limit');

memoryBase = freshMemoryBoard();
const limitedMemory = memoryNode('memory', 0, 0), limitedTarget = memoryNode('wire', 4, 0), limitedButton = memoryNode('button', -1, 0);
limitedMemory.memoryLimit = 1; addWire(0, 0, 4, 0, true);
limitedButton.toggleState = true; a.recomputeActive();
assert.equal(limitedMemory.memoryCharge, 1); assert.equal(limitedTarget.isActive, false);
testNow += 2000; a.recomputeActive(); assert.equal(limitedTarget.isActive, false, 'held accepted input does not become overflow on redraw');
limitedButton.toggleState = false; testNow++; a.recomputeActive();
limitedButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(limitedMemory.memoryCharge, 1); assert.equal(limitedTarget.isActive, true, 'a fresh overflow impulse passes a green block');

memoryBase = freshMemoryBoard();
const blockedOverflow = memoryNode('memory', 0, 0), blockedTarget = memoryNode('wire', 4, 0), blockedButton = memoryNode('button', -1, 0);
blockedOverflow.memoryLimit = 0; blockedOverflow.memoryPassOverflow = false; addWire(0, 0, 4, 0, true);
blockedButton.toggleState = true; a.recomputeActive();
assert.equal(blockedOverflow.memoryCharge, 0); assert.equal(blockedTarget.isActive, false, 'unchecked overflow absorbs excess energy');
blockedOverflow.memoryPassOverflow = true; blockedOverflow.memoryNoOutput = true;
testNow++; a.recomputeActive(); assert.equal(blockedTarget.isActive, false, 'red memory never passes overflow');

memoryBase = freshMemoryBoard();
const nearbyOverflow = memoryNode('memory', 0, 0), nearbyReceiver = memoryNode('world', 1, 0), nearbyButton = memoryNode('button', -1, 0);
nearbyOverflow.memoryLimit = 0;
nearbyButton.toggleState = true; a.recomputeActive();
assert.equal(nearbyOverflow.memoryCharge, 0); assert.equal(nearbyReceiver.isActive, true, 'overflow also passes to nearby receivers');

memoryBase = freshMemoryBoard();
const redMemory = memoryNode('memory', 0, 0), redTarget = memoryNode('wire', 4, 0), redButton = memoryNode('button', -1, 0);
redMemory.memoryNoOutput = true; addWire(0, 0, 4, 0, true);
redButton.toggleState = true; a.recomputeActive();
redButton.toggleState = false; testNow++; a.recomputeActive();
redButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(redMemory.memoryCharge, 2); assert.equal(redTarget.isActive, false, 'red memory stores input without releasing it');
redMemory.memoryNoOutput = false;
redButton.toggleState = false; testNow++; a.recomputeActive();
redButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(redMemory.memoryCharge, 2); assert.equal(redTarget.isActive, true, 'green mode resumes output on a new impulse');

memoryBase = freshMemoryBoard();
const blockedVisual = memoryNode('memory', 0, 0);
blockedVisual.memoryCharge = 10; blockedVisual.memoryLimit = 10; blockedVisual.memoryPassOverflow = false;
const blockedVisualParts = a.drawDecoration(blockedVisual, false, 0, 0).children;
assert.equal(blockedVisualParts[0].getAttribute('stroke'), '#8e1b1b', 'full non-passing memory has dark red outer contour');
assert.equal(blockedVisualParts[1].getAttribute('stroke'), '#1b5e20', 'full non-passing memory keeps dark green inner contour');
blockedVisual.memoryCharge = 1; blockedVisual.memoryLimit = 5;
const nonPassingVisualParts = a.drawDecoration(blockedVisual, false, 0, 0).children;
assert.equal(nonPassingVisualParts[0].getAttribute('stroke'), '#8e1b1b', 'non-passing mode is visible before the block reaches its limit');
assert.equal(nonPassingVisualParts[0].getAttribute('fill'), '#1b5e20', 'the area between contours is dark green');
assert.equal(nonPassingVisualParts[1].getAttribute('x'), '-16', 'inner green contour sits close inside the red contour');
const nonPassingIcon = a.generateCustomIcon({ points: [], segments: [], decorations: [{ type: 'memory', gx: 0, gy: 0, memoryCharge: 1, memoryLimit: 5, memoryPassOverflow: false }] });
assert.match(nonPassingIcon, /stroke="#8e1b1b"[\s\S]*stroke="#1b5e20"/, 'custom thumbnails show the same non-passing memory contours');

memoryBase = freshMemoryBoard();
const routeSource = memoryNode('memory', 0, 0), routeShortWire = memoryNode('wire', 2, 0), routeLongWire = memoryNode('wire', 0, 2);
const routeFull = memoryNode('memory', 4, 0), routeOpen = memoryNode('memory', 0, 4), routeButton = memoryNode('button', -1, 0);
routeFull.memoryCharge = 10; routeFull.memoryLimit = 10; routeFull.memoryPassOverflow = false; routeSource.memoryCharge = 1;
addWire(0, 0, 2, 0, true); addWire(2, 0, 4, 0, true); addWire(0, 0, 0, 2, true); addWire(0, 2, 0, 4, true);
a.recomputeActive(); routeButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(routeSource.memoryCharge, 1, 'one stored charge is released from the source');
assert.equal(routeFull.memoryCharge, 10, 'a full non-passing branch is skipped');
assert.equal(routeOpen.memoryCharge, 1, 'the available branch receives the pulse');

memoryBase = freshMemoryBoard();
const farSource = memoryNode('memory', 0, 0), nearWire = memoryNode('wire', 2, 0), farWireA = memoryNode('wire', 0, 2), farWireB = memoryNode('wire', 0, 4);
const nearTarget = memoryNode('memory', 4, 0), farTarget = memoryNode('memory', 0, 6), farButton = memoryNode('button', -1, 0);
farSource.memoryCharge = 1;
addWire(0, 0, 2, 0, true); addWire(2, 0, 4, 0, true); addWire(0, 0, 0, 2, true); addWire(0, 2, 0, 4, true); addWire(0, 4, 0, 6, true);
a.recomputeActive(); farButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(farTarget.memoryCharge, 1, 'the farther available branch is preferred');
assert.equal(nearTarget.memoryCharge, 0, 'the nearer branch waits while the farther branch is available');

memoryBase = freshMemoryBoard();
const deadEndSource = memoryNode('memory', 0, 0), deadEndWire = memoryNode('wire', 2, 0);
const deadEndRelay = memoryNode('memory', 4, 0), deadEndWire2 = memoryNode('wire', 6, 0);
const deadEndFull = memoryNode('memory', 8, 0), liveWire = memoryNode('wire', 0, 2);
const liveReceiver = memoryNode('memory', 0, 4), deadEndButton = memoryNode('button', -1, 0);
deadEndSource.memoryCharge = 1; deadEndRelay.memoryCharge = 1; deadEndRelay.memoryLimit = 5;
deadEndFull.memoryCharge = 10; deadEndFull.memoryLimit = 10; deadEndFull.memoryPassOverflow = false;
addWire(0, 0, 2, 0, true); addWire(2, 0, 4, 0, true); addWire(4, 0, 6, 0, true); addWire(6, 0, 8, 0, true);
addWire(0, 0, 0, 2, true); addWire(0, 2, 0, 4, true);
a.recomputeActive(); deadEndButton.toggleState = true; testNow++; a.recomputeActive();
testNow += 600; a.recomputeActive();
assert.equal(deadEndRelay.memoryCharge, 2, 'a free relay is charged even when its downstream sink is full');
assert.equal(deadEndFull.memoryCharge, 10, 'the full downstream sink does not consume forwarded energy');
assert.equal(liveReceiver.memoryCharge, 0, 'equal-distance branches keep deterministic route ordering');

memoryBase = freshMemoryBoard();
const passSource = memoryNode('memory', 0, 0), passWire = memoryNode('wire', 2, 0), passThrough = memoryNode('memory', 4, 0), passEndWire = memoryNode('wire', 6, 0), passEnd = memoryNode('memory', 8, 0), passButton = memoryNode('button', -1, 0);
passSource.memoryCharge = 1; passThrough.memoryCharge = 5; passThrough.memoryLimit = 5; passThrough.memoryPassOverflow = true;
addWire(0, 0, 2, 0, true); addWire(2, 0, 4, 0, true); addWire(4, 0, 6, 0, true); addWire(6, 0, 8, 0, true);
a.recomputeActive(); passButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(passThrough.memoryCharge, 5, 'a full pass-through block keeps its charge');
assert.equal(passEnd.memoryCharge, 1, 'a full pass-through block forwards to a farther available memory');

memoryBase = freshMemoryBoard();
const reloadMemory = memoryNode('memory', 0, 0), reloadButton = memoryNode('button', -1, 0);
reloadMemory.memoryCharge = 3;
reloadMemory.memoryBaseCharge = 2; reloadMemory.memoryLimit = 5; reloadMemory.memoryPassOverflow = false;
reloadMemory._memoryKey = a.key(0, 0);
reloadMemory._memorySeen = new Map([['old', 42]]);
reloadMemory._memoryGlowUntil = 1000000000;
const reloadArrow = addWire(0, 0, 4, 0);
reloadArrow._signalBornAt = 999999999;
reloadArrow._signalRouteKey = '0,0>4,0';
a.saveState();
const savedMemoryState = JSON.parse(storedValues.get('setka5_2_v1'));
assert.equal(savedMemoryState.d.find(d => d.type === 'memory').memoryCharge, 3, 'stored charge survives autosave');
assert.equal(Object.hasOwn(savedMemoryState.d.find(d => d.type === 'memory'), '_memoryGlowUntil'), false, 'autosave omits the glow timer');
assert.equal(Object.hasOwn(savedMemoryState.s[0], '_signalBornAt'), false, 'autosave omits the arrow timer');
const oldMemoryState = savedMemoryState.d.find(d => d.type === 'memory');
oldMemoryState._memoryKey = a.key(0, 0);
oldMemoryState._memorySeen = {};
oldMemoryState._memoryGlowUntil = 1000000000;
savedMemoryState.s[0]._signalBornAt = 999999999;
storedValues.set('setka5_2_v1', JSON.stringify(savedMemoryState));
const beforeReloadClock = testNow;
testNow = 10;
a.loadState(); a.recomputeActive();
const loadedMemory = a.getDeco(0, 0), loadedButton = a.getDeco(-1, 0);
assert.equal(loadedMemory.memoryCharge, 3);
assert.equal(loadedMemory.memoryBaseCharge, 2); assert.equal(loadedMemory.memoryLimit, 5);
assert.equal(loadedMemory.memoryPassOverflow, false);
assert.equal(loadedMemory.isActive, false, 'old saved glow does not survive page reload');
loadedButton.toggleState = true; testNow++; a.recomputeActive();
assert.equal(loadedMemory.memoryCharge, 4, 'the button works after loading an old memory save');
assert.equal(loadedMemory.isActive, true, 'the new button input lights memory normally');
Object.assign(a.view, { x: 0, y: 0, k: 1 }); a.applyView();
a.placeDecorationAt(384, 384, 'wire');
assert.equal(a.getDeco(8, 8).type, 'wire', 'blocks can be placed after loading an old memory save');
testNow = beforeReloadClock;

// Замкнутый контур из четырёх синих стрелок должен возвращать импульс
// в память-источник и запускать следующую передачу. Перебираем 25 геометрий
// и восемь разных промежуточных узлов в боковой ветке.
let memoryCycleReturnCases = 0;
const memoryCycleBranchTypes = [
  { type: 'wire' }, { type: 'wire', ignoreAdjacentSignals: true }, { type: 'button' }, { type: 'installer' },
  { type: 'group' }, { type: 'command' }, { type: 'world' }, { type: 'memory' }
];
function rotateMemoryCyclePoint(x, y, turns) {
  if (turns === 1) return [-y, x];
  if (turns === 2) return [-x, -y];
  if (turns === 3) return [y, -x];
  return [x, y];
}
for (let cycleCase = 0; cycleCase < 200; cycleCase++) {
  const shape = Math.floor(cycleCase / memoryCycleBranchTypes.length);
  const width = 2 + shape % 5, height = 2 + Math.floor(shape / 5) % 5;
  const turns = 0, speedInf = true;
  const branchConfig = memoryCycleBranchTypes[cycleCase % memoryCycleBranchTypes.length];
  const pos = (x, y) => rotateMemoryCyclePoint(x, y, turns);
  const [ax, ay] = pos(width, 0), [bx, by] = pos(width, height), [cx, cy] = pos(0, height);
  const [rx, ry] = pos(width + 2, height), [tx, ty] = pos(width + 4, height);
  const memoryBase = freshMemoryBoard();
  const cycleSource = memoryNode('memory', 0, 0), cycleButtonInput = memoryNode('button', -1, 0);
  const cycleA = memoryNode('wire', ax, ay), cycleB = memoryNode('wire', bx, by), cycleC = memoryNode('wire', cx, cy);
  const branchRelay = memoryNode(branchConfig.type, rx, ry), branchSink = memoryNode('memory', tx, ty);
  branchRelay.ignoreAdjacentSignals = branchConfig.ignoreAdjacentSignals === true;
  cycleSource.memoryCharge = 1;
  if (branchRelay.type === 'memory') { branchRelay.memoryLimit = 0; branchRelay.memoryPassOverflow = true; }
  addWire(0, 0, ax, ay, speedInf); addWire(ax, ay, bx, by, speedInf);
  addWire(bx, by, cx, cy, speedInf); addWire(cx, cy, 0, 0, speedInf);
  addWire(bx, by, rx, ry, speedInf); addWire(rx, ry, tx, ty, speedInf);
  cycleButtonInput.toggleState = true;
  testNow = memoryBase; a.recomputeActive();
  assert.equal(cycleSource._memoryRunSerial, 1, 'source memory starts the first cycle route, case ' + cycleCase);
  testNow = memoryBase + 1100;
  a.recomputeActive();
  assert(cycleSource._memoryRunSerial >= 2,
    'a four-arrow return starts another source-memory send, case ' + cycleCase + ', branch=' + branchConfig.type + ', speedInf=' + speedInf);
  assert(branchSink.memoryCharge >= 1, 'the branch receiver gets the signal, case ' + cycleCase);
  memoryCycleReturnCases++;
}
assert.equal(memoryCycleReturnCases, 200);

memoryBase = freshMemoryBoard();
const delayedCycleSource = memoryNode('memory', 0, 0), delayedCycleButton = memoryNode('button', -1, 0);
memoryNode('wire', 2, 0); memoryNode('wire', 2, 2); memoryNode('wire', 0, 2); memoryNode('memory', 4, 2);
delayedCycleSource.memoryCharge = 1;
addWire(0, 0, 2, 0); addWire(2, 0, 2, 2); addWire(2, 2, 0, 2); addWire(0, 2, 0, 0); addWire(2, 2, 4, 2);
delayedCycleButton.toggleState = true; testNow = memoryBase; a.recomputeActive();
delayedCycleButton.toggleState = false;
for (let frame = 1; frame <= 60; frame++) { testNow = memoryBase + frame * 50; a.recomputeActive(); }
assert(delayedCycleSource._memoryRunSerial >= 2, 'a finite-speed four-arrow cycle returns the pulse to memory');

a.restoreBoardForTest(memoryBoardSnapshot);
console.log('PASS: memory block audit — 100 source/receiver/timing interactions, 100 topology regressions, 200 closed-loop return circuits plus finite-speed cycle timing, and focused storage, pulse, UI and persistence checks.');

// Те же положительные строки исполняются интерпретатором в предпросмотре.
// Это проверяет не только грамматику, но и маршрутизацию каждой формы до
// runtime: селекторы, параметры, ветвления, циклы, шаблоны и вывод.
let runtimeAuditCases = 0;
for (const family of commandAuditFamilies) {
  for (const alias of [family.name, ...family.aliases]) {
    for (const [source, expected] of family.rows) {
      if (!expected) continue;
      const code = source.replace(new RegExp('^' + family.name), alias);
      cmd.code = code;
      a.setDeco(cmd);
      a.runCommandBlock(cmd, { preview: true });
      assert.equal(a.isCommandRunning(), false, alias + ': runtime did not finish: ' + code);
      assert(Array.isArray(a.getCommandResults(cmd)), alias + ': missing runtime result: ' + code);
      runtimeAuditCases++;
    }
  }
}

console.log('PASS: syntax/DOM IDs, grid coverage and spacing, wheel zoom, right-click/touch interactions, panel bounds, command parser, preview, execution, wait, safe mode, token suggestions, single-object movement, links, construction exchange and undo.');
console.log('PASS: command audit — ' + auditCases + ' scenarios across ' + auditCommands + ' executable command forms, ten per form; invalid syntax, aliases, selectors, coordinates, parameters, blocks and comments included.');
console.log('PASS: runtime preview audit — ' + runtimeAuditCases + ' valid scenarios executed through the interpreter without leaving staged changes.');
console.log('PASS: color hint audit — ' + colorHintTestCount + ' scenarios across 10 syntactic contexts, 10 color forms, automatic completion and context-menu activation.');

// Поршень сдвигает до десяти блоков по каждой из четырёх осей.
const pistonBoardSnapshot = a.snapshotBoard();
for (const rotation of [0, 90, 180, 270]) {
  a.clearBoardForTest(); testNow += 10000;
  const piston = a.newDeco('piston', 0, 0); piston.rotation = rotation; a.setDeco(piston);
  const [dx, dy] = [[1,0],[0,1],[-1,0],[0,-1]][rotation / 90];
  for (let n = 1; n <= 10; n++) a.setDeco(a.newDeco(n === 5 ? 'piston' : 'wire', dx * n, dy * n));
  const linked = addWire(dx, dy, 2 * dx, 2 * dy, true);
  assert.equal(a.firePiston(piston), true);
  assert.equal(piston.pistonExtended, true);
  assert.equal(a.getDeco(dx * 11, dy * 11).type, 'wire');
  assert.equal(a.getDeco(dx * 6, dy * 6).type, 'piston', 'a piston can push another piston');
  assert.equal(linked.ax, 2 * dx); assert.equal(linked.bx, 3 * dx);
  assert.equal(linked.ay, 2 * dy); assert.equal(linked.by, 3 * dy);
  assert.equal(a.firePiston(piston), true); assert.equal(piston.pistonExtended, false);
}
a.clearBoardForTest(); testNow += 10000;
const overfullPiston = a.newDeco('piston', 0, 0); a.setDeco(overfullPiston);
for (let n = 1; n <= 11; n++) a.setDeco(a.newDeco('wire', n, 0));
assert.equal(a.firePiston(overfullPiston), false);
assert.equal(overfullPiston.pistonExtended, false); assert.equal(a.getDeco(1, 0).type, 'wire');
a.clearBoardForTest(); testNow += 10000;
const textBlockedPiston = a.newDeco('piston', 0, 0); a.setDeco(textBlockedPiston);
a.setDeco(a.newDeco('text', 1, 0));
assert.equal(a.firePiston(textBlockedPiston), false, 'a piston cannot move text');
a.clearBoardForTest(); testNow += 10000;
const signalPiston = a.newDeco('piston', 0, 0), signalButton = a.newDeco('button', -1, 0);
a.setDeco(signalPiston); a.setDeco(signalButton);
a.recomputeActive(); a.processInstallers();
signalButton.toggleState = true; testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(signalPiston.pistonExtended, true, 'the first signal extends the piston');
signalButton.toggleState = false; testNow++; a.recomputeActive(); a.processInstallers();
signalButton.toggleState = true; testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(signalPiston.pistonExtended, false, 'the next signal retracts the piston');
let pistonMatrixCases = 0;
for (const rotation of [0, 90, 180, 270]) for (let count = 0; count <= 10; count++) {
  a.clearBoardForTest(); testNow += 10000;
  const [dx, dy] = [[1,0],[0,1],[-1,0],[0,-1]][rotation / 90];
  const piston = a.newDeco('piston', 0, 0); piston.rotation = rotation; a.setDeco(piston);
  for (let n = 1; n <= count; n++) a.setDeco(a.newDeco(n % 3 === 0 ? 'piston' : 'wire', dx * n, dy * n));
  assert.equal(a.firePiston(piston), true, 'push ' + count + ' blocks at ' + rotation + ' degrees');
  assert.equal(piston.pistonExtended, true);
  if (count) {
    const carried = a.getDeco(2 * dx, 2 * dy);
    assert(carried);
    const transformAt = time => { testNow = piston._pistonAnimAt + time; return a.drawDecoration(carried, false, 0, 0).getAttribute('transform'); };
    assert.equal(transformAt(0), 'translate(' + (48 * dx) + ',' + (48 * dy) + ')');
    assert.equal(transformAt(500), 'translate(' + (72 * dx) + ',' + (72 * dy) + ')');
    assert.equal(transformAt(1000), 'translate(' + (96 * dx) + ',' + (96 * dy) + ')');
    assert(a.getDeco((count + 1) * dx, (count + 1) * dy));
  }
  pistonMatrixCases++;
}
for (const rotation of [0, 90, 180, 270]) {
  a.clearBoardForTest(); testNow += 10000;
  const [dx, dy] = [[1,0],[0,1],[-1,0],[0,-1]][rotation / 90];
  const piston = a.newDeco('piston', 0, 0); piston.rotation = rotation; a.setDeco(piston);
  for (let n = 1; n <= 11; n++) a.setDeco(a.newDeco('wire', dx * n, dy * n));
  assert.equal(a.firePiston(piston), false);
  assert(a.getDeco(dx, dy)); assert(a.getDeco(11 * dx, 11 * dy));
  pistonMatrixCases++;
}
a.clearBoardForTest(); testNow += 10000;
const blockedByText = a.newDeco('piston', 0, 0); a.setDeco(blockedByText); a.setDeco(a.newDeco('text', 1, 0));
assert.equal(a.firePiston(blockedByText), false); pistonMatrixCases++;
a.clearBoardForTest(); testNow += 10000;
const linkedPiston = a.newDeco('piston', 0, 0); a.setDeco(linkedPiston);
a.setDeco(a.newDeco('wire', 1, 0)); a.setDeco(a.newDeco('wire', 2, 0));
const movingArrow = addWire(1, 0, 2, 0, true);
assert.equal(a.firePiston(linkedPiston), true);
assert.equal(movingArrow._pistonMoveAx, 1); assert.equal(movingArrow._pistonMoveBx, 1); assert.equal(movingArrow._pistonMoveAt, linkedPiston._pistonAnimAt);
pistonMatrixCases++;
a.clearBoardForTest(); testNow += 10000;
const attachedPiston = a.newDeco('piston', 0, 0); a.setDeco(attachedPiston);
a.setDeco(a.newDeco('wire', 1, 0)); a.setDeco(a.newDeco('wire', 1, 2));
const stretchedArrow = addWire(1, 0, 1, 2, true);
assert.equal(a.firePiston(attachedPiston), true);
assert.equal(stretchedArrow.ax, 2); assert.equal(stretchedArrow.ay, 0);
assert.equal(stretchedArrow.bx, 1); assert.equal(stretchedArrow.by, 2);
assert.equal(stretchedArrow._pistonMoveAx, 1); assert.equal(stretchedArrow._pistonMoveBx, 0);
// Five rapid presses stay five distinct signal events, while redraws of the
// same held pulse are deduplicated. Cover direct and arrow-routed inputs.
let pistonPulseCases = 0;
for (let scenario = 0; scenario < 50; scenario++) {
  a.clearBoardForTest(); testNow += 10000;
  const rotation = (scenario % 4) * 90, [dx, dy] = [[1,0],[0,1],[-1,0],[0,-1]][rotation / 90];
  const sideX = -dy, sideY = dx;
  const piston = a.newDeco('piston', 0, 0), button = a.newDeco('button', sideX * (scenario % 2 ? 2 : 1), sideY * (scenario % 2 ? 2 : 1));
  piston.rotation = rotation; a.setDeco(piston); a.setDeco(button);
  if (scenario % 2) {
    const relay = a.newDeco('wire', sideX, sideY); relay.ignoreAdjacentSignals = true; a.setDeco(relay);
    addWire(button.gx, button.gy, sideX, sideY, true); addWire(sideX, sideY, 0, 0, true);
  }
  a.recomputeActive(); a.processInstallers();
  const pulseCount = 1 + Math.floor(scenario / 10);
  for (let pulse = 0; pulse < pulseCount; pulse++) {
    a.pressButton(button); testNow++; a.recomputeActive(); a.processInstallers();
    const expected = (pulse + 1) % 2 === 1;
    assert.equal(piston.pistonExtended, expected, 'pulse ' + (pulse + 1) + ' toggles exactly once in case ' + scenario);
    testNow += 10; a.recomputeActive(); a.processInstallers();
    assert.equal(piston.pistonExtended, expected, 'redrawing one pulse does not toggle again in case ' + scenario);
  }
  pistonPulseCases++;
}
assert.equal(pistonPulseCases, 50);
a.clearBoardForTest(); testNow += 10000;
const alreadyOn = a.newDeco('button', -1, 0); alreadyOn.toggleState = true; a.setDeco(alreadyOn);
a.recomputeActive(); a.processInstallers(); testNow += 10;
const latePiston = a.newDeco('piston', 0, 0); a.setDeco(latePiston);
a.recomputeActive(); a.processInstallers(); assert.equal(latePiston.pistonExtended, false, 'placing a piston beside a pre-existing signal does not fire it');
alreadyOn.toggleState = false; testNow++; a.recomputeActive(); a.processInstallers();
alreadyOn.toggleState = true; testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(latePiston.pistonExtended, true, 'a new signal after placement fires the piston');
const pistonDraw = a.drawDecoration(a.newDeco('piston', 0, 0), false, 0, 0);
assert.equal(pistonDraw.children.at(-1).children[0].getAttribute('stroke'), '#654529', 'the wooden piston head has a brown outline');
assert.match(html, /data-deco="piston"[^>]*>[\s\S]*<rect x="10\.5" y="-21" width="10\.5" height="42" rx="2" fill="#bb874d" stroke="#654529" stroke-width="3"/, 'the inventory icon uses the same brown head outline');
assert.equal(pistonMatrixCases, 50, 'fifty distinct piston arrangements');
a.clearBoardForTest(); testNow += 10000;
const movedSource = a.newDeco('button', 2, 1), movedTarget = a.newDeco('piston', 0, 0), mover = a.newDeco('piston', -1, 0);
a.setDeco(movedSource); a.setDeco(movedTarget); a.setDeco(mover);
a.firePiston(movedTarget);
a.recomputeActive(); a.processInstallers();
testNow++; a.firePiston(mover); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(movedTarget.gx, 1); assert.equal(movedTarget.pistonExtended, true);
testNow = movedTarget._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
a.pressButton(movedSource); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(movedTarget.pistonExtended, false, 'a new pulse after moving a previously active piston must retract it');
const detailedPistonCases = [];
function auditTwoMorePulses(id, label, piston, button, other, gap) {
  const initialOther = other?.pistonExtended;
  const states = [];
  for (let pulse = 0; pulse < 2; pulse++) {
    a.pressButton(button); testNow += gap; a.recomputeActive(); a.processInstallers();
    states.push(piston.pistonExtended ? 'выдвинут' : 'втянут');
    assert.equal(piston.pistonExtended, pulse === 1, id + ': piston state after new pulse ' + (pulse + 1));
    if (other) assert.equal(other.pistonExtended, initialOther, id + ': unrelated piston changed state');
  }
  detailedPistonCases.push({ id, label, states, other: other ? (other.pistonExtended ? 'выдвинут' : 'втянут') : '—' });
}
for (let i = 0; i < 10; i++) {
  a.clearBoardForTest(); testNow += 10000;
  const rotation = (i % 4) * 90, [dx, dy] = [[1,0],[0,1],[-1,0],[0,-1]][rotation / 90];
  const p = a.newDeco('piston', 0, 0), b = a.newDeco('button', -dy, dx);
  p.rotation = rotation; a.setDeco(p); a.setDeco(b);
  assert.equal(a.firePiston(p), true);
  auditTwoMorePulses('A' + String(i + 1).padStart(2, '0'), 'Прямой сигнал, ' + rotation + '°, интервал ' + (i + 1) + ' мс', p, b, null, i + 1);
}
for (let i = 0; i < 10; i++) {
  a.clearBoardForTest(); testNow += 10000;
  const rotation = (i % 4) * 90, p = a.newDeco('piston', 0, 0), b = a.newDeco('button', 0, -2);
  p.rotation = rotation; a.setDeco(p); a.setDeco(b); addWire(0, -2, 0, 0, true);
  a.pressButton(b); testNow++; a.recomputeActive(); a.processInstallers();
  assert.equal(p.pistonExtended, true, 'initial routed signal extends piston');
  auditTwoMorePulses('B' + String(i + 1).padStart(2, '0'), 'По стрелке, ' + rotation + '°, интервал ' + (i + 1) + ' мс', p, b, null, i + 1);
}
for (let i = 0; i < 10; i++) {
  a.clearBoardForTest(); testNow += 10000;
  const p = a.newDeco('piston', 0, 0), mover = a.newDeco('piston', -1, 0), b = a.newDeco('button', 2, i % 2 ? -1 : 1);
  a.setDeco(p); a.setDeco(mover); a.setDeco(b);
  assert.equal(a.firePiston(p), true);
  a.recomputeActive(); a.processInstallers();
  testNow++; assert.equal(a.firePiston(mover), true); testNow++; a.recomputeActive(); a.processInstallers();
  assert.equal(p.gx, 1); assert.equal(p.pistonExtended, true);
  testNow = p._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
  auditTwoMorePulses('C' + String(i + 1).padStart(2, '0'), 'Активный поршень сдвинут, кнопка на y=' + b.gy + ', интервал ' + (i + 1) + ' мс', p, b, null, i + 1);
}
const isolatedPositions = [[1,1],[1,-1],[2,0],[2,1],[2,-1],[3,0],[3,1],[3,-1],[4,0],[5,0]];
for (let i = 0; i < 10; i++) {
  a.clearBoardForTest(); testNow += 10000;
  const [x,y] = isolatedPositions[i], p = a.newDeco('piston', 0, 0), other = a.newDeco('piston', x, y), b = a.newDeco('button', -1, 0);
  other.rotation = 270; a.setDeco(p); a.setDeco(other); a.setDeco(b);
  assert.equal(a.firePiston(p), true);
  if (i % 2 === 0) assert.equal(a.firePiston(other), true);
  auditTwoMorePulses('D' + String(i + 1).padStart(2, '0'), 'Второй поршень (' + x + ',' + y + ') без входящего сигнала', p, b, other, i + 1);
}
for (let i = 0; i < 10; i++) {
  a.clearBoardForTest(); testNow += 10000;
  const p = a.newDeco('piston', 0, 0), other = a.newDeco('piston', 2, 0), b = a.newDeco('button', 1, 0);
  p.rotation = other.rotation = 270; a.setDeco(p); a.setDeco(other); a.setDeco(b);
  assert.equal(a.firePiston(p), true); assert.equal(a.firePiston(other), true);
  const states = [];
  for (let pulse = 0; pulse < 2; pulse++) {
    a.pressButton(b); testNow += i + 1; a.recomputeActive(); a.processInstallers();
    assert.equal(p.pistonExtended, pulse === 1); assert.equal(other.pistonExtended, pulse === 1);
    states.push(p.pistonExtended ? 'оба выдвинуты' : 'оба втянуты');
  }
  detailedPistonCases.push({ id: 'E' + String(i + 1).padStart(2, '0'), label: 'Общий источник, 2 поршня, интервал ' + (i + 1) + ' мс', states, other: 'общий сигнал' });
}
assert.equal(detailedPistonCases.length, 50);
console.log('PISTON_CASES ' + JSON.stringify(detailedPistonCases));
a.clearBoardForTest(); testNow += 10000;
const diagonalInverter = a.newDeco('inverter', 3, 1), diagonalMover = a.newDeco('piston', 0, 0), diagonalTarget = a.newDeco('piston', 1, 0);
a.setDeco(diagonalInverter); a.setDeco(diagonalMover); a.setDeco(diagonalTarget);
a.recomputeActive(); a.processInstallers();
assert.equal(diagonalInverter.isActive, true); assert.equal(diagonalTarget.pistonExtended, false, 'the target starts outside the inverter range');
assert.equal(a.firePiston(diagonalMover), true); assert.equal(diagonalTarget.gx, 2);
testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(diagonalTarget.pistonExtended, false, 'the inverter does not activate the piston before it arrives');
testNow = diagonalTarget._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
assert.equal(diagonalTarget.pistonExtended, true, 'the inverter activates the piston when it arrives');
a.clearBoardForTest(); testNow += 10000;
const wakingButton = a.newDeco('button', -1, 0), wakingMover = a.newDeco('piston', 0, 0), wakingTarget = a.newDeco('piston', 1, 0), wakingInverter = a.newDeco('inverter', 3, 1);
for (const d of [wakingButton, wakingMover, wakingTarget, wakingInverter]) a.setDeco(d);
a.recomputeActive(); a.processInstallers();
a.pressButton(wakingButton); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(wakingTarget.gx, 2, 'the first piston carries the target into inverter range');
testNow = wakingTarget._pistonMoveAt + 100; a.recomputeActive(); a.processInstallers();
assert.equal(wakingTarget.pistonExtended, false, 'the target does not activate during the carried movement');
const pistonWakeTimer = wakingTarget._pistonSignalWakeTimer;
assert(pistonWakeTimer != null && timers.has(pistonWakeTimer), 'a continuous signal schedules a refresh at the end of movement');
testNow = wakingTarget._pistonMoveAt + 1001;
timers.get(pistonWakeTimer)();
assert.equal(a.getSignalCacheSignature(), null, 'the scheduled refresh invalidates the stale signal cache');
a.recomputeActive(); a.processInstallers();
assert.equal(wakingTarget.pistonExtended, true, 'the target activates on arrival without another user action');
a.clearBoardForTest(); testNow += 10000;
const splitSource = a.newDeco('button', 0, 0), splitTarget = a.newDeco('piston', 1, 0);
a.setDeco(splitSource); a.setDeco(splitTarget); addWire(0, 0, 1, 0, false);
a.recomputeActive(); a.processInstallers();
a.pressButton(splitSource); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(splitTarget.pistonExtended, true, 'direct route activates the piston once');
testNow += 500; a.recomputeActive(); a.processInstallers();
assert.equal(splitTarget.pistonExtended, true, 'the delayed route of the same pulse must not toggle the piston again');
a.clearBoardForTest(); testNow += 10000;
const steadyInverter = a.newDeco('inverter', 2, 1), steadyMover = a.newDeco('piston', 0, 0), steadyTarget = a.newDeco('piston', 1, 0);
a.setDeco(steadyInverter); a.setDeco(steadyMover); a.setDeco(steadyTarget);
a.recomputeActive(); a.processInstallers();
testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(steadyTarget.pistonExtended, true, 'nearby inverter activates its piston initially');
assert.equal(a.firePiston(steadyMover), true); assert.equal(steadyTarget.gx, 2);
testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(steadyTarget.pistonExtended, true, 'moving within the same continuous signal must not activate twice');
testNow = steadyTarget._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
assert.equal(steadyTarget.pistonExtended, true, 'the same signal still must not activate twice after arrival');
a.clearBoardForTest(); testNow += 10000;
const diagramButton = a.newDeco('button', -1, 0), diagramMover = a.newDeco('piston', 0, 0), diagramTarget = a.newDeco('piston', 1, 0), diagramInverter = a.newDeco('inverter', 3, 1), diagramLowerButton = a.newDeco('button', 1, 2);
for (const d of [diagramButton, diagramMover, diagramTarget, diagramInverter, diagramLowerButton]) a.setDeco(d);
const diagramLink = addWire(1, 2, 1, 0, false);
a.recomputeActive(); a.processInstallers(); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, false, 'the right piston starts outside the inverter range');
a.pressButton(diagramButton); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.gx, 2, 'the left button pushes the right piston');
assert.equal(diagramLink.bx, 2, 'the lower arrow stays attached to the pushed piston');
testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, false, 'the right piston does not react while still moving');
testNow = diagramTarget._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, true, 'the moved right piston receives the inverter signal on arrival');
testNow += 2000; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, true, 'the inverter does not later switch off the same piston by itself');
testNow += 10; a.pressButton(diagramLowerButton); testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, true, 'the right piston waits for the finite-speed arrow');
testNow += 400; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, true, 'the right piston still waits before the wire packet arrives');
testNow += 100; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, false, 'the lower button retracts the right piston through its attached arrow');
testNow += 2000; a.recomputeActive(); a.processInstallers();
assert.equal(diagramTarget.pistonExtended, false, 'one lower-button pulse does not spontaneously toggle the piston again');
function finishButtonPulse(button, at) {
  testNow = at;
  const timer = button._pt, callback = timers.get(timer);
  assert(timer != null && callback, 'a real one-second button pulse has a pending timeout');
  timers.delete(timer);
  callback();
  a.recomputeActive(); a.processInstallers();
}
for (let caseNo = 0; caseNo < 24; caseNo++) {
  a.clearBoardForTest(); testNow += 10000;
  const top = a.newDeco('button', -1, 0), left = a.newDeco('piston', 0, 0), right = a.newDeco('piston', 1, 0), inverter = a.newDeco('inverter', 3, 1), bottom = a.newDeco('button', 1, 2);
  for (const d of [top, left, right, inverter, bottom]) a.setDeco(d);
  const lowerWire = addWire(1, 2, 1, 0, false);
  a.recomputeActive(); a.processInstallers();
  const topAt = testNow;
  a.pressButton(top); testNow++; a.recomputeActive(); a.processInstallers();
  assert.equal(right.gx, 2, 'real-pulse case '+caseNo+': the first piston carries the second');
  assert.equal(lowerWire.bx, 2, 'real-pulse case '+caseNo+': the target endpoint remains attached while carried');
  finishButtonPulse(top, topAt + 1000);
  testNow = right._pistonMoveAt + 1001; a.recomputeActive(); a.processInstallers();
  assert.equal(right.pistonExtended, true, 'real-pulse case '+caseNo+': inverter activates the moved piston on arrival');
  const bottomAt = testNow + (caseNo % 4) * 31;
  testNow = bottomAt; a.pressButton(bottom); testNow++; a.recomputeActive(); a.processInstallers();
  testNow = bottomAt + 500; a.recomputeActive(); a.processInstallers();
  assert.equal(right.pistonExtended, false, 'real-pulse case '+caseNo+': the lower-button arrow retracts the already active piston');
  finishButtonPulse(bottom, bottomAt + 1000);
  testNow = bottomAt + 1800; a.recomputeActive(); a.processInstallers();
  assert.equal(right.pistonExtended, false, 'real-pulse case '+caseNo+': pulse expiry does not re-toggle the piston');
  const secondBottomAt = bottomAt + 1900;
  testNow = secondBottomAt; a.pressButton(bottom); testNow++; a.recomputeActive(); a.processInstallers();
  testNow = secondBottomAt + 500; a.recomputeActive(); a.processInstallers();
  assert.equal(right.pistonExtended, true, 'real-pulse case '+caseNo+': a separate later pulse extends it exactly once');
  finishButtonPulse(bottom, secondBottomAt + 1000);
  testNow = secondBottomAt + 1800; a.recomputeActive(); a.processInstallers();
  assert.equal(right.pistonExtended, true, 'real-pulse case '+caseNo+': the second pulse expiry causes no late toggle');
}
a.clearBoardForTest(); testNow += 10000;
const rapidSource = a.newDeco('button', 0, 0), rapidTarget = a.newDeco('piston', 2, 0);
a.setDeco(rapidSource); a.setDeco(rapidTarget); addWire(0, 0, 2, 0, false);
a.recomputeActive(); a.processInstallers();
const rapidStart = testNow;
a.pressButton(rapidSource); testNow++; a.recomputeActive(); a.processInstallers();
for (let n = 1; n < 5; n++) {
  testNow = rapidStart + 100 * n; a.pressButton(rapidSource); testNow++; a.recomputeActive(); a.processInstallers();
}
for (let n = 0; n < 5; n++) {
  testNow = rapidStart + 401 + 100 * n; a.recomputeActive(); a.processInstallers();
  assert.equal(rapidTarget.pistonExtended, n % 2 === 0, 'rapid press ' + (n + 1) + ' arrives independently');
}
testNow = rapidStart + 2000; a.recomputeActive(); a.processInstallers();
assert.equal(rapidTarget.pistonExtended, true, 'no late extra pulse follows the five presses');
for (const sourceType of ['button', 'wire']) {
  a.clearBoardForTest(); testNow += 10000;
  const source = a.newDeco(sourceType, 3, 1), mover = a.newDeco('piston', 0, 0), target = a.newDeco('piston', 1, 0);
  a.setDeco(source); a.setDeco(mover); a.setDeco(target);
  if (sourceType === 'button') source.toggleState = true;
  else { const feed = a.newDeco('button', 3, 2); feed.toggleState = true; a.setDeco(feed); }
  a.recomputeActive(); a.processInstallers();
  assert.equal(target.pistonExtended, false, sourceType + ' does not reach the initial cell');
  assert.equal(a.firePiston(mover), true);
  testNow = target._pistonMoveAt + 999; a.recomputeActive(); a.processInstallers();
  assert.equal(target.pistonExtended, false, sourceType + ' does not trigger during the move');
  testNow++; a.recomputeActive(); a.processInstallers();
  assert.equal(target.pistonExtended, true, sourceType + ' triggers on arrival');
}
a.clearBoardForTest(); testNow += 10000;
const briefSource = a.newDeco('button', 3, 1), briefMover = a.newDeco('piston', 0, 0), briefTarget = a.newDeco('piston', 1, 0);
briefSource.toggleState = true;
for (const d of [briefSource, briefMover, briefTarget]) a.setDeco(d);
a.recomputeActive(); a.processInstallers(); assert.equal(a.firePiston(briefMover), true);
testNow = briefTarget._pistonMoveAt + 500; briefSource.toggleState = false; a.recomputeActive(); a.processInstallers();
testNow = briefTarget._pistonMoveAt + 1000; a.recomputeActive(); a.processInstallers();
assert.equal(briefTarget.pistonExtended, false, 'a signal that ends before arrival cannot trigger the piston');
a.clearBoardForTest(); testNow += 10000;
const nearbySource = a.newDeco('button', 1, 1), nearbyMover = a.newDeco('piston', 0, 0), nearbyTarget = a.newDeco('piston', 1, 0);
for (const d of [nearbySource, nearbyMover, nearbyTarget]) a.setDeco(d);
a.recomputeActive(); a.processInstallers(); assert.equal(a.firePiston(nearbyMover), true);
testNow = nearbyTarget._pistonMoveAt + 100; a.pressButton(nearbySource);
testNow++; a.recomputeActive(); a.processInstallers();
assert.equal(nearbyTarget.pistonExtended, true, 'a fresh signal from the old neighboring cell reaches a moving piston');
a.clearBoardForTest(); testNow += 10000;
const reloadPulseButton = a.newDeco('button', 0, 2), savedPiston = a.newDeco('piston', 0, 0);
savedPiston.pistonExtended = true;
a.setDeco(reloadPulseButton); a.setDeco(savedPiston); addWire(0, 2, 0, 0, false);
a.recomputeActive(); a.saveState(); a.loadState();
const restoredPiston = a.getDeco(0, 0);
testNow++; a.recomputeActive(); a.processInstallers();
a.pressButton(a.getDeco(0, 2)); testNow++; a.recomputeActive(); a.processInstallers();
testNow += 401; a.recomputeActive(); a.processInstallers();
assert.equal(restoredPiston.pistonExtended, false, 'a saved extended piston retracts on the first wire pulse after reload');

const pistonAudit1000Rows = [];
let pistonAudit1000Failures = 0;
function runPistonAudit1000(category, scenario, expected, run) {
  try {
    const result = run();
    const passed = !!result.passed;
    pistonAudit1000Rows.push({ id: String(pistonAudit1000Rows.length + 1).padStart(4, '0'), category, scenario, expected, actual: result.actual, result: passed ? 'PASS' : 'FAIL', finding: passed ? 'Не выявлен' : 'Воспроизводится', fix: passed ? 'Не требовалось' : 'Нужна правка логики' });
    if (!passed) pistonAudit1000Failures++;
  } catch (error) {
    pistonAudit1000Rows.push({ id: String(pistonAudit1000Rows.length + 1).padStart(4, '0'), category, scenario, expected, actual: 'ERROR: ' + String(error.message || error), result: 'FAIL', finding: 'Тест завершился ошибкой', fix: 'Нужна диагностика' });
    pistonAudit1000Failures++;
  }
}
function resetPistonAuditBoard() { a.clearBoardForTest(); testNow += 10000; }
function pistonAuditOutcome(passed, actual) { return { passed, actual }; }
const pistonAuditDirections = [[1,0],[0,1],[-1,0],[0,-1]];
const pistonAuditTypeNames = {square:'квадрат',circle:'круг',triangle:'треугольник',star:'звезда',diamond:'ромб',plus:'плюс',
  'right-triangle':'прямоугольный треугольник','stick-vert':'вертикальная палка','stick-horiz':'горизонтальная палка',wire:'синий блок провода',
  piston:'поршень',slime:'блок слизи',memory:'блок памяти',button:'кнопка',inverter:'инвертор',magnet:'магнит',drill:'бур',installer:'установщик',group:'группа',command:'командный блок',world:'мировой триггер'};

for (let i = 0; i < 100; i++) {
  const rotation = i % 4, [dx,dy] = pistonAuditDirections[rotation], count = 1 + (i % 10);
  const payloadTypes = ['square','circle','triangle','star','diamond','plus','right-triangle','stick-vert','stick-horiz','wire','piston','slime','memory','button','inverter','magnet','drill','installer','group','command','world'];
  const payloadType = payloadTypes[Math.floor(i * payloadTypes.length / 100)];
  runPistonAudit1000('Толкание блоков', 'поворот ' + (rotation * 90) + '°, цепь ' + count + ', тип ' + pistonAuditTypeNames[payloadType] + ', вариант ' + i, 'все ' + count + ' блоков сдвинуты на 1 клетку', () => {
    resetPistonAuditBoard();
    const p = a.newDeco('piston',0,0); p.rotation = rotation * 90; a.setDeco(p);
    const blocks = [];
    for (let n=1;n<=count;n++) { const b=a.newDeco(payloadType,dx*n,dy*n); blocks.push(b); a.setDeco(b); }
    const fired=a.firePiston(p), moved=blocks.every((b,n)=>a.getDeco(dx*(n+2),dy*(n+2))===b);
    return pistonAuditOutcome(fired && moved && p.pistonExtended, 'ход=' + fired + ', сдвинуто=' + blocks.filter((b,n)=>a.getDeco(dx*(n+2),dy*(n+2))===b).length + '/' + count + ', выдвинут=' + p.pistonExtended);
  });
}

for (let i = 0; i < 100; i++) {
  const variant=i%4,rotation=Math.floor(i/4)%4,[dx,dy]=pistonAuditDirections[rotation],phase=Math.floor(i/80),position=1+((Math.floor(i/4)%10+phase)%10),
    kind=['text','overfull','point','graph-segment'][variant];
  runPistonAudit1000('Границы толкания', kind==='text' ? 'текст на позиции '+position+', '+(rotation*90)+'°, вариант '+i : kind==='overfull' ? '11 блоков подряд, '+(rotation*90)+'°, вариант '+i : kind==='point' ? 'точка с подписью на пути в '+position+', '+(rotation*90)+'°' : 'графовая палка и точка на пути в '+position+', '+(rotation*90)+'°', kind==='point'||kind==='graph-segment' ? 'графовые элементы остаются на месте, поршень сдвигает только блоки' : 'поршень откажет, исходные координаты сохранятся', () => {
    resetPistonAuditBoard();
    const p=a.newDeco('piston',0,0); p.rotation=rotation*90; a.setDeco(p);
    if(kind==='text') {
      for (let n=1;n<position;n++) a.setDeco(a.newDeco('wire',dx*n,dy*n));
      a.setDeco(a.newDeco('text',dx*position,dy*position));
      const fired=a.firePiston(p), unchanged=a.getDeco(dx*position,dy*position)?.type==='text';
      return pistonAuditOutcome(!fired&&unchanged&&!p.pistonExtended,'ход='+fired+', текст-сохранён='+unchanged+', выдвинут='+p.pistonExtended);
    }
    if(kind==='overfull') {
      for(let n=1;n<=11;n++)a.setDeco(a.newDeco('wire',dx*n,dy*n));
      const fired=a.firePiston(p),unchanged=!!a.getDeco(dx*11,dy*11);
      return pistonAuditOutcome(!fired&&unchanged&&!p.pistonExtended,'ход='+fired+', 11-й-блок-сохранён='+unchanged+', выдвинут='+p.pistonExtended);
    }
    const point={gx:dx*position,gy:dy*position,text:'подпись точки'};
    const block=a.newDeco('square',dx,dy);a.setDeco(block);
    a.setPoint(point);
    if(kind==='point') {
      const fired=a.firePiston(p),pointStayed=a.getPoint(point.gx,point.gy)===point,blockMoved=a.getDeco(2*dx,2*dy)===block;
      return pistonAuditOutcome(fired&&pointStayed&&blockMoved,'ход='+fired+', точка-с-подписью-на-месте='+pointStayed+', квадрат-сдвинут='+blockMoved);
    }
    const secondPoint={gx:dx*(position+1),gy:dy*(position+1),text:'вторая подпись'},line={ax:point.gx,ay:point.gy,bx:secondPoint.gx,by:secondPoint.gy,isWire:false};
    a.setPoint(secondPoint);a.setSegment(line);
    const fired=a.firePiston(p),pointsStayed=a.getPoint(point.gx,point.gy)===point&&a.getPoint(secondPoint.gx,secondPoint.gy)===secondPoint,lineStayed=a.getSegments().includes(line)&&line.ax===point.gx&&line.ay===point.gy&&line.bx===secondPoint.gx&&line.by===secondPoint.gy,blockMoved=a.getDeco(2*dx,2*dy)===block;
    return pistonAuditOutcome(fired&&pointsStayed&&lineStayed&&blockMoved,'ход='+fired+', точки-с-подписями-на-месте='+pointsStayed+', палка-на-месте='+lineStayed+', квадрат-сдвинут='+blockMoved);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=i%4, [dx,dy]=pistonAuditDirections[rotation], sideX=-dy, sideY=dx;
  const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[-1,1],[1,-1],[1,1]], [ox,oy]=offsets[Math.floor(i/4)%8],pulseCount=2+Math.floor(i/8)%4,gap=1+(i*37)%250;
  const pushedButton=ox===dx&&oy===dy;
  runPistonAudit1000('Прямой сигнал', 'кнопка смещена ('+ox+','+oy+'), поршень '+(rotation*90)+'°, импульсов '+pulseCount+', интервал '+gap+' мс', pushedButton?'первый импульс сдвигает кнопку; последующие не достигают поршня':'каждый импульс меняет состояние поршня', () => {
    resetPistonAuditBoard();
    const p=a.newDeco('piston',0,0), b=a.newDeco('button',ox,oy); p.rotation=rotation*90; a.setDeco(p); a.setDeco(b);
    a.recomputeActive(); b.toggleState=true; testNow++; a.recomputeActive(); a.processInstallers(); const first=p.pistonExtended;
    for(let pulse=1;pulse<pulseCount;pulse++){b.toggleState=false;testNow+=gap;a.recomputeActive();b.toggleState=true;testNow++;a.recomputeActive();a.processInstallers();}
    const expected=pushedButton?true:pulseCount%2===1;
    return pistonAuditOutcome(first&&p.pistonExtended===expected,'после '+pulseCount+' импульсов='+(p.pistonExtended?'выдвинут':'втянут')+', кнопка сдвинута='+pushedButton+', боковая ось '+sideX+','+sideY);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=Math.floor(i/10)%4, [dx,dy]=pistonAuditDirections[rotation], distance=2+(i%5), instant=Math.floor(i/5)%2===0, frameStep=10+(Math.floor(i/40)%3)*25;
  runPistonAudit1000('Стрелки и скорость', 'дистанция '+distance+', '+(instant?'мгновенно':'обычная скорость')+', направление '+(rotation*90)+'°, кадр '+frameStep+' мс', 'стрелка доставляет 1 импульс', () => {
    resetPistonAuditBoard();
    const b=a.newDeco('button',0,0), p=a.newDeco('piston',dx*distance,dy*distance); p.rotation=rotation*90; a.setDeco(b); a.setDeco(p);
    addWire(0,0,dx*distance,dy*distance,instant); a.recomputeActive(); a.pressButton(b);a.recomputeActive();a.processInstallers();
    const travel=instant?0:distance/5*1000, start=testNow, arrival=start+Math.ceil(travel)+1;let timerFired=false;
    for(let t=start+frameStep;t<arrival;t+=frameStep){testNow=t;if(!timerFired&&t>=start+1000&&b._pt){const timer=timers.get(b._pt);if(timer)timer();timerFired=true;}a.recomputeActive();a.processInstallers();}
    testNow=arrival;if(!timerFired&&arrival>=start+1000&&b._pt){const timer=timers.get(b._pt);if(timer)timer();timerFired=true;}a.recomputeActive();a.processInstallers();
    return pistonAuditOutcome(p.pistonExtended,'поршень выдвинут='+p.pistonExtended+', задержка='+Math.ceil(travel)+' мс, кадр='+frameStep+' мс, таймер отпущен='+timerFired);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=i%4, [dx,dy]=pistonAuditDirections[rotation], distance=2+(i%5), gap=20+20*(i%9), presses=2+(i%4);
  runPistonAudit1000('Быстрые импульсы', presses+' нажатия, интервал '+gap+' мс, провод '+distance+' клеток, '+(rotation*90)+'°', 'конечное состояние соответствует чётности '+presses+' импульсов', () => {
    resetPistonAuditBoard();
    const b=a.newDeco('button',0,0), p=a.newDeco('piston',dx*distance,dy*distance); p.rotation=rotation*90; a.setDeco(b); a.setDeco(p); addWire(0,0,dx*distance,dy*distance,false); a.recomputeActive();
    const start=testNow;
    for(let n=0;n<presses;n++){ testNow=start+n*gap; a.pressButton(b); a.recomputeActive(); }
    testNow=start+Math.ceil(distance/5*1000)+(presses-1)*gap+2; a.recomputeActive(); a.processInstallers();
    const expected=presses%2===1, actual=!!p.pistonExtended;
    return pistonAuditOutcome(actual===expected,'получено '+(actual?'нечётное':'чётное')+' число импульсов, выдвинут='+actual);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=i%4,[dx,dy]=pistonAuditDirections[rotation],sideX=-dy,sideY=dx,sourceType=Math.floor(i/4)%2?'wire':'button',locationVariant=Math.floor(i/8)%3,activationDelay=[0,250,500,750,1000][Math.floor(i/24)%5];
  runPistonAudit1000('Вход в радиус сигнала',(sourceType==='button'?'кнопка':'синий блок провода')+', направление '+(rotation*90)+'°, позиция '+locationVariant+', включение на '+activationDelay+' мс','сигнал в новой клетке принимается в конце хода, пока он активен',()=>{
    resetPistonAuditBoard();
    const locOffsets=[[dx,dy],[dx+sideX,dy+sideY],[dx-sideX,dy-sideY]][locationVariant],mover=a.newDeco('piston',0,0),target=a.newDeco('piston',dx,dy),source=a.newDeco(sourceType,2*dx+locOffsets[0],2*dy+locOffsets[1]);mover.rotation=rotation*90;
    a.setDeco(mover);a.setDeco(target);a.setDeco(source);
    const feed=sourceType==='wire'?a.newDeco('button',source.gx+dx,source.gy+dy):null;
    if(sourceType==='button')source.toggleState=activationDelay===0;
    if(feed){feed.toggleState=activationDelay===0;a.setDeco(feed);}
    a.recomputeActive();a.processInstallers();const moved=a.firePiston(mover),moveAt=target._pistonMoveAt;
    if(activationDelay>0&&activationDelay<1000){testNow=moveAt+activationDelay;if(feed)feed.toggleState=true;else source.toggleState=true;a.recomputeActive();a.processInstallers();}
    testNow=moveAt+999;a.recomputeActive();a.processInstallers();const during=target.pistonExtended;
    testNow=moveAt+1000;if(activationDelay===1000){if(feed)feed.toggleState=true;else source.toggleState=true;}a.recomputeActive();a.processInstallers();
    return pistonAuditOutcome(moved&&!during&&target.pistonExtended,'ход='+moved+', до прибытия='+during+', после прибытия='+target.pistonExtended);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=i%4,[dx,dy]=pistonAuditDirections[rotation],offAt=100+(i%8)*100,sideX=-dy,sideY=dx;
  runPistonAudit1000('Сигнал закончился в пути','кнопка выключена через '+offAt+' мс, '+(rotation*90)+'°, вариант '+i,'закончившийся до прибытия сигнал не двигает поршень',()=>{
    resetPistonAuditBoard();
    const mover=a.newDeco('piston',0,0),target=a.newDeco('piston',dx,dy),source=a.newDeco('button',3*dx+sideX,3*dy+sideY);mover.rotation=rotation*90;
    a.setDeco(mover);a.setDeco(target);a.setDeco(source);
    source.toggleState=true;
    a.recomputeActive();a.processInstallers();const moved=a.firePiston(mover);
    testNow=target._pistonMoveAt+offAt;source.toggleState=false;a.recomputeActive();a.processInstallers();
    testNow=target._pistonMoveAt+1000;a.recomputeActive();a.processInstallers();
    return pistonAuditOutcome(moved&&!target.pistonExtended,'ход='+moved+', сигнал погашен до прибытия, выдвинут='+target.pistonExtended);
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=Math.floor(i/20),direction=rotation%4,[dx,dy]=pistonAuditDirections[direction],sideX=-dy,sideY=dx,attached=i%2===0,endpointA=Math.floor(i/2)%2===0,span=1+Math.floor(i/4)%5;
  runPistonAudit1000('Привязка стрелки', 'направление '+(rotation*90)+'°, конец '+(endpointA?'A':'B')+', привязка '+attached+', пролёт '+span,'конец провода следует за блоком только при включённой привязке',()=>{
    resetPistonAuditBoard();
    const p=a.newDeco('piston',0,0),target=a.newDeco('wire',dx,dy);p.rotation=rotation*90;a.setDeco(p);a.setDeco(target);
    const ax=endpointA?dx:dx+sideX*span,ay=endpointA?dy:dy+sideY*span,bx=endpointA?dx+sideX*span:dx,by=endpointA?dy+sideY*span:dy;
    const wire=addWire(ax,ay,bx,by,true);wire.attachToTarget=attached;
    const moved=a.firePiston(p),expectedX=(endpointA?ax:bx)+(attached?dx:0),expectedY=(endpointA?ay:by)+(attached?dy:0);
    const actualX=endpointA?wire.ax:wire.bx,actualY=endpointA?wire.ay:wire.by;
    return pistonAuditOutcome(moved&&actualX===expectedX&&actualY===expectedY,'ход='+moved+', конец=(' + actualX + ',' + actualY + ')');
  });
}

for (let i = 0; i < 100; i++) {
  const count=1+(i%10),rotation=Math.floor(i/10)%4,[dx,dy]=pistonAuditDirections[rotation],initialExtended=Math.floor(i/40)%2===0,instant=Math.floor(i/80)%2===0;
  runPistonAudit1000('Сохранение и загрузка',count+' блок(а), направление '+(rotation*90)+'°, до сохранения '+(initialExtended?'выдвинут':'втянут')+', '+(instant?'мгновенный':'обычный')+' провод','состояние сохранено, 1 сигнал переключает его ровно один раз',()=>{
    resetPistonAuditBoard();
    const b=a.newDeco('button',-2*dx,-2*dy),p=a.newDeco('piston',0,0);p.rotation=rotation*90;p.pistonExtended=initialExtended;a.setDeco(b);a.setDeco(p);
    const payloadTypes=['wire','memory','square','piston','slime'];const payloadType=payloadTypes[Math.floor(i/20)%payloadTypes.length];
    const chain=[];for(let n=1;n<=count;n++){const block=a.newDeco(payloadType,dx*n,dy*n);chain.push(block);a.setDeco(block);}
    addWire(-2*dx,-2*dy,0,0,instant);a.saveState();a.loadState();const restored=a.getDeco(0,0),button=a.getDeco(-2*dx,-2*dy);
    button.toggleState=true;testNow++;a.recomputeActive();a.processInstallers();
    if(!instant){testNow+=401;a.recomputeActive();a.processInstallers();}
    const expected=!initialExtended;
    const chainMoved=initialExtended||chain.every((block,n)=>a.getDeco(dx*(n+2),dy*(n+2))?.type===block.type);
    return pistonAuditOutcome(!!restored.pistonExtended===expected&&chainMoved,'после загрузки '+(restored.pistonExtended?'выдвинут':'втянут')+', цепь сдвинута='+chainMoved+', ожидалось '+(expected?'выдвинуть':'втянуть'));
  });
}

for (let i = 0; i < 100; i++) {
  const rotation=i%4,[dx,dy]=pistonAuditDirections[rotation],count=1+(i%4),type=['piston','wire','memory','slime'][Math.floor(i/4)%4];
  const sampleAt=50+(i*37)%900;
  runPistonAudit1000('Цепочки и анимация',count+' блока(ов) типа '+pistonAuditTypeNames[type]+', направление '+(rotation*90)+'°, проверка кадра '+sampleAt+' мс','вся цепочка сдвинута плавно на одну клетку',()=>{
    resetPistonAuditBoard();
    const p=a.newDeco('piston',0,0);p.rotation=rotation*90;a.setDeco(p);const blocks=[];
    for(let n=1;n<=count;n++){const block=a.newDeco(type,dx*n,dy*n);blocks.push(block);a.setDeco(block);}
    const moved=a.firePiston(p),carried=blocks[0],at=carried._pistonMoveAt;
    const transformAt=elapsed=>{testNow=at+elapsed;return a.drawDecoration(carried,false,0,0).getAttribute('transform');},coords=value=>{const match=value.match(/^translate\(([^,]+),([^\)]+)\)/);return match?[Number(match[1]),Number(match[2])]:[NaN,NaN];};
    const t0=transformAt(0),tmid=transformAt(sampleAt),t1000=transformAt(1000),v0=coords(t0),vmid=coords(tmid),v1000=coords(t1000);
    const allMoved=blocks.every((block,n)=>a.getDeco(dx*(n+2),dy*(n+2))===block);
    const expectedMid=[48*dx*(1+sampleAt/1000),48*dy*(1+sampleAt/1000)],close=(actual,expected)=>Math.abs(actual[0]-expected[0])<1e-8&&Math.abs(actual[1]-expected[1])<1e-8;
    return pistonAuditOutcome(moved&&allMoved&&close(v0,[48*dx,48*dy])&&close(vmid,expectedMid)&&close(v1000,[96*dx,96*dy]),'сдвиг='+allMoved+', промежуточный кадр='+sampleAt+' мс, transform='+t0+' | '+tmid+' | '+t1000);
  });
}

assert.equal(pistonAudit1000Rows.length,1000,'exactly one thousand piston scenarios ran');
if (process.env.PISTON_AUDIT_OUT) {
  const csvCell=value=>'"'+String(value).replaceAll('"','""')+'"';
  const csv=['id,category,scenario,expected,actual,result,finding,fix',...pistonAudit1000Rows.map(row=>[row.id,row.category,row.scenario,row.expected,row.actual,row.result,row.finding,row.fix].map(csvCell).join(','))].join('\n')+'\n';
  fs.writeFileSync(process.env.PISTON_AUDIT_OUT,csv);
}
console.log('PASS: piston audit — '+pistonAudit1000Rows.length+' comprehensive cases across 10 categories; failures='+pistonAudit1000Failures+'.');
if (pistonAudit1000Failures) throw new Error(pistonAudit1000Failures+' piston audit cases failed');
a.restoreBoardForTest(pistonBoardSnapshot);
console.log('PASS: piston audit — 50 block arrangements, 50 pulse scenarios, moved-piston contact timing, and five independent rapid pulses over a finite-speed arrow.');
