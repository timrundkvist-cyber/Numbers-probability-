import { bagTotal } from './game.js';

export const COUNTER_TYPES = {
  blue: { label: 'Blue', symbol: 'B' },
  yellow: { label: 'Yellow', symbol: 'Y' },
  red: { label: 'Red', symbol: 'R' },
  green: { label: 'Green', symbol: 'G' }
};

const fractionSteps = ['Count the matching counters.', 'Count all the counters.', 'Put matching over total.'];

export const LEVELS = [
  {
    id: 'likelihood',
    title: 'Likelihood words',
    description: 'Use impossible, even chance, and certain.',
    questions: [
      {
        id: 'no-blue',
        prompt: 'A bag has only red counters. What is the chance of picking a blue counter?',
        visual: { type: 'bag', bag: { red: 3 }, target: 'blue', label: 'The bag' },
        choices: [
          { id: 'impossible', label: 'Impossible' },
          { id: 'even', label: 'Even chance' },
          { id: 'certain', label: 'Certain' }
        ],
        answer: 'impossible',
        hint: 'Are there any blue counters in the bag?',
        explanation: 'There are 0 blue counters. Probability 0 means impossible.',
        strategy: ['Look for blue counters.', 'No blue counters means probability 0.'],
        challenge: {
          prompt: 'What number means it is impossible to pick blue?',
          choices: [
            { id: 'zero', label: '0' },
            { id: 'half', label: '1/2' },
            { id: 'one', label: '1' }
          ],
          answer: 'zero',
          hint: 'Impossible is at the 0 end of the probability scale.',
          explanation: 'Impossible means probability 0.'
        }
      },
      {
        id: 'coin-heads',
        prompt: 'A fair coin has one heads side and one tails side. What is the chance of heads?',
        visual: { type: 'coin' },
        choices: [
          { id: 'impossible', label: 'Impossible' },
          { id: 'even', label: 'Even chance' },
          { id: 'certain', label: 'Certain' }
        ],
        answer: 'even',
        hint: 'Count the heads sides, then count all the sides.',
        explanation: 'Heads is 1 out of 2 equally likely sides. That is 1/2, an even chance.',
        strategy: ['Count heads sides.', 'Count all sides.', 'Compare the two counts.'],
        challenge: {
          prompt: 'What is the probability of heads? Choose the fraction.',
          choices: [
            { id: 'zero', label: '0' },
            { id: 'half', label: '1/2' },
            { id: 'one', label: '1' }
          ],
          answer: 'half',
          hint: 'Heads is 1 side out of 2 sides.',
          explanation: '1 heads side out of 2 total sides gives 1/2.'
        }
      },
      {
        id: 'only-green',
        prompt: 'A bag has only green counters. What is the chance of picking green?',
        visual: { type: 'bag', bag: { green: 2 }, target: 'green', label: 'The bag' },
        choices: [
          { id: 'impossible', label: 'Impossible' },
          { id: 'even', label: 'Even chance' },
          { id: 'certain', label: 'Certain' }
        ],
        answer: 'certain',
        hint: 'Can you pick any color other than green?',
        explanation: 'Every counter is green, so green is certain. Probability 1 means certain.',
        strategy: ['Look at every counter.', 'All counters match, so the probability is 1.'],
        challenge: {
          prompt: 'What number means picking green is certain?',
          choices: [
            { id: 'zero', label: '0' },
            { id: 'half', label: '1/2' },
            { id: 'one', label: '1' }
          ],
          answer: 'one',
          hint: 'Certain is at the 1 end of the probability scale.',
          explanation: 'Certain means probability 1.'
        }
      }
    ]
  },
  {
    id: 'bags',
    title: 'Bag of chances',
    description: 'Find probability with matching outcomes and total outcomes.',
    questions: [
      {
        id: 'two-blue',
        prompt: 'What is the probability of picking a blue counter?',
        visual: { type: 'bag', bag: { blue: 2, yellow: 2 }, target: 'blue', label: 'The bag' },
        choices: [
          { id: 'quarter', label: '1/4' },
          { id: 'half', label: '1/2' },
          { id: 'one', label: '1' }
        ],
        answer: 'half',
        hint: 'There are 2 blue counters and 4 counters altogether.',
        explanation: '2 blue out of 4 total gives 2/4, which simplifies to 1/2.',
        strategy: fractionSteps
      },
      {
        id: 'one-red',
        prompt: 'What is the probability of picking a red counter?',
        visual: { type: 'bag', bag: { red: 1, green: 3 }, target: 'red', label: 'The bag' },
        choices: [
          { id: 'quarter', label: '1/4' },
          { id: 'third', label: '1/3' },
          { id: 'three-quarters', label: '3/4' }
        ],
        answer: 'quarter',
        hint: 'Count red counters first. Then count every counter.',
        explanation: '1 red out of 4 total gives 1/4.',
        strategy: fractionSteps,
        challenge: {
          visual: { type: 'bag', bag: { red: 2, green: 3, blue: 3 }, target: 'red', label: 'The bag' },
          choices: [
            { id: 'eighth', label: '1/8' },
            { id: 'quarter', label: '1/4' },
            { id: 'three-eighths', label: '3/8' }
          ],
          answer: 'quarter',
          hint: 'There are 2 red counters and 8 counters altogether.',
          explanation: '2 red out of 8 total gives 2/8, which simplifies to 1/4.'
        }
      },
      {
        id: 'three-blue',
        prompt: 'What is the probability of picking a blue counter?',
        visual: { type: 'bag', bag: { blue: 3, yellow: 2 }, target: 'blue', label: 'The bag' },
        choices: [
          { id: 'three-fifths', label: '3/5' },
          { id: 'two-fifths', label: '2/5' },
          { id: 'three-halves', label: '3/2' }
        ],
        answer: 'three-fifths',
        hint: 'Use 3 matching counters and 5 total counters.',
        explanation: '3 blue out of 5 total gives 3/5.',
        strategy: fractionSteps,
        challenge: {
          visual: { type: 'bag', bag: { blue: 4, yellow: 2, green: 2 }, target: 'blue', label: 'The bag' },
          choices: [
            { id: 'quarter', label: '1/4' },
            { id: 'half', label: '1/2' },
            { id: 'three-quarters', label: '3/4' }
          ],
          answer: 'half',
          hint: 'There are 4 blue counters and 8 counters altogether.',
          explanation: '4 blue out of 8 total gives 4/8, which simplifies to 1/2.'
        }
      }
    ]
  },
  {
    id: 'compare',
    title: 'Compare and predict',
    description: 'Compare chances and predict about how often something happens.',
    questions: [
      {
        id: 'which-bag',
        prompt: 'Which bag gives a greater chance of picking blue?',
        visual: {
          type: 'compare',
          bags: [
            { label: 'Bag A', bag: { blue: 1, yellow: 3 }, target: 'blue' },
            { label: 'Bag B', bag: { blue: 3, yellow: 1 }, target: 'blue' }
          ]
        },
        choices: [
          { id: 'a', label: 'Bag A' },
          { id: 'b', label: 'Bag B' },
          { id: 'same', label: 'Same chance' }
        ],
        answer: 'b',
        hint: 'Find the blue probability for each bag.',
        explanation: 'Bag A is 1/4 blue. Bag B is 3/4 blue. Three-quarters is greater.',
        strategy: ['Find the probability for Bag A.', 'Find the probability for Bag B.', 'Compare the fractions.'],
        challenge: {
          visual: {
            type: 'compare',
            bags: [
              { label: 'Bag A', bag: { blue: 2, yellow: 2 }, target: 'blue' },
              { label: 'Bag B', bag: { blue: 2, yellow: 3, green: 2 }, target: 'blue' }
            ]
          },
          answer: 'a',
          hint: 'Bag A has 2 blue out of 4. Bag B has 2 blue out of 7.',
          explanation: 'Bag A is 2/4 = 1/2. Bag B is 2/7. One-half is greater than 2/7.'
        }
      },
      {
        id: 'ten-flips',
        prompt: 'A fair coin has an even chance of heads. About how many heads should we expect in 10 flips?',
        visual: { type: 'expectation', left: '1 head out of 2 flips', right: '10 flips' },
        choices: [
          { id: 'two', label: 'About 2' },
          { id: 'five', label: 'About 5' },
          { id: 'ten', label: 'About 10' }
        ],
        answer: 'five',
        hint: 'Find one-half of 10.',
        explanation: 'The probability is 1/2. One-half of 10 is 5, so about 5 heads is expected.',
        strategy: ['Write the probability as a fraction.', 'Multiply it by the number of trials.'],
        challenge: {
          prompt: 'A bag has 1 blue and 3 yellow counters. About how many blue should we expect in 20 picks?',
          visual: { type: 'expectation', left: '1 blue out of 4 picks', right: '20 picks' },
          hint: 'Find one-quarter of 20.',
          explanation: 'The probability is 1/4. One-quarter of 20 is 5.'
        }
      },
      {
        id: 'same-colors',
        prompt: 'One counter is picked without looking. Which color is more likely?',
        visual: { type: 'bag', bag: { red: 2, blue: 2 }, label: 'The bag' },
        choices: [
          { id: 'red', label: 'Red' },
          { id: 'blue', label: 'Blue' },
          { id: 'same', label: 'Same chance' }
        ],
        answer: 'same',
        hint: 'Count red and blue counters.',
        explanation: 'Red is 2/4 and blue is 2/4. Both colors have the same chance.',
        strategy: ['Count each color.', 'Compare the counts out of the same total.'],
        challenge: {
          visual: { type: 'bag', bag: { red: 2, blue: 3, green: 4 }, label: 'The bag' },
          choices: [
            { id: 'red', label: 'Red' },
            { id: 'blue', label: 'Blue' },
            { id: 'green', label: 'Green' }
          ],
          answer: 'green',
          hint: 'Which color has the most counters?',
          explanation: 'Green has 4 out of 9 counters. Red has 2 and blue has 3, so green is most likely.'
        }
      }
    ]
  },
  {
    id: 'lab',
    title: 'Experiment lab',
    description: 'Draw counters and compare experimental with theoretical probability.',
    type: 'lab',
    questions: []
  }
];

