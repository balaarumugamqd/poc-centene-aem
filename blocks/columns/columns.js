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

  // Content Fragment path resolution (attribute அல்லது block content-லிருந்து)
  const cfPath =
    block.dataset.cfPath ||
    block.getAttribute('data-cf-path') ||
    [...block.querySelectorAll('a, p, div')]
      .map((el) => el.textContent?.trim())
      .find((txt) => txt && txt.startsWith('/content/dam/'));

  if (!cfPath) return;

  try {
    // AEM CF JSON endpoint (உங்கள் model/endpoint-க்கு ஏற்பச் சரிசெய்து கொள்ளவும்)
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

    const readField = (name) => {
      const field = elements[name];
      if (!field) return '';
      if (typeof field === 'string') return field;
      return field.value ?? field.plaintext ?? '';
    };

    // உங்கள் CF Model-இல் உள்ள field names-க்கு ஏற்ப மாற்றவும்
    const title = readField('title') || readField('heading');
    const description = readField('description') || readField('body') || readField('text');

    const targetCol = block.querySelector(':scope > div > div') || block;
    const cfWrapper = document.createElement('div');
    cfWrapper.className = 'columns-cf';

    if (title) {
      const headingEl = document.createElement('h3');
      headingEl.textContent = title;
      cfWrapper.append(headingEl);
    }

    if (description) {
      const descEl = document.createElement('div');
      descEl.innerHTML = description;
      cfWrapper.append(descEl);
    }

    if (cfWrapper.children.length > 0) {
      targetCol.append(cfWrapper);
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('Columns CF render error:', error);
  }
}
