# Reglas del Proyecto: Menús BLW (`blw.cmsnode.uk`)

Estas reglas se aplican siempre en este repositorio al diseñar recetas, generar menús semanales o modificar la web.

## 1. Seguridad Alimentaria BLW (Innegociable < 12 meses)
- **Cero sal añadida** (cuidado con conservas, caldos comerciales y mariscos: enjuagar legumbres de bote y descartar el caldo de almejas).
- **Cero azúcar añadido** ni edulcorantes.
- **Cero miel** (riesgo de botulismo infantil).
- **Sin lácteos por defecto** (`dairyFree: true`) salvo indicación explícita del usuario.
- Toda proteína animal (carne, pescado revisado de 0 espinas, huevo) debe cocinarse al **100 %**.
- No incluir alimentos con alto riesgo de atragantamiento sin modificación segura (uvas/cherry en cuartos, frutos secos solo en crema muy fina, pieles duras peladas).

## 2. Estructura del Menú Semanal
- **Lunes a Viernes:** Desayuno + Merienda + Cena. **Mediodía marcado como `daycare: true`** (el bebé come en la guardería).
- **Sábado y Domingo:** Desayuno + Comida + Merienda + Cena.
- **Cenas limpias:** Priorizar recetas con `cleanliness: "clean"` (bastones, tortitas, hamburguesitas, tortilla en tiras).
- **Batch cooking ("Cocinar 1 vez, comer 2"):**
  - Lote 1 (`batchGroup: "1"`): Lunes (`A`) y Miércoles (`B`)
  - Lote 2 (`batchGroup: "2"`): Martes (`A`) y Jueves (`B`)
  - Lote 3 (`batchGroup: "3"`): Viernes (`A`) y Domingo (`B`)
  - Sábado: cena exprés (`express: true`) o ración de congelador (`fromFreezer: true`).
- **Sinergia Hierro + Vitamina C:** Cuando un desayuno o comida principal tenga `ironRich: true`, priorizar una guarnición/fruta con `vitC: true` en `sideIds`.

## 3. Arquitectura de Datos y Validación
- Base de recetas: `public/data/recipes.json` (fuente original en `base_de_conocimiento_blw_para_app.md`).
- Menú publicado activo: `public/data/current-menu.json`.
- Historial semanal: `public/data/menus/YYYY-Www.json` + índice en `public/data/menus/index.json`.
- **Obligatorio:** Tras cualquier cambio en `recipes.json`, `current-menu.json` o `menus/*.json`, ejecutar `npm run validate:data` antes de confirmar o hacer push.
- No romper los `id` existentes de `recipes.json` si están referenciados en menús archivados.

## 4. Comandos Útiles (Windows PowerShell)
- En PowerShell usar `npm.cmd` si `npm.ps1` está bloqueado por política de ejecución.
- Validar datos: `node scripts/validate-data.mjs`
- Generar menú semanal: `node scripts/generate-menu.mjs`
- Compilar web: `npm.cmd run build`
