import assert from 'node:assert/strict'
import { test } from 'node:test'
import { latestFeedback } from '../src/feedback-contract.ts'
import { createLocalFeedback } from '../src/feedback-rules.ts'
import { feedbackExcerpts, feedbackReady, proposalHighlight, summarizeFeedback } from '../src/feedback-summary.ts'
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
  assert.equal(proposalHighlight(record), '재활용에 대한 생각을 적으셨습니다.')
  assert.deepEqual(summarizeFeedback(record), ['어떤 물건을 어디에 모을지 한 가지 적어 보세요.'])
})
test('Specific sorting and reuse are recognized as actions', () => {
  for (const answer of ['교실에서 페트병을 재활용함에 넣어요.', '종이와 플라스틱을 따로 모아요.', '학교에 텀블러를 챙겨 가요.']) {
    const record = createLocalFeedback('plan:0', answer)
    assert.equal(proposalHighlight(record), '어떤 물건에 어떤 행동을 할지 함께 적으셨습니다.', answer)
    assert.equal(record.assessment.checks?.find(check => check.id === 'action')?.state, 'found', answer)
  }
})
test('A reduction goal asks for an alternative before asking about time or place', () => {
  const record = createLocalFeedback('plan:0', '우리 반에서 종이컵 사용을 줄일래요.')
  assert.deepEqual(summarizeFeedback(record), ['덜 쓰고 싶은 물건 하나를 골라 대신 무엇을 쓸지 적어 보세요.'])
})
test('Only feedback that meets all of its checks is ready to advance', () => {
  assert.equal(feedbackReady(createLocalFeedback('plan:0', '교실에서 페트병을 재활용함에 넣어요.')), true)
  assert.equal(feedbackReady(createLocalFeedback('plan:0', '저는 재활용을 해볼래요')), false)
  assert.equal(feedbackReady(createLocalFeedback('plan:0', '교실에서는 컵을 씻을 필요가 없어요.')), false)
})
test('The newest review is shown after retrying, including with older submitted writing records', () => {
  const first = createLocalFeedback('writing', '첫 번째 초안입니다.', '2026-11-28T08:00:00.000Z')
  const later = createLocalFeedback('writing', '수정한 초안입니다.', '2026-11-28T08:05:00.000Z')
  const plan = createLocalFeedback('plan:0', '교실에서 텀블러를 써요.', '2026-11-28T08:10:00.000Z')
  const records = { writing: [later], 'submission:legacy': [first], 'plan:0': [plan] }
  assert.equal(latestFeedback(records, 'writing'), later)
  assert.equal(latestFeedback({ 'submission:legacy': [first] }, 'writing'), first)
  assert.equal(latestFeedback(records, 'plan:0'), plan)
  assert.equal(latestFeedback(records, 'plan:1'), undefined)
})
test('The second prompt accepts a benefit that supports the first proposal', () => {
  const record = createLocalFeedback('plan:1', '재활용 박스를 만들면친구들이 재활용을 더 할수 있어요!', undefined, '저는 재활용을 해볼래요')
  assert.equal(feedbackReady(record), true)
  assert.equal(proposalHighlight(record), '제안하신 방법이 어떤 변화를 가져오는지 설명하셨습니다.')
  assert.equal(record.proposal, '저는 재활용을 해볼래요')
})
test('The second prompt distinguishes a different proposal and accepts a related source fact', () => {
  const fact = '여분의 컵을 빌려 쓰고 돌려놓았습니다.'
  const unmatched = createLocalFeedback('plan:1', fact, undefined, '교실에 재활용 박스를 만들래요.')
  assert.equal(feedbackReady(unmatched), false)
  assert.match(summarizeFeedback(unmatched)[0], /첫 번째 칸/)
  const matched = createLocalFeedback('plan:1', fact, undefined, '교실에 여분의 다회용 컵을 준비해요.')
  assert.equal(feedbackReady(matched), true)
  assert.match(proposalHighlight(matched) ?? '', /지문 속 내용/)
})
test('A campaign proposal receives a campaign-specific next step and recognizes a revised message', () => {
  const original = createLocalFeedback('plan:0', '친구들과 캠페인을 해볼래요!')
  assert.equal(proposalHighlight(original), '캠페인으로 친구들의 참여를 이끌자는 제안입니다.')
  assert.deepEqual(summarizeFeedback(original), ['캠페인에서 친구들에게 어떤 일회용품을 줄이자고 할지 한 가지 정해 보세요.'])
  assert.equal(feedbackReady(original), false)

  const revised = createLocalFeedback('plan:0', '친구들과 종이컵을 덜 쓰자는 캠페인을 해볼래요!')
  assert.equal(feedbackReady(revised), true)
  assert.equal(latestFeedback({ 'plan:0': [original, revised] }, 'plan:0'), revised)
})
test('A campaign benefit can refer to the campaign using its poster and intended effect', () => {
  const record = createLocalFeedback('plan:1', '포스터를 붙이면 친구들이 종이컵을 덜 쓰게 돼요.', undefined, '친구들과 캠페인을 할래요.')
  assert.equal(feedbackReady(record), true)
})
test('Feedback links a proposal and its message across sentences and quotes the parts it used', () => {
  const plans = [
    ['친구들과 캠페인을 열래요.', '종이컵을 덜 쓰자고 친구들에게 알리겠습니다.'],
    ['교실에 안내문을 붙일래요.', '손수건을 쓰자는 내용을 적어서 친구들에게 전하겠습니다.'],
  ]
  for (const [method, message] of plans) {
    assert.equal(feedbackReady(createLocalFeedback('plan:0', method)), false)
    const review = createLocalFeedback('plan:0', `${method} ${message}`)
    assert.equal(feedbackReady(review), true, review.answer)
    assert.deepEqual(feedbackExcerpts(review), [method.slice(0, -1), message.slice(0, -1)])
  }
})
test('The surrounding method determines whether the same result supports the earlier proposal', () => {
  const proposal = '친구들과 교실에 안내문을 붙여요.'
  const benefit = '그러면 일회용품 쓰레기가 줄어들어요.'
  for (const method of ['포스터로 친구들에게 알릴래요.', '교실에 캠페인 안내문을 붙일래요.']) {
    const review = createLocalFeedback('plan:1', `${method} ${benefit}`, undefined, proposal)
    assert.equal(feedbackReady(review), true, review.answer)
    assert.deepEqual(feedbackExcerpts(review), [method.slice(0, -1), benefit.slice(0, -1)])
  }
  const different = createLocalFeedback('plan:1', `텀블러를 챙겨요. ${benefit}`, undefined, proposal)
  assert.equal(feedbackReady(different), false)
  assert.match(summarizeFeedback(different)[0], /첫 번째 칸/)
})
