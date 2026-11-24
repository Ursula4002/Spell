import env from '#start/env'

type MerriamWebsterEntry = {
  meta?: {
    id?: string
  }
  fl?: string
  shortdef?: string[]
  dros?: MerriamWebsterRunOn[]
  hwi?: {
    hw?: string
    prs?: Array<{ ipa?: string }>
  }
}

type MerriamWebsterRunOn = {
  drp?: string
  gram?: string
  prs?: Array<{ ipa?: string }>
  def?: Array<{ sseq?: unknown[] }>
}

export type LearnerDictionaryLookup = {
  status: 'ready' | 'not_configured' | 'not_found' | 'unavailable'
  definitions: string[]
  partOfSpeech: string | null
  pronunciations: string[]
}

function normalizeHeadword(value: string) {
  return value
    .normalize('NFKD')
    .replace(/\p{Diacritic}/gu, '')
    .toLocaleLowerCase('en-US')
    .replace(/:\d+$/, '')
    .replace(/[^a-z0-9]/g, '')
}

function matchesHeadword(first: string, second: string) {
  const normalizeVariables = (value: string) =>
    normalizeHeadword(value.replace(/\bsth\b/gi, 'something').replace(/\bsb\b/gi, 'somebody'))

  const normalizedFirst = normalizeVariables(first)
  const normalizedSecond = normalizeVariables(second)
  if (normalizedFirst === normalizedSecond) return true

  const withoutPlaceholder = (value: string) => value.replace(/(?:something|somebody)$/, '')
  const firstHasPlaceholder = /(?:something|somebody)$/.test(normalizedFirst)
  const secondHasPlaceholder = /(?:something|somebody)$/.test(normalizedSecond)
  return (
    firstHasPlaceholder !== secondHasPlaceholder &&
    withoutPlaceholder(normalizedFirst) === withoutPlaceholder(normalizedSecond)
  )
}

function cleanDefinition(value: string) {
  return value
    .replace(/\{bc\}/g, '')
    .replace(/\{(?:d_link|sx|dxt)\|([^|}]+)\|([^}]*)\}/g, (_match, target, display) =>
      display || target
    )
    .replace(/\{[^}]+\}/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function extractRunOnDefinitions(sections: Array<{ sseq?: unknown[] }> = []) {
  const definitions: string[] = []

  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      if (value[0] === 'sense' && typeof value[1] === 'object' && value[1] !== null) {
        const sense = value[1] as { dt?: unknown[] }
        const firstText = sense.dt?.find(
          (item): item is [string, string] =>
            Array.isArray(item) && item[0] === 'text' && typeof item[1] === 'string'
        )
        if (firstText) {
          const definition = cleanDefinition(firstText[1])
          if (definition && !definitions.includes(definition)) definitions.push(definition)
        }
      }

      value.forEach(visit)
      return
    }

    if (typeof value === 'object' && value !== null) {
      Object.values(value).forEach(visit)
    }
  }

  sections.forEach((section) => visit(section.sseq))
  return definitions.slice(0, 3)
}

export async function lookupLearnerDictionary(term: string): Promise<LearnerDictionaryLookup> {
  const apiKey = env.get('MERRIAM_WEBSTER_LEARNERS_API_KEY')
  const emptyResult = {
    definitions: [],
    partOfSpeech: null,
    pronunciations: [],
  }

  if (!apiKey) return { ...emptyResult, status: 'not_configured' }

  const url = new URL(
    `https://www.dictionaryapi.com/api/v3/references/learners/json/${encodeURIComponent(term)}`
  )
  url.searchParams.set('key', apiKey)

  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) })
    if (!response.ok) return { ...emptyResult, status: 'unavailable' }

    const payload: unknown = await response.json()
    if (!Array.isArray(payload)) return { ...emptyResult, status: 'not_found' }

    const entries = payload.filter(
      (candidate): candidate is MerriamWebsterEntry =>
        typeof candidate === 'object' && candidate !== null && 'shortdef' in candidate
    )
    const entry = entries.find((candidate) => {
      const exactHeadwords = [candidate.meta?.id, candidate.hwi?.hw]
      return exactHeadwords.some((headword) => headword && matchesHeadword(term, headword))
    })

    if (entry?.shortdef?.length) {
      return {
        status: 'ready',
        definitions: entry.shortdef.slice(0, 3),
        partOfSpeech: entry.fl || null,
        pronunciations: (entry.hwi?.prs || [])
          .map((pronunciation) => pronunciation.ipa)
          .filter((pronunciation): pronunciation is string => Boolean(pronunciation)),
      }
    }

    const matchingRunOn = entries
      .flatMap((candidate) => candidate.dros || [])
      .find((runOn) => runOn.drp && matchesHeadword(term, runOn.drp))
    const runOnDefinitions = matchingRunOn ? extractRunOnDefinitions(matchingRunOn.def) : []
    if (!matchingRunOn || !runOnDefinitions.length) return { ...emptyResult, status: 'not_found' }

    return {
      status: 'ready',
      definitions: runOnDefinitions,
      partOfSpeech: matchingRunOn.gram || null,
      pronunciations: (matchingRunOn.prs || [])
        .map((pronunciation) => pronunciation.ipa)
        .filter((pronunciation): pronunciation is string => Boolean(pronunciation)),
    }
  } catch {
    return { ...emptyResult, status: 'unavailable' }
  }
}
