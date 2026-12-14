export interface CheckToggles {
  algebra: boolean
  units: boolean
}

export type FeedbackMode = 'voice' | 'silent'

export type AnnotationStyle = 'text' | 'drawn' | 'both'

export interface CopilotSettings {
  checks: CheckToggles
  feedbackMode: FeedbackMode
  annotationStyle: AnnotationStyle
}

export interface SettingsPatch {
  checks?: Partial<CheckToggles>
  feedbackMode?: FeedbackMode
  annotationStyle?: AnnotationStyle
}
