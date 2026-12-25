(function(root){
'use strict';
const W=360,H=540,R=7,STEP=1/240,GRAVITY=440;
const BUMPERS=[{x:102,y:130,r:24,value:100},{x:238,y:130,r:24,value:100},{x:170,y:200,r:31,value:200},{x:93,y:286,r:17,value:75},{x:247,y:286,r:17,value:75}];
const TARGETS=[{x:82,y:70,r:11,value:150},{x:170,y:55,r:11,value:150},{x:258,y:70,r:11,value:150}];
const RAILS=[[12,350,86,445],[348,350,274,445],[12,63,60,18],[300,18,348,63],[40,322,90,385],[320,322,270,385]];
// Original paper-craft tables have distinct bumper positions, gravity,
 // score values and bonus amounts, not just recoloured playfields.
 const TABLES=Object.freeze([
 ['starfall','Starfall','Lluvia estelar',0,'#223e66','#10192b','#b2cee7','✦',440,0,500],
 ['garden','Garden Glade','Jardín florido',250,'#436c55','#233c36','#a7d7a4','✿',400,1,550],
 ['castle','Castle Gate','Puerta del castillo',500,'#725248','#3e2834','#e0be8f','♜',480,2,600],
 ['ocean','Ocean Reef','Arrecife',800,'#235c7d','#183b61','#9bd9dd','≈',420,3,650],
 ['desert','Desert Caravan','Caravana',1150,'#99673f','#633d26','#ffda8c','☀',490,4,700],
 ['forest','Forest Lantern','Linterna del bosque',1550,'#366b58','#253f44','#c0e1a7','◆',390,5,750],
 ['candy','Candy Works','Fábrica dulce',2000,'#a45478','#583965','#f4b9d3','♥',450,6,800],
 ['volcano','Volcano Forge','Forja volcánica',2500,'#994f3a','#44262b','#ffae80','▲',520,7,850],
 ['frost','Ice Palace','Palacio de hielo',3100,'#4d7a92','#293953','#d9efff','❄',370,8,900],
 ['moon','Moon Base','Base lunar',3800,'#565781','#232139','#c8c4f6','☾',330,9,1000]
 ].map(([id,name,es,unlock,top,bottom,accent,icon,gravity,layout,bonus])=>Object.freeze({id,name,es,unlock,top,bottom,accent,icon,gravity,bonus,
 bumpers:Object.freeze(BUMPERS.map((b,i)=>Object.freeze({...b,x:b.x+(layout?((layout*13+i*17)%35)-17:0),y:b.y+(layout?((layout*19+i*13)%33)-16:0),r:b.r+(layout?((layout+i)%5)-2:0),value:b.value+(layout?layout*10:0)}))),
 targets:Object.freeze(TARGETS.map((t,i)=>Object.freeze({...t,x:t.x+(layout?((layout*11+i*7)%25)-12:0),y:t.y+(layout?((layout*7+i*9)%19)-9:0),value:t.value+layout*10})))
 })));
 function tableById(id){return TABLES.find(t=>t.id===id)||TABLES[0]}
 function unlocks(best){return TABLES.filter(t=>Math.max(0,Number(best)||0)>=t.unlock).map(t=>t.id)}
 function newGame(best=0,table='starfall'){return {table:tableById(table),score:0,best:Math.max(0,Number(best)||0),balls:3,phase:'ready',pausedFrom:null,launching:false,ball:{x:330,y:455,vx:0,vy:0},flippers:[0,0],pressed:[false,false],hitTimers:Array(BUMPERS.length+TARGETS.length).fill(0),lit:[false,false,false],chain:0,window:0,combo:0,event:'Ready to launch',accumulator:0}}
function launch(s,power=.85){if(s.phase!=='ready')return false;const p=Math.max(.25,Math.min(1,Number(power)||.85));s.ball={x:330,y:455,vx:0,vy:-460-p*230};s.launching=true;s.phase='playing';s.event='Ball in play';return true}
function score(s,n){s.score+=n;s.best=Math.max(s.best,s.score)}
function drain(s){s.balls--;s.chain=s.window=0;s.launching=false;s.phase=s.balls?'ready':'over';s.ball={x:330,y:455,vx:0,vy:0};s.event=s.balls?'Ball drained · launch again':'Game over';}
function flipper(s,i){const a=(.28-s.flippers[i]*.85),dir=i===0?1:-1,x=i===0?78:282,y=465,dx=dir*Math.cos(a)*87,dy=Math.sin(a)*87;return [x,y,x+dx,y+dy]}
function segment(b,x1,y1,x2,y2,r=2,kick=0){let dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((b.x-x1)*dx+(b.y-y1)*dy)/(dx*dx+dy*dy))),x=x1+t*dx,y=y1+t*dy,nx=b.x-x,ny=b.y-y,d=Math.hypot(nx,ny),min=R+r;if(d>=min)return false;if(d<1e-6){let len=Math.hypot(dx,dy);nx=dy/len;ny=-dx/len;d=0}else{nx/=d;ny/=d}b.x=x+nx*(min+.05);b.y=y+ny*(min+.05);let dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=dot*1.82*nx;b.vy-=dot*1.82*ny}if(kick&&ny<.5){b.vy=Math.min(b.vy,-kick*(.7+.3*t));b.vx+=nx*90}return true}
function circle(b,o,boost){let dx=b.x-o.x,dy=b.y-o.y,d=Math.hypot(dx,dy),min=R+o.r;if(d>=min)return false;const nx=d>1e-5?dx/d:0,ny=d>1e-5?dy/d:-1;b.x=o.x+nx*(min+.1);b.y=o.y+ny*(min+.1);let dot=b.vx*nx+b.vy*ny;if(dot<0){b.vx-=dot*1.86*nx;b.vy-=dot*1.86*ny}if(boost){b.vx+=nx*boost;b.vy+=ny*boost}return dot<0}
function tick(s,dt){for(let i=0;i<2;i++){let target=s.pressed[i]?1:0;s.flippers[i]+=Math.max(-dt*10,Math.min(dt*18,target-s.flippers[i]))}
for(let i=0;i<s.hitTimers.length;i++)s.hitTimers[i]=Math.max(0,s.hitTimers[i]-dt);
if(s.phase!=='playing')return;
s.window=Math.max(0,s.window-dt);if(!s.window)s.chain=0;
let b=s.ball;b.vy+=s.table.gravity*dt;b.vx*=1-dt*.06;b.vy*=1-dt*.035;let speed=Math.hypot(b.vx,b.vy);if(speed>1050){b.vx*=1050/speed;b.vy*=1050/speed}
b.x+=b.vx*dt;b.y+=b.vy*dt;
if(b.x<R+10){b.x=R+10;b.vx=Math.abs(b.vx)*.82}if(b.x>W-R-10){b.x=W-R-10;b.vx=-Math.abs(b.vx)*.82}if(b.y<R+13){b.y=R+13;b.vy=Math.abs(b.vy)*.84;b.vx+=(b.x>W/2?-1:1)*26}
// The plunger opens the two right-side guide gates for the upward shot only.
if(s.launching&&(b.y<310||b.vy>=0)){if(b.y<310&&b.vy<0)b.vx=-185;s.launching=false}
for(let i=0;i<RAILS.length;i++){if(s.launching&&(i===1||i===5))continue;segment(b,...RAILS[i],3)}
for(let i=0;i<BUMPERS.length;i++){const o=s.table.bumpers[i];if(circle(b,o,170)&&!s.hitTimers[i]){s.hitTimers[i]=.24;s.chain=Math.min(5,s.chain+1);s.window=1.5;score(s,o.value*s.chain);s.event='Bumper +'+o.value*s.chain+(s.chain>1?' ×'+s.chain:'')}}
for(let i=0;i<TARGETS.length;i++){let index=BUMPERS.length+i;if(circle(b,s.table.targets[i],90)&&!s.hitTimers[index]){s.hitTimers[index]=.28;score(s,s.table.targets[i].value);s.event='Star target +'+s.table.targets[i].value;if(!s.lit[i]){s.lit[i]=true;s.combo++}if(s.combo===3){score(s,s.table.bonus);s.lit.fill(false);s.combo=0;s.event='Star bonus +'+s.table.bonus}}}
for(let i=0;i<2;i++)segment(b,...flipper(s,i),8,s.pressed[i]?580:0);
if(b.y>H+R)drain(s)
}
function advance(s,elapsed){if(s.phase==='paused'||s.phase==='over')return;s.accumulator+=Math.max(0,Math.min(.1,elapsed||0));while(s.accumulator>=STEP){s.accumulator-=STEP;tick(s,STEP)}}
function pause(s){if(s.phase==='playing'||s.phase==='ready'){s.pausedFrom=s.phase;s.phase='paused';s.pressed=[false,false];s.accumulator=0;return true}if(s.phase==='paused'){s.phase=s.pausedFrom==='ready'?'ready':'playing';s.pausedFrom=null;s.accumulator=0;return true}return false}
// Never restore geometry, held inputs, or elapsed wall time from a checkpoint.
function checkpoint(s){
 if(s.phase==='over'||(s.phase==='ready'&&s.balls===3))return null;
 const {score,balls,ball,lit,launching,chain,window,hitTimers}=s;
 return {score,balls,ball:{...ball},lit:lit.slice(),launching,chain,window,hitTimers:hitTimers.slice(),phase:s.pausedFrom||s.phase};
}
function recover(best,id,c){
 const s=newGame(best,id);
 const range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
 if(!c||!Number.isSafeInteger(c.score)||c.score<0||!Number.isInteger(c.balls)||!range(c.balls,1,3)||
    !['playing','ready'].includes(c.phase)||typeof c.launching!=='boolean'||
    !range(c.ball?.x,0,W)||!range(c.ball.y,0,H+R)||!range(c.ball.vx,-3000,3000)||!range(c.ball.vy,-3000,3000)||
    !Array.isArray(c.lit)||c.lit.length!==3||!c.lit.every(x=>typeof x==='boolean')||c.lit.every(Boolean)||
    !Array.isArray(c.hitTimers)||c.hitTimers.length!==s.hitTimers.length||!c.hitTimers.every(x=>range(x,0,.3))||
    !Number.isInteger(c.chain)||!range(c.chain,0,5)||!range(c.window,0,1.5))return s;
 const {score,balls,ball,lit,launching,chain,window,hitTimers,phase}=c;
 Object.assign(s,{score,balls,ball:{...ball},lit:lit.slice(),launching,chain,window,hitTimers:hitTimers.slice(),phase,
    combo:lit.filter(Boolean).length,best:Math.max(s.best,score),event:phase==='playing'?'Ball in play':'Ready to launch'});
 pause(s);return s;
}
const api={recover,checkpoint,W,H,R,BUMPERS,TARGETS,RAILS,TABLES,tableById,unlocks,newGame,launch,advance,pause,flipper,score,drain};if(typeof module==='object'&&module.exports)module.exports=api;else root.PinballEngine=api
})(typeof globalThis==='object'?globalThis:this);
