import { useEffect, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, MessageCircle, X } from "lucide-react";
import { useLanguage } from "@/lib/language";
import { getWhatsappHref, WHATSAPP_NUMBER, CONTACT_EMAIL, emailHref, INSTAGRAM_URL, TIKTOK_URL } from "@/lib/contact";
import { InstagramIcon, TikTokIcon } from "@/components/icons/SocialIcons";
import studioLogo from "@/assets/city-marks/bamarouf-studio.webp";
import { Identity } from "./Identity";
import { services } from "./houseServices";
import { roomLabels, type HouseRoom } from "./houseRoute";

export function HouseContent({room,close,next}:{room:HouseRoom;close:()=>void;next:(room:HouseRoom)=>void}) {
  const {language,isArabic:ar}=useLanguage();
  const [selected,select]=useState(0);
  const steps=ar?["الفكرة","التخطيط","التصميم","الإطلاق"]:["Idea","Planning","Design","Launch"];
  const service=services[selected];
  const photo=room==="services"?service.id: ["idea","planning","design","launch"][selected];
  useEffect(()=>{
    if(room!=="process"&&room!=="services")return;
    const upcoming=(selected+1)%4;
    const img=new Image();
    img.fetchPriority="low";
    img.src="/walk/v3/"+(room==="services"?services[upcoming].id:["idea","planning","design","launch"][upcoming])+".webp";
  },[room,selected]);
  const message=ar?"السلام عليكم طارق، أرغب في طلب خدمة "+service[language][0]+".":"Hi Tarik, I’m interested in your "+service[language][0].toLowerCase()+" service.";
  return <article className="house-reader" data-room-content={room} dir={ar?"rtl":"ltr"} aria-label={roomLabels[room][ar?0:1]}>
    <header><small>{roomLabels[room][ar?0:1]}</small><button aria-label={ar?"إغلاق":"Close"} onClick={close}><X/></button></header>
    <div className="house-body" tabIndex={0}>
    {room==="about"?<>
      <h1>{ar?"أنا طارق بامعروف":"I’m Tarik Bamarouf"}</h1>
      <p>{ar?"أصمّم وأطوّر مواقع ومتاجر إلكترونية من جدّة. أبدأ بسماع حكاية مشروعك، وأترجمها إلى تجربة تحمل طابع علامتك في كل تفصيلة.":"I design and build websites and online stores in Jeddah. I start with your story and carry the character of your brand through every detail."}</p>
      <Identity/>
      <button className="house-action" onClick={()=>next("services")}>{ar?"اكتشف خدماتي":"Explore my services"}<ArrowUpRight/></button>
    </>:room==="contact"?<>
      <h1>{ar?"نبدأ مشروعك؟":"Let’s work together"}</h1>
      <a className="house-action" href={getWhatsappHref(language)} target="_blank" rel="noreferrer"><MessageCircle/>{ar?"تواصل عبر واتساب":"Chat on WhatsApp"}</a>
      <a className="house-email" href={emailHref} dir="ltr">{CONTACT_EMAIL}</a>
      <footer dir="ltr">
        <a href="https://bamaroufstudio.com" target="_blank" rel="noreferrer" aria-label="Bamarouf Studio"><img src={studioLogo} alt="Bamarouf Studio"/></a>
        <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram"><InstagramIcon width={27} height={27}/></a>
        <a href={TIKTOK_URL} target="_blank" rel="noreferrer" aria-label="TikTok"><TikTokIcon width={24} height={24}/></a>
      </footer>
    </>:<>
      <div className="house-exhibit">
        <img src={'/walk/v3/'+photo+'.webp'} alt="" decoding="async"/>
        <div className="house-exhibit-controls">
          <button aria-label={ar?"السابق":"Previous"} onClick={()=>select((selected+3)%4)}>{ar?<ChevronRight/>:<ChevronLeft/>}</button>
          <small dir="ltr">{String(selected+1).padStart(2,"0")} / 04</small>
          <button aria-label={ar?"التالي":"Next"} onClick={()=>select((selected+1)%4)}>{ar?<ChevronLeft/>:<ChevronRight/>}</button>
        </div>
      </div>
      <div className="house-exhibit-tabs" aria-label={ar?"اختر":"Select"}>{(room==="services"?services.map(v=>v[language][0]):steps).map((name,j)=><button key={j} onClick={()=>select(j)} aria-pressed={selected===j}>{name}</button>)}</div>
      {room==="services"?<><h2>{service[language][0]}</h2><p>{service[language][1]}</p><a className="house-action" href={"https://wa.me/"+WHATSAPP_NUMBER+"?text="+encodeURIComponent(message)} target="_blank" rel="noreferrer"><MessageCircle/>{ar?"اطلب الخدمة عبر واتساب":"Enquire on WhatsApp"}</a></>:<>
        <h2>{steps[selected]}</h2>
        <a className="house-plan" href="/walk/plan.webp" target="_blank" rel="noreferrer">{ar?"عرض المخطط":"View the blueprint"}<ArrowUpRight/></a>
      </>}
    </>}
    </div>
  </article>;
}
