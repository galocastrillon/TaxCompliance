/* Reemplaza el runtime de Claude Artifacts (window.claude) usando Supabase.
   Implementa: use('db'), use('user'), use('assets'), use('downloads'). */
(function(){
  const cfg=window.TAX_CONFIG||{};
  const sb=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY);
  const BUCKET='evidencias';
  let session=null,role=null;
  const err=(code)=>Object.assign(new Error(code),{code});

  async function loadRole(){
    const {data}=await sb.from('profiles').select('role').eq('user_id',session.user.id).maybeSingle();
    role=data?data.role:null;
  }
  function loginUI(){
    return new Promise(res=>{
      const d=document.createElement('div');
      d.style.cssText='position:fixed;inset:0;background:#0b1b2b;display:flex;align-items:center;justify-content:center;z-index:99999;font-family:system-ui,sans-serif';
      d.innerHTML='<form style="background:#fff;padding:28px;border-radius:12px;width:min(360px,90vw)"><h2 style="margin:0 0 6px">Control de Cumplimiento Tributario</h2><p style="color:#555;margin:0 0 14px">Ingresa tu correo autorizado y te enviamos un enlace de acceso.</p><input type="email" required placeholder="correo@empresa.com" style="width:100%;padding:10px;font-size:16px;box-sizing:border-box"><button style="margin-top:12px;width:100%;padding:10px;font-size:16px">Enviar enlace</button><p class="m" style="color:#555;margin:10px 0 0"></p></form>';
      document.body.append(d);
      d.querySelector('form').onsubmit=async e=>{e.preventDefault();
        const {error}=await sb.auth.signInWithOtp({email:d.querySelector('input').value.trim(),options:{shouldCreateUser:false,emailRedirectTo:location.href.split('#')[0]}});
        d.querySelector('.m').textContent=error?'No se pudo enviar: '+error.message:'Revisa tu correo y abre el enlace.'};
      sb.auth.onAuthStateChange((_,s)=>{if(s){d.remove();res(s)}});
    });
  }
  async function ensureSession(){
    const {data}=await sb.auth.getSession();session=data.session||await loginUI();await loadRole();
    if(!role){document.body.innerHTML='<p style="padding:24px;font-family:system-ui">Tu usuario no tiene acceso. Pide a un administrador que te dé permiso.</p>';throw err('forbidden')}
  }

  function db(){
    return{collection:col=>({
      doc:id=>({
        async set(data){const {error}=await sb.from('docs').upsert({collection:col,id,data});if(error)throw err(error.code||'error')},
        async delete(){const {error}=await sb.from('docs').delete().eq('collection',col).eq('id',id);if(error)throw err(error.code||'error')}}),
      onSnapshot(ok,fail){
        const cache=new Map();
        const emit=()=>ok({docs:[...cache].map(([id,data])=>({id,data:()=>data}))});
        sb.from('docs').select('id,data').eq('collection',col).then(({data,error})=>{
          if(error)return fail&&fail(err(error.code||'error'));data.forEach(r=>cache.set(r.id,r.data));emit()});
        sb.channel('docs-'+col).on('postgres_changes',{event:'*',schema:'public',table:'docs',filter:'collection=eq.'+col},p=>{
          if(p.eventType==='DELETE')cache.delete(p.old.id);else cache.set(p.new.id,p.new.data);emit()}).subscribe();
      }})}}

  const urls=new Map(),pending=new Set();
  const blank='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
  window.__evSrc=id=>{
    if(urls.has(id))return urls.get(id);
    if(!pending.has(id)){pending.add(id);
      sb.storage.from(BUCKET).download(id).then(({data})=>{if(data){urls.set(id,URL.createObjectURL(data));if(typeof render==='function')render()}})}
    return blank};

  const api={
    db:db,
    user:()=>({id:async()=>session.user.id,can:async p=>p==='data.write'?(role==='editor'||role==='admin'):true}),
    assets:()=>({
      async upload(blob){const id=(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2))+'.jpg';
        const {error}=await sb.storage.from(BUCKET).upload(id,blob,{contentType:blob.type||'image/jpeg'});if(error)throw err(error.statusCode||'error');return{id}},
      async delete(id){await sb.storage.from(BUCKET).remove([id]);urls.delete(id)}}),
    downloads:()=>({async save({filename,data}){
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}})
  };
  let ready=null;
  window.claude={use:async name=>{ready=ready||ensureSession();await ready;if(!api[name])throw err('unsupported');return api[name]()}};
})();
