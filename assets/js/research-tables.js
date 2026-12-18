export const tableLimits = { count: 4, columns: 10, rows: 40, cell: 180, total: 28000 };

const cleanCell = value => typeof value === 'string' && value.length <= tableLimits.cell ? value.trim() : null;

export function normalizeTables(input = []) {
  if (!Array.isArray(input) || input.length > tableLimits.count) throw new Error('An entry can have up to four data tables.');
  const output = input.map(({ caption, columns, rows } = {}) => {
    const title = cleanCell(caption);
    if (!title || !Array.isArray(columns) || !columns.length || columns.length > tableLimits.columns ||
        !Array.isArray(rows) || !rows.length || rows.length > tableLimits.rows) throw new Error('Give each table a caption, up to ten columns and 1–40 rows.');
    const headings = columns.map(cleanCell);
    if (headings.some(value => !value)) throw new Error('Every table column needs a heading.');
    const clean = rows.map(row => {
      if (!Array.isArray(row) || row.length !== headings.length) throw new Error('Every table row must have the same number of columns as the heading row.');
      const fields = row.map(cleanCell);
      if (fields.includes(null)) throw new Error('Keep each table cell to 180 characters.');
      return fields;
    });
    return { caption: title, columns: headings, rows: clean };
  });
  if (JSON.stringify(output).length > tableLimits.total) throw new Error('These tables are too large. Use a PDF download for the full data.');
  return output;
}

export function parseTable(text, caption) {
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  if (source.length > tableLimits.total || source.includes('\0')) throw new Error('Use a plain text CSV under 28 KB.');
  const header = source.split('\n', 1)[0];
  const delimiters = [...header.replace(/"(?:[^"]|"")*"/g, '')].filter(char => ',;\t'.includes(char));
  const delimiter = delimiters.includes('\t') ? '\t' : delimiters.includes(',') ? ',' : delimiters.includes(';') ? ';' : ',';
  const parsed = [];
  let row = [];
  let cell = '';
  let quoted = false;
  let closed = false;
  function finishCell() {
    row.push(cell);
    cell = '';
    closed = false;
  }
  function finishRow() {
    finishCell();
    if (row.some(value => value.trim())) parsed.push(row);
    row = [];
  }
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[index + 1] === '"') { cell += '"'; index += 1; }
      else { quoted = false; closed = true; }
    } else if (char === delimiter) finishCell();
    else if (char === '\n') finishRow();
    else if (closed) {
      if (char !== ' ') throw new Error('Check for unmatched quotes or separators in the CSV.');
    } else if (char === '"' && !cell.trim()) { cell = ''; quoted = true; }
    else cell += char;
  }
  if (quoted) throw new Error('A quoted cell is missing its closing quote.');
  finishRow();
  const [columns, ...rows] = parsed;
  return normalizeTables([{ caption, columns, rows }])[0];
}

export function tableCSV(table) {
  const quote = value => `"${value.replaceAll('"', '""')}"`;
  return [table.columns, ...table.rows].map(row => row.map(quote).join(',')).join('\n');
}

export function renderDataTable(data) {
  const wrapper = document.createElement('div');
  wrapper.className = 'research-table';
  wrapper.tabIndex = 0;
  wrapper.setAttribute('role', 'region');
  wrapper.setAttribute('aria-label', data.caption);
  const table = document.createElement('table');
  table.createCaption().textContent = data.caption;
  const header = table.createTHead().insertRow();
  for (const heading of data.columns) {
    const cell = document.createElement('th');
    cell.scope = 'col';
    cell.textContent = heading;
    header.append(cell);
  }
  const body = table.createTBody();
  for (const values of data.rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = value;
  }
  wrapper.append(table);
  return wrapper;
}
