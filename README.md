<p align="center">
  <img src="public/mark.svg" width="116" alt="AskGitHub’s origami Octocat holding a question in a blue chat bubble" />
</p>

<h1 align="center">AskGitHub</h1>

<p align="center">
  <strong>Find a repository that fits. See why it made the cut.</strong><br />
  Agentic search for public GitHub repositories, in English and Chinese.
</p>

<p align="center">
  <a href="#run-locally">Run locally</a> ·
  <a href="#one-search-from-question-to-evidence">Walk through a search</a> ·
  <a href="README.zh-CN.md" lang="zh-CN">简体中文</a>
</p>

You probably know what you need a tool to do before you know its name. Give AskGitHub the job, the constraints, and what you want to compare. It searches GitHub, reads the candidates, and shows which requirements each repository meets and where the evidence runs out.

![AskGitHub Explore page with editable search suggestions and illustrated project guides](docs/images/explore-en.webp)

## One search, from question to evidence

> I want to find local files by name in the terminal. The project must be written in Rust. Compare the installation options.

The **Explore a sample search** button opens a recorded run of this question. You can inspect it before connecting a model or making a GitHub request.

1. **Watch the search take shape.** Rust and filename matching became requirements. Installation became a comparison column. Two GitHub queries returned 16 distinct candidates, and AskGitHub inspected five.
2. **Open the evidence.** Only `sharkdp/fd` met both requirements. Select its filename cell to see the README passage. Select the same cell for `BurntSushi/ripgrep` and you’ll see why a capable Rust search tool fell short here. Its README describes looking for matches *inside* files.
3. **Try a different decision.** Relax the filename requirement in **What if?** to see which inspected repositories still qualify under the Rust requirement. The preview uses the evidence already on the page. You can also ask a new question about one repository and keep the original round for comparison.

![The five candidates assessed against the Rust and filename requirements, with the selected README evidence visible](docs/images/evidence-en.webp)

## Other ways to find a project

- **Start without a query.** Today’s picks features three of six curated projects each day. Read what one is useful for, check a trade-off against the linked documentation, or switch to a first command to try.
- **Compare your finalists.** See two or three candidates side by side on language, license, and recent activity. Bookmark a repository or return to a previous search from history.
- **Search in either language.** Switch between English and 中文 in the top right. New reports use the selected language. Source excerpts stay in their original wording.

## Run locally

Use Node.js **22.13 or later**. Run the following in a terminal.

```sh
git clone https://github.com/ababdotai/AskGitHub.git
cd AskGitHub
npm ci
npm run dev
```

Open [AskGitHub on localhost](http://127.0.0.1:4317). Choose **EN** in the top-right corner for the English interface. Press `/` to focus the question box or open the sample search to try the evidence matrix.

### Connect a model

Copy `.env.example` to `.env`, set the variables you need, and restart the server. An API key enables query planning and evidence-based assessment. Without a key, AskGitHub tries a running local Ollama instance. If neither is available, you can still search GitHub by keyword and read the sources.

| Variable | Purpose |
| --- | --- |
| `OPENAI_API_KEY` | Server-side key for a Chat Completions-compatible provider |
| `OPENAI_BASE_URL` | Provider URL. Defaults to `https://api.openai.com/v1`. Also accepts `OPENAI_API_BASE` |
| `OPENAI_MODEL` | Hosted model name. Defaults to `gpt-4o-mini` |
| `OLLAMA_MODEL` | Model served at `127.0.0.1:11434`. Leave blank to auto-select or use `off` to disable detection |
| `GITHUB_TOKEN` | Optional server-side token for a higher GitHub API rate limit |
| `PORT` | Local HTTP port. Defaults to `4317` |

The React and Vite frontend receives progress from a Node.js server over NDJSON. Model credentials stay on the server. The configured model receives the question, relevant conversation context, and public repository excerpts. Bookmarks and completed searches are stored in the current browser.

For a production build, run `npm run build` followed by `npm start`. Run `npm test` for the retrieval, citation, and fallback tests.

## Product requirements (PRD)

**Who it serves.** Developers choosing a public repository for a concrete task, especially when they know their constraints but lack a project name or the right search terms.

| User need | Acceptance criterion |
| --- | --- |
| Describe the task in my own words | A suggested question stays editable until submitted. An empty question cannot start a search. |
| Understand what the agent checked | Each run shows up to four criteria, the actual queries, candidate counts, and README retrieval status. Results from successful queries survive a partial failure. |
| Tell a match from a plausible lead | A recommendation must meet every required condition. The server checks explicit primary-language and license requirements against GitHub metadata and validates that cited passages belong to the candidate. Missing evidence stays visible as unknown. |
| Reconsider a trade-off | A relaxed condition previews the existing candidates without a new request. A scoped follow-up keeps the earlier round available. |
| Pick up where I left off | Completed searches and bookmarks survive a refresh. An interrupted search can be retried. |

**Scope.** AskGitHub helps with discovery and initial selection. It reads public documentation and GitHub metadata. Runtime performance, deployment cost, and compatibility with your environment still need hands-on verification.

**How we evaluate relevance.** The evaluation includes bilingual queries, easily confused tasks, and a follow-up with no valid match. It records first-result relevance and how many of the first three positions contain usable projects. The published figures describe the measured baseline and two reranking experiments. [Evaluation method and results](evaluation/README.md) · [Recorded sample data](src/sample-study.json)
