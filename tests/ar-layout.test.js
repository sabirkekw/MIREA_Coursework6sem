import test from 'node:test';
import assert from 'node:assert/strict';
import {trackingRect,arLayout,TRACKING_WIDTH,TRACKING_HEIGHT} from '../src/ar-layout.js';

test('portrait and landscape video retain square pixels in the calibrated frame',()=>{
  for(const [w,h] of [[720,1280],[1280,720],[640,480],[1080,1920]]){
    const r=trackingRect(w,h);
    assert.ok(Math.abs(r.width/w-r.height/h)<1e-12);
    assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=TRACKING_WIDTH&&r.y+r.height<=TRACKING_HEIGHT);
  }
});

test('tracking image and displayed video align after viewport or camera rotation',()=>{
  for(const [w,h] of [[390,844],[844,390],[1440,900]]){
    for(const [vw,vh] of [[720,1280],[1280,720],[640,480]]){
      const {source,video,render}=arLayout(w,h,vw,vh);
      const sx=render.width/TRACKING_WIDTH,sy=render.height/TRACKING_HEIGHT;
      assert.ok(Math.abs(sx-sy)<1e-12,'projection must scale uniformly');
      // Check corners and an off-center marker location, not just the center.
      for(const [u,v] of [[0,0],[1,1],[.2,.7]]){
        const x=(source.x+u*source.width)*sx-render.width/2+w/2;
        const y=(source.y+v*source.height)*sy-render.height/2+h/2;
        assert.ok(Math.abs(x-((u-.5)*video.width+w/2))<.51);
        assert.ok(Math.abs(y-((v-.5)*video.height+h/2))<.51);
      }
    }
  }
});

test('tracking layout rejects missing camera dimensions',()=>{
  assert.throws(()=>trackingRect(0,720),RangeError);
  assert.throws(()=>trackingRect(720,0),RangeError);
});
