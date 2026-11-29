export type WorkbookCellValue = string | number | null | undefined;
export type WorkbookCellStyle = 'default' | 'data' | 'dataLeft' | 'header' | 'title' | 'label' | 'subheader';
export type WorkbookCell = WorkbookCellValue | { value: WorkbookCellValue; style?: WorkbookCellStyle };
export type WorkbookSheet = {
  name: string;
  rows: WorkbookCell[][];
  /** Gaya dasar untuk sel tanpa gaya eksplisit. Default: 'default'. */
  defaultStyle?: WorkbookCellStyle;
  /** Index baris (0-based) yang digabung (merge) mulai kolom A sampai kolom terakhir. */
  mergeRows?: number[];
  /** Jumlah baris teratas yang dibekukan (freeze) saat digulir. */
  freezeRows?: number;
  /** Lebar kolom manual; jika kosong dihitung otomatis dari isi sel. */
  columnWidths?: number[];
};

const encoder = new TextEncoder();

/** Indeks gaya pada xl/styles.xml */
const CELL_STYLE_INDEX: Record<WorkbookCellStyle, number> = {
  default: 0,
  data: 1,
  dataLeft: 2,
  header: 3,
  title: 4,
  label: 5,
  subheader: 6,
};

function xmlEscape(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

function columnName(index: number) {
  let value = index + 1;
  let name = '';
  while (value > 0) {
    const remainder = (value - 1) % 26;
    name = String.fromCharCode(65 + remainder) + name;
    value = Math.floor((value - 1) / 26);
  }
  return name;
}

function resolveParts(cell: WorkbookCell, defaultStyle: WorkbookCellStyle): { value: WorkbookCellValue; style: WorkbookCellStyle } {
  if (cell !== null && typeof cell === 'object') return { value: cell.value, style: cell.style ?? defaultStyle };
  return { value: cell, style: defaultStyle };
}

function autoColumnWidths(rows: WorkbookCell[][], maxCols: number, mergeRows: Set<number>, defaultStyle: WorkbookCellStyle): number[] {
  const widths: number[] = [];
  for (let columnIndex = 0; columnIndex < maxCols; columnIndex += 1) {
    let maxLen = 0;
    rows.forEach((row, rowIndex) => {
      if (mergeRows.has(rowIndex)) return;
      const cell = row[columnIndex];
      if (cell === undefined) return;
      const { value } = resolveParts(cell, defaultStyle);
      if (value === null || value === undefined || value === '') return;
      maxLen = Math.max(maxLen, String(value).length);
    });
    widths.push(Math.min(40, Math.max(9, Math.ceil(maxLen * 1.2) + 4)));
  }
  return widths;
}

function worksheetXml(sheet: WorkbookSheet) {
  const defaultStyle = sheet.defaultStyle ?? 'default';
  const rows = sheet.rows;
  const maxCols = rows.reduce((max, row) => Math.max(max, row.length), 0);
  const mergeSet = new Set(sheet.mergeRows ?? []);

  // Lengkapi tiap baris (kecuali baris kosong/pemisah) sampai kolom terakhir agar tabel selalu persegi.
  const paddedRows = rows.map((row) => {
    if (row.length === 0 || row.length >= maxCols) return row;
    const lastCell = row[row.length - 1];
    const lastStyle = resolveParts(lastCell, defaultStyle).style;
    return [...row, ...Array.from({ length: maxCols - row.length }, () => ({ value: '', style: lastStyle }))];
  });

  const rowXml = paddedRows.map((row, rowIndex) => {
    const firstStyle = row.length ? resolveParts(row[0], defaultStyle).style : 'default';
    const rowAttrs = firstStyle === 'title' ? ' ht="24" customHeight="1"' : '';
    const cells = row.map((cell, columnIndex) => {
      const ref = `${columnName(columnIndex)}${rowIndex + 1}`;
      const { value, style } = resolveParts(cell, defaultStyle);
      const styleId = CELL_STYLE_INDEX[style] ?? 0;
      if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}" s="${styleId}"><v>${value}</v></c>`;
      if (value === null || value === undefined || value === '') return `<c r="${ref}" s="${styleId}"/>`;
      return `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}"${rowAttrs}>${cells}</row>`;
  }).join('');

  const widths = sheet.columnWidths?.length === maxCols ? sheet.columnWidths : autoColumnWidths(rows, maxCols, mergeSet, defaultStyle);
  const colsXml = widths.length ? `<cols>${widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>` : '';

  const freeze = sheet.freezeRows && sheet.freezeRows > 0
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sheet.freezeRows}" topLeftCell="A${sheet.freezeRows + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${sheet.freezeRows + 1}" sqref="A${sheet.freezeRows + 1}"/></sheetView></sheetViews>`
    : '';

  const mergeRefs = [...mergeSet].filter(() => maxCols > 1).sort((a, b) => a - b).map((rowIndex) => `A${rowIndex + 1}:${columnName(maxCols - 1)}${rowIndex + 1}`);
  const mergeXml = mergeRefs.length ? `<mergeCells count="${mergeRefs.length}">${mergeRefs.map((ref) => `<mergeCell ref="${ref}"/>`).join('')}</mergeCells>` : '';

  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${freeze}${colsXml}<sheetData>${rowXml}</sheetData>${mergeXml}</worksheet>`;
}

const stylesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="4"><font><sz val="11"/><color rgb="FF1F2937"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="14"/><color rgb="FF173D32"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FF173D32"/><name val="Calibri"/><family val="2"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF173D32"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE5F3E8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFB7C4B9"/></left><right style="thin"><color rgb="FFB7C4B9"/></right><top style="thin"><color rgb="FFB7C4B9"/></top><bottom style="thin"><color rgb="FFB7C4B9"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf><xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

function crc32(data: Uint8Array) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function zipStore(files: { name: string; content: string }[]) {
  const localParts: Uint8Array<ArrayBuffer>[] = [];
  const centralParts: Uint8Array<ArrayBuffer>[] = [];
  let localOffset = 0;
  const viewOf = (bytes: Uint8Array<ArrayBuffer>) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  for (const file of files) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.content);
    const checksum = crc32(data);
    const local = new Uint8Array(30 + name.length + data.length);
    const localView = viewOf(local);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(6, 0x0800, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, data.length, true);
    localView.setUint32(22, data.length, true);
    localView.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    localParts.push(local);

    const central = new Uint8Array(46 + name.length);
    const centralView = viewOf(central);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(8, 0x0800, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, data.length, true);
    centralView.setUint32(24, data.length, true);
    centralView.setUint16(28, name.length, true);
    centralView.setUint32(42, localOffset, true);
    central.set(name, 46);
    centralParts.push(central);
    localOffset += local.length;
  }

  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22);
  const endView = viewOf(end);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, localOffset, true);
  return new Blob([...localParts, ...centralParts, end], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

export function downloadXlsx(sheets: WorkbookSheet[], fileName: string) {
  const validSheets = sheets.length ? sheets : [{ name: 'Rekap', rows: [['Belum ada data']] }];
  const sheetFiles = validSheets.map((sheet, index) => ({ name: `xl/worksheets/sheet${index + 1}.xml`, content: worksheetXml(sheet) }));
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${validSheets.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  const workbook = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${validSheets.map((sheet, index) => `<sheet name="${xmlEscape(sheet.name.slice(0, 31))}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`).join('')}</sheets></workbook>`;
  const styleRelId = `rId${validSheets.length + 1}`;
  const workbookRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${validSheets.map((_, index) => `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`).join('')}<Relationship Id="${styleRelId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
  const files = [
    { name: '[Content_Types].xml', content: contentTypes },
    { name: '_rels/.rels', content: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
    { name: 'xl/workbook.xml', content: workbook },
    { name: 'xl/_rels/workbook.xml.rels', content: workbookRels },
    { name: 'xl/styles.xml', content: stylesXml },
    ...sheetFiles,
  ];
  const url = URL.createObjectURL(zipStore(files));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
