import {createArtwork,makeRenderer} from './scene.js';
import {arUrl} from './state.js';
const target=arUrl(location.href);
if(window.QRCode)new QRCode(document.getElementById('qr'),{text:target,width:192,height:192,colorDark:'#10121b',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
if(location.hostname==='localhost'||location.hostname==='127.0.0.1')document.getElementById('local-hint').textContent='Локальный просмотр: QR-код ведет на опубликованную версию GitHub Pages.';
const mount=document.getElementById('hero-scene');
try{
  const THREE=window.THREE,renderer=makeRenderer(THREE),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.1,100),art=createArtwork(THREE);
  mount.append(renderer.domElement);scene.add(art.root);art.root.rotation.z=-.12;camera.position.set(2.8,2.3,4.2);camera.lookAt(0,.65,0);
  const resize=()=>{renderer.setSize(mount.clientWidth,mount.clientHeight);camera.aspect=mount.clientWidth/mount.clientHeight;camera.updateProjectionMatrix();};new ResizeObserver(resize).observe(mount);resize();
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,time=0,last=performance.now(),visible=true;
  const button=document.getElementById('hero-motion');const label=()=>{button.textContent=paused?'Продолжить':'Пауза';button.setAttribute('aria-pressed',String(paused));button.setAttribute('aria-label',paused?'Продолжить анимацию':'Приостановить анимацию');};label();button.onclick=()=>{paused=!paused;label();};
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(mount);
  renderer.setAnimationLoop(now=>{const dt=Math.min((now-last)/1000,.05);last=now;if(document.hidden||!visible)return;if(!paused)time+=dt;art.update(time);renderer.render(scene,camera);});
}catch(error){mount.innerHTML='<img src="assets/poster-preview.png" alt="Космический плакат ОРБИТА" style="width:100%;height:100%;object-fit:contain">';document.getElementById('hero-motion').hidden=true;console.warn('3D preview unavailable',error);}
