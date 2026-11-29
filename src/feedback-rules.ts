import { CONTENT_VERSION, MAX_ANSWER_LENGTH, RUBRIC_VERSION, getAssessmentTask } from './feedback-contract.ts'
import type { Assessment, FeedbackRecord, RuleCheck } from './feedback-contract.ts'
import { paragraphs } from './content.ts'

export const LOCAL_ENGINE = 'local-rules-v1'
export type RubricRow = { id: string; title: string; lookFor: string; question: string }
const rows: Record<string, RubricRow> = {
  topic: { id: 'topic', title: '물음과의 연결', lookFor: '일회용품 줄이기와 관련된 대상이나 행동이 있는지 살펴봐요.', question: '일회용품을 덜 쓰는 일과 내 생각은 어떻게 이어지나요?' },
  action: { id: 'action', title: '나의 실천 방법', lookFor: '무엇을 어떻게 바꿀지, 행동으로 할 수 있는 제안이 있는지 찾아요.', question: '우리 반에서 실제로 해 볼 행동 하나는 무엇인가요?' },
  concrete: { id: 'concrete', title: '방법의 구체성', lookFor: '실천할 사람·때·장소·순서 중 하나가 행동과 함께 드러나는지 찾아요.', question: '누가, 언제, 어디에서 이 일을 하면 좋을까요?' },
  evidence: { id: 'evidence', title: '지문 속 근거', lookFor: '지문의 핵심 정보와 연결되는 표현을 찾아요. 글쓰기에서는 출처를 밝힌 표현도 확인해요.', question: '내 제안에 도움이 되는 지문 속 내용은 무엇인가요?' },
  reason: { id: 'reason', title: '이유와 결과의 연결', lookFor: '이유를 잇는 표현과 예상되는 변화가 가까이 있는지 찾아요.', question: '그 방법을 실천하면 무엇이 달라지며, 왜 그런가요?' },
  summary: { id: 'summary', title: '이 문단의 중심 내용', lookFor: '해당 문단의 핵심 개념들이 하나의 설명으로 연결되어 있는지 찾아요.', question: '이 문단에서 가장 전하려는 내용은 무엇인가요?' },
  reflection: { id: 'reflection', title: '배움 돌아보기', lookFor: '새롭게 알게 된 내용이나 앞으로의 생각을 나타내는 표현을 찾아요.', question: '오늘 읽고 쓴 뒤 새롭게 알게 된 것은 무엇인가요?' },
  reflectionDetail: { id: 'reflectionDetail', title: '생각을 구체적으로', lookFor: '배운 내용이나 생활 속 행동을 구체적으로 덧붙였는지 살펴봐요.', question: '달라진 생각을 생활 속에서 어떻게 실천하고 싶나요?' },
  clarity: { id: 'clarity', title: '읽기 쉬운 표현', lookFor: '같은 문장의 반복, 유난히 긴 문장, 끝맺음이 없는 나열을 살펴봐요.', question: '소리 내어 읽을 때 나누거나 다듬고 싶은 부분이 있나요?' },
}
export function getRuleRubric(taskId: string): RubricRow[] {
  if (!getAssessmentTask(taskId)) return []
  const ids = taskId.startsWith('note:') ? ['summary', 'clarity']
    : taskId === 'plan:1' ? ['topic', 'evidence', 'clarity']
    : taskId === 'plan:2' ? ['topic', 'reason', 'clarity']
    : taskId === 'writing' ? ['topic', 'action', 'evidence', 'reason', 'clarity']
    : taskId === 'reflection' ? ['reflection', 'reflectionDetail', 'clarity']
    : ['topic', 'action', 'concrete', 'clarity']
  return ids.map(id => rows[id])
}

