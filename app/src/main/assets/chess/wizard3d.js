/* Wizard Chess: original procedural meshes, software perspective renderer. No dependencies.
   Geometry is authored as 3D rings, prisms, extruded profiles; no raster assets. */
(function(root){
'use strict';
const TYPES={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const TAU=Math.PI*2,PITCH=.74,S=Math.sin(PITCH),C=Math.cos(PITCH),D=13.8,F=10.8;
const PALETTES={
 wood:['#d8bd8e','#6a3b30','#261d2a'],walnut:['#d8bd8e','#6a3b30','#261d2a'],
 marble:['#f5ead8','#647788','#292b36'],emerald:['#d9cd98','#32645b','#1d3532'],slate:['#cbccd6','#575d75','#202030']
};
function project(x,y,z){const d=D-z*C-y*S;return {x:F*x/d,y:F*(z*S-y*C)/d,d};}
function coords(square,flipped){let f=square.charCodeAt(0)-97,r=+square[1]-1;if(flipped){f=7-f;r=7-r;}return [f-3.5,3.5-r];}
function squareAt(f,r,flipped){return String.fromCharCode(97+(flipped?7-f:f))+(flipped?r+1:8-r);}
function hex(s){return [parseInt(s.slice(1,3),16),parseInt(s.slice(3,5),16),parseInt(s.slice(5,7),16)];}
function shade(c,t){let a=hex(c).map(v=>Math.min(255,Math.max(0,Math.round(v*t))));return 'rgb('+a.join(',')+')';}
function face(mesh,v,c){mesh.push({v,c});}
function ring(mesh,profile,c,n=14,cx=0,cz=0){
 for(let k=0;k<profile.length-1;k++){const [a,h]=profile[k],[b,j]=profile[k+1];
 for(let i=0;i<n;i++){let u=i*TAU/n,w=(i+1)*TAU/n;
 face(mesh,[[cx+a*Math.cos(u),h,cz+a*Math.sin(u)],[cx+a*Math.cos(w),h,cz+a*Math.sin(w)],[cx+b*Math.cos(w),j,cz+b*Math.sin(w)],[cx+b*Math.cos(u),j,cz+b*Math.sin(u)]],c);}}
}
function box(mesh,x,y,z,w,h,d,c,rot=0){
 const tx=(a,b)=>[x+a*Math.cos(rot)-b*Math.sin(rot),z+a*Math.sin(rot)+b*Math.cos(rot)];
 let v=[];for(let yy of [y,y+h])for(let [a,b] of [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]){let [xx,zz]=tx(a,b);v.push([xx,yy,zz]);}
 for(let ids of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]])face(mesh,ids.map(i=>v[i]),c);
}
function extrude(mesh,pts,thick,c,rot=.5){
 const tx=(x,y,z)=>[x*Math.cos(rot)-z*Math.sin(rot),y,x*Math.sin(rot)+z*Math.cos(rot)];
 let a=pts.map(([x,y])=>tx(x,y,-thick/2)),b=pts.map(([x,y])=>tx(x,y,thick/2));
 face(mesh,a,c);face(mesh,b,c);for(let i=0;i<a.length;i++){let j=(i+1)%a.length;face(mesh,[a[i],a[j],b[j],b[i]],c);}
}
function sculpt(type,color){
 const stone=color==='w'?'#e4cfaa':'#50576f',trim=color==='w'?'#bc9451':'#8d84bf',gem=color==='w'?'#63a398':'#a974d9',m=[];
 ring(m,[[.31,0],[.35,.055],[.35,.105],[.29,.155],[.25,.19],[.25,.23]],stone);
 ring(m,[[.28,.12],[.28,.145],[.25,.17]],trim);
 if(type==='r'){
  ring(m,[[.24,.23],[.25,.32],[.20,.43],[.20,.79],[.29,.83],[.29,.94],[.22,.96]],stone,8);
  for(let i=0;i<4;i++){let a=i*Math.PI/2;box(m,.21*Math.cos(a),.92,.21*Math.sin(a),.23,.14,.17,trim,a);}
  ring(m,[[.21,.69],[.24,.73],[.24,.76],[.21,.79]],trim,8);
 }else if(type==='n'){
  ring(m,[[.25,.23],[.19,.34],[.20,.48]],stone);
  extrude(m,[[-.21,.35],[.19,.35],[.16,.63],[.29,.71],[.26,.88],[.09,1.03],[-.06,1.15],[-.10,.96],[-.24,.89],[-.30,.69],[-.12,.56]],.25,stone,-.56);
  box(m,-.13,.77,.13,.055,.055,.034,gem,-.56);
  ring(m,[[.19,.38],[.21,.41],[.2,.44]],trim);
 }else{
  let h=type==='p'?.65:type==='b'?1.00:type==='q'?1.08:1.14;
  ring(m,[[.24,.23],[.22,.31],[.13,h-.27],[.19,h-.20],[.22,h-.14],[.16,h-.08]],stone);
  ring(m,[[.22,h-.16],[.24,h-.14],[.23,h-.11],[.16,h-.09]],trim);
  if(type==='p'){
    ring(m,[[.13,h-.08],[.17,h],[.16,h+.10],[.10,h+.16],[0,h+.18]],stone);
    box(m,0,h+.03,.15,.10,.04,.025,gem);
  }else if(type==='b'){
    ring(m,[[.25,h-.09],[.26,h-.045],[.15,h-.025],[.13,h+.10],[.035,h+.30],[0,h+.35]],stone);
    ring(m,[[.18,h-.02],[.20,h+.012],[.14,h+.035]],trim);
    box(m,-.25,.32,0,.045,.65,.05,trim,.25);ring(m,[[.05,.97],[.085,1.04],[.025,1.12]],gem,8,-.25,0);
  }else{
    ring(m,[[.16,h-.08],[.22,h-.02],[.19,h+.10],[.15,h+.16]],stone);
    ring(m,[[.22,h+.10],[.26,h+.13],[.26,h+.19],[.18,h+.22]],trim);
    const count=type==='q'?6:4;for(let i=0;i<count;i++){let a=i*TAU/count;ring(m,[[.065,h+.19],[.038,h+.30],[0,h+.34]],trim,6,.19*Math.cos(a),.19*Math.sin(a));}
    if(type==='k'){box(m,0,h+.18,0,.068,.28,.07,trim);box(m,0,h+.34,0,.25,.066,.07,trim);}else ring(m,[[.06,h+.22],[.08,h+.30],[0,h+.42]],gem,8);
  }
 }
 return m;
}
const MESH={};for(let color of ['w','b'])for(let t of Object.keys(TYPES))MESH[color+t]=sculpt(t,color);
function create(container,opts={}){
 const wrap=document.createElement('div');wrap.className='wizard3d-view';Object.assign(wrap.style,{position:'relative',width:'100%',aspectRatio:'1 / 1.04',overflow:'hidden',borderRadius:'14px',background:'#110f1e',isolation:'isolate',touchAction:'manipulation'});
 const canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');Object.assign(canvas.style,{width:'100%',height:'100%',display:'block'});wrap.appendChild(canvas);
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('3D canvas unavailable');
 const status=document.createElement('span');status.textContent='3D board ready';status.setAttribute('role','status');Object.assign(status.style,{position:'absolute',left:'8px',top:'6px',font:'10px sans-serif',color:'#c1acdc',pointerEvents:'none'});wrap.appendChild(status);
 const layer=document.createElement('div');Object.assign(layer.style,{position:'absolute',inset:'0',pointerEvents:'none'});wrap.appendChild(layer);container.appendChild(wrap);
 let state,prev=null,anim=null,raf=0,dead=false,W=320,H=335,scale=1,ox=0,oy=0,buttons=new Map();
 const reduced=()=>window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layout(){
   const rect=wrap.getBoundingClientRect();W=Math.max(180,rect.width||320);H=Math.max(180,rect.height||W*1.04);const dpr=Math.min(window.devicePixelRatio||1,1.75);
   canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   let corners=[project(-4,0,4),project(4,0,4),project(-4,0,-4),project(4,0,-4),project(0,1.4,-4)];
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
 let elapsed=anim?Math.min(1,(t-anim.start)/anim.duration):1,objects=[];
 for(let row of state.board||[])for(let pc of row)if(pc){let sq=pc.square||null;if(!sq)continue;let [x,z]=coords(sq,state.flipped),y=0;
 if(anim&&sq===anim.move.to&&elapsed<1){let [a,b]=coords(anim.move.from,state.flipped);let e=elapsed*elapsed*(3-2*elapsed);x=a+(x-a)*e;z=b+(z-b)*e;y=Math.sin(Math.PI*elapsed)*(pc.type==='n'?.65:.31);}
 objects.push({pc,x,z,y,opacity:1});}
 if(anim&&anim.captured&&elapsed<.86){let cap=anim.captured,[x,z]=coords(cap.square,state.flipped);objects.push({pc:cap,x,z,y:0,opacity:Math.max(0,1-Math.max(0,elapsed-.40)/.46),crumble:Math.max(0,elapsed-.42)});}
 objects.sort((a,b)=>a.z-b.z);
 for(let o of objects){let a=p(o.x,.02,o.z);ctx.globalAlpha=.25*o.opacity;ctx.fillStyle='#170e19';ctx.beginPath();ctx.ellipse(a[0]+scale*.055,a[1]+scale*.035,scale*.23,scale*.125,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
 let faces=MESH[o.pc.color+o.pc.type].map(f=>{let v=f.v.map(v=>p(o.x+v[0],o.y+v[1]*(1-(o.crumble||0)*.7),o.z+v[2]));let [b,c,d]=f.v;let a=[c[0]-b[0],c[1]-b[1],c[2]-b[2]],q=[d[0]-b[0],d[1]-b[1],d[2]-b[2]],nx=a[1]*q[2]-a[2]*q[1],ny=a[2]*q[0]-a[0]*q[2],nz=a[0]*q[1]-a[1]*q[0],l=Math.hypot(nx,ny,nz)||1;return {v,depth:v.reduce((s,a)=>s+a[2],0)/v.length,fill:shade(f.c,.66+.44*Math.abs((nx*-.46+ny*.8+nz*.38)/l))};});faces.sort((a,b)=>b.depth-a.depth);
 ctx.globalAlpha=o.opacity;for(let f of faces)polygon(f.v,f.fill,undefined);ctx.globalAlpha=1;}
 if(anim&&anim.captured&&elapsed>.42&&elapsed<1){let [x,z]=coords(anim.captured.square,state.flipped),a=p(x,.31,z),fade=1-elapsed;ctx.globalAlpha=fade;for(let i=0;i<13;i++){let u=i*TAU/13,rad=(elapsed-.3)*scale*.65;ctx.strokeStyle=i%2?'#eed9a0':'#b5a3ff';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(a[0]+Math.cos(u)*rad*.7,a[1]+Math.sin(u)*rad*.6);ctx.lineTo(a[0]+Math.cos(u)*rad,a[1]+Math.sin(u)*rad);ctx.stroke();}ctx.globalAlpha=1;}
 if(anim&&elapsed<1){raf=requestAnimationFrame(draw);}else{anim=null;raf=0;}
 }
 function render(next){if(dead)return false;let old=state;state=next||{};if(state.animation&&old&&!reduced()&&state.animate!==false){let move=state.animation,cap=lookup(old.board,move.to);if(move.captured&&!cap){let sq=move.to[0]+move.from[1];cap=lookup(old.board,sq);}
 if(cap)cap={...cap,square:cap.square||move.to};anim={move,captured:move.captured?cap:null,start:performance.now(),duration:move.captured?730:420};}else if(state.animate===false||reduced()||(old&&old.flipped!==state.flipped)){anim=null;}
 if(raf){cancelAnimationFrame(raf);raf=0;}layout();makeButtons();draw();wrap.dataset.wizardReady='true';return true;
 }
 const resize=()=>{if(!dead&&state){layout();makeButtons();if(raf)cancelAnimationFrame(raf);draw();}};
 const observer=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;if(observer)observer.observe(wrap);else window.addEventListener('resize',resize);
 return {render,destroy(){dead=true;if(raf)cancelAnimationFrame(raf);if(observer)observer.disconnect();else window.removeEventListener('resize',resize);wrap.remove();}};
}
root.WizardChess3D={create};if(typeof module==='object'&&module.exports)module.exports={project,coords,squareAt,sculpt};
})(typeof window!=='undefined'?window:globalThis);
