import { describe, expect, it } from 'vitest'
import { createVoiceAgent } from '../../src/voice'

describe('voice agent', () => {
  it('records speech and delivers one utterance to subscribers', () => {
    const voice = createVoiceAgent()
    expect(voice.listening).toBe(false)

    voice.startListening()
    expect(voice.listening).toBe(true)

    const heard: string[] = []
    const stop = voice.onUtterance((text) => {
      heard.push(text)
    })
    voice.receiveUtterance("hey, what's my next step?")
    stop()
    voice.receiveUtterance('ignored after unsubscribe')

    expect(heard).toEqual(["hey, what's my next step?"])
    voice.speak('Add 6 to both sides.')
    expect(voice.spoken).toEqual(['Add 6 to both sides.'])

    voice.stopListening()
    expect(voice.listening).toBe(false)
  })
})
