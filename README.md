# Control de Cumplimiento Tributario

Aplicación web (un solo HTML, bilingüe español / chino simplificado) para la auditoría anual de cumplimiento tributario de ECSA, HCSA, MMSA, EXSA y PCSA, basada en el programa FIN.01–FIN.26.

- `app/auditoria.html`: la app (versión 37 publicada como Claude Artifact). Usa las capacidades `db`, `downloads`, `user` y `assets` del runtime de Artifacts para guardar datos y evidencias, por lo que necesita ese entorno para persistir información.
- `skills/sri-cumplimiento/`: skill de Claude in Chrome que extrae declaraciones y anexos del SRI en una sola tabla para pegar en Trabajo → Cargar datos.
- `i18n/zh_dict.json`: diccionario ES→ZH (ya incrustado en el HTML).

Las cargas son incrementales: solo se agregan períodos nuevos y sustitutivas nuevas; las revisiones ya justificadas no se modifican.

Para correrla en la web fuera de Claude, ver `docs/SETUP.md` (Supabase + GitHub Pages). Los datos de las compañías no están en este repositorio.