type Fact = { id: string; paragraph: number; title: string; groups: RegExp[] }
// Chapter-specific concepts, with multiple surface forms. These are detection clues, not semantic proof.
const facts: Fact[] = [
  { id: 'resources', paragraph: 1, title: '일회용품을 줄여 자원과 쓰레기 문제를 살펴보는 내용', groups: [/일회용|종이컵|쓰레기|자원/, /쓰레기|자원/, /줄|아끼|절약|덜/] },
  { id: 'investigation', paragraph: 2, title: '사용한 컵을 조사하고 기록해 원인을 찾는 내용', groups: [/컵|사용/, /조사|세어|세었|세고|기록|살펴/, /원인|까닭|일주일|사용|버린|버리/] },
  { id: 'reuse', paragraph: 2, title: '자기 컵을 준비해 다시 쓰는 내용', groups: [/컵|물병|텀블러/, /가져|챙|준비/, /다시|재사용|자기|각자|개인/] },
  { id: 'hygiene', paragraph: 3, title: '컵을 깨끗하게 관리하고 말려 보관하는 내용', groups: [/씻|위생|깨끗/, /말리|말려|물기|보관|관리/] },
  { id: 'spare', paragraph: 4, title: '여분의 컵을 빌려 함께 쓰고 돌려놓는 내용', groups: [/여분|빌리|빌려|다회용/, /컵/, /잊|깜빡|못|빌리|빌려|돌려|함께|참여/] },
  { id: 'compare', paragraph: 5, title: '실천 전후의 기록을 비교해 변화를 확인하는 내용', groups: [/비교|전과\s*후|전후|처음.{0,15}나중/, /기록|사용량|컵|수/, /처음|나중|전후|실천|줄|확인|변화/] },
  { id: 'numbers', paragraph: 5, title: '종이컵이 여든 개에서 스무 개로 줄어든 내용', groups: [/여든|80/, /스무|20/, /줄|덜|감소/] },
]
const mainFacts = ['resources', 'investigation', 'hygiene', 'spare', 'compare']
const topic = /일회용|종이\s*컵|다회용|재사용|쓰레기|자원|환경|분리\s*수거|재활용|물\s*병|텀블러|컵|위생|씻|물기|장바구니|손수건|비닐|봉지|포장|도시락|수저|접시/
const object = /컵|일회용|쓰레기|자원|물병|텀블러|장바구니|손수건|비닐|봉지|포장|도시락|수저|접시|종이|물기/
const action = /가져|챙|씻|말리|말려|빌리|빌려|돌려|줄이|줄일|줄여|줄였|줄어|아끼|절약|덜\s*(?:쓰|버리)|다시\s*(?:쓰|사용)|재사용|나눠|나누|바꾸|모으|모아|담아|준비|보관|분리|재활용|쓰지\s*않|버리지\s*않|사용하|사용합|사용해|쓰자|써요|씁|쓰면|쓰겠|쓸/
const proposalDirections = [
  { pattern: /재활용|분리\s*(?:수거|배출)/, feedback: '재활용에 대한 생각을 적으셨습니다.', question: '어떤 물건을 어디에 모을지 한 가지 적어 보세요.' },
  { pattern: /재사용|다시\s*(?:쓰|사용)|여러\s*번/, feedback: '물건을 다시 쓰려는 생각을 적으셨습니다.', question: '어떤 물건을 다시 쓸지 한 가지 적어 보세요.' },
  { pattern: /줄이|줄일|줄여|덜\s*(?:쓰|버리)|아끼|절약/, feedback: '쓰레기를 줄이거나 자원을 아끼려는 생각을 적으셨습니다.', question: '덜 쓰고 싶은 물건 하나를 골라 대신 무엇을 쓸지 적어 보세요.' },
]
const outreachDirections = [
  { pattern: /캠페인/, feedback: '캠페인으로 친구들의 참여를 이끌자는 제안입니다.', question: '캠페인에서 친구들에게 어떤 일회용품을 줄이자고 할지 한 가지 정해 보세요.' },
  { pattern: /포스터|안내문|팻말|표지판/, feedback: '글이나 그림으로 친구들에게 알리자는 제안입니다.', question: '안내문을 본 친구들이 어떤 행동을 하면 좋을지 한 가지 적어 보세요.' },
  { pattern: /방송|발표|알리(?:기|고|겠|자)/, feedback: '친구들에게 직접 알리자는 제안입니다.', question: '친구들에게 어떤 물건을 줄이고 무엇을 대신 쓰자고 할지 적어 보세요.' },
]
const outreachMessage = /(?:종이\s*컵|비닐\s*봉지|일회용\s*(?:수저|빨대|접시)).{0,16}(?:덜|줄|쓰지|안\s*쓰)|(?:다회용\s*컵|개인\s*컵|텀블러|손수건|장바구니).{0,14}(?:쓰|사용|챙기|가져)|(?:분리\s*(?:수거|배출)|재활용).{0,12}(?:하자|하라고|하도록)/
const practicalMethod = /가져|챙|씻|말리|말려|빌리|빌려|돌려|다시\s*(?:쓰|사용)|재사용|나눠|나누|바꾸|모으|모아|담[아을]|준비|보관|쓰지\s*않|버리지\s*않|사용하|사용합|사용해|쓰자|써요|씁|쓰면|쓰겠|쓸/
const recyclableItem = /종이|플라스틱|페트병|캔|병뚜껑|유리병|상자|우유\s*팩|신문|비닐|컵/
const sorting = /분리|따로|나눠|나누|재활용(?:함|통|통에)|수거함/
const relatesToTopic = (sentence: string) => topic.test(sentence) || (recyclableItem.test(sentence) && sorting.test(sentence))

