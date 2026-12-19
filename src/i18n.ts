export type Lang = 'en' | 'ru' | 'kk'
export const LANGS: Record<Lang, string> = { en: 'English', ru: 'Русский', kk: 'Қазақша' }

const en = {
  votesTitle: 'Votes', groups: 'Groups', zcash: 'Zcash votes', settings: 'Settings', toDo: (n: number) => `${n} to do`,
  needsYou: 'Needs you', inProgress: 'In progress', finished: 'Finished', noVotes: 'No votes yet', noGroups: 'No groups yet', openGroup: 'Open group', loading: 'Loading…',
  // groups
  group: 'Group', newGroup: 'New group', groupName: 'Group name', yourName: 'Your name', create: 'Create group', join: 'Join', joinAs: 'Join this group', people: (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`,
  invite: 'Invite', addDemo: 'Add demo members', demo: 'demo', you: 'you', leave: 'Leave group', leaveSure: 'Press again to leave', done: 'Done',
  needThree: (n: number) => `Invite ${n} more to start voting`,
  // votes
  newVote: 'New vote', ask: 'Question', options: 'Options', option: (n: number) => `Option ${n}`, addOption: 'Add option', remove: 'Remove', ends: 'Ends in', hour: '1 hour', day: '1 day', days: '3 days', week: '1 week',
  holders: 'Who opens the result', holdersHint: 'Choose 3. All of them must confirm.', start: 'Start vote',
  stVote: 'Vote', stVoted: 'You voted', stOpen: 'Open', stKey: 'Open result', stWaiting: 'Waiting', stFew: 'Too few votes',
  voted: (a: number, b: number) => `${a} of ${b} voted`, minutesLeft: (n: number) => `${n} min left`, hoursLeft: (n: number) => `${n} h left`, daysLeft: (n: number) => `${n} d left`,
  secret: 'Secret vote', closed: 'Closed', castVote: 'Vote', closeNow: 'Close vote', fewText: 'At least 2 votes are needed for a result.',
  waitingFor: (names: string) => `To confirm: ${names}`, opens: 'Opens result', opened: 'Confirmed', hasVoted: 'Voted', notVoted: 'Not yet',
  good: 'Count checked', bad: 'The count doesn’t add up', mineIn: 'Your vote is counted', mineOut: 'Your vote is missing', skipped: (n: number) => `${n} invalid left out`, tie: 'Tie', checking: 'Checking…',
  votes: (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`,
  // Zcash votes
  questions: (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`, until: (d: string) => `until ${d}`, search: 'Search',
  checkingOf: (a: number, b: number) => `Checking ${a} of ${b}`, allGood: (n: number) => `All ${n} totals are correct`,
  proofs: (a: number, b: number) => `Opened by ${a} of ${b} operators`, servers: (a: number, b: number) => `${a} of ${b} servers agree`, signed: (names: string) => `Signed by ${names}`, unsigned: 'No valid signature',
  limits: 'Totals are checked. Whether every ballot was included is not.', offline: 'Can’t reach the server', retry: 'Try again',
  // settings
  language: 'Language', save: 'Save', moveTitle: 'Use on another device', moveText: 'Anyone with this link can vote as you.', showLink: 'Show link', restoreTitle: (name: string) => `Continue as ${name}?`, restoreText: 'This replaces the account on this device.', restore: 'Continue',
  prototype: 'Prototype. Not for official elections.',
  copy: 'Copy link', copied: 'Copied', failed: 'Something went wrong', missing: 'Not found',
}

const plural = (n: number, one: string, few: string, many: string) =>
  ({ one, few } as Record<string, string>)[new Intl.PluralRules('ru').select(n)] ?? many

const ru: typeof en = {
  votesTitle: 'Голосования', groups: 'Группы', zcash: 'Голосования Zcash', settings: 'Настройки', toDo: (n) => `Ждут вас: ${n}`,
  needsYou: 'Ждут вас', inProgress: 'Идут', finished: 'Завершены', noVotes: 'Пока нет голосований', noGroups: 'Пока нет групп', openGroup: 'Открыть группу', loading: 'Загрузка…',
  group: 'Группа', newGroup: 'Новая группа', groupName: 'Название группы', yourName: 'Ваше имя', create: 'Создать группу', join: 'Вступить', joinAs: 'Вступить в группу', people: (n) => `${n} ${plural(n, 'участник', 'участника', 'участников')}`,
  invite: 'Пригласить', addDemo: 'Добавить демо-участников', demo: 'демо', you: 'вы', leave: 'Выйти из группы', leaveSure: 'Нажмите ещё раз, чтобы выйти', done: 'Готово',
  needThree: (n) => `Чтобы голосовать, пригласите ещё ${n}`,
  newVote: 'Новое голосование', ask: 'Вопрос', options: 'Варианты', option: (n) => `Вариант ${n}`, addOption: 'Добавить вариант', remove: 'Убрать', ends: 'Длится', hour: '1 час', day: '1 день', days: '3 дня', week: '1 неделю',
  holders: 'Кто откроет результат', holdersHint: 'Выберите троих. Подтвердить должны все.', start: 'Начать голосование',
  stVote: 'Голосовать', stVoted: 'Вы проголосовали', stOpen: 'Идёт', stKey: 'Открыть результат', stWaiting: 'Ожидание', stFew: 'Мало голосов',
  voted: (a, b) => `Голосов: ${a} из ${b}`, minutesLeft: (n) => `ещё ${n} мин`, hoursLeft: (n) => `ещё ${n} ч`, daysLeft: (n) => `ещё ${n} дн.`,
  secret: 'Тайное голосование', closed: 'Закрыто', castVote: 'Проголосовать', closeNow: 'Завершить', fewText: 'Для результата нужно хотя бы 2 голоса.',
  waitingFor: (names) => `Должны подтвердить: ${names}`, opens: 'Открывает результат', opened: 'Подтверждено', hasVoted: 'Голос есть', notVoted: 'Ещё нет',
  good: 'Подсчёт проверен', bad: 'Подсчёт не сходится', mineIn: 'Ваш голос учтён', mineOut: 'Вашего голоса нет', skipped: (n) => `Неверные голоса: ${n}`, tie: 'Поровну', checking: 'Проверяем…',
  votes: (n) => `${n} ${plural(n, 'голос', 'голоса', 'голосов')}`,
  questions: (n) => `${n} ${plural(n, 'вопрос', 'вопроса', 'вопросов')}`, until: (d) => `до ${d}`, search: 'Поиск',
  checkingOf: (a, b) => `Проверяем: ${a} из ${b}`, allGood: (n) => `Все итоги верны: ${n}`,
  proofs: (a, b) => `Открыли ${a} из ${b} операторов`, servers: (a, b) => `Серверы согласны: ${a} из ${b}`, signed: (names) => `Подпись: ${names}`, unsigned: 'Нет верной подписи',
  limits: 'Проверены итоги, но не то, что учтён каждый бюллетень.', offline: 'Сервер недоступен', retry: 'Ещё раз',
  language: 'Язык', save: 'Сохранить', moveTitle: 'Открыть на другом устройстве', moveText: 'Любой, у кого есть эта ссылка, сможет голосовать за вас.', showLink: 'Показать ссылку', restoreTitle: (name) => `Продолжить как ${name}?`, restoreText: 'Это заменит аккаунт на этом устройстве.', restore: 'Продолжить',
  prototype: 'Прототип. Не для официальных выборов.',
  copy: 'Копировать', copied: 'Готово', failed: 'Что-то пошло не так', missing: 'Не найдено',
}

const kk: typeof en = {
  votesTitle: 'Дауыс беру', groups: 'Топтар', zcash: 'Zcash дауыстары', settings: 'Баптаулар', toDo: (n) => `Сізді күтуде: ${n}`,
  needsYou: 'Сізді күтуде', inProgress: 'Жүріп жатыр', finished: 'Аяқталды', noVotes: 'Әзірге дауыс беру жоқ', noGroups: 'Әзірге топ жоқ', openGroup: 'Топты ашу', loading: 'Жүктелуде…',
  group: 'Топ', newGroup: 'Жаңа топ', groupName: 'Топ атауы', yourName: 'Атыңыз', create: 'Топ құру', join: 'Қосылу', joinAs: 'Топқа қосылу', people: (n) => `${n} мүше`,
  invite: 'Шақыру', addDemo: 'Демо мүшелер қосу', demo: 'демо', you: 'сіз', leave: 'Топтан шығу', leaveSure: 'Шығу үшін тағы басыңыз', done: 'Дайын',
  needThree: (n) => `Дауыс беру үшін тағы ${n} адам шақырыңыз`,
  newVote: 'Жаңа дауыс беру', ask: 'Сұрақ', options: 'Нұсқалар', option: (n) => `${n}-нұсқа`, addOption: 'Нұсқа қосу', remove: 'Алып тастау', ends: 'Ұзақтығы', hour: '1 сағат', day: '1 күн', days: '3 күн', week: '1 апта',
  holders: 'Нәтижені кім ашады', holdersHint: 'Үш адамды таңдаңыз. Бәрі растауы керек.', start: 'Дауыс беруді бастау',
  stVote: 'Дауыс беру', stVoted: 'Дауыс бердіңіз', stOpen: 'Ашық', stKey: 'Нәтижені ашу', stWaiting: 'Күтілуде', stFew: 'Дауыс аз',
  voted: (a, b) => `Дауыстар: ${a} / ${b}`, minutesLeft: (n) => `${n} мин қалды`, hoursLeft: (n) => `${n} сағ қалды`, daysLeft: (n) => `${n} күн қалды`,
  secret: 'Жасырын дауыс', closed: 'Жабық', castVote: 'Дауыс беру', closeNow: 'Аяқтау', fewText: 'Нәтиже үшін кемінде 2 дауыс керек.',
  waitingFor: (names) => `Растауы керек: ${names}`, opens: 'Нәтижені ашады', opened: 'Растады', hasVoted: 'Дауыс берді', notVoted: 'Әлі жоқ',
  good: 'Санақ тексерілді', bad: 'Санақ сәйкес емес', mineIn: 'Дауысыңыз есепте', mineOut: 'Дауысыңыз санақта жоқ', skipped: (n) => `Жарамсыз дауыстар: ${n}`, tie: 'Тең', checking: 'Тексерудеміз…',
  votes: (n) => `${n} дауыс`,
  questions: (n) => `${n} сұрақ`, until: (d) => `${d} дейін`, search: 'Іздеу',
  checkingOf: (a, b) => `Тексерудеміз: ${a} / ${b}`, allGood: (n) => `Барлық ${n} қорытынды дұрыс`,
  proofs: (a, b) => `Ашқан операторлар: ${a} / ${b}`, servers: (a, b) => `Серверлер келіседі: ${a} / ${b}`, signed: (names) => `Қолы: ${names}`, unsigned: 'Жарамды қолтаңба жоқ',
  limits: 'Қорытындылар тексерілді, бірақ әр бюллетеньнің есепке алынғаны тексерілмейді.', offline: 'Сервер қолжетімсіз', retry: 'Қайталау',
  language: 'Тіл', save: 'Сақтау', moveTitle: 'Басқа құрылғыда ашу', moveText: 'Бұл сілтеме кімде болса, сол сіздің атыңыздан дауыс бере алады.', showLink: 'Сілтемені көрсету', restoreTitle: (name) => `${name} ретінде жалғастырасыз ба?`, restoreText: 'Бұл осы құрылғыдағы аккаунтты ауыстырады.', restore: 'Жалғастыру',
  prototype: 'Прототип. Ресми сайлауға арналмаған.',
  copy: 'Көшіру', copied: 'Көшірілді', failed: 'Қате шықты', missing: 'Табылмады',
}

export const TEXT: Record<Lang, typeof en> = { en, ru, kk }

// Short names for text stored on the vote chain, matched by the exact original.
// Anything not listed here is shown as published.
const CHAIN: Record<string, [string, string, string]> = {
  'Post-Quantum Signatures and Shielded Pool Changes': ['Post-quantum signatures', 'Постквантовые подписи', 'Постквантты қолтаңбалар'],
  'NU7.1 Poll': ['Grant funding and block time', 'Финансирование грантов и время блока', 'Гранттарды қаржыландыру және блок уақыты'],
  'Coinholder Retroactive Grants Q3': ['Grants, Q3 2026', 'Гранты, 3 квартал 2026', 'Гранттар, 2026 ж. 3‑тоқсан'],
  'NU7 Scope': ['NU7 network upgrade', 'Обновление сети NU7', 'NU7 желі жаңартуы'],

  'Should Zcash adopt a SPHINCS-based post-quantum signature scheme for transparent transactions as soon as possible?':
    ['Adopt quantum-safe signatures for transparent transactions as soon as possible?', 'Как можно скорее ввести квантово-устойчивые подписи для прозрачных транзакций?', 'Ашық транзакцияларға квантқа төзімді қолтаңбаны тезірек енгізу керек пе?'],
  'Would you support temporarily disabling transactions involving the Ironwood pool if there were credible evidence that its cryptography could be exploited?':
    ['Pause the Ironwood pool if its cryptography looks breakable?', 'Приостановить пул Ironwood, если его криптография окажется уязвимой?', 'Криптографиясы осал болса, Ironwood пулын уақытша тоқтату керек пе?'],
  'Would you support disabling deposits to the Sapling pool as part of a network upgrade?':
    ['Stop new deposits to the Sapling pool?', 'Закрыть новые пополнения пула Sapling?', 'Sapling пулына жаңа салымдарды тоқтату керек пе?'],

  '[ZIP] Wind Down Zcash Community Grants': ['Wind down Zcash Community Grants', 'Свернуть программу Zcash Community Grants', 'Zcash Community Grants бағдарламасын жабу'],
  '[ZIP] Future Dev and Legal Defense Fund': ['Create a future development and legal defense fund', 'Создать фонд развития и правовой защиты', 'Даму және құқықтық қорғау қорын құру'],
  '[ZIP] Zcash Adoption Pool (ZAP)': ['Create the Zcash Adoption Pool', 'Создать Zcash Adoption Pool', 'Zcash Adoption Pool құру'],
  'Maintain ZCG’s existing funding and operations': ['Keep Zcash Community Grants as it is', 'Оставить Zcash Community Grants как есть', 'Zcash Community Grants бағдарламасын өзгеріссіз қалдыру'],
  'Reduce target block time to 20 seconds': ['Cut block time to 20 seconds', 'Сократить время блока до 20 секунд', 'Блок уақытын 20 секундқа дейін қысқарту'],

  'NSM Issuance Smoothing': ['How should new ZEC be issued?', 'Как выпускать новые ZEC?', 'Жаңа ZEC қалай шығарылуы керек?'],
  'NSM Reissuance Start Date': ['When should removed ZEC be reissued?', 'Когда возвращать в оборот изъятые ZEC?', 'Айналымнан алынған ZEC қашан қайта шығарылады?'],
  'Sprout Deprecation': ['When should the old Sprout pool close?', 'Когда закрыть старый пул Sprout?', 'Ескі Sprout пулы қашан жабылады?'],
  'Faster Block Times': ['Make blocks faster?', 'Ускорить блоки?', 'Блоктарды жылдамдату керек пе?'],
  'NU7 Scope and Readiness': ['When should NU7 ship?', 'Когда выпускать NU7?', 'NU7 қашан шығады?'],

  'Smooth issuance curve.': ['Smooth issuance', 'Плавный выпуск', 'Біркелкі шығару'],
  'Do not include issuance smoothing in NU7.': ['Leave it out of NU7', 'Не включать в NU7', 'NU7-ге қоспау'],
  'As soon as possible.': ['As soon as possible', 'Как можно скорее', 'Мүмкіндігінше тез'],
  'February 2027, regardless of the outcome of Q1.': ['February 2027', 'Февраль 2027', '2027 жылғы ақпан'],
  'One year after this poll concludes.': ['A year after this poll', 'Через год после опроса', 'Сауалнамадан бір жыл өткен соң'],
  'Do not set a date to disable v4 transactions.': ['Set no date', 'Не назначать дату', 'Күн белгілемеу'],
  'Delay NU7 until every applicable feature approved in this poll is deemed complete.': ['Wait for every feature', 'Ждать готовности всех функций', 'Барлық функцияны күту'],
  'I do not support this NU7 plan.': ['Don’t support this plan', 'Не поддерживаю план', 'Жоспарды қолдамаймын'],
  'Accept': ['Accept', 'Принять', 'Қабылдау'],
  'Reject - Do Not Support the Proposed Project': ['Reject', 'Отклонить', 'Қабылдамау'],
  'Reject - Would Reconsider in a Future Round at a Lower Amount': ['Reject, ask for less', 'Отклонить, просить меньше', 'Қабылдамау, азырақ сұрау'],
  'Reject': ['Reject', 'Отклонить', 'Қабылдамау'],
  'Abstain': ['Abstain', 'Воздержались', 'Қалыс қалды'],
  'Abstain.': ['Abstain', 'Воздержались', 'Қалыс қалды'],
  'Support': ['Support', 'За', 'Қолдау'],
  'Oppose': ['Oppose', 'Против', 'Қарсы'],
  'Yes.': ['Yes', 'Да', 'Иә'],
  'No.': ['No', 'Нет', 'Жоқ'],
  'Preserve halvings.': ['Keep halvings', 'Сохранить халвинги', 'Халвингтерді сақтау'],
  'February 2031, regardless of the outcome of Q1.': ['February 2031', 'Февраль 2031', '2031 жылғы ақпан'],
  'Immediately at NU7 activation.': ['When NU7 activates', 'При активации NU7', 'NU7 іске қосылғанда'],
  'Ship NU7 as soon as possible, removing any feature that is not implemented by the September 30th deadline.':
    ['Ship soon, drop unfinished parts', 'Скорее, без неготового', 'Тез шығару, дайын емесін алып тастау'],
}

export function chainText(original: string, lang: Lang): string {
  const known = Object.hasOwn(CHAIN, original) ? CHAIN[original][lang === 'en' ? 0 : lang === 'ru' ? 1 : 2] : undefined
  if (known) return known
  const round = /^Q(\d) (\d{4}) Coinholder-Directed Retroactive Grant Program .*Part (\d)/.exec(original)
  if (round) {
    const [, q, year, part] = round
    return { en: `Grants, Q${q} ${year}, part ${part}`, ru: `Гранты, ${q} квартал ${year}, часть ${part}`, kk: `Гранттар, ${year} ж. ${q}‑тоқсан, ${part}‑бөлім` }[lang]
  }
  // "Name — Team — $5,000 USD" or "Name — $5,000 USD (Team)"
  const grant = /^(.+?) — (?:.* — )?\$([\d,.]+) USD/.exec(original)
  return grant ? `${grant[1]}, $${grant[2]}` : original
}
