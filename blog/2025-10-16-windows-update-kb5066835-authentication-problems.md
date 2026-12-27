---
title: 'Issues with Windows Update KB5066835 Cause Problems with Authentication Flows'
description: 'After my Teams sign-in failed in PowerShell, Microsoft fixed the Windows 11 HTTP.sys issue in KB5067036.'
slug: '/2025-10-16-windows-update-kb5066835-authentication-problems/'
date: '2025-10-16'
authors: [samerde]
tags: [issue, powershell, windows, microsoft-teams]
last_update:
  date: '2026-12-27'
update_summary: 'Linked to Microsoft’s fix for the HTTP.sys issue and moved the temporary rollback commands to Git history.'
---

> **Resolved October 28, 2025.** Microsoft addressed the Windows 11 HTTP.sys issue that could interrupt localhost connections in the October 28 preview update [KB5067036](https://support.microsoft.com/en-us/servicing/os/windows-11/2025/10/october-28-2025-kb5067036-os-builds-26200-7019-and-26100-7019-preview). Leave installed updates in place if you’re troubleshooting this today. Similar Teams sign-in errors can have other causes.
>
> **Did you use the original workaround?** If you’re unsure whether you received later updates, check Windows Update or ask your IT team to confirm your device is current. For this issue, [Microsoft recommends](https://support.microsoft.com/en-us/servicing/os/windows-11/2025/10/october-14-2025-kb5066835-os-builds-26200-6899-and-26100-6899) installing any applicable updates and restarting the computer, even if there’s nothing to install.

On Wednesday, October 15, 2025, I encountered an unpleasant surprise when I began connecting to Microsoft 365 services to test the latest prerelease version of Maester. I could not connect to Microsoft Teams using PowerShell!

<!-- truncate -->

Here’s what I saw. The `netsh` suggestion came from the diagnostic error output.

```text
Import-Module Maester
Connect-Maester -Service All -TenantId $MyTenantId
Connect-MicrosoftTeams: ~\Documents\PowerShell\Modules\Maester\1.3.90\public\Connect-Maester.ps1:284
Line |
 284 |                    Connect-MicrosoftTeams > $null
     |                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
     | One or more errors occurred. (An HttpListenerException occurred while listening on
     | http://localhost:52723/ for the system browser to complete the login. Possible cause and
     | mitigation: the app is unable to listen on the specified URL; run 'netsh http add
     | iplisten 127.0.0.1' from the Admin command prompt.)
Connect-MicrosoftTeams: ~\Documents\PowerShell\Modules\Maester\1.3.90\public\Connect-Maester.ps1:284
Line |
 284 |                    Connect-MicrosoftTeams > $null
     |                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
     | An HttpListenerException occurred while listening on http://localhost:52723/ for the
     | system browser to complete the login. Possible cause and mitigation: the app is unable to
     | listen on the specified URL; run 'netsh http add iplisten 127.0.0.1' from the Admin
     | command prompt.
Connect-MicrosoftTeams: ~\Documents\PowerShell\Modules\Maester\1.3.90\public\Connect-Maester.ps1:284
Line |
 284 |                    Connect-MicrosoftTeams > $null
     |                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
     | The request is not supported.
Connect-MicrosoftTeams: ~\Documents\PowerShell\Modules\Maester\1.3.90\public\Connect-Maester.ps1:284
Line |
 284 |                    Connect-MicrosoftTeams > $null
     |                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
     | One or more errors occurred. (An HttpListenerException occurred while listening on
     | http://localhost:52723/ for the system browser to complete the login. Possible cause and
     | mitigation: the app is unable to listen on the specified URL; run 'netsh http add
     | iplisten 127.0.0.1' from the Admin command prompt.)
```

The process still opened a browser, which proceeded to show a "localhost refused to connect" error.

The timing made me suspect the update, though I do frequently test prerelease software and it could have been something else. Then I saw a [post from Bryan Dam](https://x.com/bdam555/status/1978935615807783322) and a reply from [Susan Bradley](https://x.com/SBSDiva) that pointed me in the same direction.

[![Bryan Dam reported problems with localhost after the October updates. Susan Bradley replied with a link to Cisco Duo’s article.](pathname:///assets/img/content/twitter-KB5066835.png)](https://x.com/bdam555/status/1978935615807783322)

Susan Bradley shared [Cisco Duo’s article about Duo Desktop detection on Windows 11](https://help.duo.com/s/article/9527). There was also a [discussion on AskWoody](https://www.askwoody.com/forums/topic/october-2025-updates-released/#post-2815434).

The Windows release health message I found at the time described a problem with incoming HTTP.sys connections, including connections to localhost.

> Following installation of updates releases on or after October 14 (the Originating KBs listed above), server-side applications that rely on HTTP.sys may experience issues with incoming connections. As a result, IIS websites might fail to load, displaying a message such as "Connection reset – error (ERR_CONNECTION_RESET)", or similar error. This includes websites hosted on http://localhost/, and other IIS connections.

<!-- markdownlint-disable no-inline-html -->

<div id="use-wusa-to-remove-the-patches" style="scroll-margin-top: var(--ifm-navbar-height)"></div>
<div id="use-dism-to-remove-the-patches" style="scroll-margin-top: var(--ifm-navbar-height)"></div>
<div id="use-the-pswindowsupdate-powershell-module" style="scroll-margin-top: var(--ifm-navbar-height)"></div>

<!-- markdownlint-enable no-inline-html -->

## What I did in October 2025

If an old link brought you here for WUSA, DISM, or PSWindowsUpdate, leave installed updates in place. [Microsoft fixed the documented HTTP.sys issue on October 28, 2025](https://support.microsoft.com/en-us/servicing/os/windows-11/2025/10/october-28-2025-kb5067036-os-builds-26200-7019-and-26100-7019-preview). Follow your usual update process to check for applicable updates and restart.

In October 2025, I used PSWindowsUpdate to remove KB5066835 and KB5065789, the two updates mentioned in the Cisco Duo article. I rebooted, and Teams sign-in worked again. I removed both updates and rebooted in the same test, so I couldn’t isolate which change restored sign-in on my computer.

The [original rollback commands in Git history](https://github.com/SamErde/samerde.github.io/blob/27d7a48ddf3c0442c050741eb58befbbdfe548fa/blog/2025-10-16-windows-update-kb5066835-authentication-problems.md#L62-L105) are here for historical reference.

Thank you!

Sam
