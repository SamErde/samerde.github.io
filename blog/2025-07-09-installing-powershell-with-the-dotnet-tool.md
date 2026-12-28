---
title: 'Installing PowerShell with the .NET Tool'
description: 'Install PowerShell as a .NET global tool for your Windows account, choose a package version, and check which copy of pwsh you’re running.'
slug: '/2025-07-09-installing-powershell-with-the-dotnet-tool/'
date: '2025-07-09'
authors: [samerde]
tags: [powershell, dotnet]
last_update:
  date: '2026-12-28'
update_summary: 'Corrected the .NET SDK channel guidance, replaced the faulty script walkthrough with manual steps, and showed how to select and verify the PowerShell tool version.'
---

There are a surprising number of ways that you can install PowerShell. If you already have the .NET SDK on Windows, you can install PowerShell as a [.NET global tool](https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools) for your user account without local admin rights.

> **Update · December 28, 2026** — I gave two different defaults for the SDK installer in the original post. Microsoft’s installer defaults to LTS. The [manual steps](#installation) below also avoid a cleanup bug in the original script.

<!-- truncate -->

## Installation

There are three choices to keep straight. The SDK installer channel determines which **.NET SDK** you get. The `dotnet tool install --version` option selects the **PowerShell package**. When you type `pwsh`, shell command resolution and the order of directories on `PATH` determine which **executable** starts.

### Check the SDK and runtimes

Start outside any project folder that might select an SDK through [`global.json`](https://learn.microsoft.com/en-us/dotnet/core/tools/global-json). Check which `dotnet.exe` is available and [what it can see](https://learn.microsoft.com/en-us/dotnet/core/install/how-to-detect-installed-versions).

```powershell
$Dotnet = Get-Command dotnet.exe -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty Source
if ($Dotnet) {
    $Dotnet
    & $Dotnet --list-sdks
    & $Dotnet --list-runtimes
    & $Dotnet --version
}
```

A runtime-only installation can provide `dotnet.exe` and return an empty SDK list. For the PowerShell 7.6 examples here, look for a .NET 10 SDK and both `Microsoft.NETCore.App` and `Microsoft.WindowsDesktop.App` 10.0.x runtimes of the same architecture. `--version` reports the SDK actually selected. If the commands succeed and show a compatible SDK and both runtimes, [skip to the tool check](#check-for-an-existing-tool). If there’s no `dotnet.exe` or you’re missing a prerequisite, continue with SDK setup.

### Install the SDK for your account if needed

[Microsoft’s installer](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-install-script) defaults to the LTS SDK channel. The example uses the explicit `10.0` channel to match PowerShell 7.6 even when the LTS channel moves to a newer .NET line. Choose an SDK and runtimes that meet the requirements of the PowerShell package you want. There is no general requirement to use the STS channel.

Microsoft provides [`dotnet-install.ps1`](https://dot.net/v1/dotnet-install.ps1) primarily for automation. On a managed computer, follow your organization’s software installation policy.

Create a new, empty temporary download folder for this attempt, separate from the SDK folder. Save the installer there and review it. If Windows blocks the downloaded file and your policy permits running it, see [Microsoft’s guidance on unblocking a reviewed script](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/unblock-file). From the download folder, run the following. If you already have a newer SDK in `$HOME\.dotnet`, choose a separate user-owned `$SdkRoot` for this installation.

```powershell
$SdkRoot = Join-Path $HOME '.dotnet'
& .\dotnet-install.ps1 -Channel '10.0' -InstallDir $SdkRoot -NoPath -ErrorAction Stop
if (-not $?) {
    throw 'The SDK installer reported an error.'
}

$Dotnet = Join-Path $SdkRoot 'dotnet.exe'
if (-not (Test-Path -LiteralPath $Dotnet -PathType Leaf)) {
    throw "The SDK host was not found at $Dotnet."
}
& $Dotnet --version
if ($LASTEXITCODE -ne 0) {
    throw "The SDK check failed with exit code $LASTEXITCODE."
}

& $Dotnet --list-runtimes
if ($LASTEXITCODE -ne 0) {
    throw "The runtime check failed with exit code $LASTEXITCODE."
}
```

Confirm the selected SDK and both Windows runtimes before continuing. If the download, installer, or check fails, stop at that step. After the attempt, even if it failed or you cancelled it, delete only the installer or partial download from the temporary folder you created. The SDK lives separately in `$SdkRoot`.

For a profile-local SDK, set `DOTNET_ROOT` to the SDK folder and add that folder to `PATH` for shells that should use it. [Microsoft’s environment variable guidance](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-install-script#set-environment-variables) explains how to make those settings available in a new shell. If an [architecture-specific .NET root](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-environment-variables#dotnet_root-dotnet_rootx86-dotnet_root_x86-dotnet_root_x64) is already set, check where it points since it takes precedence for matching executables. Session-only changes go away when you close the shell.

### Check for an existing tool

Use the `$Dotnet` path from the SDK check or installation to list the global tools for your account.

```powershell
& $Dotnet tool list --global
if ($LASTEXITCODE -ne 0) {
    throw "The global tool list failed with exit code $LASTEXITCODE."
}
```

If `powershell` is listed, [verify that installation](#which-copy-of-powershell-am-i-running). For a new installation, [choose a version below](#installing-lts). The unversioned command, `dotnet tool install --global PowerShell`, asks your configured package sources for the latest stable version. Check that package’s SDK and runtime requirements if you use it.

## Using a Script

In the original script, finding `dotnet` skips the download and the assignment to `$DownloadPath`. The script still tries to use that path during cleanup. Finding `dotnet` also tells you nothing about whether the SDK is installed.

**December 28, 2026 update.** Both revisions still contain that cleanup bug. Follow the [manual steps](#installation). When automating the download, keep it in a temporary folder created for that run and put cleanup in a `finally` block within the download branch.

- [Original script reference, pinned to the revision discussed here](https://github.com/SamErde/PowerShell/blob/9b1d53ee142b446b4d087d42edc86976284e7420/General/Install-PowerShellAsDotNetTool.ps1)
- [Maintained script reference on GitHub](https://github.com/SamErde/PowerShell/blob/main/General/Install-PowerShellAsDotNetTool.ps1)

## Installing LTS

I originally said I’d add an LTS parameter to the companion script. As of December 28, 2026, the maintained script has no release selector. Use [`--version`](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-install) to pick the PowerShell package yourself.

[PowerShell 7.6 is an LTS line built on .NET 10](https://learn.microsoft.com/en-us/powershell/scripting/install/powershell-support-lifecycle). With the SDK and runtimes checked and no existing PowerShell global tool, choose **one** of these commands. For an exact package version, here’s [7.6.11](https://www.nuget.org/packages/PowerShell/7.6.11) as an example.

```powershell
& $Dotnet tool install --global PowerShell --version '7.6.11'
if ($LASTEXITCODE -ne 0) {
    throw "PowerShell installation failed with exit code $LASTEXITCODE."
}
```

To get the latest stable patch within the 7.6 line, use the floating version range `7.6.*`. The wildcard syntax requires the .NET 8 SDK or later. It stays within 7.6 when a future LTS line ships.

```powershell
& $Dotnet tool install --global PowerShell --version '7.6.*'
if ($LASTEXITCODE -ne 0) {
    throw "PowerShell installation failed with exit code $LASTEXITCODE."
}
```

Here’s my original July 2025 screenshot looking up the LTS release two ways. It shows `v7.4.11` as a historical example. The braces around the value from the [repository metadata](https://github.com/PowerShell/PowerShell/blob/master/tools/metadata.json) show that `LTSReleaseTag` is a list.

![PowerShell output showing two LTS version lookups in July 2025](pathname:///assets/img/content/PowerShell-LTS-Version-Release-Commands.png)

## Limitations

### Which copy of PowerShell am I running?

Open a new shell. If needed, make the SDK and runtime settings from above available there. The default global tool directory is `$HOME\.dotnet\tools`. Check that it’s in your user `PATH` if you want to start the tool by name. Run the SDK and tool list checks again to see the installed package version, then compare the executable on `PATH` with the global tool’s launcher.

```powershell
Get-Command pwsh -All -ErrorAction SilentlyContinue

$OnPath = Get-Command pwsh.exe -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty Source
if ($OnPath) {
    $OnPath
    & $OnPath --version
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "The PowerShell executable on PATH exited with code $LASTEXITCODE."
    }
}

$ToolPath = Join-Path $HOME '.dotnet\tools\pwsh.exe'
if (-not (Test-Path -LiteralPath $ToolPath -PathType Leaf)) {
    throw "The global tool launcher was not found at $ToolPath."
}
$ToolPath
& $ToolPath --version
if ($LASTEXITCODE -ne 0) {
    throw "The PowerShell global tool exited with code $LASTEXITCODE."
}
```

An MSI, WinGet, or Store installation can take precedence on `PATH`. A [PowerShell alias or function](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_command_precedence) can also take precedence when you type `pwsh`. The full launcher path checks the global tool directly. If it works but `Get-Command pwsh` finds nothing, check your `PATH`.

Here’s the global tool running in Windows Terminal in July 2025. If you don’t see a profile for it on your machine, check [Windows Terminal’s dynamic profile settings](https://learn.microsoft.com/en-us/windows/terminal/dynamic-profiles) or start the launcher directly.

![Windows Terminal showing a profile for the PowerShell .NET global tool in July 2025](pathname:///assets/img/content/Windows-Terminal-PowerShell-dotnet-global-tool-profile.png)

### Updates and compatibility

Manage the global tool with [`dotnet tool update`](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-update). To stay on 7.6, use `dotnet tool update --global PowerShell --version '7.6.*'` and verify the resulting version. [`dotnet tool uninstall --global PowerShell`](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-uninstall) removes the global tool and leaves the SDK in place.

The original post made broad claims about remoting, modules, and GUI support. Check the [remoting prerequisites](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_requirements) and the requirements of the specific module and version you use.

## Closing Thoughts

This can be handy for development and testing if you already use the .NET SDK. If you’re installing an SDK just to get PowerShell, take a look at [the other installation methods for Windows](https://learn.microsoft.com/en-us/powershell/scripting/install/install-powershell-on-windows).
