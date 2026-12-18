// Vector pieces use Kayan's 490.747 × 493.4 master mark from the website header.
const markPieces = [
  "M.14 199.93V0h197.933L.14 199.93Z",
  "M.14 493.4V297.225L294.273 0h196.474L.14 493.4Z",
  "m198.073 493.4-98.707-99.792L.14 493.4h197.933Z",
  "M295.087 493.4h195.659L245.443 247.136l-97.637 97.756L295.087 493.4Z",
  "M0 493.26 247.488 247.136 99.931 493.33 0 493.26Z",
];
export function drawSign(c:any, w:number, h:number, key:string) {
  function shape(path:string, color:string) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  function mark(x:number, y:number, size:number, onDark:boolean) {
    c.save();
    c.translate(x,y);
    c.scale(size/493.4, size/493.4);
    markPieces.forEach((path,i)=>{
      const main = onDark ? "#f4eee0" : "#3d5537";
      const lower = onDark ? "#b0c39b" : "#1e321c";
      shape(path, i<2 ? main : lower);
    });
    c.restore();
  }
  // Use ink bounds for fitting. The text stays joined, including in a worker.
  function label(text:string, x:number, y:number, width:number, height:number, font:string, color:string, rtl=false) {
    c.save();
    c.direction=rtl?"rtl":"ltr";
    c.textAlign="center";
    c.textBaseline="alphabetic";
    c.font=font;
    const m=c.measureText(text);
    const left=m.actualBoundingBoxLeft ?? m.width/2;
    const right=m.actualBoundingBoxRight ?? m.width/2;
    const a=m.actualBoundingBoxAscent ?? 140;
    const b=m.actualBoundingBoxDescent ?? 32;
    const factor=Math.min(width/Math.max(1,left+right),height/Math.max(1,a+b));
    c.translate(x,y);
    c.scale(factor,factor);
    c.fillStyle=color;
    c.fillText(text,(left-right)/2,(a-b)/2);
    c.restore();
  }
  c.save();
  c.clearRect(0,0,w,h);
  if (key==="kayan") {
    c.scale(w/1024,h/256);
    mark(14,15,226,true);
    label("كيان طويق",649,129,715,192,'bold 180px "Noto Sans Arabic", "Geeza Pro", Arial, sans-serif',"#ffe5b8",true);
  } else if (key==="k") {
    c.scale(w/256,h/256);
    mark(6,6,244,false);
  } else if (key.startsWith("bay")) {
    c.scale(w/256,h/256);
    label(key.slice(3).padStart(2,"0"),128,128,229,186,"bold 180px Arial, sans-serif","#fff4df");
  } else if (key==="livery") {
    c.scale(w/1024,h/460);
    c.fillStyle="#f6f7f7";
    c.fillRect(0,0,1024,460);
    mark(280,112,157,false);
    label("KAYAN TUWAIQ",358,284,158,20,"bold 160px Arial, sans-serif","#263924");
    shape("M630 447 L1011 38 L1011 71 L660 447Z","#375133");
    shape("M676 447 L1011 88 L1011 447Z","#3e5838");
    shape("M817 447 L967 285 L1011 334 L1011 447Z","#1f351d");
    shape("M374 432 H564 L660 330 L664 333 L566 437 H374Z","#465c3c");
  } else {
    label(key, w/2, h/2, w*.92, h*.78, 'bold 164px Arial, sans-serif', '#ffe5b8', /[\u0600-\u06ff]/.test(key));
  }
  c.restore();
}
