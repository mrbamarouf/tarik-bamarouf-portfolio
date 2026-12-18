const fs = require('node:fs');
const base = 'base27/src/components/city/';
const file=base+'engine3.ts';
let src=fs.readFileSync(file,'utf8');
// Limit adjustments to a moving viewport. Keep stills on the native budget.
// Never drop a navigation sample or introduce a second animation loop.
const range = /if\s*\(moving\s*&&\s*prepared\s*&&\s*elapsed\s*<\s*110\)\s*\{[\s\S]*?(?=lastFrame\s*=\s*now\s*;)/;
const ok=range.test(src) && ['width','scaleFactor','pressure','settle','wake','renderer','now','touch','limited','elapsed'].every(k=>src.match(new RegExp('\\b'+k+'\\b')));
if(!ok) {
 console.log('Motion source markers',src.split('\n').filter(line=>/scaleFactor|pressure|elapsed|clearTimeout|lastFrame|prepared|\bdpr\b|\bwidth\b|\bsettle\b/.test(line)).join(' | '));
 throw Error('Review engine pacing anchors');
}
// A high-density mobile screen already samples the image at the display
// DPR. Do not allocate a second multisample surface for the entire scene.
src=src.replace(/antialias:\s*true\b/,'antialias: !touch');
src=src.replace(range,`
    if (moving && prepared) {
      // Settle back to the full-size canvas once per gesture. Start heavy
      // phones at a smaller pixel budget, then react to several slow frames.
      const pixelsWanted=renderer.domElement.width*renderer.domElement.height;
      const heavy=pixelsWanted>(limited?1.25e6:touch?1.65e6:3.6e6);
      if(elapsed>0 && elapsed<165) {
        pressure=Math.max(0,Math.min(20,pressure+(elapsed>38?2.5:elapsed>21?1.35:-.55)));
      }
      // Keep native detail on fast devices. Hold the chosen level for
      // the rest of this gesture instead of resizing on every frame.
      const ceiling=pressure>=11?.78:pressure>=5?.89:heavy&&pressure>=2.7?.97:1;
      if(ceiling<scaleFactor){scaleFactor=ceiling;width=0}
      self.clearTimeout(settle);
      if(pressure>0 || scaleFactor<1){
        settle=self.setTimeout(()=>{
          pressure=0;
          if(scaleFactor<1){scaleFactor=1;width=0;wake()}
        },260);
      }
    }
    `);
// Locate already compiled objects from the current camera. Never hide parts
// on the initial pass through the material compiler.
src=src.replace('updateQuarters(p.s,night);','updateQuarters(p.s,night,lens,prepared);');
if(!src.includes('updateQuarters(p.s,night,lens,prepared);'))throw Error('No view');
src=src.replace(/(?:1[_.]?250[_.]?000|1\.25e6)\s*:\s*touch\s*\?\s*(?:1[_.]?900[_.]?000|1\.9e6)\s*:\s*(?:4[_.]?200[_.]?000|4\.2e6)/,'1220000 : touch ? 1850000 : 3700000');
src=src.replace(/limited\s*\?\s*1024\s*:\s*touch\s*\?\s*1536\s*:\s*2048/,'limited ? 1024 : touch ? 1280 : 1792');
// Skip the mirrored street pass only when its surface is physically out
// of sight. Never reuse a stale image when the pavement re-enters the view.
src=src.replace(/stone\.update\(lens,\s*night,\s*moving\s*&&\s*pressure\s*>\s*4\);/, 'if (!(p as any).inGallery && !(p.s>264 && p.s<289 && p.eye<4.95 && Math.cos(p.yaw-.663225115)<.63 && Math.sin(p.yaw-.663225115)<-.8)) stone.update(lens, night, moving);');
src=src.replace(/Math\.abs\(shadowAt\s*-\s*p\.s\)\s*>\s*7\b/, 'Math.abs(shadowAt-p.s) > (moving && pressure>4 ? 10 : 7)');
src=src.replace(/limited\s*\?\s*[\d._eE+]{1,14}\s*:\s*touch\s*\?\s*[\d._eE+]{1,14}\s*:\s*3_?840\s*\*\s*2_?160/,'limited ? 3100000 : touch ? 5400000 : 3840 * 2160');
src=src.replace(/renderer\.setDrawingBufferSize\(w,\s*h,\s*([^;]+)\);/, (_,arg)=>'renderer.setDrawingBufferSize(w,h,Math.max(('+arg+'), touch && scaleFactor===1 && w*h<680000 ? 1.275 : 0.85));');
console.log('Still budget',src.includes('5400000'),src.includes('1.275'),src.includes('1850000'));
if(!src.includes('5400000')){
 console.log('Native canvas',src.split('\n').filter(s=>/2160|3_600|3600|36e5|3\.6e|const pixels/.test(s)).join(' ').slice(0,310));
 throw Error("Check resolution patch");
}
fs.writeFileSync(file,src);
console.log('Motion ready',src.includes('stone.update(lens, night, moving);'),src.includes('touch ? 1280'),src.includes('antialias: !touch'));
