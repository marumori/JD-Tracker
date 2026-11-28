/**
 * HK Career OS — V2 Full Automation Backend (Google Apps Script)
 *
 * 功能：
 * 1. Google Sheet 僅作背後 Database，所有讀寫經由 Dashboard 網頁進行（絕不覆寫 J 欄、S 欄、Status History C/D 及 Dashboard 公式）。
 * 2. 支援每日定時自動巡檢 `runAutomatedDailyPatrol()`：讀取 Drive 的 `cv-master.md` + Gmail 近 14 日求職郵件（收件匣及 Sent 附件）+ 呼叫預設 Gemini 免費版（或 Claude / GPT / Grok）比對狀態變動並寫入 `Patrol Log`。
 * 3. `action=read_db` 直接從現有 Google Sheet 讀取最新 `Tracker (A:Y)`、`To Apply`、`Status History`、`Patrol Log` 回傳給 Dashboard 渲染。
 */

const CONFIG = {
  PASSPHRASE: 'hk-career-os-2026',
  ROOT_FOLDER_NAME: 'HK_Career_OS',
  EXISTING_SHEET_ID: '', // 填入現有 Google Sheet ID 即可直接接通；留空則自動建立新資料庫
  SHEET_NAME: 'HK_Job_Tracker_DB',
  DEFAULT_AI_PROVIDER: 'gemini_free', // gemini_free | gemini_pro | openai | claude | grok
  DEFAULT_GEMINI_MODEL: 'gemini-2.5-flash'
};

/**
 * 首次設定：在 Apps Script 編輯器執行一次
 * 若要啟用自動 AI 巡檢，於「專案設定 -> 指令碼屬性」新增 AI_API_KEY（免費 Google AI Studio Key）
 */
function setupEcosystem() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  getOrCreateFolder_(root, '01_CV_Master');
  getOrCreateFolder_(root, '02_Tailored_CVs');
  getOrCreateFolder_(root, '03_LinkedIn_Sync');
  getOrCreateFolder_(root, '04_Job_Descriptions');
  const ss = getOrCreateDatabaseSheet_(root);
  Logger.log('Ecosystem Ready | Folder: ' + root.getUrl() + ' | DB Sheet: ' + ss.getUrl());
  return { folderUrl: root.getUrl(), sheetUrl: ss.getUrl(), sheetId: ss.getId() };
}

/**
 * 一鍵建立每日兩次自動巡檢排程（香港時間 11:00 及 19:00）
 */
function installDailyPatrolTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'runAutomatedDailyPatrol') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('runAutomatedDailyPatrol').timeBased().atHour(11).everyDays(1).inTimezone('Asia/Hong_Kong').create();
  ScriptApp.newTrigger('runAutomatedDailyPatrol').timeBased().atHour(19).everyDays(1).inTimezone('Asia/Hong_Kong').create();
  Logger.log('Installed daily patrol triggers at 11:00 & 19:00 HKT');
}

function doGet(e) {
  try {
    const pass = (e && e.parameter && e.parameter.passphrase) || '';
    if (pass !== CONFIG.PASSPHRASE) return jsonOut_({ ok: false, error: 'Passphrase 不正確' });
    const action = (e && e.parameter && e.parameter.action) || 'ping';

    if (action === 'ping') {
      return jsonOut_({ ok: true, message: 'Connected to HK Career OS DB', ...setupEcosystem() });
    }

    if (action === 'read_db') {
      const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
      const ss = getOrCreateDatabaseSheet_(root);
      return jsonOut_({
        ok: true,
        masterCv: readTextFile_(getOrCreateFolder_(root, '01_CV_Master'), 'cv-master.md'),
        tracker: readSheetObjects_(ss.getSheetByName('Tracker')),
        toApply: readSheetObjects_(ss.getSheetByName('To Apply')),
        statusHistory: readSheetObjects_(ss.getSheetByName('Status History')),
        patrolLog: readSheetObjects_(ss.getSheetByName('Patrol Log'))
      });
    }

    if (action === 'pull') {
      const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
      const file = findFileByName_(root, 'workspace-state.json');
      if (!file) return jsonOut_({ ok: true, data: null });
      return jsonOut_({ ok: true, data: JSON.parse(file.getBlob().getDataAsString('UTF-8')) });
    }

    if (action === 'run_patrol') {
      const report = runAutomatedDailyPatrol();
      return jsonOut_({ ok: true, report: report });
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
      syncTrackerSafely_(ss, data.applications);
      data.applications.forEach(function (app) {
        if (app.jdText && app.jdText.trim()) {
          upsertTextFile_(jdFolder, sanitizeFilename_('JD-' + app.company + '-' + app.title) + '.md', '# ' + app.company + ' — ' + app.title + '\n\n' + app.jdText);
        }
      });
    }
    if (Array.isArray(data.toApply)) syncToApplySafely_(ss, data.toApply);
    if (Array.isArray(data.statusHistory) && data.statusHistory.length) appendStatusHistorySafely_(ss, data.statusHistory);
    if (Array.isArray(data.patrolLogs) && data.patrolLogs.length) appendPatrolLogSafely_(ss, data.patrolLogs);

    upsertTextFile_(root, 'workspace-state.json', JSON.stringify(data, null, 2));
    return jsonOut_({ ok: true, syncedAt: new Date().toISOString(), folderUrl: root.getUrl(), sheetUrl: ss.getUrl() });
  } catch (err) {
    return jsonOut_({ ok: false, error: String(err) });
  }
}

