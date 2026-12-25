---
name: generar-menu-blw
description: >-
  Genera, ajusta y valida un menú semanal BLW para el bebé en public/data/current-menu.json
  y el historial public/data/menus/. Usar cuando el usuario pida generar el menú de esta semana,
  cambiar platos concretos, añadir recetas al recetario o publicar un nuevo menú en blw.cmsnode.uk.
---

# Generar Menú Semanal BLW

Sigue este procedimiento cada vez que el usuario pida un nuevo menú semanal o ajustes sobre el menú activo.

## Pasos

1. **Leer el contexto actual**
   - Consulta las reglas base en [reglas_nutricionales.md](./references/reglas_nutricionales.md).
   - Revisa `public/data/current-menu.json` para ver los platos de la semana anterior (evitar repetirlos si es posible), la `stage` activa y los `toleratedAllergens`.
   - Revisa las preferencias del usuario en su mensaje (ej. *"mete pescado el martes"*, *"quita el tofu"*, *"el sábado tiramos de congelador"*).

2. **Generar el borrador base**
   - Para un menú aleatorio estándar, ejecuta:
     ```bash
     node scripts/generate-menu.mjs
     ```
   - Opciones útiles:
     - `--stage 6-8m|9-11m|12m+`
     - `--saturday-freezer` (deja la cena del sábado como ración de congelador)
     - `--allergens huevo,gluten,sesamo,pescado,soja,frutos_secos`
     - `--seed <numero>` (si quieres reproducibilidad)
     - `--week YYYY-Www` / `--title "Semana X · Desde ..."`
   - Si el usuario pidió cambios concretos (ej. un plato específico o un reto de alérgeno de 3 días), edita directamente `public/data/current-menu.json` y el archivo `public/data/menus/<weekId>.json` correspondiente manteniendo la coherencia de los lotes `1A/1B`, `2A/2B`, `3A/3B` y los `sideIds` (Hierro + Vitamina C).

3. **Validar siempre los datos**
   - Ejecuta:
     ```bash
     node scripts/validate-data.mjs
     ```
   - Si hay errores (ID inexistente, lácteos cuando `dairyFree: true`, ingrediente prohibido `< 12m`), corrígelos antes de continuar.

4. **Presentar resumen y ofrecer publicación**
   - Muestra una tabla compacta Lunes–Domingo (indicando `Guardería` en comidas L-V, lotes `1A/1B`, `2A/2B`, `3A/3B` y platos congelables).
   - Pregunta al usuario si quiere aprobar y hacer `git add` / `git commit` / `git push` para publicar en `https://blw.cmsnode.uk`.
