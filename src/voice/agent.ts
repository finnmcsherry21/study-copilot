import type { VoiceAgent } from './types'

export function createVoiceAgent(): VoiceAgent {
  let listening = false
  const spoken: string[] = []
  const handlers = new Set<(text: string) => void>()

  return {
    get listening() {
      return listening
    },
    get spoken() {
      return [...spoken]
    },
    startListening() {
      listening = true
    },
    stopListening() {
      listening = false
    },
    speak(text: string) {
      spoken.push(text)
    },
    receiveUtterance(text: string) {
      for (const handler of handlers) {
        handler(text)
      }
    },
    onUtterance(handler) {
      handlers.add(handler)
      return () => {
        handlers.delete(handler)
      }
    },
  }
}