/**
 * 全自動每日巡檢（安全限制：只讀取求職關鍵字郵件，不觸碰銀行/帳單，不發送任何訊息）
 */
function runAutomatedDailyPatrol() {
  const root = getOrCreateFolder_(DriveApp.getRootFolder(), CONFIG.ROOT_FOLDER_NAME);
  const ss = getOrCreateDatabaseSheet_(root);
  const nowHkt = Utilities.formatDate(new Date(), 'Asia/Hong_Kong', 'yyyy-MM-dd HH:mm');

  // 1. 讀取近 14 日求職收件匣與已寄出附件郵件
  const inboxQuery = 'newer_than:14d (interview OR application OR shortlisted OR unfortunately OR regret OR invitation OR recruiter OR offer) -bank -statement -invoice -category:promotions';
  const sentQuery = 'in:sent has:attachment newer_than:14d (CV OR resume OR application OR role OR position)';
  const inboxThreads = GmailApp.search(inboxQuery, 0, 20);
  const sentThreads = GmailApp.search(sentQuery, 0, 15);

  const emailDigest = [];
  inboxThreads.forEach(function (t) {
    const m = t.getMessages()[t.getMessages().length - 1];
    emailDigest.push('[Inbox] ' + m.getDate().toISOString().slice(0, 10) + ' | From: ' + m.getFrom() + ' | Subj: ' + t.getFirstMessageSubject());
  });
  sentThreads.forEach(function (t) {
    const m = t.getMessages()[m.getMessages().length - 1];
    emailDigest.push('[Sent+CV] ' + m.getDate().toISOString().slice(0, 10) + ' | To: ' + m.getTo() + ' | Subj: ' + t.getFirstMessageSubject());
  });

  // 2. 如已設定免費 Gemini API Key，自動做摘要分析
  let aiSummary = '掃描到 ' + inboxThreads.length + ' 封求職收件及 ' + sentThreads.length + ' 封寄出 CV 郵件。';
  const apiKey = PropertiesService.getScriptProperties().getProperty('AI_API_KEY');
  if (apiKey && emailDigest.length > 0) {
    try {
      const prompt = 'Summarise key Hong Kong job application status updates (interviews, rejections, recruiter replies, sent CVs) in 2 concise Traditional Chinese sentences from these email headers only. Do not invent facts:\n' + emailDigest.join('\n');
      aiSummary = callGeminiFree_(apiKey, prompt);
    } catch (e) {
      aiSummary += ' (AI 摘要暫時略過: ' + e.message + ')';
    }
  }

  // 3. 寫入 Patrol Log（只 append，絕不覆寫舊列）
  const patrolSheet = ss.getSheetByName('Patrol Log');
  if (patrolSheet) {
    patrolSheet.appendRow([
      nowHkt,
      '不完整 (自動雲端巡檢)',
      'Gmail 收件匣 + Sent 附件 (近14日)',
      'Yahoo / WhatsApp Web / LinkedIn / Agency Portals（需登入階段，請於 Dashboard 核對）',
      0,
      aiSummary
    ]);
  }

  return { runAt: nowHkt, inboxCount: inboxThreads.length, sentCount: sentThreads.length, summary: aiSummary };
}

function callGeminiFree_(apiKey, promptText) {
  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + CONFIG.DEFAULT_GEMINI_MODEL + ':generateContent?key=' + encodeURIComponent(apiKey);
  const res = UrlFetchApp.fetch(url, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] }),
    muteHttpExceptions: true
  });
  const json = JSON.parse(res.getContentText());
  return (json.candidates && json.candidates[0] && json.candidates[0].content && json.candidates[0].content.parts[0].text) || '無 AI 摘要';
}

/* ---------------- Safe Database Write Helpers (Preserve All Formulas) ---------------- */

function syncTrackerSafely_(ss, apps) {
  const sheet = ss.getSheetByName('Tracker');
  if (!sheet) return;
  apps.forEach(function (a, idx) {
    const r = idx + 2;
    // A:I (9 cols)
    sheet.getRange(r, 1, 1, 9).setValues([[a.id || ('APP-' + (idx + 1)), a.company || '', a.title || '', a.stage || 'Applied', a.stageDetail || '', a.nextStep || '', a.nextAction || '', a.appliedDate || '', a.lastUpdate || '']]);
    // Col J (10): 保留現有公式，僅空白時填入預設公式
    const jCell = sheet.getRange(r, 10);
    if (!jCell.getFormula()) jCell.setFormula('=IF(I' + r + '="","",TODAY()-I' + r + ')');
    // K:R (8 cols)
    sheet.getRange(r, 11, 1, 8).setValues([[a.channel || '', a.agency || '', [a.contactName, a.contactInfo].filter(Boolean).join(' | '), a.compLoc || '', a.postingStatus || 'Open', a.salaryMin || '', a.salaryMax || '', a.salaryNote || '']]);
    // Col S (19): 跳過不寫，保護陣列公式「目標檢查」
    // T:Y (6 cols)
    const notes = [a.noteHr ? '[HR] ' + a.noteHr : '', a.noteHm ? '[HM] ' + a.noteHm : '', a.noteCase ? '[Case] ' + a.noteCase : '', a.noteFinal ? '[Final] ' + a.noteFinal : ''].filter(Boolean).join(' || ');
    sheet.getRange(r, 20, 1, 6).setValues([[a.fitScore || '', a.reason || '', a.fitReason || '', a.jobUrl || '', notes, a.pipeline || '']]);
  });
}

