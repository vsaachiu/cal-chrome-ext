import { getToken, listCalendars, getSelectedIds } from './lib.js';

const list = document.getElementById('list');
const status = document.getElementById('status');

async function render() {
  list.textContent = '';
  try {
    const [cals, selected] = await Promise.all([listCalendars(), getSelectedIds()]);
    const sel = new Set(selected);
    for (const c of cals) {
      const label = document.createElement('label');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = sel.has(c.id) || (c.primary && sel.has('primary'));
      cb.addEventListener('change', async () => {
        const ids = [...list.querySelectorAll('input:checked')].map((i) => i.value);
        await chrome.storage.sync.set({ selectedCalendarIds: ids });
        status.textContent = 'Saved';
      });
      cb.value = c.id;
      const dot = document.createElement('span');
      dot.className = 'dot';
      dot.style.background = c.backgroundColor || '#888';
      label.append(cb, dot, document.createTextNode(c.summaryOverride || c.summary));
      list.append(label);
    }
  } catch (e) {
    status.textContent = 'Please sign in to load your calendars.';
  }
}

document.getElementById('signin').addEventListener('click', async () => {
  await getToken(true);
  render();
});
render();
