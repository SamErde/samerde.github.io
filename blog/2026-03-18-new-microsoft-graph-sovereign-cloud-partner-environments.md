---
image: '/assets/img/banners/ken-suarez-4IxPVkFGJGI-unsplash.jpg'
thumbnail_image: '/assets/img/thumbnails/ken-suarez-4IxPVkFGJGI-unsplash.jpg'
title: 'Microsoft Graph Updates for New Sovereign Cloud Partner Environments'
description: 'Inspect the seven environments built into Microsoft Graph PowerShell 2.36.0 and see the separate sign-in requirements for the new sovereign clouds.'
slug: '/2026-03-18-new-microsoft-graph-sovereign-cloud-partner-environments/'
date: '2026-03-18'
last_update:
  date: '2026-12-27'
update_summary: 'Added GovSGCloud to the 2.36.0 inventory, replaced environment setup commands with local inspection, and clarified the later sign-in requirements.'
authors: [samerde]
tags: [powershell, azure, microsoft-graph]
---

<!-- markdownlint-disable no-inline-html -->

<!-- truncate -->

**Update (December 27, 2026).** See the [corrected environment list and sign-in requirements](#sovereign-cloud-changes).

## Interesting Updates in Microsoft.Graph 2.36.0

You can often learn interesting things by looking at release notes. While reading the [Microsoft Graph PowerShell 2.36.0 release notes](https://github.com/microsoftgraph/msgraph-sdk-powershell/releases/tag/v2.36.0), three things stood out.

> **Re-establish Separate Auth Paths for WAM Enabled/Disabled by @ramsessanchez in [#3542](https://github.com/microsoftgraph/msgraph-sdk-powershell/pull/3542)**
> Can we hope for continued improvements with WAM support in PowerShell?
>
> **fix: update msal dependencies by @gavinbarron in [#3548](https://github.com/microsoftgraph/msgraph-sdk-powershell/pull/3548)**
> Of interest to me due to my work on mitigating MSAL version conflicts for [Maester](https://maester.dev) and the [DLLPickle](https://github.com/samerde/dllpickle) module.
>
> **Add BleuCloud, DelosCloud, and GovSGCloud sovereign cloud environments, remove deprecated Germany cloud by @Copilot in [#3523](https://github.com/microsoftgraph/msgraph-sdk-powershell/pull/3523)**
> What are these new names???

### Looking Deeper

#### Sovereign Cloud Changes

In 2.36.0, PR #3523 added `BleuCloud` for the French partner cloud, `DelosCloud` for the German partner cloud, and `GovSGCloud`. It also removed the deprecated Germany (Blackforest) environment.

To discover all three additions, use `Microsoft.Graph.Authentication` 2.36.0 or later. In a fresh PowerShell 7 session, import the module and check the loaded version.

```powershell
Import-Module Microsoft.Graph.Authentication -MinimumVersion 2.36.0 -ErrorAction Stop
Get-Module Microsoft.Graph.Authentication | Select-Object Name, Version
```

When the version check shows 2.36.0 or later, use [`Get-MgEnvironment`](https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.authentication/get-mgenvironment) to inspect the built-in entries and their endpoints locally.

```powershell
Get-MgEnvironment | Where-Object Type -eq 'Built-in' | Sort-Object Name
```

In the same session, filter the inventory by name to see just the three additions.

```powershell
Get-MgEnvironment | Where-Object {
    $_.Type -eq 'Built-in' -and $_.Name -in @('BleuCloud', 'DelosCloud', 'GovSGCloud')
} | Sort-Object Name
```

[`Add-MgEnvironment`](https://learn.microsoft.com/en-us/powershell/module/microsoft.graph.authentication/add-mgenvironment) creates user-defined entries in the local settings file. A fresh PowerShell session still reads your profile’s saved Graph settings. A same-name user-defined entry [can hide a built-in](https://github.com/microsoftgraph/msgraph-sdk-powershell/blob/v2.36.0/src/Authentication/Authentication/Common/GraphSettings.cs#L82-L97) from the filtered results. Use a clean user profile to see the built-in inventory. On first inspection, the SDK [can create an empty local settings file](https://github.com/microsoftgraph/msgraph-sdk-powershell/blob/v2.36.0/src/Authentication/Authentication/Common/DiskDataStore.cs#L214-L217).

**Correction (December 27, 2026).** The original list omitted `GovSGCloud`, and the examples showed how to add three environments that were already built into 2.36.0. The seven entries below come from the [2.36.0 source](https://github.com/microsoftgraph/msgraph-sdk-powershell/blob/v2.36.0/src/Authentication/Authentication/GraphEnvironmentConstants.cs#L62-L136). The built-in inventory can vary by module version.

| Name | AzureADEndpoint | GraphEndpoint | Type |
| --- | --- | --- | --- |
| `BleuCloud` | `https://login.sovcloud-identity.fr` | `https://graph.svc.sovcloud.fr` | Built-in |
| `China` | `https://login.chinacloudapi.cn` | `https://microsoftgraph.chinacloudapi.cn` | Built-in |
| `DelosCloud` | `https://login.sovcloud-identity.de` | `https://graph.svc.sovcloud.de` | Built-in |
| `Global` | `https://login.microsoftonline.com` | `https://graph.microsoft.com` | Built-in |
| `GovSGCloud` | `https://login.sovcloud-identity.sg` | `https://graph.svc.sovcloud.sg` | Built-in |
| `USGov` | `https://login.microsoftonline.us` | `https://graph.microsoft.us` | Built-in |
| `USGovDoD` | `https://login.microsoftonline.us` | `https://dod-graph.microsoft.us` | Built-in |

**Sign-in update (December 27, 2026).** `Get-MgEnvironment` shows the endpoints known to the SDK. [Microsoft’s sign-in instructions](https://learn.microsoft.com/en-us/powershell/microsoftgraph/authentication-commands?view=graph-powershell-1.0#connect-to-a-sovereign-cloud-with-a-custom-application) require `Microsoft.Graph.Authentication` 2.36.1 or later and a custom app registration in the target cloud to connect to `BleuCloud`, `DelosCloud`, or `GovSGCloud`. Customer eligibility and service availability require separate confirmation for each cloud.

---

## Questions

What is `GovSGCloud` intended for, and how does Singapore fit in? [This commit](https://github.com/microsoftgraph/msgraph-sdk-powershell/commit/0f937c242345f8f2838c324246ccae87ddc00ddc) changed both source comments from references to Singapore to “Sovereign Government Cloud.” If you've seen Microsoft documentation about who the environment is intended for, I’d love to see it.

Keep learning and discovering! Have a great day, friends!

Sam
