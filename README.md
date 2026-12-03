# Mis Finanzas 💰

App personal de control de finanzas — HTML + CSS + JS puro, convertible a app de escritorio con Electron.

---

## Estructura del proyecto

```
finanzas/
├── index.html          ← Estructura HTML completa
├── electron.js         ← Proceso principal de Electron (desktop)
├── package.json        ← Configuración npm + Electron Builder
│
├── css/
│   ├── reset.css       ← Normalización base
│   ├── variables.css   ← DESIGN TOKENS — edita colores y tipografía aquí
│   ├── layout.css      ← Estructura de pantalla (sidebar + main)
│   ├── components.css  ← Cards, botones, forms, modals, etc.
│   └── charts.css      ← Estilos de gráficos
│
└── js/
    ├── data.js         ← Modelo de datos + localStorage (CRUD)
    ├── utils.js        ← Formato de moneda, cálculos, exportar Excel
    ├── charts.js       ← Dibujo de gráficos con Canvas
    ├── ui.js           ← Funciones de renderizado del DOM
    └── app.js          ← Controlador principal, eventos
```

---

## Usar como página web

Simplemente abre `index.html` en tu navegador. No requiere servidor.

---

## Convertir en app de escritorio (Electron)

### 1. Instalar dependencias
```bash
npm install
```

### 2. Probar en modo desarrollo
```bash
npm start
```

### 3. Compilar instalador

**Windows (.exe):**
```bash
npm run build-win
```

**Mac (.dmg):**
```bash
npm run build-mac
```

**Linux (.AppImage):**
```bash
npm run build-linux
```

El instalador queda en la carpeta `dist/`.

---

## Personalizar

### Cambiar colores
Edita `css/variables.css` — todos los colores están definidos como variables CSS al principio del archivo.

### Agregar categorías
Edita el array `CATEGORIES` en `js/data.js` y agrega el color correspondiente en `CATEGORY_COLORS`.

### Cambiar moneda
En `js/utils.js`, función `formatCLP`, cambia `'CLP'` por `'USD'`, `'EUR'`, etc.

### Modo oscuro
La app usa un tema oscuro fijo (no depende de la preferencia del sistema). Los
colores base están en `css/variables.css`; el acento de botones y detalles es
`--primary: #5C769A`.

---

## Sincronizar con el teléfono por Wi-Fi

1. En la app de escritorio pulsa **Sincronizar por Wi-Fi**. Si Windows pregunta, permite el acceso solo en redes privadas.
2. En el teléfono, conectado a la misma red, abre en el navegador la dirección que muestra el PC.
3. Pulsa **Vincular con el PC** y escribe el código.

La app del PC debe estar abierta. La conexión no va cifrada: úsala solo en tu red de casa.
En modo desarrollo, ejecuta antes `npm run build`: el teléfono recibe los archivos de `dist/`.

---

## App Android

GitHub Actions (**Build Mis Finanzas (Android)**) genera el APK; se descarga desde la ejecución, en *Artifacts*.
En la app, pulsa **Vincular con el PC** y escribe la dirección y el código que muestra la app de escritorio.

Cada compilación se firma con una clave de prueba distinta: para actualizar hay que desinstalar la anterior,
así que sincroniza antes para no perder datos.

---

## Funcionalidades

- ✅ Dashboard con métricas del mes (ingresos, gastos, balance, tasa de ahorro)
- ✅ Gráfico de barras por categoría
- ✅ Gráfico de evolución mensual (últimos 6 meses)
- ✅ Registro de transacciones con categoría, mes y año
- ✅ Filtros por tipo y categoría
- ✅ Editar y eliminar transacciones
- ✅ Metas de ahorro con progreso visual
- ✅ Exportar a Excel (4 hojas: transacciones, resumen, categorías, metas)
- ✅ Persistencia con localStorage (los datos se guardan aunque cierres)
- ✅ Responsive para pantallas pequeñas
