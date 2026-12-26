import { evaluateRegexMatches } from './regex-tester.logic'

interface RegexWorkerRequest {
  id: number
  pattern: string
  flags: string
  testText: string
  replacement?: string
}

self.onmessage = (ev: MessageEvent<RegexWorkerRequest>) => {
  const { id, pattern, flags, testText, replacement } = ev.data
  const result = evaluateRegexMatches(pattern, flags, testText, replacement)
  self.postMessage({ id, ...result })
}
