# Arquitectura

```
src/
  app/          Rutas y estado global
  components/   layout/ y ui/ reutilizables
  config/       Conceptos y medios de pago (editar aquí para agregar conceptos)
  domain/       Tipos y cálculos, sin React
  features/     Una carpeta por pantalla
  services/     storage/ (persistencia) y excel/ (importador)
  styles/       CSS
  utils/        Fechas, dinero, ids
tests/          Pruebas
```

## Sincronización entre dispositivos (pendiente)

Hoy cada navegador tiene sus propios datos. Para compartirlos entre WILO e INGRID se necesita un backend con
inicio de sesión: implementar `DataRepository` (`src/services/storage/repository.ts`) contra, por ejemplo,
Supabase, y añadir autenticación real. Conviene guardar registro por registro, no el documento completo,
para que dos personas editando a la vez no se sobrescriban.

## Importador del Excel

- Lee las hojas `AAAA` y `Juli AAAA`. "Paseo", "Casa Moriscos" y los años con otro formato no se importan.
- Suma las celdas diarias; no usa las fórmulas de totales del libro.
- La importación reemplaza todos los datos.
