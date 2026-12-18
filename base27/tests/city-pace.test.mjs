import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fitRoad, fromRoad, toRoad, selectTrip, survey, restoreTrip, trip, portEntrance, quay, merge, START } from '../src/components/city/Blocks.ts';

for(const [w,h] of [[1440,900],[390,844],[768,1024],[844,390],[344,882]]){
  test(w+'×'+h+' · reversible physical scroll, pier and stadium landing',()=>{
    fitRoad(w,h);
    const point=s=>survey({s,x:s*Math.sin(38*Math.PI/180),z:-s*Math.cos(38*Math.PI/180),eye:1.79,yaw:0,pitch:.095},w,h);
    restoreTrip(START);
    const fork=fromRoad(260);
    for(const route of ['arena','port']){
      selectTrip(route);
      assert.equal(fromRoad(260),fork);
      let prior=-1;
      for(let s=START;s<=695;s+=.0625){
        const distance=fromRoad(s);
        assert(distance>prior);
        assert(Math.abs(s-toRoad(distance))<1e-8);
        prior=distance;
      }
      const ground=fromRoad(371);
      assert(Math.abs(fromRoad(merge)-ground-37)<.15);
      let prev=point(371);
      for(let d=.25;d<=44;d+=.25){
        const next=point(toRoad(ground+d));
        const step=Math.hypot(next.x-prev.x,next.z-prev.z,next.eye-prev.eye);
        assert(Math.abs(step-.25)<.012,'Towers stride '+step+' at '+d);
        prev=next;
      }
      if(route==='port'){
        assert(fromRoad(quay)-fromRoad(portEntrance)>55);
        point(portEntrance);assert.equal(trip,'port');
        point(259);assert.equal(trip,'arena');
      }
    }
  });
}
