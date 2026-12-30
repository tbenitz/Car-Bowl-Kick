import * as T from 'three';

// Apex 07. Coordinates are in meters, +Y up, -Z forward. Batch surfaces by
// finish so the wheel assemblies can turn without re-uploading body geometry.
export function makeCar(){
  const root=new T.Group(), body=new T.Group();
  root.add(body);
  const {sin,cos,abs,sqrt,PI,max,min}=Math, TAU=PI*2, V=(v)=>new T.Vector3(...v);
  const red=0xfa370a, white=0xfff7dc, gold=0xffbd1a, ink=0x121421, coal=0x202432, steel=0x8e9ca6;
  const standard=(roughness,metalness)=>new T.MeshStandardMaterial({vertexColors:true,roughness,metalness});
  const paint=standard(.245,.32), trim=standard(.58,.17), alloy=standard(.26,.72);
  const glass=standard(.13,.57);
  const lights=new T.MeshBasicMaterial({vertexColors:true});
  const tail=new T.MeshBasicMaterial({vertexColors:true});
  const batches=new Map();
  function add(g,m,color){
    if(!batches.has(m)) batches.set(m,{position:[],normal:[],color:[],uv:[],index:[]});
    const b=batches.get(m), c=new T.Color(color), a=g.attributes, count=a.position.count, offset=b.position.length/3;
    for(let i=0;i<count;i++){
      b.position.push(a.position.getX(i),a.position.getY(i),a.position.getZ(i));
      b.normal.push(a.normal.getX(i),a.normal.getY(i),a.normal.getZ(i));
      b.color.push(c.r,c.g,c.b);
      b.uv.push(a.uv?.getX(i)||0,a.uv?.getY(i)||0);
    }
    if(g.index) for(let i of g.index.array) b.index.push(offset+i);
    else for(let i=0;i<count;i++) b.index.push(offset+i);
    g.dispose();
  }
  function flush(group){
    for(const [m,b] of batches){
      const g=new T.BufferGeometry();
      g.setIndex(b.index);
      for(const key of ['position','normal','color','uv']) g.setAttribute(key,new T.Float32BufferAttribute(b[key],key==='uv'?2:3));
      const mesh=new T.Mesh(g,m);
      mesh.castShadow=m===paint||m===trim||m===glass;
      group.add(mesh);
    }
    batches.clear();
  }
  function box(m,c,p,d,rx=0,ry=0,rz=0){
    add(new T.BoxGeometry(...d).rotateX(rx).rotateY(ry).rotateZ(rz).translate(...p),m,c);
  }
  function rod(m,c,a,b,r,segments=8,r2=r){
    const start=V(a), end=V(b), dir=end.clone().sub(start), mid=end.add(start).multiplyScalar(.5);
    const g=new T.CylinderGeometry(r2,r,dir.length(),segments);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize()));
    add(g.translate(...mid),m,c);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const seq=(a,b,n)=>Array.from({length:n+1},(_,i)=>mix(a,b,i/n));
  // A patch function returns points from left to right, bottom to top.
  function patch(m,c,us,vs,fn,flip=false,region=[0,0,1,1]){
    const p=[],ix=[],uv=[],w=us.length,h=vs.length;
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      p.push(...fn(us[i],vs[j]));
      uv.push(region[0]+i/(w-1)*region[2],region[1]+j/(h-1)*region[3]);
      if(i*j){
        const d=j*w+i,a=d-w-1,b=a+1,e=d-1;
        if(flip)ix.push(a,e,b,b,e,d);else ix.push(a,b,e,b,d,e);
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(ix);g.computeVertexNormals();add(g,m,c);
  }
  function line(m,c,points,r){
    const curve=new T.CatmullRomCurve3(points.map(V));
    add(new T.TubeGeometry(curve,points.length+2,r,5,false),m,c);
  }

  // One decal atlas shared by the chassis and tires.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace; map.anisotropy=4;
  const decal=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const ivory='#fff7dc', dark='#101324', yellow='#ffc126';
  function write(str,x,y,size,tint=ivory,slant=true){
    ctx.font=(slant?'italic ':'')+'900 '+size+'px Arial, sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=tint;
    ctx.fillText(str,x,y);
  }
  ctx.fillStyle=ivory;ctx.fillRect(0,0,432,408);
  ctx.fillStyle=dark;ctx.fillRect(0,0,432,72);
  write('A P E X   /   G T',216,40,41);
  write('07',212,259,329,dark);
  ctx.fillStyle=yellow;ctx.fillRect(452,0,560,200);
  ctx.fillStyle=dark;ctx.fillRect(452,0,560,42);
  write('A P E X    M O T O R P A R K',734,24,24);
  write('CBK  07',733,130,124,dark,false);
  write('A P E X',734,278,117);
  write('M O T O R S P O R T',734,378,40,yellow);
  write('CBK',737,519,206);
  write('T U R B O',765,689,86);
  write('07',751,887,228);
  ctx.save();ctx.translate(252,727);
  for(let i=0;i<2;i++){
    ctx.save();ctx.rotate(-.54);
    for(const letter of 'APEX GT'){
      write(letter,0,-223,34);ctx.rotate(.18);
    }
    ctx.restore();ctx.rotate(PI);
  }
  ctx.restore();
  const area=(x,y,w,h)=>[(x+1)/1024,1-(y+h-1)/1024,(w-2)/1024,(h-2)/1024];
  function sticker(region,f,n=1,k=1){patch(decal,0xffffff,seq(0,1,n),seq(0,1,k),f,false,region)}

  // Z profile: body half-width, hood height, shoulder ridge.
  const profile=[
    [-2.00,.846,.623,.61],[-1.91,.922,.672,.68],[-1.67,.979,.716,.773],
    [-1.27,1,.753,.848],[-.92,.968,.77,.819],[-.58,.906,.776,.777],
    [.12,.913,.79,.78],[.66,.966,.802,.819],[1.23,1.022,.847,.889],
    [1.65,1.017,.862,.875],[1.91,1,.862,.86],[2.01,.937,.817,.81]
  ];
  function curve(z,k){
    let i=0;
    while(i<profile.length-2 && z>profile[i+1][0]) i++;
    const a=profile[max(i-1,0)],b=profile[i],c=profile[i+1],d=profile[min(profile.length-1,i+2)];
    const l=c[0]-b[0],t=(z-b[0])/l;
    return mix(b[k],c[k],t*t*(3-2*t)) + l*t*(1-t)*((c[k]-a[k])/(c[0]-a[0])*(1-t)-(d[k]-b[k])/(d[0]-b[0])*t);
  }
  const w=z=>curve(z,1), spine=z=>curve(z,2), ridge=z=>curve(z,3);
  const arch=z=>{
    const t=abs(abs(z)-1.265);
    return t<.401?.35+sqrt(.401**2-t*t):max(.174,.35-(t-.401)*3.9);
  };
  const edge=(z,h)=>w(z)-max(0,.52-h)*.076;
  const side=(s,z,h,out=0)=>[s*(edge(z,h)+out),h,z];
  function deck(x,z){
    const a=abs(x)/w(z), t=min(1,a/.83),r=max(0,a-.837)/.163;
    return [x,mix(spine(z),ridge(z),t*t*t)-.071*(1-sqrt(max(0,1-r*r))),z];
  }
  const zs=[...new Set([...seq(-2,2.01,31), ...[-1.265,1.265].flatMap(z=>[z-.455,z+.455,...seq(-PI/2,PI/2,15).map(a=>z+.401*sin(a))])])].sort((a,b)=>a-b);
  box(trim,ink,[0,.224,0],[1.45,.174,3.91]);
  box(trim,0x07070b,[0,.469,0],[1.396,.398,3.473]);
  function stripe(x){return x<.029?red:x<.126?white:red}
  const stripes=[0,.029,.126,.228];
  for(const s of [-1,1]){
    for(let i=0;i<stripes.length-1;i++)patch(paint,stripe(stripes[i]),stripes.slice(i,i+2),zs,(x,z)=>deck(s*x,z),s>0);
    patch(paint,red,[.228,.4,.59,.71,.81,.9,.95,.98,.995,1],zs,(a,z)=>deck(s*(a<.3?a:a*w(z)),z),s>0);
    const skin=(a,z)=>side(s,z,mix(arch(z),ridge(z)-.071,a));
    patch(paint,red,[0,.27,.46,.7,1],zs,skin,s<0);
    patch(trim,ink,[0,1],zs,(a,z)=>[s*(edge(z,arch(z))-.25*a),arch(z),z],s<0);
    for(const axle of [-1.265,1.265]){
      const hoop=seq(-PI/2,PI/2,19).map(a=>side(s,axle+.402*sin(a),.35+.402*cos(a),.005));
      line(trim,ink,[side(s,axle-.45,.173),...hoop,side(s,axle+.45,.173)],.018);
    }
    // Door relief, side scoop and cutouts.
    box(trim,ink,[s*.884,.157,.006],[.14,.09,1.68]);
    box(paint,red,[s*.955,.19,.02],[.04,.024,1.64]);
    const panel=(z0,z1,h0,h1,mat,col,out)=>patch(mat,col,[0,1],seq(z0,z1,12),(a,z)=>side(s,z,mix(h0,h1,a),out),s<0);
    panel(-.8,.81,.203,.285,trim,ink,.009);
    panel(-.8,.81,.28,.30,paint,gold,.011);
    panel(-.8,.81,.315,.33,paint,white,.011);
    for(let i=0;i<4;i++){
      const z=-.78+.057*i;
      line(trim,ink,[side(s,z,.433,.006),side(s,z+.064,.663,.006)],.015);
    }
    for(const dz of [-.457,.365])line(trim,0x581710,[side(s,dz,.724,.005),side(s,dz-.04,.54,.005),side(s,dz,.3,.005)],.005);
    box(trim,ink,[s*.923,.646,.24],[.036,.028,.139]);
    patch(trim,ink,[0,1],seq(0,1,8),(a,t)=>side(s,.432+.338*t,mix(.342+.126*t,.7-.009*t,a),.012),s<0);
    for(let i=0;i<3;i++)line(trim,steel,seq(.02,.98,5).map(t=>side(s,.432+.338*t,.44+.081*i+.06*t,.018)),.006);
    sticker(area(0,0,432,408),(u,v)=>side(s,-.166+s*(.5-u)*.371,.356+.348*v,.009),8,3);
    sticker(area(454,207,558,204),(u,v)=>side(s,.197+s*(.5-u)*.282,.439+.104*v,.01),4);
    // Pop-up driving lamps, aluminum reflectors and ribbed glass.
    box(trim,ink,[s*.608,.743,-1.66],[.37,.182,.264],.205);
    const sideMarker=(h,z)=>side(s,z,h,.006);
    patch(trim,ink,[.423,.493],[-1.874,-1.726],sideMarker,s<0);
    patch(lights,0xff8b24,[.436,.481],[-1.86,-1.741],(h,z)=>side(s,z,h,.011),s<0);
    box(paint,red,[s*.608,.829,-1.657],[.384,.028,.337],.205);
    box(alloy,steel,[s*.608,.751,-1.794],[.32,.143,.031],-.09);
    box(lights,0xffe8ba,[s*.608,.751,-1.813],[.294,.127,.012],-.09);
    box(lights,0xfffdeb,[s*.608,.752,-1.822],[.188,.092,.01],-.09);
    for(let i=0;i<11;i++)box(lights,0xffefa6,[s*(.481+.0252*i),.751,-1.829],[.003,.121,.005],-.09);
    for(const x of [.395,.825])line(trim,0x621809,seq(-1.938,-1.434,7).map(z=>{
      const p=deck(s*x,z);p[1]+=.002;return p;
    }),.004);
    line(trim,0x621809,seq(.001,.829,8).map(x=>{const p=deck(s*x,-1.942);p[1]+=.002;return p}),.004);
    for(let i=0;i<4;i++){
      const z=-1.409+i*.065;
      line(trim,ink,seq(.377,.637,6).map(x=>{const p=deck(s*x,z+.065*x);p[1]+=.006;return p}),.017);
    }
    // Swept mirrors.
    rod(trim,ink,[s*.737,.827,-.491],[s*.956,.882,-.558],.031);
    add(new T.SphereGeometry(1,12,8).scale(.118,.056,.087).translate(s*.972,.901,-.56),paint,red);
    add(new T.SphereGeometry(1,12,6).scale(.099,.042,.023).translate(s*.972,.902,-.491),glass,steel);
  }


  // Compound-curved windshield, roof and vented rear canopy.
  const cab=[
    [-1.11,.787,.739,.72],[-.926,.758,.883,.815],[-.391,.681,1.246,1.173],[-.246,.655,1.294,1.223],
    [-.038,.643,1.32,1.253],[.38,.641,1.313,1.249],[.578,.662,1.284,1.219],
    [1.006,.711,1.102,1.049],[1.535,.786,.824,.797]
  ];
  function roof(i,t,x){
    const a=cab[i],b=cab[i+1],lerp=k=>mix(a[k],b[k],t);
    const z=lerp(0), q=x/lerp(1);
    return [x,mix(lerp(2),lerp(3),q*q*q*q),z];
  }
  for(let i=0;i<cab.length-1;i++){
    const wind=i<3,rear=i>5;
    for(const s of [-1,1]){
      const P=(u,v)=>roof(i,v,u*s*mix(cab[i][1],cab[i+1][1],v));
      if(wind||rear){
        patch(glass,0x1c3045,seq(0,.927,10),[0,.5,1],P,s>0);
        patch(trim,ink,[.927,.96],[0,1],P,s>0);
        patch(paint,red,[.96,1],[0,1],P,s>0);
      }else{
        for(let j=0;j<stripes.length-1;j++)patch(paint,stripe(stripes[j]),stripes.slice(j,j+2),[0,1],(x,t)=>roof(i,t,s*x),s>0);
        patch(paint,red,[.228,.314,.466,.556,.615,0],[0,1],(x,t)=>x?roof(i,t,s*x):P(1,t),s>0);
      }
      const edgePoint=(h,t)=>{
        const [x,y,z]=P(1,t);
        return [mix(s*.82,x,h),mix(deck(.82,z)[1]-.023,y,h),z];
      };
      if(i<6){
        patch(trim,ink,[0,.106],[0,1],edgePoint,s<0);
        const bPillar=i===5, bars=bPillar?[0,.225,.53,1]:[0,1];
        for(let b=0;b<bars.length-1;b++){
          const pillar=bPillar&&b===1;
          patch(pillar?trim:glass,pillar?ink:0x14283c,[.106,.58,.938],bars.slice(b,b+2),edgePoint,s<0);
        }
        patch(paint,red,[.938,1],[0,1],edgePoint,s<0);
      }else{
        patch(paint,red,[0,.3,.8,1],[0,1],edgePoint,s<0);
      }
    }
  }
  for(let i=0;i<7;i++){
    const z=.696+i*.116,y=1.322-(z-.578)*.469;
    box(trim,ink,[0,y,z],[1.25+(z-.71)*.202,.026,.097],.209);
  }
  for(const s of [-1,1]) rod(trim,ink,[s*.584,1.253,.652],[s*.654,.886,1.472],.024);
  // Front bumper and pointed ramp. Both leading edges sweep back to the wheels.
  box(paint,red,[0,.409,-1.935],[1.746,.397,.14]);
  box(trim,ink,[0,.372,-2.003],[1.62,.213,.059]);
  box(trim,ink,[0,.153,-1.869],[1.823,.048,.45]);
  for(let i=0;i<stripes.length-1;i++)for(const s of [-1,1])
    patch(paint,stripe(stripes[i]),stripes.slice(i,i+2),[0,1],(x,t)=>[s*x,.466+.157*t,-2.009],s>0);

  for(const s of [-1,1]){
    box(paint,red,[s*.863,.417,-1.902],[.125,.39,.173],0,-s*.235);
    box(trim,ink,[s*.677,.526,-2.011],[.367,.123,.044]);
    box(lights,0xffddb3,[s*.647,.526,-2.036],[.218,.072,.016]);
    box(lights,0xff8c13,[s*.793,.526,-2.035],[.074,.072,.021]);
    const ramp=(x,t)=>[s*x,.049+.421*t,-2.55+.24*x+.591*t];
    patch(alloy,0x8492a6,[.001,.794],[0,1],ramp,s>0);
    patch(trim,ink,[0,.806],[0,1],(x,t)=>[s*x,.028+.021*t,-2.55+.24*x],s<0);
    patch(trim,ink,[0,1],[0,1],(a,t)=>[s*.795,mix(.038,.049+.421*t,a),-2.36+.591*t],s<0);
    for(const x of [.063,.713]){
      const crest=(x>.5?.793:.001);
      function rib(u,t){
        const p=ramp(mix(x,crest,u),t); p[1]+=.071*u*t; return p;
      }
      patch(alloy,0xceced5,[0,1],[0,.89],rib,(x>.5)===(s>0));
    }
    for(let i=0;i<3;i++){
      const p=ramp(.672,.122+i*.197);p[1]+=.008;
      box(trim,coal,p,[.022,.012,.022],-.615);
    }
    rod(paint,red,ramp(.797,0),ramp(.797,.942),.029);
    rod(alloy,white,ramp(0,0),ramp(.807,0),.02);
    rod(paint,red,ramp(.811,.177),[s*.929,.18,-1.688],.038);
    box(paint,red,[s*.911,.197,-1.79],[.09,.081,.339]);
  }
  // Rear fascia, flying wing and diffuser.
  box(trim,ink,[0,.455,1.908],[1.892,.522,.212]);
  box(paint,red,[0,.73,1.959],[1.86,.144,.107]);
  box(trim,0x17151d,[0,.66,2.017],[1.834,.203,.036]);
  box(paint,red,[0,.484,2.012],[1.9,.121,.106]);
  box(trim,ink,[0,.284,2.004],[1.86,.177,.088]);
  box(alloy,coal,[0,.173,2.016],[1.837,.055,.177],-.093);
  box(trim,ink,[0,.423,2.081],[.528,.218,.084]);
  sticker(area(452,0,560,200),(u,v)=>[(u-.5)*.46,.335+v*.17,2.129]);
  sticker(area(513,411,466,210),(u,v)=>[(u-.5)*.179,.622+v*.079,2.043]);
  box(trim,ink,[0,1.073,1.864],[1.929,.052,.247],-.173);
  box(trim,ink,[0,1.114,1.976],[1.933,.041,.051],-.23);
  box(alloy,steel,[0,1.128,1.998],[1.908,.009,.011]);
  for(const s of [-1,1]){
    box(paint,red,[s*.918,.515,1.959],[.095,.542,.134],0,-s*.21);
    box(paint,red,[s*.92,.222,1.891],[.112,.086,.412]);
    box(trim,ink,[s*.96,1.102,1.858],[.029,.161,.365],-.159);
    sticker(area(549,770,427,243),(u,v)=>[s*.976,1.049+v*.104,1.856+s*(.5-u)*.181]);
    box(trim,ink,[s*.457,.933,1.819],[.063,.309,.082],.392);
    box(alloy,coal,[s*.457,.927,1.88],[.057,.221,.052],-.337);
    for(let i=0;i<stripes.length-1;i++){
      patch(paint,stripe(stripes[i]),stripes.slice(i,i+2),[0,1],(x,t)=>[x*s,.748+t*.065,2.018],s<0);
      patch(paint,stripe(stripes[i]),stripes.slice(i,i+2),[0,1],(x,t)=>[x*s,1.079+t*.044,1.737+t*.248],s>0);
    }
    for(const t of [-1,1]){
        box(trim,0x750915,[s*.542,.656+t*.038,2.042],[.698,.053,.031]);
        box(tail,0xff2516,[s*.542,.656+t*.038,2.062],[.68,.034,.013]);
        box(tail,0xff7256,[s*.542,.658+t*.038,2.071],[.67,.008,.005]);
    }
    for(let i=0;i<3;i++){
      box(trim,ink,[s*(.148+i*.129),.192,2.078],[.021,.127,.195],-.21);
      box(trim,coal,[s*(.307+i*.206),.659,2.073],[.016,.127,.009],0,0,-s*.296);
      box(alloy,0x5a5050,[s*.37,.264+i*.051,2.049],[.212,.01,.036]);
    }
    // Rolled exhaust lips and recessed dark bores.
    for(let i=0;i<2;i++){
      const x=s*(.599+i*.188),y=.292;
      rod(alloy,steel,[x,y,2.014],[x,y,2.133],.086,20);
      rod(trim,0x08070a,[x,y,2.131],[x,y,2.135],.07,20);
      add(new T.TorusGeometry(.079,.008,6,20).translate(x,y,2.135),alloy,0xb8c8ce);
    }
    if(s<0)sticker(area(454,207,558,204),(u,v)=>[s*.63+(u-.5)*.21,.448+.074*v,2.07]);
    else sticker(area(509,626,507,121),(u,v)=>[s*.63+(u-.5)*.237,.459+.055*v,2.07]);
  }
  box(tail,0xff3b2e,[0,1.067,2],[.312,.026,.024]);
  // Soft halos do not require a bloom pass.
  const haloCanvas=document.createElement('canvas');haloCanvas.width=haloCanvas.height=64;
  const hc=haloCanvas.getContext('2d'),h=hc.createRadialGradient(32,32,0,32,32,32);
  h.addColorStop(0,'#fff');h.addColorStop(.48,'#ffffff5a');h.addColorStop(1,'#ffffff00');
  hc.fillStyle=h;hc.fillRect(0,0,64,64);
  const halos=new T.MeshBasicMaterial({map:new T.CanvasTexture(haloCanvas),transparent:true,depthWrite:false,vertexColors:true,blending:T.AdditiveBlending});
  for(const s of [-1,1]){
    add(new T.PlaneGeometry(.684,.483).rotateY(PI).translate(s*.608,.755,-1.863),halos,0xffbd62);
    add(new T.PlaneGeometry(1.174,.468).translate(s*.546,.66,2.089),halos,0xb8210d);
  }
  flush(body);

  // Share one deep-dish wheel. Its local +X axis always points outward.
  const wheelTemplate=new T.Group(), wheels=[];
  function axle(m,c,a,b,r,n=24){rod(m,c,[a,0,0],[b,0,0],r,n)}
  const tireSections=[[-.14,.244],[-.146,.308],[-.14,.329],[-.12,.346],[-.092,.351],[.092,.351],[.12,.346],[.14,.329],[.146,.31],[.147,.244]];
  patch(trim,0x191a20,tireSections,seq(0,TAU,32),([x,r],a)=>[x,r*cos(a),r*sin(a)],true);
  for(const x of [-.075,0,.075]){
    const band=new T.CylinderGeometry(.352,.352,.013,32,1,true).rotateZ(PI/2).translate(x,0,0);
    add(band,trim,0x080a0e);
  }
  axle(trim,0x252936,-.138,.123,.25,32);
  axle(alloy,steel,.113,.125,.194);
  axle(trim,0x3f434e,.125,.129,.14);
  axle(alloy,steel,.127,.165,.058,16);
  axle(trim,ink,.165,.17,.038,12);
  axle(alloy,red,.17,.177,.021,12);
  sticker(area(0,475,505,505), (u,v)=>[.148,(v-.5)*.678,(.5-u)*.678]);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    const radial=(x,r,t)=>[x,r*cos(t),r*sin(t)];
    const point=(r,x,t=0)=>radial(x,r,a+t);
    for(let j=0;j<2;j++){
      const p=point(.177,.126,j*.143);
      add(new T.CircleGeometry(.009,5).rotateY(PI/2).translate(...p),trim,ink);
    }
    if(i%2===0)rod(alloy,white,point(.045,.163),point(.045,.174),.009,6);
    const spokeFace=(s,r,x)=>point(r,x,s*(.007+.009*r)/r+.31*r);
    patch(alloy,0xd7dce1,[-1,1],[[.053,.163],[.127,.151],[.215,.156],[.238,.15]],(s,[r,x])=>spokeFace(s,r,x),true);
    for(const s of [-1,1]) patch(alloy,0x585e65,[.052,.205,.228],[.133,.153],(r,x)=>spokeFace(s,r,x),s<0);
  }
  for(const [r,t,c] of [[.235,.014,0xabb6c6],[.207,.005,gold],[.25,.005,0x4d4e58]]){
    if(r===.235)add(new T.TorusGeometry(r,t,5,32).rotateY(PI/2).translate(.146,0,0),alloy,c);
    else add(new T.RingGeometry(r-t,r+t,32).rotateY(PI/2).translate(.149,0,0),alloy,c);
  }
  flush(wheelTemplate);
  for(const s of [-1,1])for(const axleZ of [-1.265,1.265]){
    const pivot=new T.Group(),spin=wheelTemplate.clone();
    spin.rotation.y=s<0?PI:0;
    pivot.position.set(s*.858,.352,axleZ);
    pivot.add(spin);root.add(pivot);wheels.push({pivot,spin,s});
  }
  const blob=document.createElement('canvas');blob.width=blob.height=128;
  const shadow=blob.getContext('2d'),grad=shadow.createRadialGradient(64,64,4,64,64,64);
  grad.addColorStop(0,'rgba(0,0,8,.92)');grad.addColorStop(.63,'rgba(0,0,7,.69)');grad.addColorStop(1,'rgba(0,0,11,0)');
  shadow.fillStyle=grad;shadow.fillRect(0,0,128,128);
  function oval(x,z,w,l){add(new T.PlaneGeometry(w,l).rotateX(-PI/2).translate(x,.015,z),shadowMat,0xffffff)}
  const shadowMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:new T.CanvasTexture(blob),polygonOffset:true,polygonOffsetFactor:-1});
  oval(0,0,2.8,5.68);
  for(const {pivot} of wheels)oval(pivot.position.x,pivot.position.z,.721,1.338);
  flush(root);
  let previous=0;
  function update(dt,speed,steer,braking){
    const acceleration=dt>0?(speed-previous)/dt:0;
    previous=speed;
    const ease=1-Math.exp(-9*dt);
    for(const {pivot,spin,s} of wheels){
      if(pivot.position.z<0)pivot.rotation.y+=(-.451*steer-pivot.rotation.y)*ease;
      spin.rotateX(-s*speed*dt/.352);
    }
    body.rotation.z+=(steer*min(1,abs(speed)/12)*.018-body.rotation.z)*ease;
    body.rotation.x+=(max(-.005,min(.018,acceleration*.0013))-body.rotation.x)*ease;
    tail.color.setScalar(braking?3.65:1);
  }
  return {root,update};
}
