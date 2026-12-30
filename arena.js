import * as T from 'three';
import {makeStadium} from './stadium.js';

export const goalZ = -91.44, gateZ = -36, postX = 4, barHeight = 3.05;
const {PI,random,min,max,abs,cos,sin,pow}=Math;
const TAU=2*PI;
function paint(w,h,draw){
  const c=document.createElement('canvas'); c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
function speckle(ctx,w,h,intensity){
  const p=ctx.getImageData(0,0,w,h), b=p.data;
  for(let i=0;i<b.length;i+=4){
    const f=(random()+random()-1)*intensity;
    b[i]+=f;b[i+1]+=f;b[i+2]+=f;
  }
  ctx.putImageData(p,0,0);
}

// Low cost sky panorama. The reflection probe also includes luminous banks
// from the grandstands just above the horizon.
function sunset(){
  const n=Float32Array.from({length:65536},random);
  function noise(x,y){
    let i=x|0,j=y|0; x-=i;y-=j;
    x=x*x*(3-2*x);y=y*y*(3-2*y);
    const a=(i&255)+((j&255)<<8), b=((i+1)&255)+((j&255)<<8);
    return (1-y)*(n[a]*(1-x)+n[b]*x)+y*(n[(a+256)&65535]*(1-x)+n[(b+256)&65535]*x);
  }
  return paint(2048,1024,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [y,k] of [[0,'#0b1739'],[.27,'#24428b'],[.36,'#5874b5'],[.41,'#ac8bb3'],[.455,'#ffad74'],[.5,'#ffe899'],[.52,'#333750'],[.6,'#1a2332'],[1,'#101726']])g.addColorStop(y,k);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    const pix=c.getImageData(0,0,w,h/2),d=pix.data;
    for(let y=0;y<512;y++){
      const e=(512-y)/1024*PI, f=1/(.13+Math.tan(e));
      for(let x=0;x<w;x++){
        const a=(x/w-.5)*TAU, u=119+cos(a)*f*2,v=92+sin(a)*f*2;
        const sky=noise(u,v)*.52+noise(u*2,v*2)*.25+noise(u*4,v*4)*.13+noise(u*9,v*9)*.067+noise(u*18,v*18)*.033+noise(u*41,v*41)*.015;
        let density=min(.92,max(0,(sky-.416)*3.35))*min(1,(512-y)/35);
        const warmth=max(0,cos(a+1.98))**4;
        const sun=pow(max(0,cos(a+1.98)*cos(e-.24)),80);
        const rim=pow(1-density,2)*(warmth+.12)*min(1,f*.6);
        const p=(y*w+x)*4;
        d[p]=d[p]*(1-density)+density*(29+rim*340+60*f*.2)+sun*128;
        d[p+1]=d[p+1]*(1-density)+density*(45+rim*116+14*f*.4)+sun*75;
        d[p+2]=d[p+2]*(1-density)+density*(86+rim*56+11*f*.4)+sun*30;
      }
    }
    c.putImageData(pix,0,0);
    c.fillStyle='#131b34';c.fillRect(0,487,w,70);
    for(let i=0;i<64;i++){
      c.fillStyle='#e9f4ff';c.fillRect(i*32,491,30,8);
      c.fillStyle='#375eff';c.fillRect(i*32,510,30,3);
    }
  })
}

