# Mis Finanzas 💰

App personal de control de finanzas — React + Vite, empaquetada como app de escritorio con Electron.

---

## Estructura del proyecto

```
finanzas/
├── index.html
├── vite.config.js
├── package.json
│
├── electron/
│   ├── main.cjs         ← Proceso principal de Electron
│   └── preload.cjs      ← Puente seguro entre la ventana y Electron (Fintoc)
│
├── css/                 ← Estilos (variables, layout, componentes)
│
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── constants.js
    ├── utils.js
    ├── utils/
    │   ├── storage.js      ← Persistencia en localStorage
    │   ├── categorize.js   ← Categorización automática de movimientos importados
    │   └── fintocBridge.js ← Cliente del widget de Fintoc
    └── components/
        ├── Sidebar.jsx
        ├── DashboardView.jsx
        ├── TransactionsView.jsx
        ├── AddTransactionView.jsx
        ├── GoalsView.jsx
        ├── BankSyncView.jsx  ← Sincronización con tu banco (Fintoc)
        └── TxItem.jsx
```

---

## Desarrollo

```bash
npm install
npm run dev              # solo la web, en el navegador
npm run electron:dev     # app de escritorio en modo desarrollo
```

## Compilar instalador (Windows)

```bash
npm run dist:win
```

El instalador queda en `release/`.

---

## Funcionalidades

- Dashboard con métricas del mes (ingresos, gastos, balance, tasa de ahorro)
- Gráfico de gastos por categoría y evolución mensual
- Registro, edición y eliminación de transacciones
- Metas de ahorro: depositar, retirar y ver progreso por color
- Exportar a Excel (funciona sin internet)
- Sincronización de movimientos bancarios vía Fintoc (ver abajo)
- Persistencia local con `localStorage`

---

## Conectar tu banco (Fintoc)

La app puede traer automáticamente los movimientos de tu cuenta/tarjeta usando
[Fintoc](https://fintoc.com), gratis para hasta 5 cuentas personales.

1. Crea una cuenta en [dashboard.fintoc.com](https://dashboard.fintoc.com/signup).
2. En **For developers → API Keys** copia tu **Secret Key** y tu **Public Key**.
   - Para probar sin arriesgar tu cuenta real, usa primero las llaves de **sandbox**
     (`sk_test_...` / `pk_test_...`) con el usuario de prueba `41614850-3` / clave `jonsnow`.
3. Abre la app de escritorio → pestaña **Banco** → pega ambas llaves → "Guardar llaves".
4. Click en **"Conectar cuenta bancaria"** — se abre el widget oficial de Fintoc y ahí
   ingresas las credenciales de tu banco (la app nunca las ve ni las guarda).
5. Click en **"Sincronizar movimientos"** cada vez que quieras traer transacciones nuevas.
   La categoría se asigna automáticamente por palabras clave y puedes corregirla a mano
   en "Transacciones".

Tu Secret Key se guarda solo en tu computador (`app.getPath('userData')`), nunca en el
repositorio ni en el código de la ventana — todas las llamadas a la API de Fintoc las
hace el proceso principal de Electron, no la interfaz.

---

## Personalizar

### Cambiar colores
Edita `css/variables.css`.

### Agregar categorías
Edita `CATEGORIES` y `CATEGORY_COLORS` en `src/constants.js`, y las reglas de
`src/utils/categorize.js` si quieres que se detecten automáticamente al importar
movimientos del banco.

### Cambiar moneda
En `src/utils.js`, función `formatCLP`.
