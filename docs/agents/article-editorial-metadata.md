# Editorial metadata for technical articles

The article byline labels the original publication date and shows correction and review dates when supplied. Use the relevant topic tags from `blog/tags.yml` to identify a technical article. Tags in the catalog qualify by their normalized permalink. Posts tagged only with community, user-group, or productivity keep the standard byline.

| Field | Evidence to record |
| --- | --- |
| `date` | The first public release of the article. Preserve this date and the dated filename when correcting an existing post. |
| `last_update.date` | The date of the latest substantive correction. Record the affected advice and the exact result you verified or the authoritative reference that supports the change. Routine wording, spelling, formatting, artwork, metadata, and link maintenance leave this field alone. |
| `update_summary` | One sentence explaining what the latest correction changed for the reader. Write it alongside `last_update.date`. A summary without a valid correction date is omitted. |
| `last_reviewed` | The date a completed accuracy review checked the article's material claims, current requirements, and examples against authoritative documentation or versioned source. Record sources, scope, and limitations alongside the review. A completed review can advance this field independently of correction dates and testing claims. A single tested snippet or a correction alone leaves this date as recorded. |

Use quoted `YYYY-MM-DD` dates and omit fields until supported by evidence. Reminders and automated scans leave all public dates and testing claims as recorded. The example illustrates a completed review and a separate correction.

```yaml
title: 'Installing PowerShell with the .NET Tool'
description: 'Install PowerShell as a .NET global tool.'
date: '2025-07-09'
tags: [powershell]
last_update:
  date: '2026-12-27'
update_summary: 'Fixed cleanup in the installation script so it skips the installer file when .NET is already installed.'
last_reviewed: '2026-12-26'
```

## Correct advice in place

1. Apply routine copy fixes silently where the advice and examples already work. For a wrong command, parameter, or result, correct the example and add a short dated note beside it. Link directly to the affected section. Flag operational or security risks at the top. If the premise was wrong, explain why and replace the conclusion.
2. For a resolved incident or a version change that affects the advice, lead with a dated update. Revise the description when the advice changes in a way the description needs to reflect. Keep the original publication date, filename, slug, observed output, and attribution. Record the correction date and replace the one-sentence summary with the latest correction.
3. Commit corrections as new changes in normal contributor workflow so Git retains earlier wording and summaries. Keep earlier revisions in Git. The canonical URL, feed IDs, and pathname-based discussion stay attached to the article.
4. When reviewing an older post, inspect Git diffs before backfilling. Record the original date of the most recent significant revision with a supporting diff. For mixed commits, confirm a significant change independent of photo, metadata, formatting, and spelling edits. Preserve verified values, leave uncertain fields blank, and flag unresolved questions privately.
5. Verify that the article byline, `BlogPosting.dateModified`, and `article:modified_time` agree on the correction date. An accuracy review or later cosmetic change leaves both modification tags alone.

## Minimum requirements and tested examples

Put documented minimum versions beside the relevant example, using `Prerequisites` or adjacent prose with a source. Put `Tested with` immediately beside the exact command or block that you executed and verified against the expected result. Identify the example and record the relevant shell, platform, module, or runtime versions. A single tested snippet supports a callout for that snippet. A date, minimum-version reference, or successful site build supplies no execution evidence. A preview with stubs supports only the explicitly identified preview behavior.

For example, [Microsoft documents PowerShell 6.0 as the minimum for `AdditionalChildPath`](https://learn.microsoft.com/powershell/module/microsoft.powershell.management/join-path#-additionalchildpath). Place that minimum directly above this command.

```powershell
Join-Path -Path $HOME -ChildPath "Documents" -AdditionalChildPath 'PowerShell'
```

The installation pilot covers a different example. It verified the script's cleanup branches on PowerShell 7.6.11, .NET 10.0.16, and Debian GNU/Linux 13 (x64) using a local installer stub and a temporary file. The callout identifies that preview scope.

## Homepage and article consumers

Homepage items can read `metadata.editorial?.updatedAt` and `metadata.editorial?.updateSummary` from the blog item metadata. For the example above they are `2026-12-27T00:00:00.000Z` and the sentence from `update_summary`. Use those fields for a correction label or summary and retain `metadata.description` as the article description. The Recent Articles list keeps its original publication order.

Recently Updated uses the latest verified correction date and summary from listed articles across the entire archive. It shows up to five articles, newest correction first, within an inclusive three-calendar-month window measured in UTC. The build filters the list, and browsers with JavaScript recheck it when readers open or return to the homepage. Browsers without JavaScript keep the most recent build’s list.

Article consumers can also read `metadata.editorial?.reviewedAt` (`2026-12-26T00:00:00.000Z` in the example). Keep review dates and snippet test evidence separate. The correction date drives both modification tags.
