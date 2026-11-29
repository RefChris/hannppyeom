import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createLocalFeedback } from '../src/feedback-rules.ts'
import { proposalHighlight, summarizeFeedback } from '../src/feedback-summary.ts'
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
test('A recycling intention gets one concrete prompt about what and where to collect', () => {
  const record = createLocalFeedback('plan:0', '저는 재활용을 해볼래요')
  assert.equal(proposalHighlight(record), '재활용에 대한 생각을 적었어요.')
  assert.deepEqual(summarizeFeedback(record), ['어떤 물건을 어디에 모을지 한 가지 적어 보세요.'])
})
test('Specific sorting and reuse are recognized as actions', () => {
  for (const answer of ['교실에서 페트병을 재활용함에 넣어요.', '종이와 플라스틱을 따로 모아요.', '학교에 텀블러를 챙겨 가요.']) {
    const record = createLocalFeedback('plan:0', answer)
    assert.equal(proposalHighlight(record), '어떤 물건에 어떤 행동을 할지 함께 적었어요.', answer)
    assert.equal(record.assessment.checks?.find(check => check.id === 'action')?.state, 'found', answer)
  }
})
test('A reduction goal asks for an alternative before asking about time or place', () => {
  const record = createLocalFeedback('plan:0', '우리 반에서 종이컵 사용을 줄일래요.')
  assert.deepEqual(summarizeFeedback(record), ['덜 쓰고 싶은 물건 하나를 골라 대신 무엇을 쓸지 적어 보세요.'])
})
