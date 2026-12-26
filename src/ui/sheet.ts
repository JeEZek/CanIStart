import '../sheet.css';

export interface Sheet {
  readonly title: string;
  /** The first row and the first column say what the numbers are. */
  readonly table: readonly (readonly string[])[];
  readonly sum: string;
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
  sheet.append(element('h2', numbers.title), createTable(numbers.table), element('p', numbers.sum));
  document.body.append(sheet);
}
