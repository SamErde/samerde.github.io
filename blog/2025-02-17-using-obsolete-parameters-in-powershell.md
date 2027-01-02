---
image: '/assets/img/banners/jadon-kelly-zCnOv_jlbiw-unsplash-cropped.jpg'
thumbnail_image: '/assets/img/thumbnails/jadon-kelly-zCnOv_jlbiw-unsplash.jpg'
social_image: '/assets/img/social/Using-Obsolete-Parameters-In-PowerShell.png'
title: 'Using Obsolete Parameters in PowerShell'
description: 'How to deprecate a parameter in your PowerShell functions without breaking existing scripts.'
slug: '/2025-02-17-using-obsolete-parameters-in-powershell/'
date: '2025-02-17'
authors: [samerde]
tags: [powershell, scripting]
last_update:
  date: '2027-01-01'
update_summary: 'Corrected the sample warning and clarified why the example still requires the deprecated parameter.'
---

<!-- markdownlint-disable no-inline-html -->

<!-- truncate -->

When you maintain PowerShell code for long enough, you may eventually want to stop using one of your original parameters in a function. It may have been used to provide a switch that is no longer needed or an input that is no longer supported. However, you do not want to completely remove that parameter and risk breaking scripts that rely on it. Instead, you can begin deprecating that parameter and mark it as obsolete. The **System.Obsolete** attribute is used to do this.

```powershell
param (
    [System.Obsolete("'Mode' is being replaced by a more flexible set of parameters. It will be removed in a future release. Please use 'Get-Help Test-Obsolete' or visit <https://day3bits.com/2025-02-17-using-obsolete-parameters-in-powershell/> for more information.")]
    [int16]$Mode
)
```

This first snippet shows the parameter declaration by itself. When this parameter is used in a function, the user is warned that it is obsolete, but it will still continue to work.

Here is a full example of the **Obsolete** attribute in use:

```powershell
function Test-Obsolete {
    param (
        # Test mode parameter.
        [Parameter(Mandatory)]
        [Obsolete("'Mode' is being replaced by a more flexible set of parameters. It will be removed in a future release.`n`nPlease use 'Get-Help Test-Obsolete' or visit <https://day3bits.com/2025-02-17-using-obsolete-parameters-in-powershell/> for more information.")]
        [ValidateNotNullOrEmpty()]
        [ValidateRange(0, 5)]
        [int16]
        $Mode
    )

    Write-Output "You chose mode ${Mode}."
} # end function Test-Obsolete
```

Yes, I realize that I'm requiring you to use a parameter that I'm telling you to stop using. 😄 This example is just to demonstrate the warning. In a real-world scenario, you'll want to give your users a way to stop using that parameter.

The downloadable function adds comment-based help and `[CmdletBinding()]`. It uses the same mandatory `-Mode`, validation, warning text, and output as the example above.

- [Full script for this example](https://github.com/SamErde/PowerShell/blob/6ae46b3afcc9f60cff01410cec93322dcd75269b/Snippets/Test-Obsolete.ps1)
- [Latest maintained version](https://github.com/SamErde/PowerShell/blob/main/Snippets/Test-Obsolete.ps1)

Define the function above, then run `Test-Obsolete -Mode 3`. Here's the expected output:

```text
PS C:\Code> Test-Obsolete -Mode 3
WARNING: Parameter 'Mode' is obsolete. 'Mode' is being replaced by a more flexible set of parameters. It will be removed in a future release.

Please use 'Get-Help Test-Obsolete' or visit <https://day3bits.com/2025-02-17-using-obsolete-parameters-in-powershell/> for more information.
You chose mode 3.
PS C:\Code>
```

**January 1, 2027 update.** The original transcript added `-Full` to the help command. The warning above shows what the function actually prints.

**Tested with** PowerShell 7.6.11 on Debian 13 (x64) for the inline function and the invocation above.

You can find a few hundred other sample functions in my [PowerShell repository](https://github.com/SamErde/PowerShell).

This is just one of those little things you can do to improve the experience for people who use your code. Take advantage of it to make your PowerShell code 1% better every day!

Have a great day! ☀️🙏
