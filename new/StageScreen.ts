// Painted once into the texture of an LED panel. Works on the render thread
// and in the OffscreenCanvas worker, without font files or DOM dependencies.
export function drawScreen(c: any, w: number, h: number, logo: boolean) {
  c.save();
  c.scale(w / 1536, h / 640);
  const gradient = (x:number,y:number,x2:number,y2:number, stops: [number,string][]) => {
    const g=c.createLinearGradient(x,y,x2,y2);
    for (const [at,color] of stops) g.addColorStop(at,color);
    return g;
  };
  function glow(x:number,y:number,rx:number,ry:number,color:string) {
    c.save();
    c.translate(x,y);
    c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);
    g.addColorStop(1,"rgba(0,12,34,0)");
    c.fillStyle=g;
    c.fillRect(-1,-1,2,2);
    c.restore();
  }
  c.fillStyle=gradient(0,0,0,640,[[0,"#100929"],[.4,"#1c1344"],[.81,"#140934"],[1,"#150935"]]);
  c.fillRect(0,0,1536,640);
  c.globalCompositeOperation="lighter";
  glow(82,122,630,270,"#660948");
  glow(1465,453,710,380,"#02237a");
  glow(733,600,450,116,"#481476");
  glow(1272,305,286,146,"#073999");
  glow(323,407,218,102,"#8d1246");
  // Two fans of closely spaced filaments pass over one another. Varying the
  // Bézier control points produces the caustic bright lines at their folds.
  type Curve = [number,number,number,number,number,number,number,number,number,number,number,number,number];
  function line(a:Curve,b:Curve,k:number){
    const p=(i:number)=>a[i]!+(b[i]!-a[i]!)*k;
    c.beginPath();
    c.moveTo(-15,p(0));
    c.bezierCurveTo(p(1),p(2),p(3),p(4),p(5),p(6));
    c.bezierCurveTo(p(7),p(8),p(9),p(10),p(11),p(12));
  }
  const cold: [number,string][]=[[0,"#a628fe"],[.13,"#c877ff"],[.35,"#6a16ea"],[.52,"#4d58ff"],[.66,"#136cff"],[.81,"#8bf7ff"],[.93,"#178aff"],[1,"#13b6ff"]];
  const warm: [number,string][]=[[0,"#f91985"],[.17,"#ff4cac"],[.225,"#ffd1ff"],[.37,"#da3bbe"],[.57,"#730fc4"],[.73,"#8e41eb"],[.85,"#bba8ff"],[1,"#833bfc"]];
  function ribbon(a:Curve,b:Curve,palette:[number,string][],gain:number,count=52) {
    c.strokeStyle=gradient(0,0,1536,0,palette);
    for (let i=0;i<count;i++){
      const t=i/(count-1),f=.5+.5*Math.cos(t*2*Math.PI);
      line(a,b,t);
      c.lineWidth=(i%9===0?1.73:.82);
      c.globalAlpha=gain*(.13+.2*f+.035*Math.sin(i*31));
      c.stroke();
      if(i%5===0){
        c.globalAlpha=.036*gain;
        c.lineWidth=14;
        c.stroke();
      }
    }
    for (const [width,alpha] of [[45,.029],[18,.066],[6,.13],[2.3,.68]]){
      c.lineWidth=width;
      c.globalAlpha=alpha*gain;
      line(a,b,0);
      c.stroke();
    }
  }
  if(logo) {
    ribbon([231,415,225,316,552,882,509,1230,482,1158,21,1550,53],
      [376,370,137,492,514,907,485,1288,456,1227,142,1550,156],cold,.22,18);
    ribbon([173,251,371,465,613,781,603,1145,591,1160,116,1550,130],
      [443,291,440,430,549,857,622,1176,677,1246,213,1550,91],cold,.89);
    ribbon([447,294,221,324,426,664,566,956,686,1410,521,1550,278],
      [545,278,243,382,413,658,562,936,713,1372,645,1550,470],warm,1.0);
    ribbon([267,321,596,654,392,980,592,1168,707,1377,248,1550,247],
      [489,331,488,569,384,934,570,1153,681,1404,314,1550,343],cold,.43,24);
  } else {
    c.save();
    c.translate(-665,0);
    c.scale(1.61,1);
    ribbon([90,344,35,561,568,888,359,1195,158,1291,19,1550,85],
      [127,300,342,514,457,915,382,1203,321,1305,103,1550,127],cold,.82,31);
    ribbon([628,380,305,498,541,944,381,1164,302,1372,267,1550,109],
      [437,418,344,567,558,841,484,1091,411,1191,297,1550,410],warm,.94,38);
    ribbon([423,321,577,649,617,904,503,1205,370,1314,115,1550,243],
      [453,421,642,664,674,952,468,1156,333,1317,320,1550,301],cold,.56,25);
    c.restore();
  }
  c.globalAlpha=1;
  c.globalCompositeOperation="source-over";
  if (logo) {
    glow(763,317,576,438,"#180e26");
    glow(763,355,404,327,"#100b24");
    c.save();
    c.translate(768,310);
    c.scale(1.024,1.024);
    function glyph(coords:number[],fill:any){
      c.fillStyle=fill;
      c.beginPath();
      c.moveTo(coords[0],coords[1]);
      for(let i=2;i<coords.length;i+=2)c.lineTo(coords[i],coords[i+1]);
      c.closePath();
      c.fill();
    }
    const silver=gradient(-226,-176,-38,31,[[0,"#b6cbd9"],[.18,"#f5f2e9"],[.42,"#c3d5dd"],[.63,"#fffbeb"],[1,"#949fad"]]);
    const cyan=gradient(-12,15,225,-178,[[0,"#1a82c2"],[.53,"#5ccefa"],[1,"#158fd9"]]);
    glyph([-229,-179,-54,-179,-54,-136,-171,-136,-171,-92,-72,-92,-72,-51,-171,-51,-171,-6,-54,-6,-54,37,-229,37],silver);
    glyph([-34,-179,36,-179,99,-106,160,-179,230,-179,135,-72,234,37,162,37,99,-37,34,37,-39,37,62,-73],cyan);
    function word(text:string,baseline:number,width:number,height:number,fill:any){
      c.save();
      c.font="bold 100px Arial, sans-serif";
      c.textAlign="center";
      c.textBaseline="alphabetic";
      const box=c.measureText(text);
      c.translate(0,baseline);
      c.scale(width/Math.max(1,box.width),height/(box.actualBoundingBoxAscent||72));
      c.fillStyle=fill;
      c.fillText(text,0,0);
      c.restore();
    }
    word("EVENTS",121,468,64,gradient(-210,58,204,120,[[0,"#5acefb"],[1,"#28abe6"]]));
    word("& EXHIBITIONS",179,468,39,"#f6efff");
    c.restore();
  }
  c.restore();
}
