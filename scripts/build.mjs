// Genera dist/ (sitio estático) a partir de app/auditoria.html + el shim de Supabase.
import fs from 'node:fs';
let h=fs.readFileSync('app/auditoria.html','utf8');
const a="const evSrc=id=>'/_blob/'+id;";
if(!h.includes(a))throw new Error('No se encontró evSrc en la app');
h=h.replace(a,"const evSrc=id=>window.__evSrc?window.__evSrc(id):'/_blob/'+id;");
const inject='<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js"></script>\n<script src="config.js"></script>\n<script src="claude-shim.js"></script>\n';
const i=h.indexOf('<script>');if(i<0)throw new Error('No se encontró el script principal');
h=h.slice(0,i)+inject+h.slice(i);
fs.mkdirSync('dist',{recursive:true});
fs.writeFileSync('dist/index.html',h);
fs.copyFileSync('web/claude-shim.js','dist/claude-shim.js');
if(fs.existsSync('web/config.js'))fs.copyFileSync('web/config.js','dist/config.js');
fs.writeFileSync('dist/.nojekyll','');
console.log('dist/ listo');
