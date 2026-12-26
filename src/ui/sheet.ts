import '../sheet.css';

export interface Sheet {
  readonly title: string;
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

/** Lays a sheet with numbers over the game. */
export function showSheet(numbers: Sheet): void {
  const sheet = element('section');
  sheet.className = 'sheet';
  sheet.append(element('h2', numbers.title), element('p', numbers.sum));
  document.body.append(sheet);
}
