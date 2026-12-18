import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { createServer } from 'vite';
const server = await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true}});
after(()=>server.close());
const {weatherAt,lightningAt}=await server.ssrLoadModule('/src/components/city/seasonalWeather.ts');
test('all local dates are rain-only, including old winter review URLs',()=>{
  const allowed=new Set(['clear','clouds','rain','heavy-rain','storm']);
  let rainy=0,storms=0;
  for(let day=0;day<365;day++)for(let hour=0;hour<24;hour++){
    const time=new Date(Date.UTC(2027,0,1+day,hour));
    const month=time.getUTCMonth();
    const state=weatherAt(time,false);
    assert(allowed.has(state.kind)); assert(!('snow' in state)); assert(!('flakes' in state));
    for(const key of ['wet','rain','clouds','storm'])assert(state[key]>=0&&state[key]<=1);
    assert.deepEqual(state,weatherAt(time,false));
    if(state.rain>.1)rainy++;
    if(state.storm>.75)storms++;
    if(month===0||month===11)for(const prior of ['winter','snow'])assert.deepEqual(weatherAt(time,false,prior),state);
  }
  assert(rainy>1000&&storms>300);
});
test('rain wets the ground and dries naturally between daily periods',()=>{
  const start=Date.UTC(2027,6,1),steps=288;
  let rain, dry;
  for(let i=0;i<steps;i++){
    const state=weatherAt(new Date(start+i*300000),false);
    if(state.rain>.6)rain=state;
    else if(rain&&state.rain===0&&state.wet>.02&&state.wet<rain.wet)dry=state;
  }
  assert(rain&&dry);
  const storm=weatherAt(new Date(start),true,'storm');
  assert.equal(storm.storm,1);assert.equal(storm.rain,1);assert.equal(storm.wet,1);
  const flashes=[];let previous=0;
  for(let i=0;i<100000;i+=125){const pulse=lightningAt(start+i,1);if(pulse>0&&previous===0)flashes.push(start+i);previous=pulse;}
  assert(flashes.length>=5);
  for(let i=1;i<flashes.length;i++)assert(flashes[i]-flashes[i-1]>=15000&&flashes[i]-flashes[i-1]<=20000);
  assert.equal(lightningAt(start+2500,0),0);
});
