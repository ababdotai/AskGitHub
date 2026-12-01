// Editorial copy is derived from the linked project documentation. Repository
// metadata is kept separately so a star-count refresh cannot change a reading note.
export const reviewedOn = '2026-12-01'

export const guides = [
  {
    name: 'astral-sh/uv',
    theme: 'uv',
    topic: ['Python 工程', 'Python tooling'],
    title: ['让同事和 CI 用上同一份依赖', 'Give your team and CI one lockfile'],
    fit: [
      '维护 Python 项目时，把依赖版本提交进 Git，新同事和 CI 就能按同一份记录安装。',
      'If you maintain a Python project, commit its resolved versions so teammates and CI can install from the same record.',
    ],
    tradeoff: [
      'uv sync 默认会移除环境中多装的包。临时调试依赖也要考虑是否写进项目。',
      'By default, uv sync removes extra packages. Decide which debugging tools belong in your project dependencies.',
    ],
    first: [
      '在已有 pyproject.toml 的项目中运行 uv lock，将生成的 uv.lock 提交进 Git，再让 CI 校验并同步环境。',
      'Run uv lock in a project with a pyproject.toml, commit uv.lock, then have CI check and sync the environment.',
    ],
    example: 'uv sync --locked',
    question: [
      '团队从 pip 迁移到 uv，怎样保留开发依赖，并让 CI 在锁文件过期时失败？请核查仓库依据。',
      'How can a team migrating from pip keep development dependencies and make CI fail on a stale lockfile? Check the repository evidence.',
    ],
    sources: [
      {
        label: ['项目与锁文件', 'Project and lockfile'],
        url: 'https://docs.astral.sh/uv/concepts/projects/layout/#the-lockfile',
      },
      {
        label: ['同步与额外依赖', 'Sync and extra packages'],
        url: 'https://docs.astral.sh/uv/concepts/projects/sync/#handling-of-extraneous-packages',
      },
    ],
  },
  {
    name: 'ollama/ollama',
    theme: 'ollama',
    topic: ['本地 AI', 'Local AI'],
    title: ['把聊天模型接到自己的应用', 'Give your app a local model endpoint'],
    fit: [
      '想做本地 AI 原型时，应用可以通过 HTTP 调用本机已经下载的模型。',
      'For a local AI prototype, call a downloaded model from your app over HTTP.',
    ],
    tradeoff: [
      '上下文越长，占用的内存越多。选模型前，先用自己的长输入试一次。',
      'Longer contexts use more memory. Test with a representative long input before choosing a model.',
    ],
    first: [
      '先下载并运行一个本地模型，再向本机聊天接口发送请求。用 ollama ps 查看模型加载在 CPU 还是 GPU。',
      'Download and run a local model, then send a request to the local chat endpoint. Use ollama ps to check CPU or GPU placement.',
    ],
    example: 'ollama ps',
    question: [
      '我想给桌面应用接本地模型。请核查 Ollama 的聊天接口、离线前提，以及如何验证模型是否装进显存。',
      'I want a local model in a desktop app. Verify the chat API, offline prerequisites, and how to check GPU placement.',
    ],
    sources: [
      {
        label: ['本地 API', 'Local API'],
        url: 'https://docs.ollama.com/api/introduction',
      },
      {
        label: ['上下文与内存', 'Context and memory'],
        url: 'https://docs.ollama.com/context-length',
      },
    ],
  },
  {
    name: 'supabase/supabase',
    theme: 'supabase',
    topic: ['后端开发', 'Backend development'],
    title: [
      '在本机联调登录、存储和数据库',
      'Test auth, storage, and SQL together',
    ],
    fit: [
      '做带账号和文件上传的产品原型时，可以在本机一起调试 Auth、Storage 和 Postgres。',
      'For a prototype with accounts and uploads, test Auth, Storage, and Postgres together on your machine.',
    ],
    tradeoff: [
      '默认本地栈需要容器运行时，首次启动还要下载镜像。',
      'The default local stack needs a container runtime and downloads images on first start.',
    ],
    first: [
      '安装 Supabase CLI 并启动容器运行时。在项目目录执行 supabase init，再启动本地服务。',
      'Install the Supabase CLI and start a container runtime. Run supabase init in the project directory, then start the local services.',
    ],
    example: 'supabase start',
    question: [
      '小团队要在本地联调账号和文件上传。请核查 Supabase 的启动依赖、提供的服务，以及迁移到托管环境前要处理什么。',
      'Our team needs to test sign-in and uploads locally. Verify the prerequisites, available services, and steps before moving to a hosted project.',
    ],
    sources: [
      {
        label: ['本地开发指南', 'Local development guide'],
        url: 'https://supabase.com/docs/guides/local-development/cli/getting-started',
      },
    ],
  },
  {
    name: 'zed-industries/zed',
    theme: 'zed',
    topic: ['协作开发', 'Collaboration'],
    title: [
      '让远程搭档直接加入你的编辑器',
      'Bring your pairing partner into the editor',
    ],
    fit: [
      '两个人排查同一个问题时，可以在共享项目里同时修改代码，看到对方的光标。',
      'When debugging together, edit the shared project at the same time and see your partner’s cursor.',
    ],
    tradeoff: [
      '协作需要登录。分享前要确认项目目录里的文件都适合让对方访问。',
      'Collaboration requires sign-in. Check which files your partner will be able to access inside the shared project.',
    ],
    first: [
      '两人登录 Zed，打开协作面板，通过私下通话或团队频道共享一个测试项目。',
      'Sign in to Zed, open the collaboration panel, and share a test project through a private call or team channel.',
    ],
    example: '',
    question: [
      '两人远程结对编程时，Zed 怎样共享项目、协同编辑？对方可以访问哪些文件？请核查依据。',
      'For remote pairing in Zed, how are projects shared and edited together, and which files can a collaborator access? Check the evidence.',
    ],
    sources: [
      {
        label: ['协作与访问范围', 'Collaboration and access'],
        url: 'https://zed.dev/docs/collaboration/overview',
      },
    ],
  },
  {
    name: 'duckdb/duckdb',
    theme: 'duckdb',
    topic: ['本地数据分析', 'Local analytics'],
    title: ['直接用 SQL 读手边的 Parquet', 'Query a Parquet file in place'],
    fit: [
      '用 Python 分析一批本地文件时，可以在脚本里写 SQL，省去搭建数据库服务的步骤。',
      'If your data is already in local files, run SQL from a Python script without setting up a database server.',
    ],
    tradeoff: [
      '默认连接使用内存数据库。如果还要保留新建的表，下次打开时需要连接到数据库文件。',
      'The default database is in memory. To keep newly created tables between sessions, connect to a database file.',
    ],
    first: [
      '在装好 duckdb 的 Python 环境中，用 duckdb.sql 执行下方查询。把文件名换成自己的 Parquet 文件。',
      'In Python with duckdb installed, pass this query to duckdb.sql and replace the filename with your own Parquet file.',
    ],
    example: "SELECT count(*) FROM 'events.parquet';",
    question: [
      '我需要用 Python 对本地 Parquet 做聚合。请核查 DuckDB 能否直接读取文件，以及如何持久保存计算结果。',
      'I need to aggregate local Parquet files in Python. Verify direct file access in DuckDB and how to persist the results.',
    ],
    sources: [
      {
        label: ['Parquet 查询', 'Parquet queries'],
        url: 'https://duckdb.org/docs/stable/data/parquet/overview',
      },
      {
        label: ['Python 连接与持久化', 'Python connections and storage'],
        url: 'https://duckdb.org/docs/clients/python/dbapi',
      },
    ],
  },
  {
    name: 'sharkdp/fd',
    theme: 'fd',
    topic: ['终端效率', 'Terminal workflow'],
    title: ['在代码库里按名字找文件', 'Find files by name in a repository'],
    fit: [
      '知道文件名的一部分或扩展名时，可以直接在终端缩小范围，跳过已被 Git 忽略的构建产物。',
      'If you remember part of a filename or its extension, narrow the search in your terminal and skip Git-ignored build artifacts.',
    ],
    tradeoff: [
      '隐藏文件和被 Git 忽略的路径默认不会出现。找配置文件时尤其要留意。',
      'Hidden files and Git-ignored paths are skipped by default. Keep that in mind when looking for configuration files.',
    ],
    first: [
      '进入一个 Git 项目，按扩展名查找 Markdown 文件。需要包含隐藏文件时加 -H，包含忽略项时加 -I。',
      'Open a Git project and find Markdown files by extension. Add -H for hidden files and -I for ignored entries.',
    ],
    example: 'fd -e md',
    question: [
      '请核查 fd 如何按文件名与扩展名找文件，以及调试缺失结果时要怎样处理隐藏路径和忽略规则。',
      'Verify filename and extension search in fd. Which flags help diagnose missing hidden or ignored paths?',
    ],
    sources: [
      {
        label: ['扩展名与忽略规则', 'Extension and ignore rules'],
        url: 'https://github.com/sharkdp/fd#hidden-and-ignored-files',
      },
    ],
  },
]

const dayMs = 86400000
const firstEdition = Date.UTC(2026, 11, 1) / dayMs
export function localDay(date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / dayMs
}
export function dailyGuides(day) {
  const start =
    (((day - firstEdition) % guides.length) + guides.length) % guides.length
  return [0, 1, 2].map((offset) => guides[(start + offset) % guides.length])
}
