export type QuestionTagCategory = {
  name: string;
  items: string[];
};

export const QUESTION_TAG_CATEGORIES: QuestionTagCategory[] = [
  {
    name: 'Frontend',
    items: [
      'React',
      'Next.js',
      'Angular',
      'Vue.js',
      'Svelte',
      'HTML/CSS',
      'Tailwind CSS',
      'TypeScript',
      'Webpack/Vite',
    ],
  },
  {
    name: 'Backend',
    items: [
      'Node.js',
      'Express',
      'NestJS',
      'Django',
      'Flask',
      'Spring Boot',
      '.NET',
      'Laravel',
      'Ruby on Rails',
      'Go',
    ],
  },
  {
    name: 'React Native',
    items: [
      'React Native',
      'Expo',
      'Reanimated',
      'Gesture Handler',
      'Navigation',
      'Native Modules',
    ],
  },
  {
    name: 'Flutter',
    items: [
      'Flutter',
      'Dart',
      'Provider',
      'Riverpod',
      'Bloc',
      'GetX',
      'Firebase Integration',
    ],
  },
  {
    name: 'Database',
    items: [
      'PostgreSQL',
      'MySQL',
      'SQLite',
      'MongoDB',
      'Redis',
      'Prisma',
      'TypeORM',
      'Sequelize',
      'Mongoose',
    ],
  },
];

export const ALL_QUESTION_TAGS: string[] = QUESTION_TAG_CATEGORIES.flatMap((c) => c.items);

