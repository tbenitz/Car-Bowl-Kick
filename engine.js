import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import barrelBytes from './barrel_03.glb';
import {makePins} from './pins.js';
import {makeCar} from './car.js';
import {arena,goalZ,gateZ,postX,barHeight} from './arena.js';
import {count,drive,launch,integrate,clamp,shotResult} from './rules.js';

const {sin,cos,tan,min,max,abs,random}=Math;
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const dt=1/120;

function particles(scene){
  const N=128, mesh=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial(),N);
  mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
  const elements=[],dummy=new T.Object3D(),color=new T.Color();
  function emit(x,y,z,n,party=false){
    for(let i=0;i<n && elements.length<N;i++)elements.push({
      x,y,z,party,vx:(random()-.5)*(party?14:8),vy:random()*(party?9:5),vz:(random()-.35)*8,
      ttl:party?1.82:.18+random()*.32,hue:party?[0xffbf24,0xff4812,0x58c6ff,0xfffcde][i%4]:i%2?0xffb02c:0xfff983
    });
  }
  return {emit,clear(){elements.length=mesh.count=0},update(delta){
    mesh.count=0;
    for(let i=elements.length-1;i>=0;i--){
      const a=elements[i];
      if((a.ttl-=delta)<=0 || a.y<0){elements.splice(i,1);continue}
      a.vy-=delta*(a.party?8:14);a.x+=a.vx*delta;a.y+=a.vy*delta;a.z+=a.vz*delta;
      dummy.position.set(a.x,a.y,a.z);
      if(a.party){dummy.scale.set(.105,.16,.02);dummy.rotation.set(5*a.ttl,i*33,a.ttl*7+i)}
      else{dummy.scale.set(.022,.022,.15);dummy.lookAt(a.x+a.vx,a.y+a.vy,a.z+a.vz)}
      dummy.updateMatrix();mesh.setMatrixAt(mesh.count,dummy.matrix);mesh.setColorAt(mesh.count++,color.setHex(a.hue))
    }
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }}
}