export const LAB_BAGS = [
  {
    id: 'equal',
    name: 'Even chance bag',
    bag: { blue: 1, yellow: 1 },
    target: 'blue',
    predictions: [
      { id: 'zero', label: '0' },
      { id: 'half', label: '1/2' },
      { id: 'one', label: '1' }
    ],
    answer: 'half'
  },
  {
    id: 'quarter',
    name: 'One-in-four bag',
    bag: { blue: 1, yellow: 3 },
    target: 'blue',
    predictions: [
      { id: 'quarter', label: '1/4' },
      { id: 'half', label: '1/2' },
      { id: 'one', label: '1' }
    ],
    answer: 'quarter'
  },
  {
    id: 'sevenths',
    name: 'Two-in-seven bag',
    bag: { blue: 2, yellow: 3, green: 2 },
    target: 'blue',
    predictions: [
      { id: 'two-sevenths', label: '2/7' },
      { id: 'three-sevenths', label: '3/7' },
      { id: 'one', label: '1' }
    ],
    answer: 'two-sevenths'
  }
];

export function describeBag(bag) {
  bagTotal(bag);
  return Object.entries(bag)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => {
      const label = COUNTER_TYPES[id]?.label.toLowerCase() || id;
      return `${count} ${label} ${count === 1 ? 'counter' : 'counters'}`;
    })
    .join(', ');
}

export function getQuestion(levelIndex, questionIndex, supportLevel = 'core') {
  const question = LEVELS[levelIndex]?.questions[questionIndex];
  if (!question) return null;
  const { challenge, ...base } = question;
  return supportLevel === 'stretch' && challenge ? { ...base, ...challenge } : base;
}

export function getNextLevelIndex(progress) {
  const completed = Array.isArray(progress?.completedLevels) ? progress.completedLevels : [];
  return LEVELS.findIndex((level) => !completed.includes(level.id));
}
