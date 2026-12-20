import type {
  CompletionChunk,
  CompletionRequest,
  HttpTransport,
  LiveProviderOptions,
  ModelProvider,
  StudyCopilotModel,
} from './types'

const EXPLAIN_SYSTEM =
  'You explain one mistake on a student notebook page. Be brief. The checker already decided the step is wrong.'

const TUTOR_SYSTEM =
  'You tutor a STEM student. Write a short lesson they can place on the notebook page.'

export function createModel(provider: ModelProvider): StudyCopilotModel {
  return {
    async explainError({ step, issue }) {
      return provider.complete({
        messages: [
          { role: 'system', content: EXPLAIN_SYSTEM },
          { role: 'user', content: `Step: ${step}\nProblem: ${issue}` },
        ],
      })
    },
    async tutor({ topic }) {
      return provider.complete({
        messages: [
          { role: 'system', content: TUTOR_SYSTEM },
          { role: 'user', content: topic },
        ],
      })
    },
  }
}

export function createStubProvider(): ModelProvider {
  const complete = async (request: CompletionRequest) => {
    const last = request.messages.at(-1)?.content ?? ''
    return `Stub tutor (no API key used): ${last}`
  }

  return {
    id: 'stub',
    complete,
    async *completeStream(request: CompletionRequest): AsyncIterable<CompletionChunk> {
      yield { text: await complete(request) }
    },
  }
}

export function createOpenAiCompatibleProvider(
  options: LiveProviderOptions,
): ModelProvider {
  const apiKey = options.apiKey.trim()
  if (apiKey.length === 0) {
    throw new Error(
      'A live model provider needs STUDY_COPILOT_API_KEY in the environment. Never commit that key.',
    )
  }

  const transport: HttpTransport = options.transport ?? {
    postJson: fetchJsonTransport,
    postStream: fetchStreamTransport,
  }
  const url = `${options.baseUrl.replace(/\/$/, '')}/chat/completions`
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
  }

  const complete = async (request: CompletionRequest) => {
    const payload = await transport.postJson(
      url,
      {
        model: options.model,
        messages: request.messages,
        stream: false,
      },
      headers,
    )
    return readCompletionText(payload)
  }

  return {
    id: 'openai-compatible',
    complete,
    async *completeStream(request: CompletionRequest): AsyncIterable<CompletionChunk> {
      const stream = transport.postStream(
        url,
        {
          model: options.model,
          messages: request.messages,
          stream: true,
        },
        headers,
      )
      let yielded = false
      for await (const text of readCompletionStream(stream)) {
        yielded = true
        yield { text }
      }
      if (!yielded) {
        throw new Error('The model API returned an empty explanation.')
      }
    },
  }
}

export async function fetchJsonTransport(
  url: string,
  body: unknown,
  headers: Record<string, string>,
): Promise<unknown> {
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`The model API returned status ${response.status}.`)
  }
  return response.json() as Promise<unknown>
}

export async function* fetchStreamTransport(
  url: string,
  body: unknown,
  headers: Record<string, string>,
): AsyncIterable<string> {
  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`The model API returned status ${response.status}.`)
  }
  if (!response.body) {
    throw new Error('The model API returned an empty stream.')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) yield decoder.decode(value, { stream: true })
    }
    const tail = decoder.decode()
    if (tail.length > 0) yield tail
  } finally {
    reader.releaseLock()
  }
}

function readCompletionText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') {
    throw new Error('The model API returned an unexpected response.')
  }
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) {
    throw new Error('The model API returned no choices.')
  }
  const first: unknown = choices[0]
  if (!first || typeof first !== 'object') {
    throw new Error('The model API returned an unexpected response.')
  }
  const message = (first as { message?: unknown }).message
  if (!message || typeof message !== 'object') {
    throw new Error('The model API returned an unexpected response.')
  }
  const content = (message as { content?: unknown }).content
  if (typeof content !== 'string' || content.length === 0) {
    throw new Error('The model API returned an empty explanation.')
  }
  return content
}

async function* readCompletionStream(
  chunks: AsyncIterable<string>,
): AsyncIterable<string> {
  for await (const data of readSseData(chunks)) {
    if (data === '[DONE]') return
    const text = readDeltaText(data)
    if (text.length > 0) yield text
  }
}

async function* readSseData(chunks: AsyncIterable<string>): AsyncIterable<string> {
  let buffer = ''
  let dataLines: string[] = []

  const takeLine = function* (line: string): Generator<string> {
    if (line.length === 0) {
      if (dataLines.length === 0) return
      const data = dataLines.join('\n')
      dataLines = []
      yield data
      return
    }
    if (line.startsWith(':')) return
    if (!line.startsWith('data:')) return
    const value = line.slice(5)
    dataLines.push(value.startsWith(' ') ? value.slice(1) : value)
  }

  for await (const chunk of chunks) {
    buffer += chunk
    while (true) {
      const lineBreak = nextLineBreak(buffer, false)
      if (!lineBreak) break
      const line = buffer.slice(0, lineBreak.index)
      buffer = buffer.slice(lineBreak.index + lineBreak.size)
      yield* takeLine(line)
    }
  }

  if (buffer.length > 0) {
    const lineBreak = nextLineBreak(buffer, true)
    if (lineBreak && lineBreak.index + lineBreak.size === buffer.length) {
      yield* takeLine(buffer.slice(0, lineBreak.index))
    } else {
      yield* takeLine(buffer)
    }
  }
  if (dataLines.length > 0) yield dataLines.join('\n')
}

function nextLineBreak(
  buffer: string,
  endOfStream: boolean,
): { index: number; size: number } | null {
  for (let index = 0; index < buffer.length; index += 1) {
    const character = buffer[index]
    if (character === '\n') return { index, size: 1 }
    if (character !== '\r') continue
    if (index + 1 === buffer.length) {
      return endOfStream ? { index, size: 1 } : null
    }
    return { index, size: buffer[index + 1] === '\n' ? 2 : 1 }
  }
  return null
}

function readDeltaText(data: string): string {
  let payload: unknown
  try {
    payload = JSON.parse(data) as unknown
  } catch {
    throw new Error('The model API returned an unexpected stream chunk.')
  }
  if (!payload || typeof payload !== 'object') {
    throw new Error('The model API returned an unexpected stream chunk.')
  }
  const error = (payload as { error?: unknown }).error
  if (error) {
    const message =
      typeof error === 'object' &&
      error !== null &&
      typeof (error as { message?: unknown }).message === 'string'
        ? (error as { message: string }).message
        : 'The model API returned a stream error.'
    throw new Error(message)
  }
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) return ''
  const first: unknown = choices[0]
  if (!first || typeof first !== 'object') return ''
  const delta = (first as { delta?: unknown }).delta
  if (delta && typeof delta === 'object') {
    const content = (delta as { content?: unknown }).content
    return typeof content === 'string' ? content : ''
  }
  const message = (first as { message?: unknown }).message
  if (message && typeof message === 'object') {
    const content = (message as { content?: unknown }).content
    return typeof content === 'string' ? content : ''
  }
  return ''
}
