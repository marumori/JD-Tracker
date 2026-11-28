/**
 * HK Career OS — Google Drive & Google Sheets Database Backend (Apps Script)
 * 所有資料 100% 存於用戶個人 Google Drive；Google Sheet 僅作背後資料庫，用戶毋須手動編輯。
 */

const CONFIG = {
  PASSPHRASE: 'hk-career-os-2026',
  ROOT_FOLDER_NAME: 'HK_Career_OS',
  EXISTING_SHEET_ID: '', // 選填：填入現有 Google Sheet ID 直接當作 Database
  SHEET_NAME: 'HK_Job_Tracker_DB'
};

function setupEcosystem() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  getOrCreateFolder_(root, '01_CV_Master');
  getOrCreateFolder_(root, '02_Tailored_CVs');
  getOrCreateFolder_(root, '03_LinkedIn_Sync');
  getOrCreateFolder_(root, '04_Job_Descriptions');
  const ss = getOrCreateDatabaseSheet_(root);
  Logger.log('HK Career OS Ready! Folder: ' + root.getUrl() + ' | Sheet: ' + ss.getUrl());
  return { folderUrl: root.getUrl(), sheetUrl: ss.getUrl(), sheetId: ss.getId() };
}

function doGet(e) {
  try {
    const pass = (e && e.parameter && e.parameter.passphrase) || '';
    if (pass !== CONFIG.PASSPHRASE) return jsonOut_({ ok: false, error: 'Passphrase 不正確' });
    const action = (e && e.parameter && e.parameter.action) || 'ping';
    if (action === 'ping') return jsonOut_({ ok: true, message: 'Connected to Google Drive & Sheet DB', ...setupEcosystem() });
    if (action === 'pull') {
      const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
      const file = findFileByName_(root, 'workspace-state.json');
      if (!file) return jsonOut_({ ok: true, data: null, message: 'Drive 尚未有備份檔' });
      return jsonOut_({ ok: true, data: JSON.parse(file.getBlob().getDataAsString('UTF-8')) });
    }
    return jsonOut_({ ok: false, error: 'Unknown action: ' + action });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const payload = JSON.parse(e.postData.contents);
    if (payload.passphrase !== CONFIG.PASSPHRASE) return jsonOut_({ ok: false, error: 'Passphrase 不正確' });

    const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
    const cvFolder = getOrCreateFolder_(root, '01_CV_Master');
    const tailoredFolder = getOrCreateFolder_(root, '02_Tailored_CVs');
    const liFolder = getOrCreateFolder_(root, '03_LinkedIn_Sync');
    const jdFolder = getOrCreateFolder_(root, '04_Job_Descriptions');
    const ss = getOrCreateDatabaseSheet_(root);
    const data = payload.data || {};

    if (data.masterCv) upsertTextFile_(cvFolder, 'cv-master.md', data.masterCv);
    if (Array.isArray(data.tailoredCvs)) {
      data.tailoredCvs.forEach(function (item) {
        upsertTextFile_(tailoredFolder, sanitizeFilename_(item.name || ('cv-tailored-' + item.id)) + '.md', item.content || '');
      });
    }
    if (data.linkedinProfileMd) upsertTextFile_(liFolder, 'linkedin-profile.md', data.linkedinProfileMd);
    if (Array.isArray(data.applications)) {
      syncTrackerToSheet_(ss, data.applications);
      data.applications.forEach(function (app) {
        if (app.jdText && app.jdText.trim()) {
          upsertTextFile_(jdFolder, sanitizeFilename_('JD-' + app.company + '-' + app.title) + '.md', '# ' + app.company + ' — ' + app.title + '\n\n' + app.jdText);
        }
      });
    }
    if (Array.isArray(data.toApply)) syncToApplySheet_(ss, data.toApply);
    if (Array.isArray(data.statusHistory) && data.statusHistory.length) syncStatusHistorySheet_(ss, data.statusHistory);
    if (Array.isArray(data.patrolLogs) && data.patrolLogs.length) syncPatrolLogSheet_(ss, data.patrolLogs);

    upsertTextFile_(root, 'workspace-state.json', JSON.stringify(data, null, 2));
    return jsonOut_({ ok: true, syncedAt: new Date().toISOString(), folderUrl: root.getUrl(), sheetUrl: ss.getUrl() });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

function runDailyGmailPatrol() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  const ss = getOrCreateDatabaseSheet_(root);
  const patrolSheet = ss.getSheetByName('Patrol Log');
  const query = 'newer_than:14d (interview OR application OR "shortlisted" OR "unfortunately" OR "regret" OR "recruiter" OR "offer") -category:promotions';
  const threads = GmailApp.search(query, 0, 20);
  const summaryItems = threads.map(function (t) {
    const msg = t.getMessages()[t.getMessages().length - 1];
    return msg.getDate().toISOString().slice(0, 10) + ' | ' + msg.getFrom() + ' | ' + t.getFirstMessageSubject();
  });
  const nowHkt = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd HH:mm');
  patrolSheet.appendRow([nowHkt, '完整 (Gmail Auto)', 'Gmail (近14日求職郵件)', 'WhatsApp / Portal (請於 Dashboard 核對)', threads.length, summaryItems.slice(0, 5).join(' ; ') || '近14日無新求職郵件變動']);
}

function getOrCreateDatabaseSheet_(rootFolder) {
  if (CONFIG.EXISTING_SHEET_ID) return SpreadsheetApp.openById(CONFIG.EXISTING_SHEET_ID);
  const existing = findFileByName_(rootFolder, CONFIG.SHEET_NAME);
  if (existing) return SpreadsheetApp.openById(existing.getId());

  const ss = SpreadsheetApp.create(CONFIG.SHEET_NAME);
  const file = DriveApp.getFileById(ss.getId());
  rootFolder.addFile(file);
  DriveApp.getRootFolder().removeFile(file);

  const tracker = ss.getSheets()[0];
  tracker.setName('Tracker');
  tracker.appendRow(['ID', 'Company', 'Job Title', 'Status', 'Stage/Detail', 'Next Step', 'Next Step Date', 'Applied Date', 'Last Update', 'Days Since Update', 'Channel', 'Agency', 'Contact', 'Location/Model', 'Posting', 'Salary Min HK$', 'Salary Max HK$', 'Salary Note', '目標檢查', 'Fit', 'Reason', 'Fit Reason', 'Job Link', 'Key Notes', 'Pipeline']);
  tracker.setFrozenRows(1);

  const toApply = ss.insertSheet('To Apply');
  toApply.appendRow(['Priority', 'Company', 'Job Title', 'Fit Score', 'Salary / AL', 'ATS Keyword Gaps', 'Regulatory / Benchmarks', 'Job Link', 'Status']);
  toApply.setFrozenRows(1);

  const history = ss.insertSheet('Status History');
  history.appendRow(['Date', 'ID', 'Company', 'Job Title', 'From', 'To', 'Event Type', 'Source', 'Detail']);
  history.setFrozenRows(1);

  const patrol = ss.insertSheet('Patrol Log');
  patrol.appendRow(['Run At (HKT)', 'Result', 'Checked', 'Not Checked', 'Changes', 'Summary']);
  patrol.setFrozenRows(1);

  const dashboard = ss.insertSheet('Dashboard');
  dashboard.appendRow(['HK Career OS Database — 請透過 Dashboard 網頁修改，勿手動改動公式']);
  dashboard.appendRow(['Total Applications', '=COUNTA(Tracker!B2:B)']);
  dashboard.appendRow(['Active Pipeline', '=COUNTIFS(Tracker!D2:D,"<>Rejected",Tracker!D2:D,"<>Ghosted / Withdrawn",Tracker!D2:D,"<>")']);
  dashboard.appendRow(['Interview Stage', '=COUNTIF(Tracker!D2:D,"*HR*")+COUNTIF(Tracker!D2:D,"*Hiring*")+COUNTIF(Tracker!D2:D,"*Case*")+COUNTIF(Tracker!D2:D,"*Final*")']);
  return ss;
}

function syncTrackerToSheet_(ss, apps) {
  const sheet = ss.getSheetByName('Tracker');
  if (!sheet) return;
  apps.forEach(function (a, idx) {
    const rowNum = idx + 2;
    sheet.getRange(rowNum, 1, 1, 9).setValues([[a.id || ('APP-' + (idx + 1)), a.company || '', a.title || '', a.stage || 'Applied', a.stageDetail || '', a.nextStep || '', a.nextAction || '', a.appliedDate || '', a.lastUpdate || '']]);
    const jCell = sheet.getRange(rowNum, 10);
    if (!jCell.getFormula()) jCell.setFormula('=IF(I' + rowNum + '="","",TODAY()-I' + rowNum + ')');
    sheet.getRange(rowNum, 11, 1, 8).setValues([[a.channel || '', a.agency || '', [a.contactName, a.contactInfo].filter(Boolean).join(' | '), a.compLoc || '', a.postingStatus || 'Open', a.salaryMin || '', a.salaryMax || '', a.salaryNote || '']]);
    const notesCombined = [a.noteHr ? '[HR] ' + a.noteHr : '', a.noteHm ? '[HM] ' + a.noteHm : '', a.noteCase ? '[Case] ' + a.noteCase : '', a.noteFinal ? '[Final] ' + a.noteFinal : ''].filter(Boolean).join(' || ');
    sheet.getRange(rowNum, 20, 1, 6).setValues([[a.fitScore || '', a.reason || '', a.fitReason || '', a.jobUrl || '', notesCombined, a.pipeline || '']]);
  });
}

function syncToApplySheet_(ss, items) {
  const sheet = ss.getSheetByName('To Apply');
  if (!sheet) return;
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 9).clearContent();
  if (!items.length) return;
  sheet.getRange(2, 1, items.length, 9).setValues(items.map(function (it, i) { return [i + 1, it.company || '', it.title || '', it.fitScore || '', it.salaryAl || '未知', it.gaps || '', it.benchmarks || '', it.url || '', it.status || 'To Apply']; }));
}