function laneMap(){
  return paint(768,4096,(c,w,h)=>{
    c.fillStyle='#936138';c.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=24){
      let y=-270*random();
      while(y<h){
        const height=130+random()*255;
        c.fillStyle='hsl('+(32+random()*4)+' 65% '+(58+random()*13)+'%)';c.fillRect(x,y,23.5,height-.6);
        for(let j=0;j<100;j++){
          c.fillStyle=random()<.55?'#793c140d':'#fffbdf19';
          c.fillRect(x+random()*23,y+random()*.68*height,.45+random(),height*.32*random())
        }
        y+=height;
      }
    }
    speckle(c,w,h,12);
    // Map a 16 by 96 m lane from z = -82 to z = +14.
    c.scale(48,h/96);c.translate(8,82);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);c.fillStyle='#121e32';c.fillRect(7.23,-82,.9,96);
      c.fillStyle='#ffaf1b';c.fillRect(7.36,-82,.08,96);
      c.fillStyle='#2c426c';c.fillRect(7.5,-82,.5,96);
      c.fillStyle='#122038';
      for(let i=-79;i<11;i+=3){
        c.beginPath();c.moveTo(6.96,i);c.lineTo(6.96,i+1.35);c.lineTo(6.63,i+1.74);c.lineTo(6.63,i+.39);c.fill()
      }
      c.restore();
    }
    c.fillStyle='#172235';
    for(let j=-3;j<=3;j++){
      for(const z of [-56,-31,-7]){
        c.beginPath();c.arc(j*1.67,z,.095,0,TAU);c.fill()
      }
      for(const z of [-47,-18]){
        const y=z+abs(j)*.82;
        c.beginPath();c.moveTo(j*1.65,y-.9);c.lineTo(j*1.65-.29,y+.3);c.lineTo(j*1.65+.29,y+.3);c.fill()
      }
    }
    c.fillStyle='#101b35';c.fillRect(-7.28,gateZ,14.56,2);
    c.fillStyle='#ffcc1f';c.fillRect(-7.27,gateZ,14.54,.25);
    c.fillRect(-7.27,gateZ+1.82,14.54,.18);
    for(let i=0;i<11;i++)for(const s of [-1,1]){
      c.save();c.translate(s*(3.23+i*.35),gateZ+.3);c.transform(s,0,-s*.45,1,0,0);c.fillRect(.56,0,.16,1.45);c.restore()
    }
    c.scale(.01,.01);c.fillStyle='#fff';c.font='113px Anton, sans-serif';c.textAlign='center';c.fillText('STEERING LOCK',0,100*(gateZ+1.55),560)
  })
}
function fieldMap(){
  return paint(2048,4096,(c,w,h)=>{
    // Regulation ten-yard stripes with hash marks and two branded end zones.
    c.save();c.scale(w/53.333333,h/120);c.translate(26.66667,110);
    for(let j=0;j<20;j++){
      c.fillStyle=j%2?'#348951':'#287546';c.fillRect(-27,-100+5*j,54,5.05)
    }
    for(const s of [-1,1]){
      c.save();c.translate(0,s===1?-105:5);if(s===-1)c.rotate(PI);
      c.fillStyle='#162d61';c.fillRect(-27,-5,54,10);
      c.fillStyle='#ffbd21';c.fillRect(-27,-4.8,54,.28);c.fillRect(-27,4.52,54,.28);
      c.fillStyle='#fff9ea';c.textAlign='center';c.scale(.1,.1);c.font='70px Anton, sans-serif';c.transform(1.56,0,-.18,1,0,0);c.fillText('MOTORPARK',0,29);c.restore()
    }
    c.fillStyle='#f8ffed';c.textAlign='center';
    for(let i=0;i<=100;i++){
      if(i%5===0)c.fillRect(-27,-i-.068,54,.136);
      else for(const x of [-26.2,-3.2,2.6,25.6])c.fillRect(x,-i-.06,.6,.12);
      if(i>0&&i<100&&i%10===0)for(const k of [-1,1]){
        c.save();c.translate(k*18.6,-i);c.rotate(k*PI/2);c.scale(.01,.01);c.font='268px Anton, sans-serif';
        c.fillText(i<=50?i/10:10-i/10,-92,113);c.fillText('0',92,113);c.restore();
      }
    }
    for(let s of [-1,1])c.fillRect(s>0?26.23:-26.67,-110,.44,120);
    c.save();c.translate(0,-50);c.rotate(-.14);c.transform(1,0,-.16,1,0,0);
    c.strokeStyle='#ffbf26';c.lineWidth=.19;c.beginPath();c.ellipse(0,0,6,5.75,0,0,TAU);c.fillStyle='#0c2243';c.fill();c.stroke();
    c.fillStyle='white';c.scale(.1,.1);c.font='54px Anton, sans-serif';c.fillText('CBK',0,23.6);
    c.restore();c.restore();
    speckle(c,w,h,33);
  })
}

