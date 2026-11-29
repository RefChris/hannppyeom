import type { FeedbackRecord, RuleCheck } from './feedback-contract.ts'

export function feedbackReady(record: FeedbackRecord): boolean {
  const checks = record.assessment.checks ?? []
  return record.assessment.status === 'reviewed' && checks.length > 0 && checks.every(check => check.state === 'found')
}

function shortAdvice(check: RuleCheck, taskId: string): string {
  switch (check.id) {
    case 'start': case 'list': return '떠오른 낱말을 한 문장으로 이어 보세요.'
    case 'topic': return '일회용품을 줄일 방법을 한 가지 적어 보세요.'
    case 'action': return check.question
    case 'concrete': return '언제 할지, 어디에서 할지 한 가지 덧붙여 보세요.'
    case 'evidence': return taskId === 'plan:1' ? check.question : check.reason.includes('출처') ? '글에서 찾은 내용은 ‘글에서는’으로 시작해 보세요.' : '내 생각을 뒷받침할 내용을 지문에서 하나 찾아 넣어 보세요.'
    case 'reason': return '그 방법이 왜 도움이 되는지 한 문장 덧붙여 보세요.'
    case 'summary': return '메모할 부분을 다시 읽고 중요한 내용만 한 문장으로 적어 보세요.'
    case 'reflection': return '새롭게 알게 된 점을 한 가지 적어 보세요.'
    case 'reflectionDetail': return '앞으로 해 보고 싶은 일을 덧붙여 보세요.'
    case 'copy': return '지문을 옮겨 쓴 부분을 내 말로 바꿔 보세요.'
    case 'sourceCheck': return /씻|위생/.test(check.matches.join(' ')) ? '글에서 컵을 씻고 보관하는 약속을 확인해 보세요.' : /여든|스무|80|20/.test(check.matches.join(' ')) ? '글에서 종이컵 수가 어떻게 달라졌는지 확인해 보세요.' : '글에서 일회용품을 줄이는 까닭을 확인해 보세요.'
    case 'clarity': return /반복/.test(check.reason) ? '반복한 말은 한 번만 남겨 보세요.' : /두 문장/.test(check.reason) ? '긴 문장을 두 문장으로 나눠 보세요.' : /사이/.test(check.reason) ? '문장 사이를 한 칸 띄워 보세요.' : '낱말을 이어 완성된 문장으로 적어 보세요.'
    default: return '내 생각과 이유가 잘 드러나는지 다시 읽어 보세요.'
  }
}
export function proposalHighlight(record: FeedbackRecord): string | undefined {
  const checks = record.assessment.checks ?? []
  if (checks.some(check => ['sourceCheck', 'start', 'list'].includes(check.id))) return
  if (record.taskId === 'plan:1') return checks.find(check => check.id === 'evidence' && check.state === 'found')?.reason
  const action = checks.find(check => check.id === 'action')
  if (!action) return
  if (action.state === 'found') return action.reason
  const approach = checks.find(check => check.id === 'proposalApproach')
  if (approach) return approach.reason
  return checks.find(check => check.id === 'topic' && check.state === 'found')?.reason
}

export function feedbackExcerpts(record: FeedbackRecord): string[] {
  const checks = record.assessment.checks ?? []
  const order = record.taskId === 'plan:1' ? ['sourceCheck', 'evidence', 'topic'] : ['sourceCheck', 'reason', 'action', 'proposalApproach', 'summary', 'reflectionDetail', 'topic']
  for (const id of order) {
    const excerpts = checks.find(check => check.id === id)?.matches.filter(part => record.answer.includes(part.replace(/…$/, '')))
    if (excerpts?.length) return [...new Set(excerpts)]
  }
  return []
}
export function summarizeFeedback(record: FeedbackRecord): string[] {
  const { checks, nextSteps } = record.assessment
  if (!checks?.length) return nextSteps.slice(0, 2)
  const issues = checks.filter(check => check.state !== 'found')
  const starting = issues.find(check => ['start', 'list'].includes(check.id))
  if (starting) return [shortAdvice(starting, record.taskId)]
  const approach = checks.some(check => check.id === 'proposalApproach')
  if (!approach && issues.some(check => check.id === 'action') && issues.some(check => check.id === 'topic')) return ['일회용품을 줄일 방법을 한 문장으로 적어 보세요.']
  const priority = ['sourceCheck', 'copy', 'summary', 'action', 'evidence', 'reason', 'topic', 'reflection', 'reflectionDetail', 'concrete', 'clarity']
  const actionMissing = issues.some(check => check.id === 'action')
  const supportMissing = record.taskId === 'plan:1' && issues.some(check => check.id === 'evidence')
  const messages = issues.filter(check => (!actionMissing || check.id !== 'concrete') && (!(supportMissing || approach) || check.id !== 'topic'))
    .sort((a, b) => priority.indexOf(a.id) - priority.indexOf(b.id)).map(check => shortAdvice(check, record.taskId))
  const brief = [...new Set(messages)].slice(0, 2)
  return brief.length ? brief : ['내용이 자연스럽게 이어지는지 한 번 더 읽어 보세요.']
}
