import { LessonStep } from '../types';

export const gitLessons: { [key: string]: LessonStep } = {
  '00-introduction': {
    id: 'git-00',
    title: '00-introduction',
    description: 'Зрозумійте внутрішню архітектуру Git: графи, деревовидні структури, хеші та збереження об\'єктів.',
    objectives: [
      'Пояснити структуру бази даних об\'єктів Git (blobs, trees, commits, annotated tags).',
      'Проаналізувати, як гілки є простими файлами-вказівниками, що посилаються на SHA-1 хеші комітів.',
      'Зрозуміти три стани робочої директорії: Робоча область (Workspace), Індекс (Staging Area), Локальний репозиторій.'
    ],
    prerequisites: [],
    duration: 15,
    commands: [
      {
        command: 'git --version',
        description: 'Перевірити встановлену версію Git у вашій системі.',
        expectedOutput: 'git version 2.40.1'
      },
      {
        command: 'git init',
        description: 'Ініціалізувати новий чистий локальний репозиторій Git у поточній робочій директорії.',
        expectedOutput: 'Initialized empty Git repository in /sandbox/git/.git/'
      },
      {
        command: 'git status',
        description: 'Перевірити стан робочої області та індексу (які файли змінено, створено чи підготовлено).',
        expectedOutput: 'On branch master\nNo commits yet\n\nNothing to commit (create/copy files and use "git add" to track)'
      }
    ],
    explanation: 'Git — це контентно-адресована система зберігання даних. Кожен файл у репозиторії відстежується як об\'єкт типу "blob", який унікально ідентифікується за допомогою хешу SHA-1 від його вмісту. Коміти представляють знімки дерева директорій системи, які пов\'язані між собою в орієнтований ациклічний граф (DAG). Гілки є лише текстовими файлами-вказівниками на конкретні коміти.',
    commonMistakes: ['Думати, що Git відстежує папки. Насправді Git відстежує лише файли (blobs). Порожні директорії повністю ігноруються, якщо вони не містять файлів або спеціального файлу-заглушки `.gitkeep`.'],
    cleanup: 'rm -rf .git',
    exercises: [],
    challenge: {
      title: 'Initialize Repo and Stage',
      description: 'Initialize a fresh repository, write a readme file, and stage it for tracking.',
      difficulty: 'Easy',
      initialState: 'empty_git_dir',
      hints: [
        'Run `git init`, create files, and stage them using `git add`.'
      ],
      correctCommands: [
        'git init',
        'git add README.md'
      ],
      simulatedFailureOutput: 'Error: No files added to staging list.',
      simulatedSuccessOutput: 'A README.md has been added to index cache and is ready to commit!'
    },
    verificationChecklist: ['.git directory exists.', 'README is staged in Index staging lists.']
  },
  '03-core-concepts': {
    id: 'git-03',
    title: '03-core-concepts',
    description: 'Робота з індексом (staging area), створення комітів, керування гілками, злиття (merging) та fast-forward перенесення.',
    objectives: [
      'Зрозуміти, як просуваються вказівники гілок під час розробки.',
      'Пояснити різницю між швидким злиттям (fast-forward) та рекурсивним тристороннім злиттям (3-way merge).',
      'Налаштувати віддалені репозиторії та upstream зв\'язки.'
    ],
    prerequisites: [],
    duration: 20,
    commands: [
      {
        command: 'git add README.md',
        description: 'Додати файл README.md до індексу (staging area) для підготовки до створення коміту.',
        expectedOutput: 'Staged 1 file (README.md) for commit.'
      },
      {
        command: 'git commit -m "initial commit"',
        description: 'Зафіксувати підготовлені зміни в локальному репозиторії з описовим повідомленням.',
        expectedOutput: '[master (root-commit) 4e1b2f3] initial commit\n 1 file changed, 1 insertion(+)\n create mode 100644 README.md'
      },
      {
        command: 'git branch feature-xyz',
        description: 'Створити нову гілку під назвою "feature-xyz" для ізольованої роботи над новою фічею.',
        expectedOutput: 'Created branch \'feature-xyz\''
      },
      {
        command: 'git checkout feature-xyz',
        description: 'Перемкнути поточний робочий контекст (HEAD) на створену гілку "feature-xyz".',
        expectedOutput: 'Switched to branch \'feature-xyz\''
      }
    ],
    explanation: 'Коміт фіксує ваші підготовлені зміни. Коли ви створюєте гілку, Git створює новий файл-вказівник, який посилається на ваш поточний коміт. Злиття (merge) об\'єднує дві гілки розробки. Якщо цільова гілка є прямим предком гілки, яку ви зливатимете, Git виконає злиття типу "fast-forward", просто перемістивши вказівник уперед без створення нового коміту.',
    commonMistakes: ['Фіксація незавершеного або непрацюючого коду під загальними неінформативними повідомленнями типу "WIP" або "Fixes". Використовуйте описові комміти згідно з конвенцією Conventional Commits.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Merge Branches',
      description: 'Merge the development branch "feature-xyz" into your master branch. Ensure we preserve history using recursive 3-way merges.',
      difficulty: 'Medium',
      initialState: 'unmerged_branches',
      hints: ['Checkout master, then merge feature: `git checkout master` then `git merge --no-ff feature-xyz`.'],
      correctCommands: [
        'git checkout master',
        'git merge --no-ff feature-xyz'
      ],
      simulatedFailureOutput: 'Error: branch pointer in detached state.',
      simulatedSuccessOutput: 'Merge made by the "recursive" strategy.\nREADME.md | 2 +-\n1 file changed, 1 insertion(+), 1 deletion(-)'
    },
    verificationChecklist: ['Branches are merged.', 'Commit log shows clean history.']
  },
  '05-debugging': {
    id: 'git-05',
    title: '05-debugging',
    description: 'Вирішення конфліктів злиття, вихід зі стану detached HEAD, виправлення помилок rebase та безпечне скасування комітів за допомогою reset і revert.',
    objectives: [
      'Знаходити та виправляти маркери конфліктів у коді під час злиття.',
      'Відновлювати нормальний стан репозиторію після виходу у від\'єднаний HEAD (detached HEAD).',
      'Безпечно скидати незавершені зміни або скасовувати коміти.'
    ],
    prerequisites: [],
    duration: 30,
    commands: [
      {
        command: 'git status',
        description: 'Перевірити поточний стан файлів та виявити наявність незлитих конфліктних маркерів.',
        expectedOutput: 'On branch master\nYou have unmerged paths.\n  (fix conflicts and run "git commit")\n\nUnmerged paths:\n  (use "git add <file>..." to mark resolution)\n\tboth modified:   index.js'
      },
      {
        command: 'git log --oneline',
        description: 'Переглянути історію комітів у спрощеному вигляді (один коміт на рядок) для пошуку потрібного SHA-1 хешу.',
        expectedOutput: 'a1b2c3d fix: resolve client auth payload validation\n4e1b2f3 initial commit'
      },
      {
        command: 'git reset --soft HEAD~1',
        description: 'Скасувати останній коміт, зберігши всі внесені зміни у вашій робочій області та індексі для переробки.',
        expectedOutput: 'Uncommitted changes staged after reset.'
      },
      {
        command: 'git checkout -- index.js',
        description: 'Повністю відкинути локальні незафіксовані зміни у файлі index.js, повернувши його до стану останнього коміту.',
        expectedOutput: 'Updated 1 path from the index'
      },
      {
        command: 'git revert HEAD',
        description: 'Створити новий коміт, який повністю скасовує (інвертує) зміни останнього коміту, зберігаючи історію недоторканою.',
        expectedOutput: '[master c3f2a1b] Revert "fix: resolve client auth payload validation"'
      }
    ],
    explanation: 'Конфлікти злиття виникають, коли зміни вносяться в одні й ті самі рядки файлу в різних гілках одночасно. Git вставляє спеціальні маркери конфлікту (`<<<<<<<`, `=======`, `>>>>>>>`), щоб виділити ці зміни. Ви повинні вручну відредагувати файли, вибрати потрібний код, видалити маркери, підготувати файли за допомогою `git add` та зафіксувати злиття комітом.',
    commonMistakes: ['Панікувати та видаляти директорію `.git` при виникненні конфлікту. Конфлікти — це природна частина командної розробки; це просто текстові позначки у файлі, які легко відредагувати.'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Fix Detached HEAD state',
      description: 'You checked out a historical commit SHA to inspect files and are now in a "detached HEAD" state. Create a branch named "recovery" from this commit to save your work without losing pointers.',
      difficulty: 'Hard',
      initialState: 'detached_head_active',
      hints: [
        'To attach a new branch to your current detached commit position, run `git checkout -b recovery`.'
      ],
      correctCommands: ['git checkout -b recovery'],
      simulatedFailureOutput: 'Warning: you are leaving commits behind. Commits are not linked to any branch.',
      simulatedSuccessOutput: 'Switched to a new branch "recovery"\nHEAD is now attached and stable!'
    },
    verificationChecklist: ['HEAD is attached to a branch.', 'Commit pointers remain in the branch graph.']
  },
  '10-final-project': {
    id: 'git-10',
    title: '10-final-project',
    description: 'Симуляція повноцінного процесу командної розробки: інтерактивний rebase, ізоляція гілок та пошук багів за допомогою git bisect.',
    objectives: [
      'Використовувати rebase для підтримки лінійної та чистої історії комітів.',
      'Знаходити коміт, що зламав збірку, за допомогою швидкого бінарного пошуку git bisect.',
      'Опанувати інтерактивне редагування комітів, об\'єднання (squash) та очищення історії.'
    ],
    prerequisites: [],
    duration: 40,
    commands: [
      {
        command: 'git rebase master',
        description: 'Перебазувати поточні локальні коміти вашої гілки поверх останнього стану гілки master для чистої лінійної історії.',
        expectedOutput: 'Successfully rebased and updated refs/heads/feature-xyz.'
      },
      {
        command: 'git cherry-pick a1b2c3d',
        description: 'Застосувати конкретний коміт за його хешем (a1b2c3d) з іншої гілки прямо до вашої поточної гілки.',
        expectedOutput: '[feature-xyz b5c6d7e] fix: resolve client auth payload validation\n 1 file changed, 1 insertion(+)'
      },
      {
        command: 'git bisect start',
        description: 'Запустити інтерактивну сесію бінарного пошуку (bisect) для виявлення проблемного коміту.',
        expectedOutput: 'Bisecting: a merge base must be tested'
      },
      {
        command: 'git bisect bad',
        description: 'Позначити поточний стан коду або коміт як "поганий" (той, що містить помилку).',
        expectedOutput: 'Waiting for good commit(s)...'
      },
      {
        command: 'git bisect good v1.0',
        description: 'Вказати останній відомий працездатний коміт (наприклад, стабільний тег v1.0) для початку звуження пошуку.',
        expectedOutput: 'Bisecting: 50 revisions left to test after this...'
      },
      {
        command: 'git bisect reset',
        description: 'Завершити пошук та скинути стан репозиторію до вихідної гілки, на якій ви перебували до початку bisect.',
        expectedOutput: 'Previous HEAD position was a3f9d45e2a3. Switched to branch \'master\'.'
      }
    ],
    explanation: 'Просунута командна розробка вимагає ідеального керування історією змін. Перебазування (rebase) переносить базовий коміт вашої гілки на кінець іншої гілки, що дозволяє уникнути непотрібних комітів злиття. Якщо в продакшн потрапляє баг, `git bisect` допомагає швидко знайти проблемний коміт за допомогою алгоритму бінарного пошуку.',
    commonMistakes: ['Використовувати rebase для публічних гілок, з якими працюють інші розробники. Це переписує історію і створює проблеми злиття для всієї команди. Перебазовуйте лише свої приватні гілки!'],
    cleanup: 'None.',
    exercises: [],
    challenge: {
      title: 'Run Automated Bisect',
      description: 'A regression was introduced in the last 100 commits. Start bisect, mark HEAD as bad, mark "v1.0" tag commit as good, and locate the breaking commit.',
      difficulty: 'Production',
      initialState: 'regression_in_history',
      hints: [
        'Commands: `git bisect start`, `git bisect bad`, `git bisect good v1.0`.'
      ],
      correctCommands: [
        'git bisect start',
        'git bisect bad',
        'git bisect good v1.0'
      ],
      simulatedFailureOutput: 'Error: Bisect session was not initialized.',
      simulatedSuccessOutput: 'Bisecting: 50 revisions left to test after this...\n[a3f9d45e2a3] fix: update db client pool configuration\nBreaking commit successfully located!'
    },
    verificationChecklist: ['Breaking commit isolated and analyzed.', 'Bisect state successfully reset.']
  }
};
