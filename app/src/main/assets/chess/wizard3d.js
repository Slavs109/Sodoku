/* Army Chess: Blender-derived articulated meshes, battery-conscious software 3D perspective. */
(function(root){
'use strict';
const TYPES={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const TAU=Math.PI*2,PITCH=.89,S=Math.sin(PITCH),C=Math.cos(PITCH),D=16,F=13;
const PALETTES={
 orchid:["#f8dcca","#885274","#482938"],
 wood:['#d8bd8e','#6a3b30','#261d2a'],walnut:['#d8bd8e','#6a3b30','#261d2a'],
 marble:['#f5ead8','#647788','#292b36'],emerald:['#d9cd98','#32645b','#1d3532'],slate:['#cbccd6','#575d75','#202030']
};
function project(x,y,z){const d=D-z*C-y*S;return {x:F*x/d,y:F*(z*S-y*C)/d,d};}
function coords(square,flipped){let f=square.charCodeAt(0)-97,r=+square[1]-1;if(flipped){f=7-f;r=7-r;}return [f-3.5,3.5-r];}
function squareAt(f,r,flipped){return String.fromCharCode(97+(flipped?7-f:f))+(flipped?r+1:8-r);}
function hex(s){return [parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];}
function shade(c,t){let a=hex(c).map(v=>Math.min(255,Math.max(0,Math.round(v*t))));return 'rgb('+a.join(',')+')';}
// Original articulated army figures exported from Blender. Model coordinates:
 // x across, y toward front, z up. Render coordinates: x across, y up, z toward camera.
function models(){return root.ArmyChessModels;}
const PAINT={
 w:{team:'#bcb079',metal:'#c8b987',dark:'#45463a',gold:'#e9c773',leather:'#816549',face:'#ddbb96',light:'#f2e1bd'},
 b:{team:'#536780',metal:'#8699ac',dark:'#263448',gold:'#d0a46e',leather:'#454d60',face:'#c39e7d',light:'#d9e2ec'}
};
function smooth(t){return t*t*(3-2*t);}
function rotX(v,a){return [v[0],v[1]*Math.cos(a)-v[2]*Math.sin(a),v[1]*Math.sin(a)+v[2]*Math.cos(a)];}
function rotZ(v,a){return [v[0]*Math.cos(a)-v[1]*Math.sin(a),v[0]*Math.sin(a)+v[1]*Math.cos(a),v[2]];}
function poseAt(t,capture){
 if(!capture)return {travel:smooth(t),stride:Math.sin(t*Math.PI*4)*Math.sin(t*Math.PI),strike:0,fall:0,flash:0};
 let walk=Math.min(1,t/.52),reach=.83*smooth(walk);
 let strike=t<.52?0:t<.63?-.55*smooth((t-.52)/.11):t<.77?-.55+2.05*smooth((t-.63)/.14):1.5*(1-smooth((t-.77)/.23));
 return {travel:reach+.17*smooth(Math.max(0,(t-.77)/.23)),stride:Math.sin(walk*Math.PI*4)*Math.sin(walk*Math.PI),strike,fall:smooth(Math.max(0,(t-.70)/.30)),flash:Math.max(0,1-Math.abs(t-.77)/.15)};
}
function meshFaces(type,color,pose={}){
 const pack=models();if(!pack||!pack.models||!pack.models[type])throw Error('Army model missing: '+type);
 const model=pack.models[type],palette=PAINT[color]||PAINT.w,out=[];
 let yaw=pose.yaw||0,fall=pose.fall||0,stride=pose.stride||0,strike=pose.strike||0;
 for(const part of model.parts){const pivot=part.pivot||[0,0,0],name=part.name.toLowerCase();
 let limb=0;if(name.includes('leftleg'))limb=stride*.70;else if(name.includes('rightleg'))limb=-stride*.70;
 else if(name.includes('rightarm'))limb=strike!==0?-strike:-stride*.55;else if(name.includes('leftarm'))limb=stride*.55;
 const vv=part.vertices.map(v=>{
   let local=rotX(v.map((x,i)=>x-pivot[i]),limb).map((x,i)=>x+pivot[i]);
   local=rotX(local,fall*Math.PI*.48-Math.max(0,strike)*.095);local=rotZ(local,yaw);
   const sc=.80;return [local[0]*sc,Math.max(0,local[2]*sc),local[1]*sc];
 });
 for(const f of part.faces){const c=palette[pack.materials[f[3]]]||palette.team,v=f.slice(0,3).map(i=>vv[i]);
   const a=v[1].map((x,i)=>x-v[0][i]),b=v[2].map((x,i)=>x-v[0][i]),nx=a[1]*b[2]-a[2]*b[1],ny=a[2]*b[0]-a[0]*b[2],nz=a[0]*b[1]-a[1]*b[0],l=Math.hypot(nx,ny,nz)||1;
   out.push({v,fill:shade(c,.62+.5*Math.abs((nx*-.44+ny*.79+nz*.39)/l))});
 }
 }
 return out;
}
function create(container,opts={}){
 if(!models()?.models)throw Error('Army models not available');
 const wrap=document.createElement('div');wrap.className='wizard3d-view';Object.assign(wrap.style,{position:'relative',width:'100%',aspectRatio:'1 / 1.06',overflow:'hidden',borderRadius:'14px',background:'#110f1e',isolation:'isolate',touchAction:'manipulation'});
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');Object.assign(canvas.style,{width:'100%',height:'100%',display:'block'});wrap.appendChild(canvas);
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('3D canvas unavailable');
 const status=document.createElement('span');status.textContent='3D board ready';status.setAttribute('role','status');status.id='army-board-status';Object.assign(status.style,{position:'absolute',left:'8px',top:'6px',font:'10px sans-serif',color:'#c1acdc',pointerEvents:'none'});wrap.appendChild(status);const battle=document.createElement('span');battle.id='army-battle-status';battle.setAttribute('role','status');Object.assign(battle.style,{position:'absolute',bottom:'5px',left:'8px',font:'11px sans-serif',color:'#f5d9a0',pointerEvents:'none'});wrap.appendChild(battle);
 const layer=document.createElement('div');Object.assign(layer.style,{position:'absolute',inset:'0',pointerEvents:'none'});wrap.appendChild(layer);container.appendChild(wrap);
 let state,prev=null,anim=null,raf=0,dead=false,W=320,H=335,scale=1,ox=0,oy=0,buttons=new Map(),sprites=new Map(),lastFrame=-Infinity;
 const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layout(){
   const rect=wrap.getBoundingClientRect();const nw=Math.max(180,rect.width||320),nh=Math.max(180,rect.height||nw*1.06),dpr=Math.min(window.devicePixelRatio||1,1.5);if(canvas.width===Math.round(nw*dpr)&&canvas.height===Math.round(nh*dpr)&&scale!==1)return;W=nw;H=nh;sprites.clear();
   canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   let corners=[project(-4,0,4),project(4,0,4),project(-4,0,-4),project(4,0,-4),project(0,1.65,-4)];
   const lo=Math.min(...corners.map(p=>p.y)),hi=Math.max(...corners.map(p=>p.y));
   scale=Math.min((W-18)/(2*Math.max(...corners.map(p=>Math.abs(p.x)))),(H-22)/(hi-lo+.26));
   ox=W/2;oy=(H-(hi+lo)*scale)/2-3;
 }
 function p(x,y,z){const q=project(x,y,z);return [ox+q.x*scale,oy+q.y*scale,q.d];}
 function polygon(v,fill,stroke){ctx.beginPath();v.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.38;ctx.stroke();}}
 function tile(x,z,y=0){return [[x-.5,y,z-.5],[x+.5,y,z-.5],[x+.5,y,z+.5],[x-.5,y,z+.5]].map(v=>p(...v));}
 function lookup(board,square){if(!board)return null;return board[8-(+square[1])]?.[square.charCodeAt(0)-97]||null;}
 function makeButtons(){
 const legal=new Set((state.legal||[]).map(x=>typeof x==='string'?x:x.to));for(let r=0;r<8;r++)for(let f=0;f<8;f++){
 let sq=squareAt(f,r,state.flipped),v=tile(f-3.5,r-3.5),xs=v.map(q=>q[0]),ys=v.map(q=>q[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
 let b=buttons.get(sq);if(!b){b=document.createElement('button');b.type='button';b.dataset.square=sq;Object.assign(b.style,{position:'absolute',margin:'0',padding:'0',border:'0',background:'transparent',pointerEvents:'auto',color:'transparent',fontSize:'0'});b.addEventListener('click',()=>opts.onSquare?.(sq));layer.appendChild(b);buttons.set(sq,b);}
 const pc=lookup(state.board,sq),label=sq+(pc?' '+(pc.color==='w'?'White ':'Black ')+TYPES[pc.type]:' empty');b.setAttribute('aria-label',label);b.setAttribute('aria-pressed',String(sq===state.selected));b.title=label;
 Object.assign(b.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px',clipPath:'polygon('+v.map(q=>((q[0]-x)/w*100)+'% '+((q[1]-y)/h*100)+'%').join(',')+')'});
 }}
 function draw(t=performance.now()){
 if(dead||!state)return;const theme=PALETTES[state.theme]||PALETTES.wood,selected=state.selected,legal=new Set((state.legal||[]).map(x=>typeof x==='string'?x:x.to));
 const grad=ctx.createRadialGradient(W/2,H*.42,10,W/2,H*.48,W*.66);grad.addColorStop(0,'#353047');grad.addColorStop(1,'#0c0a16');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
 // Starlit chamber and thick carved board.
 ctx.globalAlpha=.45;for(let i=0;i<32;i++){let x=((i*73+19)%997)/997*W,y=((i*113+51)%631)/631*H;ctx.fillStyle=i%3?'#a095d5':'#e7bc71';ctx.fillRect(x,y,i%5?1:2,i%5?1:2);}ctx.globalAlpha=1;
 polygon([p(-4.15,-.20,-4.15),p(4.15,-.20,-4.15),p(4.15,-.20,4.15),p(-4.15,-.20,4.15)],theme[2]);
 polygon([p(-4.15,0,4.15),p(4.15,0,4.15),p(4.15,-.25,4.15),p(-4.15,-.25,4.15)],'#4c3450','#9e8052');
 polygon([p(-4.15,0,-4.15),p(4.15,0,-4.15),p(4.15,0,4.15),p(-4.15,0,4.15)],'#a5814a','#d5baa1');
 for(let r=0;r<8;r++)for(let f=0;f<8;f++){let sq=squareAt(f,r,state.flipped),q=tile(f-3.5,r-3.5),base=theme[(f+r)%2];if(sq===state.check)base='#de636a';else if(sq===selected)base='#b49b51';else if(state.last&&(sq===state.last.from||sq===state.last.to))base=(f+r)%2?'#867d4f':'#dbcb70';
 polygon(q,base,'#795d4f');if(legal.has(sq)){let a=p(f-3.5,.012,r-3.5);ctx.beginPath();ctx.ellipse(a[0],a[1],scale*.12,scale*.081,0,0,TAU);ctx.fillStyle='#86e6c6aa';ctx.fill();}
 if(r===7||f===0){let a=p(f-3.87,.017,r-3.14);ctx.fillStyle=(f+r)%2?'#e8d6a4':'#553e3e';ctx.font=Math.max(7,W*.021)+'px sans-serif';ctx.textAlign='center';ctx.fillText(r===7?sq[0]:sq[1],a[0],a[1]);}}
 let elapsed=anim?Math.min(1,(t-anim.start)/anim.duration):1,objects=[],fx=poseAt(elapsed,!!anim?.captured);
 for(let row of state.board||[])for(let pc of row)if(pc){const sq=pc.square;if(!sq)continue;let [x,z]=coords(sq,state.flipped),y=0,pose={yaw:pc.color==='w'?-0.28:0.28},moving=false;
 if(anim&&sq===anim.move.to&&elapsed<1){const [a,b]=coords(anim.move.from,state.flipped);pose.yaw=Math.atan2(-(x-a),z-b);pose.stride=fx.stride;pose.strike=fx.strike;
   x=a+(x-a)*fx.travel;z=b+(z-b)*fx.travel;y=Math.abs(fx.stride)*.045;moving=true;}
 objects.push({pc,x,z,y,pose,moving,opacity:1});}
 if(anim&&anim.captured&&elapsed<1){let cap=anim.captured,[x,z]=coords(cap.square,state.flipped),[a,b]=coords(anim.move.from,state.flipped);
 objects.push({pc:cap,x,z,y:0,pose:{yaw:Math.atan2(-(a-x),b-z),fall:fx.fall},moving:true,opacity:Math.max(0,1-fx.fall)});}
 objects.sort((a,b)=>a.z-b.z);
 for(const o of objects){const a=p(o.x,.02,o.z);ctx.globalAlpha=.3*o.opacity;ctx.fillStyle='#170e19';ctx.beginPath();ctx.ellipse(a[0]+scale*.055,a[1]+scale*.035,scale*.25,scale*.14,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
   // Cache still figures as transparent projected tiles. Only animated pieces
   // transform vertices per frame; avoids tens of thousands of polygons on Android.
   const key=[o.pc.color,o.pc.type,o.x,o.z,o.pose.yaw].join(':');
   let sprite=!o.moving?sprites.get(key):null;
   if(!sprite){
     const faces=meshFaces(o.pc.type,o.pc.color,o.pose).map(f=>{const v=f.v.map(v=>p(o.x+v[0],o.y+v[1],o.z+v[2]));return {v,depth:v.reduce((sum,a)=>sum+a[2],0)/v.length,fill:f.fill};}).sort((a,b)=>b.depth-a.depth);
     if(o.moving){ctx.globalAlpha=o.opacity;for(const f of faces)polygon(f.v,f.fill);ctx.globalAlpha=1;continue;}
     const vs=faces.flatMap(f=>f.v),x=Math.floor(Math.min(...vs.map(v=>v[0])))-2,y=Math.floor(Math.min(...vs.map(v=>v[1])))-2,w=Math.ceil(Math.max(...vs.map(v=>v[0])))-x+2,h=Math.ceil(Math.max(...vs.map(v=>v[1])))-y+2;
     const img=document.createElement('canvas'),density=Math.min(window.devicePixelRatio||1,1.5);img.width=Math.ceil(w*density);img.height=Math.ceil(h*density);const c=img.getContext('2d');c.scale(density,density);for(const f of faces){c.beginPath();f.v.forEach((v,i)=>i?c.lineTo(v[0]-x,v[1]-y):c.moveTo(v[0]-x,v[1]-y));c.closePath();c.fillStyle=f.fill;c.fill();}sprite={img,x,y,w,h};
     if(sprites.size>112)sprites.clear();sprites.set(key,sprite);
   }ctx.drawImage(sprite.img,sprite.x,sprite.y,sprite.w,sprite.h);const g=p(o.x+.25,.018,o.z+.23);ctx.font='bold '+Math.max(8,Math.round(W*.028))+'px sans-serif';ctx.textAlign='center';ctx.fillStyle=o.pc.color==='w'?'#211d24':'#eee9d0';ctx.strokeStyle=o.pc.color==='w'?'#f5db9b':'#243448';ctx.lineWidth=2;ctx.strokeText(o.pc.type.toUpperCase(),g[0],g[1]);ctx.fillText(o.pc.type.toUpperCase(),g[0],g[1]);
 }
 if(anim?.captured&&fx.flash>0){const [x,z]=coords(anim.captured.square,state.flipped),a=p(x,.42,z);ctx.globalAlpha=fx.flash;
 for(let i=0;i<11;i++){let u=i*TAU/11,rad=scale*(.13+.42*(1-fx.flash));ctx.strokeStyle=i%2?'#f6ecb7':'#efb355';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(a[0]+Math.cos(u)*rad*.45,a[1]+Math.sin(u)*rad*.45);ctx.lineTo(a[0]+Math.cos(u)*rad,a[1]+Math.sin(u)*rad);ctx.stroke();}ctx.globalAlpha=1;}
 // Brief close-up of the same articulated 3D meshes so the strike and collapse
 // remain legible even on a small phone. The board state continues unchanged.
 if(anim?.captured&&elapsed>.34&&elapsed<1){
   const attacker=lookup(state.board,anim.move.to),defender=anim.captured;
   if(attacker){const w=Math.min(W*.74,310),h=Math.min(H*.39,160),x=(W-w)/2,y=24,zoom=Math.min(w/2.65,h/1.67),floor=y+h-10;
     ctx.save();ctx.globalAlpha=Math.min(1,(elapsed-.34)*8,(1-elapsed)*18);
     ctx.fillStyle='#141925';ctx.strokeStyle='#d1b677';ctx.lineWidth=1.5;ctx.fillRect(x,y,w,h);ctx.strokeRect(x,y,w,h);
     ctx.font='bold 10px sans-serif';ctx.fillStyle='#edcf8d';ctx.textAlign='center';ctx.fillText('BATTLE • '+TYPES[attacker.type].toUpperCase()+' VS '+TYPES[defender.type].toUpperCase(),W/2,y+13);
     function closeup(pc,cx,pose,opacity=1){
       const faces=meshFaces(pc.type,pc.color,pose).map(f=>({fill:f.fill,v:f.v.map(v=>[cx+v[0]*zoom,floor-v[1]*zoom+v[2]*zoom*.17,v[2]+v[1]*.16])}));
       faces.sort((a,b)=>a.v.reduce((t,v)=>t+v[2],0)-b.v.reduce((t,v)=>t+v[2],0));
       ctx.save();ctx.globalAlpha*=opacity;for(const f of faces)polygon(f.v,f.fill);ctx.restore();
     }
     closeup(defender,W/2+zoom*.68,{yaw:1.12,fall:fx.fall},1-fx.fall*.8);
     closeup(attacker,W/2-zoom*(.74-fx.travel*.42),{yaw:-1.12,stride:fx.stride,strike:fx.strike});
     if(fx.flash>0){ctx.save();ctx.globalAlpha*=fx.flash;ctx.strokeStyle='#fbd878';ctx.lineWidth=2;for(let i=0;i<9;i++){const a=i*TAU/9,cx=W/2+zoom*.18,cy=floor-zoom*.75,r=zoom*(.15+.28*(1-fx.flash));ctx.beginPath();ctx.moveTo(cx+Math.cos(a)*r*.35,cy+Math.sin(a)*r*.35);ctx.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);ctx.stroke();}ctx.restore();}
     ctx.restore();
   }
 }
 if(anim&&elapsed<1){status.textContent='3D piece moving';wrap.dataset.wizardReady='false';raf=requestAnimationFrame(frame);}else{anim=null;raf=0;status.textContent='3D board ready';wrap.dataset.wizardReady='true';battle.textContent=state.battle?'Last battle: '+state.battle:'';wrap.dataset.battleReady=state.battle?'true':'false';}
 }
 function frame(t){try{if(dead)return;if(t-lastFrame<32){raf=requestAnimationFrame(frame);return;}lastFrame=t;draw(t);}catch(e){fail(e);}}
 function fail(e){if(dead)return;dead=true;if(raf)cancelAnimationFrame(raf);if(observer)observer.disconnect();wrap.dataset.wizardReady='false';status.textContent='3D rendering stopped';if(opts.onError)opts.onError(e);}
 function boardKey(board){return (board||[]).flat().map(p=>p?p.color+p.type+p.square:'-').join(',');}
 function render(next){if(dead)return false;let old=state;state=next||{};if(state.animation&&old&&!reduced()&&state.animate!==false){let move=state.animation,cap=lookup(old.board,move.to);if(move.captured&&!cap){let sq=move.to[0]+move.from[1];cap=lookup(old.board,sq);}
 if(cap)cap={...cap,square:cap.square||move.to};anim={move,captured:move.captured?cap:null,start:performance.now(),duration:move.captured?1320:470};}else if(state.animate===false||reduced()||(old&&(old.flipped!==state.flipped||boardKey(old.board)!==boardKey(state.board)))){anim=null;}
 if(raf){cancelAnimationFrame(raf);raf=0;}layout();makeButtons();if(anim?.captured){battle.textContent='Battle: '+anim.move.from+' captures '+anim.move.to;wrap.dataset.battleReady='false';}draw();return true;
 }
 const resize=()=>{if(!dead&&state){layout();makeButtons();if(raf)cancelAnimationFrame(raf);try{draw();}catch(e){fail(e);}}};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;if(observer)observer.observe(wrap);else window.addEventListener('resize',resize);
 return {render,isAnimating:()=>!!anim&&!dead,destroy(){dead=true;if(raf)cancelAnimationFrame(raf);if(observer)observer.disconnect();else window.removeEventListener('resize',resize);wrap.remove();}};
}
root.WizardChess3D={create};if(typeof module==='object'&&module.exports)module.exports={project,coords,squareAt,meshFaces,poseAt};
})(typeof window!=='undefined'?window:globalThis);

