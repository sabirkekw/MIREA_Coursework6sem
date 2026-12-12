/* Shared procedural scene: no external models or texture downloads. Units are marker widths. */
export function createArtwork(THREE) {
  const root = new THREE.Group();
  const lime = new THREE.MeshStandardMaterial({ color: 0xd5fc80, roughness: .48, metalness: .15 });
  const pink = new THREE.MeshStandardMaterial({ color: 0xf3a9d8, roughness: .4, metalness: .2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x34394d, roughness: .5, metalness: .6 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: .4 });
  const planet = new THREE.Group(); planet.position.y = .8; root.add(planet);
  const sphere = new THREE.Mesh(new THREE.IcosahedronGeometry(.63, 3), lime); planet.add(sphere);
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(.637, 2), new THREE.MeshBasicMaterial({ color: 0x18240d, wireframe: true, transparent: true, opacity: .14 })); planet.add(wire);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.98, .065, 12, 100), pink);
  ring.rotation.x = Math.PI / 2.6; ring.rotation.y = .3; planet.add(ring);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(1.38, .008, 6, 100), new THREE.MeshBasicMaterial({color:0x9eabc7,transparent:true,opacity:.55})); orbit.rotation.x = Math.PI/2; root.add(orbit); orbit.position.y=.35;
  const satellite = new THREE.Group(); root.add(satellite);
  const body = new THREE.Mesh(new THREE.BoxGeometry(.2,.2,.24), white); satellite.add(body);
  const panelMat = new THREE.MeshStandardMaterial({color:0x7271cf,metalness:.6,roughness:.3});
  for (const sign of [-1,1]) {
    const panel=new THREE.Mesh(new THREE.BoxGeometry(.33,.025,.22),panelMat);panel.position.x=sign*.29;satellite.add(panel);
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(panel.geometry),new THREE.LineBasicMaterial({color:0xc2c3ff}));panel.add(edges);
  }
  const antenna=new THREE.Mesh(new THREE.ConeGeometry(.07,.18,12),dark);antenna.position.y=.18;satellite.add(antenna);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(.8,.87,.06,64), dark); pedestal.position.y=.025;root.add(pedestal);
  const baseRing=new THREE.Mesh(new THREE.TorusGeometry(.83,.015,8,90),lime);baseRing.rotation.x=Math.PI/2;baseRing.position.y=.06;root.add(baseRing);
  // Deterministic star field keeps renders and tests reproducible.
  const stars=[]; const starGeo=new THREE.OctahedronGeometry(.025);
  for(let i=0;i<32;i++){const a=i*2.399963;const r=1.5+(i%5)*.11;const star=new THREE.Mesh(starGeo,i%3?white:pink);star.position.set(Math.cos(a)*r,.25+(i%9)*.18,Math.sin(a)*r);root.add(star);stars.push(star);}
  const labelCanvas=document.createElement('canvas');labelCanvas.width=1024;labelCanvas.height=256;
  const ctx=labelCanvas.getContext('2d');ctx.clearRect(0,0,1024,256);ctx.fillStyle='#f3f5ef';ctx.textAlign='center';ctx.font='bold 110px Arial';ctx.fillText('АСТЕРИОН',512,120);ctx.fillStyle='#d5fc80';ctx.font='24px Arial';ctx.fillText('ПЛАНЕТАРИЙ • ПУТЕШЕСТВИЕ К САТУРНУ',512,192);
  const labelTexture=new THREE.CanvasTexture(labelCanvas);labelTexture.colorSpace=THREE.SRGBColorSpace;
  const label=new THREE.Mesh(new THREE.PlaneGeometry(1.5,.375),new THREE.MeshBasicMaterial({map:labelTexture,transparent:true,side:THREE.DoubleSide,depthWrite:false}));label.position.set(0,.15,.98);label.rotation.x=-.3;root.add(label);
  const light=new THREE.HemisphereLight(0xf3f4ff,0x444361,2.4);root.add(light);
  const key=new THREE.DirectionalLight(0xffffff,3);key.position.set(3,5,4);root.add(key);
  return {
    root,
    update(time){planet.rotation.y=time*.15;sphere.rotation.z=.08*Math.sin(time*.4);satellite.position.set(Math.cos(time*.65)*1.38,.35+Math.sin(time*.4)*.1,Math.sin(time*.65)*1.38);satellite.rotation.y=-time*.65;satellite.rotation.z=.2;stars.forEach((star,i)=>{star.rotation.y=time*.3+i;star.scale.setScalar(.8+.2*Math.sin(time+i));});},
    setTheme(alternate){lime.color.setHex(alternate?0xa9d7ff:0xd5fc80);pink.color.setHex(alternate?0xffbd83:0xf3a9d8);},
    dispose(){const geometries=new Set(),materials=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());labelTexture.dispose();}
  };
}
export function makeRenderer(THREE){const renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.outputColorSpace=THREE.SRGBColorSpace;return renderer;}
