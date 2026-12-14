export interface VoiceAgent {
  readonly listening: boolean
  readonly spoken: readonly string[]
  startListening(): void
  stopListening(): void
  speak(text: string): void
  /** Feed one recognized phrase. The browser adapter will call this later. */
  receiveUtterance(text: string): void
  onUtterance(handler: (text: string) => void): () => void
}
