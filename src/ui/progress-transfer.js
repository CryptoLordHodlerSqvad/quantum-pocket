import { element, button } from './chapter-views.js';
import {
  MAX_PROGRESS_FILE_BYTES,
  progressFileText,
  progressPlace,
  readProgressFile,
} from '../state/progress-file.js';

function saveFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function fileName(date) {
  const yyyy = date.getFullYear();
  const mm = pad2(date.getMonth() + 1);
  const dd = pad2(date.getDate());
  return `quantum-pocket-${yyyy}-${mm}-${dd}.json`;
}

function message(doc, id, role) {
  const node = element(doc, 'p', id, 'settings-note');
  node.setAttribute('role', role);
  return node;
}

function placeText(t, snapshot) {
  const place = progressPlace(snapshot);
  if (place.done) return t('progress.done');
  return t('progress.step', { params: { n: place.n, total: place.total } });
}

async function readText(file) {
  try {
    return await file.text();
  } catch {
    return null;
  }
}

export function progressSection({ doc, t, transfer, download = saveFile }) {
  let pending = null;
  const section = element(doc, 'div', null, 'progress-section');
  const title = element(doc, 'p', null, 'settings-label');
  title.textContent = t('progress.title');
  const note = element(doc, 'p', null, 'settings-note');
  note.textContent = t('progress.note');

  const statusNode = message(doc, 'progress-status', 'status');
  const alertNode = message(doc, 'progress-alert', 'alert');
  const input = element(doc, 'input', 'progress-file', 'visually-hidden');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.setAttribute('aria-hidden', 'true');
  input.tabIndex = -1;

  const compare = element(doc, 'p', 'progress-compare');
  const question = element(doc, 'p', 'progress-question');
  question.textContent = t('progress.confirm');
  question.tabIndex = -1;
  const confirm = element(doc, 'div', 'progress-confirm', 'progress-confirm');
  confirm.hidden = true;

  const actions = element(doc, 'div', 'progress-actions', 'progress-pair');
  const save = button(doc, t('progress.save'), () => {
    clearMessages();
    download(fileName(new Date()), progressFileText(transfer.current()));
    statusNode.textContent = t('progress.saved');
  });
  save.id = 'progress-save';
  const load = button(doc, t('progress.load'), () => {
    clearMessages();
    input.value = '';
    input.click();
  });
  load.id = 'progress-load';
  actions.append(save, load);

  const cancel = button(doc, t('progress.cancel'), () => {
    clearMessages();
    pending = null;
    showConfirm(false);
    load.focus();
  });
  cancel.id = 'progress-cancel';
  const replace = button(doc, t('progress.replace'), () => {
    clearMessages();
    if (pending === null) return;
    if (transfer.replace(pending)) return;
    pending = null;
    showConfirm(false);
    fail(t('progress.failed'));
  });
  replace.id = 'progress-replace';
  const choice = element(doc, 'div', null, 'progress-pair');
  choice.append(cancel, replace);
  confirm.append(compare, question, choice);

  function clearMessages() {
    statusNode.textContent = '';
    alertNode.textContent = '';
  }

  function showConfirm(on) {
    confirm.hidden = !on;
    actions.hidden = on;
  }

  function fail(text) {
    alertNode.textContent = text;
  }

  async function onFileChosen() {
    const file = input.files[0];
    if (!file) return;
    if (file.size > MAX_PROGRESS_FILE_BYTES) return fail(t('progress.invalid'));
    const result = readProgressFile(await readText(file), transfer.chapter);
    if (!result.ok) return fail(t(`progress.${result.reason}`));
    pending = result.progress;
    compare.textContent = t('progress.compare', {
      params: {
        file: placeText(t, pending.snapshot),
        here: placeText(t, transfer.current().snapshot ?? null),
      },
    });
    showConfirm(true);
    question.focus();
  }
  input.addEventListener('change', onFileChosen);

  section.append(title, note, actions, input, confirm, statusNode, alertNode);
  return section;
}
