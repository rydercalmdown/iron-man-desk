import {cssMatrix} from './geometry.js';
const surface=document.querySelector('#surface'),grid=document.querySelector('#grid'),offline=document.querySelector('#offline');
let config;
function render(){if(config){surface.style.transform=cssMatrix(config.corners,innerWidth,innerHeight);grid.hidden=!config.align;}}
async function poll(){
  try{const response=await fetch('/api/config');if(!response.ok)throw Error();config=await response.json();render();offline.hidden=true;}
  catch{offline.hidden=false;}
  setTimeout(poll,100);
}
addEventListener('resize',render);poll();
