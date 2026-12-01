// All user-facing text lives here, so the UI can be localized later.

export const S = {
  appTitle: 'Croupier Trainer',
  appTagline: 'Sharpen your dealing skills, one drill at a time.',

  back: 'Back',
  start: 'Start',
  again: 'Again',
  ok: 'OK',
  exit: 'Exit',
  loading: 'Loading…',

  menu: {
    roulette: { title: 'Roulette', description: 'Picture bets, call bets, payouts' },
    pictureBets: { title: 'Picture Bets', description: 'Practice and reference' },
    practice: { title: 'Practice', description: 'Read the layout, call the payout' },
    reference: { title: 'Reference', description: 'All picture bets with payouts' },
    callBets: { title: 'Call Bets', description: 'Voisins, Tiers, neighbours and more' },
    callPractice: { title: 'Practice', description: 'Count the change and the win' },
    callReference: { title: 'Reference', description: 'Call bets and their layouts' },
    payouts: { title: 'Payouts', description: 'Random chips around a number' },
    payoutsPractice: { title: 'Practice', description: 'Count the total payout' },
    payoutsReference: { title: 'Reference', description: 'Payouts per bet' },
  },

  payouts: {
    minChips: 'Min chips',
    maxChips: 'Max chips',
    questions: 'Questions',
    time: 'Time per question (s)',
    noTimer: 'No timer',
    prompt: 'Payout?',
    pictureAlt: 'Chips around the winning number',
    label: (n) => `${n} chips`,
  },

  baccarat: {
    menu: { title: 'Baccarat', description: 'Punto Banco dealing' },
    simulation: { title: 'Simulation', description: 'Deal the shoe: draw, stand, call the winner' },
    reference: { title: 'Reference', description: 'Drawing rules' },
    decks: 'Decks',
    rounds: 'Rounds',
    wholeShoe: 'Whole shoe',
    time: 'Time per decision (s)',
    noTimer: 'No timer',
    showTotals: 'Show totals',
    showTotalsHint: 'Hand totals above the cards',
    player: 'Player',
    banker: 'Banker',
    stand: 'Stand',
    draw: 'Draw',
    natural: 'Natural',
    tie: 'Tie',
    winner: 'Winner',
    round: 'Round',
    actions: {
      natural: 'Natural',
      'player-stand': 'Player stands',
      'player-draw': 'Player draws',
      'banker-stand': 'Banker stands',
      'banker-draw': 'Banker draws',
      'win-player': 'Player wins',
      'win-banker': 'Banker wins',
      tie: 'Tie',
    },
    correctIs: (action) => `Correct: ${action}`,
    timeUp: 'Time is up',
    decisionsCorrect: 'decisions correct',
    statRounds: 'Rounds',
    statMistakes: 'Mistakes',
    avgDecision: 'Avg per decision',
    noAnswer: 'no answer',
  },

  comingSoon: {
    title: 'Coming soon',
    text: 'This section is not ready yet.',
  },

  callBets: {
    level: 'Difficulty',
    levels: { basic: 'Basic', advanced: 'Advanced' },
    levelHints: {
      basic: 'One bet',
      advanced: 'Two bets, even or uneven',
    },
    questions: 'Questions',
    time: 'Time per question (s)',
    noTimer: 'No timer',
    specials: 'Include special bets',
    specialsHint: 'Finales, The twins, The mirrors',
    racetrack: 'Show racetrack',
    racetrackHint: 'Wheel order with the winning number marked',
    chip: 'Chip',
    cash: 'Cash',
    number: 'Number',
    change: 'Change',
    win: 'Win',
    promptLabel: 'Change and win, in chips',
    answer: (change, win) => `Change ${change} · Win ${win}`,
    changeLine: (cashChips, placed, change) => `Change: ${cashChips} − ${placed} placed = ${change}`,
    winLine: (number, parts, total) =>
      `Win on ${number}: ${parts.map((x) => `${x.chips}×${x.payout}`).join(' + ')} = ${total}`,
  },

  betNames: {
    straight: 'Straight up',
    split: 'Split',
    corner: 'Corner',
    street: 'Street',
    sixline: 'Six line',
  },

  reference: {
    count: (n) => `${n} picture ${n === 1 ? 'bet' : 'bets'}`,
    show: 'Show',
    pools: { basic: 'Basic', advanced: 'Advanced', all: 'All' },
    sort: 'Sort by',
    sorts: { name: 'Name', payout: 'Payout' },
    advanced: 'Adv',
    payout: 'Payout',
    close: 'Close',
    prev: 'Previous',
    next: 'Next',
    empty: 'There are no picture bets in this set yet.',
  },

  run: {
    exitTitle: 'Leave this run?',
    exitText: 'Your answers in this run will not be saved.',
    exitConfirm: 'Leave',
    exitCancel: 'Keep going',
    correct: 'Correct',
    timeUp: 'Time is up',
    correctAnswer: 'Correct answer',
    backspace: 'Delete',
    tapToContinue: 'Tap to continue',
  },

  results: {
    title: 'Results',
    correct: 'correct',
    totalTime: 'Total time',
    avgTime: 'Avg per question',
    mistakes: 'Mistakes',
    noMistakes: 'No mistakes. Clean run!',
    you: 'You',
    answer: 'Correct',
    timedOut: 'time up',
  },

  errors: {
    notFound: 'Page not found.',
  },

  pictureBets: {
    format: 'Format',
    formats: {
      'picture-payout': 'Picture → Payout',
      'picture-name': 'Picture → Name',
      'name-payout': 'Name → Payout',
    },
    formatHints: {
      'picture-payout': 'See the layout, type the payout',
      'picture-name': 'See the layout, pick its name',
      'name-payout': 'See the name, type the payout',
    },
    pool: 'Picture bets',
    pools: { basic: 'Basic only', all: 'Basic + Advanced' },
    questions: 'Questions',
    useAll: 'Use all',
    time: 'Time per question (s)',
    noTimer: 'No timer',
    improper: 'Use improper bets',
    improperHint: 'Chips of one bet type are moved and stacked between positions',
    improperOnly: 'Available for Picture → Payout only',
    poolEmpty: 'There are no picture bets in this set yet.',
    quizTooSmall: (n) => `Picture → Name needs at least 4 picture bets (this set has ${n}).`,
    promptPayout: 'Payout?',
    promptName: 'Which picture bet is this?',
    nameKicker: 'Picture bet',
    pictureAlt: 'Roulette picture bet',
    loadFailed: 'Could not load picture bets data.',
  },
};

export function formatSeconds(ms) {
  const s = ms / 1000;
  if (s < 60) return `${s.toFixed(1)} s`;
  const m = Math.floor(s / 60);
  const rest = Math.round(s - m * 60);
  return `${m}:${String(rest).padStart(2, '0')}`;
}
