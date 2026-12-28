---
title: 'Installing PowerShell with the .NET Tool'
description: 'Install PowerShell as a .NET global tool for your Windows account, choose a package version, and check which copy of pwsh you’re running.'
slug: '/2025-07-09-installing-powershell-with-the-dotnet-tool/'
date: '2025-07-09'
authors: [samerde]
tags: [powershell, dotnet]
last_update:
  date: '2026-12-28'
update_summary: 'Updated the script cleanup note and showed how to check the global tool launcher separately from the copy of PowerShell on PATH.'
---

There are a surprising number of ways that you can install PowerShell. If you already have the .NET SDK on Windows, you can install PowerShell as a [.NET global tool](https://learn.microsoft.com/en-us/dotnet/core/tools/global-tools) for your user account without local admin rights.

> **Update · December 28, 2026** — I gave two different defaults for the SDK installer in the original post. Microsoft’s installer defaults to LTS. The [manual steps](#installation) below also avoid a cleanup bug in the original script. I’ve updated the [version checks](#which-copy-of-powershell-am-i-running) to cover both `pwsh.exe` and `pwsh.cmd`.

<!-- truncate -->

## Installation

There are three choices to keep straight. The SDK installer channel determines which **.NET SDK** you get. The `dotnet tool install --version` option selects the **PowerShell package**. When you type `pwsh`, shell command resolution and the order of directories on `PATH` determine which **executable** starts.

### Check the SDK and runtimes

Start outside any project folder that might select an SDK through [`global.json`](https://learn.microsoft.com/en-us/dotnet/core/tools/global-json). This check lists the `dotnet.exe` paths and probes the first one. To check a different host, replace the assignment to `$Dotnet` in the block with that host’s full path and run the block again.

```powershell
$DotnetPaths = Get-Command dotnet.exe -All -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty Source
$DotnetPaths
$Dotnet = $DotnetPaths | Select-Object -First 1
if ($Dotnet) {
    Write-Output "Checking $Dotnet"
    $Sdks = & $Dotnet --list-sdks
    if ($LASTEXITCODE -ne 0) {
        throw "The SDK list failed with exit code $LASTEXITCODE."
    }
    $Sdks
    & $Dotnet --list-runtimes
    if ($LASTEXITCODE -ne 0) {
        throw "The runtime list failed with exit code $LASTEXITCODE."
    }
    if ($Sdks) {
        & $Dotnet --version
        if ($LASTEXITCODE -ne 0) {
            throw "SDK selection failed with exit code $LASTEXITCODE."
        }
    }
}
```

A runtime-only installation can provide `dotnet.exe` and [return an empty SDK list](https://learn.microsoft.com/en-us/dotnet/core/install/how-to-detect-installed-versions). For the PowerShell 7.6 examples here, look for a .NET 10 SDK and both `Microsoft.NETCore.App` and `Microsoft.WindowsDesktop.App` 10.0.x runtimes of the same architecture. `--version` reports the SDK actually selected. If it reports a usable SDK, check for the existing tool before changing any .NET settings. If the first host has no SDKs or has the wrong architecture, check the other paths before downloading anything. Use `& $Dotnet --info` if you need to see the host architecture. If you have no SDK, [install it](#install-the-sdk-for-your-account-if-needed) and return to the tool check. If the SDK list has entries but selection fails, check the error before continuing.

### Check for an existing tool

Use the `$Dotnet` path from the SDK check or installation to list the global tools for your account.

```powershell
& $Dotnet tool list --global
if ($LASTEXITCODE -ne 0) {
    throw "The global tool list failed with exit code $LASTEXITCODE."
}
```

If `powershell` is listed, [verify that installation](#which-copy-of-powershell-am-i-running) with its existing runtime settings. For a new installation, [choose a version](#installing-lts) if the checked host has the required SDK and runtimes. If it doesn’t, check the other `dotnet.exe` paths before installing an SDK. If you omit `--version` from an install command, the tool installer picks the latest stable package from your configured sources. Check that package’s SDK and runtime requirements before using this option.

### Install the SDK for your account if needed

[Microsoft’s installer](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-install-script) defaults to the LTS SDK channel. The example uses the explicit `10.0` channel to match PowerShell 7.6 even when the LTS channel moves to a newer .NET line. Choose an SDK and runtimes that meet the requirements of the PowerShell package you want. There is no general requirement to use the STS channel.

Microsoft provides [`dotnet-install.ps1`](https://dot.net/v1/dotnet-install.ps1) primarily for automation. On a managed computer, follow your organization’s software installation policy.

Create a new, empty temporary download folder for this attempt, separate from the SDK folder. Save the installer there and review it. If Windows blocks the downloaded file and your policy permits running it, see [Microsoft’s guidance on unblocking a reviewed script](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/unblock-file). From the download folder, run the following. The example installs into an unused SDK folder in your profile, so existing .NET hosts and runtimes stay in place. If the folder already exists, edit `$SdkRoot` below to point to an unused folder.

```powershell
$SdkRoot = Join-Path $HOME '.dotnet-sdk-10'
if (Test-Path -LiteralPath $SdkRoot) {
    throw "Choose an unused SDK folder. $SdkRoot already exists."
}
$SdkArchive = Join-Path $PWD.Path 'dotnet-sdk.zip'
& .\dotnet-install.ps1 -Channel '10.0' -InstallDir $SdkRoot -ZipPath $SdkArchive -NoPath -ErrorAction Stop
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

Confirm the selected SDK and both Windows runtimes before continuing. If the download, installer, or check fails, stop at that step. After the attempt, even if it failed or you cancelled it, delete only this attempt’s downloaded installer, `dotnet-sdk.zip`, and any partial copies in the temporary folder you created. The SDK lives separately in `$SdkRoot`.

If you skipped the earlier tool check, [list your global tools](#check-for-an-existing-tool) now using the new `$Dotnet` path. If you already checked and PowerShell was absent, [choose a package version](#installing-lts).

## Using a Script

In the original script, finding `dotnet` skips the download and the assignment to `$DownloadPath`. The script still tries to use that path during cleanup. Finding `dotnet` also tells you nothing about whether the SDK is installed.

**December 28, 2026 update.** The original script still has that cleanup bug. The maintained script now uses a temporary folder for each download and cleans up its files in a `finally` block. It leaves the PowerShell package version up to your configured NuGet sources. To choose a version or stay on one LTS line, follow the [manual steps](#installation).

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

To get the latest stable patch within the 7.6 line, use the floating version range `7.6.*`. The [wildcard syntax](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-install#options) requires the .NET 8 SDK or later. It stays within 7.6 when a future LTS line ships.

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

**December 28, 2026 update.** My earlier check looked only for `pwsh.exe` under `$HOME`. It could miss a `pwsh.cmd` launcher or a tool installed under a different `DOTNET_CLI_HOME`.

Open a new shell in a trusted folder without a stray `dotnet.exe`. [Windows can search the current directory before `PATH`](https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-createprocessw#parameters). If you set `DOTNET_CLI_HOME` for the installation, set it to the same full path in this shell. Repeat the [SDK](#check-the-sdk-and-runtimes) and [tool list](#check-for-an-existing-tool) checks. Use the same `$Dotnet` path as before. Note the installed PowerShell package version.

Check which application comes first on `PATH` before changing the runtime settings.

```powershell
Get-Command pwsh -All -ErrorAction SilentlyContinue

$OnPath = Get-Command pwsh -CommandType Application -ErrorAction SilentlyContinue |
    Select-Object -First 1 -ExpandProperty Source
$OnPath
```

If you recognize and trust that path, check its version.

```powershell
if ($OnPath) {
    & $OnPath --version
    if ($LASTEXITCODE -ne 0) {
        Write-Warning "The PowerShell launcher on PATH exited with code $LASTEXITCODE."
    }
}
```

An MSI, WinGet, or Store installation can take precedence on `PATH`. A [PowerShell alias or function](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_command_precedence) can also take precedence when you type `pwsh`.

The [PowerShell 7.6.11 global tool launcher](https://github.com/PowerShell/PowerShell/blob/92361602910a28ceb04441f0f0c158ffd07bfd81/src/Microsoft.PowerShell.GlobalTool.Shim/GlobalToolShim.cs#L34-L48) starts `dotnet` by name. If your new tool uses a profile-local SDK or a different host than the first one on `PATH`, configure a dedicated shell for that tool. Set `$Dotnet` to the full path you checked above and run this in that shell.

```powershell
$SdkDir = Split-Path -Parent $Dotnet
$env:PATH = "$SdkDir;$env:PATH"
$env:DOTNET_ROOT = $SdkDir
Get-Command dotnet.exe -CommandType Application | Select-Object -First 1 -ExpandProperty Source
```

Confirm PowerShell resolves the SDK host you checked. The `PATH` change puts that SDK first for `PATH` lookups. `DOTNET_ROOT` tells the launcher’s own .NET host where to find its runtime. An [architecture-specific .NET root](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-environment-variables#dotnet_root-dotnet_rootx86-dotnet_root_x86-dotnet_root_x64) takes precedence if it’s already set. Point the matching variable at `$SdkDir` in that shell too, such as `$env:DOTNET_ROOT_X64 = $SdkDir` for an x64 launcher. Closing this shell restores your usual environment.

Now check the global tool directly. The launcher can be `pwsh.exe` or `pwsh.cmd`. The .NET CLI normally puts global tools under your home folder. If you open another shell, restore the same `DOTNET_CLI_HOME` setting there too.

```powershell
$CliHome = if ($env:DOTNET_CLI_HOME) { $env:DOTNET_CLI_HOME } else { $HOME }
$Tools = Join-Path $CliHome '.dotnet\tools'
$Launchers = @(
    foreach ($Name in 'pwsh.exe', 'pwsh.cmd') {
        $Path = Join-Path $Tools $Name
        if (Test-Path -LiteralPath $Path -PathType Leaf) { $Path }
    }
)
if ($Launchers.Count -ne 1) {
    throw "Expected one PowerShell launcher in '$Tools'. Found $($Launchers.Count)."
}
$ToolPath = $Launchers[0]
$ToolPath
& $ToolPath --version
if ($LASTEXITCODE -ne 0) {
    throw "The PowerShell global tool exited with code $LASTEXITCODE."
}
```

Compare the version it reports with the PowerShell package version from `dotnet tool list --global`. If the full path works but `Get-Command pwsh` finds nothing, check whether the directory in `$Tools` is on `PATH` in the shell where you want to use the tool.

Here’s the global tool running in Windows Terminal in July 2025. If you don’t see a profile for it on your machine, check [Windows Terminal’s dynamic profile settings](https://learn.microsoft.com/en-us/windows/terminal/dynamic-profiles) or start the launcher directly.

![Windows Terminal showing a profile for the PowerShell .NET global tool in July 2025](pathname:///assets/img/content/Windows-Terminal-PowerShell-dotnet-global-tool-profile.png)

### Updates and compatibility

Manage the global tool with [`dotnet tool update`](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-update). If your existing tool is on 7.6 and you want to stay on that line, use the same `$Dotnet` path and the following command. Then [verify the resulting version](#which-copy-of-powershell-am-i-running).

```powershell
& $Dotnet tool update --global PowerShell --version '7.6.*'
if ($LASTEXITCODE -ne 0) {
    throw "PowerShell update failed with exit code $LASTEXITCODE."
}
```

You can also [uninstall the global tool](https://learn.microsoft.com/en-us/dotnet/core/tools/dotnet-tool-uninstall) and keep the SDK.

The original post made broad claims about remoting, modules, and GUI support. Check the [remoting prerequisites](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_remote_requirements) and the requirements of the specific module and version you use.

## Closing Thoughts

This can be handy for development and testing if you already use the .NET SDK. If you’re installing an SDK just to get PowerShell, take a look at [the other installation methods for Windows](https://learn.microsoft.com/en-us/powershell/scripting/install/install-powershell-on-windows).
