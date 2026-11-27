/**
 * HK Career OS — Hong Kong Job Market Intelligence Engine
 */

window.HKEngine = (() => {
  const SAMPLE_HK_CV = `# Alex Chan
Hong Kong SAR | HK Mobile | Professional Email | LinkedIn Profile
Right to Work: Hong Kong Permanent Resident (No Visa Required) | Availability: 1 Month Notice

## Executive Summary
Governance, Technology Risk, and Operational Resilience specialist with 9+ years of experience across Tier-1 foreign banks and regional insurers in Hong Kong. Proven track record in leading HKMA OR-2 / TM-G-1 compliance, Third-Party Risk Management (TPRM) frameworks, and enterprise BCM testing across APAC.

## Core Competencies
Technology Risk Management | Operational Resilience (HKMA OR-2) | Third-Party Risk Management (TPRM) | Business Continuity Management (BCM) | IT Governance & Compliance | ISO 27001 | NIST CSF | Vendor Due Diligence | Regulatory Reporting (HKMA / SFC / IA) | Stakeholder Management

## Professional Experience

### Vice President / Senior Manager, Technology & Third-Party Risk — Pacific Horizon Bank (Hong Kong)
*2022-03 – Present*
- Spearheaded HKMA OR-2 Operational Resilience implementation across 14 critical banking services, achieving 100% regulatory readiness ahead of schedule.
- Redesigned Third-Party Risk Management (TPRM) onboarding and continuous monitoring workflow covering 180+ SaaS and cloud vendors, reducing assessment turnaround time by 35%.
- Authored quarterly Technology Risk Committee packs for CRO and Board Risk Committee, driving closure of 28 high-risk audit findings within SLA.

### Manager, Operational Resilience & IT Risk — Apex Regional Insurance (Hong Kong)
*2019-01 – 2022-02*
- Managed enterprise BCM and disaster recovery (DR) testing across 6 APAC markets, improving recovery time objective (RTO) compliance from 78% to 97%.
- Conducted 45+ vendor security and cloud outsourcing risk assessments aligned with Insurance Authority (IA) GL20 and ISO 27001 controls.
- Partnered with Legal, Procurement, and InfoSec to embed security addenda and exit-plan clauses across HK$120M+ annual IT vendor contracts.

### Assistant Manager, Risk Advisory (IT Risk & Assurance) — Big Four Advisory (Hong Kong)
*2016-09 – 2018-12*
- Delivered SOC 2 Type II, HKMA TM-G-1, and ITGC readiness reviews for 12 licensed banks, asset managers, and FinTech clients in Hong Kong.
- Standardized risk assessment templates and automated issue tracking dashboards, cutting engagement reporting hours by 25%.

## Education & Certifications
- Bachelor of Business Administration (Information Systems), The Hong Kong University of Science and Technology (HKUST)
- Certified in Risk and Information Systems Control (CRISC) | ISO/IEC 27001 Lead Auditor | CBCI (Business Continuity Institute)

## Languages
- Cantonese (Native), English (Fluent Business), Mandarin (Professional Working)`;

  const PASSIVE_PHRASES = [
    'responsible for', 'duties include', 'duties included', 'assisted with', 'helped with',
    'involved in', 'tasked with', 'worked on', 'participated in', 'in charge of'
  ];

  const DOMAIN_TAXONOMY = {
    risk_grc: {
      label: 'Tech Risk / Resilience / TPRM / GRC',
      triggers: ['hkma', 'or-2', 'tm-g-1', 'tprm', 'third-party', 'vendor risk', 'operational resilience', 'bcm', 'business continuity', 'technology risk', 'it risk', 'grc', 'iso 27001', 'nist', 'soc 2', 'crisc', 'cisa', 'sfc', 'gl20', '2lod', 'audit', 'governance'],
      titles: [
        { title: 'Technology Risk Manager (2LoD)', tier: 'Core', band: 'AVP / Manager', employers: 'Foreign Banks, Insurers, HKMA Licensed' },
        { title: 'AVP, Information & Technology Risk', tier: 'Core', band: 'AVP', employers: 'Wholesale & Corporate Foreign Banks' },
        { title: 'Operational Resilience Manager (HKMA OR-2)', tier: 'Core', band: 'Manager / SM', employers: 'Retail & Commercial Banks, Insurers' },
        { title: 'Third-Party Risk Management (TPRM) Manager', tier: 'Core', band: 'AVP / VP', employers: 'Global Banks, Asset Managers, FinTech' },
        { title: 'Vendor Risk & Outsourcing Governance Lead', tier: 'Core', band: 'SM / VP', employers: 'Regional Insurers, Global Banks' },
        { title: 'Business Continuity Management (BCM) Manager', tier: 'Core', band: 'Manager / AVP', employers: 'Financial Institutions, MNCs' },
        { title: 'IT Governance, Risk & Compliance (GRC) Lead', tier: 'Core', band: 'SM / Lead', employers: 'Payments, SaaS, Digital Assets' },
        { title: 'Senior Manager, Information Risk Management', tier: 'Core', band: 'Senior Manager', employers: 'Regional Insurers, Tier-1 Banks' },
        { title: 'Cyber Risk & Governance Manager (Non-Tech)', tier: 'Adjacent', band: 'AVP / Manager', employers: 'Banks, Virtual Banks, Exchanges' },
        { title: 'Cloud Outsourcing & SaaS Risk Specialist', tier: 'Adjacent', band: 'AVP / SM', employers: 'FinTech, Payments, Cloud SaaS' },
        { title: 'Enterprise Risk Management (ERM) Manager', tier: 'Adjacent', band: 'Manager / AVP', employers: 'Conglomerates, Insurers, Asset Mgmt' },
        { title: 'Regulatory Affairs & Tech Policy Manager', tier: 'Adjacent', band: 'SM / VP', employers: 'Web3 / Licensed VATPs, Payments' },
        { title: 'Internal Audit Manager (IT & Technology)', tier: 'Adjacent', band: 'AVP / Manager', employers: 'Banks, Buy-Side Funds, Listed Cos' },
        { title: 'Data Governance & PDPO Privacy Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'MNCs, Insurers, E-Commerce' },
        { title: 'Security Assurance & Compliance Manager', tier: 'Adjacent', band: 'Lead / Manager', employers: 'Tech Platforms, SaaS, Digital Assets' },
        { title: 'VP, Technology & Operational Risk', tier: 'Stretch', band: 'VP', employers: 'Tier-1 Global Banks, Asset Managers' },
        { title: 'Head of Operational Resilience (HK)', tier: 'Stretch', band: 'VP / SVP', employers: 'Mid-tier Banks, Insurers, FinTech' },
        { title: 'Director, Enterprise GRC & Vendor Risk', tier: 'Stretch', band: 'Director / VP', employers: 'Regional Tech, Payments, Insurers' },
        { title: 'Head of Technology Governance & Assurance', tier: 'Stretch', band: 'VP / Director', employers: 'Virtual Banks, Licensed VATPs' },
        { title: 'APAC Third-Party Risk Programme Lead', tier: 'Stretch', band: 'VP / ED', employers: 'Global Asset Managers, Investment Banks' }
      ]
    },
    banking_fin: {
      label: 'Banking / Finance / Asset Mgmt / FinTech',
      triggers: ['fp&a', 'financial', 'treasury', 'portfolio', 'credit risk', 'investment', 'fund', 'asset management', 'cfa', 'cpa', 'hkicpa', 'p&l', 'valuation', 'wealth', 'private banking', 'capital markets', 'accounting'],
      titles: [
        { title: 'Finance Manager / Senior FP&A Manager', tier: 'Core', band: 'Manager / SM', employers: 'MNCs, Listed Cos, Financial Services' },
        { title: 'AVP, Financial Planning & Analysis', tier: 'Core', band: 'AVP', employers: 'Foreign Banks, Insurers' },
        { title: 'Commercial Finance Business Partner', tier: 'Core', band: 'Manager / SM', employers: 'Retail, Tech, Regional MNCs' },
        { title: 'Treasury & Liquidity Manager', tier: 'Core', band: 'AVP / Manager', employers: 'Banks, Conglomerates, FinTech' },
        { title: 'Investment Operations Manager', tier: 'Core', band: 'AVP / VP', employers: 'Buy-Side Asset Managers, Hedge Funds' },
        { title: 'Credit Risk & Portfolio Analytics Manager', tier: 'Core', band: 'AVP / Manager', employers: 'Commercial & Corporate Banks' },
        { title: 'Regulatory Reporting Manager (HKMA/SFC)', tier: 'Core', band: 'AVP / SM', employers: 'Licensed Corporations, Banks' },
        { title: 'Corporate Finance & M&A Manager', tier: 'Core', band: 'Manager / VP', employers: 'Listed Groups, PE, Advisory' },
        { title: 'Fund Accounting & Valuation Manager', tier: 'Adjacent', band: 'AVP / Manager', employers: 'Fund Admins, Asset Managers' },
        { title: 'Strategic Finance Lead (FinTech / SaaS)', tier: 'Adjacent', band: 'Lead / SM', employers: 'Payments, Web3, Tech Scaleups' },
        { title: 'Investor Relations Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Listed Cos, Asset Managers' },
        { title: 'Product Control AVP', tier: 'Adjacent', band: 'AVP', employers: 'Investment Banks, Prop Trading' },
        { title: 'ESG & Sustainable Finance Manager', tier: 'Adjacent', band: 'Manager / AVP', employers: 'Banks, Asset Managers, Big 4' },
        { title: 'Business Management / COO Office AVP', tier: 'Adjacent', band: 'AVP / VP', employers: 'Global Markets, Private Banking' },
        { title: 'Internal Controls & SOX Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'US/EU MNCs, Listed Enterprises' },
        { title: 'VP, Regional Finance & Strategy', tier: 'Stretch', band: 'VP', employers: 'APAC Regional HQ, Banks' },
        { title: 'Financial Controller (Hong Kong)', tier: 'Stretch', band: 'VP / Director', employers: 'Mid-size FinTech, MNC Subsidiaries' },
        { title: 'Head of FP&A (Greater China)', tier: 'Stretch', band: 'Director / VP', employers: 'Consumer, Tech, Insurers' },
        { title: 'VP, Chief Operating Office (COO)', tier: 'Stretch', band: 'VP / ED', employers: 'Asset Management, Investment Banks' },
        { title: 'Finance Director (HK & Macau)', tier: 'Stretch', band: 'Director', employers: 'MNCs, Listed Cos, Growth Tech' }
      ]
    },
    tech_product: {
      label: 'Tech / Product / Data / Engineering',
      triggers: ['product manager', 'roadmap', 'agile', 'scrum', 'python', 'sql', 'aws', 'cloud', 'api', 'software', 'engineer', 'data analytics', 'machine learning', 'ai', 'ux', 'saas', 'kubernetes', 'react', 'devops'],
      titles: [
        { title: 'Senior Product Manager (FinTech / Digital)', tier: 'Core', band: 'SM / VP', employers: 'Virtual Banks, Payments, Tech' },
        { title: 'Digital Product Lead (HK & APAC)', tier: 'Core', band: 'Lead / SM', employers: 'Insurers, Banks, E-Commerce' },
        { title: 'Technical Program Manager (TPM)', tier: 'Core', band: 'SM / VP', employers: 'Global Tech, Crypto, Investment Banks' },
        { title: 'Data & Analytics Manager', tier: 'Core', band: 'Manager / AVP', employers: 'Banks, Retail Groups, Tech' },
        { title: 'Solutions Architect (Cloud / Enterprise)', tier: 'Core', band: 'Senior / Lead', employers: 'Cloud Hyperscalers, SaaS, SI' },
        { title: 'Lead Software Engineer / Tech Lead', tier: 'Core', band: 'AVP / VP', employers: 'FinTech, Prop Trading, Tech' },
        { title: 'AI & Automation Product Manager', tier: 'Core', band: 'Manager / SM', employers: 'Banks, Insurers, AI Scaleups' },
        { title: 'Digital Transformation Delivery Manager', tier: 'Core', band: 'SM / VP', employers: 'Conglomerates, Banks, MNCs' },
        { title: 'Product Operations Manager', tier: 'Adjacent', band: 'Manager / Lead', employers: 'SaaS, Payments, Global Tech' },
        { title: 'Business Intelligence (BI) Lead', tier: 'Adjacent', band: 'Manager / AVP', employers: 'Retail, Aviation, Finance' },
        { title: 'IT Project Manager (Banking / Core Systems)', tier: 'Adjacent', band: 'AVP / VP', employers: 'Tier-1 Banks, Insurers' },
        { title: 'Enterprise Agile Coach / Delivery Lead', tier: 'Adjacent', band: 'SM / VP', employers: 'Banks, Telcos, Tech' },
        { title: 'Customer Solutions & Pre-Sales Lead', tier: 'Adjacent', band: 'Manager / SM', employers: 'B2B SaaS, Cloud Vendors' },
        { title: 'Data Governance & Platform Manager', tier: 'Adjacent', band: 'AVP / SM', employers: 'Banks, Listed Enterprises' },
        { title: 'Growth Product Manager', tier: 'Adjacent', band: 'Manager / Lead', employers: 'Consumer Apps, E-Commerce, FinTech' },
        { title: 'Group Product Manager (GPM)', tier: 'Stretch', band: 'VP / Director', employers: 'Regional Tech, Virtual Banks' },
        { title: 'Head of Digital Product (Hong Kong)', tier: 'Stretch', band: 'VP / SVP', employers: 'Insurers, Retail, FinTech' },
        { title: 'VP, Engineering / Technology Delivery', tier: 'Stretch', band: 'VP / ED', employers: 'Banks, Asset Managers, Tech' },
        { title: 'Head of Data & AI Strategy', tier: 'Stretch', band: 'Director / VP', employers: 'Enterprise Groups, Financial Services' },
        { title: 'Director of Digital Transformation', tier: 'Stretch', band: 'Director', employers: 'HK Conglomerates, Regional HQ' }
      ]
    },
    corp_consulting: {
      label: 'Strategy / Consulting / Transformation',
      triggers: ['strategy', 'consulting', 'transformation', 'pmo', 'change management', 'operating model', 'deloitte', 'pwc', 'ey', 'kpmg', 'accenture', 'chief of staff', 'board', 'restructuring'],
      titles: [
        { title: 'Corporate Strategy Manager', tier: 'Core', band: 'Manager / SM', employers: 'HK Conglomerates, Banks, MNCs' },
        { title: 'Strategy & Operations Lead (APAC)', tier: 'Core', band: 'Lead / SM', employers: 'Global Tech, Payments, SaaS' },
        { title: 'Business Transformation Manager', tier: 'Core', band: 'AVP / VP', employers: 'Banks, Insurers, Retail Groups' },
        { title: 'PMO Manager / Programme Lead', tier: 'Core', band: 'SM / VP', employers: 'Financial Services, MNCs' },
        { title: 'Chief of Staff (Regional / HK)', tier: 'Core', band: 'SM / VP', employers: 'FinTech, Tech Scaleups, C-Suite' },
        { title: 'Management Consulting Manager', tier: 'Core', band: 'Manager', employers: 'Big 4, Strategy & Boutique Advisory' },
        { title: 'Change Management & Operating Model Lead', tier: 'Core', band: 'AVP / SM', employers: 'Tier-1 Banks, Insurers' },
        { title: 'Strategic Projects Manager (CEO Office)', tier: 'Core', band: 'Manager / SM', employers: 'Listed Groups, Family Offices' },
        { title: 'Commercial Strategy & Pricing Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'FMCG, Luxury, Aviation, SaaS' },
        { title: 'Corporate Development Manager', tier: 'Adjacent', band: 'Manager / VP', employers: 'Conglomerates, Tech Platforms' },
        { title: 'Process Excellence / Lean Six Sigma Lead', tier: 'Adjacent', band: 'AVP / SM', employers: 'Banks, Logistics, Insurers' },
        { title: 'ESG & Sustainability Strategy Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Listed Cos, Property Developers' },
        { title: 'Customer Experience (CX) Transformation Lead', tier: 'Adjacent', band: 'Manager / SM', employers: 'Banks, Hospitality, Retail' },
        { title: 'Vendor & Strategic Partnerships Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Payments, Tech, Travel' },
        { title: 'Business Management VP (COO Office)', tier: 'Adjacent', band: 'VP', employers: 'Investment Banks, Asset Mgmt' },
        { title: 'Head of Strategy & Planning (HK)', tier: 'Stretch', band: 'VP / Director', employers: 'Regional HQ, Insurers, Retail' },
        { title: 'Director, Enterprise Transformation', tier: 'Stretch', band: 'Director / SVP', employers: 'Banks, Conglomerates' },
        { title: 'VP, Strategy & Business Operations', tier: 'Stretch', band: 'VP', employers: 'Global Tech, FinTech' },
        { title: 'Head of Regional PMO (APAC)', tier: 'Stretch', band: 'VP / Director', employers: 'MNCs, Financial Institutions' },
        { title: 'Principal / Associate Director, Advisory', tier: 'Stretch', band: 'AD / Principal', employers: 'Big 4, Consulting Firms' }
      ]
    },
    commercial_ops: {
      label: 'Commercial / BD / Operations / HRBP',
      triggers: ['sales', 'business development', 'account management', 'revenue', 'marketing', 'brand', 'hrbp', 'talent acquisition', 'operations', 'supply chain', 'client relationship', 'partnership', 'crm', 'go-to-market'],
      titles: [
        { title: 'Senior Business Development Manager (HK)', tier: 'Core', band: 'Manager / SM', employers: 'B2B SaaS, FinTech, MNCs' },
        { title: 'Enterprise Account Director / Key Account Mgr', tier: 'Core', band: 'SM / Director', employers: 'Tech, Financial Data, Corporate' },
        { title: 'Commercial Operations Manager (APAC)', tier: 'Core', band: 'Manager / SM', employers: 'MNCs, Luxury, Tech' },
        { title: 'Strategic Partnerships Lead (Greater China)', tier: 'Core', band: 'Lead / SM', employers: 'Payments, Platforms, Aviation' },
        { title: 'Senior HR Business Partner (HRBP)', tier: 'Core', band: 'SM / AVP', employers: 'Banks, Tech, Regional MNCs' },
        { title: 'Client Success & Relationship Manager', tier: 'Core', band: 'AVP / Manager', employers: 'Asset Mgmt, SaaS, Banking' },
        { title: 'Operations & Service Delivery Manager', tier: 'Core', band: 'Manager / AVP', employers: 'Financial Services, Logistics' },
        { title: 'Go-To-Market (GTM) Lead (Hong Kong)', tier: 'Core', band: 'Lead / SM', employers: 'Scaleups, Cloud, FinTech' },
        { title: 'Regional Marketing & Brand Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Luxury, FMCG, FinTech' },
        { title: 'Revenue Operations (RevOps) Manager', tier: 'Adjacent', band: 'Manager / Lead', employers: 'B2B SaaS, Payments, Tech' },
        { title: 'Talent Acquisition Lead (Financial Services)', tier: 'Adjacent', band: 'AVP / SM', employers: 'Banks, Insurers, Funds' },
        { title: 'Vendor & Procurement Category Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Banks, Property, Conglomerates' },
        { title: 'Institutional Sales / Distribution Manager', tier: 'Adjacent', band: 'AVP / VP', employers: 'Asset Managers, Insurers' },
        { title: 'Workplace & Business Operations Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Global Tech, Law Firms' },
        { title: 'Customer Lifecycle & CRM Manager', tier: 'Adjacent', band: 'Manager / SM', employers: 'Retail, Banking, Airlines' },
        { title: 'Head of Business Development (HK & Macau)', tier: 'Stretch', band: 'VP / Director', employers: 'FinTech, SaaS, MNCs' },
        { title: 'Commercial Director (Hong Kong)', tier: 'Stretch', band: 'Director', employers: 'Consumer, B2B Enterprise' },
        { title: 'Head of Operations (Hong Kong)', tier: 'Stretch', band: 'VP / Director', employers: 'Virtual Banks, FinTech, Logistics' },
        { title: 'VP, Human Resources / Head of HRBP', tier: 'Stretch', band: 'VP / Director', employers: 'Financial Services, Regional HQ' },
        { title: 'General Manager / Country Lead (HK)', tier: 'Stretch', band: 'GM / Director', employers: 'Overseas Tech & Scaleups entering HK' }
      ]
    }
  };

  const ATS_KEYWORD_BANK = [
    'HKMA', 'SFC', 'Insurance Authority', 'IA GL20', 'OR-2', 'TM-G-1', 'PDPO', 'ISO 27001', 'ISO 22301', 'NIST CSF', 'SOC 2', 'SOX', 'GDPR', 'PCI-DSS', 'MAS', 'Basel III', 'AML', 'KYC',
    'Technology Risk', 'IT Risk', 'Operational Resilience', 'TPRM', 'Third-Party Risk', 'Vendor Risk', 'Business Continuity', 'BCM', 'Disaster Recovery', 'RTO', 'RPO', 'ITGC', '2LoD', 'Enterprise Risk', 'Board Reporting', 'Audit Remediation', 'Cloud Outsourcing', 'Cyber Governance', 'CRISC', 'CISA', 'CISSP', 'CBCI',
    'FP&A', 'P&L', 'Valuation', 'Treasury', 'Credit Risk', 'Asset Management', 'CFA', 'HKICPA', 'CPA', 'M&A', 'Due Diligence', 'Corporate Strategy', 'Operating Model', 'PMO', 'Change Management', 'Stakeholder Management', 'ESG',
    'Python', 'SQL', 'AWS', 'Azure', 'GCP', 'SaaS', 'API', 'Agile', 'Scrum', 'Product Roadmap', 'Digital Transformation', 'Data Governance', 'Power BI', 'Tableau', 'Jira', 'Confluence', 'AI', 'Automation', 'FinTech', 'Web3',
    'Go-To-Market', 'Key Account', 'Partnerships', 'HRBP', 'Talent Acquisition', 'Procurement', 'SLA', 'KPI', 'APAC', 'Greater China', 'Hong Kong'
  ];

  function rawTextToMarkdown(raw) {
    if (!raw) return '';
    const text = raw.replace(/\r\n/g, '\n').trim();
    if (/^#\s+/m.test(text) && /^##\s+/m.test(text)) return text;
    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) return '';
    const sectionMatchers = [
      { re: /^(executive\s+summary|professional\s+summary|summary|profile|about\s+me)$/i, title: '## Executive Summary' },
      { re: /^(core\s+competencies|skills|key\s+skills|technical\s+skills|areas\s+of\s+expertise)$/i, title: '## Core Competencies' },
      { re: /^(professional\s+experience|work\s+experience|experience|employment\s+history|career\s+history)$/i, title: '## Professional Experience' },
      { re: /^(education|education\s*(&|and)\s*certifications|academic\s+qualifications)$/i, title: '## Education & Certifications' },
      { re: /^(certifications|licenses\s*(&|and)\s*certifications|professional\s+qualifications)$/i, title: '## Certifications' },
      { re: /^(languages|language\s+skills)$/i, title: '## Languages' }
    ];
    const out = [`# ${lines[0].replace(/^#+\s*/, '')}`];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      const matched = sectionMatchers.find(s => s.re.test(line.replace(/[:：]$/, '')));
      if (matched) out.push('', matched.title);
      else if (/^[•●▪\-*]\s*/.test(line)) out.push('- ' + line.replace(/^[•●▪\-*]\s*/, ''));
      else out.push(line);
    }
    return out.join('\n');
  }

  function renderMarkdown(md) {
    if (!md || !md.trim()) return '<div class="empty-state">尚未有內容。</div>';
    const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>').replace(/`(.+?)`/g, '<code>$1</code>');
    const lines = md.split('\n');
    let html = '', inUl = false;
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) { if (inUl) { html += '</ul>'; inUl = false; } continue; }
      if (line.startsWith('### ')) { if (inUl) { html += '</ul>'; inUl = false; } html += `<h3>${inline(line.slice(4))}</h3>`; }
      else if (line.startsWith('## ')) { if (inUl) { html += '</ul>'; inUl = false; } html += `<h2>${inline(line.slice(3))}</h2>`; }
      else if (line.startsWith('# ')) { if (inUl) { html += '</ul>'; inUl = false; } html += `<h1>${inline(line.slice(2))}</h1>`; }
      else if (line.startsWith('- ') || line.startsWith('* ')) { if (!inUl) { html += '<ul>'; inUl = true; } html += `<li>${inline(line.slice(2))}</li>`; }
      else { if (inUl) { html += '</ul>'; inUl = false; } html += `<p>${inline(line)}</p>`; }
    }
    if (inUl) html += '</ul>';
    return html;
  }

  function runTenSecondAudit(md) {
    const text = md || '', lower = text.toLowerCase();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const bullets = text.split('\n').map(l => l.trim()).filter(l => /^[-*]\s+/.test(l));
    const quantifiedBullets = bullets.filter(b => /(\d+%|\$\d+|hk\$|us\$|\d+\+|\b\d+\s*(markets|vendors|services|clients|staff|team|findings|months|years|million|billion|m\b|k\b))/i.test(b));
    const metricDensity = bullets.length ? Math.round((quantifiedBullets.length / bullets.length) * 100) : 0;
    const findings = [];
    let score = 100;
    const add = (id, severity, title, desc, fix, penalty) => { score -= penalty; findings.push({ id, severity, title, desc, fix }); };

    if (/(hkid|date of birth|dob\s*:|marital status|single|married|nationality\s*:|photo attached|flat\s+\w+,?\s+floor)/i.test(text)) {
      add('privacy', 'critical', '包含香港外資/銀行扣分的過時個人資料 (PDPO 紅線)', '偵測到 HKID、出生日期、婚姻狀況或詳細地址。', '刪除 HKID、年齡、婚姻狀況與門牌地址，只留「Hong Kong SAR」。', 15);
    } else {
      add('privacy', 'pass', '個人資料簡潔合規 (無 HKID / 年齡 / 相片紅線)', '符合香港外資銀行、MNC 及 PDPO 專業標準。', '', 0);
    }

    if (!/(linkedin|profile)/i.test(text)) {
      add('linkedin', 'critical', '缺少 LinkedIn 個人檔案連結', '香港 HRBP 睇完 CV 10 秒內必開 LinkedIn 核對職歷。', '在頂部聯絡欄加入自訂短網址。', 10);
    } else {
      add('linkedin', 'pass', '已附上 LinkedIn 連結', '方便 HRBP 一鍵核對背景與推薦信。', '', 0);
    }

    if (!/(permanent resident|hkid holder|right to work|no visa|iang|ttsp|notice|immediate|availability)/i.test(text)) {
      add('eligibility', 'warning', '未標明香港工作資格 / 通知期 (Notice Period)', '香港 HRBP 首輪最關心是否需要 Visa Sponsorship 及幾時可返工。', '頂部加入：Right to Work: Hong Kong Permanent Resident | Availability: 1 Month Notice', 8);
    } else {
      add('eligibility', 'pass', '清晰列明香港工作資格或通知期', '節省 HRBP 首輪查詢來回時間。', '', 0);
    }

    if (!/##\s*(executive summary|summary|profile)/i.test(text)) {
      add('summary', 'critical', '缺少頂部 3 行 Executive Summary（黃金 10 秒定位）', 'Hiring Manager 頭 10 秒需要一眼看懂你嘅核心賽道、年資與最值錢政績。', '加入 3 行 Executive Summary：[核心定位] + [香港年資/行業] + [2–3 個量化政績]。', 10);
    } else {
      add('summary', 'pass', '具備頂部 Executive Summary', '有助用人主管 10 秒內掌握專業定位。', '', 0);
    }

    if (metricDensity < 40) {
      add('metrics', 'critical', `量化成果密度偏低 (${metricDensity}%)`, `目前 ${bullets.length} 條 bullet 中只有 ${quantifiedBullets.length} 條含具體數字/百分比/金額。`, '將至少 40%–60% bullet 改為「動詞 + 規模 + 量化結果 (%, HK$, 節省時間)」。', 15);
    } else {
      add('metrics', 'pass', `量化成果密度理想 (${metricDensity}%)`, '以數據證明商業及合規影響力，說服力強。', '', 0);
    }

    const foundPassive = PASSIVE_PHRASES.filter(p => lower.includes(p));
    if (foundPassive.length > 0) {
      add('passive', 'warning', `出現被動/職責式用語 (${foundPassive.slice(0, 3).join(', ')})`, '「Responsible for」只描述 JD 而非個人政績。', '改用強動作動詞：Spearheaded, Architected, Redesigned, Championed, Delivered。', 10);
    } else {
      add('passive', 'pass', '動詞主動有力，無職責式廢話', '展現資深專業人士主導權。', '', 0);
    }

    const longBullets = bullets.filter(b => b.split(/\s+/).length > 42);
    if (longBullets.length > 0) {
      add('long_bullets', 'warning', `有 ${longBullets.length} 條 Bullet 過長（超過 42 字）`, '10 秒掃描時超過 3 行會直接被跳過。', '每條 bullet 精簡至 1–2 行（18–32 字），把關鍵數字放在前半句。', 8);
    } else {
      add('long_bullets', 'pass', 'Bullet 長度精煉易掃描', '符合 10 秒 F-Pattern 閱讀習慣。', '', 0);
    }

    if (wordCount < 280) add('length', 'critical', `CV 內容過短 (${wordCount} 字)`, '資訊量不足以通過 ATS 篩選。', '補充至 500–900 字。', 12);
    else if (wordCount > 1150) add('length', 'warning', `CV 篇幅過長 (${wordCount} 字)`, '香港專業市場黃金標準為 2 頁內。', '濃縮至 600–950 字。', 8);
    else add('length', 'pass', `篇幅適中 (${wordCount} 字，約 1.5–2 頁)`, '契合香港專業職位 CV 頁數預期。', '', 0);

    if (!/(cantonese|mandarin|english|putonghua|廣東話|普通話)/i.test(text)) {
      add('languages', 'warning', '未列明兩文三語能力', '香港跨國及區域總部職位必看英文、廣東話及普通話程度。', '底部加入：Languages: Cantonese (Native), English (Fluent Business), Mandarin (Professional Working)', 7);
    } else {
      add('languages', 'pass', '已清楚列明香港職場語言能力', '符合香港機構篩選習慣。', '', 0);
    }

    score = Math.max(0, Math.min(100, score));
    const criticalCount = findings.filter(f => f.severity === 'critical').length;
    const warnCount = findings.filter(f => f.severity === 'warning').length;
    const passCount = findings.filter(f => f.severity === 'pass').length;
    const grade = score >= 88 ? '香港 Top 10% 水準' : score >= 75 ? '良好，微調即可遞交' : score >= 60 ? '中等，建議先清扣分位' : '需大幅重構';
    return { score, grade, criticalCount, warnCount, passCount, metricDensity, wordCount, findings };
  }

  function analyzeAtsAndTitles(md, overrideDomain = 'auto') {
    const text = md || '', lower = text.toLowerCase();
    const years = (text.match(/\b(199\d|20[0-2]\d)\b/g) || []).map(Number).filter(y => y >= 1995 && y <= 2026);
    let expYears = 5;
    if (years.length >= 2) {
      const minY = Math.min(...years);
      const maxY = /present|current|now/i.test(text) ? 2026 : Math.max(...years);
      expYears = Math.max(1, Math.min(30, maxY - minY));
    }
    const seniorityBand = expYears < 3 ? 'Analyst / Associate (1–3 年)' : expYears < 6 ? 'Assistant Manager / Senior Associate (3–5 年)' : expYears < 10 ? 'Manager / Senior Manager / AVP (6–9 年)' : expYears < 15 ? 'Senior Manager / VP / Lead (10–14 年)' : 'VP / Director / Head (15+ 年)';
    const keywords = ATS_KEYWORD_BANK.filter(kw => lower.includes(kw.toLowerCase()));
    const domainScores = {};
    Object.entries(DOMAIN_TAXONOMY).forEach(([key, cfg]) => { domainScores[key] = cfg.triggers.filter(t => lower.includes(t)).length; });
    let primaryKey = overrideDomain;
    if (primaryKey === 'auto' || !DOMAIN_TAXONOMY[primaryKey]) primaryKey = Object.entries(domainScores).sort((a, b) => b[1] - a[1])[0][0];
    const domainObj = DOMAIN_TAXONOMY[primaryKey];
    const titles = domainObj.titles.map((t, idx) => {
      const toks = t.title.toLowerCase().split(/[\s,/()&-]+/).filter(w => w.length > 2);
      const overlap = toks.filter(tok => lower.includes(tok)).length;
      const base = t.tier === 'Core' ? 86 : t.tier === 'Adjacent' ? 74 : 66;
      return { id: `${primaryKey}_${idx}`, ...t, fit: Math.min(98, base + overlap * 3) };
    });
    return { expYears, seniorityBand, primaryDomainKey: primaryKey, primaryDomainLabel: domainObj.label, keywords, titles };
  }

  function analyzeJdGap(jdText, cvMd) {
    if (!jdText || !jdText.trim()) return { matchPct: 0, matched: [], missing: [] };
    const jdLower = jdText.toLowerCase(), cvLower = (cvMd || '').toLowerCase();
    const jdBankHits = ATS_KEYWORD_BANK.filter(kw => jdLower.includes(kw.toLowerCase()));
    const acronyms = (jdText.match(/\b[A-Z]{2,6}(?:-\d+)?\b/g) || []).filter(a => !['THE', 'AND', 'FOR', 'WITH', 'YOU', 'OUR', 'ARE', 'WILL', 'HKD', 'USD', 'JOB'].includes(a));
    const targets = Array.from(new Set([...jdBankHits, ...acronyms])).slice(0, 28);
    const matched = targets.filter(k => cvLower.includes(k.toLowerCase()));
    const missing = targets.filter(k => !cvLower.includes(k.toLowerCase()));
    return { matchPct: targets.length ? Math.round((matched.length / targets.length) * 100) : 0, matched, missing };
  }

  function generateLinkedInFromCv(md, atsResult) {
    const lines = (md || '').split('\n');
    const name = (lines.find(l => l.startsWith('# ')) || '# Professional').replace(/^#\s+/, '').trim();
    const roles = lines.filter(l => l.startsWith('### ')).map(l => l.replace(/^###\s+/, '').trim());
    const topRole = roles[0] ? roles[0].split(/[—–-]/)[0].trim() : (atsResult?.primaryDomainLabel || 'Senior Specialist');
    const headline = `${topRole} | ${(atsResult?.keywords || []).slice(0, 4).join(' | ') || 'Hong Kong Market Specialist'} | Hong Kong SAR`.slice(0, 220);
    const sumMatch = md.match(/##\s*(?:Executive Summary|Summary|Profile)\s*\n([\s\S]*?)(?=\n##\s|$)/i);
    const summary = sumMatch ? sumMatch[1].trim() : `Experienced ${topRole} based in Hong Kong.`;
    const about = `${summary}\n\nCore Focus Areas:\n• ${(atsResult?.keywords || []).slice(0, 8).join('\n• ')}\n\nOpen to connecting with Hong Kong hiring leaders, HRBPs, and peers across ${atsResult?.primaryDomainLabel || 'the industry'}.`;
    const expMatch = md.match(/##\s*(?:Professional Experience|Work Experience|Experience)\s*\n([\s\S]*?)(?=\n##\s|$)/i);
    return { name, headline, about, experience: expMatch ? expMatch[1].trim() : '（請先於 cv-master.md 加入 ## Professional Experience）', skills: (atsResult?.keywords || []).slice(0, 15) };
  }

  function computeAlignmentDiff(masterMd, syncedSnapshotMd) {
    if (!syncedSnapshotMd) return { status: 'unsynced', diffs: [] };
    const a = masterMd.split('\n').map(l => l.trim()).filter(Boolean);
    const b = syncedSnapshotMd.split('\n').map(l => l.trim()).filter(Boolean);
    const setA = new Set(a), setB = new Set(b);
    const diffs = [...a.filter(l => !setB.has(l)).map(line => ({ type: 'add', line })), ...b.filter(l => !setA.has(l)).map(line => ({ type: 'del', line }))];
    return { status: diffs.length === 0 ? 'aligned' : 'drifted', diffs };
  }

  function buildHkSearchQueries({ titles, must, exclude, timeFilter, workMode, company }) {
    const titleList = (titles || '').split(',').map(s => s.trim()).filter(Boolean);
    const titleClause = titleList.length ? '(' + titleList.map(t => `"${t}"`).join(' OR ') + ')' : '("Technology Risk" OR "Operational Resilience")';
    const mustClause = must && must.trim() ? ` AND (${must.trim()})` : '';
    const exclList = (exclude || '').split(',').map(s => s.trim()).filter(Boolean);
    const exclClause = exclList.length ? ' NOT (' + exclList.map(e => `"${e}"`).join(' OR ') + ')' : '';
    const linkedinBoolean = `${titleClause}${mustClause}${exclClause}`;

    const scheme = 'https://';
    const hostLi = ['www', 'linkedin', 'com'].join('.');
    const hostJdb = ['hk', 'jobsdb', 'com'].join('.');
    const hostG = ['www', 'google', 'com'].join('.');

    let linkedinUrl = `${scheme}${hostLi}/jobs/search/?keywords=${encodeURIComponent(linkedinBoolean)}&location=${encodeURIComponent('Hong Kong SAR')}&f_TPR=${encodeURIComponent(timeFilter || 'r604800')}`;
    if (workMode) linkedinUrl += `&f_WT=${encodeURIComponent(workMode)}`;

    const jobsdbKeyword = titleList[0] || 'Risk Manager';
    const jobsdbUrl = `${scheme}${hostJdb}/jobs?keywords=${encodeURIComponent(jobsdbKeyword)}`;

    const atsXray = `(site:boards.greenhouse.io OR site:jobs.lever.co OR site:myworkdayjobs.com OR site:jobs.smartrecruiters.com) "Hong Kong" ${titleClause}`;
    const atsXrayUrl = `${scheme}${hostG}/search?q=${encodeURIComponent(atsXray)}`;

    const compPart = company && company.trim() ? `("${company.trim().split(',').map(c => c.trim()).join('" OR "')}")` : '("Banking" OR "Insurance" OR "FinTech")';
    const recruiterXray = `site:hk.${['linkedin', 'com'].join('.')}/in ${compPart} ("Talent Acquisition" OR "HRBP" OR "Recruiter" OR "Hiring Manager")`;
    const recruiterXrayUrl = `${scheme}${hostG}/search?q=${encodeURIComponent(recruiterXray)}`;

    return { linkedinBoolean, linkedinUrl, jobsdbKeyword, jobsdbUrl, atsXray, atsXrayUrl, recruiterXray, recruiterXrayUrl };
  }

  function buildHkHrbpPrompt(cvMd) {
    return [
      'Hong Kong HRBP & Hiring Manager 10-Second CV Audit:',
      '1. List 10-second deduction points and HK market red flags.',
      '2. Rewrite the 5 weakest Experience bullets in English using Action Verb + Scope + Quantified Impact.',
      '3. Output extracted ATS keywords and 20 good-fit Hong Kong JD titles (Core / Adjacent / Stretch).',
      '',
      '--- cv-master.md ---',
      cvMd || ''
    ].join('\n');
  }

  function buildTailorPrompt(cvMd, targetRole, jdText) {
    return [
      `Tailor cv-master.md for Hong Kong role: ${targetRole || 'Target Role'}.`,
      'Keep all dates, titles, and achievements strictly truthful for HK background check compliance.',
      'Align Executive Summary and Core Competencies with the JD keywords below and output clean Markdown.',
      '',
      '--- Target JD ---',
      jdText || '(Use Hong Kong market standard)',
      '',
      '--- cv-master.md ---',
      cvMd || ''
    ].join('\n');
  }

  function buildInterviewPrepPrompt(mode, cvMd, roleObj, customQuestion) {
    const roleContext = roleObj
      ? `Company: ${roleObj.company}\nRole: ${roleObj.title}\nStage: ${roleObj.stage}\nChannel/Agency: ${roleObj.channel} (${roleObj.agency || 'Direct'})\nComp/Location: ${roleObj.compLoc || 'Unknown'}\n\n--- Archived JD ---\n${roleObj.jdText || '(None)'}\n\n--- Notes ---\nHR: ${roleObj.noteHr || '-'}\nHM: ${roleObj.noteHm || '-'}\nCase: ${roleObj.noteCase || '-'}`
      : '(General preparation based on Master CV)';
    const modeMap = {
      hr_screen: 'Prepare 6 HK HRBP Screen Q&As (reason for leaving, expected salary, notice period, motivation) with English scripts.',
      hiring_manager: 'Prepare top 3 role pain points, 30-60-90 day plan, 5 STAR answers, and 3 executive questions for the Hiring Manager.',
      case_panel: 'Design a HK Case Study / Panel Presentation structure and 5 follow-up Q&As.',
      followup_email: 'Draft a concise Hong Kong business English Thank-You / Follow-up email with subject line.',
      custom: customQuestion || 'Analyze strongest selling points and objection handling.'
    };
    return [
      'Hong Kong Interview Preparation (Traditional Chinese analysis + Business English scripts):',
      modeMap[mode] || modeMap.custom,
      '',
      roleContext,
      '',
      '--- cv-master.md ---',
      cvMd || ''
    ].join('\n');
  }

  return {
    SAMPLE_HK_CV, rawTextToMarkdown, renderMarkdown, runTenSecondAudit,
    analyzeAtsAndTitles, analyzeJdGap, generateLinkedInFromCv,
    computeAlignmentDiff, buildHkSearchQueries, buildHkHrbpPrompt,
    buildTailorPrompt, buildInterviewPrepPrompt
  };
})();
