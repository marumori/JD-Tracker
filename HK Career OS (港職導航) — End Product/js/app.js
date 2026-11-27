/**
 * HK Career OS — Main Application Controller
 */

(() => {
  const STORAGE_KEY = 'hk_career_os_v2_state';
  const CONFIG_KEY = 'hk_career_os_v2_config';

  const VIEW_META = {
    stage1: ['01. Upload CV → Master Markdown', '所有變更均於 Dashboard 操作，cv-master.md 自動作為單一真相來源並同步至 Google Drive'],
    stage2: ['02. 10秒 HK HRBP & Hiring Manager 扣分診斷', '即時掃描香港職場扣分位，支援預設 Gemini 免費版及多模型 AI 逐句改寫'],
    stage3: ['03. ATS 關鍵詞、年資評估 & 20 個香港對口 JD', '設定香港薪酬/年假門檻及排除條件，鎖定核心對口職稱方向'],
    stage4: ['04. 按方向客製化 CV (cv-tailored.md)', '即時比對 JD 關鍵詞覆蓋率，一鍵輸出 ATS 純淨 PDF 與同步至 Drive'],
    stage5: ['05. LinkedIn 同步與對齊守護 (Alignment Guard)', '確保 CV 與 LinkedIn 職稱、年份、政績 100% 一致，避開香港 BGC 背景審查地雷'],
    stage6: ['06. 每日巡檢、To Apply 佇列 & HK 搜尋', '管理高匹配待申請職位、記錄 Patrol Log，一鍵開啟香港 LinkedIn / JobsDB / 官網 X-Ray'],
    stage7: ['07. Application Dashboard Tracker', 'Google Sheet 僅作背後資料庫，所有階段更新、JD 存檔與面試筆記直接於此操作'],
    stage8: ['08. AI 面試準備與談薪 Copilot', '自動帶入你的 Master CV、目標職位 JD 及過往階段筆記，於 Dashboard 直接備戰'],
    settings: ['生態圈設定：Google Drive DB × 多模型 AI', '100% 資料存於用戶個人 Google Drive，預設支援 Gemini 免費版，可自由切換 Claude / GPT / Grok']
  };

  let state = loadState();
  let config = loadConfig();
  let currentAts = null;
  let currentLinkedIn = null;
  let trackerViewMode = 'table';
  let drawerTimelineTemp = [];

  function defaultState() {
    return {
      masterCv: '', masterUpdated: '', snapshots: [], selectedTitles: [], domainOverride: 'auto',
      gates: { salaryMin: 60000, alMin: 20, excludeTitles: 'Compliance/MLRO, Security Engineer, SOC Analyst', excludeCompanies: '' },
      tailoredCvs: [], linkedinSyncedSnapshot: '', linkedinLastSynced: '', linkedinGeneratedMd: '',
      toApply: [], patrolLogs: [], applications: [], statusHistory: []
    };
  }

  function loadState() { try { const r = localStorage.getItem(STORAGE_KEY); return r ? { ...defaultState(), ...JSON.parse(r) } : defaultState(); } catch { return defaultState(); } }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); updateAllBadges(); }
  function loadConfig() { try { const r = localStorage.getItem(CONFIG_KEY); return r ? JSON.parse(r) : { driveUrl: '', drivePassphrase: 'hk-career-os-2026', aiProvider: 'gemini_free', aiApiKey: '', aiCustomModel: '', theme: 'light' }; } catch { return { driveUrl: '', drivePassphrase: 'hk-career-os-2026', aiProvider: 'gemini_free', aiApiKey: '', aiCustomModel: '', theme: 'light' }; } }
  function saveConfig() { localStorage.setItem(CONFIG_KEY, JSON.stringify(config)); refreshProviderLabels(); }

  const $ = id => document.getElementById(id);
  function toast(msg) { const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('toastContainer').appendChild(el); setTimeout(() => el.remove(), 3200); }
  function todayStr() { return new Date().toISOString().slice(0, 10); }
  function nowHktStr() { const d = new Date(); return new Date(d.getTime() + (8 * 60 + d.getTimezoneOffset()) * 60000).toISOString().slice(0, 16).replace('T', ' '); }
  function downloadFile(filename, content, type = 'text/plain;charset=utf-8') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([content], { type })); a.download = filename; a.click(); URL.revokeObjectURL(a.href); }
  function copyText(text, label = '已複製到剪貼簿') { navigator.clipboard.writeText(text).then(() => toast(label)).catch(() => toast('複製失敗，請手動選取')); }

  function switchView(viewId) {
    document.querySelectorAll('.view-section').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    if ($(`view-${viewId}`)) $(`view-${viewId}`).classList.add('active');
    const navBtn = document.querySelector(`.nav-item[data-view="${viewId}"]`);
    if (navBtn) navBtn.classList.add('active');
    const meta = VIEW_META[viewId] || ['HK Career OS', ''];
    $('pageTitle').textContent = meta[0];
    $('pageSubtitle').textContent = meta[1];
    $('sidebar').classList.remove('open');
    if (viewId === 'stage2') renderAudit();
    if (viewId === 'stage3') renderAtsAndTitles();
    if (viewId === 'stage4') renderTailorControls();
    if (viewId === 'stage5') renderLinkedInSync();
    if (viewId === 'stage6') { renderToApply(); renderPatrolLogs(); }
    if (viewId === 'stage7') renderTracker();
    if (viewId === 'stage8') renderPrepHub();
  }

  function refreshProviderLabels() {
    const p = window.AIRouter.PROVIDERS[config.aiProvider] || window.AIRouter.PROVIDERS.gemini_free;
    const shortName = config.aiProvider === 'gemini_free' ? 'Gemini 免費' : config.aiProvider === 'gemini_pro' ? 'Gemini Pro' : config.aiProvider === 'claude' ? 'Claude' : config.aiProvider === 'openai' ? 'GPT' : 'Grok';
    $('badge-ai').textContent = shortName;
    if ($('auditActiveModelBadge')) $('auditActiveModelBadge').textContent = p.label;
    if ($('prepActiveProviderPill')) $('prepActiveProviderPill').textContent = p.label;
    const connected = Boolean(config.driveUrl);
    $('driveStatusDot').classList.toggle('connected', connected);
    $('settingsDriveBadge').textContent = connected ? '已設定 Drive DB' : '未連接';
    $('sidebarSyncStatus').innerHTML = connected ? '<span class="status-pill synced">Google Drive DB 已連結</span>' : '<span class="status-pill local">本機儲存 Local</span>';
  }

  function updateAllBadges() {
    const hasCv = Boolean(state.masterCv && state.masterCv.trim());
    $('badge-cv').textContent = hasCv ? '已就緒' : '未載入';
    $('badge-cv').className = 'nav-badge ' + (hasCv ? 'ok' : '');
    if (hasCv) {
      const audit = window.HKEngine.runTenSecondAudit(state.masterCv);
      $('badge-audit').textContent = `${audit.score}分`;
      $('badge-audit').className = 'nav-badge ' + (audit.score >= 80 ? 'ok' : audit.score >= 60 ? 'warn' : 'danger');
    } else {
      $('badge-audit').textContent = '—'; $('badge-audit').className = 'nav-badge';
    }
    $('badge-titles').textContent = `${state.selectedTitles.length}/20`;
    $('badge-tailor').textContent = `${state.tailoredCvs.length} 份`;
    $('badge-toapply').textContent = `${state.toApply.length} 待申`;
    $('badge-tracker').textContent = String(state.applications.length);
    const diff = window.HKEngine.computeAlignmentDiff(state.masterCv, state.linkedinSyncedSnapshot);
    const ind = $('globalAlignIndicator');
    if (!hasCv) { ind.className = 'align-indicator'; ind.querySelector('.text').textContent = '尚未建立 CV'; $('badge-align').textContent = '待檢查'; $('badge-align').className = 'nav-badge'; }
    else if (diff.status === 'aligned') { ind.className = 'align-indicator aligned'; ind.querySelector('.text').textContent = 'CV ↔ LinkedIn 已對齊'; $('badge-align').textContent = '已對齊'; $('badge-align').className = 'nav-badge ok'; }
    else { ind.className = 'align-indicator drifted'; ind.querySelector('.text').textContent = diff.status === 'unsynced' ? 'LinkedIn 待同步' : `偵測到 ${diff.diffs.length} 項差異`; $('badge-align').textContent = '需同步'; $('badge-align').className = 'nav-badge warn'; }
  }

  function renderStage1() {
    $('cvMasterEditor').value = state.masterCv;
    $('cvMasterPreview').innerHTML = window.HKEngine.renderMarkdown(state.masterCv);
    const words = (state.masterCv || '').split(/\s+/).filter(Boolean).length;
    $('s1Status').textContent = words ? '已建立 cv-master.md' : '未匯入';
    $('s1Updated').textContent = state.masterUpdated ? `最後更新：${state.masterUpdated}` : '請上傳 .md/.txt 或貼上文字';
    $('s1WordCount').textContent = `${words} 字`;
    $('s1PageEst').textContent = words ? `估算約 ${(words / 450).toFixed(1)} 頁（建議 1.5–2 頁）` : '香港專業 CV 建議 450–950 字 (1.5–2 頁)';
    $('s1VersionCount').textContent = `${state.snapshots.length} 個版本`;
  }

  function handleFileImport(file) {
    if (!file) return;
    const r = new FileReader();
    r.onload = e => { state.masterCv = window.HKEngine.rawTextToMarkdown(String(e.target.result || '')); state.masterUpdated = nowHktStr(); saveState(); renderStage1(); toast(`已匯入並轉換為 cv-master.md (${file.name})`); };
    r.readAsText(file);
  }

  function renderAudit() {
    if (!state.masterCv.trim()) { $('auditScore').textContent = '—'; $('auditFindingsList').innerHTML = '<div class="empty-state">請先於 Stage 01 載入 cv-master.md。</div>'; return; }
    const res = window.HKEngine.runTenSecondAudit(state.masterCv);
    $('auditScore').textContent = `${res.score} / 100`; $('auditGrade').textContent = res.grade;
    $('auditCriticalCount').textContent = res.criticalCount; $('auditWarnCount').textContent = res.warnCount;
    $('auditMetricDensity').textContent = `${res.metricDensity}%`; $('auditPassSummary').textContent = `${res.passCount} 項通過`;
    const order = { critical: 0, warning: 1, pass: 2 };
    const sorted = [...res.findings].sort((a, b) => order[a.severity] - order[b.severity]);
    $('auditFindingsList').innerHTML = sorted.map(f => `<div class="audit-item ${f.severity}"><div class="audit-head"><span class="audit-title">${f.title}</span><span class="sev-pill ${f.severity}">${f.severity === 'critical' ? '致命扣分' : f.severity === 'warning' ? '建議優化' : '已通過'}</span></div><div class="audit-desc">${f.desc}</div>${f.fix ? `<div class="audit-fix"><strong>修正動作：</strong>${f.fix}</div>` : ''}</div>`).join('');
  }

  async function runAiAudit() {
    if (!state.masterCv.trim()) return toast('請先載入 cv-master.md');
    $('aiAuditOutput').textContent = '正在呼叫 AI 進行香港 HRBP 10 秒深度診斷...';
    try {
      const reply = await window.AIRouter.callLLM({ provider: config.aiProvider, apiKey: config.aiApiKey, customModel: config.aiCustomModel, userPrompt: window.HKEngine.buildHkHrbpPrompt(state.masterCv) });
      $('aiAuditOutput').innerHTML = window.HKEngine.renderMarkdown(reply); toast('AI 深度診斷完成');
    } catch (err) { $('aiAuditOutput').textContent = err.message; toast(err.message); }
  }

  function renderAtsAndTitles() {
    $('gateSalaryMin').value = state.gates.salaryMin || 60000; $('gateAlMin').value = state.gates.alMin || 20;
    $('gateExcludeTitles').value = state.gates.excludeTitles || ''; $('gateExcludeCompanies').value = state.gates.excludeCompanies || '';
    if (!state.masterCv.trim()) { $('jdTitlesBody').innerHTML = '<tr><td colspan="8" class="empty-cell">請先於 Stage 01 載入 CV</td></tr>'; return; }
    $('domainOverrideSelect').value = state.domainOverride || 'auto';
    currentAts = window.HKEngine.analyzeAtsAndTitles(state.masterCv, state.domainOverride);
    $('s3YearsExp').textContent = `${currentAts.expYears} 年`; $('s3SeniorityBand').textContent = currentAts.seniorityBand;
    $('s3PrimaryDomain').textContent = currentAts.primaryDomainLabel; $('s3SelectedCount').textContent = `${state.selectedTitles.length} / 20`;
    $('atsKeywordsContainer').innerHTML = currentAts.keywords.length ? `<div class="chip-group">${currentAts.keywords.map(k => `<span class="chip matched">${k}</span>`).join('')}</div>` : '<div class="empty-state">尚未偵測到常見香港專業 ATS 關鍵詞。</div>';
    $('jdTitlesBody').innerHTML = currentAts.titles.map((t, i) => {
      const checked = state.selectedTitles.includes(t.title);
      const tierClass = t.tier === 'Core' ? 'tier-core' : t.tier === 'Adjacent' ? 'tier-adj' : 'tier-stretch';
      return `<tr><td><input type="checkbox" class="jd-check" data-title="${t.title}" ${checked ? 'checked' : ''} /></td><td>${i + 1}</td><td><strong>${t.title}</strong></td><td><span class="chip ${tierClass}">${t.tier}</span></td><td>${t.band}</td><td>${t.employers}</td><td><strong>${t.fit}%</strong></td><td><button class="btn btn-ghost btn-xs tailor-jump-btn" data-title="${t.title}">改 CV →</button></td></tr>`;
    }).join('');
    document.querySelectorAll('.jd-check').forEach(cb => cb.addEventListener('change', () => {
      const t = cb.dataset.title;
      if (cb.checked && !state.selectedTitles.includes(t)) state.selectedTitles.push(t);
      if (!cb.checked) state.selectedTitles = state.selectedTitles.filter(x => x !== t);
      $('s3SelectedCount').textContent = `${state.selectedTitles.length} / 20`; saveState();
    }));
    document.querySelectorAll('.tailor-jump-btn').forEach(btn => btn.addEventListener('click', () => {
      const t = btn.dataset.title;
      if (!state.selectedTitles.includes(t)) { state.selectedTitles.push(t); saveState(); }
      switchView('stage4'); $('tailorTargetSelect').value = t;
    }));
  }

  function renderTailorControls() {
    const sel = $('tailorTargetSelect'), prev = sel.value;
    const list = state.selectedTitles.length ? state.selectedTitles : (currentAts ? currentAts.titles.slice(0, 8).map(t => t.title) : []);
    sel.innerHTML = '<option value="">選擇目標 JD Title（來自 Stage 03）</option>' + list.map(t => `<option value="${t}">${t}</option>`).join('');
    if (prev) sel.value = prev;
    $('savedTailoredList').innerHTML = `<option value="">已儲存客製版本 (${state.tailoredCvs.length})...</option>` + state.tailoredCvs.map(c => `<option value="${c.id}">${c.name} (${c.updated})</option>`).join('');
    renderGapAnalysis();
    $('cvTailoredPreview').innerHTML = window.HKEngine.renderMarkdown($('cvTailoredEditor').value);
  }

  function renderGapAnalysis() {
    const jd = $('targetJdInput').value, cv = $('cvTailoredEditor').value || state.masterCv;
    const gap = window.HKEngine.analyzeJdGap(jd, cv);
    $('jdMatchScoreBadge').textContent = jd.trim() ? `ATS 匹配度 ${gap.matchPct}%` : '匹配度 —';
    if (!jd.trim()) { $('tailorGapBox').innerHTML = '<div class="empty-state">於左側貼上 JD，即時檢視已命中 vs 缺漏關鍵詞。</div>'; return; }
    $('tailorGapBox').innerHTML = `<div><strong>已命中關鍵詞 (${gap.matched.length})</strong></div><div class="chip-group">${gap.matched.map(k => `<span class="chip matched">✓ ${k}</span>`).join('') || '<span class="muted">無</span>'}</div><div><strong>缺漏關鍵詞 (${gap.missing.length})</strong></div><div class="chip-group">${gap.missing.map(k => `<span class="chip missing">+ ${k}</span>`).join('') || '<span class="muted">全部覆蓋！</span>'}</div>`;
  }

  function renderLinkedInSync() {
    if (!state.masterCv.trim()) { $('linkedinGeneratedBox').innerHTML = '<div class="empty-state">請先載入 cv-master.md。</div>'; return; }
    if (!currentAts) currentAts = window.HKEngine.analyzeAtsAndTitles(state.masterCv, state.domainOverride);
    currentLinkedIn = window.HKEngine.generateLinkedInFromCv(state.masterCv, currentAts);
    state.linkedinGeneratedMd = `# ${currentLinkedIn.name}\n\n## Headline\n${currentLinkedIn.headline}\n\n## About\n${currentLinkedIn.about}\n\n## Experience\n${currentLinkedIn.experience}\n\n## Top Skills\n${currentLinkedIn.skills.join(' | ')}`;
    $('linkedinGeneratedBox').innerHTML = `<div class="li-block"><div class="li-block-head"><span class="li-block-title">Headline (≤220字元)</span></div><div class="li-block-content">${currentLinkedIn.headline}</div></div><div class="li-block"><div class="li-block-head"><span class="li-block-title">About</span></div><div class="li-block-content">${currentLinkedIn.about}</div></div><div class="li-block"><div class="li-block-head"><span class="li-block-title">Experience (與 CV 1:1 對齊)</span></div><div class="li-block-content">${currentLinkedIn.experience}</div></div><div class="li-block"><div class="li-block-head"><span class="li-block-title">Top Skills</span></div><div class="chip-group">${currentLinkedIn.skills.map(s => `<span class="chip">${s}</span>`).join('')}</div></div>`;
    const diff = window.HKEngine.computeAlignmentDiff(state.masterCv, state.linkedinSyncedSnapshot);
    $('alignLastSync').textContent = state.linkedinLastSynced ? `上次確認同步：${state.linkedinLastSynced}` : '尚未鎖定同步基準';
    if (diff.status === 'unsynced') { $('alignStatusVal').textContent = '待首次同步'; $('alignDiffCount').textContent = '—'; $('alignBgcStatus').textContent = '請更新後鎖定'; $('linkedinDiffBox').innerHTML = '<div class="empty-state">複製左側內容更新你的 LinkedIn 後，按「✓ 確認已更新 LinkedIn」鎖定基準。</div>'; }
    else if (diff.status === 'aligned') { $('alignStatusVal').textContent = '100% 已對齊'; $('alignDiffCount').textContent = '0 項'; $('alignBgcStatus').textContent = '安全 (零落差)'; $('linkedinDiffBox').innerHTML = '<div class="empty-state">目前 cv-master.md 與你的 LinkedIn 基準 100% 一致。</div>'; }
    else { $('alignStatusVal').textContent = '偵測到落差'; $('alignDiffCount').textContent = `${diff.diffs.length} 項`; $('alignBgcStatus').textContent = '需同步 LinkedIn'; $('linkedinDiffBox').innerHTML = diff.diffs.slice(0, 20).map(d => `<div class="diff-row ${d.type === 'add' ? 'diff-add' : 'diff-del'}">${d.type === 'add' ? '+ [CV新增]' : '- [LinkedIn舊版]'} ${d.line}</div>`).join(''); }
  }

  function renderToApply() {
    const tbody = $('toApplyTableBody');
    if (!state.toApply.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">暫無待申請高匹配職位。</td></tr>'; return; }
    tbody.innerHTML = state.toApply.map((item, idx) => `<tr><td>${idx + 1}</td><td><strong>${item.company}</strong><br><span class="muted">${item.title}</span></td><td><span class="chip tier-core">${item.fitScore || '—'}/100</span></td><td>${item.salaryAl || '未知（待確認）'}</td><td><span class="muted">${item.gaps || '—'}</span></td><td><div class="flex-gap"><button class="btn btn-primary btn-xs promote-apply-btn" data-id="${item.id}">轉入 Tracker</button><button class="btn btn-danger-ghost btn-xs del-toapply-btn" data-id="${item.id}">移除</button></div></td></tr>`).join('');
    document.querySelectorAll('.promote-apply-btn').forEach(btn => btn.addEventListener('click', () => {
      const item = state.toApply.find(x => x.id === btn.dataset.id); if (!item) return;
      const newApp = { id: 'APP-' + String(state.applications.length + 1).padStart(3, '0'), company: item.company, title: item.title, stage: 'Applied', channel: 'LinkedIn', agency: 'Direct HRBP / In-house TA', contactName: '', contactInfo: '', compLoc: item.salaryAl || '', jobUrl: item.url || '', cvVersion: 'cv-master.md', appliedDate: todayStr(), lastUpdate: todayStr(), nextAction: '', jdText: item.benchmarks ? `Benchmarks: ${item.benchmarks}\nGaps: ${item.gaps}` : '', timeline: [{ date: todayStr(), text: '由 To Apply 佇列轉入並遞交申請' }], noteHr: '', noteHm: '', noteCase: '', noteFinal: '' };
      state.applications.unshift(newApp); state.toApply = state.toApply.filter(x => x.id !== item.id);
      state.statusHistory.push({ date: todayStr(), roleId: newApp.id, company: newApp.company, title: newApp.title, from: 'To Apply', to: 'Applied', eventType: 'Applied', source: 'Dashboard', detail: '從待申請佇列轉入' });
      saveState(); renderToApply(); toast(`已將 ${item.company} 轉入 Application Tracker`);
    }));
    document.querySelectorAll('.del-toapply-btn').forEach(btn => btn.addEventListener('click', () => { state.toApply = state.toApply.filter(x => x.id !== btn.dataset.id); saveState(); renderToApply(); }));
  }

  function renderPatrolLogs() {
    const tbody = $('patrolLogBody');
    if (!state.patrolLogs.length) { tbody.innerHTML = '<tr><td colspan="6" class="empty-cell">尚未有巡檢紀錄。</td></tr>'; return; }
    tbody.innerHTML = state.patrolLogs.slice(0, 15).map(p => `<tr><td><code>${p.runAt}</code></td><td><span class="stage-pill ${p.result === '完整' ? 'Final' : 'Applied'}">${p.result}</span></td><td>${p.checked}</td><td>${p.notChecked}</td><td>${p.changes}</td><td>${p.summary}</td></tr>`).join('');
  }

  function buildSearchLinks() {
    const q = window.HKEngine.buildHkSearchQueries({ titles: $('searchTitlesInput').value, must: $('searchMustInput').value, exclude: $('searchExcludeInput').value, timeFilter: $('searchTimeFilter').value, workMode: $('searchWorkMode').value, company: $('searchCompanyTarget').value });
    $('outLinkedinBoolean').textContent = q.linkedinBoolean; $('linkLinkedinJobs').href = q.linkedinUrl;
    $('linkJobsdb').href = q.jobsdbUrl; $('outAtsXray').textContent = q.atsXray;
    $('linkAtsXray').href = q.atsXrayUrl; $('linkRecruiterXray').href = q.recruiterXrayUrl;
    toast('已生成香港搜尋連結');
  }

  function renderTracker() {
    const apps = state.applications;
    const active = apps.filter(a => !['Rejected', 'Ghosted / Withdrawn'].includes(a.stage));
    const interviews = apps.filter(a => ['HR Screen', 'Hiring Manager', 'Case / Panel', 'Final / Offer'].includes(a.stage));
    const stale = active.filter(a => a.lastUpdate && ((Date.now() - new Date(a.lastUpdate).getTime()) / 86400000) > 7).length;
    $('tTotal').textContent = apps.length; $('tActive').textContent = active.length; $('tInterview').textContent = interviews.length;
    $('tRate').textContent = `${apps.length ? Math.round((interviews.length / apps.length) * 100) : 0}%`; $('tStale').textContent = stale;

    const search = ($('trackerSearchInput').value || '').toLowerCase(), stageF = $('trackerStageFilter').value, chanF = $('trackerChannelFilter').value;
    const filtered = apps.filter(a => (stageF === 'all' || a.stage === stageF) && (chanF === 'all' || a.channel === chanF) && (!search || `${a.company} ${a.title} ${a.agency} ${a.contactName} ${a.compLoc}`.toLowerCase().includes(search)));

    if (trackerViewMode === 'table') {
      $('trackerTableCard').classList.remove('hidden'); $('trackerBoardView').classList.add('hidden');
      $('trackerTableBody').innerHTML = filtered.length ? filtered.map(a => `<tr><td><strong>${a.company}</strong><br><span class="muted">${a.title}</span></td><td><span class="stage-pill ${a.stage.split(' ')[0]}">${a.stage}</span></td><td>${a.channel}</td><td><strong>${a.agency || 'Direct'}</strong><br><span class="muted">${a.contactName || '—'}</span></td><td><code>${a.appliedDate || '—'}</code></td><td><code>${a.lastUpdate || '—'}</code></td><td>${a.jdText && a.jdText.trim() ? '<span class="chip matched">已存 JD</span>' : '<span class="muted">未貼</span>'}</td><td><div class="flex-gap"><button class="btn btn-secondary btn-xs open-role-btn" data-id="${a.id}">詳情 / 筆記</button><button class="btn btn-ghost btn-xs prep-jump-btn" data-id="${a.id}">AI 備戰</button></div></td></tr>`).join('') : '<tr><td colspan="8" class="empty-cell">沒有符合條件的申請紀錄。</td></tr>';
    } else {
      $('trackerTableCard').classList.add('hidden'); $('trackerBoardView').classList.remove('hidden');
      const stages = ['Wishlist', 'Applied', 'HR Screen', 'Hiring Manager', 'Case / Panel', 'Final / Offer'];
      $('trackerBoardView').innerHTML = stages.map(st => {
        const colApps = filtered.filter(a => a.stage === st);
        return `<div class="kanban-col"><div class="kanban-col-head"><span>${st}</span><span class="pill-count">${colApps.length}</span></div>${colApps.map(a => `<div class="kanban-card open-role-btn" data-id="${a.id}"><div class="kanban-card-title">${a.company}</div><div class="kanban-card-company">${a.title}</div><div class="kanban-card-meta"><span>${a.channel}</span><span>${a.lastUpdate || ''}</span></div></div>`).join('') || '<div class="muted" style="font-size:12px;">—</div>'}</div>`;
      }).join('');
    }
    document.querySelectorAll('.open-role-btn').forEach(el => el.addEventListener('click', () => openDrawer(el.dataset.id)));
    document.querySelectorAll('.prep-jump-btn').forEach(el => el.addEventListener('click', () => { switchView('stage8'); $('prepRoleSelect').value = el.dataset.id; }));
  }

  function openDrawer(roleId = null) {
    const role = roleId ? state.applications.find(a => a.id === roleId) : null;
    $('drawerHeading').textContent = role ? `${role.company} — ${role.title}` : '新增申請職位';
    $('dRoleId').value = role ? role.id : ''; $('dCompany').value = role ? role.company : ''; $('dTitle').value = role ? role.title : '';
    $('dStage').value = role ? role.stage : 'Applied'; $('dChannel').value = role ? role.channel : '官網 Direct';
    $('dJobUrl').value = role ? (role.jobUrl || '') : ''; $('dCvVersion').value = role ? (role.cvVersion || 'cv-master.md') : 'cv-master.md';
    $('dAgency').value = role ? (role.agency || '') : ''; $('dContactName').value = role ? (role.contactName || '') : '';
    $('dContactInfo').value = role ? (role.contactInfo || '') : ''; $('dCompLoc').value = role ? (role.compLoc || '') : '';
    $('dAppliedDate').value = role ? (role.appliedDate || todayStr()) : todayStr(); $('dLastUpdate').value = role ? (role.lastUpdate || todayStr()) : todayStr();
    $('dNextAction').value = role ? (role.nextAction || '') : ''; $('dJdText').value = role ? (role.jdText || '') : '';
    $('dNoteHr').value = role ? (role.noteHr || '') : ''; $('dNoteHm').value = role ? (role.noteHm || '') : '';
    $('dNoteCase').value = role ? (role.noteCase || '') : ''; $('dNoteFinal').value = role ? (role.noteFinal || '') : '';
    drawerTimelineTemp = role && Array.isArray(role.timeline) ? [...role.timeline] : [{ date: todayStr(), text: '建立申請紀錄' }];
    renderDrawerTimeline();
    $('deleteRoleBtn').classList.toggle('hidden', !role);
    $('drawerBackdrop').classList.remove('hidden'); $('roleDrawer').classList.remove('hidden');
  }

  function closeDrawer() { $('drawerBackdrop').classList.add('hidden'); $('roleDrawer').classList.add('hidden'); }
  function renderDrawerTimeline() {
    $('dTimelineList').innerHTML = drawerTimelineTemp.map((t, i) => `<li class="timeline-item"><div><span class="timeline-date">${t.date}</span>${t.text}</div><button class="btn btn-ghost btn-xs del-tl-btn" data-idx="${i}" type="button">✕</button></li>`).join('');
    document.querySelectorAll('.del-tl-btn').forEach(b => b.addEventListener('click', () => { drawerTimelineTemp.splice(Number(b.dataset.idx), 1); renderDrawerTimeline(); }));
  }

  function saveDrawerRole() {
    const company = $('dCompany').value.trim(), title = $('dTitle').value.trim();
    if (!company || !title) return toast('請填寫公司名稱與職位名稱');
    const existingId = $('dRoleId').value, existing = existingId ? state.applications.find(a => a.id === existingId) : null;
    const prevStage = existing ? existing.stage : 'New', newStage = $('dStage').value;
    const record = { id: existing ? existing.id : ('APP-' + String(state.applications.length + 1).padStart(3, '0')), company, title, stage: newStage, channel: $('dChannel').value, jobUrl: $('dJobUrl').value.trim(), cvVersion: $('dCvVersion').value.trim(), agency: $('dAgency').value.trim(), contactName: $('dContactName').value.trim(), contactInfo: $('dContactInfo').value.trim(), compLoc: $('dCompLoc').value.trim(), appliedDate: $('dAppliedDate').value, lastUpdate: $('dLastUpdate').value || todayStr(), nextAction: $('dNextAction').value, jdText: $('dJdText').value, noteHr: $('dNoteHr').value, noteHm: $('dNoteHm').value, noteCase: $('dNoteCase').value, noteFinal: $('dNoteFinal').value, timeline: drawerTimelineTemp };
    if (existing) state.applications[state.applications.findIndex(a => a.id === existing.id)] = record;
    else state.applications.unshift(record);
    if (prevStage !== newStage) state.statusHistory.push({ date: todayStr(), roleId: record.id, company, title, from: prevStage, to: newStage, eventType: 'Stage Update', source: 'Dashboard', detail: `由 ${prevStage} 更新至 ${newStage}` });
    saveState(); closeDrawer(); renderTracker(); toast('已更新 Dashboard（按右上角同步至 Google Sheet DB）');
  }

  function renderPrepHub() {
    const sel = $('prepRoleSelect'), prev = sel.value;
    sel.innerHTML = '<option value="">選擇 Tracker 中的職位（自動帶入 JD 與筆記）</option>' + state.applications.map(a => `<option value="${a.id}">${a.company} — ${a.title} (${a.stage})</option>`).join('');
    if (prev) sel.value = prev;
  }

  async function runPrepAi() {
    const roleObj = state.applications.find(a => a.id === $('prepRoleSelect').value) || null;
    const prompt = window.HKEngine.buildInterviewPrepPrompt($('prepModeSelect').value, state.masterCv, roleObj, $('prepCustomInput').value.trim());
    $('prepOutputBox').textContent = '正在呼叫 AI 準備香港面試攻略...';
    try {
      const reply = await window.AIRouter.callLLM({ provider: config.aiProvider, apiKey: config.aiApiKey, customModel: config.aiCustomModel, userPrompt: prompt });
      $('prepOutputBox').innerHTML = window.HKEngine.renderMarkdown(reply); $('prepOutputBox').dataset.rawReply = reply; toast('面試攻略生成完成');
    } catch (err) { $('prepOutputBox').textContent = err.message; toast(err.message); }
  }

  function loadSampleWorkspace() {
    state.masterCv = window.HKEngine.SAMPLE_HK_CV; state.masterUpdated = nowHktStr();
    state.selectedTitles = ['Technology Risk Manager (2LoD)', 'Operational Resilience Manager (HKMA OR-2)', 'Third-Party Risk Management (TPRM) Manager', 'Senior Manager, Information Risk Management'];
    if (!state.applications.length) {
      state.applications = [
        { id: 'APP-001', company: 'Apex Regional Insurance HK', title: 'Senior Manager, Information Risk Management', stage: 'Hiring Manager', channel: '官網 Direct', agency: 'Direct HRBP / In-house TA', contactName: 'C. Wong (HRBP)', contactInfo: 'Direct Portal', compLoc: 'Taikoo Place Hybrid | HK$72k-82k', jobUrl: '', cvVersion: 'cv-tailored-apex.md', appliedDate: todayStr(), lastUpdate: todayStr(), nextAction: todayStr(), jdText: 'Lead 2LoD Information Risk Management aligned with IA GL20, HKMA OR-2 principles, ISO 27001 and TPRM cloud outsourcing governance across Hong Kong.', timeline: [{ date: todayStr(), text: '完成 HRBP 首輪篩選，確認 20 日年假與 Hybrid 模式' }], noteHr: 'Confirm HK PR, 1 month notice, target HK$75k+, 20 days AL.', noteHm: 'Focus on cloud outsourcing governance and board risk reporting.', noteCase: '', noteFinal: '' },
        { id: 'APP-002', company: 'Pacific Digital Payments HK', title: 'Lead, Operational Resilience & TPRM', stage: 'Applied', channel: 'Agency / Headhunter', agency: 'Michael Page HK', contactName: 'K. Lam (Recruiter)', contactInfo: 'WhatsApp / Email', compLoc: 'Central Hybrid | HK$70k-80k', jobUrl: '', cvVersion: 'cv-master.md', appliedDate: todayStr(), lastUpdate: todayStr(), nextAction: '', jdText: 'Own vendor risk management (TPRM), BCM testing, and SOC 2 / ISO 27001 assurance for HK payment rails.', timeline: [{ date: todayStr(), text: '透過 Michael Page 提交客製化 CV' }], noteHr: '', noteHm: '', noteCase: '', noteFinal: '' }
      ];
    }
    if (!state.toApply.length) {
      state.toApply = [
        { id: 'TA-1', company: 'Global Asset Mgmt HK', title: 'AVP, Technology & Vendor Risk', fitScore: 91, salaryAl: 'HK$68k–78k / 20日 AL', gaps: 'NIST CSF 2.0 案例', benchmarks: 'SFC / ISO 27001', url: '' },
        { id: 'TA-2', company: 'Regional Virtual Bank HK', title: 'Operational Resilience Lead (HKMA OR-2)', fitScore: 88, salaryAl: '未知（待確認）', gaps: 'Cloud Exit Plan 演練', benchmarks: 'HKMA OR-2 / TM-G-1', url: '' }
      ];
    }
    saveState(); renderStage1(); renderAudit(); renderAtsAndTitles(); renderToApply(); renderTracker();
    toast('已載入香港專業人士完整範例 Workspace');
  }

  async function handleDriveSync() {
    if (!config.driveUrl) { switchView('settings'); return toast('請先在設定頁填入你的 Google Apps Script Web App URL'); }
    try { toast('正在同步至你的 Google Drive & Sheet DB...'); await window.DriveSync.syncToGoogleDrive(config, state); toast('同步成功！已更新 Drive 資料夾及 Google Sheet DB'); }
    catch (err) { toast(err.message); }
  }

  function init() {
    document.documentElement.setAttribute('data-theme', config.theme || 'light');
    $('driveWebhookUrl').value = config.driveUrl || ''; $('drivePassphrase').value = config.drivePassphrase || 'hk-career-os-2026';
    $('aiProviderSelect').value = config.aiProvider || 'gemini_free'; $('aiApiKeyInput').value = config.aiApiKey || ''; $('aiCustomModelInput').value = config.aiCustomModel || '';
    refreshProviderLabels(); renderStage1(); updateAllBadges();

    document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
    document.querySelectorAll('[data-goto]').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.goto)));
    $('mobileMenuBtn').addEventListener('click', () => $('sidebar').classList.toggle('open'));
    $('themeToggle').addEventListener('click', () => { config.theme = config.theme === 'dark' ? 'light' : 'dark'; document.documentElement.setAttribute('data-theme', config.theme); saveConfig(); });
    $('loadSampleBtn').addEventListener('click', loadSampleWorkspace);
    $('topSyncDriveBtn').addEventListener('click', handleDriveSync); $('quickDriveSyncBtn').addEventListener('click', handleDriveSync);
    $('quickBackupBtn').addEventListener('click', () => downloadFile(`hk-career-os-backup-${todayStr()}.json`, JSON.stringify(state, null, 2), 'application/json'));

    $('pickFileBtn').addEventListener('click', () => $('cvFileInput').click());
    $('cvFileInput').addEventListener('change', e => handleFileImport(e.target.files[0]));
    $('cvDropZone').addEventListener('dragover', e => { e.preventDefault(); $('cvDropZone').classList.add('dragover'); });
    $('cvDropZone').addEventListener('dragleave', () => $('cvDropZone').classList.remove('dragover'));
    $('cvDropZone').addEventListener('drop', e => { e.preventDefault(); $('cvDropZone').classList.remove('dragover'); handleFileImport(e.dataTransfer.files[0]); });
    $('cvMasterEditor').addEventListener('input', () => { state.masterCv = $('cvMasterEditor').value; state.masterUpdated = nowHktStr(); saveState(); renderStage1(); });
    $('autoFormatMdBtn').addEventListener('click', () => { state.masterCv = window.HKEngine.rawTextToMarkdown($('cvMasterEditor').value); state.masterUpdated = nowHktStr(); saveState(); renderStage1(); toast('已自動整理為結構化 cv-master.md'); });
    $('copyMasterMdBtn').addEventListener('click', () => copyText(state.masterCv, '已複製 cv-master.md'));
    $('downloadMasterMdBtn').addEventListener('click', () => downloadFile('cv-master.md', state.masterCv, 'text/markdown'));
    $('saveSnapshotBtn').addEventListener('click', () => { if (!state.masterCv.trim()) return toast('CV 為空'); state.snapshots.push({ savedAt: nowHktStr(), content: state.masterCv }); saveState(); renderStage1(); toast(`已儲存版本快照 #${state.snapshots.length}`); });

    $('runAuditBtn').addEventListener('click', () => { renderAudit(); toast('已完成 10 秒香港 HRBP 掃描'); });
    $('runAiAuditBtn').addEventListener('click', runAiAudit);
    $('copyAuditPromptBtn').addEventListener('click', () => copyText(window.HKEngine.buildHkHrbpPrompt(state.masterCv), '已複製 HK HRBP 診斷 Prompt'));

    $('reanalyzeAtsBtn').addEventListener('click', () => { renderAtsAndTitles(); toast('已更新 ATS 分析'); });
    $('copyKeywordsBtn').addEventListener('click', () => copyText((currentAts?.keywords || []).join(', '), '已複製 ATS 關鍵詞'));
    $('domainOverrideSelect').addEventListener('change', e => { state.domainOverride = e.target.value; saveState(); renderAtsAndTitles(); });
    $('saveGatesBtn').addEventListener('click', () => { state.gates = { salaryMin: Number($('gateSalaryMin').value) || 60000, alMin: Number($('gateAlMin').value) || 20, excludeTitles: $('gateExcludeTitles').value.trim(), excludeCompanies: $('gateExcludeCompanies').value.trim() }; saveState(); toast('已儲存香港求職門檻'); });

    $('targetJdInput').addEventListener('input', renderGapAnalysis);
    $('cvTailoredEditor').addEventListener('input', () => { $('cvTailoredPreview').innerHTML = window.HKEngine.renderMarkdown($('cvTailoredEditor').value); renderGapAnalysis(); });
    $('forkFromMasterBtn').addEventListener('click', () => { $('cvTailoredEditor').value = state.masterCv; $('cvTailoredPreview').innerHTML = window.HKEngine.renderMarkdown(state.masterCv); renderGapAnalysis(); toast('已由 cv-master.md 複製'); });
    $('injectMissingKwBtn').addEventListener('click', () => { const gap = window.HKEngine.analyzeJdGap($('targetJdInput').value, $('cvTailoredEditor').value || state.masterCv); if (!gap.missing.length) return toast('沒有缺漏關鍵詞'); $('cvTailoredEditor').value = ($('cvTailoredEditor').value || state.masterCv) + `\n\n<!-- Missing JD Keywords: ${gap.missing.join(' | ')} -->`; renderGapAnalysis(); toast('已標註缺漏關鍵詞'); });
    $('aiTailorBtn').addEventListener('click', async () => {
      if (!state.masterCv.trim()) return toast('請先載入 Master CV');
      toast('正在呼叫 AI 客製改寫 CV...');
      try {
        const reply = await window.AIRouter.callLLM({ provider: config.aiProvider, apiKey: config.aiApiKey, customModel: config.aiCustomModel, userPrompt: window.HKEngine.buildTailorPrompt(state.masterCv, $('tailorTargetSelect').value, $('targetJdInput').value) });
        $('cvTailoredEditor').value = reply; $('cvTailoredPreview').innerHTML = window.HKEngine.renderMarkdown(reply); renderGapAnalysis(); toast('AI 客製化 CV 完成');
      } catch (err) { toast(err.message); }
    });
    $('saveTailoredBtn').addEventListener('click', () => { const c = $('cvTailoredEditor').value.trim(); if (!c) return toast('客製 CV 為空'); const name = `cv-tailored-${$('tailorCompanyInput').value.trim() || 'General'}-${$('tailorTargetSelect').value || 'Role'}`.slice(0, 60); state.tailoredCvs.unshift({ id: 'TCV-' + Date.now(), name, content: c, updated: todayStr() }); saveState(); renderTailorControls(); toast(`已儲存 ${name}`); });
    $('savedTailoredList').addEventListener('change', e => { const it = state.tailoredCvs.find(c => c.id === e.target.value); if (it) { $('cvTailoredEditor').value = it.content; $('cvTailoredPreview').innerHTML = window.HKEngine.renderMarkdown(it.content); } });
    $('copyTailorPromptBtn').addEventListener('click', () => copyText(window.HKEngine.buildTailorPrompt(state.masterCv, $('tailorTargetSelect').value, $('targetJdInput').value), '已複製改寫 Prompt'));
    $('downloadTailoredMdBtn').addEventListener('click', () => downloadFile('cv-tailored.md', $('cvTailoredEditor').value || state.masterCv, 'text/markdown'));
    $('printTailoredBtn').addEventListener('click', () => { $('printContainer').innerHTML = window.HKEngine.renderMarkdown($('cvTailoredEditor').value || state.masterCv); window.print(); });
    $('pushTailoredToTrackerBtn').addEventListener('click', () => { switchView('stage7'); openDrawer(null); $('dCompany').value = $('tailorCompanyInput').value.trim(); $('dTitle').value = $('tailorTargetSelect').value; $('dJdText').value = $('targetJdInput').value; });

    $('generateLinkedinBtn').addEventListener('click', () => { renderLinkedInSync(); toast('已由 cv-master.md 生成 LinkedIn 文案'); });
    $('markLinkedinSyncedBtn').addEventListener('click', () => { if (!state.masterCv.trim()) return toast('尚未建立 cv-master.md'); state.linkedinSyncedSnapshot = state.masterCv; state.linkedinLastSynced = nowHktStr(); saveState(); renderLinkedInSync(); toast('已鎖定 LinkedIn 對齊基準！'); });
    $('copyAllLinkedinBtn').addEventListener('click', () => copyText(state.linkedinGeneratedMd || '', '已複製全部 LinkedIn 文案'));
    $('downloadLinkedinMdBtn').addEventListener('click', () => downloadFile('linkedin-profile.md', state.linkedinGeneratedMd || '', 'text/markdown'));

    $('importSelectedTitlesBtn').addEventListener('click', () => { if (!state.selectedTitles.length) return toast('Stage 03 尚未勾選職稱'); $('searchTitlesInput').value = state.selectedTitles.slice(0, 4).join(', '); buildSearchLinks(); });
    $('buildSearchLinksBtn').addEventListener('click', buildSearchLinks);
    document.querySelectorAll('[data-copy]').forEach(btn => btn.addEventListener('click', () => copyText($(btn.dataset.copy).textContent)));
    $('addToApplyBtn').addEventListener('click', () => { const company = prompt('公司名稱：'); if (!company) return; state.toApply.unshift({ id: 'TA-' + Date.now(), company, title: prompt('職位名稱：') || 'Target Role', fitScore: prompt('ATS Fit Score (0-100)：', '85') || '85', salaryAl: prompt('薪酬 / 年假門檻：', '未知（待確認）') || '未知（待確認）', gaps: '', benchmarks: '', url: '' }); saveState(); renderToApply(); toast('已加入待申請佇列'); });
    $('logPatrolBtn').addEventListener('click', () => { const summary = prompt('本次巡檢摘要：', '本次巡檢無狀態變化'); if (!summary) return; state.patrolLogs.unshift({ runAt: nowHktStr(), result: '完整', checked: 'Gmail / LinkedIn / Portal', notChecked: '—', changes: 0, summary }); saveState(); renderPatrolLogs(); toast('已記錄至 Patrol Log'); });

    $('addRoleBtn').addEventListener('click', () => openDrawer(null));
    $('closeDrawerBtn').addEventListener('click', closeDrawer); $('cancelDrawerBtn').addEventListener('click', closeDrawer); $('drawerBackdrop').addEventListener('click', closeDrawer);
    $('saveRoleBtn').addEventListener('click', saveDrawerRole);
    $('deleteRoleBtn').addEventListener('click', () => { const id = $('dRoleId').value; if (!id || !confirm('確定刪除此申請紀錄？')) return; state.applications = state.applications.filter(a => a.id !== id); saveState(); closeDrawer(); renderTracker(); toast('已刪除申請紀錄'); });
    $('addTimelineBtn').addEventListener('click', () => { const txt = $('dTimelineEntryInput').value.trim(); if (!txt) return; drawerTimelineTemp.unshift({ date: todayStr(), text: txt }); $('dTimelineEntryInput').value = ''; renderDrawerTimeline(); });
    $('trackerSearchInput').addEventListener('input', renderTracker); $('trackerStageFilter').addEventListener('change', renderTracker); $('trackerChannelFilter').addEventListener('change', renderTracker);
    $('viewTableBtn').addEventListener('click', () => { trackerViewMode = 'table'; $('viewTableBtn').classList.add('active'); $('viewBoardBtn').classList.remove('active'); renderTracker(); });
    $('viewBoardBtn').addEventListener('click', () => { trackerViewMode = 'board'; $('viewBoardBtn').classList.add('active'); $('viewTableBtn').classList.remove('active'); renderTracker(); });
    $('exportCsvBtn').addEventListener('click', () => { const h = ['ID', 'Company', 'Title', 'Stage', 'Channel', 'Agency', 'Contact', 'Comp/Loc', 'Applied', 'LastUpdate', 'URL']; const rows = state.applications.map(a => [a.id, a.company, a.title, a.stage, a.channel, a.agency, a.contactName, a.compLoc, a.appliedDate, a.lastUpdate, a.jobUrl].map(v => `"${String(v || '').replace(/"/g, '""')}"`).join(',')); downloadFile(`hk-job-tracker-${todayStr()}.csv`, '\uFEFF' + [h.join(','), ...rows].join('\n'), 'text/csv;charset=utf-8'); });

    $('runPrepAiBtn').addEventListener('click', runPrepAi);
    $('copyPrepPromptBtn').addEventListener('click', () => copyText(window.HKEngine.buildInterviewPrepPrompt($('prepModeSelect').value, state.masterCv, state.applications.find(a => a.id === $('prepRoleSelect').value) || null, $('prepCustomInput').value), '已複製面試準備 Prompt'));
    $('copyPrepOutputBtn').addEventListener('click', () => copyText($('prepOutputBox').dataset.rawReply || $('prepOutputBox').textContent, '已複製 AI 回覆'));
    $('savePrepToNoteBtn').addEventListener('click', () => {
      const role = state.applications.find(a => a.id === $('prepRoleSelect').value); if (!role) return toast('請先選擇職位');
      const reply = $('prepOutputBox').dataset.rawReply || ''; if (!reply) return toast('尚未有 AI 生成內容');
      const mode = $('prepModeSelect').value;
      if (mode === 'hr_screen') role.noteHr = (role.noteHr ? role.noteHr + '\n\n' : '') + reply.slice(0, 1500);
      else if (mode === 'case_panel') role.noteCase = (role.noteCase ? role.noteCase + '\n\n' : '') + reply.slice(0, 1500);
      else role.noteHm = (role.noteHm ? role.noteHm + '\n\n' : '') + reply.slice(0, 1500);
      role.lastUpdate = todayStr(); saveState(); toast(`已存入 ${role.company} 的面試筆記！`);
    });

    $('saveDriveConfigBtn').addEventListener('click', async () => {
      config.driveUrl = $('driveWebhookUrl').value.trim(); config.drivePassphrase = $('drivePassphrase').value.trim() || 'hk-career-os-2026'; saveConfig();
      if (!config.driveUrl) return toast('已儲存設定（本機模式）');
      try { await window.DriveSync.testDriveConnection(config); toast('Google Drive & Sheet DB 連線測試成功！'); } catch (err) { toast(err.message); }
    });
    $('syncAllToDriveBtn').addEventListener('click', handleDriveSync);
    $('pullFromDriveBtn').addEventListener('click', async () => {
      try { const data = await window.DriveSync.pullFromGoogleDrive(config); if (!data) return toast('Google Drive 尚未有備份檔'); state = { ...defaultState(), ...data }; saveState(); renderStage1(); toast('已從 Google Drive 成功還原完整資料！'); } catch (err) { toast(err.message); }
    });
    $('saveAiConfigBtn').addEventListener('click', () => { config.aiProvider = $('aiProviderSelect').value; config.aiApiKey = $('aiApiKeyInput').value.trim(); config.aiCustomModel = $('aiCustomModelInput').value.trim(); saveConfig(); toast('已儲存多模型 AI 設定'); });
    $('exportJsonBtn').addEventListener('click', () => downloadFile(`hk-career-os-backup-${todayStr()}.json`, JSON.stringify(state, null, 2), 'application/json'));
    $('importJsonTriggerBtn').addEventListener('click', () => $('importJsonInput').click());
    $('importJsonInput').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { state = { ...defaultState(), ...JSON.parse(ev.target.result) }; saveState(); renderStage1(); toast('已成功匯入 workspace.json'); } catch { toast('JSON 格式錯誤'); } }; r.readAsText(f); });
    $('resetAllDataBtn').addEventListener('click', () => { if (!confirm('確定清除所有本機資料？')) return; state = defaultState(); saveState(); renderStage1(); toast('已重設本機資料'); });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
