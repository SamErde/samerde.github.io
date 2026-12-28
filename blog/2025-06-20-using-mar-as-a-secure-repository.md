---
title: 'Using the Microsoft Artifact Registry (MAR) with PowerShell'
description: 'A trusted and secure source for PowerShell modules, packages, and other application components.'
slug: '/2025-06-20-using-mar-as-a-secure-repository/'
date: '2025-06-20'
last_update:
  date: '2026-12-28'
update_summary: 'Corrected the MAR support timeline and made each install example select its repository by name.'
authors: [samerde]
tags: [powershell, scripting]
---

<!-- markdownlint-disable no-inline-html -->

<!-- truncate -->

**December 28, 2026 correction.** [Check your repository inventory](#getting-started-with-the-microsoft-artifact-registry) before registering MAR. [Default registration depends on the PSResourceGet version](#which-versions-support-mar).

The PowerShell Gallery has long been the "official" public source for PowerShell modules. It is convenient, but some organizations require more strictly vetted and approved software repositories for their environments. This can be achieved by [maintaining a private repository](https://learn.microsoft.com/powershell/gallery/how-to/working-with-local-psrepositories?view=powershellget-3.x&WT.mc_id=MVP_449935) in Azure DevOps, a NuGet-based web server, or even a file share with approved modules hosted in it. With thanks likely given to the [Secure Future Initiative](https://www.microsoft.com/en-us/trust-center/security/secure-future-initiative?msockid=0fb2870f6432600e325592a465d6612b&WT.mc_id=MVP_449935), those organizations now have an option called the [Microsoft Artifact Registry (MAR)](https://mcr.microsoft.com/en-us/?WT.mc_id=MVP_449935).

## What is the Microsoft Artifact Registry (MAR)?

> MAR is a public registry for housing Microsoft's official artifacts, such as container images. MAR enhances security by ensuring only Microsoft can publish official packages, eliminating risks like name squatting. It also improves software supply chain integrity by offering greater transparency and control over artifact provenance.
>
> — [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/gallery/powershellget/supported-repositories?view=powershellget-3.x#microsoft-artifact-registry-mar)

Far from being just a PowerShell module repository, MAR is a container registry that provides application frameworks, CI/CD runners, container images, SDKs, and more. When I wrote this in June 2025, the only PowerShell modules I could find in MAR were Az and its many submodules.

![A screen shot of the Microsoft Artifact Registry, with a view filtered to show the DevOps and Programming Languages categories.](pathname:///assets/img/content/Microsoft-Artifact-Registry.png)

**Update · December 28, 2026.** Az has some company! In its [2026 roadmap](https://devblogs.microsoft.com/powershell/powershell-openssh-and-dsc-team-investments-for-2026/), the PowerShell team outlined plans to make MAR the default trusted repository for PowerShell modules and scripts published by Microsoft. The [catalog](https://mcr.microsoft.com/v2/_catalog) listed `Microsoft.Graph.Users`, `Microsoft.PowerShell.SecretManagement`, and `Microsoft.WinGet.Client` under `psresource/` when I checked. You can [browse the registry](https://mcr.microsoft.com/) to see what's there today.

## Which versions support MAR?

Stable MAR support arrived in **Microsoft.PowerShell.PSResourceGet 1.1.0**, [released January 10, 2025 UTC](https://github.com/PowerShell/PSResourceGet/releases/tag/v1.1.0). [Version 1.1.1](https://github.com/PowerShell/PSResourceGet/releases/tag/v1.1.1), released March 7, 2025 UTC, added [MAR support for listing all packages and matching wildcard names](https://github.com/PowerShell/PSResourceGet/blob/v1.1.1/CHANGELOG/1.1.md#111---2025-03-06) (`FindAll` and `FindByName`).

When I wrote this, [PowerShell 7.6.0-preview.4](https://github.com/PowerShell/PowerShell/releases/tag/v7.6.0-preview.4), released April 8, 2025, bundled [PSResourceGet 1.1.1](https://github.com/PowerShell/PowerShell/blob/v7.6.0-preview.4/src/Modules/PSGalleryModules.csproj#L16). [PowerShell 7.6.0](https://github.com/PowerShell/PowerShell/releases/tag/v7.6.0) shipped March 18, 2026, with [PSResourceGet 1.2.0](https://github.com/PowerShell/PowerShell/blob/v7.6.0/src/Modules/PSGalleryModules.csproj#L16).

Default registration arrived separately in PSResourceGet 1.3.0-preview1, released May 20, 2026. Starting with that version, `Get-PSResourceRepository` initializes a missing repository store with `MicrosoftArtifactRegistry` and `PSGallery`. The built-in MAR entry is trusted and has priority 40. If a store already exists, PSResourceGet uses the registrations in that store. [Release notes](https://github.com/PowerShell/PSResourceGet/releases/tag/v1.3.0-preview1) · [Microsoft Learn](https://learn.microsoft.com/en-us/powershell/gallery/powershellget/supported-repositories?view=powershellget-3.x#the-default-repositories)

## Getting Started with the Microsoft Artifact Registry

Start in PowerShell 7. Check which versions of PSResourceGet are available and which version, if any, is already loaded in this session.

```powershell
Get-Module -Name Microsoft.PowerShell.PSResourceGet -ListAvailable
Get-Module -Name Microsoft.PowerShell.PSResourceGet
```

Use PSResourceGet 1.1.0 or later for MAR. If you have multiple versions installed, `Get-Command Register-PSResourceRepository` shows which module version supplies the command in this session. Then check the repository inventory. This can initialize the defaults described above if the store doesn't exist yet.

```powershell
Get-PSResourceRepository | Format-List Name, Uri, ApiVersion, Trusted, Priority, IsAllowedByPolicy
```

Look for `https://mcr.microsoft.com/` with API version `ContainerRegistry` and check that it's allowed by policy. If it's already registered under a name made of letters, digits, spaces, dots, underscores, or hyphens, skip registration and use that name in single quotes in place of `MAR`. For example, use `-Repository 'MicrosoftArtifactRegistry'` for the built-in entry. If the inventory command reports an error, resolve it before attempting registration.

If MAR is missing or its only registration uses a name outside that set of characters, you can register it manually where policy allows. This works with PSResourceGet 1.1.0 or later, including the 1.2.0 bundled with PowerShell 7.6.0, and leaves the new entry untrusted. If the name `MAR` is taken, leave the existing entry in place and choose a simple unused name, such as `OfficialMAR`.

```powershell
Register-PSResourceRepository -Name MAR -Uri 'https://mcr.microsoft.com' -ApiVersion ContainerRegistry
```

If an existing store is missing MAR, the `-MicrosoftArtifactRegistry` switch introduced in 1.3.0-preview1 gives you another option. Use it if that name is unused and your policy allows creating the entry as trusted at priority 40. [Built-in registration settings](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/register-psresourcerepository?view=powershellget-3.x#-microsoftartifactregistry)

```powershell
Register-PSResourceRepository -MicrosoftArtifactRegistry
```

Before searching or installing, verify each repository name you intend to use. For example, `Get-PSResourceRepository -Name 'MAR'` should return exactly one entry with the MAR URL and API version above, allowed by policy. Substitute the name from your inventory, and if it matches multiple entries, choose an unambiguous alias where policy allows. Searching MAR doesn't require changing trust or priority. You can choose whether to trust the repository for installation.

If you want to prefer MAR when searching across repositories, use `Set-PSResourceRepository` on the entry you verified. A lower number means higher priority, so a repository at 10 is searched before one at 50. The examples below select a repository by name and work without that change.

![June 2025 Windows Terminal capture showing MAR registered as trusted at priority 10.](pathname:///assets/img/content/MAR-Repository-Setup.png)

*June 2025 terminal capture. I marked my MAR entry trusted and set its priority to 10.*

## Finding modules in MAR

With PSResourceGet 1.1.0 or later, this looks up `Az.CognitiveServices` by its exact name in MAR. Use the name you verified in the inventory above.

```powershell
Find-PSResource -Name Az.CognitiveServices -Type Module -Repository MAR
```

With PSResourceGet 1.1.1 or later, this searches the same registry for module names beginning with `Az`.

```powershell
Find-PSResource -Name 'Az*' -Type Module -Repository MAR
```

## Limitations

In PSResourceGet 1.3.1, MAR still doesn't support searches by tag, command, or DSC resource name. To search by those criteria in the PowerShell Gallery, use `Find-PSResource` with `-Repository PSGallery` after verifying that entry as described below. [Tagged search implementation](https://github.com/PowerShell/PSResourceGet/blob/v1.3.1/src/code/ContainerRegistryServerAPICalls.cs#L154-L186)

## Installing from a specific repository

**December 28, 2026 correction.** The examples specify the source for each module, so the repository priority settings can stay as they are.

With PSResourceGet 1.1.0 or later, the first example requests `Az.CognitiveServices` from MAR. Replace `MAR` with your verified registry name if it differs. The second requests `Az.Automation` from the PowerShell Gallery. Before using `-Repository PSGallery`, check that `Get-PSResourceRepository -Name 'PSGallery'` returns exactly one entry that's allowed by policy and uses `https://www.powershellgallery.com/api/v2` with API version `V2`. If a repository is untrusted, review the install prompt before proceeding. [Microsoft Learn on MAR support](https://learn.microsoft.com/en-us/powershell/gallery/powershellget/supported-repositories?view=powershellget-3.x#microsoft-artifact-registry-mar)

```powershell
Install-PSResource -Name Az.CognitiveServices -Scope CurrentUser -Repository MAR
Install-PSResource -Name Az.Automation -Scope CurrentUser -Repository PSGallery
```

![The output of running `Get-InstalledPSResource -Name Az.*`.](pathname:///assets/img/content/MAR-Modules-Installed.png)

*June 2025 terminal capture. In my original run, repository priority directed the first install to MAR, which supplied **Az.CognitiveServices** and its dependency **Az.Accounts**. I explicitly selected PSGallery for **Az.Automation**. The revised examples explicitly select a source for both modules.*

That's it for now! For more information, check the official documentation on [Microsoft Learn](https://learn.microsoft.com/powershell/gallery/powershellget/supported-repositories?view=powershellget-3.x&WT.mc_id=MVP_449935#microsoft-artifact-registry-mar).

Thanks to Sean Wheeler for the tip and the great documentation, as always!

Have a great day! ☀️🙏
