
import {useEffect, useRef, type RefObject} from 'react';
import {getProjectImageMetadata,PROJECT_HERO_IMAGE_SIZES} from '@/lib/projectImages';

const sizes=PROJECT_HERO_IMAGE_SIZES;
const small=new Set<string>(["/kayan/services.webp","/kayan/services-mobile.webp","/kayan/hero.webp","/kayan/hero-mobile.webp","/kayan/fleet.webp","/kayan/fleet-mobile.webp","/kayan/coverage.webp","/kayan/coverage-mobile.webp"]);
export const smallPreview=(url:string)=> small.has(url)?url.replace('/kayan/','/kayan/thumbs/'):url;

function permit(){
 const device=navigator as Navigator & {connection?:{saveData?:boolean,effectiveType?:string},deviceMemory?:number};
 if(document.hidden || device.connection?.saveData || /2g/.test(device.connection?.effectiveType||''))return 0;
 return device.connection?.effectiveType==='3g'||(device.deviceMemory??8)<=4||navigator.hardwareConcurrency<=4?1:2;
}
function prepare(url:string, priority:'low'|'high'){
 const bitmap=new Image();
 bitmap.decoding='async';
 bitmap.fetchPriority=priority;
 const responsive=getProjectImageMetadata(url)?.srcSet;
 if(responsive){bitmap.sizes=sizes;bitmap.srcset=responsive}
 bitmap.src=url;
 return bitmap;
}
// These speculative Images are never attached to a document. In Blink the
// responsive source registers a viewport listener even after the cache drops
// its reference. Remove src before srcset to avoid fetching the fallback.
function releaseImage(image: HTMLImageElement) {
 image.removeAttribute('src');
 image.removeAttribute('srcset');
 image.removeAttribute('sizes');
}
function releaseIntent() {
 window.clearTimeout(release);
 if (intentImage) releaseImage(intentImage);
 intentImage=undefined;
}
// Keep one decoded candidate until the opening sequence has handed it to the gallery.
let intentImage: HTMLImageElement | undefined;
let release = 0;
export function prepareGallery(url:string) {
 if (!intentImage || intentImage.getAttribute('src') !== url) {
   releaseIntent();
   intentImage=prepare(url,'high');
   void intentImage.decode?.().catch(()=>{});
 }
 window.clearTimeout(release);
 release=window.setTimeout(releaseIntent,3200);
}
function evict(cache: Map<string,HTMLImageElement>, key: string) {
 const image=cache.get(key);
 if (image) releaseImage(image);
 cache.delete(key);
}
type Root=RefObject<HTMLElement|null>;

// Delay speculative requests until the selected photo has loaded, then decode
// one neighbor at a time. This avoids racing the main image and rapid swipes.
export function useNearbySlides(root:Root, screens:{image:string}[], at:number, hash:string, error:boolean){
 const n=screens.length, active=screens[at]?.image;
 const next=screens[(at+1)%n]?.image, previous=screens[(at+n-1)%n]?.image;
 const warm=useRef(new Map<string,HTMLImageElement>());
 useEffect(()=>{
  const cache=warm.current;
  return ()=>{ for(const key of cache.keys())evict(cache,key); };
 },[]);
 const prior=useRef<string|undefined>(undefined);
 useEffect(()=>{
  const cache=warm.current;
  const was=prior.current;prior.current=active;
  const limit=permit();
  const img=root.current?.querySelector<HTMLImageElement>('.zoom img');
  if(!img || !limit || hash || error || n<2){for(const key of cache.keys())evict(cache,key);return}
  const list=Array.from(new Set(was===next?[previous,next]:[next,previous])).slice(0,limit);
  for(const key of cache.keys())if(!list.includes(key))evict(cache,key);
  let cancelled=false, timer=0;
  async function load(){
   for(const url of list){
    if(cancelled || !permit())return;
    if(!url || url===active || cache.has(url))continue;
    const picture=prepare(url,'low');
    cache.set(url,picture);
    try{await picture.decode?.()}catch{if(cache.get(url)===picture)evict(cache,url)}
    // Give the selected slide a paint before decoding the next neighbour.
    if(!cancelled && list.length>1 && url===list[0])
      await new Promise<void>(resolve=>{window.setTimeout(resolve,80)});
   }
  }
  function schedule(){
   if(cancelled)return;
   clearTimeout(timer);
   timer=window.setTimeout(load,110);
  }
  if(img.complete && img.naturalWidth)schedule();
  else img.addEventListener('load',schedule,{once:true});
  return ()=>{cancelled=true;clearTimeout(timer);img.removeEventListener('load',schedule)};
 },[root,active,previous,next,n,hash,error]);
}