function hasProposalMethod(sentence: string) {
  if (outreachDirections.some(direction => direction.pattern.test(sentence))) return outreachMessage.test(sentence)
  if (/(?:재활용|분리\s*(?:수거|배출))\s*(?:함|박스|상자|통)/.test(sentence) && /만들|두|놓|설치|준비/.test(sentence)) return true
  if (recyclableItem.test(sentence) && sorting.test(sentence)) return true
  return object.test(sentence) && practicalMethod.test(sentence)
}
const intention = /하자|합시다|하겠|하길|해야|하면\s*(?:좋|어떨)|하면\s*됩니다|제안|쓰자|씁시다|쓰면\s*좋|씻자|가져오자|챙기자|두자|놓자|줄이자|보관하자|사용하자|않겠|바꿉시다|[가-힣]+시다|[가-힣]+면\s*좋|(?:할|쓸|올|낼|볼|놓을|담을|씻을|넣을|모을|챙길)\s*래요/
const actor = /우리(?:도|는|가|\s*반)?|나는|내가|각자|친구|사용한\s*사람|당번/
const detail = /우리\s*반|각자|친구|사용한\s*사람|당번|마신\s*뒤|사용한\s*뒤|사용\s*후|매일|일주일|학교|교실|생일\s*파티|잔치|급식|아침|점심|이름표|보관대|가방|먼저|다음에|돌려놓/
const causal = /왜냐|때문|그래서|그러면|그러므로|따라서|덕분|그렇게\s*하면|방법을\s*쓰면|(?:하|쓰|오|두|으|지키|빌리|씻으|준비하|챙기|바꾸|가져가|담으)면/
const outcome = /줄|덜|아끼|절약|깨끗|위생|안전|참여|함께|누구나|모두|버리지|쓰지|사용하지|오래|변화|확인|낭비|다시/
const resultConnector = /^(?:왜냐하면|그래서|그러면|그러므로|따라서|덕분에|그렇게\s*하면|이렇게\s*하면|그\s*덕분에)/
const supportCondition = /[가-힣]{1,20}(?:다면|라면|으면|면)(?=[\s,，])|(?:만들|모으|넣으|두|놓으|붙이|알리|하|쓰|오|지키|빌리|씻으|챙기|바꾸|담으)면/
const supportEffect = /줄(?:어|이|일|였)|덜\s*(?:쓰|버리)|아끼|절약|깨끗|위생|낭비|참여.{0,12}(?:쉽|늘|수\s*있)|(?:재활용|분리\s*(?:배출|수거)).{0,12}(?:더|쉽|늘|편)|(?:다시|오래|여러\s*번)\s*쓸\s*수/
const refersToMethod = /이\s*방법|그\s*방법|이렇게|그렇게|그러면|그\s*덕분/
const namesSource = /지문(?:에|을)|글(?:에서|에\s*따르면)/
const proposalThemes = [
  proposalDirections[0].pattern,
  /컵|물\s*병|텀블러|다회용/,
  /수저|도시락|접시/,
  /비닐|봉지|장바구니|포장/,
  /손수건|휴지/,
]

