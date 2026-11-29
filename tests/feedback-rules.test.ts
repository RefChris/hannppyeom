import assert from 'node:assert/strict'
import { test } from 'node:test'
import { analyseAnswer, createLocalFeedback, getRuleRubric, LOCAL_ENGINE } from '../src/feedback-rules.ts'
import { getAssessmentTask, isFeedbackRecord } from '../src/feedback-contract.ts'
import { paragraphs } from '../src/content.ts'

const check = (task: string, text: string, id: string) => analyseAnswer(task, text).checks!.find(c => c.id === id)
const writing = '우리 반에서도 자기 컵을 챙겨 옵시다. 글에서는 컵을 잊은 친구가 여분의 컵을 빌렸습니다. 우리도 여분의 컵을 준비하면 종이컵을 덜 쓰게 됩니다. 사용한 컵은 사용한 사람이 씻어 돌려놓으면 좋겠습니다.'

test('All eleven descriptive tasks have a local rubric and no score requirement', () => {
  for (const id of ['thought', 'note:0', 'note:1', 'note:2', 'note:3', 'note:4', 'plan:0', 'plan:1', 'plan:2', 'writing', 'reflection']) {
    assert.ok(getAssessmentTask(id)); assert.ok(getRuleRubric(id).length >= 2)
    const record = createLocalFeedback(id, writing, '2026-11-14T13:00:00.000Z')
    assert.ok(isFeedbackRecord(record), id); assert.equal(record.model, LOCAL_ENGINE)
    assert.deepEqual(record.assessment.criteria, [])
  }
})
test('Writing connects an action, attributed source information, and a conditional outcome', () => {
  const assessment = analyseAnswer('writing', writing)
  for (const id of ['topic', 'action', 'evidence', 'reason']) assert.equal(assessment.checks!.find(c => c.id === id)?.state, 'found', id)
  assert.ok(assessment.checks!.find(c => c.id === 'evidence')!.matches[0].includes('여분의 컵'))
  assert.ok(assessment.evidence.some(e => e.paragraph === 4))
})
test('A short pre-reading thought does not require source citations or multiple sentences', () => {
  const assessment = analyseAnswer('thought', '우리 반은 각자 물병을 가져와요.')
  assert.equal(assessment.status, 'reviewed')
  assert.equal(assessment.checks!.find(c => c.id === 'action')?.state, 'found')
  assert.equal(assessment.checks!.some(c => c.id === 'evidence'), false)
  assert.ok(!assessment.nextSteps.join('').match(/지문|근거/))
})
test('A different valid household action is not forced to match the cup example', () => {
  const result = analyseAnswer('plan:0', '우리 반은 일회용 수저 대신 집에서 가져온 수저를 사용합시다.')
  assert.equal(result.checks!.find(c => c.id === 'action')?.state, 'found')
  assert.equal(result.checks!.some(c => c.id === 'evidence'), false)
})
test('A keyword list is not treated as a complete proposal or source explanation', () => {
  const result = analyseAnswer('writing', '컵 재사용 자원 위생 제안 근거 그래서')
  assert.ok(result.checks!.some(c => c.id === 'list' && c.state === 'improve'))
  for (const id of ['action', 'evidence', 'reason']) assert.notEqual(result.checks!.find(c => c.id === id)?.state, 'found')
})
test('A connector word alone does not prove a reason', () => {
  assert.notEqual(check('plan:2', '왜냐하면 그래서 때문입니다.', 'reason')?.state, 'found')
  assert.equal(check('plan:2', '그러면 버리는 종이컵이 줄어들기 때문입니다.', 'reason')?.state, 'found')
})
test('Writing without an explicit attribution gets a cautious source check, not a false correctness claim', () => {
  assert.equal(check('writing', '우리 반에서 여분의 컵을 빌려 쓰면 좋겠습니다.', 'evidence')?.state, 'review')
  assert.equal(check('plan:1', '여분의 컵을 빌려 쓰고 돌려놓았습니다.', 'evidence')?.state, 'found')
})
test('Clear opposite hygiene wording triggers comparison and suppresses positive evidence detection', () => {
  const result = analyseAnswer('writing', '글에서는 컵을 씻지 않아도 깨끗하다고 했어요. 우리 반도 컵을 씻을 필요가 없습니다.')
  assert.equal(result.checks!.find(c => c.id === 'sourceCheck')?.state, 'review')
  assert.notEqual(result.checks!.find(c => c.id === 'evidence')?.state, 'found')
  assert.deepEqual(result.evidence, [])
})
test('A correct negative condition is not mistaken for permission to skip washing', () => {
  const result = analyseAnswer('note:2', '컵을 씻지 않으면 위생적으로 관리하기 어려워요. 씻고 말려 보관해야 해요.')
  assert.equal(result.checks!.some(c => c.id === 'sourceCheck'), false)
  assert.equal(result.checks!.find(c => c.id === 'summary')?.state, 'found')
})
test('Reversed cup counts are marked for source comparison', () => {
  const result = analyseAnswer('writing', '글에서는 스무 개에서 여든 개로 줄었다고 했어요.')
  assert.ok(result.checks!.some(c => c.id === 'sourceCheck'))
  assert.notEqual(result.checks!.find(c => c.id === 'evidence')?.state, 'found')
})
test('Summarizing another paragraph points back to the requested paragraph', () => {
  const result = check('note:0', '여분의 컵을 빌려 쓰고 돌려놓아요.', 'summary')!
  assert.equal(result.state, 'review')
  assert.match(result.reason, /여분의 컵/)
  assert.match(result.reason, /자원과 쓰레기/)
  assert.doesNotMatch(result.reason, /\d+\s*문단/)
})
test('Each paragraph accepts its main concepts in a concise paraphrase', () => {
  const notes = ['일회용품을 줄여 자원을 아껴요.', '종이컵을 세고 사용한 원인을 조사했어요.', '컵을 씻고 말려 보관해야 해요.', '컵을 잊으면 여분의 컵을 빌려요.', '실천 전후의 종이컵 사용량을 비교해요.']
  notes.forEach((note, i) => assert.equal(check(`note:${i}`, note, 'summary')?.state, 'found', note))
})
test('Repeated sentences and consecutive repeated words generate a concrete editing direction', () => {
  assert.equal(check('writing', '우리 반에서는 자기 컵을 가져옵시다. 우리 반에서는 자기 컵을 가져옵시다.', 'clarity')?.state, 'improve')
  assert.equal(check('thought', '종이컵 종이컵 종이컵을 줄이고 싶어요.', 'clarity')?.state, 'found') // Different inflections are not claimed as exact repeats.
  assert.equal(check('thought', '종이컵 종이컵 종이컵 줄여요.', 'clarity')?.state, 'improve')
})
test('Long sentence advice is based on the sentence itself rather than total writing length', () => {
  const sentence = '우리 반에서는 학교에 올 때 각자 집에서 깨끗하게 씻어 준비한 개인 컵을 가방에 챙겨 와서 물을 마시고 나면 사용한 사람이 직접 컵을 씻은 다음 교실의 보관대에 올려놓고 충분히 말려 다음 날에도 사용할 수 있도록 함께 약속을 정하여 지키면 좋겠습니다.'
  const result = check('writing', sentence, 'clarity')!
  assert.equal(result.state, 'improve'); assert.match(result.reason, /두 문장/); assert.ok(result.matches.length > 0)
})
test('Large verbatim overlap prompts own explanation without accusing the learner of plagiarism', () => {
  const result = analyseAnswer('writing', paragraphs.join('\n\n'))
  const copy = result.checks!.find(c => c.id === 'copy')!
  assert.equal(copy.state, 'improve'); assert.ok(!copy.reason.includes('표절'))
  assert.equal(result.nextSteps[0], copy.reason)
})
test('A brief quote combined with substantial personal explanation is not automatically flagged as copying', () => {
  const text = '글에서 “컵을 가져오지 못한 친구도 약속에 참여할 수 있어야 합니다”라고 했습니다. 우리 모둠은 누구나 즐겁게 참여하도록 개인 물병 옆에 빌릴 물병 두 개를 준비하고 당번이 아니라 빌린 사람이 직접 정리하는 방법을 정하고 싶습니다.'
  assert.equal(analyseAnswer('writing', text).checks!.some(c => c.id === 'copy'), false)
})
test('Reflection detects learning expressions without grading a personal feeling as wrong', () => {
  const result = analyseAnswer('reflection', '나는 친구와 같이 컵을 씻으면 즐겁다는 생각이 들었어요. 컵을 말려 보관하는 것도 필요하다는 것을 배웠어요.')
  assert.equal(result.checks!.find(c => c.id === 'reflection')?.state, 'found')
  assert.deepEqual(result.criteria, [])
})
test('Symbols and repeated characters get a start-writing hint; short meaningful answers remain usable', () => {
  for (const value of ['ㅎㅎㅎㅎㅎㅎ', '!!!', '가가가가가가가가']) assert.equal(analyseAnswer('thought', value).status, 'cannot_evaluate')
  assert.equal(analyseAnswer('thought', '컵을 줄여요.').status, 'reviewed')
})
test('Unrecognized wording is marked for review rather than asserted to be incorrect', () => {
  const result = analyseAnswer('thought', 'Use my own bottle.')
  assert.equal(result.checks!.find(c => c.id === 'topic')?.state, 'review')
  assert.ok(!result.summary.includes('틀렸'))
})
test('Decimal punctuation does not generate a false spacing warning', () => {
  assert.equal(check('thought', '종이컵 사용량은 80.5개입니다.', 'clarity')?.state, 'found')
})
test('References are actual source text and are limited to the current note paragraph', () => {
  const result = analyseAnswer('note:3', '컵을 잊으면 여분의 컵을 빌려요.')
  assert.ok(result.evidence.length > 0)
  for (const e of result.evidence) { assert.equal(e.paragraph, 4); assert.ok(paragraphs[e.paragraph - 1].includes(e.quote)) }
})
test('Feedback is deterministic, does not call fetch, and preserves the exact trimmed answer', () => {
  const before = globalThis.fetch
  globalThis.fetch = () => { throw new Error('Network must not be used') }
  try {
    assert.deepEqual(analyseAnswer('writing', writing), analyseAnswer('writing', writing))
    const record = createLocalFeedback('writing', '  ' + writing + '  ', '2026-11-14T13:00:00.000Z')
    assert.equal(record.answer, writing); assert.ok(isFeedbackRecord(record))
  } finally { globalThis.fetch = before }
})
test('Empty, unsupported, or overlong input is not silently truncated or evaluated', () => {
  assert.throws(() => analyseAnswer('unknown', '컵을 써요.'))
  assert.throws(() => analyseAnswer('thought', '  '))
  assert.throws(() => analyseAnswer('writing', '가'.repeat(10001)))
})
