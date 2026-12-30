# Cuentas JM

Control de gastos e ingresos del hogar con dos perfiles (WILO e INGRID). Reemplaza el libro de Excel `CUENTAS.xlsx`.

## Funciones

| Pantalla | Equivale en el Excel a |
| --- | --- |
| Resumen | Tabla CONCEPTO / WILO / INGRID / TOTAL y reparto 50/50 |
| Gastos casa / Personales | Planilla por día y medio de pago |
| Efectivo | Filas "Retiro o $ en efectivo" y "Saldo" |
| Banco | Hojas "Juli AAAA" (cuenta Caja Social) |
| Préstamos | Tabla de préstamos |
| Datos | Importar el Excel, descargar y restaurar respaldos |

## Cómo ejecutarlo

Requiere Node.js 22 o superior.

```bash
npm install
npm run dev      # desarrollo
npm test         # pruebas
npm run build    # versión para publicar, en dist/
```

## Privacidad

El repositorio no contiene datos personales. Los datos viven en el navegador (localStorage) y `.gitignore` bloquea los `.xlsx` y respaldos. Los perfiles **no tienen contraseña**.

Más detalles en [docs/arquitectura.md](docs/arquitectura.md).
