/**
 * HK Career OS — Multi-LLM AI Router
 * Default: Google Gemini Free Tier (gemini-2.5-flash)
 * Optional: Gemini Paid (2.5 Pro), Claude (Anthropic), OpenAI GPT, Grok (xAI)
 */

window.AIRouter = (() => {
  const PROVIDERS = {
    gemini_free: { label: 'Gemini 免費版 (Default · gemini-2.5-flash)', model: 'gemini-2.5-flash' },
    gemini_pro: { label: 'Gemini 付費版 (gemini-2.5-pro)', model: 'gemini-2.5-pro' },
    openai: { label: 'OpenAI ChatGPT (gpt-4o-mini / gpt-4o)', model: 'gpt-4o-mini' },
    claude: { label: 'Anthropic Claude (claude-3-5-sonnet)', model: 'claude-3-5-sonnet-latest' },
    grok: { label: 'xAI Grok (grok-2-latest)', model: 'grok-2-latest' }
  };

  async function callLLM({ provider, apiKey, customModel, systemPrompt, userPrompt }) {
    const p = provider || 'gemini_free';
    const cfg = PROVIDERS[p] || PROVIDERS.gemini_free;
    const model = (customModel && customModel.trim()) ? customModel.trim() : cfg.model;

    if (!apiKey || !apiKey.trim()) {
      throw new Error(`尚未填入 ${cfg.label} API Key。請到「設定」填入免費 Gemini Key，或按「複製 Prompt」貼到任意 AI 介面使用。`);
    }

    if (p === 'gemini_free' || p === 'gemini_pro') {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
          contents: [{ parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.35 }
        })
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error.message || 'Gemini API 錯誤');
      const out = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!out) throw new Error('Gemini 沒有回傳內容');
      return out;
    }

    if (p === 'openai' || p === 'grok') {
      const base = p === 'grok' ? 'https://api.x.ai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
      const res = await fetch(base, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey.trim()}` },
        body: JSON.stringify({
          model,
          temperature: 0.35,
          messages: [
            ...(systemPrompt ? [{ role: 'system', content: systemPrompt }] : []),
            { role: 'user', content: userPrompt }
          ]
        })
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error.message || `${p} API 錯誤`);
      return json?.choices?.[0]?.message?.content || '';
    }

    if (p === 'claude') {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim(),
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true'
        },
        body: JSON.stringify({
          model,
          max_tokens: 2048,
          system: systemPrompt || undefined,
          messages: [{ role: 'user', content: userPrompt }]
        })
      });
      const json = await res.json();
      if (json.error) throw new Error(json.error.message || 'Claude API 錯誤');
      return json?.content?.[0]?.text || '';
    }

    throw new Error('不支援的 AI 供應商');
  }

  return { PROVIDERS, callLLM };
})();
