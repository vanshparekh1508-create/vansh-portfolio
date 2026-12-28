import {furnish} from './room.js'
import * as T from '../vendor/three/build/three.module.js'

export async function build(host,stats){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 renderer.domElement.hidden=true
 host.append(renderer.domElement)
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,.035,600)
 scene.background=new T.Color(0x180e11)
 let seed=27387
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 function tex(w,h,fn){
  const a=document.createElement('canvas');a.width=w;a.height=h
  fn(a.getContext('2d'),w,h)
  const t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 }
 function spot(c,x,y,w,h,color){
  c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function grain(c,w,h,k){
  const a=c.getImageData(0,0,w,h),b=a.data
  for(let i=0;i<b.length;i+=4){let d=(rand()+rand()-1)*k;b[i]+=d;b[i+1]+=d;b[i+2]+=d}
  c.putImageData(a,0,0)
 }
 const loader=new T.TextureLoader()
 const maps={}
 await Promise.all(['skyline.png','concrete.webp'].map(async filename=>{
  const map=await loader.loadAsync('maps/'+filename)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  maps[filename.split('.')[0]]=map
 }))
 const space=furnish({scene,camera,maps,tex,spot,grain,rand,stats})
 function initial(){
  return {x:-.51,y:1.54,z:4.34,yaw:-.036,pitch:-.08,fov:camera.aspect<1?70:59}
 }
 function drawView(v){
  camera.position.set(v.x,v.y,v.z)
  camera.rotation.set(v.pitch,v.yaw,0,'YXZ')
  camera.fov=v.fov;camera.updateProjectionMatrix()
  renderer.render(scene,camera)
 }
 function resize(){
  const w=innerWidth,h=innerHeight
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(3800000/(w*h))))
  renderer.setSize(w,h)
 }
 resize()
 return {resize,initial,drawView,...space}
}
