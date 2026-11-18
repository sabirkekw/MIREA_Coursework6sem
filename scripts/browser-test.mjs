import {createRequire} from 'node:module';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const jsQR=require(process.env.JSQR_PATH||'jsqr');
const {PNG}=require('pngjs');
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const base=process.env.TEST_URL||'http://127.0.0.1:8080/';
await fs.mkdir('test-results',{recursive:true});
const results=[];
async function check(name,run){try{await run();results.push({name,status:'PASS'});}catch(e){results.push({name,status:'FAIL',error:e.message});}}
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await check('Главная, QR-код и WebGL',async()=>{await page.goto(base);await page.locator('#hero-scene canvas').waitFor();await page.locator('#qr img').waitFor();await page.screenshot({path:'test-results/home-desktop.png',fullPage:true});assert.equal(await page.locator('h1').innerText(),'За пределами\nплаката.');});
await check('Декодирование экранного и печатного QR',async()=>{const image=PNG.sync.read(await page.locator('#qr').screenshot());const poster=PNG.sync.read(await fs.readFile('assets/poster-preview.png'));for(const im of [image,poster]){const decoded=jsQR(new Uint8ClampedArray(im.data),im.width,im.height);assert.equal(decoded?.data,'https://sabirkekw.github.io/MIREA_Coursework6sem/ar.html');}});
await check('3D-просмотр и управление',async()=>{await page.goto(`${base}ar.html?mode=demo`);await page.locator('#render canvas').waitFor();await page.getByRole('button',{name:'Пауза',exact:true}).click();assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'true');await page.locator('#theme').click();assert.match(await page.locator('#theme').innerText(),/лед/);await page.locator('#speed').fill('1.5');await page.locator('#speed').dispatchEvent('input');assert.equal(await page.locator('#speed-value').innerText(),'1.5×');await page.locator('#reset').click();assert.equal(await page.locator('#speed').inputValue(),'1');await page.screenshot({path:'test-results/demo-desktop.png'});});
await check('Мобильная верстка 390 × 844',async()=>{await page.setViewportSize({width:390,height:844});await page.goto(base);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/home-mobile.png',fullPage:true});await page.goto(`${base}ar.html?mode=demo`);await page.locator('#render canvas').waitFor();await page.screenshot({path:'test-results/demo-mobile.png'});});
await check('Отказ в камере и восстановление через 3D',async()=>{await page.goto(`${base}ar.html`);await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};});await page.locator('#start').click();await page.getByText('Доступ к камере запрещен.',{exact:false}).waitFor();await page.locator('#demo').click();await page.locator('#render canvas').waitFor();assert.equal(await page.locator('#mode-label').innerText(),'3D-ПРОСМОТР');});
await check('Распознавание Hiro, потеря маркера, остановка камеры',async()=>{
  await page.setViewportSize({width:1280,height:900});await page.goto(`${base}ar.html`);
  await page.evaluate(async()=>{
    const img=new Image();img.src='assets/hiro.png';await img.decode();
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const ctx=canvas.getContext('2d');
    window.testMarkerVisible=true;window.testStream=null;window.testDraw=setInterval(()=>{ctx.fillStyle='white';ctx.fillRect(0,0,640,480);if(window.testMarkerVisible)ctx.drawImage(img,160,80,320,320);},33);
    navigator.mediaDevices.getUserMedia=async()=>{window.testStream=canvas.captureStream(30);return window.testStream;};
  });
  await page.locator('#start').click();await page.getByText('Маркер найден · ОРБИТА',{exact:true}).waitFor({timeout:30000});await page.evaluate(()=>new Promise(resolve=>{let frames=0;function step(){if(++frames===40)resolve();else requestAnimationFrame(step);}step();}));await page.screenshot({path:'test-results/ar-synthetic.png'});
  await page.evaluate(()=>{window.testMarkerVisible=false;});await page.getByText('Наведите камеру на маркер Hiro',{exact:true}).waitFor({timeout:10000});
  await page.locator('#switch-mode').click();assert.equal(await page.evaluate(()=>window.testStream.getTracks()[0].readyState),'ended');await page.evaluate(()=>clearInterval(window.testDraw));
});
await check('Нет необработанных ошибок JavaScript',async()=>assert.deepEqual(errors,[]));
await fs.writeFile('test-results/browser-results.json',JSON.stringify({date:new Date().toISOString(),base,results,errors},null,2));
console.log(JSON.stringify(results,null,2));await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
