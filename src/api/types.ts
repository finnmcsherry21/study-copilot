export interface ChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface CompletionRequest {
  messages: readonly ChatMessage[]
}

export interface CompletionChunk {
  text: string
}

export interface HttpTransport {
  postJson(
    url: string,
    body: unknown,
    headers: Record<string, string>,
  ): Promise<unknown>
  postStream(
    url: string,
    body: unknown,
    headers: Record<string, string>,
  ): AsyncIterable<string>
}

export interface ModelProvider {
  readonly id: string
  complete(request: CompletionRequest): Promise<string>
  completeStream(request: CompletionRequest): AsyncIterable<CompletionChunk>
}

export interface ExplainErrorInput {
  step: string
  issue: string
}

export interface TutorInput {
  topic: string
}

export interface StudyCopilotModel {
  explainError(input: ExplainErrorInput): Promise<string>
  tutor(input: TutorInput): Promise<string>
}

export interface LiveProviderOptions {
  apiKey: string
  baseUrl: string
  model: string
  transport?: HttpTransport
}
