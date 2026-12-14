import { describe, expect, it } from 'vitest'
import {
  createModel,
  createOpenAiCompatibleProvider,
  createStubProvider,
  providerFromEnv,
} from '../../src/api'

describe('model client', () => {
  it('explains with the stub provider and no API key', async () => {
    const model = createModel(createStubProvider())
    const text = await model.explainError({ step: '2x = -2', issue: 'sign' })
    expect(text).toContain('Stub tutor (no API key used)')
    expect(text).toContain('2x = -2')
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
})
