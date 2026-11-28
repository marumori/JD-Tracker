/**
 * HK Career OS — Google Drive & Google Sheets Database Sync Connector
 */

window.DriveSync = (() => {
  async function syncToGoogleDrive(config, state) {
    if (!config.driveUrl) throw new Error('請先於「Google Drive & 多模型 AI」設定填入 Apps Script Web App URL');
    const payload = {
      action: 'sync_all',
      passphrase: config.drivePassphrase || 'hk-career-os-2026',
      exportedAt: new Date().toISOString(),
      data: {
        masterCv: state.masterCv,
        tailoredCvs: state.tailoredCvs,
        linkedinProfileMd: state.linkedinGeneratedMd || '',
        linkedinSyncedSnapshot: state.linkedinSyncedSnapshot || '',
        applications: state.applications,
        toApply: state.toApply || [],
        statusHistory: state.statusHistory || [],
        patrolLogs: state.patrolLogs || [],
        selectedTitles: state.selectedTitles || [],
        gates: state.gates || {}
      }
    };
    const res = await fetch(config.driveUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || 'Google Drive 同步失敗');
    return json;
  }

  async function pullFromGoogleDrive(config) {
    if (!config.driveUrl) throw new Error('請先填入 Apps Script Web App URL');
    const url = `${config.driveUrl}?action=pull&passphrase=${encodeURIComponent(config.drivePassphrase || 'hk-career-os-2026')}`;
    const res = await fetch(url, { method: 'GET' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || '無法從 Google Drive 讀取備份');
    return json.data;
  }

  async function testDriveConnection(config) {
    if (!config.driveUrl) throw new Error('請填入 Apps Script Web App URL');
    const url = `${config.driveUrl}?action=ping&passphrase=${encodeURIComponent(config.drivePassphrase || 'hk-career-os-2026')}`;
    const res = await fetch(url, { method: 'GET' });
    const json = await res.json();
    if (!json.ok) throw new Error(json.error || '連線驗證失敗，請檢查密鑰與部署權限');
    return json;
  }

  return { syncToGoogleDrive, pullFromGoogleDrive, testDriveConnection };
})();
