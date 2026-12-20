// Budget submissions rather than dropping completed frames. Native scrolling
// can run at 90/120/144 Hz. Carry fractional periods across display ticks.
export function framePacing() {
  let dispatched = 0, last = -Infinity, due = 0, tick = 0, refresh = 1000 / 60;
  let misses = 0, healthy = 0, slow = false;
  let sample = false, lastMotion = -Infinity;
  return {
    get rate() { return slow ? 30 : 60; },
    allow(now:number, moving:boolean) {
      const dt=now-tick;
      tick=now;
      if (dt>=5 && dt<=18.5) refresh += (dt-refresh)*.18;
      const period=1000/(slow?30:60);
      // A stationary weather/refinement frame is not a walking deadline.
      // Allow the first new pose as soon as the previous submission clears.
      const restarting=moving && now-lastMotion>100;
      const idle=now-last>100 || restarting;
      if(moving) lastMotion=now;
      if (!idle && now + Math.min(refresh*.26,3.5)<due) return false;
      sample=moving&&!idle;
      dispatched=last=now;
      due=idle || now-due>period*.75 ? now+period : due+period;
      return true;
    },
    dispatch(now:number) { dispatched=now; },
    acknowledge(now:number, advanced:boolean) {
      if(!sample)return;
      sample=false;
      const elapsed=now-dispatched;
      // Include declined GPU fences. Never downgrade for a single GC pause
      // or an irregular input rate. Require a sustained recovery to switch up.
      if(!slow){
        misses=Math.max(0,misses+(!advanced||elapsed>17?3:-1));
        if(misses>=24){ slow=true; healthy=misses=0; }
      }else{
        healthy=advanced && elapsed<13 ? healthy+1 : Math.max(0,healthy-12);
        if(healthy>=90){ slow=false; healthy=0; }
      }
    },
  };
}
