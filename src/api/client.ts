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
  }
  const url = `${options.baseUrl.replace(/\/$/, '')}/chat/completions`

  const complete = async (request: CompletionRequest) => {
    const payload = await transport.postJson(
      url,
      {
        model: options.model,
        messages: request.messages,
        stream: false,
      },
      {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    )
    return readCompletionText(payload)
  }

  return {
    id: 'openai-compatible',
    complete,
    async *completeStream(request: CompletionRequest): AsyncIterable<CompletionChunk> {
      yield { text: await complete(request) }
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
