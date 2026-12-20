import { describe, expect, it } from 'vitest'
import {
  createModel,
  createOpenAiCompatibleProvider,
  createStubProvider,
  providerFromEnv,
} from '../../src/api'
import type { HttpTransport } from '../../src/api'

function unusedStream(): AsyncIterable<string> {
  return {
    [Symbol.asyncIterator]() {
      return {
        async next() {
          throw new Error('postStream should not run in this test.')
        },
      }
    },
  }
}

async function collectChunks(
  stream: AsyncIterable<{ text: string }>,
): Promise<string[]> {
  const chunks: string[] = []
  for await (const chunk of stream) chunks.push(chunk.text)
  return chunks
}

function sseEvent(content: string): string {
  return `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`
}

describe('model client', () => {
  it('explains with the stub provider and no API key', async () => {
    const model = createModel(createStubProvider())
    const text = await model.explainError({ step: '2x = -2', issue: 'sign' })
    expect(text).toContain('Stub tutor (no API key used)')
    expect(text).toContain('2x = -2')
  })

  it('streams the stub reply with no key and no network', async () => {
    const chunks = await collectChunks(
      createStubProvider().completeStream({
        messages: [{ role: 'user', content: 'What next?' }],
      }),
    )
    expect(chunks).toEqual(['Stub tutor (no API key used): What next?'])
  })

  it('uses the stub when no provider is configured', () => {
    expect(providerFromEnv({}).id).toBe('stub')
  })

  it('refuses a live provider when the key is missing', () => {
    expect(() =>
      providerFromEnv({ STUDY_COPILOT_PROVIDER: 'openai-compatible' }),
    ).toThrow(/STUDY_COPILOT_API_KEY/)
  })

  it('sends the key only as a header through the injected transport', async () => {
    let seenAuthorization = ''
    let seenUrl = ''
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport: {
        async postJson(url, _body, headers) {
          seenUrl = url
          seenAuthorization = headers.Authorization ?? ''
          return { choices: [{ message: { content: 'The sign flipped.' } }] }
        },
        postStream: unusedStream,
      },
    })

    const text = await createModel(provider).explainError({
      step: '2x = -2',
      issue: 'not equivalent',
    })

    expect(text).toBe('The sign flipped.')
    expect(seenUrl).toBe('https://example.test/v1/chat/completions')
    expect(seenAuthorization).toBe('Bearer test-key')
  })

  it('yields live stream chunks from the injected transport', async () => {
    let seenStream = false
    let seenAuthorization = ''
    const transport: HttpTransport = {
      async postJson() {
        throw new Error('completeStream should not call postJson.')
      },
      async *postStream(_url, body, headers) {
        seenStream = (body as { stream?: unknown }).stream === true
        seenAuthorization = headers.Authorization ?? ''
        yield sseEvent('The ')
        yield sseEvent('sign ')
        yield sseEvent('flipped.')
        yield 'data: [DONE]\n\n'
      },
    }
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport,
    })

    const chunks = await collectChunks(
      provider.completeStream({
        messages: [{ role: 'user', content: 'Explain the sign.' }],
      }),
    )

    expect(chunks).toEqual(['The ', 'sign ', 'flipped.'])
    expect(seenStream).toBe(true)
    expect(seenAuthorization).toBe('Bearer test-key')
  })

  it('rebuilds a stream event split across transport chunks', async () => {
    const event = sseEvent('Hello')
    const splitAt = event.indexOf('Hel') + 2
    const transport: HttpTransport = {
      async postJson() {
        throw new Error('completeStream should not call postJson.')
      },
      async *postStream() {
        yield event.slice(0, splitAt)
        yield event.slice(splitAt)
        yield 'data: [DONE]\n\n'
      },
    }
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport,
    })

    const chunks = await collectChunks(
      provider.completeStream({
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    )

    expect(chunks).toEqual(['Hello'])
  })

  it('stops at the done event and ignores later bytes', async () => {
    const transport: HttpTransport = {
      async postJson() {
        throw new Error('completeStream should not call postJson.')
      },
      async *postStream() {
        yield sseEvent('First')
        yield 'data: [DONE]\n\n'
        yield sseEvent('ignored')
      },
    }
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport,
    })

    const chunks = await collectChunks(
      provider.completeStream({
        messages: [{ role: 'user', content: 'Hi' }],
      }),
    )

    expect(chunks).toEqual(['First'])
  })

  it('throws when the stream reports an error event', async () => {
    const transport: HttpTransport = {
      async postJson() {
        throw new Error('completeStream should not call postJson.')
      },
      async *postStream() {
        yield 'data: {"error":{"message":"rate limited"}}\n\n'
      },
    }
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport,
    })

    await expect(
      collectChunks(
        provider.completeStream({
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      ),
    ).rejects.toThrow(/rate limited/)
  })

  it('throws when the stream ends with no text', async () => {
    const transport: HttpTransport = {
      async postJson() {
        throw new Error('completeStream should not call postJson.')
      },
      async *postStream() {
        yield 'data: [DONE]\n\n'
      },
    }
    const provider = createOpenAiCompatibleProvider({
      apiKey: 'test-key',
      baseUrl: 'https://example.test/v1',
      model: 'stub-model',
      transport,
    })

    await expect(
      collectChunks(
        provider.completeStream({
          messages: [{ role: 'user', content: 'Hi' }],
        }),
      ),
    ).rejects.toThrow(/empty explanation/)
  })
})