function findBenefits(sentences: string[]) {
  return sentences.flatMap((sentence, index) => {
    if (namesSource.test(sentence)) return []
    const connector = resultConnector.exec(sentence)
    const condition = connector ? null : supportCondition.exec(sentence)
    const marker = connector ?? condition
    const result = marker ? sentence.slice(marker.index + marker[0].length) : sentence
    if (!supportEffect.test(result)) return []

    const previous = sentences[index - 1]
    const adjacentMethod = previous && !namesSource.test(previous) && !/^(?:하지만|그런데|반대로)/.test(sentence)
      && (hasProposalMethod(previous) || outreachDirections.some(direction => direction.pattern.test(previous)))
    if (!marker && !/기\s*때문|까닭|(?:어서|아서|해서)\s*[가-힣]/.test(sentence) && !adjacentMethod) return []

    // Keep the condition and its result together, including when the result starts a new sentence.
    const followsMethod = !condition && adjacentMethod
    return [{ method: condition ? sentence.slice(0, condition.index + condition[0].length) : followsMethod ? previous : sentence,
      excerpts: followsMethod ? [previous, sentence] : [sentence] }]
  })
}

function connectsToProposal(proposal: string, sentence: string) {
  if (!proposal || refersToMethod.test(sentence)) return true
  const outreach = outreachDirections.some(direction => direction.pattern.test(proposal))
  if (outreach && outreachDirections.some(direction => direction.pattern.test(sentence))) return true
  const themes = proposalThemes.filter(theme => theme.test(proposal))
  return themes.length ? themes.some(theme => theme.test(sentence)) : !outreach
}

