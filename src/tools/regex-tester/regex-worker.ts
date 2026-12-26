import { evaluateRegexMatches } from './regex-tester.logic'

interface RegexWorkerRequest {
  id: number
  pattern: string
  flags: string
  testText: string
}

self.onmessage = (ev: MessageEvent<RegexWorkerRequest>) => {
  const { id, pattern, flags, testText } = ev.data
  const result = evaluateRegexMatches(pattern, flags, testText)
  self.postMessage({ id, ...result })
}
