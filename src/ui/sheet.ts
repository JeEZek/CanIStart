import '../sheet.css';

export interface Sheet {
  readonly title: string;
  readonly notes: readonly string[];
  /** The first row and the first column say what the numbers are. */
  readonly table: readonly (readonly string[])[];
  readonly sum: string;
  /** Stands below in small letters. */
  readonly small: readonly string[];
  /** The button, and what it says when it has worked. */
  readonly copy: string;
  readonly copied: string;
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

const asText = ({ title, notes, table, sum, small }: Sheet): string =>
  [title, ...notes, ...table.map((row) => row.join(' | ')), sum, ...small].join('\n');

/** A phone that opens the site over Wi-Fi without https has no clipboard, only the old way. */
async function copy(text: string): Promise<void> {
  if ('clipboard' in navigator) return navigator.clipboard.writeText(text);
  const field = element('textarea', text);
  document.body.append(field);
  field.select();
  document.execCommand('copy');
  field.remove();
}

/** Lays a sheet with numbers over the game. The function that comes back writes one more line on it. */
export function showSheet(numbers: Sheet): (line: string) => void {
  const sheet = element('section');
  sheet.className = 'sheet';
  const button = element('button', numbers.copy);
  button.type = 'button';
  button.addEventListener('click', async () => {
    await copy(asText(numbers));
    button.textContent = numbers.copied;
  });
  const status = element('output');
  sheet.append(
    element('h2', numbers.title),
    ...numbers.notes.map((note) => element('p', note)),
    createTable(numbers.table),
    element('p', numbers.sum),
    button,
    status,
    ...numbers.small.map((line) => element('small', line)),
  );
  document.body.append(sheet);
  return (line) => {
    status.value = line;
  };
}
