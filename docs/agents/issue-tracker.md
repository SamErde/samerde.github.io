# Issue tracker: GitHub

Blog issues and specs live in the private GitHub repository configured by
`BLOG_ISSUE_REPO`. In Codex Cloud, use the value configured in the Blog
environment. If Cloud is unavailable, export the variable in your local shell
before starting Codex from that shell or running tracker commands directly:

```bash
export BLOG_ISSUE_REPO='OWNER/REPO'
```

Replace `OWNER/REPO` with your private tracker. Keep the actual value in your
local shell configuration or session. Before using the tracker, verify that
it is private and has Issues enabled:

```bash
gh repo view "${BLOG_ISSUE_REPO:?Set BLOG_ISSUE_REPO to the private tracker}" \
  --json isPrivate,hasIssuesEnabled --jq '.isPrivate and .hasIssuesEnabled'
```

Run tracker commands only if the check returns `true`. Each example explicitly
targets that repository. Resolve bare issue numbers there. If a tracker operation
is needed, ask for any missing configuration or access before running it.

## Blog workflow

File blog pull requests in `SamErde/samerde.github.io`. Tracking issues are
recommended when they help with planning, coordination, or follow-up. You can
open a pull request directly and provide the context in its description. Keep
private ticket URLs, numbers, titles, and contents out of public pull requests,
commit messages, and published content. When a cross-reference is useful, add
the public pull request URL to the private issue.

## Conventions

- **Create an issue**: `gh issue create --repo "${BLOG_ISSUE_REPO:?}" --title "..." --body "..."`. Use a heredoc for multi-line bodies.
- **Read an issue**: `gh issue view --repo "${BLOG_ISSUE_REPO:?}" <number> --json number,title,body,labels,comments`.
- **List issues**: `gh issue list --repo "${BLOG_ISSUE_REPO:?}" --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` with appropriate `--label` and `--state` filters.
- **Make an issue a sub-issue of a parent**: `gh issue create --repo "${BLOG_ISSUE_REPO:?}" --parent <parent> ...`, or `gh issue edit --repo "${BLOG_ISSUE_REPO:?}" <parent> --add-sub-issue <child>` afterwards (`gh` 2.94+). Older `gh`: `gh api --method POST "repos/${BLOG_ISSUE_REPO:?}/issues/<parent>/sub_issues" -F sub_issue_id=<child-db-id>` (database id, as in **Blocking** below). Without sub-issues, put `Part of #<parent>` at the top of the child body.
- **Blocking**: GitHub's **native issue dependencies**, the canonical, UI-visible representation. Add an edge with `gh issue create --repo "${BLOG_ISSUE_REPO:?}" --blocked-by <n>,<n> ...` or `gh issue edit --repo "${BLOG_ISSUE_REPO:?}" <child> --add-blocked-by <blocker>` (`gh` 2.94+). Older `gh`: `gh api --method POST "repos/${BLOG_ISSUE_REPO:?}/issues/<child>/dependencies/blocked_by" -F issue_id=<blocker-db-id>`, where `<blocker-db-id>` is the blocker's numeric **database id** (`gh api "repos/${BLOG_ISSUE_REPO:?}/issues/<n>" --jq .id`, _not_ the `#number` or `node_id`). Where dependencies aren't available, fall back to a `Blocked by: #<n>, #<n>` line at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api "repos/${BLOG_ISSUE_REPO:?}/issues/<n>" --jq .issue_dependencies_summary.blocked_by` (open blockers only; 0 means startable). `gh issue view --repo "${BLOG_ISSUE_REPO:?}" <n> --json blockedBy` also lists closed blockers, so filter it: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Comment on an issue**: `gh issue comment --repo "${BLOG_ISSUE_REPO:?}" <number> --body "..."`
- **Apply / remove labels**: `gh issue edit --repo "${BLOG_ISSUE_REPO:?}" <number> --add-label "..."` / `--remove-label "..."`
- **Close**: post the explanation with `gh issue comment --repo "${BLOG_ISSUE_REPO:?}" <number> --body "..."`, then `gh issue close --repo "${BLOG_ISSUE_REPO:?}" <number>`. On an already-closed issue, `gh issue close --repo "${BLOG_ISSUE_REPO:?}" --comment` drops the comment and still exits 0.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs in the tracker repository run through the same labels and states as issues. The commands in this section explicitly target the configured tracker:

- **Read a PR**: `gh pr view --repo "${BLOG_ISSUE_REPO:?}" <number>`, then `gh pr view --repo "${BLOG_ISSUE_REPO:?}" <number> --comments` (off a TTY, `--comments` prints only the comments, not the body), and `gh pr diff --repo "${BLOG_ISSUE_REPO:?}" <number>` for the diff.
- **List external PRs for triage**: `gh api --paginate "repos/${BLOG_ISSUE_REPO:?}/pulls?state=open" --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Comment / label / close**: `gh pr comment --repo "${BLOG_ISSUE_REPO:?}"`, `gh pr edit --repo "${BLOG_ISSUE_REPO:?}" --add-label`/`--remove-label`, `gh pr close --repo "${BLOG_ISSUE_REPO:?}"`.

GitHub shares one number space across issues and PRs, so a bare `#42` may be either: resolve with `gh pr view --repo "${BLOG_ISSUE_REPO:?}" 42` and fall back to `gh issue view --repo "${BLOG_ISSUE_REPO:?}" 42`.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body. `gh issue create --repo "${BLOG_ISSUE_REPO:?}" --label wayfinder:map`.
- **Child ticket**: an issue linked to the map as a GitHub sub-issue (see **Make an issue a sub-issue of a parent**). Where sub-issues aren't enabled, add the child to a task list in the map body and put `Part of #<map>` at the top of the child body. Labels: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: see **Blocking** under Conventions.
- **Frontier query**: list the map's open sub-issues with no assignee and no open blocker, in map order; the first wins. `gh api --paginate "repos/${BLOG_ISSUE_REPO:?}/issues/<map>/sub_issues" --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`. Without sub-issues, read the children from the map's task list instead, and drop any with an assignee or an open issue in its `Blocked by` line.
- **Claim**: `gh issue edit --repo "${BLOG_ISSUE_REPO:?}" <n> --add-assignee @me`, the session's first write.
- **Resolve**: `gh issue comment --repo "${BLOG_ISSUE_REPO:?}" <n> --body "<answer>"`, then `gh issue close --repo "${BLOG_ISSUE_REPO:?}" <n>`, then add a context pointer (gist + link) under the map's `## Decisions so far` heading.
