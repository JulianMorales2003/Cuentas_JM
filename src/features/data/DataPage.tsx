import { useState, type ChangeEvent } from 'react'
import { useApp } from '../../app/AppContext.tsx'
import { PageHeader } from '../../components/ui/PageHeader.tsx'
import type { AppData } from '../../domain/types.ts'
import { parseBackup } from '../../services/storage/backup.ts'
import { backupDate, snapshot } from '../../services/storage/localStorageRepository.ts'
import { todayIso } from '../../utils/dates.ts'

export function DataPage() {
  const { data, update } = useApp()
  const [message, setMessage] = useState('')
  const [lastBackup, setLastBackup] = useState(backupDate.get)
  const [previous, setPrevious] = useState(snapshot.load)

  /** Reemplaza todos los datos guardando antes una copia para poder deshacer. */
  function replace(next: AppData) {
    snapshot.save(data)
    setPrevious(data)
    update(() => next)
  }

  async function load(event: ChangeEvent<HTMLInputElement>, read: (file: File) => Promise<AppData>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) return
    setMessage('Leyendo archivo…')
    try {
      const next = await read(file)
      const count = next.expenses.length + next.cashIns.length + next.bank.length + next.loans.length
      if (!count) throw new Error('No se encontraron datos en el archivo')
      if (confirm(`Se encontraron ${count} registros. Esto REEMPLAZA los datos actuales. ¿Continuar?`)) {
        replace(next)
        setMessage(`Listo: ${next.expenses.length} gastos, ${next.bank.length} movimientos de banco.`)
      } else setMessage('')
    } catch (error) {
      setMessage(`No se pudo leer: ${error instanceof Error ? error.message : error}`)
    }
    input.value = ''
  }

  async function readExcel(file: File) {
    const [{ default: readXlsxFile }, { importSheets }] = await Promise.all([
      import('read-excel-file/browser'),
      import('../../services/excel/importWorkbook.ts'),
    ])
    // El Excel no conoce los conceptos creados en la app: se conservan.
    return { ...importSheets(await readXlsxFile(file)), categories: data.categories }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: `respaldo-cuentas-${todayIso()}.json` })
    link.click()
    backupDate.set(todayIso())
    setLastBackup(todayIso())
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <PageHeader title="Datos" />
      <p className="muted">Los datos se guardan solo en este navegador. Descarga un respaldo con frecuencia.</p>
      <section className="card">
        <h2>Importar Excel</h2>
        <p>Selecciona CUENTAS.xlsx. Se procesa en tu equipo y no se envía a ningún servidor.</p>
        <input type="file" accept=".xlsx" onChange={(e) => load(e, readExcel)} />
      </section>
      <section className="card">
        <h2>Respaldo</h2>
        <p>{lastBackup ? `Último respaldo: ${lastBackup}` : 'Todavía no has descargado ningún respaldo.'}</p>
        <button onClick={download}>Descargar respaldo</button>
        <p>Restaurar respaldo:</p>
        <input type="file" accept=".json" onChange={(e) => load(e, async (f) => parseBackup(await f.text()))} />
      </section>
      {previous && (
        <section className="card">
          <h2>Deshacer</h2>
          <p>Vuelve a los datos que había antes de la última importación o restauración.</p>
          <button onClick={() => confirm('Se perderán los cambios hechos desde entonces. ¿Continuar?') && replace(previous)}>
            Recuperar datos anteriores
          </button>
        </section>
      )}
      {message && <p className="card" role="status">{message}</p>}
    </>
  )
}
