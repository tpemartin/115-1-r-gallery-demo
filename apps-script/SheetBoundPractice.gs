const PRACTICE_REPOSITORY_FILE =
  'https://api.github.com/repos/tpemartin/115-1-r-gallery-demo/contents/data/class-practice.json';
const PRACTICE_SYNC_HANDLER = 'syncPracticeGallery';
const MODERATION_TAB = 'Gallery moderation';
const MODERATION_EDIT_HANDLER = 'onPracticeVisibilityEdit';

/** Run once from the response spreadsheet's bound Apps Script. */
function preparePracticeGallerySheet() {
  const form = getPracticeForm();
  const properties = PropertiesService.getScriptProperties();
  const workbook = SpreadsheetApp.getActiveSpreadsheet();
  if (!workbook || form.getDestinationId() !== workbook.getId()) {
    throw new Error('Open this script from the practice form’s linked response spreadsheet.');
  }
  const sheetId = workbook.getId();
  let sheet = workbook.getSheetByName(MODERATION_TAB);
  if (!sheet) {
    sheet = workbook.insertSheet(MODERATION_TAB);
    sheet.getRange('A1:C1').setValues([['Public card ID', 'Project title', 'Show publicly']])
      .setFontWeight('bold');
    sheet.getRange('C1').setNote('Uncheck to remove a card from the gallery. Check to show it again.');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(2, 360);
    sheet.setColumnWidth(3, 140);
    sheet.hideColumns(1);
  }
  properties.setProperty('PRACTICE_MODERATION_SHEET_ID', sheetId);
  visiblePracticeCards(form.getResponses().map(toPracticeCard).filter(Boolean));
  console.log(workbook.getUrl() + '#gid=' + sheet.getSheetId());
}

function onPracticeVisibilityEdit(event) {
  const range = event.range;
  if (range.getSheet().getName() === MODERATION_TAB
      && range.getLastRow() > 1 && range.getColumn() <= 3 && range.getLastColumn() >= 3) {
    syncPracticeGallery();
  }
}

function visiblePracticeCards(cards) {
  const sheetId = PropertiesService.getScriptProperties().getProperty('PRACTICE_MODERATION_SHEET_ID');
  if (!sheetId) throw new Error('Run preparePracticeGallerySheet first.');
  const sheet = SpreadsheetApp.openById(sheetId).getSheetByName(MODERATION_TAB);
  if (!sheet) throw new Error('Gallery moderation tab is missing');
  const lastRow = sheet.getLastRow();
  const rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 3).getValues() : [];
  const controls = new Map(rows.filter(row => row[0]).map(row => [row[0], row[2] === true]));
  const newCards = cards.filter(card => !controls.has(card.id));
  if (newCards.length) {
    const firstRow = lastRow + 1;
    sheet.getRange(firstRow, 1, newCards.length, 1).setValues(newCards.map(card => [card.id]));
    sheet.getRange(firstRow, 2, newCards.length, 1).setRichTextValues(newCards.map(card =>
      [SpreadsheetApp.newRichTextValue().setText(card.title).build()]));
    sheet.getRange(firstRow, 3, newCards.length, 1).insertCheckboxes().check();
  }
  return cards.filter(card => controls.get(card.id) !== false);
}

/** Run after preparing the linked spreadsheet and setting GITHUB_TOKEN. */
function installPracticeGallerySync() {
  const sheetId = PropertiesService.getScriptProperties().getProperty('PRACTICE_MODERATION_SHEET_ID');
  if (!sheetId || getPracticeForm().getDestinationId() !== sheetId) {
    throw new Error('Prepare the form’s linked response spreadsheet before installing triggers.');
  }
  syncPracticeGallery();
  const triggers = ScriptApp.getProjectTriggers();
  const hasTrigger = (handler, eventType, sourceId) => triggers.some(trigger =>
    trigger.getHandlerFunction() === handler && trigger.getEventType() === eventType
    && (!sourceId || trigger.getTriggerSourceId() === sourceId));
  if (!hasTrigger(PRACTICE_SYNC_HANDLER, ScriptApp.EventType.ON_FORM_SUBMIT, sheetId)) {
    ScriptApp.newTrigger(PRACTICE_SYNC_HANDLER).forSpreadsheet(sheetId).onFormSubmit().create();
  }
  if (!hasTrigger(MODERATION_EDIT_HANDLER, ScriptApp.EventType.ON_EDIT, sheetId)) {
    ScriptApp.newTrigger(MODERATION_EDIT_HANDLER).forSpreadsheet(sheetId).onEdit().create();
  }
  if (!hasTrigger(PRACTICE_SYNC_HANDLER, ScriptApp.EventType.CLOCK)) {
    ScriptApp.newTrigger(PRACTICE_SYNC_HANDLER).timeBased().everyMinutes(5).create();
  }
}

