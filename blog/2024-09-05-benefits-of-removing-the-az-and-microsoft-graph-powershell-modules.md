---
image: '/assets/img/banners/samu-lopez-T6u10VL2kjo-unsplash.jpg'
thumbnail_image: '/assets/img/thumbnails/samu-lopez-T6u10VL2kjo-unsplash.jpg'
social_image: '/assets/img/social/removing-the-az-and-microsoft-graph-powershell-modules.png'
title: 'The Benefits of Removing the Az and Microsoft.Graph PowerShell Modules'
description: 'Save time and simplify your workspace by removing all unused PowerShell modules.'
slug: '/2024-09-05-benefits-of-removing-the-az-and-microsoft-graph-powershell-modules/'
date: '2024-09-05'
last_update:
  date: '2026-12-27'
update_summary: 'Preview the Az and Graph module versions selected for cleanup and keep the dependencies that retained modules need.'
authors: [samerde]
tags: [powershell, scripting, azure, microsoft-graph]
---

The Microsoft Graph SDK v2.23.0 was released today, and with it, the updated Microsoft Graph PowerShell module. You can use `Update-Module` or `Update-PSResource` to update this module, or you can try out my new [PSPreworkout](https://day3bits.com/PSPreworkout) module's `Update-AllTheThings` function.

<!-- truncate -->

Before uninstalling anything, [preview the Az and Graph module versions selected for removal](#preview-and-remove-the-modules).

:::note
> `Update-AllTheThings` was built to update all installed PowerShell modules and scripts, PowerShell help, WinGet packages, and Chocolatey packages in one shot. (It also has the beginnings of very basic support for Linux and macOS packages.) Please try it out and share your feedback to help it improve!
>
> ```powershell
> Install-Module -Name PSPreworkout
> Import-Module -Name PSPreworkout
> Update-AllTheThings
> ```

:::

Regardless of how you update, you may find that it takes a terribly long time to update these modules. Minutes, even!!! 😱 Many people have probably followed the same steps that I did to get here, and many of us have wasted hours while waiting for the `Update-Module` and `Update-Help` commands to finish.

```powershell
# We installed ALL OF THE THINGS 🧹🤪
Install-Module -Name Az
Install-Module -Name Microsoft.Graph
```

These two packages bring in a lot of dependencies. In September 2024, [Az 12.3.0](https://www.powershellgallery.com/packages/Az/12.3.0) listed 90 direct dependencies and [Microsoft.Graph 2.23.0](https://www.powershellgallery.com/packages/Microsoft.Graph/2.23.0) listed 39. How many modules these commands actually add depends on what's already installed.

## Preview and remove the modules

**December 27, 2026 update.** The cleanup now previews the module versions it will remove and protects dependencies of modules you keep.

My advice is to review the modules you have installed and uninstall the ones you don't use. This walkthrough uses PowerShell 7 with PowerShellGet 2.x. Start with [`Get-InstalledModule`](https://learn.microsoft.com/en-us/powershell/module/powershellget/get-installedmodule?view=powershellget-2.x) to see modules installed through PowerShellGet. `Get-Module -ListAvailable` also finds modules available on your module path, including built-in modules and ones installed another way.

If you use PSResourceGet, its equivalents are [`Get-InstalledPSResource`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/get-installedpsresource?view=powershellget-3.x), [`Uninstall-PSResource`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/uninstall-psresource?view=powershellget-3.x) and [`Install-PSResource`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.psresourceget/install-psresource?view=powershellget-3.x).

The full cleanup covers `Az`, `Microsoft.Graph` and `Microsoft.Graph.Beta`, including submodules you installed on their own. In the [generally available Microsoft Graph PowerShell SDK v2](https://devblogs.microsoft.com/microsoft365dev/upgrade-to-microsoft-graph-powershell-sdk-v2-now-generally-available/), `Microsoft.Graph` calls the `/v1.0` endpoint and `Microsoft.Graph.Beta` calls the `/beta` endpoint. The Beta name describes the API endpoint. A Beta module can itself be a stable package release.

Start a fresh session with `pwsh -NoProfile` so your profile doesn't load the modules you're removing. For modules installed in the AllUsers scope on Windows, use an elevated session.

Run the first block to see which names and versions would be removed. To keep a module, put its exact name in `$keepNames` and rerun the block. This keeps every installed version of that module and its manifest-listed dependencies. The cleanup also keeps all installed Authentication versions whenever a Graph module will remain. For example, [Microsoft.Graph.Beta 2.23.0](https://www.powershellgallery.com/packages/Microsoft.Graph.Beta/2.23.0) requires Microsoft.Graph.Authentication 2.23.0.

```powershell
$keepNames = @()  # For example, @('Az.Accounts', 'Microsoft.Graph.Beta.Users')
$toRemove = @()

$toRemove = @(& {
    $moduleNames = Get-InstalledModule -ErrorAction Stop |
        Where-Object Name -Match '^(Az|Microsoft\.Graph)(\.|$)' |
        Select-Object -ExpandProperty Name
    $remaining = @(foreach ($name in $moduleNames) {
        Get-InstalledModule -Name $name -AllVersions -AllowPrerelease -ErrorAction Stop
    })
    $manifests = @(Get-Module -ListAvailable -ErrorAction Stop)
    $missing = $remaining | Where-Object InstalledLocation -CNotIn $manifests.ModuleBase
    if ($missing) {
        throw "Could not read installed module manifests for: $($missing.Name -join ', ')"
    }

    # Plan removals in batches, starting with modules that nothing else needs.
    $plan = @(do {
        $needed = @(foreach ($module in $manifests) {
            $references = @($module.RequiredModules) + @($module.NestedModules)
            # Az modules can declare package dependencies in ModuleList.
            if ($module.Name -match '^Az(\.|$)') {
                $references += @($module.ModuleList)
            }
            $references | Where-Object { $_.Name -and $_.Name -ne $module.Name } |
                Select-Object -ExpandProperty Name
        })
        $graphNames = @($remaining.Name) + @($manifests.Name)
        if ($graphNames | Where-Object { $_ -match '^Microsoft\.Graph(\.|$)' -and $_ -ne 'Microsoft.Graph.Authentication' }) {
            $needed += 'Microsoft.Graph.Authentication'
        }

        $next = @($remaining | Where-Object {
            $_.Name -notin $keepNames -and $_.Name -notin $needed
        } | Sort-Object Name, Version)
        $next
        $remaining = @($remaining | Where-Object Name -NotIn $next.Name)
        $manifests = @($manifests | Where-Object ModuleBase -CNotIn $next.InstalledLocation)
    } while ($next.Count))

    if ($remaining | Where-Object Name -NotIn $keepNames) {
        Write-Warning 'Some modules are still needed or could not be ordered for removal.'
    }
    $plan
})
$toRemove | Format-Table Name, Version -AutoSize
```

Once the preview completes and the list looks right, run this once in the same session to uninstall the displayed versions. PowerShellGet's dependency checks stay enabled. If the inventory reports an error, resolve it and preview again. If a removal fails or another copy is installed in a different scope, rerun the inventory and review the remaining versions before continuing.

```powershell
$approvedModules = $toRemove
$toRemove = @()
foreach ($module in $approvedModules) {
    Uninstall-Module -InputObject $module -ErrorAction Stop
    if (Test-Path -LiteralPath $module.InstalledLocation -ErrorAction Stop) {
        throw "The installation folder for $($module.Name) $($module.Version) still exists."
    }
}
```

I tested the selection and removal calls on PowerShell 7.6.10 on Debian 13 with mock inventories and stubbed uninstall commands.

Now reinstall the modules you need. Here are nine to start with. Tailor the list to the scripts you run.

- Az.Accounts
- Az.Resources
- Az.Tools.Predictor
- Microsoft.Graph.Applications
- Microsoft.Graph.Authentication
- Microsoft.Graph.Groups
- Microsoft.Graph.Users
- Microsoft.Graph.Identity.DirectoryManagement
- Microsoft.Graph.Identity.SignIns

Whether you install this list, or others, installing them in batch is fairly straightforward with an array:

```powershell
$ModulesToInstall = @(
    'Az.Accounts'
    'Az.Resources'
    'Az.Tools.Predictor'
    'Microsoft.Graph.Applications'
    'Microsoft.Graph.Authentication'
    'Microsoft.Graph.Groups'
    'Microsoft.Graph.Users'
    'Microsoft.Graph.Identity.DirectoryManagement'
    'Microsoft.Graph.Identity.SignIns'
)
foreach ($module in $ModulesToInstall) { Install-Module -Name $module -Scope CurrentUser }
```

Run `Get-InstalledModule` again and check that the modules and versions you need are on the list. When you need to check older versions too, use `Get-InstalledModule -Name <module> -AllVersions` with the exact module name.

I started doing this because I was tired of waiting for updates to modules I never used. Keeping the modules my scripts actually need gives me a shorter list to maintain. What other modules do you keep installed? Let me know!
