import '../sheet.css';

export interface Sheet {
  readonly title: string;
  readonly notes: readonly string[];
  /** The first row and the first column say what the numbers are. */
  readonly table: readonly (readonly string[])[];
  readonly sum: string;
  /** Stands below in small letters. */
  readonly small: readonly string[];
}

function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  text = '',
): HTMLElementTagNameMap[Tag] {
  const one = document.createElement(tag);
  one.textContent = text;
  return one;
}

function createTable(rows: Sheet['table']): HTMLTableElement {
  const table = element('table');
  rows.forEach((row, i) => {
    const line = table.insertRow();
    line.append(...row.map((text, j) => element(i === 0 || j === 0 ? 'th' : 'td', text)));
  });
  return table;
}

/** Lays a sheet with numbers over the game. */
export function showSheet(numbers: Sheet): void {
  const sheet = element('section');
  sheet.className = 'sheet';
  sheet.append(
    element('h2', numbers.title),
    ...numbers.notes.map((note) => element('p', note)),
    createTable(numbers.table),
    element('p', numbers.sum),
    ...numbers.small.map((line) => element('small', line)),
  );
  document.body.append(sheet);
}
