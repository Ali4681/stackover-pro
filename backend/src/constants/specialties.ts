export type SpecialtyCategory = {
  name: string;
  items: string[];
};

export const SPECIALTY_CATEGORIES: SpecialtyCategory[] = [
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

// Flattened list of all specialties for validation purposes
export const ALL_SPECIALTIES: string[] = SPECIALTY_CATEGORIES.flatMap(
  (c) => c.items,
);
