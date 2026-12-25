(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LanProtocol=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 function create(role,game){return {role,game:role==='host'?game:null,sequence:0,ready:false}}
 function message(s,kind,move){if(kind==='start'&&s.role==='host'&&!s.ready&&['chess','checkers'].includes(s.game)){s.ready=true;return {type:'start',game:s.game,seq:0}}if(kind==='move'&&s.ready){return {type:'move',game:s.game,seq:s.sequence+1,move}}return null}
 function receive(s,m,apply){if(!m||typeof m!=='object')return false;if(!s.ready&&s.role==='guest'&&m.type==='start'&&m.seq===0&&['chess','checkers'].includes(m.game)){s.game=m.game;s.ready=true;return true}if(!s.ready||m.type!=='move'||m.game!==s.game||m.seq!==s.sequence+1||!m.move||!apply(m.move))return false;s.sequence++;return true}
 function sent(s){s.sequence++}
 return {create,message,receive,sent};
});
