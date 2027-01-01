import { Unzip, UnzipInflate } from 'fflate';
import Papa from 'papaparse';
import { parseRows } from './jobs';

const decoder = new TextDecoder();
function readParts(bytes) {
  const parts = new Map();
  let total = 0,
    entries = 0;
  const zip = new Unzip((file) => {
    if (++entries > 500) throw Error('Too many files in workbook.');
    if (
      !/^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/(?:_rels\/)?sheet\d+\.xml(?:\.rels)?)$/.test(
        file.name,
      )
    )
      return;
    let contents = '';
    const stream = new TextDecoder();
    file.ondata = (err, chunk, last) => {
      if (err) throw err;
      total += chunk.length;
      if (total > 10000000) throw Error('Workbook expands beyond 10 MB. Export a smaller sheet.');
      contents += stream.decode(chunk, { stream: !last });
      if (last) parts.set(file.name, contents);
    };
    file.start();
  });
  zip.register(UnzipInflate);
  for (let i = 0; i < bytes.length; i += 2048)
    zip.push(bytes.subarray(i, i + 2048), i + 2048 >= bytes.length);
  return parts;
}
function sheetRows(bytes) {
  const parts = readParts(bytes);
  const xml = (name) => {
    const value = parts.get(name);
    if (!value || /<!DOCTYPE/i.test(value))
      throw Error('Invalid or unsupported workbook. Save a new .xlsx or CSV copy.');
    const doc = new DOMParser().parseFromString(value, 'application/xml');
    if (doc.querySelector('parsererror')) throw Error('Could not read worksheet XML.');
    return doc;
  };
  const nodes = (el, tag) => Array.from(el.getElementsByTagNameNS('*', tag));
  const relationships = (path) =>
    new Map(nodes(xml(path), 'Relationship').map((r) => [r.getAttribute('Id'), r.getAttribute('Target')]));
  const first = nodes(xml('xl/workbook.xml'), 'sheet').find(
    (s) => !['hidden', 'veryHidden'].includes(s.getAttribute('state')),
  );
  const target = relationships('xl/_rels/workbook.xml.rels').get(first?.getAttribute('r:id'));
  if (!target) throw Error('No visible worksheet found.');
  const path = target.startsWith('/') ? target.slice(1) : 'xl/' + target;
  const sheet = xml(path);
  const relPath = path.replace('worksheets/', 'worksheets/_rels/') + '.rels';
  const links = new Map();
  if (parts.has(relPath)) {
    const rels = relationships(relPath);
    for (const h of nodes(sheet, 'hyperlink'))
      links.set(h.getAttribute('ref'), rels.get(h.getAttribute('r:id')));
  }
  const strings = parts.has('xl/sharedStrings.xml')
    ? nodes(xml('xl/sharedStrings.xml'), 'si').map((el) => el.textContent)
    : [];
  const rows = [];
  for (const row of nodes(sheet, 'row')) {
    const cells = [];
    for (const cell of nodes(row, 'c')) {
      const ref = cell.getAttribute('r') || '';
      const letters = ref.match(/^[A-Z]{1,3}/)?.[0];
      if (!letters) continue;
      const col = [...letters].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
      if (col >= 128) continue;
      const type = cell.getAttribute('t');
      const raw = nodes(cell, 'v')[0]?.textContent || '';
      // Only read cell values and hyperlink targets. Never evaluate workbook formulas.
      cells[col] =
        links.get(ref) ||
        (type === 's' ? strings[raw] : type === 'inlineStr' ? nodes(cell, 'is')[0]?.textContent : raw);
    }
    if (cells.some((v) => v?.trim())) rows.push({ number: row.getAttribute('r') || rows.length + 1, cells });
    if (rows.length > 1001) throw Error('Import up to 1,000 rows at a time.');
  }
  return rows;
}
export async function readWorkbook(file) {
  if (!file.size || file.size > 3000000) throw Error('Choose a nonempty .xlsx or CSV file up to 3 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (/\.xlsx$/i.test(file.name)) return parseRows(sheetRows(bytes));
  if (!/\.csv$/i.test(file.name)) throw Error('Save this file as .xlsx or CSV first.');
  const result = Papa.parse(decoder.decode(bytes), { skipEmptyLines: 'greedy', preview: 1002 });
  if (result.errors.length) throw Error('Check CSV separators and quotation marks.');
  return parseRows(result.data.map((cells, i) => ({ number: i + 1, cells })));
}
