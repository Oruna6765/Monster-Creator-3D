import './style.css';
import * as THREE from 'three';
const $=id=>document.getElementById(id);
const playerIdKey='mc3d-player-id';
let playerId=localStorage.getItem(playerIdKey);
if(!playerId){playerId=crypto.randomUUID();localStorage.setItem(playerIdKey,playerId)}
const state={coins:120,crystals:0,team:[{id:'ember',name:'フレアウル',kind:'wolf',color:0xf07850,level:1,power:18,hp:44}],selected:0,busy:false};
let cloudStatus='local';
async function cloudSave(){
  const save={coins:state.coins,crystals:state.crystals,team:state.team,selected:state.selected};
  localStorage.setItem('mc3d-save',JSON.stringify(save));
  try{
    const res=await fetch('/api/save',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({playerId,save})});
    if(!res.ok) throw new Error('cloud save failed');
    cloudStatus='cloud';toast('クラウドにセーブしました。');
  }catch{cloudStatus='local';toast('ローカル保存しました。Cloudflare D1の設定後にクラウド保存できます。')}
}
async function cloudLoad(){
  try{
    const res=await fetch('/api/save?playerId='+encodeURIComponent(playerId));
    if(!res.ok) throw new Error('cloud load failed');
    const data=await res.json();
    if(data.save){Object.assign(state,data.save);if(!Array.isArray(state.team)||!state.team.length)throw new Error('invalid team');}
    cloudStatus='cloud';
  }catch{cloudStatus='local'}
  updateUI();
}
const catalog=[{id:'moss',name:'モスリーフ',kind:'slime',color:0x6cc98a,cost:75,power:14,hp:58},{id:'aqua',name:'アクアフィン',kind:'fish',color:0x55bde9,cost:95,power:20,hp:42},{id:'volt',name:'ボルトン',kind:'bird',color:0xf1c94f,cost:120,power:23,hp:38},{id:'luna',name:'ルナミミ',kind:'cat',color:0xa98bea,cost:145,power:21,hp:50}];
const scene=new THREE.Scene();scene.background=new THREE.Color(0x9bd4d0);scene.fog=new THREE.Fog(0x9bd4d0,22,62);
const camera=new THREE.PerspectiveCamera(55,1,.1,100);camera.position.set(0,5,9);
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
scene.add(new THREE.HemisphereLight(0xe8ffff,0x46634c,2.1));const sun=new THREE.DirectionalLight(0xfff4d7,2.5);sun.position.set(-8,14,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
const mat=(c,r=.75)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mat(0x76b979));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const grid=new THREE.GridHelper(100,50,0x6aa878,0x6aa878);grid.position.y=.01;grid.material.transparent=true;grid.material.opacity=.12;scene.add(grid);
function box(parent,c,pos,scale){const o=new THREE.Mesh(new THREE.BoxGeometry(...scale),mat(c));o.position.set(...pos);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
function sphere(parent,c,pos,scale){const o=new THREE.Mesh(new THREE.SphereGeometry(1,20,16),mat(c));o.position.set(...pos);o.scale.set(...scale);o.castShadow=true;parent.add(o);return o}
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);box(g,0x805a3d,[0,.65*s,0],[.28*s,1.3*s,.28*s]);for(let i=0;i<3;i++)sphere(g,[0x398b63,0x4da16a,0x63b477][i],[0,(1.45+i*.35)*s,0],[.7*s,.65*s,.7*s]);scene.add(g)}
for(let i=0;i<45;i++){let x=(Math.random()-.5)*48,z=(Math.random()-.5)*48;if(Math.abs(x)<6&&Math.abs(z)<6)continue;tree(x,z,.7+Math.random()*.6)}
// stepping stones and path
for(let i=0;i<12;i++){let s=new THREE.Mesh(new THREE.CylinderGeometry(.55,.7,.13,7),mat(0x9aab92));s.position.set(Math.sin(i*.24)*1.1,.08,5-i*1.25);s.rotation.y=i*.2;scene.add(s)}
// player
const player=new THREE.Group();scene.add(player);sphere(player,0x426c9c,[0,1.05,0],[.42,.56,.32]);sphere(player,0xf2c99d,[0,1.78,.02],[.32,.34,.3]);sphere(player,0x35415b,[0,2.02,-.04],[.35,.19,.34]);for(let s of [-1,1])sphere(player,0x26364e,[s*.12,1.8,.29],[.045,.06,.035]);for(let s of [-1,1])box(player,0x273d5b,[s*.2,.47,0],[.16,.5,.18]);player.position.set(0,0,4);
const companions=new THREE.Group();scene.add(companions);
function makeMonster(m){let g=new THREE.Group(),c=m.color; sphere(g,c,[0,.48,0],[.55,.48,.5]);if(m.kind==='wolf'||m.kind==='cat'){sphere(g,c,[0,.95,.05],[.4,.38,.38]);for(let s of [-1,1]){let e=sphere(g,c,[s*.25,1.28,0],[.13,.25,.12]);e.rotation.z=s*-.25;sphere(g,0xffffff,[s*.15,.98,.35],[.09,.1,.04]);sphere(g,0x20243a,[s*.15,.98,.39],[.04,.06,.02])}}else if(m.kind==='slime'){sphere(g,c,[0,.82,0],[.52,.55,.5]);for(let s of [-1,1]){sphere(g,0xffffff,[s*.17,.84,.43],[.1,.12,.04]);sphere(g,0x20243a,[s*.17,.84,.46],[.04,.06,.02])}}else if(m.kind==='fish'){sphere(g,c,[0,.7,0],[.65,.38,.42]);let t=sphere(g,0x9cecff,[0,.7,-.57],[.2,.35,.1]);t.rotation.x=.4}else{sphere(g,0xfef0a0,[0,.75,.45],[.18,.13,.2]);for(let s of [-1,1])sphere(g,0xffffff,[s*.2,.9,.35],[.1,.1,.04])}return g}
let buddy=makeMonster(state.team[0]);buddy.position.set(-1.3,0,5.2);scene.add(buddy);
const crystals=[];function crystal(x,z){let g=new THREE.Group();let m=new THREE.Mesh(new THREE.OctahedronGeometry(.42),new THREE.MeshStandardMaterial({color:0x7fffe0,emissive:0x28b995,emissiveIntensity:1.5,roughness:.2,metalness:.2}));m.position.y=.8;m.scale.y=1.4;g.add(m);let glow=new THREE.PointLight(0x72ffda,2,4);glow.position.y=1;g.add(glow);g.position.set(x,0,z);scene.add(g);crystals.push(g)}
[[-4,-4],[4,-8],[-7,5],[8,3],[1,-13],[12,-5],[-12,-10]].forEach(p=>crystal(...p));
const portal=new THREE.Group();portal.position.set(0,0,-18);scene.add(portal);let tor=new THREE.Mesh(new THREE.TorusGeometry(2,.18,14,60),mat(0x8b7cf3,.3));tor.position.y=2.2;portal.add(tor);let glow=new THREE.PointLight(0x9c85ff,30,12);glow.position.y=2;portal.add(glow);box(portal,0x4c477a,[0,.2,0],[2.8,.4,.8]);
let keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key.toLowerCase()==='e')interact()});addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
let drag=false,lastX=0,yaw=0;renderer.domElement.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX});addEventListener('pointerup',()=>drag=false);addEventListener('pointermove',e=>{if(drag){yaw-=(e.clientX-lastX)*.006;lastX=e.clientX}});
document.querySelectorAll('[data-move]').forEach(b=>{let k=b.dataset.move;b.addEventListener('pointerdown',e=>{e.preventDefault();keys['touch'+k]=true});['pointerup','pointerleave','pointercancel'].forEach(ev=>b.addEventListener(ev,()=>keys['touch'+k]=false))});
function toast(t){$('toast').textContent=t}
function updateUI(){ localStorage.setItem('mc3d-save',JSON.stringify({coins:state.coins,crystals:state.crystals,team:state.team,selected:state.selected}));$('coins').textContent=state.coins;$('crystalCount').textContent=state.crystals+' / 5';$('party').innerHTML=state.team.map((m,i)=>'<div class="member"><b>'+m.name+'</b><small>Lv.'+m.level+' · POW '+m.power+'</small></div>').join('');}
function interact(){let near=crystals.find(c=>c.position.distanceTo(player.position)<2.3);if(near){scene.remove(near);crystals.splice(crystals.indexOf(near),1);state.crystals++;state.coins+=12;updateUI();cloudSave();toast('クリスタルを発見！ +12 コイン');$('journal').textContent='クリスタルを集めている。あと '+Math.max(0,5-state.crystals)+' 個！';if(state.crystals>=5)toast('目標達成！ポータルの先に進んでみよう。');return}if(player.position.distanceTo(portal.position)<4){battle();return}toast('近くに調べられるものはないようだ。')}
function showModal(title,body){$('modalContent').innerHTML='<h2>'+title+'</h2>'+body;$('modal').classList.remove('hidden')}
$('close').onclick=()=>$('modal').classList.add('hidden');$('modal').addEventListener('click',e=>{if(e.target===$('modal'))$('modal').classList.add('hidden')});
$('teamBtn').onclick=()=>showModal('チーム編成',state.team.map((m,i)=>'<div class="option"><div><b>'+m.name+'</b><small>Lv.'+m.level+' · パワー '+m.power+'</small></div><button data-train="'+i+'">育成 25 ◈</button></div>').join('')+'<p class="muted">育成するとレベルとパワーが上がります。</p>');
$('modalContent').addEventListener('click',e=>{let b=e.target.closest('[data-train]');if(!b)return;let m=state.team[+b.dataset.train];if(state.coins<25){toast('コインが足りない！');return}state.coins-=25;m.level++;m.power+=5;m.hp+=8;updateUI();cloudSave();toast(m.name+'がレベルアップ！');$('teamBtn').click()});
$('shopBtn').onclick=()=>showModal('モンスターショップ',catalog.filter(c=>!state.team.some(m=>m.id===c.id)).map(m=>'<div class="option"><div><b>'+m.name+'</b><small>パワー '+m.power+' · HP '+m.hp+'</small></div><button data-buy="'+m.id+'">'+m.cost+' ◈</button></div>').join('')+'<p class="muted">仲間は最大4体まで連れていけます。</p>');
$('modalContent').addEventListener('click',e=>{let b=e.target.closest('[data-buy]');if(!b)return;let m=catalog.find(x=>x.id===b.dataset.buy);if(state.team.length>=4||state.coins<m.cost){toast(state.team.length>=4?'チームがいっぱいです':'コインが足りない！');return}state.coins-=m.cost;state.team.push({...m,level:1});updateUI();cloudSave();toast(m.name+'が仲間になった！');$('shopBtn').click()});
$('saveBtn').onclick=()=>cloudSave();
function battle(){if(state.busy)return;state.busy=true;let power=state.team.reduce((n,m)=>n+m.power,0),enemy=65+Math.floor(Math.random()*35);let win=power+Math.random()*35>enemy;let text=win?'勝利！チームの連携でクリスタルガーディアンを撃退した。':'今回は撤退。仲間を育ててもう一度挑戦しよう。';if(win){state.coins+=55;state.team.forEach(m=>m.level+=1);text+=' 55コインと経験値を獲得！'}updateUI();cloudSave();showModal('アリーナバトル', '<p>'+text+'</p><button id="battleClose" class="primary">草原に戻る</button>');$('battleClose').onclick=()=>{$('modal').classList.add('hidden');state.busy=false;toast(win?'勝利おめでとう！':'また挑戦しよう！')}}}
$('battleBtn').onclick=()=>{player.position.set(0,0,-15);toast('ポータルに到着！ Eキーで調べよう。')};
const clock=new THREE.Clock();function resize(){let w=$('game').clientWidth,h=$('game').clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()}new ResizeObserver(resize).observe($('game'));resize();
function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04),forward=Number(keys.w||keys.arrowup||keys.touchup)-Number(keys.s||keys.arrowdown||keys.touchdown),side=Number(keys.d||keys.arrowright||keys.touchright)-Number(keys.a||keys.arrowleft||keys.touchleft);let dir=new THREE.Vector3(side,0,forward);if(dir.length()>0){dir.normalize().applyAxisAngle(new THREE.Vector3(0,1,0),yaw);player.position.addScaledVector(dir,dt*5);player.rotation.y=Math.atan2(dir.x,dir.z)}player.position.x=THREE.MathUtils.clamp(player.position.x,-23,23);player.position.z=THREE.MathUtils.clamp(player.position.z,-27,23);let target=new THREE.Vector3(player.position.x,player.position.y+2.1,player.position.z);let camOffset=new THREE.Vector3(Math.sin(yaw)*7,4.2,Math.cos(yaw)*7);camera.position.lerp(target.clone().add(camOffset),.09);camera.lookAt(target);buddy.position.lerp(new THREE.Vector3(player.position.x-1.15,0,player.position.z+1.2),.06);buddy.rotation.y=player.rotation.y;buddy.position.y=Math.sin(clock.elapsedTime*3)*.06;crystals.forEach((c,i)=>{c.rotation.y+=dt*.9;c.position.y=Math.sin(clock.elapsedTime*2+i)*.08});tor.rotation.z+=dt*.35;renderer.render(scene,camera)}loop();
let saved=localStorage.getItem('mc3d-save');if(saved){try{let d=JSON.parse(saved);state.coins=d.coins??state.coins;state.crystals=d.crystals??0;state.team=d.team??state.team;state.selected=d.selected??0;buddy.parent?.remove(buddy);buddy=makeMonster(state.team[0]);scene.add(buddy)}catch{}}updateUI();cloudLoad();