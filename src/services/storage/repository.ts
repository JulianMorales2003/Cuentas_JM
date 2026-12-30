import type { AppData } from '../../domain/types.ts'

/** Contrato de persistencia. Para sincronizar en la nube basta con otra implementación. */
export interface DataRepository {
  load(): Promise<AppData>
  save(data: AppData): Promise<void>
}
