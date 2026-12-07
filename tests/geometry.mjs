import {test} from 'node:test';
import assert from 'node:assert/strict';
import {homography,cssMatrix,valid} from '../src/iron_man_desk/web/geometry.js';
test('homography maps all four corners to a perspective quadrilateral',()=>{
  const points=[[.1,.2],[.9,.1],[.75,.85],[.2,.9]];
  const h=homography(points);
  [[0,0],[1,0],[1,1],[0,1]].forEach(([x,y],i)=>{
    const z=h[6]*x+h[7]*y+1;
    assert.ok(Math.abs((h[0]*x+h[1]*y+h[2])/z-points[i][0])<1e-10);
    assert.ok(Math.abs((h[3]*x+h[4]*y+h[5])/z-points[i][1])<1e-10);
  });
});
test('CSS transform preserves corner mapping on non-square screens',()=>{
  const points=[[.12,.1],[.85,.15],[.95,.8],[.1,.9]],w=1920,h=1080;
  const m=cssMatrix(points,w,h).slice(9,-1).split(',').map(Number);
  [[0,0],[w,0],[w,h],[0,h]].forEach(([x,y],i)=>{
    const z=m[3]*x+m[7]*y+m[15];
    assert.ok(Math.abs((m[0]*x+m[4]*y+m[12])/z-points[i][0]*w)<1e-7);
    assert.ok(Math.abs((m[1]*x+m[5]*y+m[13])/z-points[i][1]*h)<1e-7);
  });
});
test('collapsed, crossed, and out-of-bounds surfaces are rejected',()=>{
  assert.equal(valid([[0,0],[1,0],[1,1],[0,1]]),true);
  assert.equal(valid([[0,0],[1,1],[1,0],[0,1]]),false);
  assert.equal(valid([[-.1,0],[1,0],[1,1],[0,1]]),false);
  assert.throws(()=>homography([[0,0],[0,0],[0,0],[0,0]]));
});
