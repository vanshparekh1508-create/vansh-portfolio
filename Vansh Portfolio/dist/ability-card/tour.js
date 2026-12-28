const stats=[['150K+','Audience reached'],['50+','Edits'],['38+','Projects completed']]
const $=q=>document.querySelector(q)
const host=$('#scene'),tools=$('#insideTools'),img=$('#stills'),doc=$('#stats')
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
doc.innerHTML='<h1>Achievements</h1>'+stats.map(([n,t])=>'<p><b>'+n+'</b><br>'+t+'</p>').join('')
function controls(){return [...document.querySelectorAll('button')].filter(n=>n.getClientRects().length)}
addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(parent!==window)parent.postMessage('exit-tour',location.origin)
  else location.assign('../home')
 }
 if(e.key==='Tab'&&parent!==window){
  const a=controls()
  if(!a.length||document.activeElement===(e.shiftKey?a[0]:a.at(-1))){
   e.preventDefault();parent.postMessage('focus-close',location.origin)
  }
 }
})
addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==location.origin)return
 if(e.data==='first'||e.data==='last')controls().at(e.data==='first'?0:-1)?.focus()
})

function fallback(){
 document.body.classList.add('basic')
 host.querySelector('canvas')?.remove()
 const list=$('#places'),btn=$('#placesBtn')
 const toggle=on=>{list.hidden=!on;btn.setAttribute('aria-expanded',String(on))}
 list.replaceChildren();toggle(false)
 btn.onclick=()=>toggle(list.hidden)
 const views={"studio":"Studio overview","terrace":"Sunset terrace","view":"City lights","edit":"Workstations","screen":"Main display","timeline":"Editing timeline","grade":"Design monitor","desk":"Reverse workstation","pc":"Workstation PC","camera":"Mirrorless camera","lamp":"Arc lamp","sofa":"Terrace sofa","east":"Hillside view","gear":"Camera console","photos":"Photo wall","projects":"Project frames","wall":"Achievements"}
 function show(id){
  $('#location').textContent=views[id]
  doc.hidden=id!=='wall'
  img.style.backgroundImage='url("views/'+id+'.jpg")'
  img.style.backgroundSize=id==='studio'?'cover':'contain'
 }
 for(const [id,title] of Object.entries(views)){
  const b=document.createElement('button')
  b.textContent=title;b.dataset.place=id
  b.onclick=()=>{show(id);toggle(false);btn.focus({preventScroll:true})}
  list.append(b)
 }
 show('studio');img.hidden=false;tools.hidden=false
 host.focus({preventScroll:true})
}

async function init(){
 try{
  const [{build},{walking}]=await Promise.all([import('./world.js'),import('./roam.js')])
  const office=await build(host,stats)
  const walk=walking(office,reduce)
  walk.begin();walk.update(0)
  const canvas=host.querySelector('canvas')
  canvas.hidden=false;img.hidden=true;tools.hidden=false;doc.hidden=false
  let last=performance.now(),raf
  function tick(now){
   if(!document.hidden)walk.update(Math.min(.1,(now-last)/1000))
   last=now
   raf=requestAnimationFrame(tick)
  }
  raf=requestAnimationFrame(tick)
  addEventListener('resize',office.resize)
  canvas.addEventListener('webglcontextlost',()=>{
   cancelAnimationFrame(raf);removeEventListener('resize',office.resize)
   walk.end();fallback()
  },{once:true})
 }catch(error){console.warn('Using office stills',error);fallback()}
}
init()
