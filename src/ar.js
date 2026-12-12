import {createArtwork,makeRenderer} from './scene.js';
import {clamp,cameraError,stopStream} from './state.js';
import {arLayout,createPoseFilter,TRACKING_WIDTH,TRACKING_HEIGHT,AR_SCALE,AR_TILT} from './ar-layout.js';
const $=id=>document.getElementById(id);
const THREE=window.THREE;
const poseFilter=createPoseFilter(THREE);
let renderer,scene,camera,art,markerRoot,context,stream,mode='idle',epoch=0,time=0,last=0,paused=matchMedia('(prefers-reduced-motion: reduce)').matches,alternate=false,frame=0,lastVisible=null,trackingReady=false;
let yaw=.35,pitch=.4,drag=null;
let trackingCanvas,trackingPainter,sourceRect;
const video=$('camera');
function status(text,found=false){$('status').textContent=text;$('status').classList.toggle('found',found);}
function clean(){epoch++;cancelAnimationFrame(frame);frame=0;stopStream(stream);stream=null;video.srcObject=null;video.hidden=true;context?.arController?.dispose();context=null;trackingCanvas=null;trackingPainter=null;sourceRect=null;art?.dispose();art=null;renderer?.dispose();renderer=null;$('render').replaceChildren();mode='idle';trackingReady=false;lastVisible=null;}
function setPause(){ $('pause').textContent=paused?'Продолжить':'Пауза';$('pause').setAttribute('aria-pressed',String(paused)); }
function setup(nextMode){
  mode=nextMode;renderer=makeRenderer(THREE);$('render').append(renderer.domElement);scene=new THREE.Scene();art=createArtwork(THREE);
  if(mode==='demo'){camera=new THREE.PerspectiveCamera(42,1,.01,100);scene.add(art.root);scene.background=new THREE.Color(0x171b2a);}
  else{camera=new THREE.Camera();scene.add(camera);markerRoot=new THREE.Group();markerRoot.visible=false;scene.add(markerRoot);markerRoot.add(art.root);
    poseFilter.reset();
    // AR.js uses +Y as the marker normal. Stand the artwork upright on a
    // vertical poster, with a slight tilt so the pedestal and title are visible.
    art.root.rotation.x=AR_TILT;
    trackingCanvas=document.createElement('canvas');trackingCanvas.width=TRACKING_WIDTH;trackingCanvas.height=TRACKING_HEIGHT;trackingPainter=trackingCanvas.getContext('2d',{alpha:false});
  }
  art.setTheme(alternate);art.root.scale.setScalar(clamp($('scale').value,.6,1.6)*(mode==='ar'?AR_SCALE:1));
  renderer.domElement.addEventListener('webglcontextlost',event=>{event.preventDefault();fail(new Error('Графический контекст потерян. Закройте другие вкладки и запустите просмотр снова.'));});
  $('intro-panel').hidden=true;$('controls').hidden=false;$('mode-label').textContent=mode==='demo'?'3D-ПРОСМОТР':'WEB AR';$('demo-hint').hidden=mode!=='demo';$('switch-mode').textContent=mode==='demo'?'Включить AR-камеру':'Перейти в 3D-просмотр';setPause();resize();
}
function resize(){
  if(!renderer)return;let renderSize={width:innerWidth,height:innerHeight},videoSize=renderSize;
  if(mode==='ar'&&video.videoWidth&&video.videoHeight){const layout=arLayout(innerWidth,innerHeight,video.videoWidth,video.videoHeight);sourceRect=layout.source;videoSize=layout.video;renderSize=layout.render;}
  for(const [node,size] of [[video,videoSize],[$('render'),renderSize]]){node.style.width=`${size.width}px`;node.style.height=`${size.height}px`;}
  renderer.setSize(renderSize.width,renderSize.height);
  if(mode==='demo'){camera.aspect=renderSize.width/renderSize.height;camera.updateProjectionMatrix();}
}
function tick(now){
  if(!renderer)return;frame=requestAnimationFrame(tick);const dt=Math.min((now-last)/1000,.05);last=now;if(document.hidden)return;
  if(mode==='ar'&&trackingReady&&video.readyState>=2&&sourceRect){
    trackingPainter.fillStyle='#000';trackingPainter.fillRect(0,0,TRACKING_WIDTH,TRACKING_HEIGHT);
    trackingPainter.drawImage(video,sourceRect.x,sourceRect.y,sourceRect.width,sourceRect.height);
    if(context.update(trackingCanvas))poseFilter.update(markerRoot,dt);
    const found=markerRoot.visible;if(found!==lastVisible){status(found?'Маркер найден · АСТЕРИОН':'Наведите камеру на маркер «Сатурн»',found);$('scan-guide').hidden=found;lastVisible=found;}}
  if(!paused&&(mode==='demo'||markerRoot?.visible))time+=dt*clamp($('speed').value,.25,2);
  art.update(time);
  if(mode==='demo'){const distance=Math.max(4.7,2.1/(Math.tan(THREE.MathUtils.degToRad(21))*camera.aspect));camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,.65+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance);camera.lookAt(0,.65,0);}
  renderer.render(scene,camera);
}
function fail(error){clean();$('intro-panel').hidden=false;$('controls').hidden=true;$('scan-guide').hidden=true;$('intro-message').textContent=cameraError(error);$('start').disabled=false;$('start').textContent='Попробовать снова';status('Просмотр не запущен');}
function startDemo(){clean();try{setup('demo');status('3D-просмотр · без камеры');$('scan-guide').hidden=true;last=performance.now();frame=requestAnimationFrame(tick);}catch(error){fail(new Error('WebGL недоступен. Включите аппаратное ускорение или используйте другой браузер.'));}}
async function startAR(){
  clean();const token=epoch;$('start').disabled=true;$('start').textContent='Запуск…';status('Подготовка камеры…');
  try{
    if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia)throw new Error('Для камеры нужен HTTPS. Откройте опубликованный сайт в Safari или Chrome.');
    if(!window.THREEx)throw new Error('Не загружена библиотека распознавания. Обновите страницу.');
    setup('ar');
    // Validate local assets before entering the library's callback-based initialization.
    for(const path of ['assets/camera_para.dat','assets/asterion.patt']){const response=await fetch(path);if(!response.ok)throw new Error('Не удалось загрузить данные маркера. Обновите страницу.');}
    if(token!==epoch)return;
    const acquired=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}}});
    if(token!==epoch){stopStream(acquired);return;}stream=acquired;video.srcObject=stream;video.hidden=false;await video.play();if(token!==epoch)return;
    // Keep the calibrated 4:3 analysis frame, letterboxing any camera aspect.
    context=new THREEx.ArToolkitContext({cameraParametersUrl:'assets/camera_para.dat',detectionMode:'mono',maxDetectionRate:30,canvasWidth:TRACKING_WIDTH,canvasHeight:TRACKING_HEIGHT});
    const activeContext=context;
    await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>reject(new Error('Распознавание не запустилось. Проверьте соединение и повторите попытку.')),20000);activeContext.init(()=>{clearTimeout(timeout);if(token!==epoch){activeContext.arController?.dispose();resolve();return;}camera.projectionMatrix.copy(activeContext.getProjectionMatrix());camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();new THREEx.ArMarkerControls(activeContext,markerRoot,{type:'pattern',patternUrl:'assets/asterion.patt',size:1,smooth:false});resolve();});});
    if(token!==epoch)return;trackingReady=true;resize();status('Наведите камеру на маркер «Сатурн»');$('scan-guide').hidden=false;last=performance.now();frame=requestAnimationFrame(tick);
    stream.getVideoTracks()[0]?.addEventListener('ended',()=>{if(mode==='ar')fail(new Error('Камера отключена. Нажмите «Попробовать снова».'));});
  }catch(error){if(token===epoch)fail(error);}finally{if(token===epoch){$('start').disabled=false;$('start').textContent='Включить камеру';}}
}
$('start').onclick=startAR;$('demo').onclick=startDemo;
$('switch-mode').onclick=()=>mode==='demo'?startAR():startDemo();
$('pause').onclick=()=>{paused=!paused;setPause();};
$('theme').onclick=()=>{alternate=!alternate;art?.setTheme(alternate);$('theme').textContent=alternate?'Цвет: лед':'Цвет: лайм';};
for(const name of ['speed','scale'])$(name).addEventListener('input',()=>{const value=clamp($(name).value,name==='speed'?.25:.6,name==='speed'?2:1.6);$(`${name}-value`).textContent=`${value}×`;if(name==='scale')art?.root.scale.setScalar(value*(mode==='ar'?AR_SCALE:1));});
$('reset').onclick=()=>{time=0;yaw=.35;pitch=.4;paused=false;alternate=false;art?.setTheme(false);$('theme').textContent='Цвет: лайм';for(const name of ['speed','scale']){$(name).value='1';$(`${name}-value`).textContent='1×';}art?.root.scale.setScalar(mode==='ar'?AR_SCALE:1);setPause();};
$('help').onclick=()=>$('help-dialog').showModal();
$('render').addEventListener('pointerdown',event=>{if(mode!=='demo')return;drag={x:event.clientX,y:event.clientY};$('render').setPointerCapture(event.pointerId);});
$('render').addEventListener('pointermove',event=>{if(!drag||mode!=='demo')return;yaw-=(event.clientX-drag.x)*.008;pitch=clamp(pitch+(event.clientY-drag.y)*.008,-.1,1.1,.4);drag={x:event.clientX,y:event.clientY};});
for(const type of ['pointerup','pointercancel'])$('render').addEventListener(type,()=>{drag=null;});$('render').style.touchAction='none';
window.addEventListener('resize',resize);video.addEventListener('resize',resize);window.addEventListener('pagehide',clean);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='ar'){clean();$('intro-panel').hidden=false;$('controls').hidden=true;$('scan-guide').hidden=true;$('start').disabled=false;$('start').textContent='Включить камеру';$('intro-message').textContent='Камера остановлена, пока страница скрыта. Нажмите кнопку для продолжения.';status('Камера выключена');}});
if(new URLSearchParams(location.search).get('mode')==='demo')startDemo();
