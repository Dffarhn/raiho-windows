/**
 * AI IPC handlers: OpenAI, Google Gemini, Anthropic Claude.
 * Loaded by main.js.
 */

const DEFAULT_MODELS = {
  openai: 'gpt-4o-mini',
  gemini: 'gemini-1.5-flash',
  claude: 'claude-3-5-haiku-20241022',
};

/** Aturan format khusus aplikasi Raiho: agar output AI cocok dengan editor & fitur Board. */
const RAIHO_AI_FORMAT_RULES =
  '\n\n[Aturan format Raiho - ikuti selalu: Untuk tebal gunakan tag <strong>...</strong> (bukan **). Untuk miring gunakan <em>...</em> (bukan *). Jika menghasilkan daftar task/todolist yang akan dikonversi ke Board, gunakan format tepat: baris pertama [board], lalu satu judul task per baris, baris terakhir [/board]. Contoh:\n[board]\nTask pertama\nTask kedua\n[/board]\nJangan beri numbering atau bullet di dalam blok [board].]';

async function callOpenAIChat(apiKey, model, userContent, opts = {}) {
  const maxTokens = opts.maxTokens !== undefined ? opts.maxTokens : undefined;
  const body = {
    model: model || DEFAULT_MODELS.openai,
    messages: [{ role: 'user', content: userContent }],
  };
  if (maxTokens != null) body.max_tokens = maxTokens;
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + apiKey,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(res.status + ' ' + err);
  }
  const data = await res.json();
  const text = data.choices?.[0]?.message?.content;
  return text || '';
}

async function callGeminiChat(apiKey, model, userContent) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model || DEFAULT_MODELS.gemini}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: userContent }] }],
      generationConfig: { temperature: 0.7 },
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(res.status + ' ' + err);
  }
  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  return text || '';
}

async function callClaudeChat(apiKey, model, userContent) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: model || DEFAULT_MODELS.claude,
      max_tokens: 2048,
      messages: [{ role: 'user', content: userContent }],
    }),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(res.status + ' ' + err);
  }
  const data = await res.json();
  const block = data.content?.find((c) => c.type === 'text');
  return block?.text || '';
}

async function callAI(provider, apiKey, model, userContent, opts = {}) {
  if (provider === 'openai') return callOpenAIChat(apiKey, model, userContent, opts);
  if (provider === 'gemini') return callGeminiChat(apiKey, model, userContent);
  if (provider === 'claude') return callClaudeChat(apiKey, model, userContent);
  throw new Error('Unknown provider: ' + provider);
}

/** Test API key with a minimal request. Returns { ok: true } or { ok: false, error: string }. */
async function testConnection(provider, apiKey, model) {
  if (!apiKey || !String(apiKey).trim()) {
    return { ok: false, error: 'API key kosong. Masukkan API key terlebih dahulu.' };
  }
  const testPrompt = 'Balas hanya dengan kata: OK';
  try {
    if (provider === 'openai') {
      await callOpenAIChat(apiKey, model || DEFAULT_MODELS.openai, testPrompt, { maxTokens: 5 });
    } else if (provider === 'gemini') {
      await callGeminiChat(apiKey, model || DEFAULT_MODELS.gemini, testPrompt);
    } else if (provider === 'claude') {
      await callClaudeChat(apiKey, model || DEFAULT_MODELS.claude, testPrompt);
    } else {
      return { ok: false, error: 'Provider tidak dikenal.' };
    }
    return { ok: true };
  } catch (err) {
    const msg = err && err.message ? String(err.message) : 'Koneksi gagal';
    if (msg.includes('401') || msg.includes('Incorrect API key') || msg.includes('invalid_api_key')) {
      return { ok: false, error: 'API key tidak valid atau tidak memiliki akses.' };
    }
    if (msg.includes('429')) return { ok: false, error: 'Limit penggunaan tercapai. Coba lagi nanti.' };
    if (msg.includes('404') || msg.includes('model')) return { ok: false, error: 'Model tidak ditemukan. Coba pilih model lain.' };
    return { ok: false, error: msg.slice(0, 200) };
  }
}

function getConfig(loadConfig) {
  const config = loadConfig();
  const ai = config.aiConfig;
  if (!ai || !ai.providers) {
    return {
      currentProvider: 'openai',
      providers: {
        openai: { apiKey: '', model: DEFAULT_MODELS.openai },
        gemini: { apiKey: '', model: DEFAULT_MODELS.gemini },
        claude: { apiKey: '', model: DEFAULT_MODELS.claude },
      },
    };
  }
  return {
    currentProvider: ai.currentProvider || 'openai',
    providers: {
      openai: { ...{ apiKey: '', model: DEFAULT_MODELS.openai }, ...ai.providers.openai },
      gemini: { ...{ apiKey: '', model: DEFAULT_MODELS.gemini }, ...ai.providers.gemini },
      claude: { ...{ apiKey: '', model: DEFAULT_MODELS.claude }, ...ai.providers.claude },
    },
  };
}

