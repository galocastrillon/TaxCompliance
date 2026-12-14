// Importa un respaldo local (carpeta/<coleccion>/<id>.json) a Supabase.
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_KEY=... node scripts/import-snapshot.mjs ./respaldo
// Usa la clave service_role (secreta: nunca la subas al repositorio ni al navegador).
import fs from 'node:fs';import path from 'node:path';
const {SUPABASE_URL:U,SUPABASE_SERVICE_KEY:K}=process.env,dir=process.argv[2];
if(!U||!K||!dir){console.error('Faltan SUPABASE_URL, SUPABASE_SERVICE_KEY o la carpeta');process.exit(1)}
const cols=['companies','tests','hallazgos','staging','reports','decl','prorrogas','feriados','evid'];
for(const c of cols){const d=path.join(dir,c);if(!fs.existsSync(d))continue;
  const rows=fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>{const j=JSON.parse(fs.readFileSync(path.join(d,f),'utf8'));const id=f.slice(0,-5);delete j.id;return{collection:c,id,data:j}});
  for(let i=0;i<rows.length;i+=200){
    const r=await fetch(U+'/rest/v1/docs',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+K,'Content-Type':'application/json',Prefer:'resolution=merge-duplicates'},body:JSON.stringify(rows.slice(i,i+200))});
    if(!r.ok){console.error(c,r.status,await r.text());process.exit(1)}}
  console.log(c,rows.length)}
