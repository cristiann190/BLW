# Menús BLW (`blw.cmsnode.uk`)

Planificador semanal de menús BLW para bebés, lista de la compra inteligente agrupada por pasillos y recetario adaptado por etapas (`6–8m`, `9–11m`, `12+m`).

## Características

- **Planning semanal responsive**: tarjetas por día en móvil y vista completa L–D en escritorio.
- **Lunes–Viernes sin comida** (guardería) + **cenas limpias en lotes alternos** (`L+X`, `M+J`, `V+D`) con opción `+ Congelar` que escala automáticamente la lista de la compra.
- **Opción "Tirar de congelador"** para noches puntuales (sin sumar ingredientes a la compra).
- **Lista de la compra normalizada**: agrupada por pasillos, básicos de despensa/especias plegables, desglose por receta, ítems manuales, checkboxes persistentes y botón *Copiar para WhatsApp*.
- **Recetario y Guía BLW rápida**: buscador, filtros por categoría/congelable/en menú actual, cortes adaptados a la etapa seleccionada y alertas de seguridad.
- **Doble generación semanal**:
  1. Botón **Generar menú** en la propia web (guardado como borrador local, exportable a JSON o compartible por enlace URL).
  2. **Skill de Gemini/Antigravity** (`.agents/skills/generar-menu-blw/`) + reglas permanentes (`GEMINI.md`) para generar y validar menús directamente desde el chat.

## Comandos

```bash
npm install
npm run dev
npm run validate:data
npm run generate:menu
npm run build
```

> En Windows PowerShell, usa `npm.cmd` si `npm.ps1` está deshabilitado por política de ejecución.

## Despliegue en GitHub Pages (`blw.cmsnode.uk`)

1. Crea un repositorio en GitHub y sube este proyecto a la rama `main`.
2. En **Settings → Pages → Build and deployment**, elige **GitHub Actions**.
3. En tu proveedor DNS para `cmsnode.uk`, añade un registro **`CNAME`**:
   - **Host / Nombre:** `blw`
   - **Valor / Destino:** `<tu-usuario-github>.github.io`
4. El archivo `public/CNAME` ya contiene `blw.cmsnode.uk`, y cada push a `main` validará los datos, compilará la web y la publicará automáticamente.