export function arena(scene,renderer){
  scene.fog=new T.FogExp2(0x997bae,.00265);
  const sky=sunset();sky.mapping=T.EquirectangularReflectionMapping;
  scene.background=sky;scene.environment=sky;scene.environmentIntensity=1.13;
  const sun=new T.DirectionalLight(0xffe4bd,2.11);
  sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
  const cam=sun.shadow.camera;
  Object.assign(cam,{left:-23,right:23,top:25,bottom:-25,near:.4,far:120});cam.updateProjectionMatrix();
  sun.shadow.bias=-.00032;sun.shadow.normalBias=.023;
  const fill=new T.DirectionalLight(0xcce0ff,1.28);fill.position.set(8,12,5);
  scene.add(new T.HemisphereLight(0xe5ebff,0x8c7983,1.24),sun,sun.target,fill,makeStadium());
  const lane=new T.Group(),field=new T.Group();
  scene.add(lane,field);
  function ground(group,w,h,x,y,z,params){
    const o=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-PI/2),new T.MeshStandardMaterial(params));
    o.position.set(x,y,z);o.receiveShadow=true;group.add(o);return o
  }
  const track=paint(256,256,(c,w,h)=>{c.fillStyle='#202b43';c.fillRect(0,0,w,h);speckle(c,w,h,20)});
  track.wrapS=track.wrapT=T.RepeatWrapping;track.repeat.set(36,80);
  ground(scene,90,164,0,-.055,-46,{map:track,roughness:.65});
  ground(lane,16,96,0,0,-34,{map:laneMap(),roughness:.31,metalness:.14});
  ground(field,48.77,109.728,0,0,goalZ/2,{map:fieldMap(),roughness:1});
  for(let i of [-1,1]){
    ground(lane,.18,96,i*8.16,0,-34,{color:0xffae1f,emissive:0xff7800,emissiveIntensity:.7});
    ground(lane,.32,96,i*9.4,-.035,-34,{color:0x2b64ff,emissive:0x113def});
    ground(lane,.08,96,i*9.82,-.035,-34,{color:0xd5e8ff});
    ground(field,2,109.7,i*25.37,-.03,goalZ/2,{color:0x1a439a});
  }
  const m=new T.MeshStandardMaterial({color:0xffcc02,emissive:0xff9e00,emissiveIntensity:.79,roughness:.29,metalness:.32});
  function pole(x,y,z,r,h,mat=m,a=0,b=0){
    const o=new T.Mesh(new T.CylinderGeometry(r,r,h,24),mat);o.position.set(x,y,z);o.rotation.set(a,0,b);o.castShadow=true;field.add(o);return o
  }
  pole(0,barHeight,goalZ,.138,postX*2+.23,m,0,PI/2);
  pole(0,barHeight/2,goalZ-1.6,.20,barHeight);
  pole(0,barHeight,goalZ-.8,.19,1.68,m,PI/2);
  pole(0,1.16,goalZ-1.6,.39,2.32,new T.MeshStandardMaterial({color:0x134ada}));
  for(const i of [-1,1]){
    pole(i*postX,barHeight+5.5,goalZ,.112,11);
    pole(i*postX,barHeight+10.9,goalZ,.114,.3,new T.MeshBasicMaterial({color:0xfa3023}));
  }
  const ring=new T.Group();
  for(const [r,R,color] of [[1.15,1.23,0xffcc11],[1,1.03,0xffffff]]){
    const o=new T.Mesh(new T.RingGeometry(r,R,56).rotateX(-PI/2),new T.MeshBasicMaterial({color}));
    ring.add(o)
  }
  field.add(ring);
  const arrow=new T.Shape();arrow.moveTo(-.39,.12);arrow.lineTo(0,-.17);arrow.lineTo(.39,.12);arrow.lineTo(.39,-.02);arrow.lineTo(0,-.32);arrow.lineTo(-.39,-.02);
  const guide=new T.InstancedMesh(new T.ShapeGeometry(arrow).rotateX(PI/2),new T.MeshBasicMaterial({color:0xffea73,side:T.DoubleSide,transparent:true,opacity:.88}),42);
  guide.frustumCulled=false;scene.add(guide);
  const obj=new T.Object3D();
  function markers(car,dist,visible,good){
    guide.visible=visible;
    if(!visible)return;
    guide.material.color.setHex(good?0xffed8c:0xff7140);
    let count=0;
    obj.rotation.y=-car.yaw;
    for(let k=3.4;k<dist && count<42;k+=1.65){
      const x=car.x+k*sin(car.yaw);if(abs(x)>(lane.visible?7.23:20))break;
      obj.position.set(x,.04,car.z-k*cos(car.yaw));
      obj.updateMatrix();guide.setMatrixAt(count++,obj.matrix)
    }
    guide.count=count;guide.instanceMatrix.needsUpdate=true
  }
  return {lane,field,ring,markers,
    focus(x,z){
      sun.position.set(x-31,46,z-31);
      sun.target.position.set(x,0,z);
    }
  }
}
