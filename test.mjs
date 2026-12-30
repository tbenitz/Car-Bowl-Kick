import assert from 'node:assert/strict';
import {bowling,record,marks,count,drive,kicks,launch,integrate,shotResult} from './rules.js';
import {makePins} from './pins.js';
import {goalZ,barHeight,postX,gateZ} from './arena.js';

function finish(rolls,score){
  const game=bowling();
  for (const hit of rolls){
    assert.ok(game.frame<10);
    const left=count(game.rack)-hit;
    assert.ok(left>=0);
    record(game,(1<<left)-1)
  }
  assert.equal(game.frame,10);
  assert.equal(game.score,score);
  assert.equal(game.totals[9],score);
}
finish(Array(12).fill(10),300);
finish(Array(21).fill(5),150);
finish(Array(20).fill(0),0);
finish(Array(10).fill([9,0]).flat(),90);
finish([...Array(18).fill(0),10,0,10],20);
finish([...Array(18).fill(0),10,8,2],20);
finish([...Array(18).fill(0),0,10,10],20);
finish([10,7,3,9,0,10,0,8,8,2,0,6,10,10,10,8,1],167);
assert.equal(marks([10,0,10]),'X – /');
assert.equal(marks([0,10,10]),'– / X');
assert.equal(marks([10,10,10]),'X X X');
const tenth=bowling();
for(let i=0;i<18;i++)record(tenth,1023);
assert.ok(record(tenth,0).strike);
record(tenth,1023);
assert.ok(record(tenth,0).spare);
console.log('Bowling scorecards, including spares, bonus balls and a perfect game, passed.');

const dt=1/120;
const c={x:0,z:1.5,yaw:0,speed:0,steer:0};
for(let i=0;i<600 && !c.locked;i++)drive(c,{gas:true,right:i>300},dt,true,gateZ);
assert.ok(c.locked && c.yaw>.01);
assert.ok(c.z-2.55*Math.cos(c.yaw)<=gateZ);
const before={...c};
for(let i=0;i<100;i++)drive(c,{left:true,brake:true},dt,true,gateZ);
assert.equal(c.yaw,before.yaw);
assert.equal(c.speed,before.speed);
assert.ok(c.z<before.z && c.x>before.x);
console.log('Opposite steering and braking after the line leave the trajectory unchanged.');

const pins=makePins();
function simulate(x,rack=1023){
  pins.reset(rack);
  const car={x,z:-59,yaw:0,speed:27};
  for(let i=0;i<450;i++){
    if(car.z<-71)car.speed=Math.max(0,car.speed-dt*43);
    car.z-=car.speed*dt;
    pins.step(dt,car)
  }
  return pins.standing()
}
assert.equal(simulate(5),1023);
const edge=simulate(2.5);
assert.ok(count(edge)>0&&count(edge)<10);
assert.equal(simulate(0,1),0);
assert.equal(simulate(5,edge),edge);
assert.equal(simulate(0),0);
console.log('Pin collisions, misses, partial racks, spare resets and strikes passed.');

for(const [i,kick] of kicks.entries()){
  const car={x:kick.start,z:35,yaw:0,steer:0,speed:0};
  let r;
  for(let j=0;j<480;j++){
    const key={gas:true};
    if(j<[0,147,175,199,217][i])key[kick.start>0?'left':'right']=true;
    drive(car,key,dt,false,gateZ);
    const {x,yaw,z,speed}=car;
    if(z*Math.cos(yaw)+(kick.x-x)*Math.sin(yaw)<=3.14){
      const off=(kick.x-x)*Math.cos(yaw)-z*Math.sin(yaw);
      assert.ok(Math.abs(off)<1.405);
      const b={x:kick.x,y:.905,z:goalZ+kick.yards*.9144,roll:0,pitch:0,...launch(speed,yaw,off)};
      for(let a=0;a<550;a++){
        integrate(b,dt);
        if(b.z<=goalZ){r=shotResult(b,postX,barHeight);break}
        assert.ok(b.y>.6);
      }
      break
    }
  }
  assert.equal(r,'Field goal');
}
const verdict=(x,y)=>shotResult({x,y,pitch:0,roll:0},postX,barHeight);
assert.equal(verdict(4,6),'Off the post');
assert.equal(verdict(2,3.3),'Crossbar');
assert.equal(verdict(1,1),'Too low');
assert.equal(verdict(7,7),'Wide right');
assert.equal(verdict(-7,7),'Wide left');
assert.ok(launch(24,0,0).vy>launch(14,0,0).vy);
console.log('Five kick distances and wide, low, crossbar and post shots passed.');
