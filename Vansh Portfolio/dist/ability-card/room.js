import * as T from '../vendor/three/build/three.module.js'

// Room coordinates are measured from the centre of the floor, with the door to the south.
export function furnish({scene,camera,maps,tex,spot,grain,rand,stats}) {
 const room=new T.Group()
 scene.add(room)
 const stops=new Map(),obstacles=[]
 const PI=Math.PI,black=0x202328,edge=0x424347,brass=0x938578,walnut=0x673a22
 const cube=new T.BoxGeometry(),sheet=new T.PlaneGeometry(),tube=new T.CylinderGeometry(1,1,1,40)
 const materials=new Map()
 function surface(c){
  if(c.isMaterial)return c
  if(!materials.has(c))materials.set(c,new T.MeshPhongMaterial({color:c,specular:0x181716,shininess:32}))
  return materials.get(c)
 }
 const lit=(color,opt={})=>new T.MeshBasicMaterial({color,...opt})
 const panel=(map,opt={})=>lit(0xffffff,{map,...opt})
 const light=lit(0xffd197),screenBlack=lit(0x090b0e)
 const obj=(p,m,x,y,z)=>{p.add(m);m.position.set(x,y,z);return m}
 function mesh(parent,g,x,y,z,w,h,d,material){
  const m=obj(parent,new T.Mesh(g,surface(material)),x,y,z)
  m.scale.set(w,h,d)
  return m
 }
 const group=(p,x,y,z,rot=0)=>{let g=obj(p,new T.Group(),x,y,z);g.rotation.y=rot;return g}
 const box=(p,x,y,z,w,h,d,m)=>mesh(p,cube,x,y,z,w,h,d,m)
 const face=(p,x,y,z,w,h,m,rx=0)=>{let a=mesh(p,sheet,x,y,z,w,h,1,m);a.rotation.x=rx;return a}
 const cyl=(p,x,y,z,r,h,m,rx=0)=>{let a=mesh(p,tube,x,y,z,r,h,r,m);a.rotation.x=rx;return a}
 const disc=(p,x,y,z,r,h,m)=>cyl(p,x,y,z,r,h,m,PI/2)
 const shadowTex=tex(128,128,c=>spot(c,64,64,64,64,'#050201eb'))
 const shadowMat=panel(shadowTex,{transparent:true,depthWrite:false})
 const shadow=(p,x,y,z,w,d)=>face(p,x,y,z,w,d,shadowMat,-PI/2)

 const white=0xe1dcd7,stone=0x56494c,iron=0x121117,trim=0x292427
 const red=lit(0xff2612),hot=lit(0xffe7c7),timber=0x85584a
 room.add(new T.HemisphereLight(0xe3ddff,0xad6167,.62))
 const sun=obj(room,new T.DirectionalLight(0xffbea4,1.16),5,2,-6);sun.target=room
 const point=(x,y,z,color,power,d)=>obj(room,new T.PointLight(color,power,d,1.8),x,y,z)
 point(.45,.48,.02,0xff0802,26,7.5)
 point(2.65,.51,.12,0xff1004,17,6.7)
 point(-2.6,1.18,-2.94,0xff0b02,8.2,5.6)
 point(.85,1.56,1.42,0xbacaff,2.08,3.6)
 const glowMap=tex(128,128,c=>{spot(c,64,64,64,64,'#ff11003c');spot(c,64,64,37,37,'#ff070067');spot(c,64,64,13,13,'#ff907578')})
 const glowMat=new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
 function halo(p,x,y,z,w,h){let o=obj(p,new T.Sprite(glowMat),x,y,z);o.scale.set(w,h,1)}
 const tubeLine=(p,pts,r,c)=>obj(p,new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q))),32,r,8,false),surface(c)),0,0,0)
 function cushion(p,x,y,z,w,h,d,c,r=.045){
  const g=new T.BoxGeometry(w,h,d,8,6,8),pos=g.attributes.position
  const a=new T.Vector3(),b=new T.Vector3(),limit=new T.Vector3(w/2-r,h/2-r,d/2-r)
  for(let i=0;i<pos.count;i++){
   a.fromBufferAttribute(pos,i);b.copy(a).clampScalar(-99,99)
   b.clamp(limit.clone().negate(),limit)
   a.sub(b).normalize().multiplyScalar(r).add(b);pos.setXYZ(i,a.x,a.y,a.z)
  }
  g.computeVertexNormals()
  return obj(p,new T.Mesh(g,surface(c)),x,y,z)
 }
 const obstacle=(x,z,w,d,r=.18)=>obstacles.push([x-w/2-r,x+w/2+r,z-d/2-r,z+d/2+r])
 // Each stop has a viewpoint on the walkable side of its object.
 function stop(title,x,z,tx,ty,tz,fov=62,id=''){
  const point={title,x,z,tx,ty,tz,fov,id}
  if(id)stops.set(id,point)
  return point
 }
 function hit(item,point){item.userData.stop=point;return item}
 
 const cache={}
 function photo(name){
  if(cache[name])return cache[name]
  const t=new T.TextureLoader().load('../media/'+name+'.jpg',map=>{
   map.colorSpace=T.SRGBColorSpace
   map.anisotropy=4
   map.needsUpdate=true
   map.dispatchEvent({type:"photoReady"})
   room.userData.refresh=true
  })
  cache[name]=t
  return t
 }

 // A distant cylindrical projection keeps the horizon level across both open facades.
 const sky=maps.skyline
 sky.wrapS=T.MirroredRepeatWrapping
 const sphere=new T.SphereGeometry(228,144,80)
 const pos=sphere.attributes.position,uv=sphere.attributes.uv
 const colors=[]
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i)
  const u=1.83-2*uv.getX(i)
  const k=y<0?Math.max(.005,Math.min(1,(-y/228-.54)*-15)):Math.max(.46,Math.min(1,1.7-y/167))
  colors.push(k,k,k)
  uv.setXY(i,u,Math.max(.002,Math.min(.998,.535+Math.atan2(y,Math.hypot(x,z))*.91)))
 }
 sphere.setAttribute("color",new T.Float32BufferAttribute(colors,3))
 const horizon=obj(room,new T.Mesh(sphere,panel(sky,{side:T.BackSide,vertexColors:true,depthWrite:false,fog:false})),0,0,0)
 horizon.renderOrder=-3
 const entry=stop('Studio overview',-.51,4.34,-.28,1.03,-2,59,'studio')
 const terrace=stop('Sunset terrace',-.65,-3.37,2.8,1.24,-8.3,63,'terrace')
 const view=stop('City lights',2.55,-5.68,3.6,1,-11,49,'view')
 const railView=stop('Hillside view',7.77,2.14,12,1.16,1,56,'east')
 const decking=tex(2048,1536,(c,w,h)=>{
  c.fillStyle='#191418';c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=38)for(let x=-rand()*400;x<w;){
   let k=320+rand()*300
   c.fillStyle='hsl('+(8+rand()*12)+' 18% '+(21+rand()*9)+'%)';c.fillRect(x,y,k-2,36)
   for(let j=0;j<120;j++){c.fillStyle=j%2?'#ffe9c511':'#16080722';c.fillRect(x+rand()*k,y+rand()*36,rand()*159,.6+rand())}
   x+=k
  }
  spot(c,1100,650,985,890,'#ff150095');spot(c,420,160,540,600,'#e108076b')
  grain(c,w,h,12)
 })
 const plaster=new T.MeshPhongMaterial({color:0x69565a,map:maps.concrete,shininess:3})
 const floor=new T.MeshPhongMaterial({map:decking,specular:0x38212a,shininess:19})
 box(room,0,-.058,1.14,10.8,.115,8.74,floor)
 box(room,0,3.52,1.14,10.98,.24,8.83,0x302428)
 box(room,-5.42,1.74,1.15,.19,3.55,8.9,plaster)
 for(const s of [-1,1]){
  box(room,s*3.13,1.75,5.46,4.68,3.5,.18,plaster)
  box(room,s*.79,1.75,5.322,.053,3.5,.19,iron)
  box(room,s*3.13,.064,5.315,4.69,.111,.06,iron)
  box(room,s*3.13,3.32,5.31,4.69,.046,.085,iron)
 }
 box(room,0,3.48,5.35,11,.18,.31,iron)
 box(room,-5.296,.052,1.15,.055,.104,8.38,iron)
 const door=group(room,-.775,0,5.5)
 face(door,.775,1.7,-.055,1.54,3.4,lit(0x2a1e22,{side:T.DoubleSide}))
 box(door,1.38,1.49,-.12,.025,.56,.083,edge)
 hit(door,entry)
 for(const x of [-4.7,-2,1,4.6])for(const z of [-2.73,1.4,4.65]){
  cyl(room,x,3.39,z,.081,.023,iron);cyl(room,x,3.375,z,.05,.013,lit(0x825850))
 }
 // Dark, narrow sliding door tracks with fully open bays.
 for(const x of [-5.18,2.55,5.27]){
  const w=x===2.55?.37:.23
  box(room,x,1.74,-3.19,w,3.5,.32,plaster)
  for(const sign of [-1,1])box(room,x+sign*w/2,1.69,-3.13,.031,3.38,.16,iron)
  obstacle(x,-3.19,w,.32)
 }
 for(let z of [5.29,2.46]){
  box(room,5.28,1.75,z,.25,3.5,.33,plaster);obstacle(5.28,z,.25,.33)
 }
 for(let i=-1;i<=1;i++){
  for(let y of [.008,3.36]){
   box(room,0,y,-3.19+.052*i,10.7,.018,.034,edge)
   box(room,5.28+.052*i,y,1.12,.034,.018,8.62,edge)
  }
 }
 for(let x of [-1.32,3.9])box(room,x,3.271,-3.14,x<0?7.4:2.1,.17,.19,0x524249)
 box(room,5.27,3.28,1.1,.19,.15,8.52,0x524249)
 const tiles=tex(1024,1024,(c,w,h)=>{
  c.fillStyle='#76686c';c.fillRect(0,0,w,h);c.strokeStyle='#372f35';c.lineWidth=3
  for(let i=0;i<w;i+=256)for(let j=0;j<w;j+=256)c.strokeRect(i,j,256,256)
  grain(c,w,h,17)
 })
 tiles.wrapS=tiles.wrapT=T.RepeatWrapping
 const pave=(x,z,w,d)=>{
  const m=tiles.clone();m.repeat.set(w/3.8,d/3.8);m.needsUpdate=true
  box(room,x,-.102,z,w,.2,d,new T.MeshPhongMaterial({map:m,shininess:6}))
 }
 pave(1.55,-4.85,13.9,3.24);pave(6.95,1.11,3.10,8.68)
 const glass=lit(0x8c92bb,{side:T.DoubleSide,transparent:true,opacity:.07,depthWrite:false})
 function rail(x,z,length,rot,point){
  let g=group(room,x,0,z,rot)
  box(g,0,.552,0,length,1.086,.019,glass)
  box(g,0,1.11,0,length,.036,.051,0x897a77)
  box(g,0,1.128,0,length,.004,.048,lit(0xdda789))
  box(g,0,.032,0,length,.05,.07,edge)
  let n=Math.ceil(length/2.1)
  for(let i=0;i<=n;i++){
   box(g,i*length/n-length/2,.56,0,.012,1.063,.021,0x443943)
   box(g,i*length/n-length/2,.118,0,.04,.218,.055,edge)
  }
  hit(g,point)
 }
 rail(1.55,-6.38,13.8,0,view);rail(8.4,-.5,11.83,PI/2,railView)
 rail(-5.32,-4.8,3.24,PI/2,terrace);rail(6.9,5.37,3.12,0,railView)
 // Slatted outdoor furniture and fabric pads.
 function bench(x,z,w,rot,point){
  const b=group(room,x,0,z,rot)
  const sideways=Math.abs(rot)>.01
  obstacle(x,z,sideways?.89:w,sideways?w:.89)
  shadow(b,0,.007,0,w*1.8,1.8)
  for(let s of [-1,1]){
   box(b,s*(w/2-.07),.18,0,.095,.31,.8,timber)
   box(b,s*(w/2-.055),.6,.388,.06,.695,.065,timber).rotation.x=.18
  }
  for(let j=0;j<6;j++)box(b,0,.34+j*.105,.342+j*.019,w,.066,.046,timber)
  box(b,0,.28,0,w,.061,.91,timber)
  for(let i=0;i<(w>1.4?2:1);i++){
   let ww=w/(w>1.4?2:1),x=i*ww-w/2+ww/2
   cushion(b,x,.377,0,ww-.03,.154,.87,0xc4b8ad,.069)
   cushion(b,x,.679,.242,ww-.058,.54,.179,0xddd4c9,.084).rotation.x=.186
  }
  hit(b,point)
 }
 const lounge=stop('Terrace sofa',2.22,-3.88,2.25,.58,-4.85,72,'sofa')
 bench(2.15,-4.81,2.22,0,lounge)
 bench(-4.28,-4.73,1.71,PI/2,stop('Lounge seat',-2.83,-4.59,-4.3,.55,-4.72,64))
 for(let z of [-1.64,1.36])bench(6.94,z,1.07,-PI/2,stop('Sunset lounger',5.8,z,6.96,.61,z,63))
 const table=group(room,6.94,0,-.14)
 for(let i=0;i<10;i++)box(table,0,.394,i*.093-.42,1.27,.047,.077,timber)
 for(let s of [-1,1])box(table,.507*s,.185,0,.082,.37,.8,timber)
 shadow(table,0,.01,0,2.4,1.65)
 obstacle(6.94,-.14,1.26,.91);hit(table,stop('Teak table',5.75,-.18,6.94,.38,-.14,58))
 function cam(p,x,y,z,point,k=1){
  let g=group(p,x,y,z,-.19);g.scale.setScalar(k)
  box(g,0,.104,0,.314,.195,.123,black)
  box(g,.118,.106,.035,.091,.212,.135,0x121517)
  box(g,0,.219,-.01,.122,.063,.105,edge)
  cyl(g,.108,.22,.008,.036,.036,edge)
  disc(g,-.024,.1,.112,.096,.132,edge)
  disc(g,-.024,.1,.165,.09,.134,black)
  for(let v of [.11,.17,.18,.22])disc(g,-.024,.1,v,.094,.008,v===.22?0xbe462b:edge)
  disc(g,-.024,.1,.233,.076,.007,0x0a0e15)
  disc(g,-.024,.1,.238,.045,.008,0x1a3a47)
  disc(g,-.008,.123,.243,.013,.003,lit(0x7cabc4))
  shadow(g,0,.002,.04,.65,.53)
  return hit(g,point)
 }
 const brushed=tex(768,768,(c,w,h)=>{
  c.fillStyle='#232427';c.fillRect(0,0,w,h);grain(c,w,h,16)
 })
 const keyboard=tex(1536,552,(c,w,h)=>{
  c.fillStyle='#101114';c.fillRect(0,0,w,h);c.font='500 29px Arial';c.textAlign='center'
  const lines=['1234567890-=','QWERTYUIOP[]','ASDFGHJKL;','ZXCVBNM,./','']
  for(let i=0;i<5;i++)for(let j=0;j<14;j++){
   const x=17+j*108,y=14+i*106
   if(i===4&&j>2&&j<10)continue
   c.fillStyle=i===0&&!j?'#db8346':'#42454a'
   c.beginPath();c.roundRect(x,y,i===4&&j===2?854:96,94,12);c.fill()
   c.fillStyle='#e4e0d8';c.fillText(lines[i][j-1]||'',x+48,y+58)
  }
 })
 function monitorTexture(photoMap,name){
  const map=tex(1536,864,(c,w,h)=>{
   c.fillStyle='#13161c';c.fillRect(0,0,w,h)
   c.fillStyle='#292d34';c.fillRect(0,0,w,45);c.fillRect(220,61,1080,505)
   c.fillStyle='#e1dace';c.font='600 22px Arial';c.fillText('VANSH    /    '+name,24,31)
   for(let i=0;i<7;i++){
    c.fillStyle='#31353b';c.fillRect(17,71+68*i,184,52)
    c.fillStyle=i===1?'#d6aa78':'#868f98';c.fillRect(31,84+68*i,30,24);c.fillRect(76,91+68*i,108,7)
   }
   for(let i=0;i<11;i++){c.fillStyle='#4f545a';c.fillRect(1320,85+i*42,185,5);c.fillStyle='#e4b36c';c.fillRect(1331+rand()*148,80+i*42,10,14)}
   for(let j=0;j<6;j++){
    let x=28
    while(x<1510){
     let width=70+rand()*268
     c.fillStyle=['#ba8455','#7884cc','#609bbc','#426580','#499789','#3c7264'][j];c.fillRect(x,609+j*40,Math.min(width,1510-x),35)
     if(j>3)for(let k=0;k<width&&x+k<1510;k+=3){c.fillStyle='#245853';let b=rand()*14;c.fillRect(x+k,626+j*40-b,2,b*2)}
     x+=width+6
    }
   }
   c.fillStyle='#efcd8c';c.fillRect(855,584,3,268)
  })
  function show(){
   const img=photoMap.image;if(!img)return
   const c=map.image.getContext('2d'),aspect=img.width/img.height
   const w=Math.min(1018,485*aspect),h=w/aspect
   c.fillStyle='#08090a';c.fillRect(232,71,1056,485)
   c.drawImage(img,760-w/2,71,w,h)
   map.needsUpdate=true;room.userData.refresh=true
  }
  if(photoMap.image)show()
  else photoMap.addEventListener('photoReady',show)
  return map
 }


 const rugMap=tex(1536,1024,(c,w,h)=>{
  c.fillStyle='#705758';c.fillRect(0,0,w,h)
  c.strokeStyle='#47343b';c.lineWidth=9;c.strokeRect(13,13,w-26,h-26)
  for(let i=0;i<74000;i++){
   let x=rand()*w,y=rand()*h;c.fillStyle=rand()<.46?'#fcb28942':'#240e2067'
   c.fillRect(x,y,1+rand()*5,1+rand()*4)
  }
  spot(c,655,518,729,450,'#fa0901ec');spot(c,1013,512,501,405,'#ff2000ae')
  grain(c,w,h,29)
 })
 const rug=box(room,1.01,.015,.1,5.77,.028,4.51,new T.MeshPhongMaterial({map:rugMap,shininess:1}))
 const desk=stop('Workstations',-.78,3.35,1.12,.89,.09,62,'edit')

 // The work surfaces form an island, with a clear path around all four sides.
 obstacle(1.08,0,4.06,1.85)
 const workspace=group(room,1.08,.032,0)
 const lightStrip=lit(0xffb493)
 for(let s of [-1,1]){
  box(workspace,0,.76,.466*s,4.05,.054,.925,white)
  box(workspace,0,.706,.294*s,3.83,.063,.205,0xbcb2ab)
  box(workspace,0,.667,.31*s,3.45,.021,.048,red)
  for(let x of [-1.8,1.8]){
   box(workspace,x,.349,.465*s,.091,.698,.114,white)
   box(workspace,x,.031,.465*s,.115,.053,.772,white)
   shadow(workspace,x,.002,.465*s,.56,1.31)
  }
 }
 hit(workspace,desk)
 for(let x of [-.79,.33,1.36]){
  box(workspace,x,.056,0,.49,.1,.21,iron)
  box(workspace,x,.129,0,.418,.061,.174,red)
  box(workspace,x,.165,0,.396,.013,.132,lightStrip)
  halo(workspace,x,.226,.086,2.65,1.79);halo(workspace,x,.25,-.175,1.62,1.68)
 }
 for(let i=0;i<16;i++){
  const u=rand()*3.15-1.65,s=i%2?1:-1
  tubeLine(workspace,[[u,.727,s*.07],[u+.12,.18,.09],[u+.22,.016,.34*s],[u-.26,.016,.53*s],[u-.32,.024,.26*s],[i%3-.75,.09,0]],.006,iron)
 }
 tubeLine(room,[[.38,.081,0],[-.86,.048,.38],[-1.83,.044,.61],[-2.6,.018,.43],[-4.31,.014,.52],[-5.3,.026,.39]],.012,iron)
 function taskChair(x,z,rot,p){
  let seat=group(room,x,.032,z,rot)
  obstacle(x,z,.71,.68,.12)
  shadow(seat,0,.006,0,1.63,1.33)
  for(let j=0;j<5;j++){
   let arm=group(seat,0,0,0,j*2*PI/5)
   box(arm,0,.116,.174,.055,.049,.359,black).rotation.x=.095
   for(let s of [-1,1])disc(arm,.028*s,.054,.34,.054,.028,iron).rotation.z=PI/2
  }
  cyl(seat,0,.264,0,.055,.325,edge)
  cyl(seat,0,.175,0,.073,.138,iron)
  cushion(seat,0,.444,0,.612,.124,.617,black,.054)
  let back=group(seat,0,.477,.238);back.rotation.x=.196
  const fabric=new T.MeshPhongMaterial({color:0x303037,shininess:4})
  cushion(back,0,.348,0,.536,.678,.09,fabric,.041)
  for(let s of [-1,1]){
   tubeLine(back,[[0,.035,.103],[s*.211,.188,.081],[s*.269,.501,.037],[s*.246,.676,.005]],.029,edge)
   box(seat,.324*s,.53,.052,.036,.259,.045,iron)
   cushion(seat,.324*s,.658,.039,.078,.045,.266,edge,.019)
  }
  for(let j=0;j<33;j++)box(back,0,.06+j*.018,.046,.424,.004,.003,iron)
  box(back,0,.466,.072,.081,.666,.062,black)
  cushion(back,0,.783,.002,.418,.172,.137,edge,.063)
  hit(seat,p)
 }
 taskChair(.55,1.55,-.31,stop('Editor’s chair',-.42,2.24,.55,.728,1.55,60))
 taskChair(2.43,1.54,.41,stop('Director’s chair',3.55,2.2,2.43,.7,1.54,61))
 taskChair(1.42,-1.53,PI+.45,stop('Design chair',.13,-1.76,1.42,.71,-1.53,64))
 const at=(title,x,y,z,fov,id,side=1)=>{
  const position=({screen:.051,grade:1.928,desk:1.92})[id]??x
  return stop(title,position,side*1.21,x,y,z,fov,id)
 }
 const wallpaper=tex(1536,864,(c,w,h)=>{
  const im=maps.skyline.image
  c.drawImage(im,im.width*.14,0,im.height*16/9,im.height,0,0,w,h)
  c.fillStyle='#ffffffe0';c.fillRect(0,0,w,24);c.fillStyle='#16111b';c.font='bold 16px Arial';c.fillText('VANSH      Finder      File      Edit      View      Go      Window',16,18)
  c.fillStyle='#e3ecff6e';c.beginPath();c.roundRect(351,h-90,834,80,20);c.fill()
  for(let j=0;j<13;j++){
   c.fillStyle=['#5cc3ff','#ff694d','#782baa','#f9f9f9','#2563e0','#459b4c'][j%6];c.beginPath();c.roundRect(364+62*j,h-77,55,55,13);c.fill()
   c.fillStyle='#fffe';c.fillRect(376+j*62,h-63,31,6);c.fillRect(376+j*62,h-51,21,4)
  }
 })
 const active=monitorTexture(photo('on-set'),'EDIT SUITE')
 const design=monitorTexture(photo('fashion'),'GRAPHICS')
 function monitor(x,z,w,h,rot,map,p){
  const g=group(room,x,.82,z,rot)
  box(g,0,.019,0,w*.32,.034,.248,0xa3a0a0)
  box(g,0,.208,-.074,.101,.399,.049,0x948c8d)
  box(g,0,.439,0,w,h,.05,edge)
  box(g,0,.437,-.032,w*.98,h*.98,.023,0x8d888d)
  face(g,0,.44,.027,w-.026,h-.032,panel(map))
  box(g,w*.427,.446-h/2,.029,.017,.003,.002,hot)
  shadow(g,0,.002,0,.71,.44)
  hit(g,p)
 }
 monitor(.113,.31,1.14,.666,-.095,wallpaper,at('Main display',.113,1.259,.34,48,'screen'))
 monitor(1.12,.284,.78,.493,.055,active,at('Editing timeline',1.12,1.259,.32,37,'timeline'))
 monitor(2.264,.37,1.382,.608,-.208,design,at('Design monitor',2.264,1.259,.42,54,'grade'))
 monitor(1.52,-.27,1.19,.675,PI,active,at('Reverse workstation',1.52,1.25,-.31,48,'desk',-1))
 monitor(.5,-.29,.771,.511,PI-.244,design,at('Graphics display',.5,1.25,-.33,44,'',-1))
 const pc=group(room,-.689,.821,-.167,.095)
 box(pc,0,.299,0,.307,.591,.526,iron)
 box(pc,0,.303,.268,.29,.571,.009,black)
 for(const y of [.169,.421]){
  disc(pc,0,y,.28,.113,.015,edge);disc(pc,0,y,.294,.105,.015,iron)
  obj(pc,new T.Mesh(new T.TorusGeometry(.096,.004,8,40),red),0,y,.304)
  for(let j=0;j<9;j++){
   const a=j*PI*2/9;box(pc,.058*Math.sin(a),y+.058*Math.cos(a),.307,.024,.072,.005,edge).rotation.z=-a-.35
  }
  disc(pc,0,y,.315,.032,.009,black)
 }
 hit(pc,stop('Workstation PC',-1.42,1.19,-.689,1.11,.101,33,'pc'))
 for(let [x,s] of [[.338,1],[2.16,1],[1.43,-1]]){
  const k=group(room,x,.821,s*.724,s===1?0:PI)
  box(k,0,.003,0,1.09,.005,.392,s===-1?panel(brushed):0xb7afb1)
  const keys=group(k,-.061,.007,0)
  box(keys,0,.013,0,.523,.026,.187,white)
  face(keys,0,.027,0,.513,.184,panel(keyboard),-PI/2)
  hit(keys,at('Keyboard',x-.061*s,.854,.724*s,27,'',s))
  let mouse=mesh(k,new T.SphereGeometry(1,24,14),.337,.025,.015,.052,.035,.081,white)
  hit(mouse,at('Mouse',x+.337*s,.85,.74*s,17,'',s))
  hit(k,desk)
 }
 cam(room,2.668,.82,-.47,at('Mirrorless camera',2.67,.95,-.542,36,'camera',-1),1.02).rotation.y=PI+.32
 const notebook=group(room,-.623,.821,.597,.08)
 box(notebook,0,.023,0,.246,.046,.357,black);box(notebook,0,.023,.008,.243,.032,.353,0xded1b4)
 cyl(notebook,.083,.057,0,.008,.18,edge).rotation.x=PI/2
 hit(notebook,at('Shot list',-.623,.87,.597,25))
 for(const [x,z] of [[1.41,.696],[2.88,.735],[-.14,-.63]]){
  let cup=group(room,x,.82,z)
  cyl(cup,0,.089,0,.065,.176,stone);cyl(cup,0,.179,0,.055,.003,0x1a1210)
  obj(cup,new T.Mesh(new T.TorusGeometry(.045,.008,10,24),surface(stone)),.065,.09,0)
  shadow(cup,0,.002,0,.302,.291);hit(cup,at('Coffee',x,.943,z,17,'',Math.sign(z)))
 }
 const mic=group(room,-.376,.815,.851)
 cyl(mic,0,.522,0,.015,1.046,iron);cyl(mic,0,.028,0,.058,.06,edge)
 box(mic,.022,1.056,0,.133,.093,.081,black)
 face(mic,.022,1.056,.042,.117,.064,hot)
 hit(mic,stop('Desk light',-.716,1.72,-.351,1.86,.85,24))

 // Arc lamp and the pair of red LED stands shown beside the balcony.
 const lamp=group(room,4.5,0,2.41)
 cyl(lamp,0,.098,0,.199,.196,stone)
 obstacle(4.5,2.41,.38,.38)
 tubeLine(lamp,[[0,.135,0],[0,1.698,0],[-.044,2.52,-.115],[-.31,2.83,-.68],[-.644,2.76,-1.238],[-.867,2.162,-1.726]],.015,0x9b9394)
 const chromeMap=sky.clone()
 chromeMap.mapping=T.EquirectangularReflectionMapping;chromeMap.needsUpdate=true
 const metal=new T.MeshPhongMaterial({color:0x9a9292,reflectivity:.79,envMap:chromeMap,combine:T.MixOperation,shininess:99})
 const cap=obj(lamp,new T.Mesh(new T.SphereGeometry(.283,48,24,0,PI*2,0,PI*.52),metal),-.867,1.905,-1.726)
 cyl(lamp,-.867,1.882,-1.726,.277,.008,lit(0xffb06d))
 hit(lamp,stop('Arc lamp',4.31,-.72,3.64,2.022,.68,47,'lamp'))
 for(const [x,z] of [[-4.52,-2.64],[4.84,-2.61]]){
  let t=group(room,x,0,z)
  for(let j=0;j<3;j++){
   const l=group(t,0,0,0,j*2*PI/3)
   box(l,0,.247,.177,.022,.601,.026,black).rotation.x=-.62
  }
  cyl(t,0,.636,0,.016,1.261,iron)
  box(t,0,1.461,0,.091,.517,.091,iron)
  for(const s of [-1,1])box(t,0,1.461,s*.05,.058,.448,.011,red)
  halo(t,0,1.47,.06,.913,1.681);halo(t,0,1.47,-.06,.92,1.616)
  obstacle(x,z,.48,.48)
  hit(t,stop('LED stand',x,-1.43,x,1.375,z,41))
 }
 const wall=stop('Achievements',-2.02,.99,-5.24,1.6,.99,62,'wall')
 const photos=stop('Photo wall',-3.14,2.96,-3.14,1.624,5.3,72,'photos')
 const projects=stop('Project frames',3.07,2.76,3.07,1.62,5.29,71,'projects')
 function frame(x,z,rot,w,h,map,p){
  const f=group(room,x,1.6,z,rot)
  box(f,0,0,0,w+.124,h+.128,.054,iron)
  box(f,0,0,.03,w+.081,h+.082,.009,0xbda7a2)
  face(f,0,0,.036,w,h,map)
  hit(f,p)
 }
 for(let i=0;i<3;i++){
  const z=2.39-i*1.4
  const board=tex(816,1024,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#3e181f');g.addColorStop(.66,'#171116');g.addColorStop(1,'#0c090d')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.fillStyle='#ff573a';c.font='bold 26px Arial';c.fillText('V A N S H     /     S T U D I O',65,87)
   c.fillStyle='#fff3eb';c.font='bold '+(i===0?205:264)+'px Arial';c.fillText(stats[i][0],49,603)
   c.font='45px Arial';c.fillText(stats[i][1],66,684)
   c.fillStyle='#ff4533';c.fillRect(64,879,694,5)
   c.fillStyle='#ffe2d8';c.font='26px Arial';c.fillText('A C H I E V E M E N T S',66,946)
   grain(c,w,h,6)
  })
  frame(-5.28,z,PI/2,1.106,1.4,panel(board),stop(stats[i][1],-3.66,z,-5.21,1.6,z,51))
 }
 for(let s of [-1,1])for(let j=0;j<3;j++){
  const x=s*(1.88+j*1.191)
  const asset=(s<0?['camera','shoot','on-set']:['tea','fashion','gym'])[j]
  const title=(s<0?['Portrait','Behind the scenes','On set']:['Tea Post','Fashion','Fitness'])[j]
  frame(x,5.312,PI,.857,1.24,panel(photo(asset),{color:0xb4989a}),stop(title,x,3.74,x,1.6,5.26,50))
 }
 const benchPoint=stop('Camera console',-3.39,3.98,-5.04,.91,3.98,60,'gear')
 const consoleDesk=group(room,-5.029,0,3.82)
 box(consoleDesk,0,.686,0,.58,.08,1.61,stone)
 for(const s of [-1,1])box(consoleDesk,0,.327,.709*s,.555,.64,.057,iron)
 cam(consoleDesk,0,.731,.29,stop('Cinema camera',-3.96,4.11,-4.981,.86,4.11,32),1.2).rotation.y=1.28
 for(let j=0;j<3;j++){
  const h=.169+j*.067,z=-.647+.23*j
  const lens=group(consoleDesk,.019,.731,z)
  cyl(lens,0,h/2,0,.089,h,iron)
  for(let y of [.02,h-.04,h-.012])cyl(lens,0,y,0,.092,.013,y===h-.04?0xaf2420:edge)
  hit(lens,stop('Camera lens',-3.986,3.82+z,-5.01,.79+h*.5,3.82+z,25))
 }
 hit(consoleDesk,benchPoint);obstacle(-5.029,3.82,.58,1.61)

 const pickables=[]
 const batches=new Map()
 room.updateMatrixWorld(true)
 const inv=room.matrixWorld.clone().invert()
 room.traverse(m=>{
  if(!m.isMesh)return
  let target=m
  while(target&&!target.userData.stop)target=target.parent
  if(target&&m.material!==shadowMat){m.userData.stop=target.userData.stop;pickables.push(m)}
  if(m.material.transparent||m.material.visible===false||m.geometry===sheet)return
  let k=m.material.uuid+m.geometry.uuid
  if(!batches.has(k))batches.set(k,[])
  batches.get(k).push(m)
 })
 for(let list of batches.values()){
  if(list.length<3)continue
  let m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length)
  list.forEach((p,i)=>{m.setMatrixAt(i,p.matrixWorld.clone().premultiply(inv));p.visible=false})
  m.computeBoundingSphere()
  room.add(m)
 }

 const ray=new T.Raycaster()
 const v=new T.Vector2()
 const ground=new T.Plane(new T.Vector3(0,1,0),0)
 const deskFloor=new T.Vector3()
 function pick(clientX,clientY){
  v.set(clientX/innerWidth*2-1,1-clientY/innerHeight*2)
  ray.setFromCamera(v,camera)
  const r=ray.intersectObjects(pickables,false)[0]
  if(r)return r.object.userData.stop||entry
  if(ray.ray.intersectPlane(ground,deskFloor)){
   const x=deskFloor.x,z=deskFloor.z
   if(x>=-5.36&&x<=8.42&&z>=-6.42&&z<=5.42)return {x,z,walk:true}
  }
 }
 return {room,obstacles,stops,pick}
}