function getPracticeForm() {
  const id = PropertiesService.getScriptProperties().getProperty('PRACTICE_FORM_ID');
  if (!id) throw new Error('Missing script property: PRACTICE_FORM_ID');
  return FormApp.openById(id);
}

function syncPracticeGallery() {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Missing script property: GITHUB_TOKEN');

  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const cards = visiblePracticeCards(getPracticeForm().getResponses().map(toPracticeCard).filter(Boolean));
    const headers = {
      Authorization: 'Bearer ' + token,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const next = JSON.stringify(cards, null, 2) + '\n';
    for (let attempt = 0; attempt < 3; attempt++) {
      const current = UrlFetchApp.fetch(PRACTICE_REPOSITORY_FILE + '?ref=main', {
        headers, muteHttpExceptions: true,
      });
      if (current.getResponseCode() !== 200) {
        throw new Error('GitHub file read returned HTTP ' + current.getResponseCode());
      }
      const file = JSON.parse(current.getContentText());
      const existing = Utilities.newBlob(Utilities.base64Decode(file.content.replace(/\s/g, '')))
        .getDataAsString('UTF-8');
      if (JSON.stringify(JSON.parse(existing)) === JSON.stringify(cards)) return;

      const result = UrlFetchApp.fetch(PRACTICE_REPOSITORY_FILE, {
        method: 'put',
        headers,
        contentType: 'application/json',
        payload: JSON.stringify({
          branch: 'main',
          message: 'Update public class practice gallery data',
          content: Utilities.base64Encode(next, Utilities.Charset.UTF_8),
          sha: file.sha,
        }),
        muteHttpExceptions: true,
      });
      if (result.getResponseCode() === 200) return;
      if (result.getResponseCode() !== 409) {
        throw new Error('GitHub file update returned HTTP ' + result.getResponseCode());
      }
    }
    throw new Error('GitHub file changed during sync. The reconciliation trigger will retry.');
  } finally {
    lock.releaseLock();
  }
}

function toPracticeCard(response) {
  const answers = Object.fromEntries(response.getItemResponses().map(answer => [
    answer.getItem().getTitle(), answer.getResponse(),
  ]));
  const consent = answers['Public practice gallery consent'];
  if (!Array.isArray(consent) || !consent.includes('I agree.')) return null;

  const title = String(answers.Title || '').trim();
  const summary = String(answers.Summary || '').trim();
  const video = /^https:\/\/youtu\.be\/([\w-]{11})(?:[?#].*)?$/i.exec(String(answers['Video link'] || '').trim());
  const folder = /^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)(?:\?resourcekey=([\w-]+))?(?:[/?&#].*)?$/i.exec(
    String(answers['Project folder Google Drive shared link'] || '').trim()
  );
  if (!title || !summary || !video || !folder) return null;

  const digest = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, response.getId());
  const id = Utilities.base64EncodeWebSafe(digest).replace(/=+$/, '');
  return {
    id,
    title: title.slice(0, 160),
    summary: summary.slice(0, 2000),
    videoUrl: 'https://youtu.be/' + video[1],
    folderUrl: 'https://drive.google.com/drive/folders/' + folder[1]
      + (folder[2] ? '?resourcekey=' + folder[2] : ''),
  };
}