function syncStatusHistorySheet_(ss, logs) {
  const sheet = ss.getSheetByName('Status History');
  if (!sheet) return;
  const existingCount = Math.max(0, sheet.getLastRow() - 1);
  logs.slice(existingCount).forEach(function (l) { sheet.appendRow([l.date || '', l.roleId || '', l.company || '', l.title || '', l.from || '', l.to || '', l.eventType || 'Stage Update', l.source || 'Dashboard', l.detail || '']); });
}

function syncPatrolLogSheet_(ss, logs) {
  const sheet = ss.getSheetByName('Patrol Log');
  if (!sheet) return;
  const existingCount = Math.max(0, sheet.getLastRow() - 1);
  logs.slice(existingCount).forEach(function (l) { sheet.appendRow([l.runAt || '', l.result || '', l.checked || '', l.notChecked || '—', l.changes || 0, l.summary || '']); });
}

function getOrCreateFolder_(parent, name) { const i = parent.getFoldersByName(name); return i.hasNext() ? i.next() : parent.createFolder(name); }
function findFileByName_(folder, name) { const i = folder.getFilesByName(name); return i.hasNext() ? i.next() : null; }
function upsertTextFile_(folder, filename, content) { const e = findFileByName_(folder, filename); if (e) { e.setContent(content); return e; } return folder.createFile(filename, content, MimeType.PLAIN_TEXT); }
function sanitizeFilename_(name) { return String(name).replace(/[^a-zA-Z0-9_\-\u4e00-\u9fa5]/g, '_').slice(0, 80); }
function jsonOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
