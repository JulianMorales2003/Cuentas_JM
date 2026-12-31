import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { createClient } from '@supabase/supabase-js';

const dryRun = process.argv.includes('--dry-run');

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2].trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

const xlsxPath =
  process.env.CUENTAS_XLSX_PATH ||
  'C:\\Users\\xXPIP\\Downloads\\CUENTAS.xlsx';

if (!fs.existsSync(xlsxPath)) {
  console.error(`No se encontró el archivo Excel en: ${xlsxPath}`);
  process.exit(1);
}

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cuentas-seed-'));
const zipCopy = path.join(tmpDir, 'source.zip');
const extractDir = path.join(tmpDir, 'unzipped');

try {
  fs.copyFileSync(xlsxPath, zipCopy);
  execFileSync(
    'powershell',
    ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zipCopy}' -DestinationPath '${extractDir}' -Force`],
    { stdio: 'pipe' },
  );

  const xlDir = path.join(extractDir, 'xl');

  function decodeXml(str) {
    if (!str) return '';
    return str
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&apos;/g, "'")
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
      .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  }

  function excelSerialToIso(serial) {
    const n = Number(serial);
    if (!Number.isFinite(n) || n < 30000 || n > 60000) return null;
    const utc = Date.UTC(1899, 11, 30) + Math.round(n) * 86400000;
    return new Date(utc).toISOString().slice(0, 10);
  }

  function colToNum(col) {
    let n = 0;
    for (let i = 0; i < col.length; i++) n = n * 26 + (col.charCodeAt(i) - 64);
    return n;
  }

  function numToCol(n) {
    let s = '';
    while (n > 0) {
      const r = (n - 1) % 26;
      s = String.fromCharCode(65 + r) + s;
      n = Math.floor((n - 1) / 26);
    }
    return s;
  }

  const ssXml = fs.readFileSync(path.join(xlDir, 'sharedStrings.xml'), 'utf8');
  const ss = [...ssXml.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map((m) =>
    [...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decodeXml(t[1])).join(''),
  );

  const wbXml = fs.readFileSync(path.join(xlDir, 'workbook.xml'), 'utf8');
  const wbRelsXml = fs.readFileSync(path.join(xlDir, '_rels', 'workbook.xml.rels'), 'utf8');
  const wbRelMap = {};
  for (const m of wbRelsXml.matchAll(/<Relationship\b([^>]+)\/>/g)) {
    const id = (m[1].match(/Id="([^"]+)"/) || [])[1];
    const target = (m[1].match(/Target="([^"]+)"/) || [])[1];
    if (id && target) wbRelMap[id] = target;
  }

  const sheets = {};
  for (const m of wbXml.matchAll(/<sheet\b([^>]+)\/>/g)) {
    const name = decodeXml((m[1].match(/name="([^"]+)"/) || [])[1] || '');
    const rId = (m[1].match(/r:id="([^"]+)"/) || [])[1] || '';
    if (name !== '2026' && name !== 'Juli 2026') continue;
    const relTarget = wbRelMap[rId].replace(/^\/?xl\//, '');
    const sheetFile = path.join(xlDir, relTarget);
    const sheetBasename = path.basename(relTarget);
    const sheetRelsPath = path.join(xlDir, 'worksheets', '_rels', `${sheetBasename}.rels`);
    const comments = new Map();
    if (fs.existsSync(sheetRelsPath)) {
      const sRels = fs.readFileSync(sheetRelsPath, 'utf8');
      const cMatch = sRels.match(/Target="([^"]*comments\d+\.xml)"/);
      if (cMatch) {
        const normalizedCommentPath = path.resolve(path.dirname(sheetFile), cMatch[1]);
        if (fs.existsSync(normalizedCommentPath)) {
          const cXml = fs.readFileSync(normalizedCommentPath, 'utf8');
          for (const cm of cXml.matchAll(/<comment\b([^>]*)>([\s\S]*?)<\/comment>/g)) {
            const ref = (cm[1].match(/\bref="([^"]+)"/) || [])[1];
            if (!ref) continue;
            const text = [...cm[2].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)]
              .map((t) => decodeXml(t[1]))
              .join('')
              .trim();
            if (text) comments.set(ref, text);
          }
        }
      }
    }
    sheets[name] = { name, file: sheetFile, comments };
  }

  function parseSheetCells(sheet) {
    const xml = fs.readFileSync(sheet.file, 'utf8');
    const cells = new Map();
    for (const cm of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1];
      const inner = cm[2] || '';
      const ref = (attrs.match(/\br="([^"]+)"/) || [])[1];
      if (!ref) continue;
      const m = ref.match(/^([A-Z]+)(\d+)$/);
      if (!m) continue;
      const col = m[1];
      const row = Number(m[2]);
      const type = (attrs.match(/\bt="([^"]+)"/) || [])[1] || '';
      const fMatch = inner.match(/<f\b[^>]*>([\s\S]*?)<\/f>/);
      const f = fMatch ? decodeXml(fMatch[1]) : null;
      let val = null;
      if (type === 'inlineStr') {
        val = [...inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((x) => decodeXml(x[1])).join('');
      } else {
        const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
        if (vMatch) {
          const raw = decodeXml(vMatch[1]);
          val = type === 's' ? (ss[Number(raw)] ?? raw) : raw;
        }
      }
      const note = sheet.comments.get(ref) || null;
      if (val !== null || f !== null || note !== null) {
        cells.set(ref, { ref, col, colNum: colToNum(col), row, type, val, f, note });
      }
    }
    return cells;
  }

  const numVal = (cell) => {
    if (!cell || cell.val === null || cell.val === undefined || cell.val === '' || cell.type === 'e') return 0;
    const n = Number(cell.val);
    return Number.isFinite(n) ? n : 0;
  };
  const cleanStr = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const MONTHS = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SEPTIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];

  function parseMethodHeader(label) {
    const u = cleanStr(label).toUpperCase();
    if (!u) return null;
    if (u.includes('EFECTIVO')) return { method: 'efectivo', cardLast4: null };
    if (u.includes('DEBITO') || u.includes('DÉBITO')) return { method: 'debito', cardLast4: null };
    if (u.includes('CREDITO') || u.includes('CRÉDITO')) {
      const m = u.match(/(\d{4})/);
      return { method: 'credito', cardLast4: m ? m[1] : null };
    }
    return null;
  }

  // 1) Parse 2026
  const cells26 = parseSheetCells(sheets['2026']);
  const rawMonthStarts = [];
  let resumenRow = null;
  let arriendoRow = null;
  for (const c of cells26.values()) {
    if (c.col === 'B' && typeof c.val === 'string') {
      const u = cleanStr(c.val).toUpperCase();
      const idx = MONTHS.indexOf(u);
      if (idx !== -1) rawMonthStarts.push({ monthIndex: idx + 1, monthName: u, row: c.row });
      else if (u.includes('RESUMEN GASTOS')) resumenRow = c.row;
      else if (u === 'ARRIENDO') arriendoRow = c.row;
    }
  }
  const monthStarts = rawMonthStarts
    .filter((ms) => (!resumenRow || ms.row < resumenRow) && cleanStr(cells26.get(`G${ms.row}`)?.val).toUpperCase() === 'CASA')
    .sort((a, b) => a.row - b.row);

  const expenses = [];
  const cashIns = [];

  for (let i = 0; i < monthStarts.length; i++) {
    const ms = monthStarts[i];
    const nextRow = i + 1 < monthStarts.length ? monthStarts[i + 1].row : (resumenRow || ms.row + 90);
    const monthKey = `2026-${String(ms.monthIndex).padStart(2, '0')}`;

    let ingridLabelCol = 'AO';
    for (const candidate of ['AO', 'AP', 'AN']) {
      if (cleanStr(cells26.get(`${candidate}${ms.row}`)?.val).toUpperCase() === 'CASA') {
        ingridLabelCol = candidate;
        break;
      }
    }
    const ingridStart = colToNum(ingridLabelCol) + 1;
    const persons = [
      { person: 'WILO', labelCol: 'G', startColNum: colToNum('H'), endColNum: colToNum('AL'), totalCol: 'AM' },
      { person: 'INGRID', labelCol: ingridLabelCol, startColNum: ingridStart, endColNum: ingridStart + 30, totalCol: numToCol(ingridStart + 31) },
    ];

    for (const pCfg of persons) {
      let currentScope = 'casa';
      let currentMethod = 'efectivo';
      let currentCardLast4 = null;
      let dayDates = new Map();
      let retiroRow = null;
      let saldoRow = null;

      for (let r = ms.row; r < nextRow; r++) {
        const labelCell = cells26.get(`${pCfg.labelCol}${r}`);
        const label = cleanStr(labelCell?.val);
        const upper = label.toUpperCase();

        if (upper === 'CASA') { currentScope = 'casa'; continue; }
        if (upper === 'GASTOS PERSONALES') { currentScope = 'personal'; continue; }
        if (upper === 'CONCEPTO') {
          dayDates = new Map();
          for (let cn = pCfg.startColNum; cn <= pCfg.endColNum; cn++) {
            const dc = cells26.get(`${numToCol(cn)}${r}`);
            const iso = dc ? excelSerialToIso(dc.val) : null;
            if (iso) dayDates.set(cn, iso);
          }
          continue;
        }

        if (upper === 'SALDO') {
          saldoRow = r;
          continue;
        }

        if (upper.startsWith('TOTAL') || upper.startsWith('SALDO ')) continue;

        if (upper.includes('RETIRO')) {
          retiroRow = r;
          continue;
        }

        if (upper.includes('PAGO TARJETA')) continue;

        const methodInfo = parseMethodHeader(label);
        if (methodInfo && !upper.startsWith('TOTAL')) {
          currentMethod = methodInfo.method;
          currentCardLast4 = methodInfo.cardLast4;
          continue;
        }

        if (!label) continue;

        for (let cn = pCfg.startColNum; cn <= pCfg.endColNum; cn++) {
          const colStr = numToCol(cn);
          const ref = `${colStr}${r}`;
          const cell = cells26.get(ref);
          if (!cell) continue;
          const amount = Math.round(numVal(cell));
          const note = cell.note || null;
          if (amount === 0 && !note) continue;
          const date = dayDates.get(cn) || `${monthKey}-01`;
          expenses.push({
            id: `xl-2026-${ref}`,
            date,
            person: pCfg.person,
            scope: currentScope,
            method: currentMethod,
            card_last4: currentCardLast4,
            category: label,
            amount,
            note,
            formula: cell.f || null,
            warning: null,
            source: 'excel',
            cell_ref: `2026!${ref}`,
          });
        }
      }

      // Extract daily cash_ins deltas from RETIRO - prevSALDO so monthly carryover matches Excel exactly
      if (retiroRow && saldoRow) {
        for (let cn = pCfg.startColNum; cn <= pCfg.endColNum; cn++) {
          const colStr = numToCol(cn);
          const retiroCell = cells26.get(`${colStr}${retiroRow}`);
          if (!retiroCell) continue;
          const retiroVal = Math.round(numVal(retiroCell));
          let prevSaldo = 0;
          if (cn === pCfg.startColNum) {
            if (i > 0) {
              // Carryover from previous month's last SALDO column
              const prevMonthLastCol = numToCol(pCfg.endColNum);
              // Find previous month's saldoRow by scanning backwards from ms.row - 1
              for (let pr = ms.row - 1; pr >= ms.row - 10; pr--) {
                if (cleanStr(cells26.get(`${pCfg.labelCol}${pr}`)?.val).toUpperCase() === 'SALDO') {
                  prevSaldo = Math.round(numVal(cells26.get(`${prevMonthLastCol}${pr}`)));
                  break;
                }
              }
            }
          } else {
            const prevColStr = numToCol(cn - 1);
            prevSaldo = Math.round(numVal(cells26.get(`${prevColStr}${saldoRow}`)));
          }
          const delta = retiroVal - prevSaldo;
          if (delta !== 0 || retiroCell.note) {
            const date = dayDates.get(cn) || `${monthKey}-01`;
            cashIns.push({
              id: `xl-2026-cash-${pCfg.person}-${colStr}${retiroRow}`,
              date,
              person: pCfg.person,
              amount: delta,
              note: retiroCell.note || null,
              label: i === 0 && cn === pCfg.startColNum ? 'Saldo inicial + retiro' : 'Retiro / ajuste efectivo',
              source: 'excel',
            });
          }
        }
      }
    }
  }

  // 2) Parse Juli 2026
  const cellsJ26 = parseSheetCells(sheets['Juli 2026']);
  const savingsMovements = [];
  let currentMonthLabel = 'inicial';
  for (let r = 4; r <= 184; r++) {
    const ml = cleanStr(cellsJ26.get(`A${r}`)?.val);
    if (ml) currentMonthLabel = ml;
    const dateCell = cellsJ26.get(`B${r}`);
    const iso = dateCell ? excelSerialToIso(dateCell.val) : null;
    const inc = numVal(cellsJ26.get(`C${r}`));
    const ret = numVal(cellsJ26.get(`D${r}`));
    const balCell = cellsJ26.get(`E${r}`);
    const bal = balCell ? numVal(balCell) : null;
    const concept = cleanStr(cellsJ26.get(`F${r}`)?.val);
    const note =
      cellsJ26.get(`F${r}`)?.note ||
      cellsJ26.get(`C${r}`)?.note ||
      cellsJ26.get(`D${r}`)?.note ||
      cellsJ26.get(`E${r}`)?.note ||
      null;
    if (r === 4 || concept || inc !== 0 || ret !== 0) {
      savingsMovements.push({
        id: `xl-juli2026-r${r}`,
        account_name: 'Cuenta Caja Social',
        date: iso,
        month_label: currentMonthLabel,
        income: inc,
        withdrawal: ret,
        balance: bal,
        concept: concept || (r === 4 ? 'Saldo inicial 2026' : 'Movimiento'),
        note,
        source_row: r,
      });
    }
  }

  // Loans in Juli 2026 (H6:I15 + cross-year settlement K190:K201)
  const loans = [];
  for (let r = 6; r <= 15; r++) {
    const date = excelSerialToIso(cellsJ26.get(`H${r}`)?.val);
    const amount = numVal(cellsJ26.get(`I${r}`));
    if (date || amount !== 0) {
      loans.push({
        id: `xl-juli2026-juanda-r${r}`,
        group_name: 'Préstamos Juanda',
        date,
        amount,
        concept: r === 6 ? 'Movimiento inicial (fuera de SUM I7:I15 en Excel)' : 'Préstamo / abono Juanda',
        note: cellsJ26.get(`I${r}`)?.note || null,
        warning: r === 6 ? 'En Excel, la suma I16 = SUM(I7:I15) excluye esta fila (-75.000).' : null,
      });
    }
  }

  // Carryovers to 2027 + Arriendo 2026 + 2025-dependent preserved values
  const carryovers = [
    {
      id: 'carry-2027-cash-wilo',
      year: 2027,
      section: 'saldo_inicial',
      label: 'Saldo efectivo inicial Wilo (cierre dic 2026)',
      amount: Math.round(numVal(cells26.get('AL743'))),
      note: 'Arrastrado de 2026!AL743',
      formula: '2026!AL743',
      warning: null,
      metadata: { person: 'WILO' },
    },
    {
      id: 'carry-2027-cash-ingrid',
      year: 2027,
      section: 'saldo_inicial',
      label: 'Saldo efectivo inicial Ingrid (cierre dic 2026)',
      amount: Math.round(numVal(cells26.get('BT743'))),
      note: 'Arrastrado de 2026!BT743',
      formula: '2026!BT743',
      warning: null,
      metadata: { person: 'INGRID' },
    },
    {
      id: 'carry-2027-savings-cajasocial',
      year: 2027,
      section: 'saldo_inicial',
      label: 'Saldo Cuenta Caja Social (cierre 2026)',
      amount: numVal(cellsJ26.get('E161')),
      note: 'Arrastrado de Juli 2026!E161',
      formula: 'Juli 2026!E161',
      warning: null,
      metadata: { account: 'Cuenta Caja Social' },
    },
    {
      id: 'carry-2027-loan-juanda',
      year: 2027,
      section: 'pendiente',
      label: 'Saldo Préstamos Juanda (SUM I7:I15)',
      amount: numVal(cellsJ26.get('I16')),
      note: 'Saldo neto reportado en Juli 2026!I16 (fila 6 de -$75.000 aparece aparte en Excel)',
      formula: 'SUM(I7:I15)',
      warning: null,
      metadata: { group: 'Préstamos Juanda' },
    },
    {
      id: 'carry-2027-debt-wilo-juli',
      year: 2027,
      section: 'pendiente',
      label: 'Saldo deuda Wilo a Juli (cruzado con semestre)',
      amount: numVal(cellsJ26.get('K201')),
      note: 'Juli 2026!K201 (saldo previo $276.461 en N193 con ref. a hoja 2025 conservada)',
      formula: '6000000 - 2025!C777 = 2441250',
      warning: 'Depende de hoja eliminada 2025!C777: se conserva el valor exacto ($ 2.441.250).',
      metadata: { rawN193: numVal(cellsJ26.get('N193')) },
    },
    {
      id: 'carry-2027-arriendo-semestre',
      year: 2027,
      section: 'pendiente',
      label: 'Diferencia Arriendo + Subsidio vs. Semestre (2026)',
      amount: Math.round(numVal(cells26.get('D778'))),
      note: '2026!D778 (Arriendo+subsidio $13.802.000 - Valor semestre $13.054.630)',
      formula: 'C777 - D777',
      warning: 'Enero 2026!C767 ($ 1.329.000) dependía de Juli 2025!C156: se conserva el valor exacto.',
      metadata: null,
    },
  ];

  // Add 2026 Arriendo rows
  if (arriendoRow) {
    for (let r = arriendoRow + 1; r <= arriendoRow + 22; r++) {
      const lbl = cleanStr(cells26.get(`B${r}`)?.val);
      const valCell = cells26.get(`C${r}`);
      if (!lbl && !valCell) continue;
      if (lbl) {
        const has2025Ref = valCell?.f && valCell.f.includes('2025');
        carryovers.push({
          id: `arriendo-2026-r${r}`,
          year: 2026,
          section: 'arriendo',
          label: lbl,
          amount: valCell ? Math.round(numVal(valCell)) : null,
          note: valCell?.note || null,
          formula: valCell?.f || null,
          warning: has2025Ref ? `Fórmula original (${valCell.f}) depende de hoja 2025 eliminada; valor conservado.` : null,
          metadata: cells26.get(`D${r}`)?.val ? { extraD: numVal(cells26.get(`D${r}`)) } : null,
        });
      }
    }
  }

  console.log(`Extraído de 2026 y Juli 2026:`);
  console.log(`- Gastos diarios 2026: ${expenses.length} (notas: ${expenses.filter((e) => e.note).length})`);
  console.log(`- Entradas efectivo 2026: ${cashIns.length}`);
  const wiloCashEnd = cashIns.filter((c) => c.person === 'WILO').reduce((s, c) => s + c.amount, 0)
    - expenses.filter((e) => e.person === 'WILO' && e.method === 'efectivo').reduce((s, e) => s + e.amount, 0);
  const ingridCashEnd = cashIns.filter((c) => c.person === 'INGRID').reduce((s, c) => s + c.amount, 0)
    - expenses.filter((e) => e.person === 'INGRID' && e.method === 'efectivo').reduce((s, e) => s + e.amount, 0);
  console.log(`- Verificación cierre efectivo dic 2026: Wilo=${wiloCashEnd} (Excel=185450), Ingrid=${ingridCashEnd} (Excel=94900)`);
  console.log(`- Movimientos Juli 2026: ${savingsMovements.length}`);
  console.log(`- Préstamos Juanda: ${loans.length}`);
  console.log(`- Saldos arrastrados / Arriendo: ${carryovers.length}`);

  if (dryRun) {
    console.log('Modo --dry-run activo: no se subió nada a Supabase.');
    process.exit(0);
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    console.error('Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local');
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  async function upsertChunks(table, rows) {
    const chunkSize = 500;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await supabase.from(table).upsert(chunk, { onConflict: 'id' });
      if (error) throw new Error(`Error en ${table}: ${error.message}`);
    }
    console.log(`✓ ${table}: ${rows.length} registros sincronizados.`);
  }

  await upsertChunks('expenses', expenses);
  await upsertChunks('cash_ins', cashIns);
  await upsertChunks('savings_movements', savingsMovements);
  await upsertChunks('loans', loans);
  await upsertChunks('carryovers', carryovers);
  console.log('Carga inicial completada con éxito.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
