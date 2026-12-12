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
await check('Главная, QR-код и WebGL',async()=>{await page.goto(base);await page.locator('#hero-scene canvas').waitFor();await page.locator('#qr img').waitFor();await page.screenshot({path:'test-results/home-desktop.png',fullPage:true});assert.equal(await page.locator('h1').innerText(),'Ваш билет\nк звёздам.');});
await check('Декодирование экранного и печатного QR',async()=>{const image=PNG.sync.read(await page.locator('#qr').screenshot());const poster=PNG.sync.read(await fs.readFile('assets/poster-preview.png'));for(const im of [image,poster]){const decoded=jsQR(new Uint8ClampedArray(im.data),im.width,im.height);assert.equal(decoded?.data,'https://sabirkekw.github.io/MIREA_Coursework6sem/ar.html');}});
await check('3D-просмотр и управление',async()=>{await page.goto(`${base}ar.html?mode=demo`);await page.locator('#render canvas').waitFor();await page.getByRole('button',{name:'Пауза',exact:true}).click();assert.equal(await page.locator('#pause').getAttribute('aria-pressed'),'true');await page.locator('#theme').click();assert.match(await page.locator('#theme').innerText(),/лед/);await page.locator('#speed').fill('1.5');await page.locator('#speed').dispatchEvent('input');assert.equal(await page.locator('#speed-value').innerText(),'1.5×');await page.locator('#reset').click();assert.equal(await page.locator('#speed').inputValue(),'1');await page.screenshot({path:'test-results/demo-desktop.png'});});
await check('Мобильная верстка 390 × 844',async()=>{await page.setViewportSize({width:390,height:844});await page.goto(base);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/home-mobile.png',fullPage:true});await page.goto(`${base}ar.html?mode=demo`);await page.locator('#render canvas').waitFor();await page.screenshot({path:'test-results/demo-mobile.png'});});
await check('Отказ в камере и восстановление через 3D',async()=>{await page.goto(`${base}ar.html`);await page.evaluate(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Denied','NotAllowedError');};});await page.locator('#start').click();await page.getByText('Доступ к камере запрещен.',{exact:false}).waitFor();await page.locator('#demo').click();await page.locator('#render canvas').waitFor();assert.equal(await page.locator('#mode-label').innerText(),'3D-ПРОСМОТР');});
await check('Распознавание «Сатурн», потеря маркера, остановка камеры',async()=>{
  await page.setViewportSize({width:1280,height:900});await page.goto(`${base}ar.html`);
  await page.evaluate(async()=>{
    const img=new Image();img.src='assets/asterion-marker.png';await img.decode();
    const canvas=document.createElement('canvas');canvas.width=640;canvas.height=480;const ctx=canvas.getContext('2d');
    window.testMarkerVisible=true;window.testMarkerAngle=0;window.testStream=null;window.testDraw=setInterval(()=>{ctx.fillStyle='white';ctx.fillRect(0,0,640,480);if(window.testMarkerVisible){ctx.save();ctx.translate(320,240);ctx.rotate(window.testMarkerAngle);ctx.drawImage(img,-160,-160,320,320);ctx.restore();}},33);
    navigator.mediaDevices.getUserMedia=async()=>{window.testStream=canvas.captureStream(30);return window.testStream;};
  });
  await page.locator('#start').click();await page.getByText('Маркер найден · АСТЕРИОН',{exact:true}).waitFor({timeout:30000});await page.evaluate(()=>new Promise(resolve=>{let frames=0;function step(){if(++frames===40)resolve();else requestAnimationFrame(step);}step();}));await page.screenshot({path:'test-results/ar-synthetic.png'});
  for(const angle of [Math.PI/2,Math.PI,3*Math.PI/2,0]){
    await page.evaluate(()=>{window.testMarkerVisible=false;});await page.getByText('Наведите камеру на маркер «Сатурн»',{exact:true}).waitFor({timeout:10000});
    await page.evaluate(a=>{window.testMarkerAngle=a;window.testMarkerVisible=true;},angle);await page.getByText('Маркер найден · АСТЕРИОН',{exact:true}).waitFor({timeout:10000});
  }
  await page.evaluate(()=>{window.testMarkerVisible=false;});await page.getByText('Наведите камеру на маркер «Сатурн»',{exact:true}).waitFor({timeout:10000});
  await page.locator('#switch-mode').click();assert.equal(await page.evaluate(()=>window.testStream.getTracks()[0].readyState),'ended');await page.evaluate(()=>clearInterval(window.testDraw));
});
await check('AR: портретный поток, круглая сфера, ориентация и поворот камеры',async()=>{
  await page.setViewportSize({width:390,height:844});await page.goto(`${base}ar.html`);
  await page.evaluate(async()=>{
    const Renderer=THREE.WebGLRenderer;
    THREE.WebGLRenderer=class extends Renderer{constructor(...args){super(...args);const render=this.render;this.render=(scene,camera)=>{window.testAR={scene,camera};const anchor=scene.children.find(o=>o.type==='Group');if(anchor?.visible){const e=anchor.matrix.elements,basis=[0,4,8].map(i=>new THREE.Vector3(e[i],e[i+1],e[i+2]));window.testPoseDistortion=Math.max(window.testPoseDistortion||0,...basis.map(v=>Math.abs(v.length()-1)),Math.abs(basis[0].dot(basis[1])),Math.abs(basis[0].dot(basis[2])),Math.abs(basis[1].dot(basis[2])));}return render.call(this,scene,camera);};}};
    const image=new Image();image.src='assets/asterion-marker.png';await image.decode();
    const canvas=document.createElement('canvas');canvas.width=720;canvas.height=1280;window.testVideoCanvas=canvas;
    const ctx=canvas.getContext('2d');window.testDraw=setInterval(()=>{ctx.fillStyle='#eee';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,(canvas.width-240)/2,(canvas.height-240)/2,240,240);},33);
    navigator.mediaDevices.getUserMedia=async()=>canvas.captureStream(30);
    window.measureAR=()=>{
      if(!window.testAR)return null;const {scene,camera}=testAR,anchor=scene.children.find(o=>o.type==='Group');if(!anchor?.visible)return null;
      const art=anchor.children[0],planet=art.children[0],sphere=planet.children[0],box=document.querySelector('#render canvas').getBoundingClientRect();
      const project=v=>{v.project(camera);return {x:(v.x+1)*box.width/2+box.left,y:(1-v.y)*box.height/2+box.top};};
      const points=[];for(let i=0;i<=24;i++)for(let j=0;j<48;j++){const theta=i*Math.PI/24,phi=j*Math.PI/24;points.push(project(sphere.localToWorld(new THREE.Vector3(.63*Math.sin(theta)*Math.cos(phi),.63*Math.cos(theta),.63*Math.sin(theta)*Math.sin(phi)))));}
      const w=Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)),h=Math.max(...points.map(p=>p.y))-Math.min(...points.map(p=>p.y));
      const center=project(planet.getWorldPosition(new THREE.Vector3())),base=project(art.getWorldPosition(new THREE.Vector3()));
      return {aspect:w/h,upright:center.y<base.y-20,scale:art.scale.x};
    };
  });
  await page.locator('#start').click();
  // The old implementation gives an aspect near 0.42 and places the planet below its base.
  await page.waitForFunction(()=>{const m=window.measureAR();return m&&m.aspect>.94&&m.aspect<1.06&&m.upright;},{},{timeout:30000});
  assert.equal((await page.evaluate(()=>measureAR())).scale,.85);
  await page.screenshot({path:'test-results/ar-portrait.png'});
  await page.locator('#scale').fill('1.4');await page.locator('#scale').dispatchEvent('input');assert.ok(Math.abs((await page.evaluate(()=>measureAR())).scale-1.19)<1e-8);
  await page.locator('#reset').click();assert.equal((await page.evaluate(()=>measureAR())).scale,.85);
  await page.evaluate(()=>{testVideoCanvas.width=1280;testVideoCanvas.height=720;});await page.setViewportSize({width:844,height:390});
  await page.waitForFunction(()=>{const video=document.querySelector('#camera'),m=window.measureAR();return video.videoWidth===1280&&video.videoHeight===720&&m&&m.aspect>.94&&m.aspect<1.06&&m.upright;},{},{timeout:30000});
  assert.ok(await page.evaluate(()=>window.testPoseDistortion<1e-5),'marker pose must remain rigid throughout rotation');
  await page.screenshot({path:'test-results/ar-landscape.png'});
  await page.locator('#switch-mode').click();await page.evaluate(()=>clearInterval(window.testDraw));
});
await check('Нет необработанных ошибок JavaScript',async()=>assert.deepEqual(errors,[]));
await fs.writeFile('test-results/browser-results.json',JSON.stringify({date:new Date().toISOString(),base,results,errors},null,2));
console.log(JSON.stringify(results,null,2));await browser.close();if(results.some(r=>r.status==='FAIL'))process.exitCode=1;
