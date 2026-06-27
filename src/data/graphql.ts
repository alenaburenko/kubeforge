import { LessonStep } from '../types';

export const graphqlLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'graphql-00',
    title: '00-introduction',
    description: 'Зрозумійте різницю між GraphQL та REST, концепцію єдиної кінцевої точки (single endpoint) та клієнтську структуру запитів.',
    objectives: [
      'Порівняти архітектуру багатьох статичних ендпоінтів REST із єдиною гнучкою точкою входу в GraphQL.',
      'Пояснити систему типів схем GraphQL та структуру документів запитів.',
      'Зрозуміти, як GraphQL вирішує проблеми надлишкового (over-fetching) та недостатнього (under-fetching) отримання даних.'
    ],
    prerequisites: [],
    duration: 15,
    commands: [
      {
        command: 'query { user(id: "1") { name } }',
        description: 'Виконати базовий запит для отримання імені користувача за його ID, уникаючи завантаження надлишкових полів.',
        expectedOutput: '{\n  "data": {\n    "user": {\n      "name": "John Doe"\n    }\n  }\n}'
      },
      {
        command: 'query { posts { title } }',
        description: 'Надіслати запит на отримання списку всіх постів, завантажуючи виключно їхні заголовки для мінімізації трафіку.',
        expectedOutput: '{\n  "data": {\n    "posts": [\n      { "title": "Introduction to Kubernetes" },\n      { "title": "Scaling DevOps Teams" }\n    ]\n  }\n}'
      }
    ],
    explanation: 'GraphQL — це мова запитів для API. Замість надання багатьох статичних REST-ендпоінтів (наприклад, `/users` чи `/posts`), GraphQL відкриває єдину кінцеву точку. Клієнти самі вказують точну структуру необхідних даних, а сервер повертає JSON-документ відповідної форми.',
    commonMistakes: ['Вважати GraphQL базою даних. Насправді це лише інтерфейсний шар (gateway) поверх ваших реальних баз даних, мікросервісів чи сторонніх API.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Query Single Endpoint',
      description: 'A client requests only the "id" and "email" fields from a user schema to minimize network payload. Compose the query.',
      difficulty: 'Easy',
      initialState: 'empty_query',
      hints: [
        'Query schema: query { user(id: "1") { id email } }'
      ],
      correctCommands: [
        'query {\n  user(id: "1") {\n    id\n    email\n  }\n}'
      ],
      simulatedFailureOutput: 'Validation error: missing query document definitions.',
      simulatedSuccessOutput: '{\n  "data": {\n    "user": {\n      "id": "1",\n      "email": "student@sandbox.io"\n    }\n  }\n}'
    },
    verificationChecklist: ['Query syntax compiles successfully.', 'Responses match requested keys exactly.']
  },
  '03-core-concepts': {
    id: 'graphql-03',
    title: '03-core-concepts',
    description: 'Визначення типів схем за допомогою SDL (Schema Definition Language), робота із запитами (Queries), мутаціями (Mutations) та резолверами (Resolvers).',
    objectives: [
      'Опанувати написання типів даних за допомогою синтаксису Schema Definition Language (SDL).',
      'Реалізувати функції-резолвери (resolvers) для підключення запитів до джерел даних.',
      'Налаштувати мутації (Mutations) для виконання операцій створення, оновлення та видалення даних.'
    ],
    prerequisites: [],
    duration: 25,
    commands: [
      {
        command: 'type User { id: ID!, name: String! }',
        description: 'Описати новий тип даних користувача в схемі SDL з обов\'язковими (не-null) полями id та name.',
        expectedOutput: 'Defined type \'User\' inside GraphQL schema definitions.'
      },
      {
        command: 'type Query { user(id: ID!): User }',
        description: 'Зареєструвати точку запиту \'user\' у схемі, яка приймає обов\'язковий аргумент id та повертає об\'єкт User.',
        expectedOutput: 'Registered query endpoint \'user\' inside Query root type.'
      },
      {
        command: 'mutation { createUser(name: "Alice") { id name } }',
        description: 'Викликати мутацію для створення нового користувача з ім\'ям Alice та повернути його ідентифікатор та ім\'я.',
        expectedOutput: '{\n  "data": {\n    "createUser": {\n      "id": "2",\n      "name": "Alice"\n    }\n  }\n}'
      }
    ],
    explanation: 'Схема GraphQL — це контракт між клієнтом та сервером. Вона визначає доступні типи, запити (Queries) та мутації (Mutations). Кожне поле схеми обробляється функцією-резолвером на сервері, яка витягує дані з реальної БД або кешу.',
    commonMistakes: ['Забувати вказувати знак оклику (!) для обов\'язкових полів. Без нього клієнт може отримати null там, де очікується конкретне значення, що призведе до збоїв у фронтенд-додатку.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Define New Mutation',
      description: 'Add a mutation type "createUser" to your schema that accepts "name: String!" and "email: String!" and returns the created "User!" type.',
      difficulty: 'Medium',
      initialState: 'missing_mutations',
      hints: [
        'Mutation structure: type Mutation { createUser(name: String!, email: String!): User! }'
      ],
      correctCommands: [
        'type Mutation {\n  createUser(name: String!, email: String!): User!\n}'
      ],
      simulatedFailureOutput: 'Schema validation error: type Mutation has no definitions.',
      simulatedSuccessOutput: 'Schema compiled successfully! Mutation added.'
    },
    verificationChecklist: ['Mutation is defined in schema contracts.', 'Types compile correctly inside parsers.']
  },
  '05-debugging': {
    id: 'graphql-05',
    title: '05-debugging',
    description: 'Діагностика та усунення проблем продуктивності резолверів: усунення проблеми N+1 запитів, виправлення помилок валідації схем та авторизації.',
    objectives: [
      'Діагностувати та виправляти проблему N+1 SQL-запитів до реляційних баз даних.',
      'Усувати невідповідності між схемою SDL та функціями-резолверами.',
      'Налаштовувати безпечне логування та обробку помилок авторизації.'
    ],
    prerequisites: [],
    duration: 30,
    commands: [
      {
        command: 'query { posts { title author { name } } }',
        description: 'Виконати запит на отримання постів та їхніх авторів для виявлення та аналізу логів проблеми N+1 у консолі.',
        expectedOutput: 'Warning: N+1 database queries detected! [1 query for posts, N queries for individual authors]'
      },
      {
        command: 'new DataLoader(keys => batchUsers(keys))',
        description: 'Ініціалізувати інстанс DataLoader для групування та кешування запитів до авторів в один SQL-запит \'IN (...)\'.',
        expectedOutput: 'DataLoader initialized. Batched database resolver registered successfully.'
      }
    ],
    explanation: 'Проблема N+1 виникає, коли ви завантажуєте список із N елементів, а потім для кожного з них викликаєте окремий запит до бази даних, щоб отримати пов\'язані дані (наприклад, автора для кожного поста). Це створює величезне навантаження на БД, яке вирішується пакетованим завантаженням (batching) за допомогою бібліотеки DataLoader.',
    commonMistakes: ['Ігнорувати проблему N+1 на етапі локальної розробки. Під реальним навантаженням у продакшені це миттєво покладе сервер бази даних.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Solve N+1 with DataLoader',
      description: 'You are loading 100 posts, and the server is making 100 separate SQL queries to fetch users. Use DataLoader to batch these queries. Type the command or initialize the DataLoader constructor.',
      difficulty: 'Hard',
      initialState: 'n_plus_one_active',
      hints: [
        'Instantiate DataLoader inside context: `const userDataLoader = new DataLoader(keys => batchUsers(keys))`.'
      ],
      correctCommands: [
        'new DataLoader(keys => batchUsers(keys))'
      ],
      simulatedFailureOutput: 'Database Query Log: SELECT * FROM users WHERE id = X (Executed 100 times)',
      simulatedSuccessOutput: 'Database Query Log: SELECT * FROM users WHERE id IN (1..100) (Executed 1 time). N+1 solved!'
    },
    verificationChecklist: ['N+1 queries are batched successfully.', 'Relational records load in single-pass processes.']
  },
  '10-final-project': {
    id: 'graphql-10',
    title: '10-final-project',
    description: 'Проектування, захист та розгортання оптимізованого та безпечного GraphQL API з нуля.',
    objectives: [
      'Створити повноцінну схему з глибокими зв\'язками між сутностями.',
      'Реалізувати захист від занадто глибоких запитів (query depth limiting) та обмеження частоти запитів (rate limiting).',
      'Інтегрувати авторизацію на основі JWT токенів для захищених мутацій.'
    ],
    prerequisites: [],
    duration: 45,
    commands: [
      {
        command: 'query { posts { title author { name } } }',
        description: 'Протестувати фінальну версію API за допомогою оптимізованого запиту з автоматичним пакетованим завантаженням DataLoader.',
        expectedOutput: '{\n  "data": {\n    "posts": [\n      { "title": "Intro to K8s", "author": { "name": "John Doe" } }\n    ]\n  }\n}'
      },
      {
        command: 'mutation { createPost(title: "GraphQL Best Practices") { id } }',
        description: 'Виконати авторизовану мутацію створення нового поста, захищену токеном доступу.',
        expectedOutput: '{\n  "data": {\n    "createPost": {\n      "id": "101"\n    }\n  }\n}'
      }
    ],
    explanation: 'Фінальний проект поєднує всі вивчені практики. Ви побудуєте повноцінний сервер, налаштуєте безпечні резолвери, підключите DataLoader для захисту БД від перевантажень, впровадите JWT-авторизацію та налаштуєте ліміти на глибину запитів для запобігання DoS-атакам.',
    commonMistakes: ['Дозволяти виконувати запити необмеженої глибини. Зловмисники можуть надіслати рекурсивний запит типу `user { posts { author { posts { ... } } } }`, що призведе до відмови в обслуговуванні (DoS).'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Complete Secured API',
      description: 'Create, secure, and run the GraphQL API. Ensure all query schemas are valid, N+1 loading policies are in place, and resolvers are authorized.',
      difficulty: 'Production',
      initialState: 'empty_graphql_api',
      hints: [
        'Establish schemas, wire batch load mechanisms, and execute query requests.'
      ],
      correctCommands: [
        'query { posts { title author { name } } }'
      ],
      simulatedFailureOutput: 'Validation error: Unauthorized or unresolvable properties nested in author definitions.',
      simulatedSuccessOutput: 'API compiled and online! Database queries are batched, resolvers verify permissions, and schemas are fully public and compliant!'
    },
    verificationChecklist: ['GraphQL schema matches standards.', 'All integration checkpoints are operational.']
  }
};
