export default async function decorate(block) {
  const cols = [...block.firstElementChild.children];
  block.classList.add(`columns-${cols.length}-cols`);

  // setup image columns
  [...block.children].forEach((row) => {
    [...row.children].forEach((col) => {
      const pic = col.querySelector('picture');
      if (pic) {
        const picWrapper = pic.closest('div');
        if (picWrapper && picWrapper.children.length === 1) {
          // picture is only content in column
          picWrapper.classList.add('columns-img-col');
        }
      }
    });
  });

  // Content Fragment path resolution
  const cfPath =
    block.dataset.cfPath ||
    block.getAttribute('data-cf-path') ||
    [...block.querySelectorAll('a, p, div')]
      .map((el) => el.textContent?.trim())
      .find((txt) => txt && txt.startsWith('/content/dam/'));

  if (!cfPath) return;

  try {
    const assetPath = cfPath.replace(/^\/content\/dam/, '');
    const url = `${window.location.origin}/api/assets${assetPath}.json`;

    const resp = await fetch(url, {
      credentials: 'include',
      headers: { Accept: 'application/json' },
    });

    if (!resp.ok) {
      throw new Error(`Failed to load Content Fragment (${resp.status})`);
    }

    const json = await resp.json();
    const elements = json?.properties?.elements || {};
    const field = elements.testFieldLabel;

    const testFieldValue =
      typeof field === 'string'
        ? field
        : field?.value ?? field?.plaintext ?? '';

    if (!testFieldValue) return;

    const targetCol = block.querySelector(':scope > div > div') || block;
    const cfWrapper = document.createElement('div');
    cfWrapper.className = 'columns-cf';

    const textEl = document.createElement('p');
    textEl.textContent = testFieldValue;
    cfWrapper.append(textEl);

    targetCol.append(cfWrapper);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Columns CF render error:', error);
  }
}
