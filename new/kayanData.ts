export function kayanStudy(language: string) {
  const ar = language === 'ar';
  const gallery = [
    ['hero','الواجهة الرئيسية','Home'],
    ['services','خدمات النقل','Transport services'],
    ['fleet','استكشاف الأسطول','Explore the fleet'],
    ['coverage','خريطة التغطية','Coverage map'],
    ['hero-mobile','الرئيسية على الجوال','Mobile home'],
    ['services-mobile','الخدمات على الجوال','Mobile services'],
    ['fleet-mobile','الأسطول على الجوال','Mobile fleet'],
    ['coverage-mobile','التغطية على الجوال','Mobile coverage']
  ].map(([file,arabic,english])=>({ image: '/kayan/'+file+'.webp', title:ar?arabic:english, caption:'' }));
  const industry = ar?'النقل والخدمات اللوجستية':'Transport & logistics';
  return {slug:'kayan-tuwaiq',name:ar?'كيان طويق':'Kayan Tuwaiq',image:gallery[0].image,
    url:'https://kayan-tuwaiq-4.vercel.app/'+(ar?'ar':'en'),category:industry,
    intro:ar?'صممت موقع كيان طويق ليختار العميل نوع النقل المناسب لشحنته، ويستكشف المركبات ومناطق التغطية قبل طلب الخدمة.':'I designed a bilingual experience for Kayan Tuwaiq that connects cargo needs to the right vehicle, service and coverage area.',
    details:{industry,services:ar?'تجربة المستخدم، تصميم الواجهات وتطوير الموقع بالعربية والإنجليزية':'UX, interface design and bilingual website development'},gallery};
}
