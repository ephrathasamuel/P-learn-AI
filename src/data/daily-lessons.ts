export interface DailyLesson {
  title: string;
  body: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface DailyTopic {
  id: string;
  name: string;
  lessons: DailyLesson[];
}

const lesson = (
  title: string, body: string, question: string,
  options: string[], correctIndex: number, explanation: string,
): DailyLesson => ({ title, body, question, options, correctIndex, explanation });

export const DAILY_TOPICS: DailyTopic[] = [
  {
    id: 'algebra', name: 'Algebra', lessons: [
      lesson('Undoing a step', 'To find x, undo what was done to it. If 5 was added, subtract 5 first.', 'If 3x + 5 = 20, what is x?', ['3', '5', '15'], 1, '20 − 5 = 15, and 15 ÷ 3 = 5.'),
      lesson('Opening brackets', 'The number outside multiplies everything inside: 2(x + 3) = 2x + 6.', 'What is 4(x + 2)?', ['4x + 2', '4x + 8', 'x + 8'], 1, '4 × x = 4x, and 4 × 2 = 8.'),
      lesson('Like terms', 'You can add terms only when they have the same letter part: 2x + 3x = 5x.', 'What is 6a + 2b + a?', ['7a + 2b', '9ab', '8a + b'], 0, '6a + a = 7a, and 2b stays as it is.'),
      lesson('x on both sides', 'Move the x terms to one side first by subtracting the smaller one.', 'If 5x = 2x + 12, what is x?', ['2', '4', '6'], 1, '5x − 2x = 3x, and 12 ÷ 3 = 4.'),
      lesson('Powers', 'When you multiply the same base, add the powers: x² × x³ = x⁵.', 'What is x⁴ × x²?', ['x⁸', 'x⁶', '2x⁶'], 1, '4 + 2 = 6, so the answer is x⁶.'),
    ],
  },
  {
    id: 'ai', name: 'AI basics', lessons: [
      lesson('Learning from examples', 'A machine learning model finds patterns in examples instead of following rules written by hand.', 'What does a model learn from?', ['Examples', 'Its screen', 'Luck'], 0, 'It finds patterns in example data.'),
      lesson('Training and testing', 'We test a model on examples it has not seen, to check it did not only memorise.', 'Which examples should test a model?', ['The training ones', 'New ones', 'None'], 1, 'New examples show whether it really learned.'),
      lesson('Confident mistakes', 'A chatbot can write a wrong answer that sounds sure, so check important facts.', 'A chatbot sounds very sure. Is it always right?', ['Yes', 'No'], 1, 'Sounding sure is not proof. Check a trusted source.'),
      lesson('Better questions', 'A clear request with context usually gets a more useful answer.', 'Which request is clearer?', ['Help me', 'Explain osmosis for Grade 9 in 3 lines'], 1, 'It gives the topic, the level and the length.'),
    ],
  },
  {
    id: 'biology', name: 'Biology', lessons: [
      lesson('Photosynthesis', 'Plants use light, water and carbon dioxide to make sugar and oxygen.', 'Which gas do plants take in for photosynthesis?', ['Oxygen', 'Carbon dioxide', 'Nitrogen'], 1, 'Carbon dioxide goes in, and oxygen comes out.'),
      lesson('Osmosis', 'Water moves across a membrane from a weaker solution to a stronger one.', 'What moves in osmosis?', ['Water', 'Salt', 'Protein'], 0, 'Osmosis is the movement of water.'),
      lesson('Mitochondria', 'Mitochondria release energy from food through respiration.', 'What do mitochondria release for the cell?', ['Light', 'Energy', 'Water'], 1, 'They release energy the cell can use.'),
      lesson('Red blood cells', 'Red blood cells carry oxygen using haemoglobin.', 'What do red blood cells carry?', ['Oxygen', 'Bile', 'Starch'], 0, 'Haemoglobin holds the oxygen.'),
    ],
  },
];
