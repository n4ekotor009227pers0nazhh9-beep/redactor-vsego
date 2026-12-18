const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createServer } = require('node:http');

(async () => {
  const html = fs.readFileSync(require('node:path').join(__dirname, '..', 'index.html'));
  const server = createServer((request, response) => {
    response.setHeader('content-type', 'text/html; charset=utf-8');
    response.end(html);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const errors = [];
  const board = {
    p: [{ gx: 3, gy: 0, label: '', groups: [] }, { gx: 5, gy: 0, label: 'Текст точки', groups: [] }],
    s: [{ ax: 3, ay: 0, bx: 5, by: 0, groups: [] }],
    g: [], j: ['Проверка журнала'],
    d: [
      { type: 'command', gx: 0, gy: 0, code: 'сообщить "Готово"', groups: [] },
      { type: 'installer', gx: -3, gy: 0, groups: [] },
      { type: 'group', gx: -5, gy: 0, groups: [] }
    ]
  };
  async function makePage(viewport, model = board, touch = false) {
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch });
    page.setDefaultTimeout(7500);
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(state => localStorage.setItem('setka5_2_v1', JSON.stringify(state)), model);
    await page.goto('http://127.0.0.1:' + server.address().port);
    return page;
  }
  const exact = (page, name) => page.getByRole('button', { name, exact: true });
  const right = (page, x, y) => page.mouse.click(x, y, { button: 'right' });
  try {
    const model = structuredClone(board);
    model.d[0].code = 'поставить круг 2;2';
    model.d[1].tg = {gx:-3,gy:-2}; model.d[1].item = {kind:'point'};
    model.d[2].g1 = {gx:3,gy:0}; model.d[2].g2 = {gx:5,gy:0};
    model.d[2].gopt = {next:true,parentOn:false,parent:null,subs:[]};
    const page = await makePage({width:1920,height:1000},model);
    const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('setka5_2_v1')));
    async function settle(){await page.waitForTimeout(500)}
    async function open(type){
      await right(page,960+({command:0,installer:-3,group:-5}[type])*48,500);
      await exact(page,'Настройки').click();
    }
    async function cross(id){
      await page.locator('#'+id+' .window-close').click();
      await settle();
      assert.equal(await page.locator('#'+id+'.show').count(),0,id+' closes');
    }
    async function drag(panel,header){
      const before=await page.locator(panel).boundingBox(), h=await page.locator(header).boundingBox();
      await page.mouse.move(h.x+90,h.y+16);await page.mouse.down();
      await page.mouse.move(h.x+120,h.y+36,{steps:5});await page.mouse.up();
      await settle();
      const after=await page.locator(panel).boundingBox();
      assert(Math.abs(after.x-before.x-30)<2, panel+' horizontal drag');
      assert(Math.abs(after.y-before.y-20)<2, panel+' vertical drag');
    }
    async function centered(panel){
      const r=await page.locator(panel).boundingBox(), v=page.viewportSize();
      assert(Math.abs(r.x*2+r.width-v.width)<2,panel+' centered horizontally');
      assert(Math.abs(r.y*2+r.height-v.height)<2,panel+' centered vertically');
    }
    await page.locator('#btnShowLogs').click();
    await drag('#logBox','#logDragHeader');
    await page.locator('#logToggleBtn').click();await page.locator('#logToggleBtn').click();await settle();
    await centered('#logBox');await page.locator('#logCloseBtn').click();
    await open('installer');await drag('#instBox','#instDragHeader');
    await page.locator('#instToggleBtn').click();await page.locator('#instToggleBtn').click();await settle();
    await centered('#instBox');
    await page.locator('#instActivate').click();await settle();
    assert((await saved()).p.some(p=>p.gx===-3&&p.gy===-2));
    assert(await page.locator('#instActivate').isDisabled());
    await page.locator('#instCloseBtn').click();
    await page.locator('#btnUndo').click();await settle();
    assert(!(await saved()).p.some(p=>p.gx===-3&&p.gy===-2));
    await page.locator('#btnRedo').click();await settle();
    assert((await saved()).p.some(p=>p.gx===-3&&p.gy===-2));
    await open('group');await page.locator('#groupActivate').click();await settle();
    assert.equal((await saved()).g.length,1);
    assert((await saved()).p.find(p=>p.gx===3).groups.length===1);
    await page.locator('#instCloseBtn').click();
    assert.equal(await page.locator('#confirm.show').count(),0);
    // Closing a group dialog must not invoke its inner "Ок" (create group).
    await right(page,1104,500);
    await page.locator('#deleteActions summary').filter({hasText:'Группы'}).click();
    assert.match(await page.locator('#deleteActions').innerText(),/Есть/);
    assert.match(await page.locator('#deleteActions').innerText(),/В группах: #1/);
    await exact(page,'Добавить в группу').click();
    const total=await page.locator('#grpTotal').innerText();
    await cross('grpModal');
    await right(page,1104,500);await page.locator('#deleteActions summary').filter({hasText:'Группы'}).click();
    await exact(page,'Добавить в группу').click();
    assert.equal(await page.locator('#grpTotal').innerText(),total);
    await cross('grpModal');
    await page.locator('#btnClear').click();await cross('confirm');
    assert((await saved()).p.length>0);
    // Close the color chooser and color palette using real object menus.
    await right(page,1104,500);await exact(page,'Цвет').click();
    if(await page.locator('#textColorChoice.show').count()) await cross('textColorChoice');
    else await cross('colorPalette');
    await right(page,1104,500);await exact(page,'Цвет').click();
    await exact(page,'Заливку').click();await cross('colorPalette');
    await page.locator('#btnImport').click();
    await page.locator('#constructionExport').click();
    const construction=await page.locator('#importText').inputValue();
    await cross('exportModal');
    await open('command');await drag('#cmdBox','#cmdDragHeader');
    await page.locator('#cmdToggleBtn').click();await page.locator('#cmdToggleBtn').click();await settle();
    await centered('#cmdBox');
    await page.locator('#cmdText').fill('');
    await page.locator('#cmdText').pressSequentially('#');
    await page.waitForTimeout(300);
    assert(await page.locator('#cmdColorPicker').isVisible(), 'typing # must automatically show the palette');
    const hueGradient = await page.locator('#cmdColorHue').evaluate(el => getComputedStyle(el).backgroundImage);
    assert.match(hueGradient, /linear-gradient/i, 'hue axis must render a color gradient');
    assert.match(hueGradient, /rgb\(/i, 'hue axis must show actual hue colors rather than a gray fallback');
    const hueBefore = await page.locator('#cmdColorOutput').innerText();
    const hueBox = await page.locator('#cmdColorHue').boundingBox();
    await page.mouse.click(hueBox.x + hueBox.width * .33, hueBox.y + hueBox.height / 2);
    const hueAfter = await page.locator('#cmdColorOutput').innerText();
    assert.notEqual(hueAfter, hueBefore, 'moving hue axis must visibly change the chosen color');
    const markerHue = await page.locator('#cmdColorHue i').evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(markerHue, 'rgb(128, 128, 128)', 'hue marker must reflect the selected hue');
    await page.locator('#cmdColorCancel').click();
    await page.locator('#cmdText').fill('');
    await page.locator('#cmdText').pressSequentially('#4383c07a');
    await page.waitForTimeout(300);
    assert(await page.locator('#cmdColorPicker').isVisible(), 'full hex color must open the palette');
    assert.equal(await page.locator('#cmdColorR').inputValue(), '67');
    assert.equal(await page.locator('#cmdColorG').inputValue(), '131');
    assert.equal(await page.locator('#cmdColorB').inputValue(), '192');
    assert.equal(await page.locator('#cmdColorA').inputValue(), '0.478431');
    assert.equal(await page.locator('#cmdColorOutput').innerText(), '#4383c07a');
    await page.locator('#cmdColorCancel').click();
    await page.locator('#cmdText').pressSequentially(' ,,,,');
    const colorToken = page.locator('#cmdHighlight .cmd-token-color').first();
    const commaToken = page.locator('#cmdHighlight .cmd-token').nth(1);
    const commaBefore = await commaToken.boundingBox();
    assert.equal(await colorToken.evaluate(el => getComputedStyle(el).color), await colorToken.evaluate(el => getComputedStyle(el).webkitTextStrokeColor), 'color text fill should match its outline');
    assert.equal(await page.locator('#cmdHighlight .cmd-token-swatch').count(), 1, 'standalone color token should have a clickable swatch');
    assert.equal(await page.locator('#cmdHighlight .cmd-token-swatch').evaluate(el => getComputedStyle(el).visibility), 'hidden', 'swatch should stay hidden until the token is hovered');
    const tokenBox = await colorToken.boundingBox();
    await page.mouse.move(tokenBox.x + tokenBox.width / 2, tokenBox.y + tokenBox.height / 2);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#cmdHighlight .cmd-token-swatch')).visibility === 'visible');
    const swatchBox = await page.locator('#cmdHighlight .cmd-token-swatch').boundingBox();
    const commaDuringHover = await commaToken.boundingBox();
    assert(swatchBox.x >= tokenBox.x + tokenBox.width, 'swatch should overlay to the right of the color token');
    assert.equal(commaDuringHover.x, commaBefore.x, 'hovering the token must not shift following punctuation');
    await page.locator('#cmdHighlight .cmd-token-swatch').click();
    assert(await page.locator('#cmdColorPicker').isVisible(), 'clicking the color swatch should edit that color');
    assert.equal(await page.locator('#cmdColorR').inputValue(), '67');
    await page.locator('#cmdColorG').fill('100');
    await page.locator('#cmdColorApply').click();
    assert.equal(await page.locator('#cmdText').inputValue(), '#4364c07a ,,,,', 'applying edits from the swatch should update the source token');
    await page.waitForTimeout(2100);
    await page.mouse.move(20, 20);
    const editedBox = await page.locator('#cmdHighlight .cmd-token-color').first().boundingBox();
    await page.mouse.move(editedBox.x + editedBox.width / 2, editedBox.y + editedBox.height / 2);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#cmdHighlight .cmd-token-swatch')).visibility === 'visible');
    await page.waitForTimeout(2100);
    assert.equal(await page.locator('#cmdHighlight .cmd-token-swatch').evaluate(el => getComputedStyle(el).visibility), 'hidden', 'hover swatch should expire after two seconds');
    await page.locator('#cmdText').fill('');
    await page.locator('#cmdText').pressSequentially('rgb(233,39,117)');
    await page.waitForTimeout(300);
    assert(await page.locator('#cmdColorPicker').isVisible(), 'RGB token should open the palette');
    assert.equal(await page.locator('#cmdColorR').inputValue(), '233');
    assert.equal(await page.locator('#cmdColorG').inputValue(), '39');
    assert.equal(await page.locator('#cmdColorB').inputValue(), '117');
    await page.locator('#cmdColorCancel').click();
    const rgbBox = await page.locator('#cmdHighlight .cmd-token').boundingBox();
    await page.mouse.click(rgbBox.x + 2, rgbBox.y + 2, {button:'right'});
    assert(await page.locator('#cmdColorPicker').isVisible(), 'right-click on RGB token must show the palette');
    await page.locator('#cmdColorCancel').click();
    await page.locator('#cmdText').fill('заливка = #0872d7');
    const parameterColor = page.locator('#cmdHighlight .cmd-token-color').first();
    assert.equal(await parameterColor.evaluate(el => getComputedStyle(el).color), 'rgb(8, 114, 215)', 'color inside a parameter should use its selected color as text fill');
    assert.equal(await parameterColor.evaluate(el => getComputedStyle(el).webkitTextStrokeColor), 'rgb(8, 114, 215)', 'color inside a parameter should use the same outline');
    const parameterSwatch = page.locator('#cmdHighlight .cmd-token-swatch').first();
    const parameterBox = await parameterColor.boundingBox();
    await page.mouse.move(parameterBox.x + parameterBox.width / 2, parameterBox.y + parameterBox.height / 2);
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#cmdHighlight .cmd-token-swatch')).visibility === 'visible');
    assert.equal(await parameterSwatch.evaluate(el => getComputedStyle(el).outlineStyle), 'none', 'hover should not draw a heavy dark outline around the swatch');
    await page.locator('#cmdText').fill('');
    await page.locator('#cmdText').pressSequentially('#000000');
    await page.waitForTimeout(300);
    assert(await page.locator('#cmdColorPicker').isVisible(), 'all-numeric 6-digit HEX should open the palette automatically');
    assert.equal(await page.locator('#cmdColorR').inputValue(), '0');
    assert.equal(await page.locator('#cmdColorG').inputValue(), '0');
    assert.equal(await page.locator('#cmdColorB').inputValue(), '0');
    await page.locator('#cmdColorCancel').click();
    const blackHexBox = await page.locator('#cmdHighlight .cmd-token').boundingBox();
    await page.mouse.click(blackHexBox.x + 2, blackHexBox.y + 2, {button:'right'});
    assert(await page.locator('#cmdColorPicker').isVisible(), 'right-click on all-numeric HEX should show the palette');
    await page.locator('#cmdColorCancel').click();
    // Вкладка «Консоль» удалена: консоль находится внутри основного раздела
    // редактора, поэтому остаются четыре раздела командного блока и пять
    // разделов установщика.
    assert.equal(await page.locator('.settings-tree button .section-icon svg').count(),9);
    assert.equal(await page.locator('#decorations .trigger-configured').count(),3);
    await page.locator('#cmdText').fill('');
    assert.equal(await page.locator('#decorations .trigger-configured').count(),3, 'draft does not change saved marker');
    await page.locator('#cmdApply').click();await settle();
    assert.equal(await page.locator('#decorations .trigger-configured').count(),2, 'saving empty code clears marker');
    await page.locator('#cmdText').fill('создать круг коорд=2;2');
    await page.locator('#cmdApply').click();await settle();
    assert.equal(await page.locator('#decorations .trigger-configured').count(),3);
    await page.locator('#cmdRun').click();await settle();
    assert((await saved()).d.some(d=>d.type==='circle'&&d.gx===2&&d.gy===2));
    await page.locator('#cmdText').fill('масштаб камеры 1.5');
    await page.locator('#cmdCloseBtn').click();await cross('confirm');
    assert(await page.locator('#cmdText').isVisible());
    assert.equal(await page.locator('#cmdText').inputValue(),'масштаб камеры 1.5');
    await page.locator('#cmdCloseBtn').click();await page.locator('#confirmSave').click();await settle();
    assert.equal(await page.locator('#cmdOverlay.show').count(),0);
    assert.equal((await saved()).d.find(d=>d.type==='command').code,'масштаб камеры 1.5');
    await open('command');
    await page.locator('#cmdText').fill('печать{\nпереместить выделение смещение=~1;0\n} иначе {\nсообщить текст="Готово"\n}');
    await page.locator('#cmdCheck').click();
    assert((await page.locator('#cmdHighlight .cmd-error-line').count()) >= 1, 'malformed block should keep its error row highlights');
    await page.locator('#cmdText').focus();
    await page.locator('#cmdText').press('Control+Home');
    await page.locator('#cmdText').press('Shift+End');
    await page.waitForFunction(() => document.querySelector('#cmdCode').classList.contains('cmd-selecting'));
    assert.equal(await page.locator('#cmdText').evaluate(el => getComputedStyle(el).zIndex), '3', 'active selection should render above error backgrounds');
    await page.locator('#cmdText').press('ArrowLeft');
    await page.waitForFunction(() => !document.querySelector('#cmdCode').classList.contains('cmd-selecting'));
    assert.equal(await page.locator('#cmdText').evaluate(el => getComputedStyle(el).zIndex), '1', 'normal editor layering should resume after selection collapses');
    await page.locator('#cmdText').fill('несуществующаякоманда');
    await page.locator('#cmdRun').click();await settle();
    assert.equal(await page.locator('#infoModal.show').count(),1);
    assert.match(await page.locator('#infoTitle').innerText(),/Ошибка/);
    assert.match(await page.locator('#infoText').innerText(),/нельзя активировать/i);
    assert.equal(await page.locator('#infoModal .window-close').count(),1);
    await cross('infoModal');
    assert.match(await page.locator('#cmdConsole').innerText(),/команд/);
    await page.locator('#cmdCloseBtn').click();await page.locator('#confirmSave').click();await settle();
    assert(await page.locator('#cmdText').isVisible());
    assert.match(await page.locator('#cmdConsole').innerText(),/команд/);
    await page.locator('#cmdCloseBtn').click();await page.locator('#confirmYes').click();
    await open('command');
    const brokenDraft='печать{\nпереместить выделение смещение=~1;0\n} иначе {\nсообщить текст="Готово"\n}';
    await page.locator('#cmdText').fill(brokenDraft);
    await page.locator('#cmdCloseBtn').click();
    assert(await page.locator('#cmdErrorExitRow').isVisible(), 'invalid draft close dialog should offer to comment error lines');
    await page.locator('#cmdErrorExit').click();await settle();
    assert.equal(await page.locator('#cmdOverlay.show').count(),0, 'comment-and-exit should close the editor after saving');
    const commentedCode=(await saved()).d.find(d=>d.type==='command').code;
    assert.match(commentedCode,/^\/\/ печать\{/m);
    assert.match(commentedCode,/^\/\/ \} иначе \{/m);
    assert.match(commentedCode,/^сообщить текст="Готово"$/m, 'non-error lines should remain active');
    await open('command');
    assert.equal(await page.locator('#cmdText').inputValue(),commentedCode, 'commented draft should persist for later editing');
    await page.locator('#cmdCloseBtn').click();
    // Import remains inert after one tap and becomes one undoable action after two.
    const empty=await makePage({width:1100,height:800},{p:[],s:[],d:[],g:[]});
    await empty.locator('#btnImport').click();await empty.locator('#importText').fill(construction);
    await empty.locator('#importTextPlace').click();
    await empty.mouse.click(550,400);await empty.waitForTimeout(500);
    assert.equal(await empty.locator('#points circle').count(),0);
    assert.match(await empty.locator('#fieldActionHint').innerText(),/1\/2/);
    await empty.mouse.click(550,400);await empty.waitForTimeout(500);
    assert.equal(await empty.locator('#points circle').count(),0);
    await empty.locator('#constructionInstall').click();
    assert((await empty.locator('#points circle').count())>0);
    await empty.locator('#btnUndo').click();
    await empty.waitForFunction(()=>document.querySelectorAll('#points circle').length===0);
    // All generated close controls fit their hit areas and close their own dialogs.
    for(const id of ['infoModal','ideaModal','aboutModal','nameModal','arrowModal','logReadModal','cmdReference','cmdMessage','printModal']){
      await page.locator('#'+id).evaluate(el=>el.classList.add('show'));
      await cross(id);
    }
    for (const width of [320,1100]){
      const p=await makePage({width,height:800},board,width===320);
      await right(p,width/2,400);
      for(const summary of await p.locator('#deleteActions summary').all()) await summary.click();
      const r=await p.locator('#deleteActions').boundingBox();
      assert(r.x>=0 && r.y>=0 && r.x+r.width<=width+1 && r.y+r.height<=801);

      await exact(p,'Настройки').click();
      await p.locator('#cmdToggleBtn').click();await p.locator('#cmdToggleBtn').click();
      await p.waitForTimeout(200);
      const rect=await p.locator('#cmdBox').boundingBox();
      assert(Math.abs(rect.x*2+rect.width-width)<2);

    }
    const grouped=structuredClone(board);
    grouped.g=Array.from({length:7},(_,i)=>[i+1,{parent:null}]);
    grouped.p[0].groups=[1,2,3,4,5,6,7];
    const gpage=await makePage({width:1100,height:800},grouped);
    await right(gpage,694,400);
    await gpage.locator('#deleteActions summary').filter({hasText:'Группы'}).click();
    await gpage.getByRole('button',{name:'и ещё 4',exact:true}).click();
    await gpage.locator('#grpModal .window-close').click();
    assert.equal(await gpage.locator('#grpModal.show').count(),0);
    assert.deepEqual(errors,[]);
    console.log('PASS browser: drag/restore, safe dialog closing, groups, activation, save-and-exit, invalid drafts, two-tap import/undo, mobile bounds.');
  } finally { await browser.close(); server.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
