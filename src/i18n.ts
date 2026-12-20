export type Lang = 'en' | 'ru' | 'kk'
export const LANGS: Record<Lang, string> = { en: 'English', ru: 'Русский', kk: 'Қазақша' }

const en = {
  upNext: 'Up next', voteFor: (o: string) => `Vote: ${o}`, startOwn: 'Start a community',
  home: 'Vote', vote: 'Vote', polls: 'Polls', community: 'Community', landTitle: 'Your community’s voice in Zcash', landText: 'Vote in secret on Zcash’s real questions. One member, one vote. Every result can be recounted by anyone.', getStarted: 'Get started', checkReal: 'Check a real result',
  coinHolders: 'Coin holders', whoSupports: 'Who supported it', yourCommunity: 'Your community', landSource: 'Support in November 2026, without abstentions.', panelsNote: 'Without abstentions. Communities as published by',
  keyNote: 'No email, no password. Your key stays on this device.', haveAccount: 'I already have an account', haveAccountText: 'On your other device: Settings, then “Show link”.', pasteLink: 'Account link',
  communityExample: 'Zcash Kazakhstan', joinText: 'Vote on Zcash together, in secret.',
  skip: 'Skip', next: 'Next question', seePolls: 'See polls', allDone: 'You’ve answered everything.', holdersNow: 'Coin holders are voting now', holdersPast: 'Coin holders’ results',
  tryDemo: 'Try with demo members', demoGroup: 'Demo community', badLink: 'This link doesn’t work',
  yourVote: 'Your vote', holdToSee: 'Hold to see it. Saved only here.', voteFinal: (names: string[]) => `Final once sent. Only ${new Intl.ListFormat('en').format(names)} together could unseal it.`,
  lost: 'Your vote didn’t arrive', sendAgain: 'Send again', mineOther: 'Another vote was sent from your account', counted: 'Counted', leftOut: 'Left out', late: 'This vote started before you joined.',
  unanimous: (o: string) => `Everyone chose “${o}”, so this result shows every vote.`,
  refusedMissing: 'Some votes are missing, so this device won’t open the result.', refusedEarly: 'This vote isn’t over yet, so this device won’t open the result.', refusedChanged: 'The votes have changed since this device opened them.',
  sameOptions: 'Two options are the same', nameTaken: 'Someone here already has this name', saved: 'Saved', renameNote: 'A new name is used in communities you join from now on.', noNet: 'No connection. This page may be out of date.', leaveKey: 'A vote still needs you to open it. Press again to leave',
  openNote: 'ZEC holders vote in the Zodl, Zkool or Vizor wallet. Totals stay sealed until the end.',
  askGroup: 'Vote with my community', fund: (name: string, sum: string) => `Fund ${name} with ${sum}?`, opinion: 'not an official Zcash vote', zcashOpen: 'Voting now', fromZcash: 'A question from a Zcash vote', forum: 'Forum', application: 'Application', readMore: 'Read more',
  funded: 'Funded', notFunded: 'Not funded', rule: 'Funded: at least 420,000 ZEC voted, more than half in favour, abstentions aside.', decisions: (a: number, b: number) => `${a} of ${b} decisions match the announcement`, failedAt: (names: string) => `Wrong: ${names}`,
  onPhone: 'Check on your phone',
  recount: 'Recount the votes', recountOne: 'Recount one grant from its encrypted votes', recountWhy: 'First announced as “Abstain”, then corrected to funded.', adding: (a: string, b: string) => `Adding ${a} of ${b} encrypted votes`, recounted: (n: string) => `${n} encrypted votes add up to the result`, recountBad: 'The encrypted votes don’t add up to the result',
  sampled: (a: number, b: number) => `${a} of ${b} random votes found on the chain`, notSampled: 'No server could show the original blocks just now.', recountLimits: 'Doesn’t check who was allowed to vote.',
  groups: 'Communities', settings: 'Settings', toDo: (n: number) => `${n} to do`,
  needsYou: 'Needs you', inProgress: 'In progress', finished: 'Finished', noGroups: 'No communities yet', loading: 'Loading…',
  // groups
  group: 'Community', newGroup: 'New community', groupName: 'Community name', yourName: 'Your name', create: 'Create', join: 'Join', joinAs: 'Join this community', people: (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`,
  invite: 'Invite', addDemo: 'Add demo members', demo: 'demo', you: 'you', leave: 'Leave community', leaveSure: 'Press again to leave', done: 'Done',
  needThree: (n: number) => `Invite ${n} more to start voting`,
  // votes
  newVote: 'New poll', ask: 'Question', options: 'Options', option: (n: number) => `Option ${n}`, addOption: 'Add option', remove: 'Remove', ends: 'Ends in', hour: '1 hour', day: '1 day', days: '3 days', week: '1 week',
  holders: 'Who opens the result', holdersHint: 'Choose 3 people you trust. All of them must confirm.', start: 'Start poll',
  stVote: 'Vote', stVoted: 'You voted', stOpen: 'Open', stKey: 'Open result', stWaiting: 'Waiting', stFew: 'Too few votes',
  voted: (a: number, b: number) => `${a} of ${b} voted`, minutesLeft: (n: number) => `${n} min left`, hoursLeft: (n: number) => `${n} h left`, daysLeft: (n: number) => `${n} d left`,
  closed: 'Closed', castVote: 'Vote', closeNow: 'Close vote', fewText: 'At least 3 votes are needed, so that a result can’t give anyone away.',
  waitingFor: (names: string) => `Waiting to open the result: ${names}`, hasVoted: 'Voted', notVoted: 'Not yet',
  good: 'Recounted on this device', bad: 'The count doesn’t add up', mineIn: 'Your vote is counted', mineOut: 'Your vote was left out', skipped: (n: number) => `${n} invalid left out`, tie: 'Tie', checking: 'Checking…',
  votes: (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`,
  // Zcash votes
  questions: (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`, until: (d: string) => `until ${d}`, search: 'Search',
  checkingOf: (a: number, b: number) => `Checking ${a} of ${b}`, allGood: (n: number) => `All ${n} totals are correct`,
  proofs: (a: number, b: number) => `Opened by ${a} of ${b} operators`, servers: (a: number, b: number) => `${a} of ${b} servers agree`, signed: (names: string) => `Signed by ${names}`, unsigned: 'No valid signature',
  limits: 'This doesn’t prove that every ballot was included.', offline: 'Can’t reach the server', retry: 'Try again',
  // settings
  language: 'Language', save: 'Save', moveTitle: 'Use on another device', moveText: 'Anyone with this link can vote as you.', showLink: 'Show link', restoreTitle: (name: string) => `Continue as ${name}?`, restoreText: 'This replaces the account on this device.', restore: 'Continue',
  prototype: 'Prototype. Not for official elections.',
  copy: 'Copy link', copied: 'Copied', failed: 'Something went wrong', missing: 'Not found',
}

const plural = (n: number, one: string, few: string, many: string) =>
  ({ one, few } as Record<string, string>)[new Intl.PluralRules('ru').select(n)] ?? many

const ru: typeof en = {
  upNext: 'Дальше', voteFor: (o) => `Голосовать: ${o}`, startOwn: 'Создать сообщество',
  home: 'Голосовать', vote: 'Голосовать', polls: 'Опросы', community: 'Сообщество', landTitle: 'Голос вашего сообщества в Zcash', landText: 'Тайно голосуйте по реальным вопросам Zcash. Один участник, один голос. Любой результат может пересчитать каждый.', getStarted: 'Начать', checkReal: 'Проверить результат',
  coinHolders: 'Владельцы монет', whoSupports: 'Кто поддержал', yourCommunity: 'Ваше сообщество', landSource: 'Поддержка в ноябре 2026, без воздержавшихся.', panelsNote: 'Без воздержавшихся. Сообщества по данным',
  keyNote: 'Без почты и пароля. Ключ остаётся на этом устройстве.', haveAccount: 'У меня уже есть аккаунт', haveAccountText: 'На другом устройстве: «Настройки», затем «Показать ссылку».', pasteLink: 'Ссылка на аккаунт',
  communityExample: 'Zcash Kazakhstan', joinText: 'Голосуйте по вопросам Zcash вместе и тайно.',
  skip: 'Пропустить', next: 'Следующий вопрос', seePolls: 'Смотреть опросы', allDone: 'Вы ответили на всё.', holdersNow: 'Владельцы монет голосуют сейчас', holdersPast: 'Результаты владельцев монет',
  tryDemo: 'Попробовать с демо-участниками', demoGroup: 'Демо-сообщество', badLink: 'Эта ссылка не работает',
  yourVote: 'Ваш голос', holdToSee: 'Держите, чтобы увидеть. Сохранено только здесь.', voteFinal: (names) => `Изменить потом нельзя. Вскрыть голос могут только вместе: ${names.join(', ')}.`,
  lost: 'Ваш голос не дошёл', sendAgain: 'Отправить ещё раз', mineOther: 'С вашего аккаунта отправлен другой голос', counted: 'Учтён', leftOut: 'Не учтён', late: 'Это голосование началось до того, как вы вступили.',
  unanimous: (o) => `Все выбрали «${o}», поэтому результат раскрывает каждый голос.`,
  refusedMissing: 'Часть голосов пропала, поэтому это устройство не откроет результат.', refusedEarly: 'Голосование ещё не закончилось, поэтому это устройство не откроет результат.', refusedChanged: 'Голоса изменились после того, как это устройство их открыло.',
  sameOptions: 'Два варианта совпадают', nameTaken: 'Это имя здесь уже занято', saved: 'Сохранено', renameNote: 'Новое имя появится в сообществах, в которые вы вступите позже.', noNet: 'Нет связи. Страница могла устареть.', leaveKey: 'Вы ещё нужны, чтобы открыть результат. Нажмите ещё раз, чтобы выйти',
  openNote: 'Владельцы ZEC голосуют в кошельках Zodl, Zkool или Vizor. Итоги запечатаны до конца.',
  askGroup: 'Голосовать с сообществом', fund: (name, sum) => `Выделить ${name} ${sum}?`, opinion: 'не официальное голосование Zcash', zcashOpen: 'Голосуют сейчас', fromZcash: 'Вопрос из голосования Zcash', forum: 'Форум', application: 'Заявка', readMore: 'Подробнее',
  funded: 'Одобрен', notFunded: 'Не одобрен', rule: 'Одобрен: не менее 420 000 ZEC и больше половины за, без воздержавшихся.', decisions: (a, b) => `Решения совпадают с объявлением: ${a} из ${b}`, failedAt: (names) => `Неверно: ${names}`,
  onPhone: 'Проверить на телефоне',
  recount: 'Пересчитать голоса', recountOne: 'Пересчитать один грант по зашифрованным голосам', recountWhy: 'Сначала объявили «Воздержались», потом исправили: одобрен.', adding: (a, b) => `Складываем зашифрованные голоса: ${a} из ${b}`, recounted: (n) => `Зашифрованные голоса (${n}) сходятся с результатом`, recountBad: 'Зашифрованные голоса не сходятся с результатом',
  sampled: (a, b) => `Случайные голоса найдены в блокчейне: ${a} из ${b}`, notSampled: 'Сейчас ни один сервер не показал исходные блоки.', recountLimits: 'Право голоса не проверяется.',
  groups: 'Сообщества', settings: 'Настройки', toDo: (n) => `Ждут вас: ${n}`,
  needsYou: 'Ждут вас', inProgress: 'Идут', finished: 'Завершены', noGroups: 'Пока нет сообществ', loading: 'Загрузка…',
  group: 'Сообщество', newGroup: 'Новое сообщество', groupName: 'Название сообщества', yourName: 'Ваше имя', create: 'Создать', join: 'Вступить', joinAs: 'Вступить в сообщество', people: (n) => `${n} ${plural(n, 'участник', 'участника', 'участников')}`,
  invite: 'Пригласить', addDemo: 'Добавить демо-участников', demo: 'демо', you: 'вы', leave: 'Выйти из сообщества', leaveSure: 'Нажмите ещё раз, чтобы выйти', done: 'Готово',
  needThree: (n) => `Чтобы голосовать, пригласите ещё ${n}`,
  newVote: 'Новый опрос', ask: 'Вопрос', options: 'Варианты', option: (n) => `Вариант ${n}`, addOption: 'Добавить вариант', remove: 'Убрать', ends: 'Длится', hour: '1 час', day: '1 день', days: '3 дня', week: '1 неделю',
  holders: 'Кто откроет результат', holdersHint: 'Выберите троих, кому доверяете. Подтвердить должны все.', start: 'Начать опрос',
  stVote: 'Голосовать', stVoted: 'Вы проголосовали', stOpen: 'Идёт', stKey: 'Открыть результат', stWaiting: 'Ожидание', stFew: 'Мало голосов',
  voted: (a, b) => `Голосов: ${a} из ${b}`, minutesLeft: (n) => `ещё ${n} мин`, hoursLeft: (n) => `ещё ${n} ч`, daysLeft: (n) => `ещё ${n} дн.`,
  closed: 'Закрыто', castVote: 'Проголосовать', closeNow: 'Завершить', fewText: 'Нужно хотя бы 3 голоса, чтобы результат никого не выдал.',
  waitingFor: (names) => `Чтобы открыть результат, ждём: ${names}`, hasVoted: 'Голос есть', notVoted: 'Ещё нет',
  good: 'Пересчитано на этом устройстве', bad: 'Подсчёт не сходится', mineIn: 'Ваш голос учтён', mineOut: 'Ваш голос не учли', skipped: (n) => `Неверные голоса: ${n}`, tie: 'Поровну', checking: 'Проверяем…',
  votes: (n) => `${n} ${plural(n, 'голос', 'голоса', 'голосов')}`,
  questions: (n) => `${n} ${plural(n, 'вопрос', 'вопроса', 'вопросов')}`, until: (d) => `до ${d}`, search: 'Поиск',
  checkingOf: (a, b) => `Проверяем: ${a} из ${b}`, allGood: (n) => `Все итоги верны: ${n}`,
  proofs: (a, b) => `Открыли ${a} из ${b} операторов`, servers: (a, b) => `Серверы согласны: ${a} из ${b}`, signed: (names) => `Подпись: ${names}`, unsigned: 'Нет верной подписи',
  limits: 'Это не доказывает, что учтён каждый бюллетень.', offline: 'Сервер недоступен', retry: 'Ещё раз',
  language: 'Язык', save: 'Сохранить', moveTitle: 'Открыть на другом устройстве', moveText: 'Любой, у кого есть эта ссылка, сможет голосовать за вас.', showLink: 'Показать ссылку', restoreTitle: (name) => `Продолжить как ${name}?`, restoreText: 'Это заменит аккаунт на этом устройстве.', restore: 'Продолжить',
  prototype: 'Прототип. Не для официальных выборов.',
  copy: 'Копировать', copied: 'Готово', failed: 'Что-то пошло не так', missing: 'Не найдено',
}

const kk: typeof en = {
  upNext: 'Келесі', voteFor: (o) => `Дауыс беру: ${o}`, startOwn: 'Қауымдастық құру',
  home: 'Дауыс беру', vote: 'Дауыс беру', polls: 'Сауалнамалар', community: 'Қауымдастық', landTitle: 'Қауымдастығыңыздың Zcash-тегі дауысы', landText: 'Zcash-тің нақты сұрақтарына жасырын дауыс беріңіз. Бір мүше, бір дауыс. Кез келген нәтижені әркім қайта санай алады.', getStarted: 'Бастау', checkReal: 'Нәтижені тексеру',
  coinHolders: 'Монета иелері', whoSupports: 'Кім қолдады', yourCommunity: 'Сіздің қауымдастық', landSource: '2026 жылғы қарашадағы қолдау, қалыс қалғандарсыз.', panelsNote: 'Қалыс қалғандарсыз. Қауымдастықтар дерегі:',
  keyNote: 'Пошта да, құпиясөз де жоқ. Кілт осы құрылғыда қалады.', haveAccount: 'Менде аккаунт бар', haveAccountText: 'Басқа құрылғыда: «Баптаулар», содан кейін «Сілтемені көрсету».', pasteLink: 'Аккаунт сілтемесі',
  communityExample: 'Zcash Kazakhstan', joinText: 'Zcash сұрақтарына бірге, жасырын дауыс беріңіз.',
  skip: 'Өткізіп жіберу', next: 'Келесі сұрақ', seePolls: 'Сауалнамаларды көру', allDone: 'Бәріне жауап бердіңіз.', holdersNow: 'Монета иелері қазір дауыс беруде', holdersPast: 'Монета иелерінің нәтижелері',
  tryDemo: 'Демо мүшелермен көру', demoGroup: 'Демо қауымдастық', badLink: 'Бұл сілтеме жұмыс істемейді',
  yourVote: 'Сіздің дауысыңыз', holdToSee: 'Көру үшін басып тұрыңыз. Тек осында сақталған.', voteFinal: (names) => `Кейін өзгертуге болмайды. Дауысты тек бірігіп аша алады: ${names.join(', ')}.`,
  lost: 'Дауысыңыз жетпеді', sendAgain: 'Қайта жіберу', mineOther: 'Аккаунтыңыздан басқа дауыс жіберілген', counted: 'Есептелді', leftOut: 'Есептелмеді', late: 'Бұл дауыс беру сіз қосылғанға дейін басталған.',
  unanimous: (o) => `Бәрі «${o}» таңдады, сондықтан нәтиже әр дауысты көрсетеді.`,
  refusedMissing: 'Кейбір дауыстар жоқ, сондықтан бұл құрылғы нәтижені ашпайды.', refusedEarly: 'Дауыс беру әлі аяқталған жоқ, сондықтан бұл құрылғы нәтижені ашпайды.', refusedChanged: 'Бұл құрылғы ашқаннан кейін дауыстар өзгерген.',
  sameOptions: 'Екі нұсқа бірдей', nameTaken: 'Бұл ат мұнда бұрыннан бар', saved: 'Сақталды', renameNote: 'Жаңа ат кейін қосылатын қауымдастықтарда көрінеді.', noNet: 'Байланыс жоқ. Бет ескірген болуы мүмкін.', leaveKey: 'Нәтижені ашу үшін сіз әлі керексіз. Шығу үшін тағы басыңыз',
  openNote: 'ZEC иелері Zodl, Zkool немесе Vizor әмиянында дауыс береді. Қорытынды соңына дейін жабық.',
  askGroup: 'Қауымдастықпен дауыс беру', fund: (name, sum) => `${name}: ${sum} бөлу керек пе?`, opinion: 'Zcash-тің ресми дауысы емес', zcashOpen: 'Қазір дауыс беруде', fromZcash: 'Zcash дауысындағы сұрақ', forum: 'Форум', application: 'Өтінім', readMore: 'Толығырақ',
  funded: 'Мақұлданды', notFunded: 'Мақұлданбады', rule: 'Мақұлданды: кемінде 420 000 ZEC және жартысынан көбі қолдаған, қалыс қалғандарсыз.', decisions: (a, b) => `Хабарландыруға сай шешімдер: ${a} / ${b}`, failedAt: (names) => `Қате: ${names}`,
  onPhone: 'Телефонда тексеру',
  recount: 'Дауыстарды қайта санау', recountOne: 'Бір грантты шифрланған дауыстардан қайта санау', recountWhy: 'Алдымен «Қалыс қалды» деп жарияланып, кейін түзетілді: мақұлданды.', adding: (a, b) => `Шифрланған дауыстарды қосудамыз: ${a} / ${b}`, recounted: (n) => `${n} шифрланған дауыс нәтижеге сәйкес`, recountBad: 'Шифрланған дауыстар нәтижеге сәйкес емес',
  sampled: (a, b) => `Кездейсоқ дауыстар блокчейннен табылды: ${a} / ${b}`, notSampled: 'Қазір бірде-бір сервер бастапқы блоктарды көрсете алмады.', recountLimits: 'Дауыс беру құқығы тексерілмейді.',
  groups: 'Қауымдастықтар', settings: 'Баптаулар', toDo: (n) => `Сізді күтуде: ${n}`,
  needsYou: 'Сізді күтуде', inProgress: 'Жүріп жатыр', finished: 'Аяқталды', noGroups: 'Әзірге қауымдастық жоқ', loading: 'Жүктелуде…',
  group: 'Қауымдастық', newGroup: 'Жаңа қауымдастық', groupName: 'Қауымдастық атауы', yourName: 'Атыңыз', create: 'Құру', join: 'Қосылу', joinAs: 'Қауымдастыққа қосылу', people: (n) => `${n} мүше`,
  invite: 'Шақыру', addDemo: 'Демо мүшелер қосу', demo: 'демо', you: 'сіз', leave: 'Қауымдастықтан шығу', leaveSure: 'Шығу үшін тағы басыңыз', done: 'Дайын',
  needThree: (n) => `Дауыс беру үшін тағы ${n} адам шақырыңыз`,
  newVote: 'Жаңа сауалнама', ask: 'Сұрақ', options: 'Нұсқалар', option: (n) => `${n}-нұсқа`, addOption: 'Нұсқа қосу', remove: 'Алып тастау', ends: 'Ұзақтығы', hour: '1 сағат', day: '1 күн', days: '3 күн', week: '1 апта',
  holders: 'Нәтижені кім ашады', holdersHint: 'Сенетін үш адамды таңдаңыз. Бәрі растауы керек.', start: 'Сауалнаманы бастау',
  stVote: 'Дауыс беру', stVoted: 'Дауыс бердіңіз', stOpen: 'Ашық', stKey: 'Нәтижені ашу', stWaiting: 'Күтілуде', stFew: 'Дауыс аз',
  voted: (a, b) => `Дауыстар: ${a} / ${b}`, minutesLeft: (n) => `${n} мин қалды`, hoursLeft: (n) => `${n} сағ қалды`, daysLeft: (n) => `${n} күн қалды`,
  closed: 'Жабық', castVote: 'Дауыс беру', closeNow: 'Аяқтау', fewText: 'Нәтиже ешкімді әшкерелемеуі үшін кемінде 3 дауыс керек.',
  waitingFor: (names) => `Нәтижені ашуын күтудеміз: ${names}`, hasVoted: 'Дауыс берді', notVoted: 'Әлі жоқ',
  good: 'Осы құрылғыда қайта саналды', bad: 'Санақ сәйкес емес', mineIn: 'Дауысыңыз есептелді', mineOut: 'Дауысыңыз есепке алынбады', skipped: (n) => `Жарамсыз дауыстар: ${n}`, tie: 'Тең', checking: 'Тексерудеміз…',
  votes: (n) => `${n} дауыс`,
  questions: (n) => `${n} сұрақ`, until: (d) => `${d} дейін`, search: 'Іздеу',
  checkingOf: (a, b) => `Тексерудеміз: ${a} / ${b}`, allGood: (n) => `Барлық ${n} қорытынды дұрыс`,
  proofs: (a, b) => `Ашқан операторлар: ${a} / ${b}`, servers: (a, b) => `Серверлер келіседі: ${a} / ${b}`, signed: (names) => `Қолы: ${names}`, unsigned: 'Жарамды қолтаңба жоқ',
  limits: 'Бұл әр бюллетеньнің есепке алынғанын дәлелдемейді.', offline: 'Сервер қолжетімсіз', retry: 'Қайталау',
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

export type Tone = 'yes' | 'no' | 'less' | 'none' | 'a' | 'b' | 'c' | 'd' | 'e'
const TONES: [Tone, string[]][] = [['yes', ['Accept', 'Support', 'Yes.']], ['no', ['Reject - Do Not Support the Proposed Project', 'Reject', 'Oppose', 'No.']],
  ['less', ['Reject - Would Reconsider in a Future Round at a Lower Amount']], ['none', ['Abstain', 'Abstain.']]]
/** An answer's colour: the same for "yes", "no" and abstaining everywhere, in any language; others go by their place. */
export const tone = (text: string, index: number): Tone =>
  TONES.find(([, originals]) => originals.some((o) => o === text || CHAIN[o].includes(text)))?.[0] ?? (['a', 'b', 'c', 'd', 'e'] as const)[index % 5]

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
