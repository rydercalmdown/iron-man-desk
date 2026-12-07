// Map a unit square to four ordered points using a projective homography.
export function homography(points) {
  const source = [[0,0],[1,0],[1,1],[0,1]];
  const rows = [];
  source.forEach(([x,y],i) => {
    const [u,v] = points[i];
    rows.push([x,y,1,0,0,0,-u*x,-u*y,u]);
    rows.push([0,0,0,x,y,1,-v*x,-v*y,v]);
  });
  for(let col=0;col<8;col++) {
    let pivot=col;
    for(let row=col+1;row<8;row++) if(Math.abs(rows[row][col])>Math.abs(rows[pivot][col])) pivot=row;
    [rows[col],rows[pivot]]=[rows[pivot],rows[col]];
    const scale=rows[col][col];
    if(Math.abs(scale)<1e-10) throw Error('Invalid surface');
    rows[col]=rows[col].map(n=>n/scale);
    for(let row=0;row<8;row++) if(row!==col) {
      const factor=rows[row][col];
      rows[row]=rows[row].map((n,i)=>n-factor*rows[col][i]);
    }
  }
  return [...rows.map(row=>row[8]),1];
}
export function cssMatrix(points,width,height) {
  const [a,b,c,d,e,f,g,h]=homography(points);
  return `matrix3d(${a},${d*height/width},0,${g/width},${b*width/height},${e},0,${h/height},0,0,1,0,${c*width},${f*height},0,1)`;
}
export function valid(points) {
  return points.every((a,i)=>{
    const b=points[(i+1)%4],c=points[(i+2)%4];
    return a.every(n=>Number.isFinite(n)&&n>=0&&n<=1) && (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])>=0.002;
  });
}
