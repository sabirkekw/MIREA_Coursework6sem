import test from 'node:test';
import assert from 'node:assert/strict';
import {arUrl,clamp,cameraError,coverSize,stopStream,SITE_URL} from '../src/state.js';
test('QR preserves project subpath on HTTPS',()=>assert.equal(arUrl(`${SITE_URL}index.html?x=1#how`),`${SITE_URL}ar.html`));
test('phone QR never uses desktop loopback',()=>{for(const host of ['localhost','127.0.0.1','[::1]'])assert.equal(arUrl(`http://${host}:8080/`),`${SITE_URL}ar.html`);});
test('controls reject nonnumeric and clamp bounds',()=>{assert.equal(clamp('NaN',.6,1.6),1);assert.equal(clamp(-4,.6,1.6),.6);assert.equal(clamp(20,.6,1.6),1.6);});
test('camera errors have actionable Russian explanations',()=>{assert.match(cameraError({name:'NotAllowedError'}),/настройках/);assert.match(cameraError({name:'NotFoundError'}),/не найдена/);assert.equal(cameraError({message:'Ошибка загрузки'}),'Ошибка загрузки');});
test('camera and render cover portrait without distortion',()=>{assert.deepEqual(coverSize(390,844,1280,720),{width:1501,height:844});assert.deepEqual(coverSize(1440,900,1280,720),{width:1600,height:900});assert.throws(()=>coverSize(0,100,10,10));});
test('every camera track stops',()=>{let stops=0;stopStream({getTracks:()=>[{stop:()=>stops++},{stop:()=>stops++}]});stopStream(null);assert.equal(stops,2);});
