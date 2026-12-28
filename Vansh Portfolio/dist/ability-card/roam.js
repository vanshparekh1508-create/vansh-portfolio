const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const length=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z)
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
const $=s=>document.querySelector(s)
const neutral=()=>innerWidth<innerHeight?73:69
// Visibility graph over the corners of the inflated furniture footprints.
export function navigation(obstacles){
 const open=(x,z)=>x>=-5.05&&x<=8.16&&z>=-6.1&&z<=5.04&&!obstacles.some(([l,r,n,s])=>x>=l&&x<=r&&z>=n&&z<=s)
 function clear(a,b){
  const dx=b.x-a.x,dz=b.z-a.z
  for(const [l,r,n,s] of obstacles){
   if(Math.max(a.x,b.x)<l||Math.min(a.x,b.x)>r||Math.max(a.z,b.z)<n||Math.min(a.z,b.z)>s)continue
   if(!dx||!dz)return false
   const u=(l-a.x)/dx,v=(r-a.x)/dx,w=(n-a.z)/dz,t=(s-a.z)/dz
   if(Math.max(0,Math.min(u,v),Math.min(w,t))<=Math.min(1,Math.max(u,v),Math.max(w,t)))return false
  }
  return true
 }
 const nodes=[]
 for(let [l,r,n,s] of obstacles)for(let x of [l-.045,r+.045])for(let z of [n-.045,s+.045])if(open(x,z))nodes.push({x,z})
 function path(origin,p){
  const start={x:origin.x,z:origin.z}
  let end={x:clamp(p.x,-5.04,8.15),z:clamp(p.z,-6.09,5.03)}
  if(!open(end.x,end.z)){
   let best=Infinity
   for(let r=.04;r<2&&best===Infinity;r+=.04)for(let a=0;a<6.28;a+=.15){
    const x=p.x+r*Math.cos(a),z=p.z+r*Math.sin(a)
    if(open(x,z)&&length(start,{x,z})<best){best=length(start,{x,z});end={x,z}}
   }
  }
  const points=[start,...nodes,end],cost=points.map(()=>Infinity),seen=new Set(),previous=[]
  cost[0]=0
  while(true){
   let i=-1
   for(let j=0;j<points.length;j++)if(!seen.has(j)&&cost[j]<(cost[i]??Infinity))i=j
   if(i<0)return []
   if(i===points.length-1){
    let result=[]
    for(;i>0;i=previous[i])result.unshift(points[i])
    return result
   }
   seen.add(i)
   for(let j=1;j<points.length;j++){
    let d=cost[i]+length(points[i],points[j])
    if(!seen.has(j)&&d<cost[j]&&clear(points[i],points[j])){cost[j]=d;previous[j]=i}
   }
  }
 }
 return {path,open}
}
export function walking(tour,reduce){
 const {room,obstacles,stops,pick,drawView}=tour
 const {path,open}=navigation(obstacles)
 const host=$('#scene'),panel=$('#places'),pad=$('#pad'),stick=$('#stick'),hint=$('#help'),name=$('#location'),status=$('#object'),go=$('#placesBtn'),back=$('#back')
 const keys=new Set()
 let eye,active=false,move=null,prev=null,dirty=false,drag=null,joystick=null,mx=0,my=0,hints
 const locationName=t=>{name.textContent=t}
 const show=(p)=>{status.hidden=!p;status.textContent=p?(p.walk?'Walk here':p.title):'';host.style.cursor=p?'pointer':'grab'}
 function resetInputs(){keys.clear();drag=null;joystick=null;mx=my=0;stick.style.transform='none'}
 function cancel(reset=true){
  move=null;prev=null;back.hidden=true;hint.hidden=true;show(null)
  if(reset)eye.fov=neutral()
  locationName('Skyline studio');dirty=true
 }
 function menu(on){
  panel.hidden=!on;go.setAttribute('aria-expanded',String(on))
  hint.hidden=true;show(null);resetInputs()
 }
 function navigate(p,returning=false){
  menu(false)
  const steps=path(eye,p)
  if(!steps.length)return
  const from={...eye}
  prev=p.walk||returning?null:(prev||from)
  back.hidden=!prev
  const distance=steps.reduce((sum,q,i)=>sum+length(q,steps[i-1]||eye),0)
  const end=steps.at(-1)
  const aspect=innerWidth/innerHeight
  const focal=p.fov||neutral()
  const fov=p.walk?neutral():returning?focal:p.id==='studio'?(aspect<1?70:59):Math.min(91,2*Math.atan(Math.tan(focal*Math.PI/360)*Math.min(1.95,Math.max(1,1.05/aspect)))*180/Math.PI)
  const yaw=p.walk?eye.yaw:returning?p.yaw:Math.atan2(end.x-p.tx,end.z-p.tz)
  const pitch=p.walk?eye.pitch:returning?p.pitch:Math.atan2(p.ty-eye.y,Math.max(.05,Math.hypot(p.tx-end.x,p.tz-end.z)))
  move={steps,distance,from,elapsed:0,duration:reduce?0:clamp(.58+distance/5.1,.55,2.8),yaw:angle(yaw-eye.yaw),pitch,fov}
  locationName(p.title||'Studio')
  dirty=true
 }
 const toStop=id=>navigate(stops.get(id))
 const links=["studio","terrace","view","edit","screen","timeline","grade","desk","pc","camera","lamp","sofa","east","gear","photos","projects","wall"]
 for(const id of links){
  const p=stops.get(id)
  const b=document.createElement('button');b.textContent=p.title;b.dataset.place=id;b.onclick=()=>{toStop(id);host.focus({preventScroll:true})};panel.append(b)
 }
 go.onclick=()=>menu(panel.hidden)
 back.onclick=()=>{if(prev)navigate(prev,true)}
 const info=$('#helpBtn')
 function help(){
  clearTimeout(hints);hint.hidden=false;hints=setTimeout(()=>hint.hidden=true,7600)
 }
 info.onclick=()=>{if(!hint.hidden)hint.hidden=true;else{menu(false);help()}}
 function begin(){
  active=true;eye=tour.initial();move=prev=null;back.hidden=true;dirty=true
  menu(false);help();host.focus({preventScroll:true});locationName('Skyline studio')
 }
 function end(){
  active=false;resetInputs();menu(false);hint.hidden=true;back.hidden=true;host.style.cursor=''
 }
 function walk(dx,dz){
  let steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.065))
  for(let i=0;i<steps;i++){
   if(open(eye.x+dx/steps,eye.z))eye.x+=dx/steps
   if(open(eye.x,eye.z+dz/steps))eye.z+=dz/steps
  }
 }
 function update(dt){
  if(!active)return
  if(move){
   const m=move
   m.elapsed+=dt
   const t=m.duration?Math.min(1,m.elapsed/m.duration):1,f=t*t*(3-2*t)
   let d=m.distance*f,from=m.from
   for(const next of m.steps){
    const len=length(next,from)
    if(d<=len||next===m.steps.at(-1)){
     const q=len?Math.min(1,d/len):1
     eye.x=from.x+(next.x-from.x)*q;eye.z=from.z+(next.z-from.z)*q;break
    }
    d-=len;from=next
   }
   eye.yaw=m.from.yaw+m.yaw*f;eye.pitch=m.from.pitch+(m.pitch-m.from.pitch)*f;eye.fov=m.from.fov+(m.fov-m.from.fov)*f
   if(t>=1)move=null
   dirty=true
  }
  if(keys.size||mx||my){
   const held=(...codes)=>codes.some(c=>keys.has(c))?1:0
   let dx=mx+held('KeyD')-held('KeyA'),dz=my+held('KeyS','ArrowDown')-held('KeyW','ArrowUp')
   const step=Math.min(.095,dt)*((held('ShiftLeft','ShiftRight')?4.6:2.88)/Math.max(1,Math.hypot(dx,dz)))
   eye.yaw+=Math.min(.09,dt)*1.85*(held('ArrowLeft')-held('ArrowRight'))
   eye.pitch=clamp(eye.pitch+Math.min(.09,dt)*1.45*(held('KeyR')-held('KeyF')),-1.47,1.43)
   const s=Math.sin(eye.yaw),c=Math.cos(eye.yaw)
   walk(step*(c*dx+s*dz),step*(c*dz-s*dx))
   dirty=true
  }
  if(dirty||room.userData.refresh){drawView(eye);dirty=false;room.userData.refresh=false}
 }
 host.addEventListener('pointerdown',e=>{
  if(!active||drag||e.button!==0)return
  if(!panel.hidden){menu(false);return}
  host.focus({preventScroll:true});host.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,yaw:eye.yaw,pitch:eye.pitch,held:false}
 })
 host.addEventListener('pointermove',e=>{
  if(!active)return
  if(!drag){
   if(!move&&panel.hidden&&e.pointerType==='mouse')show(pick(e.clientX,e.clientY))
   return
  }
  if(drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.held&&Math.hypot(dx,dy)<5)return
  if(!drag.held){cancel(false);drag.held=true}
  const gain=Math.max(.0029,2.35/innerWidth)
  eye.yaw=drag.yaw+dx*gain
  eye.pitch=clamp(drag.pitch+dy*gain,-1.47,1.43)
  host.style.cursor='grabbing';dirty=true
 })
 host.addEventListener('pointerup',e=>{
  if(!active||!drag||drag.id!==e.pointerId)return
  if(!drag.held){
   const hit=pick(e.clientX,e.clientY)
   if(hit)navigate(hit)
   else cancel()
  }
  drag=null;host.style.cursor='grab'
 })
 host.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)drag=null})
 host.addEventListener('wheel',e=>{
  if(!active||!panel.hidden)return
  e.preventDefault();move=null
  eye.fov=clamp(eye.fov+e.deltaY*.032,18,94);dirty=true
 },{passive:false})
 function joystickMove(e){
  if(joystick!==e.pointerId)return
  const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  const size=Math.max(r.width*.31,Math.hypot(x,y))
  mx=x/size;my=y/size
  stick.style.transform='translate('+mx*30+'px,'+my*30+'px)'
 }
 pad.onpointerdown=e=>{
  if(!active)return
  cancel();joystick=e.pointerId;pad.setPointerCapture(joystick);joystickMove(e)
 }
 pad.onpointermove=joystickMove
 pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=e=>{if(joystick===e.pointerId){mx=my=0;joystick=null;stick.style.transform='none'}}
 addEventListener('keydown',e=>{
  if(!active)return
  if(e.key==='Escape'&&(!panel.hidden||prev)){
   e.stopImmediatePropagation();e.preventDefault()
   if(!panel.hidden)menu(false);else back.click()
  }
  if(!panel.hidden||e.ctrlKey||e.altKey||e.metaKey)return
  if(['KeyW','KeyS','KeyA','KeyD','KeyF','KeyR','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'].includes(e.code)){
   e.preventDefault();if(!keys.has(e.code)){cancel();keys.add(e.code)}
  }else if(e.code==='KeyE'){
   const p=pick(innerWidth/2,innerHeight/2);if(p)navigate(p)
  }else if(e.code==='Home'){e.preventDefault();toStop('studio')}
 },true)
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',resetInputs)
 addEventListener('resize',()=>{if(active){cancel();eye.fov=neutral()}})
 return {begin,end,update}
}

