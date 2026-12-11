import { ChapterData } from '../../types/math';

export const ch13: ChapterData = {
  id: 'ch13',
  number: 13,
  part: 'Part II',
  title: 'Probability',
  subtitle: 'Conditional probability, multiplication theorem, independent events, total probability theorem, and Bayes’ theorem.',
  pucWeightage: '9–12 Marks',
  examBlueprint: ['1M Conditional P(A|B)', '2M Independent Events', '3M Bayes’ Theorem / Total Probability'],
  lastMinutePoints: [
    'Conditional Probability: $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$ ($P(B) \\ne 0$).',
    'Independent Events: $P(A \\cap B) = P(A) \\cdot P(B)$. Note: "Independent" is NOT the same as "Mutually Exclusive" ($P(A \\cap B) = 0$)!',
    'If $A$ and $B$ are independent, then $(A, B\')$, $(A\', B)$, and $(A\', B\')$ are ALSO independent: $P(\\text{at least one}) = 1 - P(A\')P(B\')$.',
    'Bayes’ Theorem (Guaranteed 3M/5M!): Define $E_1, E_2, \\dots$ (the causes/bags/machines) and $A$ (the observed event). Write $P(E_i|A) = \\frac{P(E_i)P(A|E_i)}{\\sum P(E_j)P(A|E_j)}$.',
  ],
  formulaSheet: [
    {
      heading: 'Conditional Probability & Multiplication Rule',
      items: [
        {
          title: 'Conditional Probability & Addition Rule',
          formula: 'P(A|B) = \\frac{P(A \\cap B)}{P(B)}, \\qquad P(A \\cup B) = P(A) + P(B) - P(A \\cap B)',
        },
        {
          title: 'Independent Events',
          formula: 'P(A \\cap B) = P(A)P(B), \\qquad P(\\text{at least one of } A, B) = 1 - P(A\')P(B\')',
        },
      ],
    },
    {
      heading: 'Total Probability & Bayes’ Theorem',
      items: [
        {
          title: 'Theorem of Total Probability',
          formula: 'P(A) = \\sum_{i=1}^n P(E_i) P(A|E_i)',
        },
        {
          title: 'Bayes’ Theorem (3M / 5M Favorite)',
          formula: 'P(E_i | A) = \\frac{P(E_i) P(A|E_i)}{\\sum_{j=1}^n P(E_j) P(A|E_j)}',
          examTip: 'Always check that $P(E_1) + P(E_2) + \\dots + P(E_n) = 1$ before plugging into Bayes’ formula.',
        },
      ],
    },
    {
      heading: 'Random Variables & Probability Distributions',
      items: [
        {
          title: 'Probability Distribution of X',
          formula: 'p_i \\ge 0, \\qquad \\sum p_i = 1',
          examTip: 'A table is NOT a probability distribution if any $p_i < 0$ or the total is not exactly 1.',
        },
        {
          title: 'Mean & Variance of a Random Variable X',
          formula: '\\mu = E(X) = \\sum x_i p_i, \\qquad \\text{Var}(X) = E(X^2) - [E(X)]^2 = \\sum x_i^2 p_i - \\mu^2',
        },
      ],
    },
  ],
  flowchart: {
    title: 'Chapter 13 Revision Flowchart — Probability',
    subtitle: 'Quickly distinguish Conditional, Independent, and Bayes’ Theorem problems.',
    columns: 3,
    nodes: [
      { id: 'n1', label: 'Probability Problem', sublabel: 'Identify structure', type: 'start', row: 0, col: 1 },
      { id: 'n2', label: 'Direct P(A), P(B), P(A∩B)', sublabel: '1M / 2M question', type: 'decision', row: 1, col: 0 },
      { id: 'n3', label: 'Independent Events', sublabel: '"Problem solved by A or B"', type: 'decision', row: 1, col: 1 },
      { id: 'n4', label: 'Reverse Cause (Bayes’)', sublabel: '"Given ball is red, prob from Bag I?"', type: 'decision', row: 1, col: 2 },
      { id: 'n5', label: 'P(A|B) = P(A∩B)/P(B)', sublabel: 'Watch denominator!', type: 'formula', row: 2, col: 0 },
      { id: 'n6', label: 'P(A∪B) = 1 - P(A\')P(B\')', sublabel: 'P(A∩B) = P(A)·P(B)', type: 'formula', row: 2, col: 1 },
      { id: 'n7', label: 'Define E₁, E₂ & Event A', sublabel: 'Apply Bayes’ Theorem', type: 'method', row: 2, col: 2 },
    ],
    edges: [
      { from: 'n1', to: 'n2' },
      { from: 'n1', to: 'n3' },
      { from: 'n1', to: 'n4' },
      { from: 'n2', to: 'n5' },
      { from: 'n3', to: 'n6' },
      { from: 'n4', to: 'n7' },
    ],
    quickChecklist: [
      'In Bayes’ Theorem, clearly define events $E_1, E_2$ and $A$ in words first.',
      'In $P(A|B)$, the event AFTER the slash ($B$) goes in the denominator!',
    ],
  },
  examples: [
    {
      id: 'ch13-eg16',
      label: 'Example 16',
      kind: 'example',
      marks: 3,
      topic: 'Bayes’ Theorem (Bags)',
      difficulty: 'Board Important',
      question:
        'Bag I contains $3$ red and $4$ black balls while Bag II contains $5$ red and $6$ black balls. One ball is drawn at random from one of the bags and it is found to be red. Find the probability that it was drawn from Bag II.',
      formulaUsed: '$P(E_2|A) = \\frac{P(E_2)P(A|E_2)}{P(E_1)P(A|E_1) + P(E_2)P(A|E_2)}$.',
      steps: [
        { title: 'Define events', content: '$E_1$: Bag I, $E_2$: Bag II, $A$: Red ball. $P(E_1)=P(E_2)=\\frac{1}{2}$, $P(A|E_1)=\\frac{3}{7}$, $P(A|E_2)=\\frac{5}{11}$.' },
        { title: 'Apply Bayes’ Theorem', content: '$P(E_2|A) = \\frac{\\frac{1}{2}\\cdot\\frac{5}{11}}{\\frac{1}{2}\\cdot\\frac{3}{7} + \\frac{1}{2}\\cdot\\frac{5}{11}} = \\frac{35}{33+35} = \\frac{35}{68}$.' },
      ],
      finalAnswer: '$\\frac{35}{68}$',
    },
    {
      id: 'ch13-eg17',
      label: 'Example 17',
      kind: 'example',
      marks: 3,
      topic: 'Bayes’ Theorem (Factory Bolts / Truth)',
      difficulty: 'Board Important',
      question:
        'Given three identical boxes I, II, and III, each containing two coins. Box I has both gold coins, Box II has both silver coins, and Box III has one gold and one silver coin. A person chooses a box at random and takes out a coin. If the coin is of gold, what is the probability that the other coin in the box is also of gold?',
      formulaUsed: 'Other coin is gold $\\iff$ Box I was chosen: find $P(E_1|A)$.',
      steps: [
        { title: 'Define events', content: '$P(E_1)=P(E_2)=P(E_3)=\\frac{1}{3}$. $P(A|E_1)=1$, $P(A|E_2)=0$, $P(A|E_3)=\\frac{1}{2}$.' },
        { title: 'Apply Bayes’ Theorem', content: '$P(E_1|A) = \\frac{\\frac{1}{3}(1)}{\\frac{1}{3}(1 + 0 + \\frac{1}{2})} = \\frac{1}{3/2} = \\frac{2}{3}$.' },
      ],
      finalAnswer: '$\\frac{2}{3}$',
    },
  ],
  exercises: [
    {
      exerciseName: 'Exercise 13.1 to 13.3 — Conditional, Independent & Bayes’ Theorem',
      description: 'Core 1M, 2M, and 3M board exam problems.',
      questions: [
        {
          id: 'ch13-ex13.1-q1',
          label: 'Ex 13.1 Q1',
          kind: 'exercise',
          exerciseName: 'Exercise 13.1',
          marks: 1,
          topic: 'Conditional Probability',
          difficulty: 'Easy',
          question: 'Given that $E$ and $F$ are events such that $P(E) = 0.6$, $P(F) = 0.3$ and $P(E \\cap F) = 0.2$, find $P(E|F)$ and $P(F|E)$.',
          formulaUsed: '$P(E|F) = \\frac{P(E \\cap F)}{P(F)}$ and $P(F|E) = \\frac{P(E \\cap F)}{P(E)}$.',
          steps: [
            { title: 'Compute P(E|F) and P(F|E)', content: '$P(E|F) = \\frac{0.2}{0.3} = \\frac{2}{3}$, $P(F|E) = \\frac{0.2}{0.6} = \\frac{1}{3}$.' },
          ],
          finalAnswer: '$P(E|F) = \\frac{2}{3}$, $P(F|E) = \\frac{1}{3}$',
        },
        {
          id: 'ch13-ex13.2-q14',
          label: 'Ex 13.2 Q14',
          kind: 'exercise',
          exerciseName: 'Exercise 13.2',
          marks: 2,
          topic: 'Independent Events',
          difficulty: 'Board Important',
          question:
            'Probability of solving specific problem independently by $A$ and $B$ are $\\frac{1}{2}$ and $\\frac{1}{3}$ respectively. If both try independently, find the probability that (i) the problem is solved (ii) exactly one of them solves the problem.',
          formulaUsed: '$P(A \\cup B) = 1 - P(A\')P(B\')$; $P(\\text{exactly one}) = P(A)P(B\') + P(A\')P(B)$.',
          steps: [
            { title: 'Part (i) & Part (ii)', content: '$P(A\')=\\frac{1}{2}, P(B\')=\\frac{2}{3}$. (i) $1 - \\frac{1}{2}\\cdot\\frac{2}{3} = \\frac{2}{3}$. (ii) $\\frac{1}{2}\\cdot\\frac{2}{3} + \\frac{1}{2}\\cdot\\frac{1}{3} = \\frac{1}{2}$.' },
          ],
          finalAnswer: '(i) $\\frac{2}{3}$, (ii) $\\frac{1}{2}$',
        },
        {
          id: 'ch13-ex13.3-q4',
          label: 'Ex 13.3 Q4',
          kind: 'exercise',
          exerciseName: 'Exercise 13.3',
          marks: 3,
          topic: 'Bayes’ Theorem (Multiple Choice Exam)',
          difficulty: 'Board Important',
          question:
            'In answering a question on a multiple choice test, a student either knows the answer or guesses. Let $\\frac{3}{4}$ be the probability that he knows the answer and $\\frac{1}{4}$ that he guesses. Assuming a student who guesses will be correct with probability $\\frac{1}{4}$, what is the probability that the student knows the answer given that he answered it correctly?',
          formulaUsed: 'Bayes’ Theorem for $P(E_1|A)$.',
          steps: [
            { title: 'Define events', content: '$E_1$: knows answer ($P=\\frac{3}{4}$), $E_2$: guesses ($P=\\frac{1}{4}$), $A$: correct answer. $P(A|E_1) = 1$, $P(A|E_2) = \\frac{1}{4}$.' },
            { title: 'Apply Bayes’ Theorem', content: '$P(E_1|A) = \\frac{\\frac{3}{4}(1)}{\\frac{3}{4}(1) + \\frac{1}{4}(\\frac{1}{4})} = \\frac{12}{12 + 1} = \\frac{12}{13}$.' },
          ],
          finalAnswer: '$\\frac{12}{13}$',
        },
        {
          id: 'ch13-ex13.4-q10',
          label: 'Ex 13.4 Q10 & Ex 13.5 Q1',
          kind: 'exercise',
          exerciseName: 'Exercise 13.4 & 13.5',
          marks: 3,
          topic: 'Mean of Random Variable & Binomial Dist.',
          difficulty: 'Medium',
          question: '(a) Find the mean number of heads in three tosses of a fair coin. (b) A die is thrown $6$ times. If "getting an odd number" is a success, what is the probability of $5$ successes?',
          formulaUsed: '$E(X) = \\sum x_i p_i$ and $P(X=r) = ^nC_r p^r q^{n-r}$.',
          steps: [
            { title: 'Part (a) Mean of 3 coin tosses', content: '$X \\in \\{0, 1, 2, 3\\}$ with $P = \\frac{1}{8}, \\frac{3}{8}, \\frac{3}{8}, \\frac{1}{8}$. $E(X) = 0 + 1(\\frac{3}{8}) + 2(\\frac{3}{8}) + 3(\\frac{1}{8}) = \\frac{12}{8} = 1.5$.' },
            { title: 'Part (b) Binomial Distribution', content: '$n = 6$, $p = \\frac{3}{6} = \\frac{1}{2}$, $q = \\frac{1}{2}$. $P(X=5) = ^6C_5 (\\frac{1}{2})^5 (\\frac{1}{2})^1 = 6 \\cdot \\frac{1}{64} = \\frac{3}{32}$.' },
          ],
          finalAnswer: '(a) $1.5$, (b) $\\frac{3}{32}$',
        },
        {
          id: 'ch13-ex13.3-5m',
          label: 'Ex 13.3 Q10 (5M Bayes’)',
          kind: 'exercise',
          exerciseName: 'Exercise 13.3',
          marks: 5,
          topic: 'Bayes’ Theorem (Card Lost)',
          difficulty: 'Board Important',
          question: 'A card from a pack of $52$ cards is lost. From the remaining cards of the pack, two cards are drawn and are found to be both diamonds. Find the probability of the lost card being a diamond.',
          formulaUsed: 'Bayes’ Theorem: $P(E_1|A) = \\frac{P(E_1)P(A|E_1)}{P(E_1)P(A|E_1) + P(E_2)P(A|E_2)}$.',
          steps: [
            { title: 'Define Events & Prior Probabilities', content: 'Let $E_1$: lost card is a diamond, $E_2$: lost card is not a diamond, and $A$: two cards drawn from remaining $51$ cards are both diamonds. Since there are $13$ diamonds in $52$ cards: $$P(E_1) = \\frac{13}{52} = \\frac{1}{4}, \\qquad P(E_2) = 1 - \\frac{1}{4} = \\frac{3}{4}$$' },
            { title: 'Find Conditional Probabilities P(A|E₁) and P(A|E₂)', content: 'If $E_1$ occurred, $12$ diamonds remain out of $51$ cards: $$P(A|E_1) = \\frac{^{12}C_2}{^{51}C_2} = \\frac{12 \\times 11}{51 \\times 50} = \\frac{132}{2550}$$ If $E_2$ occurred, all $13$ diamonds remain out of $51$ cards: $$P(A|E_2) = \\frac{^{13}C_2}{^{51}C_2} = \\frac{13 \\times 12}{51 \\times 50} = \\frac{156}{2550}$$' },
            { title: 'Apply Bayes’ Theorem', content: '$$P(E_1|A) = \\frac{P(E_1)P(A|E_1)}{P(E_1)P(A|E_1) + P(E_2)P(A|E_2)} = \\frac{\\frac{1}{4} \\cdot \\frac{132}{2550}}{\\frac{1}{4} \\cdot \\frac{132}{2550} + \\frac{3}{4} \\cdot \\frac{156}{2550}} = \\frac{132}{132 + 468} = \\frac{132}{600} = \\frac{11}{50}$$' },
          ],
          finalAnswer: '$\\frac{11}{50}$',
        },
      ],
    },
  ],
};
