/**
 * Deploy as a web app with access for anyone and execution as the owner.
 * Set PRACTICE_FORM_ID in Script Properties to the dedicated practice form ID.
 */
function doGet() {
  const formId = PropertiesService.getScriptProperties().getProperty('PRACTICE_FORM_ID');
  if (!formId) throw new Error('The class practice form has not been configured.');

  const cards = FormApp.openById(formId).getResponses()
    .map(toPracticeCard)
    .filter(Boolean);

  return ContentService.createTextOutput(JSON.stringify(cards))
    .setMimeType(ContentService.MimeType.JSON);
}

function toPracticeCard(response) {
  const answers = Object.fromEntries(response.getItemResponses().map(answer => [
    answer.getItem().getTitle(), answer.getResponse(),
  ]));
  if (!(answers['Public practice gallery consent'] || []).includes('I agree.')) return null;

  const title = String(answers.Title || '').trim();
  const summary = String(answers.Summary || '').trim();
  const video = /^https:\/\/youtu\.be\/([\w-]{11})(?:[?#].*)?$/i.exec(String(answers['Video link'] || '').trim());
  const folder = /^https:\/\/drive\.google\.com\/drive\/folders\/([\w-]+)(?:[/?#].*)?$/i.exec(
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
    folderUrl: 'https://drive.google.com/drive/folders/' + folder[1],
  };
}
