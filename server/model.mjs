const string = { type: 'string' }
const stringArray = { type: 'array', items: string }
const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
})
const formats = {
  plan: object({
    goal: string,
    criteria: {
      type: 'array',
      maxItems: 4,
      items: object({
        label: string,
        kind: { enum: ['must', 'inspect'] },
        field: { enum: ['content', 'language', 'license'] },
        value: string,
      }),
    },
    queries: stringArray,
  }),
  report: object({
    conclusion: object({ text: string, sources: stringArray }),
    items: {
      type: 'array',
      items: object({
        name: string,
        reason: string,
        evidenceId: string,
        caveat: string,
        checks: {
          type: 'array',
          maxItems: 4,
          items: object({
            criterion: string,
            state: { enum: ['met', 'miss', 'unknown'] },
            evidenceId: string,
            note: string,
          }),
        },
      }),
    },
  }),
}

async function askModel(instruction, data, signal) {
  const endpoint = (
    process.env.OPENAI_BASE_URL ||
    process.env.OPENAI_API_BASE ||
    'https://api.openai.com/v1'
  ).replace(/\/$/, '')
  const res = await fetch(endpoint + '/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + process.env.OPENAI_API_KEY,
      'Content-Type': 'application/json',
    },
    signal: AbortSignal.any([signal, AbortSignal.timeout(38000)]),
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: instruction },
        { role: 'user', content: JSON.stringify(data) },
      ],
    }),
  })
  if (!res.ok) throw new Error('模型响应失败')
  const json = await res.json()
  return JSON.parse(
    json.choices[0].message.content
      .trim()
      .replace(/^\x60{3}(json)?\s*|\s*\x60{3}$/g, ''),
  )
}

// Detect only an already-running loopback service. Never start or install a model.
export async function resolveModel(signal) {
  if (process.env.OPENAI_API_KEY)
    return { name: process.env.OPENAI_MODEL || 'gpt-4o-mini', ask: askModel }
  if (process.env.OLLAMA_MODEL === 'off') return null
  const base = 'http://127.0.0.1:11434'
  try {
    const res = await fetch(base + '/api/tags', {
      signal: AbortSignal.any([signal, AbortSignal.timeout(700)]),
    })
    if (!res.ok) return null
    const { models } = await res.json()
    const name =
      process.env.OLLAMA_MODEL ||
      models.find(
        (m) =>
          !/(embed|bert|rerank|:cloud)/i.test(
            m.model + ' ' + m.details?.family,
          ),
      )?.model
    if (!name) return null
    return {
      name,
      ask: async (instruction, data, signal, format) => {
        const res = await fetch(base + '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(format === 'report' ? 180000 : 60000),
          ]),
          body: JSON.stringify({
            model: name,
            stream: false,
            think: false,
            format: formats[format] || 'json',
            options: {
              temperature: 0.2,
              num_ctx: 12288,
              num_predict: format === 'report' ? 4200 : 800,
            },
            messages: [
              { role: 'system', content: instruction },
              { role: 'user', content: JSON.stringify(data) },
            ],
          }),
        })
        if (!res.ok) throw new Error('本地模型响应失败')
        return JSON.parse((await res.json()).message.content)
      },
    }
  } catch {
    signal.throwIfAborted()
    return null
  }
}
