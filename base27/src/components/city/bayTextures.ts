import * as T from 'three';
export function markerMap(){
  const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1200,440):document.createElement('canvas');
  canvas.width=1200;canvas.height=440;
  const g=canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if(!g)throw Error("No marker canvas");
  g.fillStyle='#0d2128';g.fillRect(0,0,1200,440);
  g.strokeStyle='#d6ae76';g.lineCap='round';g.lineWidth=14;
  // Anchor and bent turn arrow.
  g.beginPath();g.arc(999,122,34,0,Math.PI*2);g.moveTo(999,156);g.lineTo(999,333);
  g.moveTo(935,193);g.lineTo(1063,193);g.moveTo(879,251);g.quadraticCurveTo(999,412,1119,251);
  g.moveTo(879,289);g.lineTo(879,250);g.lineTo(917,253);g.moveTo(1081,253);g.lineTo(1119,250);g.lineTo(1119,289);g.stroke();
  g.beginPath();g.moveTo(227,293);g.lineTo(227,234);g.quadraticCurveTo(227,189,181,189);g.lineTo(71,189);
  g.moveTo(127,133);g.lineTo(71,189);g.lineTo(127,245);g.stroke();
  g.fillStyle='#fff0ca';g.font='bold 198px "Noto Sans Arabic", "Geeza Pro", Arial, sans-serif';
  g.direction='rtl';g.textAlign='center';g.fillText('الميناء',551,248,514);
  g.direction='ltr';g.fillStyle='#ddb783';g.font='500 46px Arial,sans-serif';g.fillText('P  O  R  T',555,351);
  const texture=new T.CanvasTexture(canvas as any);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  texture.userData.panel="@marker";return texture;
}
export function deckMap(){
  const make=(w:number,h:number)=>{
    const c=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');
    c.width=w;c.height=h;return c;
  };
  const map=make(1024,768),c=map.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null;
  if(!c)throw Error("No stone canvas");
  let seed=9983;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  // Reuse the same fine aggregate stamp for the grain and the stone's
  // larger mineral patches, sampling a different area for each slab.
  const stamp=make(160,128),ink=stamp.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
  const speckle=ink.createImageData(160,128);
  for(let i=0;i<speckle.data.length;i+=4){
    const gr=rand(),v=gr<.58?21:255;
    speckle.data[i]=speckle.data[i+1]=speckle.data[i+2]=v;
    speckle.data[i+3]=gr<.02?98:rand()*32;
  }
  ink.putImageData(speckle,0,0);
  c.fillStyle='#4e453b';c.fillRect(0,0,1024,768);
  const limestone=['#baae9c','#b6ab9b','#c0b09c','#b8a991','#baad9a','#b5a694','#b0a596'];
  for(let row=0;row<12;row++){
    const y=row*64;
    for(let x=208-(row%2)*76;x<816;x+=152){
      const left=Math.max(x,208),w=Math.min(816,x+152)-left-1.5;
      c.fillStyle=limestone[Math.floor(rand()*limestone.length)];
      c.fillRect(left+1,y+1,w,62.5);
      c.globalAlpha=.55;c.drawImage(stamp,rand()*120,rand()*92,24,11,left+1,y+1,w,62);
      c.globalAlpha=.81;c.drawImage(stamp,rand()*8,rand()*64,w,63,left+1,y+1,w,62);
      c.globalAlpha=1;
      c.fillStyle='#ffedc794';c.fillRect(left+1,y+1,w,1.3);c.fillRect(left+1,y+1,1,62);
      c.fillStyle='#37291d4a';c.fillRect(left+w,y+1,1,62);c.fillRect(left+1,y+62,w,1.5);
    }
  }
  for(let s=0;s<2;s++){
    c.save();if(s){c.translate(1024,0);c.scale(-1,1)}
    // Recessed drain between the linear luminaires and the walking lane.
    c.fillStyle='#625e54';c.fillRect(195,0,13,768);
    c.fillStyle='#292624';
    for(let j=0;j<192;j++)c.fillRect(197,j*4,8,2.2);
    c.fillStyle='#c89654';c.fillRect(206,0,1.5,768);
    c.fillStyle='#281e18';c.fillRect(0,0,173,768);
    const wood=['#9f653e','#985e39','#ab7149','#a56742','#af7755','#915638'];
    for(let j=0;j<32;j++){
      const y=j*24;
      c.fillStyle=wood[Math.floor(rand()*wood.length)];c.fillRect(0,y+1,173,22.7);
      c.drawImage(stamp,rand()*124,rand()*96,24,23,0,y+1,173,22.5);
      c.fillStyle='#ffe2b25c';c.fillRect(0,y+1,173,1);
      c.fillStyle='#170b0470';c.fillRect(0,y+22,173,1.5);
      for(const x of [12,159])for(const dy of [6,17]){
        c.fillStyle='#351e13';c.fillRect(x,y+dy,2.5,2.5);
        c.fillStyle='#bfaa8a';c.fillRect(x+.4,y+dy,1.5,1.4);
      }
    }
    const shade=c.createLinearGradient(0,0,262,0);
    for(const [t,col] of [[0,'#1e1813ad'],[.15,'#38291e17'],[.51,'#32221600'],[.665,'#2a191467'],[.77,'#33281f55'],[1,'#32221600']] as const)shade.addColorStop(t,col);
    c.fillStyle=shade;c.fillRect(0,0,262,768);c.restore();
  }
  const tex=new T.CanvasTexture(map as any);
  tex.wrapT=T.RepeatWrapping;tex.repeat.y=8;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  tex.userData.panel="@deck";return tex;
}
export function palmMap(rnd=seeded()){
    // All the date palms share one cut-out leaf and bark atlas. The folded
    // leaves and curved trunk are opaque at render time, including their edges.
    const palmCanvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(1024,512):document.createElement('canvas');
    palmCanvas.width=1024;palmCanvas.height=512;
    const leaf=palmCanvas.getContext('2d') as CanvasRenderingContext2D|OffscreenCanvasRenderingContext2D;
    for(const sign of [-1,1]){
      for(let i=0;i<50;i++){
        const t=i/50,u=57+786*t+rnd()*5,length=42+135*Math.pow(Math.sin(Math.PI*t),.46);
        const v=length*(.8+.2*rnd())*(1-.58*t*t)*sign,dx=49+t*98+rnd()*26;
        leaf.beginPath();leaf.moveTo(u,180);leaf.quadraticCurveTo(u+dx*.27,180+v*.81,u+dx,180+v);
        leaf.quadraticCurveTo(u+dx*.404,180+v*.84,u+12,180);leaf.closePath();
        leaf.fillStyle=['#95af67','#b0bd79','#799955','#b1c984','#799954'][Math.floor(rnd()*5)];
        leaf.fill();
      }
    }
    leaf.beginPath();leaf.moveTo(0,171);leaf.lineTo(1024,180);leaf.lineTo(0,189);
    leaf.fillStyle='#e0c78e';leaf.fill();
    leaf.fillStyle='#5a4029';leaf.fillRect(0,372,1024,140);
    for(let row=0;row<24;row++)for(let i=-1;i<10;i++){
      const x=(i+row%2*.5)*102.4,y=372+row*6;
      leaf.beginPath();leaf.moveTo(x-49,y);leaf.lineTo(x,y-5.3);leaf.lineTo(x+49,y);leaf.lineTo(x,y+5.5);
      leaf.fillStyle=['#997657','#8d6847','#795237','#b68d63'][Math.floor(rnd()*4)];leaf.fill();
      leaf.fillStyle='#50351c88';leaf.fillRect(x-19,y+1,38,2);
    }
    const texture=new T.CanvasTexture(palmCanvas as any);
    texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    texture.userData.panel="@palm";return texture;
}
function seeded(){let seed=121;return ()=>{seed=seed*16807%2147483647;return seed/2147483647}}