function setConfig(loadConfig, saveConfig, payload) {
  const config = loadConfig();
  if (!config.aiConfig) config.aiConfig = { currentProvider: 'openai', providers: {} };
  if (!config.aiConfig.providers) config.aiConfig.providers = {};
  const ai = config.aiConfig;

  if (payload.fullConfig === true && payload.providers && typeof payload.providers === 'object') {
    ai.providers = {
      openai: { ...{ apiKey: '', model: DEFAULT_MODELS.openai }, ...payload.providers.openai },
      gemini: { ...{ apiKey: '', model: DEFAULT_MODELS.gemini }, ...payload.providers.gemini },
      claude: { ...{ apiKey: '', model: DEFAULT_MODELS.claude }, ...payload.providers.claude },
    };
  }
  if (payload.fullConfig === true && payload.currentProvider) ai.currentProvider = payload.currentProvider;

  if (payload.currentProvider !== undefined && payload.fullConfig !== true) ai.currentProvider = payload.currentProvider;
  if (payload.provider) {
    const def = { apiKey: '', model: DEFAULT_MODELS[payload.provider] };
    if (!ai.providers[payload.provider]) ai.providers[payload.provider] = { ...def };
    if (payload.apiKey !== undefined) ai.providers[payload.provider].apiKey = payload.apiKey;
    if (payload.model !== undefined) ai.providers[payload.provider].model = payload.model;
  }
  saveConfig(config);
}

const DEFAULT_IMPROVE_INSTRUCTION = 'Perbaiki dan perbagus tulisan berikut (ejaan, tata bahasa, gaya). Jawab hanya dengan teks yang diperbaiki, tanpa penjelasan.';

async function runImprove(loadConfig, { text, instruction }) {
  const config = loadConfig();
  const ai = config.aiConfig;
  const provider = ai?.currentProvider || 'openai';
  const cred = ai?.providers?.[provider];
  if (!cred || !cred.apiKey) return { ok: false, error: 'AI tidak dikonfigurasi. Atur API key di Pengaturan → AI.' };
  try {
    const instr = (instruction && String(instruction).trim()) || DEFAULT_IMPROVE_INSTRUCTION;
    const prompt = `${instr}${RAIHO_AI_FORMAT_RULES}\n\n---\n\nTeks:\n\n${text || ''}`;
    const result = await callAI(provider, cred.apiKey, cred.model, prompt);
    return { ok: true, text: result };
  } catch (err) {
    return { ok: false, error: err.message || 'Request failed' };
  }
}

async function runGenerate(loadConfig, { prompt, contextText }) {
  const config = loadConfig();
  const ai = config.aiConfig;
  const provider = ai?.currentProvider || 'openai';
  const cred = ai?.providers?.[provider];
  if (!cred || !cred.apiKey) return { ok: false, error: 'AI tidak dikonfigurasi. Atur API key di Pengaturan → AI.' };
  try {
    const fullPrompt = (contextText && String(contextText).trim())
      ? `Konteks dari note:\n\n${contextText}\n\n---\n\nInstruksi: ${prompt || ''}${RAIHO_AI_FORMAT_RULES}`
      : (prompt || '') + RAIHO_AI_FORMAT_RULES;
    const result = await callAI(provider, cred.apiKey, cred.model, fullPrompt);
    return { ok: true, text: result };
  } catch (err) {
    return { ok: false, error: err.message || 'Request failed' };
  }
}

function registerAIHandlers(ipcMain, loadConfig, saveConfig) {
  ipcMain.handle('ai:getConfig', () => getConfig(loadConfig));
  ipcMain.handle('ai:setConfig', (_, payload) => setConfig(loadConfig, saveConfig, payload));
  ipcMain.handle('ai:testConnection', (_, { provider, apiKey, model }) =>
    testConnection(provider, apiKey, model)
  );
  ipcMain.handle('ai:improve', (_, payload) => runImprove(loadConfig, payload));
  ipcMain.handle('ai:generate', (_, payload) => runGenerate(loadConfig, payload));
}

module.exports = { registerAIHandlers, getConfig, setConfig, testConnection, runImprove, runGenerate };
