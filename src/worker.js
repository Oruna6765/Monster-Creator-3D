const json=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
const encoder=new TextEncoder();
const b64url=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const randomToken=()=>b64url(crypto.getRandomValues(new Uint8Array(32)));
const sha256=async s=>b64url(await crypto.subtle.digest("SHA-256",encoder.encode(s)));
const passwordHash=async(password,salt)=>{const key=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(atob(salt.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((salt.length+3)%4)),c=>c.charCodeAt(0)),iterations:310000,hash:"SHA-256"},key,256);return b64url(bits)};
const saltNew=()=>b64url(crypto.getRandomValues(new Uint8Array(16)));
const cookie=(token,maxAge)=>"mc3d_session="+token+"; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+maxAge;
const getCookie=(request,name)=>{const item=(request.headers.get("Cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith(name+"="));return item?item.slice(name.length+1):null};
const validLogin=id=>typeof id==="string"&&/^[A-Za-z0-9_]{4,20}$/.test(id)&&!id.includes("@");
const validPassword=p=>typeof p==="string"&&p.length>=10&&p.length<=128;
async function sessionUser(request,env){const token=getCookie(request,"mc3d_session");if(!token)return null;const hash=await sha256(token);const row=await env.DB.prepare("SELECT users.id, users.login_id FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.token_hash=? AND sessions.expires_at>?").bind(hash,Date.now()).first();return row||null}
function sameOrigin(request){const origin=request.headers.get("Origin");return !origin||origin===new URL(request.url).origin}
export default{
 async fetch(request,env){
  const url=new URL(request.url);
  if(!url.pathname.startsWith("/api/"))return env.ASSETS.fetch(request);
  if(!env.DB)return json({error:"D1 binding is not configured"},503);
  if(!sameOrigin(request))return json({error:"Cross-origin request blocked"},403);
  const path=url.pathname;
  if(path==="/api/auth/register"&&request.method==="POST"){
   let body;try{body=await request.json()}catch{return json({error:"入力内容を確認してください。"},400)}
   const id=body?.loginId,password=body?.password;
   if(!validLogin(id))return json({error:"ログインIDは半角英数字と_の4〜20文字で設定してください。メールアドレスは使えません。"},400);
   if(!validPassword(password))return json({error:"パスワードは10〜128文字で設定してください。"},400);
   const salt=saltNew(),hash=await passwordHash(password,salt),userId=crypto.randomUUID(),token=randomToken(),now=Date.now();
   try{await env.DB.prepare("INSERT INTO users(id,login_id,password_hash,password_salt,created_at) VALUES(?,?,?,?,?)").bind(userId,id,hash,salt,now).run()}catch{return json({error:"そのログインIDはすでに使われています。"},409)}
   await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(await sha256(token),userId,now+30*86400000,now).run();
   return json({ok:true,loginId:id},{headers:{}}).then(r=>new Response(r.body,{status:201,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Set-Cookie":cookie(token,30*86400)}}));
  }
  if(path==="/api/auth/login"&&request.method==="POST"){
   let body;try{body=await request.json()}catch{return json({error:"入力内容を確認してください。"},400)}
   const id=body?.loginId,password=body?.password;
   if(!validLogin(id)||typeof password!=="string"||password.length>128)return json({error:"ログインIDまたはパスワードが違います。"},401);
   const user=await env.DB.prepare("SELECT id,login_id,password_hash,password_salt,failed_attempts,locked_until FROM users WHERE login_id=? COLLATE NOCASE").bind(id).first();
   if(!user)return json({error:"ログインIDまたはパスワードが違います。"},401);
   const now=Date.now();if(user.locked_until&&user.locked_until>now)return json({error:"ログイン試行が多すぎます。しばらくしてから再試行してください。"},429);
   const candidate=await passwordHash(password,user.password_salt);
   if(candidate!==user.password_hash){const fails=(user.failed_attempts||0)+1,locked=fails>=5?now+15*60*1000:0;await env.DB.prepare("UPDATE users SET failed_attempts=?,locked_until=? WHERE id=?").bind(fails,locked,user.id).run();return json({error:"ログインIDまたはパスワードが違います。"},401)}
   await env.DB.prepare("UPDATE users SET failed_attempts=0,locked_until=0 WHERE id=?").bind(user.id).run();
   const token=randomToken();await env.DB.prepare("INSERT INTO sessions(token_hash,user_id,expires_at,created_at) VALUES(?,?,?,?)").bind(await sha256(token),user.id,now+30*86400000,now).run();
   return new Response(JSON.stringify({ok:true,loginId:user.login_id}),{headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","Set-Cookie":cookie(token,30*86400)}});
  }
  if(path==="/api/auth/logout"&&request.method==="POST"){
   const token=getCookie(request,"mc3d_session");if(token)await env.DB.prepare("DELETE FROM sessions WHERE token_hash=?").bind(await sha256(token)).run();
   return new Response(JSON.stringify({ok:true}),{headers:{"Content-Type":"application/json","Cache-Control":"no-store","Set-Cookie:":"mc3d_session=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0"}});
  }
  if(path==="/api/auth/me"&&request.method==="GET"){const user=await sessionUser(request,env);return user?json({authenticated:true,loginId:user.login_id}):json({authenticated:false},401)}
  if(path==="/api/save"){
   const user=await sessionUser(request,env);if(!user)return json({error:"ログインしてください。"},401);
   if(request.method==="GET"){const row=await env.DB.prepare("SELECT save_json,updated_at FROM player_saves WHERE player_id=?").bind(user.id).first();if(!row)return json({save:null});try{return json({save:JSON.parse(row.save_json),updatedAt:row.updated_at})}catch{return json({error:"セーブデータを読み込めません。"},500)}}
   if(request.method==="PUT"){let body;try{body=await request.json()}catch{return json({error:"Invalid JSON"},400)}if(!body?.save||typeof body.save!=="object"||Array.isArray(body.save))return json({error:"Invalid save data"},400);const payload=JSON.stringify(body.save);if(payload.length>16000)return json({error:"Save data too large"},413);const now=Date.now();await env.DB.prepare("INSERT INTO player_saves(player_id,save_json,updated_at) VALUES(?,?,?) ON CONFLICT(player_id) DO UPDATE SET save_json=excluded.save_json,updated_at=excluded.updated_at").bind(user.id,payload,now).run();return json({ok:true,updatedAt:now})}
   return json({error:"Method not allowed"},405)
  }
  return json({error:"Not found"},404);
 }
};