# Puesta en marcha en la web (GitHub Pages + Supabase)

La app original usa el runtime de Claude Artifacts (`claude.use('db'|'user'|'assets'|'downloads')`). Para la web, `web/claude-shim.js` implementa esa misma API con Supabase, así que el código de la app no cambia (solo `scripts/build.mjs` ajusta la ruta de las imágenes de evidencia).

## 1. Supabase
1. Crea un proyecto en supabase.com.
2. SQL Editor: ejecuta `supabase/migrations/0001_init.sql`.
3. Authentication → Providers → Email: deja activo el enlace mágico y **desactiva "Allow new users to sign up"**. Authentication → URL Configuration: pon como Site URL y Redirect URL la dirección final del sitio.
4. Invita a cada usuario (Authentication → Users → Invite). Cada uno recibe el rol `reader`.
5. Da permisos de edición (SQL Editor):
   ```sql
   update public.profiles set role='editor' where email='tu@correo.com';  -- o 'admin'
   ```
   Roles: `reader` solo lee; `editor` y `admin` leen y escriben (cargas, revisiones, evidencias).

## 2. Migrar los datos actuales (opcional)
Con un respaldo en carpetas `respaldo/<coleccion>/<id>.json`:
```bash
SUPABASE_URL=https://xxx.supabase.co SUPABASE_SERVICE_KEY=... node scripts/import-snapshot.mjs ./respaldo
```
La clave `service_role` es secreta: solo en tu terminal, nunca en el repo.

## 3. Publicar
1. GitHub → Settings → Pages → Source: **GitHub Actions**. (En repos privados Pages requiere un plan de pago; si no, usa Cloudflare Pages o Netlify con el comando `node scripts/build.mjs` y carpeta `dist`.)
2. Settings → Secrets and variables → Actions → **Variables**: `SUPABASE_URL` y `SUPABASE_ANON_KEY` (la clave anon es pública; la protección la dan las políticas RLS).
3. Cada push a `main` publica el sitio.

## Prueba local
```bash
cp web/config.example.js web/config.js   # completa los valores
node scripts/build.mjs && npx serve dist
```

## Modelo de datos
Una tabla `docs(collection, id, data jsonb)` con las colecciones: companies, tests, hallazgos, staging, reports, decl, prorrogas, feriados, evid. Las capturas van al bucket privado `evidencias`.