function findActions(sentences: string[]) {
  return sentences.flatMap((sentence, index) => {
    const previous = sentences[index - 1]
    if (previous && !namesSource.test(previous) && outreachDirections.some(direction => direction.pattern.test(previous))
      && outreachMessage.test(sentence) && /문구|내용|알리|전하|권하|하자고|쓰자고|붙이|적어서/.test(sentence)) {
      return [{ sentence: previous + ' ' + sentence, excerpts: [previous, sentence] }]
    }
    if (previous && topic.test(previous) && object.test(previous) && !namesSource.test(previous)
      && /^(?:대신|그걸|그것을|그러려면)/.test(sentence) && practicalMethod.test(sentence)) {
      return [{ sentence: previous + ' ' + sentence, excerpts: [previous, sentence] }]
    }
    if (relatesToTopic(sentence) && hasProposalMethod(sentence)) return [{ sentence, excerpts: [sentence] }]
    return []
  })
}
const attribution = /지문|글(?:에서|에서는|에\s*따르면|을\s*보면|에서처럼)|친구들은|글\s*속|여든|스무|예순|80|20|60/
const reflection = /알게|알았|배웠|깨달|새롭|처음에는|지금은|생각이|생각했|느꼈|앞으로|중요|필요/
const predicate = /[가-힣]+(?:다|요|자|까|죠|함|임|음)(?=[\s.!?]|$)|기\s*때문|수\s*있|하면|하려고|하고\s*싶/
const compact = (s: string) => s.normalize('NFKC').replace(/\s+/g, '')
const excerpt = (s: string, max = 110) => s.length > max ? s.slice(0, max - 1) + '…' : s
function sentencesOf(text: string) {
  return text.replace(/(\d)\.(?=\d)/g, '$1∯').split(/[.!?。！？\n]+/).map(s => s.replaceAll('∯', '.').trim()).filter(Boolean)
}
function copyCoverage(text: string, references: string[]) {
  const answer = compact(text).replace(/[^가-힣a-zA-Z0-9]/g, '')
  if (answer.length < 24) return 0
  const source = references.map(s => compact(s).replace(/[^가-힣a-zA-Z0-9]/g, '')).join('\u0000')
  const size = 12, grams = new Set<string>()
  for (let i = 0; i <= source.length - size; i++) grams.add(source.slice(i, i + size))
  const covered = new Uint8Array(answer.length)
  for (let i = 0; i <= answer.length - size; i++) if (grams.has(answer.slice(i, i + size))) covered.fill(1, i, i + size)
  return covered.reduce((sum, n) => sum + n, 0) / answer.length
}
function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}
export function analyseAnswer(taskId: string, answer: string, proposal = ''): Assessment {
  const task = getAssessmentTask(taskId)
  if (!task) throw new Error('지원하지 않는 과제입니다.')
  const text = answer.trim()
  if (!text) throw new Error('먼저 나의 생각을 적어 주세요.')
  if (text.length > MAX_ANSWER_LENGTH) throw new Error('한 번에 10,000자까지 살펴볼 수 있어요. 글은 그대로 보관돼요.')
  const sentences = sentencesOf(text)
  const checks: RuleCheck[] = []
  const add = (id: string, state: RuleCheck['state'], reason: string, matches: string[] = [], question?: string, title?: string) => {
    const row = rows[id]
    checks.push({ id, title: title || row?.title || '함께 확인해요', state, reason, matches: matches.slice(0, 2).map(s => excerpt(s)), question: question || row?.question || '어떤 내용을 더 분명하게 적을 수 있을까요?' })
  }
  const unrecognizable = !/[가-힣a-zA-Z]{2}/.test(text) || /^(.)\1{7,}$/u.test(compact(text))
  if (unrecognizable) {
    add('start', 'review', '글의 내용을 살펴볼 만한 문장을 아직 찾기 어려워요. 기호나 반복 글자 대신 생각을 짧게 적어 보세요.', [], task.prompt, '나의 생각부터 적기')
    return { status: 'cannot_evaluate', summary: '먼저 생각을 전하는 말이나 문장을 적어 보세요.', criteria: [], checks, strengths: ['입력한 내용은 남아 있어요. 여기서 생각을 덧붙일 수 있어요.'], nextSteps: [checks[0].reason], question: task.prompt, evidence: [] }
  }
  const tokens = text.match(/[가-힣a-zA-Z0-9]+/g) || []
  const listOnly = tokens.length >= 5 && (!sentences.some(s => predicate.test(s)) || (/[,:，]/.test(text) && !/[.!?。！？]/.test(text) && !predicate.test(text)))
  const relatedSentences = sentences.filter(relatesToTopic)
  const actions = findActions(sentences)
  const ownActions = actions.filter(({ sentence }) => !namesSource.test(sentence) && (intention.test(sentence) || (actor.test(sentence) && /(?:해요|써요|챙겨요|가져와요|씻어요|씁니다|사용합니다|가져옵니다|보관합니다|줄입니다)/.test(sentence))))
  const benefitRelations = ['plan:1', 'writing'].includes(taskId) ? findBenefits(sentences) : []
  const caution = sentences.find(s => /(?:씻지\s*않아도|안\s*씻어도).{0,15}(?:괜찮|깨끗|위생|안전)|씻을\s*필요(?:가)?\s*없|(?:종이컵|일회용품).{0,15}(?:많이|더).{0,6}(?:쓰자|쓰면\s*좋|사용하자|사용합시다)|(?:스무|20)\s*개?에서\s*(?:여든|80)\s*개?로?\s*줄/.test(s))
  const factMatches = facts.flatMap(f => sentences.filter(s => f.groups.every(pattern => pattern.test(s))).map(sentence => ({ fact: f, sentence })))
  const allowedMatches = factMatches.filter(m => task.reference.some(r => r.paragraph === m.fact.paragraph))
  const explainedResults = new Set(benefitRelations.map(relation => relation.excerpts.at(-1)))
  const sourceMatches = allowedMatches.filter(({ sentence }) => taskId === 'plan:1'
    ? !explainedResults.has(sentence) && connectsToProposal(proposal, sentence)
    : taskId !== 'writing' || attribution.test(sentence))
  const relevant = (relatedSentences.length > 0 || benefitRelations.length > 0) && !listOnly

  if (caution) add('sourceCheck', 'review', '지문의 약속이나 수치와 다르게 읽힐 수 있는 표현을 찾았어요. 아래 표현을 지문에 나온 약속이나 조사 결과와 비교해 보세요.', [caution], '컵을 어떻게 관리하기로 했고, 사용량은 어느 방향으로 바뀌었나요?', '지문과 다시 비교하기')
  if (listOnly) add('list', 'improve', '낱말을 나열한 부분만으로는 생각 사이의 관계를 확인하기 어려워요. 낱말 두 개를 골라 행동이나 이유를 담은 문장으로 이어 보세요.', [sentences[0] || text], '무엇을 어떻게 하려는지 한 문장으로 말해 볼까요?', '낱말을 문장으로 잇기')

  if (taskId.startsWith('note:')) {
    const index = Number(taskId.slice(-1))
    const main = allowedMatches.find(m => m.fact.id === mainFacts[index] || (index === 4 && m.fact.id === 'numbers'))
    const other = factMatches.find(m => m.fact.paragraph !== index + 1)
    if (main && !listOnly && !caution) add('summary', 'found', '읽은 부분의 중심 내용과 연결되는 표현을 찾았어요. 빠뜨리거나 뜻을 바꾼 부분이 없는지도 확인해 보세요.', [main.sentence])
    else {
      const topic = facts.find(f => f.id === mainFacts[index])!.title
      const observation = other ? `쓴 글은 ‘${other.fact.title}’과 관련 있어요.` : '이 부분의 중심 내용이 아직 뚜렷하게 드러나지 않아요.'
      add('summary', 'review', `${observation} ‘${topic}’을 내 말로 정리해 보세요.`, other ? [other.sentence] : [])
    }
  } else if (taskId === 'reflection') {
    const reflective = sentences.find(s => reflection.test(s))
    add('reflection', reflective && !listOnly ? 'found' : 'improve', reflective ? '새롭게 알게 된 점이나 앞으로의 생각을 나타내는 표현을 찾았어요. 실제 내 생각과 맞는지 살펴봐요.' : '오늘 알게 된 점이나 달라진 생각을 드러내는 말을 덧붙여 보세요. 느낀 감정에는 정답이 없어요.', reflective ? [reflective] : [])
    const specific = relatedSentences.find(s => action.test(s) || /위생|자원|사용량|여분|기록|비교/.test(s))
    add('reflectionDetail', specific && !listOnly ? 'found' : 'review', specific ? '배운 내용이나 생활 속 방법을 구체적으로 적은 부분이 보여요.' : '어떤 내용에서 그런 생각을 했는지, 또는 앞으로 무엇을 할지 한 가지를 적어 보세요.', specific ? [specific] : [])
  } else {
    const evaluatesProposal = taskId === 'thought' || taskId === 'plan:0' || taskId === 'writing'
    const direction = evaluatesProposal ? proposalDirections.find(item => relatedSentences.some(s => item.pattern.test(s))) : undefined
    add('topic', relevant ? 'found' : 'review', relevant ? direction?.feedback ?? '글의 주제와 연결되는 생각을 적으셨습니다.' : '일회용품을 줄이는 주제와의 연결을 아직 분명하게 찾지 못했어요. 다른 표현을 쓴 경우에도 내 생각과 주제의 관계를 직접 확인해 보세요.', relevant ? [relatedSentences[0]] : [])
    if (evaluatesProposal) {
      const outreach = outreachDirections.find(item => sentences.some(sentence => item.pattern.test(sentence) && !namesSource.test(sentence)))
      const outreachSentence = outreach && sentences.find(sentence => outreach.pattern.test(sentence) && !namesSource.test(sentence))
      const foundAction = taskId === 'writing' ? ownActions[0] : actions[0]
      const actionable = foundAction && !listOnly && !caution
      if (outreach && outreachSentence && !listOnly) add('proposalApproach', 'found', outreach.feedback, [outreachSentence], outreach.question, '제안하신 방법')
      const guidance = taskId === 'writing' && actions.length > 0 && !foundAction
        ? '우리 반에서는 무엇을 해 보자고 제안하고 싶은지 적어 보세요.'
        : outreach?.question ?? direction?.question ?? '어떤 물건을 어떻게 쓰거나 바꿀지 한 가지 적어 보세요.'
      const strength = foundAction && outreach?.pattern.test(foundAction.sentence)
        ? '친구들에게 어떤 행동을 권할지 구체적으로 적으셨습니다.'
        : '어떤 물건에 어떤 행동을 할지 함께 적으셨습니다.'
      add('action', actionable ? 'found' : 'improve', actionable ? strength : guidance, foundAction?.excerpts, guidance)
      if (taskId !== 'writing') {
        const concrete = actions.find(({ sentence }) => detail.test(sentence))
        add('concrete', concrete && !listOnly ? 'found' : 'improve', concrete ? '행동과 함께 실천할 사람·때·장소·순서를 알려 주는 표현이 보여요.' : '실천할 사람, 때, 장소, 순서 중 하나를 행동과 함께 덧붙이면 방법을 더 쉽게 떠올릴 수 있어요.', concrete?.excerpts)
      }
    }
    if (taskId === 'plan:1') {
      const reason = benefitRelations.find(({ method }) => connectsToProposal(proposal, method))
      const source = sourceMatches[0]?.sentence
      const found = !!(reason || source) && !caution && !listOnly
      const guidance = benefitRelations.length || allowedMatches.length
        ? '첫 번째 칸에서 제안하신 방법과 어떤 관련이 있는지 한 문장으로 이어 보세요.'
        : '제안하신 방법을 쓰면 무엇이 달라지는지, 또는 도움이 되는 근거를 한 가지 적어 보세요.'
      add('evidence', found ? 'found' : 'review', found
        ? reason ? '제안하신 방법이 어떤 변화를 가져오는지 설명하셨습니다.' : '제안을 뒷받침하는 지문 속 내용을 적으셨습니다.'
        : guidance, reason?.excerpts ?? (source ? [source] : benefitRelations[0]?.excerpts), guidance, '제안을 뒷받침하는 내용')
    }
    if (taskId === 'writing') {
      const matched = sourceMatches[0]
      add('evidence', matched && !caution && !listOnly ? 'found' : 'review', matched && !caution && !listOnly ? `지문에 나오는 ‘${matched.fact.title}’과 연결되는 표현을 찾았어요. 지문의 뜻과 같고 내 생각에 알맞은 근거인지 직접 확인해 보세요.` : allowedMatches.length > 0 && !attribution.test(text) && taskId === 'writing' ? '지문과 비슷한 내용은 보여요. 지문에서 가져온 근거라면 그 출처와 내 제안과의 관계를 분명하게 밝혀 보세요.' : '지문 속 사실을 근거로 쓴 부분인지 아직 확인하기 어려워요. 관련 문단에서 알맞은 내용을 찾고, 그 뜻을 정확히 옮겼는지 비교해 보세요.', matched && !caution ? [matched.sentence] : [])
    }
    if (taskId === 'writing' || taskId === 'plan:2') {
      const reasons = taskId === 'writing'
        ? benefitRelations.find(({ method }) => !ownActions.length || connectsToProposal(ownActions[0].sentence, method))?.excerpts
        : sentences.filter(s => causal.test(s) && outcome.test(s) && (topic.test(s) || /그러면|그래서|그렇게/.test(s))).slice(0, 1)
      const explained = !!reasons?.length && !listOnly && !caution
      add('reason', explained ? 'found' : 'improve', explained ? '제안과 그 방법으로 달라지는 점을 연결해 설명하셨습니다.' : '방법 뒤에 왜 도움이 되는지, 어떤 변화가 생기는지 덧붙여 보세요.', reasons)
    }
  }

  const repeating = sentences.find((s, i) => compact(s).length >= 8 && sentences.slice(0, i).some(previous => compact(previous) === compact(s)))
  const repeatedWord = tokens.find((word, i) => word.length >= 2 && tokens[i + 1] === word && tokens[i + 2] === word)
  const longSentence = sentences.find(s => s.length >= 95 && s.split(/\s+/).length >= 18)
  const noEnding = taskId === 'writing' && !/[.!?。！？]|(?:다|요|자|까|죠)["”']?\s*$/.test(text)
  const spacing = /[.!?。！？][가-힣a-zA-Z]/.test(text)
  const clarityIssue = repeating || repeatedWord || longSentence || noEnding || spacing || listOnly
  add('clarity', clarityIssue ? 'improve' : 'found', repeating || repeatedWord ? '같은 문장이나 낱말이 연달아 반복되는 부분을 찾았어요. 한 번만 남기거나 새로운 이유로 바꿔 보세요.' : longSentence ? '한 문장에 여러 내용이 들어가 있어요. 행동과 이유가 잘 보이도록 두 문장으로 나눠 읽어 보세요.' : noEnding || listOnly ? '낱말만 나열하기보다 생각이 끝나는 곳을 문장으로 맺어 보세요.' : spacing ? '문장이 끝난 뒤 다음 문장이 바로 붙어 있는 부분을 찾았어요. 사이를 띄워 쓰면 읽기 편해져요.' : '같은 문장의 반복이나 유난히 긴 문장 신호는 찾지 못했어요. 뜻이 자연스럽게 이어지는지는 소리 내어 읽으며 확인해 보세요.', typeof clarityIssue === 'string' ? [clarityIssue] : [])

  const coverage = copyCoverage(text, task.reference.map(r => r.text))
  if (task.reference.length > 0 && compact(text).length >= (taskId.startsWith('note:') ? 24 : 45) && coverage >= 0.65) add('copy', 'improve', '지문과 길게 겹치는 표현이 많아요. 필요한 인용은 출처를 밝히고, 그 뒤에 내가 이해한 뜻이나 내 생각을 덧붙여 보세요.', [], '이 부분을 친구에게 설명한다면 내 말로 어떻게 말할까요?', '내 말로 설명하기')

  const improvements = [...checks.filter(c => ['sourceCheck', 'copy', 'list'].includes(c.id)), ...checks.filter(c => c.state !== 'found' && !['sourceCheck', 'copy', 'list'].includes(c.id))]
  const found = checks.filter(c => c.state === 'found')
  const finalCheck = taskId === 'thought' || taskId === 'plan:0'
    ? '친구가 실제로 따라 할 수 있는 방법인지 소리 내어 읽어 보세요. 필요하면 실천할 때나 순서를 덧붙여요.'
    : taskId === 'reflection' ? '적은 말이 지금 나의 생각과 맞는지 읽어 보세요. 더 떠오르는 경험이나 행동이 있으면 덧붙여요.'
    : taskId.startsWith('note:') ? '해당 문단의 가장 중요한 내용을 빠뜨리지 않았는지, 내 말로 뜻을 전했는지 비교해 보세요.'
    : taskId === 'plan:2' ? '적은 이유와 예상되는 변화가 실제로 이어지는지 직접 확인해 보세요.'
    : '지문의 뜻을 바꾸지 않았는지, 내 제안과 근거가 실제로 이어지는지 마지막으로 확인해 보세요.'
  const evidence = [...new Set(sourceMatches.map(m => m.fact.paragraph))].slice(0, 2).map(paragraph => ({ paragraph, quote: paragraphs[paragraph - 1].split(/(?<=\.)\s+/)[0] }))
  return {
    status: 'reviewed', criteria: [], checks,
    summary: improvements.length ? `글에서 확인한 특징 ${found.length}가지와 더 살펴볼 부분 ${improvements.length}가지를 정리했어요. 표시한 문구를 보며 한 가지씩 다듬어 봐요.` : '물음과 연결되는 표현을 찾았어요. 내 생각을 잘 전하는지도 소리 내어 읽으며 확인해 보세요.',
    strengths: found.length ? found.slice(0, 2).map(c => `${c.title}: ${c.reason}`) : ['아직 분명하게 확인한 특징이 적어요. 아래 질문 중 하나부터 생각을 덧붙여 볼 수 있어요.'],
    nextSteps: improvements.length ? improvements.slice(0, 3).map(c => c.reason) : [finalCheck],
    question: improvements[0]?.question || '내 생각을 처음 읽는 친구가 궁금해할 부분은 무엇일까요?',
    evidence: task.reference.length > 0 && !caution ? evidence : [],
  }
}
export function createLocalFeedback(taskId: string, answer: string, at = new Date().toISOString(), proposal = ''): FeedbackRecord {
  const text = answer.trim()
  return { id: `local-${at}-${hash(taskId + text)}`, taskId, answer: text, evaluatedAt: at, model: LOCAL_ENGINE, rubricVersion: RUBRIC_VERSION, contentVersion: CONTENT_VERSION, assessment: analyseAnswer(taskId, text, proposal), ...(taskId === 'plan:1' ? { proposal } : {}) }
}