export async function makeGame(canvas,audio){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.1,410);
  await document.fonts.ready;
  const world=arena(scene,renderer),car=makeCar(),fx=particles(scene);
  const model=await new GLTFLoader().parseAsync(barrelBytes.buffer,'');
  const barrel=new T.Group();
  model.scene.scale.setScalar(1.9);model.scene.position.y=-.884;
  model.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.material.side=T.FrontSide;o.material.color.multiplyScalar(1.68);o.material.envMapIntensity=1.3}});
  barrel.add(model.scene);
  const shade=new T.Mesh(new T.CircleGeometry(.72,24).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x050c1f,transparent:true,opacity:.36,depthWrite:false}));
  const trail=new T.InstancedMesh(new T.SphereGeometry(.09,6,4),new T.MeshBasicMaterial({color:0xffcd4a}),22);
  trail.frustumCulled=false;trail.count=0;
  const mat=new T.Matrix4();
  let run,shake=0,speedScale=1,slowFrames=0,fastFrames=0;
  const pins=makePins((impact,p)=>{
    audio.play('pin',min(1,impact/11));
    if(impact>8 && p.y>.65)fx.emit(p.x,p.y,p.z,5);
    if(impact>14)shake=.068;
  });
  scene.add(car.root,barrel,shade,pins.root,trail);
  const view=new T.Vector3(),target=new T.Vector3();
  function resize(){
    const w=innerWidth,h=innerHeight;
    renderer.setPixelRatio(min(devicePixelRatio,1.5,Math.sqrt(1380000/(w*h)))*speedScale);
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  resize();
  function adaptive(delta){
    if(delta>.034){slowFrames++;fastFrames=0}else if(delta<.021){fastFrames++;slowFrames=max(0,slowFrames-1)}
    if(slowFrames>15 && speedScale>.56){speedScale=max(.55,speedScale-.15);slowFrames=0;resize()}
    if(fastFrames>260 && speedScale<1){speedScale=min(1,speedScale+.16);fastFrames=0;resize()}
  }
  function reset(opts){
    const {bowl,kick,start,rack}=opts;
    const z=bowl?0:goalZ+kick.yards*.9144;
    run={bowl,opts,rack,phase:'aim',acc:0,clock:0,impact:0,
      car:{speed:0,x:start,z:bowl?1.5:z+35,yaw:0,steer:0,locked:false},
      b:{x:bowl?0:kick.x,y:.884,z,pitch:0,roll:0},tee:z,trail:[],tape:[],replay:false,
      result:'',post:0,ended:false,launched:false,ready:true,contact:0};
    world.lane.visible=pins.root.visible=bowl;
    world.field.visible=barrel.visible=shade.visible=!bowl;
    world.ring.position.set(run.b.x,.019,z);
    trail.count=0;pins.reset(rack);fx.clear();shake=0;car.update(.9,0,0,false);
    render(0,{});
  }
  function atBarrel(r) {
    const c=r.car,dx=r.b.x-c.x,dz=c.z-r.tee;
    const along=dz*cos(c.yaw)+dx*sin(c.yaw);
    const offset=dx*cos(c.yaw)-dz*sin(c.yaw);
    if(along<=3.14 && along>1.92 && abs(offset)<1.405){
      c.locked=true;r.phase='flight';r.contact=c.speed;r.launched=true;
      Object.assign(r.b,launch(c.speed,c.yaw,offset));
      r.b.y=.905;
      c.speed*=.71;
      audio.play('kick',min(1,.5+r.contact/40));shake=.085;
      fx.emit(r.b.x,.25,r.b.z,33)
    }else if(dz<1.82){
      r.contact=c.speed;c.locked=true;r.phase='miss';r.result='Missed barrel';
    }
  }
  function fly(r){
    const b=r.b;
    const prev={...b};
    integrate(b,dt);
    if(!r.result && b.z<=goalZ){
      // Interpolate the exact crossing so the verdict is independent of FPS.
      const t=clamp((prev.z-goalZ)/(prev.z-b.z),0,1);
      const cross={};for(const k of ['x','y','pitch','roll'])cross[k]=mix(prev[k],b[k],t);
      r.result=shotResult(cross,postX,barHeight);r.height=cross.y;
      if(r.result==='Field goal'){
        for(const x of [-postX,postX])fx.emit(x,barHeight,52,true);
        audio.play('goal');
      }else if(r.result==='Off the post' || r.result==='Crossbar'){
        b.z=goalZ+.58;b.vz*=-.43;b.vy=abs(b.vy)*.25;
        b.spin*=-.68;b.twist+=6.4;audio.play('clang');shake=.09;fx.emit(b.x,b.y,goalZ,27)
      }
    }
    const base=r.launched?.60+.28*abs(cos(b.pitch)*cos(b.roll)):.884;
    if(b.y<base && b.vy<0){
      if(!r.result)r.result='Fell short';
      b.y=base;
      if(b.vy<-2)audio.play('land',min(1,-b.vy/12));
      b.vy*=-.32;b.vx*=.65;b.vz*=.65;b.spin*=.72;b.twist*=.7
    }
  }
  function tick(r,key){
    const c=r.car;
    r.clock++;
    if(r.phase==='aim' || r.phase==='lock'){
      if(drive(c,key,dt,r.bowl,gateZ)){
        r.phase='lock';audio.play('lock');r.contact=c.speed;
      }
      if(c.speed>.2)r.ready=false;
      if(r.bowl && c.z<=-62){r.phase='pins';r.impact=0}
      if(!r.bowl)atBarrel(r)
    }else{
      r.impact+=dt;
      const brake=r.bowl?(c.z<-71?43:0):16;
      c.speed=max(0,c.speed-dt*brake);
      c.x+=sin(c.yaw)*c.speed*dt;c.z-=cos(c.yaw)*c.speed*dt;
    }
    if(r.bowl){
      pins.step(dt,c);
      if(r.phase==='pins'){
        const fallen=count(r.rack)-count(pins.standing());
        if(!pins.standing() && !r.cheer){r.cheer=true;fx.emit(0,2,-68,85,true);audio.play(r.rack===1023?'strike':'score')}
        if(r.impact>3.25 || (r.impact>1.75 && pins.speed()<.22)){
          r.ended=true;r.remaining=pins.standing();r.hit=fallen;
        }
      }
    }else{
      if(r.phase==='flight'){
        fly(r);
        if(r.clock%3===0){r.trail.unshift([r.b.x,r.b.y,r.b.z]);if(r.trail.length>22)r.trail.pop()}
      }
      if(r.result){
        r.post+=dt;
        if(r.post>(r.result==='Field goal'?.54:.88))r.ended=true;
      }
    }
    fx.update(dt);
    // Bound memory while preserving every moving pose near impact.
    if(!r.replay && (c.speed>0 || c.locked)){
      if(!c.locked && r.tape.length>720)r.tape.splice(0,120);
      if(!c.locked || r.phase==='lock' || r.impact===0){
        r.tape.push({...c});
      }
    }
  }
  function frame(delta,key){
    const r=run;
    if(!r || r.ended)return;
    const c=r.car;
    if(r.ready && !key.gas && !c.speed && !r.replay) return;
    adaptive(delta);
    let speed=1;
    if(r.phase==='pins' && r.impact<.54)speed=.52;
    if(r.phase==='flight')speed=r.impact<.27?.37:r.b.z-goalZ<6?.54:.85;
    if(r.replay){
      const dist=r.bowl?c.z+62:c.z-r.tee-3.13;
      speed=r.impact<.46 && dist<3?.32:1;
    }
    r.acc+=min(delta,.105)*speed;
    while(r.acc>=dt && !r.ended){
      r.acc-=dt;
      if(r.replay && r.replayIndex<r.tape.length){
        // Reuse the recorded approach. Contacts and flight are simulated
        // again from the same impact pose at the same fixed rate.
        Object.assign(c,r.tape[r.replayIndex++]);
        if(r.bowl){
          pins.step(dt,c);
          if(c.z<=-62)r.phase='pins';
        }else if(r.replayIndex===r.tape.length){
          c.locked=false;c.speed=r.contact;atBarrel(r);
        }
        r.clock++;
      }else tick(r,key)
    }
    render(delta*speed,key);
  }
  function replay(){
    const old=run;
    reset(old.opts);
    const r=run;
    r.replay=true;r.ready=false;r.tape=old.tape;r.contact=old.contact;
    let j=r.tape.length-1;
    const from=r.bowl?-48:r.tee+16;
    while(j>0 && r.tape[j-1].z<from && r.tape.length-j<180)j--;
    r.replayIndex=max(0,j);
    r.side=(r.bowl?r.tape.at(-1)?.x:r.b.x)>0?-1:1;
    if(r.tape.length)Object.assign(r.car,r.tape[r.replayIndex]);
    render(0,{})
  }
  function render(delta,key){
    const r=run,c=r.car,b=r.b;
    const dist=r.bowl?c.z+65:c.z-r.tee;
    r.offset=r.bowl?c.x+dist*tan(c.yaw):b.x-c.x-dist*tan(c.yaw);
    r.until=c.z-gateZ-2.55*cos(c.yaw);
    r.good=abs(r.offset)<(r.bowl?3.65:.48);
    if(!r.bowl && !c.locked){
      // Estimate where the car will arrive if the steering is released now.
      // This includes both the steering and yaw return springs. Simulating
      // just the next second captures the whole lateral displacement.
      const predicted={...c};
      for(let i=0;i<120 && predicted.z-r.tee>3.14;i++){
        drive(predicted,{gas:key.gas,brake:key.brake},dt,false,gateZ);
        if(abs(predicted.yaw)+abs(predicted.steer)<.0001)break;
      }
      const offset=(b.x-predicted.x)*cos(predicted.yaw)-(predicted.z-r.tee)*sin(predicted.yaw);
      const shot=launch(24,predicted.yaw,offset);
      r.aimError=b.x-shot.vx*(r.tee-goalZ)/shot.vz;
      r.good=abs(offset)<1.405 && abs(r.aimError)<2.76;
    }
    car.root.position.set(c.x,0,c.z);car.root.rotation.y=-c.yaw;
    car.update(delta,c.speed,c.steer,key.brake||(!r.bowl&&c.locked)||r.impact>.48);
    world.markers(c,dist/cos(c.yaw),!r.replay&&(r.phase==='aim'||r.phase==='lock'),r.good);
    world.ring.visible=r.phase==='aim';
    world.focus(c.x*.65, r.bowl?max(-69,c.z-8):b.z+clamp(dist-8,0,22));
    if(!r.bowl){
      barrel.position.set(b.x,b.y,b.z);barrel.rotation.set(b.pitch,0,b.roll,'XYZ');
      shade.position.set(b.x,.017,b.z);
      shade.material.opacity=clamp(.48/b.y,.08,.5);
      trail.count=r.trail.length;
      r.trail.forEach((pos,i)=>{let k=1-i/24;mat.makeScale(k,k,k).setPosition(...pos);trail.setMatrixAt(i,mat)});
      trail.instanceMatrix.needsUpdate=true
    }
    const portrait=clamp((1.25-camera.aspect)*1.5,0,1);
    let fov=53+min(6,c.speed*.21)+portrait*16;
    if(r.replay){
      const spot=r.bowl?-66:r.tee;
      const follow=r.launched?smooth(r.impact/.75):0;
      const x=r.bowl?clamp(c.x,-5,5):b.x;
      const side=r.side;
      const approach=clamp(c.z-spot-2,0,10);
      view.set(x+side*(r.bowl?10:7.6+follow*5),r.bowl?3.05+smooth(r.impact/1.5)*4:1.42+follow*b.y*.67,
        r.bowl?-72+min(r.impact*7,11):mix(spot-4,b.z+4,follow));
      target.set(x*.84,r.bowl?1.47:b.y, r.bowl?-66+approach*.72:mix(spot+approach*.67,b.z,smooth(r.impact/.2)));
      fov=56+portrait*25;
    }else if(r.bowl){
      const t=smooth((23-dist)/24);
      const end=smooth((4-dist)/12);
      view.set(c.x*(1-.86*t),3.35+5.7*t+portrait,mix(c.z+7.22,-56.6,end));
      target.set(c.x*(1-t)+c.yaw*3.1*(1-t),-.16+t*.8,mix(c.z-7.8,-67.1,t));
    }else{
      const proximity=smooth((17-dist)/15);
      const t=r.launched?smooth(r.impact/.43):0;
      const miss=r.phase==='miss'?smooth(r.impact/.33):0;
      const followY=max(b.y+3.3,5.8);
      view.set(mix(c.x,b.x*.88,t),mix(3.35+1.32*proximity+portrait,followY+portrait,t),
        mix(mix(c.z+7.22,r.tee+7.5,miss),max(b.z+10.5,goalZ+9.5),t));
      target.set(mix(c.x+c.yaw*3,b.x*.85,t),mix(-.16+.15*proximity,b.y+.35,t),
        mix(mix(c.z-7.8,r.tee,miss),b.z-2.5,t));
      fov=mix(fov,53+portrait*22,t);
    }
    if(shake>0){
      view.x+=shake*(random()-.5);view.y+=shake*(random()-.5);shake=max(0,shake-1.1*delta)
    }
    camera.fov=fov;camera.updateProjectionMatrix();camera.position.copy(view);camera.lookAt(target);
    renderer.render(scene,camera);
    audio.drive(c.speed,!!key.gas&&!c.locked||r.phase==='lock',!!key.brake&&!c.locked);
  }
  return {get run(){return run},reset,frame,replay,resize,render};
}
