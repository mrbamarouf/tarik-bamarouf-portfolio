import {writeFileSync} from 'node:fs'
const year = process.argv[2]
const {default:app} = await import('./base'+year+'/.vercel/output/functions/__server.func/index.mjs')
for (const [name,url] of year==="26" ? [['played','/2026?tb-intro=played'],['classic','/2026']] : [['city','/'],['arrival-played','/?tb-intro=played']]) {
 const response = await app.fetch(new Request('https://tarikbamarouf.com'+url),{waitUntil:()=>{}})
 const html = await response.text()
 if (response.status!==200) throw Error('Entry '+url+' HTTP '+response.status+' '+response.headers.get('location'))
 if(!html.includes(year==='26'?'home-hero__image':'unified-utilities'))throw Error('Incorrect page '+url)
 if(name==='played' && html.includes('class="intro-overlay"'))throw Error('Double intro detected')
 writeFileSync('.vercel/output/static/_'+name+'.html',html)
 console.log(name,html.length)
}
