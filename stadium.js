// Static arena. The tiers, trusses, signs and crowd rows share a handful of
// vertex-coloured batches. All dimensions are in metres.
import * as T from 'three';

export function makeStadium() {
  const root = new T.Group();
  root.name = 'Apex Motorpark';
  let seed = 613;
  const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296;
  const pick = list => list[Math.floor(rand()*list.length)];
  const vec = (x,y,z) => new T.Vector3(x,y,z);
  const up = vec(0,1,0);
  const canvas = (w,h,paint,repeat=false) => {
    const sheet = document.createElement('canvas');
    sheet.width = w;
    sheet.height = h;
    paint(sheet.getContext('2d'),w,h);
    const tex = new T.CanvasTexture(sheet);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    if (repeat) tex.wrapS = T.RepeatWrapping;
    return tex;
  };

  // Individual rows of fans are cut out at the head and shoulders. Row
  // offsets vary between sections to break up repeating colours and poses.
  const crowd = canvas(2048,512,ctx => {
    const kits = ['#153565','#ef6526','#eee9d2','#1046ac','#222431','#5a68a3','#476ddc','#ffbf3d','#1a1a2f','#b03124','#8095ad','#187494','#4f71ae','#2d3452','#2b4677','#c4cbdb'];
    const skin = ['#9b5935','#f9c385','#613820','#dd9863','#e0ac89','#ae694b','#b67449'];
    function blob(x,y,a,b,col) {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.ellipse(x,y,a,b,0,0,Math.PI*2); ctx.fill();
    }
    ctx.lineCap = 'round';
    for (let j=0;j<4;j++) {
      ctx.save(); ctx.translate(0,128*j);
      ctx.beginPath(); ctx.rect(0,0,2048,128); ctx.clip();
      for (let i=0;i<32;i++) {
        const x=i*64+32+rand()*7-3, y=41+rand()*18;
        const col=pick(kits), face=pick(skin);
        blob(x,102,30,26,'#1a2134');
        if (rand()<.055) continue;
        for(let side of [-1,1]) {
          const arm=rand()<.25, ex=x+side*(arm?32:22), ey=y+(arm?-22:65)+rand()*8;
          ctx.beginPath();ctx.moveTo(x+side*14,y+25);ctx.lineTo(x+side*29,y+(arm?10:51));ctx.lineTo(ex,ey);
          ctx.lineWidth=12;ctx.strokeStyle=col;ctx.stroke();
          blob(ex,ey,6,7,face);
        }
        blob(x,y+54,24,40,col);
        blob(x-7,y+61,19,38,'#07102255');
        if(rand()<.4){
          ctx.textAlign='center';ctx.fillStyle='#ffffff88';ctx.font='bold 17px sans-serif';
          ctx.fillText(Math.floor(rand()*99),x,y+50);
        }
        blob(x,y+11,8,12,face);
        blob(x,y+19,13,6,'#08071166');
        blob(x,y,12,15,face);
        blob(x-5,y,7,14,'#11132e55');
        const cap=rand()<.3;
        blob(x,y-10,13,8,cap?pick(kits):pick(['#170f0c','#382319','#1a181e','#c18840']));
        if(cap) blob(x+4,y-7,14,3,'#080f27');
      }
      const shade=ctx.createLinearGradient(0,55,0,128);
      shade.addColorStop(0,'#09112600'); shade.addColorStop(1,'#05081bcf');
      ctx.fillStyle=shade;ctx.fillRect(0,55,2048,73);
      ctx.restore();
    }
  }, true);

  // One sign atlas, with one horizontal ribbon in each 128-pixel strip.
  const boards = canvas(1024,1024,ctx => {
    const bar=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
    const type=(s,x,y,h,c)=>{
      ctx.fillStyle=c;ctx.font='900 '+h+'px "Arial Black",Arial,sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.2,1,0,0);
      ctx.strokeStyle=c;ctx.lineWidth=h*.025;ctx.strokeText(s,0,0);ctx.fillText(s,0,0);
      ctx.restore();
    };
    function marks(x,y,width,height,step,c) {
      ctx.save();ctx.translate(x,y);ctx.transform(1,0,-.37,1,0,0);
      for(let k=0;k<3;k++)bar(step*k,0,width,height,c);
      ctx.restore();
    }
    const navy='#0a1434', ice='#effdff', red='#ff4f1b', gold='#ffcf46';
    for(let i=0;i<8;i++){
      ctx.save();
      ctx.translate(0,i*128);
      ctx.beginPath();ctx.rect(0,0,1024,128);ctx.clip();
      bar(0,0,1024,128,[navy,'#2145be',red,navy,'#13255b','#1d42af',navy,red][i]);
      for(let x=-4;x<1030;x+=10)marks(x,0,1,128,3,'#080d1b16');
      switch(i){
        case 0:
          marks(73,12,22,104,33,red);marks(915,12,22,104,33,red);
          type('APEX',312,70,100,ice);type('MOTORPARK',669,68,60,gold);
          break;
        case 1:
          for(const x of [0,512]){
            marks(x+82,19,22,90,31,gold);
            type('C B K',x+300,70,98,ice);
          } break;
        case 2:
          marks(34,0,67,128,90,gold);marks(772,0,67,128,90,gold);
          type('APEX',513,72,115,navy); break;
        case 3:
          for(let x=0;x<1024;x+=256)marks(x+60,9,45,110,57,'#448fff');
          bar(0,0,1024,4,'#acdfff');bar(0,124,1024,4,'#acdfff');break;
        case 4:
          type('P I T    L A N E',512,66,88,ice);
          marks(79,16,26,96,37,red);marks(896,16,26,96,37,red);break;
        case 5:
          marks(47,0,30,128,41,red);marks(900,0,30,128,41,red);
          type('MOTORPARK',512,69,99,ice);break;
        case 6:
        case 7:
          // Night suites. Different room depths reveal different amounts
          // of ceiling and spill light through the mullions.
          bar(0,0,1024,128,'#0b1729');
          for(let j=0;j<8;j++) {
            const x=j*128+3, dark=rand()<.31;
            const lamp=pick(['#a0c8ff','#ffc887','#ffeece','#b2ceff']);
            const gradient=ctx.createLinearGradient(0,8,0,112);
            gradient.addColorStop(0,lamp);gradient.addColorStop(1,'#1a2140');
            bar(x,7,122,114,gradient);
            bar(x,7,122,26,'#0a122975');
            bar(x+7,29,106,5,'#fffbe7');
            for(let p=0;p<4;p++) {
              const pos=x+rand()*95, y=58+rand()*24;
              bar(pos,y,25,49,'#1a2234');
              bar(pos+6,y-14,13,15,'#1a2234');
            }
            bar(x,7,122,112,dark?'#112439c4':'#101e3a7d');
            bar(x,7,122,5,'#294064');bar(x,97,122,24,'#08122a9d');
          }
          break;
      }
      for(let y=0;y<128;y+=6) bar(0,y,1024,1,'#070c201c');
      ctx.restore();
    }
  });

  const lamps = canvas(1024,512,(ctx,w,h)=>{
    ctx.fillStyle='#2e405c';ctx.fillRect(0,0,w,h);
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){
      const x=(i+.5)*w/12, y=(j+.5)*h/6;
      const b=ctx.createRadialGradient(x,y,8,x,y,48);
      b.addColorStop(0,'#ffffff');b.addColorStop(.52,'#f4ffff');
      b.addColorStop(.69,'#b7edff');b.addColorStop(1,'#385277');
      ctx.fillStyle=b;ctx.fillRect(x-41,y-41,82,82);
    }
  });
  const aura=canvas(256,256,ctx=>{
    const g=ctx.createRadialGradient(128,128,0,128,128,128);
    g.addColorStop(0,'#e6ffffed'); g.addColorStop(.21,'#9ec8ff7a');
    g.addColorStop(.49,'#7baaff32');g.addColorStop(1,'#5378fe00');
    ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
  });

  const batches = [];
  function batch(name,material) {
    const b={name,material,p:[],uv:[],c:[],ix:[]};
    batches.push(b);return b;
  }
  const solid=batch('Arena structure',{});
  const fans=batch('Crowd',{map:crowd,alphaTest:.45});
  const led=batch('Advertising',{map:boards});
  const light=batch('Tower lights',{map:lamps, fog:false});
  const glows=batch('Halos',{map:aura,blending:T.AdditiveBlending,transparent:true,depthWrite:false,fog:false});
  const shadow=batch('Trackside contact shadows',{map:aura,transparent:true,depthWrite:false,opacity:.8,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});

  const ink = new T.Color();
  function quad(batch,a,b,c,d,color,u=0,v=0,w=1,h=1){
    const {p,uv,ix,c:rgb}=batch;
    const n=p.length/3;
    ink.set(color);
    p.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,d.x,d.y,d.z);
    for(let i=0;i<4;i++)rgb.push(ink.r,ink.g,ink.b);
    uv.push(u,v,w,v,w,h,u,h);
    ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  const fill=(a,b,c,d,color)=>quad(solid,a,b,c,d,color);
  const sign=(a,b,c,d,j)=>quad(led,a,b,c,d,0xffffff,0,1-(j+1)/8+.002,1,1-j/8-.002);
  // Closed beams are reserved for silhouette elements. Smaller lattice
  // members use a single strip with a stable normal across each face.
  function beam(a,b,width,col,cross=up) {
    const along=b.clone().sub(a).normalize();
    let tangent = vec().crossVectors(along,cross);
    if(tangent.lengthSq()<.0001)tangent=vec(1,0,0);
    tangent.normalize().multiplyScalar(width*.5);
    fill(a.clone().sub(tangent),b.clone().sub(tangent),b.clone().add(tangent),a.clone().add(tangent),col);
  }
  function strut(a,b,width,col,edge=0x516385) {
    const along=b.clone().sub(a).normalize();
    const bi=vec().crossVectors(along, Math.abs(along.y)>.998?vec(0,0,1):up).normalize().multiplyScalar(width*.5);
    const normal=vec().crossVectors(bi,along);
    const corners=[bi.clone().add(normal),bi.clone().sub(normal),bi.clone().add(normal).negate(),bi.clone().sub(normal).negate()];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      fill(a.clone().add(corners[i]),a.clone().add(corners[j]),b.clone().add(corners[j]),b.clone().add(corners[i]),i===0?edge:col);
    }
  }
  // Perimeter sections expand radially through the bends. Each sample
  // stores a position on the inner wall and its local outward direction.
  const polar=(x,z,ang)=>({x,z,dx:Math.sin(ang),dz:-Math.cos(ang)});
  const segments=[];
  for(let side=0;side<4;side++){
    const end=side%2===0, count=end?5:11, angle=side*Math.PI/2;
    const az=Math.cos(angle), ax=Math.sin(angle);
    const length=end?36:103;
    const p = u=>polar(ax*(end?63.5:30)+az*(u-.5)*length,
      -45.5-az*(end?63.5:30)+ax*(u-.5)*length,angle);
    for(let i=0;i<count;i++)segments.push({a:p(i/count),b:p((i+1)/count),side,i,end,long:!end,portal:end?i===2:i===2||i===8});
    const k=p(1);
    const arc=t=>{
      const h=angle+t*Math.PI/2;
      return polar(k.x+12*(Math.sin(h)-ax),k.z-12*(Math.cos(h)-az),h);
    };
    for(let j=0;j<3;j++)segments.push({a:arc(j/3),b:arc((j+1)/3),side,i:j,bend:true});
  }

  const flash=[];
  segments.forEach(({a,b,side,end,long,portal,bend,i},k)=>{
    const at=(u,d,y)=>vec(
      a.x+(b.x-a.x)*u+(a.dx+(b.dx-a.dx)*u)*d,y,
      a.z+(b.z-a.z)*u+(a.dz+(b.dz-a.dz)*u)*d);
    const span=(d,h,d2,h2,col,l=0,r=1)=>fill(at(l,d,h),at(r,d,h),at(r,d2,h2),at(l,d2,h2),col);
    const ad=(d,h,H,j,l=.012,r=.988)=>sign(at(l,d,h),at(r,d,h),at(r,d,H),at(l,d,H),j);
    const edge=(d,y,size,color)=>span(d,y,d,y+size,color);
    if (!portal) {
      span(0,-.1,0,1.54,0x182540);
      quad(shadow,at(0,0,.026),at(1,0,.026),at(1,-2.35,.026),at(0,-2.35,.026),
        0x08132b,.49,.54,.51,1);
      edge(-.04,.02,.12,0x45639b);
      ad(-.035,.26,1.34,[0,1,3,2,0,3,1,5][k%8]);
      edge(-.05,1.43,.12,0x8eabda);
    } else {
      span(5.2,-.1,5.2,4.1,0x060911);
      span(-.12,.018,5.2,.018,0x172034);
      span(-.12,3.96,5.2,3.96,0x172034);
      span(-.1,3.3,-.1,4.19,0x2e3e5c);
      ad(-.15,3.38,4.11,long?4:1);
      for(const u of [0,1]) {
        const s=u?-.14:.14;
        span(-.12,0,-.12,3.4,0x32405e,u,u+s);
        span(-.15,0,-.15,.81,0xf74916,u,u+s);
        fill(at(u+s,-.12,0),at(u+s,5.2,0),at(u+s,5.2,3.5),at(u+s,-.12,3.5),0x0d1626);
        for(let t=0;t<4;t++){
          const q=u+s*1.03;
          strut(at(q,t*1.28,.17),at(q,t*1.28,3.27),.072,0xffae49,0xff6313);
          strut(at(.15,t*1.28,3.24),at(.85,t*1.28,3.24),.055,0xffd399,0xffe0c6);
        }
      }
    }
    for(let tier=0;tier<2;tier++) {
      const start=portal&&!tier?5:0;
      const sy=tier?8.95:1.55, sd=tier?10.9:.55, rise=tier?.55:.47;
      const depth=.775;
      for(let row=start;row<12;row++) {
        const d=sd+row*depth, y=sy+rise*row;
        const len=at(0,d,0).distanceTo(at(1,d,0));
        const gap=.48/len;
        span(d,y,d+depth,y,0x111931);
        span(d+depth,y,d+depth,y+rise,0x222d49);
        span(d,y+.009,d+depth,y+.009,0x617394,0,gap);
        span(d+depth-.003,y,d+depth-.003,y+rise,0x36496d,0,gap);
        span(d,y+.009,d+depth,y+.009,0x617394,1-gap,1);
        span(d+depth-.003,y,d+depth-.003,y+rise,0x36496d,1-gap,1);
        const j=Math.floor(rand()*4);
        const u=rand(), v=.75-.25*j;
        const h=1.02+.14*rand();
        const warmth=Math.max(0,-a.dx*.45-a.dz*.55);
        const intensity=tier ? (long?.16:.25)+.12*(1-row/12) : .35+.3*Math.sin(row/11*Math.PI);
        const col=new T.Color(0xb6ccff).lerp(new T.Color(0xffc3ac),warmth*.36).multiplyScalar(intensity);
        quad(fans,at(gap,d+.35,y),at(1-gap,d+.35,y),at(1-gap,d+.39,y+h),at(gap,d+.39,y+h),col,
          u,v+.004,u+(len-.96)/17.92,v+.246);
        if(rand()<.23) flash.push(at(gap+rand()*(1-2*gap),d+.28,y+.64));
      }
      // Hand rails and step edges.
      const low=sd+depth*start;
      const py=sy+rise*start;
      const high=sd+depth*12;
      const ey=sy+rise*12;
      strut(at(0,low,py+.69),at(0,high,ey+.69),.065,0x627493,0xb4c3d8);
      for(let r=start;r<13;r+=3)strut(at(0,sd+r*depth,sy+r*rise),at(0,sd+r*depth,sy+r*rise+.7),.045,0x516486);
      if(start)span(0,4.17,low,py,0x2c3954);
      else span(sd-.55,sy,sd,sy,0x1c2945);
    }
    // The intermediate ribbon and press boxes.
    span(9.85,7.185,10.37,7.185,0x10192d);
    span(10.32,7.17,10.32,8.96,0x111b30);
    ad(10.26,7.4,8.57,[3,0,2,1,5,3,1,0][(k+4)%8],.006,.994);
    edge(10.24,7.32,.055,0x7199ff);
    edge(10.24,8.66,.08,0xc1edff);
    edge(10.28,8.8,.1,0x5973a7);
    span(20.2,15.54,20.2,16.52,0x233458);
    edge(20.17,16.28,.1,0x7388b4);
    edge(20.16,16.45,.11,0xfd7038);
    if(long) {
      span(20.2,16.5,20.2,19.85,0x111931);
      ad(20.13,16.99,19.47,i%2?6:7);
      edge(20.08,16.85,.1,0x607599);
      edge(20.08,19.56,.1,0x425876);
      edge(20,19.74,.055,0xb3dfff);
      // Shaded cantilevered roof with an exposed triangular steel lattice.
      span(7.25,20.91,13.5,20.55,0x13233c);
      span(13.5,20.55,22.1,19.74,0x0e1729);
      span(7.25,20.91,7.25,21.32,0x536584);
      span(7.25,21.32,22.1,20.15,0x253652);
      edge(7.22,20.87,.12,0xf49c54);
      span(7.35,20.77,7.35,20.83,0xccedff,.045,.955);
      strut(at(0,20.87,15.1),at(0,19.5,19.9),.32,0x243857);
      strut(at(0,20.5,17.1),at(0,13.1,19.94),.22,0x2d476b);
      const node=(t,top)=>at(0,7.3+14.7*t,20.86-1.18*t-(top?0:.36+1.35*t));
      for(let j=0;j<8;j++)beam(node(j/8,j%2),node((j+1)/8,1-j%2),.12,0x486181,vec(0,0,1));
      for(const top of [0,1])strut(node(0,top),node(1,top),.13,0x60749a);
      for(let q=0;q<3;q++){
        const d=8+4.9*q;
        strut(at(0,d,20.48-.078*(d-8)),at(1,d,20.48-.078*(d-8)),.11,0x283a53);
      }
      for(let j=0;j<6;j++){
        const u=(j+.5)/6;
        span(7.64,20.36,7.64,20.63,0xecffff,u-.052,u+.052);
      }
      if(i%2===0) {
        const pack=(target,w,h,d,c)=>quad(target,at(.5-w,d,20.04-h),
          at(.5+w,d,20.04-h),at(.5+w,d,20.04+h),at(.5-w,d,20.04+h),c);
        pack(solid,.32,.89,6.92,0x2d4969);
        pack(light,.302,.73,6.89,0xebfaff);
        pack(glows,.79,3.56,6.8,0xbcdfff);
        pack(glows,1.23,.68,6.77,0x6584a3);
      }
    } else if(bend && i!==1) {
      const height=19.7+rand()*1.1;
      strut(at(.47,20.55,16.52),at(.47,20.55,height+.05),.16,0x253550,0x687998);
      const piece=(u,t)=>at(.47+t*.23,20.55+.34*Math.sin(t*6+k),height-1.64*u-.23*t+.2*Math.sin(t*6+k));
      for(let j=0;j<8;j++){
        for(let r=0;r<4;r++) {
          const checks = ((i===0) === (side%2===0)) ? [0x132950,0xf5faff] : [0xe33e11,0xffd051];
          const fabric = new T.Color(checks[(j+r)%2]).multiplyScalar(.84+.16*Math.sin(j*.9+k));
          fill(piece(r/4,j/8),piece(r/4,(j+1)/8),piece((r+1)/4,(j+1)/8),piece((r+1)/4,j/8),fabric);
        }
      }
    }
  });
  // Main gantries over each goal. The central wordmark sits above the posts.
  for(const s of [-1,1]) {
    const point=(x,y,d=0)=>vec(-s*x,y,-45.5+s*(84.8+d));
    for(const x of [-9,9]){
      strut(point(x,15.2,.4),point(x,21.9,.4),.46,0x10203d);
      strut(point(x,16.1,.4),point(x*.52,20,.4),.24,0x394d69);
    }
    const card=(w,y,h,d,color)=>fill(point(-w,y,d),point(w,y,d),point(w,y+h,d),point(-w,y+h,d),color);
    card(12.24,16.65,5.6,0,0x07132c);
    card(12.14,16.75,5.41,-.04,0x3356ad);
    card(12,16.86,5.18,-.08,0x0a1434);
    card(12,16.89,.125,-.12,0xff642c);
    card(12,21.84,.125,-.12,0x85dbff);
    sign(point(-11.92,17.24,-.12),point(11.92,17.24,-.12),point(11.92,21.73,-.12),point(-11.92,21.73,-.12),0);
    for(let i=0;i<24;i++){
      const x=i-12;
      beam(point(x,22.31),point(x+1,23.17),.1,0x617493,vec(0,0,1));
      beam(point(x+1,22.31),point(x,23.17),.1,0x617493,vec(0,0,1));
    }
    strut(point(-12,23.17),point(12,23.17),.14,0x22314d);
    strut(point(-12,22.28),point(12,22.28),.14,0x22314d);
  }

  // Tilting light boxes face the field. Each includes a hard emitter,
  // a local lens flare and a much larger soft envelope.
  for(const sx of [-1,1])for(const sz of [-1,1]) {
    const base=vec(sx*38.4,0,-45.5+sz*73.7);
    const front=vec(-sx*.6,0,-sz*.8);
    const across=vec().crossVectors(up,front);
    const spot=(x,y,z)=>base.clone().addScaledVector(across,x).addScaledVector(up,y).addScaledVector(front,z);
    const post=(j,t)=>{
      const w=1.66-.9*t;
      return spot(((j===0||j===3)?1:-1)*w,9+18.1*t,(j<2?1:-1)*w-1.8);
    };
    for(let i=0;i<4;i++){
      strut(post(i,0),post(i,1),.24,0x1c304e,0x738aad);
      const next=(i+1)%4;
      const cross=i%2?across:front;
      for(let k=0;k<8;k++){
        const a=k/8,b=(k+1)/8;
        beam(post(i,a),post(next,b),.12,0x415678,cross);
        beam(post(next,a),post(i,b),.12,0x314462,cross);
        beam(post(i,a),post(next,a),.12,0x7a8eaa,up);
      }
    }
    const lamp=(x,y,z)=>spot(x,27.1+y*.946-z*.325,1.2+y*.325+z*.946);
    const box=(batch,w,h,z,col)=>quad(batch,lamp(-w,-h,z),lamp(w,-h,z),lamp(w,h,z),lamp(-w,h,z),col);
    box(solid,5.02,2.65,0,0x3e608a);
    box(light,4.8,2.4,.04,0xffffff);
    box(glows,13,9,.075,0xb3d9ff);
    box(glows,22,19,.09,0x5273a4);
    box(glows,16,.9,.1,0x839ecb);
    for(const s of [-1,1]){
      strut(lamp(s*4.92,2.5,-.22),lamp(s*4.92,-2.5,-.22),.34,0x34476a);
      strut(lamp(4.86,s*2.5,-.18),lamp(-4.86,s*2.5,-.18),.31,0x40567f);
      strut(spot(s,22,-.92),lamp(s*4,-2.22,-.33),.24,0x263658);
      strut(spot(s,25,-.92),lamp(s*3.5,1.55,-.33),.24,0x263658);
    }
  }

  // Trackside dugouts and orange cones outside the driving surface.
  for(const sx of [-1,1])for(const z0 of [-80,-44,-9]) {
    const p=(x,y,z)=>vec(sx*(27+x),y,z0+z);
    for(const z of [-4.5,-1.5,1.5,4.5])
      quad(shadow,p(-1.45,.028,z-3.75),p(-1.45,.028,z+3.75),p(4.5,.028,z+3.75),p(4.5,.028,z-3.75),0x05081a);
    for(const z of [-5.5,0,5.5]) {
      strut(p(2.19,.02,z),p(1.94,2.5,z),.11,0x8b9cba);
      strut(p(1.94,2.5,z),p(-.24,2.75,z),.095,0x6784aa);
    }
    fill(p(2.17,.03,-5.5),p(2.17,.03,5.5),p(1.97,2.5,5.5),p(1.97,2.5,-5.5),0x172949);
    fill(p(1.97,2.5,-5.5),p(1.97,2.5,5.5),p(-.24,2.75,5.5),p(-.24,2.75,-5.5),0x2d4c7e);
    fill(p(-.24,2.46,-5.5),p(-.24,2.46,5.5),p(-.24,2.75,5.5),p(-.24,2.75,-5.5),0xff672c);
    for(let z=-5;z<=5;z++){
      const color=z%3?0x213965:0x9c3421;
      fill(p(.99,.31,z-.4),p(.99,.31,z+.4),p(1.39,1.36,z+.4),p(1.39,1.36,z-.4),color);
      fill(p(.45,.38,z-.4),p(.45,.38,z+.4),p(.98,.41,z+.4),p(.98,.41,z-.4),0x385991);
      strut(p(.47,.06,z),p(.47,.37,z),.08,0x273448);
      strut(p(.87,.06,z),p(.87,.37,z),.08,0x273448);
    }
    for(const z of [-7.3,-6,6,7.3]){
      quad(shadow,p(-.51,.028,z-.58),p(-.51,.028,z+.58),p(.72,.028,z+.58),p(.72,.028,z-.58),0x04050b);
      for(let q=0;q<6;q++){
        const ring=(radius,y,k)=>p(.1+radius*Math.cos(k*Math.PI/3),y,z+radius*Math.sin(k*Math.PI/3));
        const piece=(r,y,r2,y2,c)=>fill(ring(r,y,q),ring(r,y,q+1),ring(r2,y2,q+1),ring(r2,y2,q),c);
        piece(.22,0,.22,.057,0x172037); piece(.18,.057,.115,.34,0xff5f14);
        piece(.115,.34,.078,.49,0xffe8be); piece(.078,.49,.03,.69,0xdf4919);
      }
    }
  }

  for(const pos of flash){
    const h=vec(.1,0,0),v=vec(0,.1,0);
    if(Math.abs(pos.x)>29) h.set(0,0,.1);
    const point=(x,y)=>pos.clone().addScaledVector(h,x).addScaledVector(v,y);
    fill(point(-.45,-.45),point(.45,-.45),point(.45,.45),point(-.45,.45),0xc2e3ff);
    quad(glows,point(-4,-4),point(4,-4),point(4,4),point(-4,4),0x87bfff);
  }
  for(const {p,c,uv,ix,material,name} of batches){
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(c,3));
    if(material.map)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(ix);
    geo.computeBoundingSphere();
    const mesh = new T.Mesh(geo,new T.MeshBasicMaterial({
      side:T.DoubleSide,vertexColors:true,toneMapped:false,forceSinglePass:true,...material
    }));
    mesh.name=name;
    root.add(mesh);
  }
  return root;
}
