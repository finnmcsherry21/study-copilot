import { createOpenAiCompatibleProvider, createStubProvider } from './client'
import type { ModelProvider } from './types'

export function providerFromEnv(
  env: Record<string, string | undefined> = process.env,
): ModelProvider {
  const which = (env.STUDY_COPILOT_PROVIDER ?? 'stub').trim()
  if (which.length === 0 || which === 'stub') {
    return createStubProvider()
  }
  if (which === 'openai-compatible') {
    const apiKey = env.STUDY_COPILOT_API_KEY?.trim() ?? ''
    if (apiKey.length === 0) {
      throw new Error(
        'STUDY_COPILOT_API_KEY is missing. Set it in the environment. Never commit it.',
      )
    }
    const baseUrl = env.STUDY_COPILOT_BASE_URL?.trim() || 'https://api.openai.com/v1'
    const model = env.STUDY_COPILOT_MODEL?.trim() || 'gpt-4o'
    return createOpenAiCompatibleProvider({ apiKey, baseUrl, model })
  }
  throw new Error(
    `Unknown STUDY_COPILOT_PROVIDER "${which}". Use "stub" or "openai-compatible".`,
  )
}
