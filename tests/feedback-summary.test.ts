import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLocalFeedback } from '../src/feedback-rules.ts'
import { summarizeFeedback } from '../src/feedback-summary.ts'
test('Only up to two short actions are shown, without process explanations', () => {
  for (const answer of ['컵을 써요.', '컵 재사용 자원 위생 근거 그래서', '우리 반은 자기 컵을 가져옵시다.', '글에서는 컵을 씻지 않아도 깨끗하다고 했어요.']) {
    const result = summarizeFeedback(createLocalFeedback('writing', answer))
    assert.ok(result.length >= 1 && result.length <= 2)
    assert.ok(result.every(message => message.length <= 65))
    assert.ok(!result.join('').match(/기준표|정리했어요|표현을 찾|과정/))
  }
})
test('Overlapping topic and proposal guidance becomes one concrete suggestion', () => {
  assert.deepEqual(summarizeFeedback(createLocalFeedback('thought', '좋아요.')), ['일회용품을 줄일 방법을 한 문장으로 적어 보세요.'])
})
test('A missing reason yields a clear one-sentence action', () => {
  const result = summarizeFeedback(createLocalFeedback('writing', '우리 반은 자기 컵을 가져옵시다. 글에서는 여분의 컵을 빌렸어요.'))
  assert.ok(result.includes('그 방법이 왜 도움이 되는지 한 문장 덧붙여 보세요.'))
})
