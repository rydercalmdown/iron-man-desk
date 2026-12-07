import {valid} from './geometry.js';
const svg=document.querySelector('#editor'),message=document.querySelector('#message'),align=document.querySelector('#align');
const ns='http://www.w3.org/2000/svg';let config,drag,saving=false,dirty=false,timer;
function render(){
  document.querySelector('#quad').setAttribute('points',config.corners.map(p=>p.map((n,j)=>n*(j?562.5:1000)).join(',')).join(' '));
  align.checked=config.align;
  document.querySelectorAll('.handle').forEach((el,i)=>{el.setAttribute('cx',config.corners[i][0]*1000);el.setAttribute('cy',config.corners[i][1]*562.5);});
  document.querySelectorAll('.edge').forEach((el,i)=>{const a=config.corners[i],b=config.corners[(i+1)%4];['x1','y1','x2','y2'].forEach((key,j)=>el.setAttribute(key,[...a,...b][j]*(j%2?562.5:1000)));});
}
function changed(){message.textContent="Saving…";dirty=true;clearTimeout(timer);timer=setTimeout(save,60);}
async function save(){
  if(saving||!dirty)return;saving=true;dirty=false;const body=JSON.stringify(config);message.textContent='Saving…';
  try{const r=await fetch('/api/config',{method:'PUT',headers:{'Content-Type':'application/json'},body});if(!r.ok)throw Error();message.textContent=dirty?'Saving…':'Saved';}
  catch{dirty=true;message.textContent='Disconnected · retrying';}
  finally{saving=false;if(dirty)timer=setTimeout(save,500);}
}
function point(e){const r=svg.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];}
function start(e,indices){if(e.button!==0)return;e.preventDefault();drag={indices,at:point(e),corners:structuredClone(config.corners)};svg.setPointerCapture(e.pointerId);}
svg.addEventListener('pointermove',e=>{if(!drag)return;const p=point(e),dx=p[0]-drag.at[0],dy=p[1]-drag.at[1];const next=drag.corners.map((c,i)=>drag.indices.includes(i)?[c[0]+dx,c[1]+dy]:[...c]);if(valid(next)){config.corners=next;render();changed();}});
for(const event of ['pointerup','pointercancel','lostpointercapture'])svg.addEventListener(event,()=>{drag=null;});
align.addEventListener('change',()=>{config.align=align.checked;changed();});
document.querySelector('#reset').addEventListener('click',()=>{config.corners=[[.05,.05],[.95,.05],[.95,.95],[.05,.95]];render();changed();});
async function init(){try{
  const r=await fetch('/api/config');if(!r.ok)throw Error();config=await r.json();
  for(let i=0;i<4;i++){
    const edge=document.createElementNS(ns,'line');edge.classList.add('edge');edge.addEventListener('pointerdown',e=>start(e,[i,(i+1)%4]));document.querySelector('#edges').append(edge);
    const handle=document.createElementNS(ns,'circle');handle.classList.add('handle');handle.setAttribute('r',7);handle.setAttribute('tabindex','0');handle.setAttribute('role','button');handle.setAttribute('aria-label',`Corner ${i+1}`);handle.addEventListener('pointerdown',e=>start(e,[i]));
    handle.addEventListener('keydown',e=>{const delta={ArrowLeft:[-.002,0],ArrowRight:[.002,0],ArrowUp:[0,-.002],ArrowDown:[0,.002]}[e.key];if(!delta)return;e.preventDefault();const next=structuredClone(config.corners);next[i]=next[i].map((v,j)=>v+delta[j]);if(valid(next)){config.corners=next;render();changed();}});
    document.querySelector('#handles').append(handle);
  }
  render();align.disabled=false;document.querySelector('#reset').disabled=false;message.textContent='Drag corners or edges.';
}catch{message.textContent='Disconnected · retrying';setTimeout(init,2000);}}
align.disabled=true;document.querySelector('#reset').disabled=true;
await init();if(config){align.disabled=false;document.querySelector('#reset').disabled=false;}