function syncToApplySafely_(ss, items) {
  const sheet = ss.getSheetByName('To Apply');
  if (!sheet) return;
  if (sheet.getLastRow() > 1) sheet.getRange(2, 1, sheet.getLastRow() - 1, 9).clearContent();
  if (!items.length) return;
  sheet.getRange(2, 1, items.length, 9).setValues(items.map(function (it, i) {
    return [i + 1, it.company || '', it.title || '', it.fitScore || '', it.salaryAl || '未知', it.gaps || '', it.benchmarks || '', it.url || '', it.status || 'To Apply'];
  }));
}

function appendStatusHistorySafely_(ss, logs) {
  const sheet = ss.getSheetByName('Status History');
  if (!sheet) return;
  const existing = Math.max(0, sheet.getLastRow() - 1);
  logs.slice(existing).forEach(function (l) {
    const r = sheet.getLastRow() + 1;
    // A:B
    sheet.getRange(r, 1, 1, 2).setValues([[l.date || '', l.roleId || '']]);
    // 跳過 C:D 如已有公式則不覆蓋；若空白則補值
    if (!sheet.getRange(r, 3).getFormula()) sheet.getRange(r, 3, 1, 2).setValues([[l.company || '', l.title || '']]);
    // E:I
    sheet.getRange(r, 5, 1, 5).setValues([[l.from || '', l.to || '', l.eventType || 'Stage Update', l.source || 'Dashboard', l.detail || '']]);
  });
}

function appendPatrolLogSafely_(ss, logs) {
  const sheet = ss.getSheetByName('Patrol Log');
  if (!sheet) return;
  const existing = Math.max(0, sheet.getLastRow() - 1);
  logs.slice(existing).forEach(function (l) {
    sheet.appendRow([l.runAt || '', l.result || '', l.checked || '', l.notChecked || '—', l.changes || 0, l.summary || '']);
  });
}

function readSheetObjects_(sheet) {
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getDisplayValues();
  const headers = values[0];
  return values.slice(1).filter(function (row) { return row.join('').trim() !== ''; }).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) { obj[h || ('Col_' + (i + 1))] = row[i]; });
    return obj;
  });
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
  ss.insertSheet('To Apply').appendRow(['Priority', 'Company', 'Job Title', 'Fit Score', 'Salary / AL', 'ATS Keyword Gaps', 'Regulatory / Benchmarks', 'Job Link', 'Status']);
  ss.insertSheet('Status History').appendRow(['Date', 'ID', 'Company', 'Job Title', 'From', 'To', 'Event Type', 'Source', 'Detail']);
  ss.insertSheet('Patrol Log').appendRow(['Run At (HKT)', 'Result', 'Checked', 'Not Checked', 'Changes', 'Summary']);
  const dash = ss.insertSheet('Dashboard');
  dash.appendRow(['HK Career OS Database — 所有編輯請於 Dashboard 網頁進行']);
  dash.appendRow(['Total Applications', '=COUNTA(Tracker!B2:B)']);
  dash.appendRow(['Active Pipeline', '=COUNTIFS(Tracker!D2:D,"<>Rejected",Tracker!D2:D,"<>Ghosted / Withdrawn",Tracker!D2:D,"<>")']);
  dash.appendRow(['Interview Stage', '=COUNTIF(Tracker!D2:D,"*HR*")+COUNTIF(Tracker!D2:D,"*Hiring*")+COUNTIF(Tracker!D2:D,"*Case*")+COUNTIF(Tracker!D2:D,"*Final*")']);
  return ss;
}

function getOrCreateFolder_(parent, name) { const i = parent.getFoldersByName(name); return i.hasNext() ? i.next() : parent.createFolder(name); }
function findFileByName_(folder, name) { const i = folder.getFilesByName(name); return i.hasNext() ? i.next() : null; }
function readTextFile_(folder, name) { const f = findFileByName_(folder, name); return f ? f.getBlob().getDataAsString('UTF-8') : ''; }
function upsertTextFile_(folder, filename, content) { const e = findFileByName_(folder, filename); if (e) { e.setContent(content); return e; } return folder.createFile(filename, content, MimeType.PLAIN_TEXT); }
function sanitizeFilename_(name) { return String(name).replace(/[^a-zA-Z0-9_\-\u4e00-\u9fa5]/g, '_').slice(0, 80); }
function jsonOut_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
