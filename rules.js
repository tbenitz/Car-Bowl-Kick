// Pure game rules. World units are metres and seconds. Yaw is positive right.
export const kicks = [
  {yards:25, x:0, start:0},
  {yards:32, x:-1.2, start:1.1},
  {yards:40, x:1.6, start:-1.6},
  {yards:48, x:-1.9, start:2.2},
  {yards:56, x:2.2, start:-2.6}
];
export const starts=[0,-1.8,2.5,-2.6,1.5,3.1,-2.3,2.9,-3.2,2.25];
export const count = m => { let n=0; for(;m;m&=m-1)n++; return n };
export const clamp = (x,a,b)=>Math.min(b,Math.max(a,x));
export function bowling(){
  return { frames:Array.from({length:10},()=>[]),frame:0,rack:1023,totals:[],score:0 };
}
export function record(game,mask) {
  const {frame:i,frames}=game, f=frames[i],prev=game.rack;
  const hit=count(prev)-count(mask);
  const fresh=!f.length || (i===9 && (f.at(-1)===10 || (f.length===2 && f[0]!==10)));
  const strike=fresh && hit===10;
  const spare=mask===0&&!strike;
  f.push(hit);
  // In frame ten the second ball of an opening strike can leave a spare.
  const complete=i<9 ? f[0]===10 || f.length===2 :
    f.length===3 || (f.length===2 && f[0]+f[1]<10);
  if(complete)game.frame++;
  game.rack=complete || !mask ? 1023 : mask;
  const rolls=frames.flat();let j=0,total=0;
  game.totals=[];
  for(let k=0;k<10 && j<rolls.length;k++){
    const size=k===9 ? frames[k].length : rolls[j]===10?1:2;
    const bonus=k===9?0 : rolls[j]===10?2 : rolls[j]+rolls[j+1]===10?1:0;
    for(let b=0;b<size+bonus;b++)total+=rolls[j+b]||0;
    j+=size;
    // Only show a settled frame total once all its bonus balls are known.
    if(j+bonus<=rolls.length && k<game.frame)game.totals[k]=total;
  }
  game.score=total;
  return {hit,strike,spare,complete,over:game.frame>=10};
}
export function marks(f){
  return f.map((n,i)=>{
    if(i===1 && f[0]<10 && n+f[0]===10)return '/';
    if(i===2 && f[0]===10 && f[1]<10 && f[1]+n===10)return '/';
    return n===10?'X':n||'–'
  }).join(' ');
}

export function drive(car,key,dt,bowl,gateZ) {
  const {sin,cos,abs}=Math;
  if(!car.locked){
    car.speed=clamp(car.speed+dt*(key.brake?-19:key.gas?10.65-.067*car.speed:-1.78),0,32);
    const steer=Number(!!key.right)-Number(!!key.left);
    car.steer+= (steer-car.steer)*(1-Math.exp(-17*dt));
    // Self-centering arcade steering. Releasing the key straightens the car
    // until the instant the nose crosses the painted line.
    const desired=car.steer*(bowl?.226:.265);
    car.yaw+=(desired-car.yaw)*(1-Math.exp(-11*dt))*Math.min(1,car.speed/3);
  }
  car.x+=car.speed*sin(car.yaw)*dt;
  car.z-=car.speed*cos(car.yaw)*dt;
  if(!car.locked){
    const limit=bowl?6.17:14;
    if(abs(car.x)>limit){car.x=Math.sign(car.x)*limit;car.yaw=0}
    if(bowl && car.z-2.55*cos(car.yaw)<=gateZ){
      car.locked=true;car.steer=0;
      car.speed=Math.max(10,car.speed);
      return true
    }
  }
  return false
}

const G=10.8;
// Resolve contact at the tip of the scoop. A glancing hit puts more of the
// impulse into sideways speed and spin, reducing the height of the launch.
export function launch(speed,yaw,offset) {
  const q=clamp(offset/1.41,-1,1), edge=Math.abs(q);
  const v=speed*(1.195-.24*edge**3);
  const a=.565-.135*edge*edge;
  const h=v*Math.cos(a), dir=yaw+q*(.225+.17*edge);
  return {vx:Math.sin(dir)*h,vy:Math.sin(a)*v,vz:-Math.cos(dir)*h,spin:-5.7-speed*.23,twist:8*q};
}
export function integrate(b,dt){
  const drag=Math.exp(-.039*dt);
  b.vx*=drag;b.vz*=drag;b.vy=b.vy*drag-G*dt;
  b.x+=b.vx*dt; b.y+=b.vy*dt;b.z+=b.vz*dt;
  b.pitch+=b.spin*dt;b.roll+=b.twist*dt;
}
export function shotResult(b,postX,barHeight){
  // Called exactly at the goal plane. Project the tilted drum onto vertical
  // and lateral axes to distinguish a clean clearance from a post rattle.
  const extent=t=> .885*Math.abs(t)+.60*Math.sqrt(Math.max(0,1-t*t));
  const rx=extent(Math.sin(b.roll))+.112, ry=extent(Math.cos(b.pitch)*Math.cos(b.roll))+.138;
  const x=Math.abs(b.x);
  if(Math.abs(x-postX)<=rx && b.y>=barHeight-ry && b.y<=14+ry)return 'Off the post';
  if(x>=postX)return b.x<0?'Wide left':'Wide right';
  if(Math.abs(b.y-barHeight)<=ry)return 'Crossbar';
  if(b.y<barHeight)return 'Too low';
  return 'Field goal';
}
