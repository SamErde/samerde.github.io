---
image: '/assets/img/banners/markus-winkler-jIqivemHqdI-unsplash.jpg'
image_alt: 'Trains wait beneath a network of overhead wires at Stuttgart station.'
thumbnail_image: '/assets/img/thumbnails/markus-winkler-jIqivemHqdI-unsplash-th.jpg'
social_image: '/assets/img/social/powershell-dot-sourcing-gate.png'
title: 'How and Why to Ship Your PowerShell Scripts with a Dot-Sourcing Gate'
description: 'A dot-sourcing gate allows you to run a PowerShell script directly or dot-source the same file to reuse its function. Learn where to put the gate, how to forward parameters, and how to test both paths.'
slug: '/2026-12-29-powershell-dot-sourcing-gate/'
date: '2026-12-29'
authors: [samerde]
tags: [powershell, scripting]
---

Let's think about the times that you have a PowerShell script that you need to send to a colleague or customer. Do you want them to be able to execute the `.PS1` script file directly, or is it meant to be dot-sourced with a reusable function? Does your recipient even know what "dot-source" means?

I like to allow for both scenarios in the same file. This makes it easier for any recipient of your scripts to get started quickly. A small check at the bottom of the file makes this possible. It's called a 'dot-sourcing gate,' and this post walks through how to use one.

<!-- truncate -->

## What happens when you dot-source a script?

When you run `./MyScript.ps1`, PowerShell creates a [child scope](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_scopes) for the script. A function defined there is available to the script while it runs. You get the same result if you use the [call operator](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_operators#call-operator-) by running `& ./MyScript.ps1`.

When you run `. ./MyScript.ps1`, the dot followed by a space tells PowerShell to run the script in your *current scope*. You can still call the function from that scope after the script finishes.

NOTE: All three commands run the script, including any top-level commands in the file. To make the script work predictably, I recommend that scripts with reusable functions in them have all work moved into a function (or functions), then decide whether to call the function at the end of the script.

See also: [about_Scripts](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_scripts#script-scope-and-dot-sourcing).

## Give it a try!

Save this as `MyScript.ps1`.

```powershell
function Invoke-MyScript {
    param (
        [string] $Name = 'World'
    )

    "Hello, $Name"
}

if ($MyInvocation.InvocationName -ne '.') {
    Invoke-MyScript @args
}
```

Open a fresh PowerShell session in the directory where you saved the file. Try running the script both ways.

```powershell
./MyScript.ps1
& ./MyScript.ps1
```

**Output**

```text
Hello, World
Hello, World
```

Now, try dot-sourcing it.

```powershell
. ./MyScript.ps1
```

No output! That's exactly what we wanted. The gate skipped the call to `Invoke-MyScript`. Now we can call the *imported function* ourselves.

```powershell
Invoke-MyScript -Name 'Alice'
```

**Output**

```text
Hello, Alice
```

## How does the gate work?

PowerShell tells us how the script was called in [`$MyInvocation.InvocationName`](https://learn.microsoft.com/dotnet/api/system.management.automation.invocationinfo.invocationname). Here's what the script sees when you run those same three commands.

| What you type | `$MyInvocation.InvocationName` | Does the gate call `Invoke-MyScript`? | Is the function available in the current scope afterward? |
| --- | --- | --- | --- |
| `./MyScript.ps1` | `./MyScript.ps1` | Yes | No |
| `& ./MyScript.ps1` | `&` | Yes | No |
| `. ./MyScript.ps1` | `.` | No | Yes |

Did you notice that all three commands have dots in them? Only when you dot-source the script is the *entire value* of `InvocationName` a single dot. That's why `-ne '.'` works.

Keep the check *outside* the function. [`$MyInvocation`](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_automatic_variables#myinvocation) describes the command that's running. Call `Invoke-MyScript -Name 'Alice'` and the invocation name inside the function is `Invoke-MyScript`. We want to know how you called the *script*.

If you're coming from Python, this may remind you of [`if __name__ == "__main__":`](https://docs.python.org/3/library/__main__.html#idiomatic-usage). One difference worth remembering is that dot-sourcing puts the definitions right in your current scope. A Python module gets its own namespace.

## How do I pass arguments to the function?

We just passed `'Alice'` directly to the function. What happens if we pass it to the *script* instead?

```powershell
./MyScript.ps1 'Alice'
```

**Output**

```text
Hello, Alice
```

We didn't declare a `Name` parameter on the script. We declared it on the *function*. How did `'Alice'` make it from one to the other?

In a simple script like this one, PowerShell puts the arguments it didn't bind to a script parameter in an automatic variable called [`$args`](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_automatic_variables#args). It's an array. In this example, the array has just one item, `'Alice'`.

`Invoke-MyScript @args` passes those arguments along to the function. Using `@` in place of `$` here is called [splatting](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_splatting#splatting-command-parameters). You can even pass `-Name` to the script.

```powershell
./MyScript.ps1 -Name 'Alice'
```

**Output**

```text
Hello, Alice
```

If that's all you need, you're done!

<details>
<summary>What if I build the argument list myself?</summary>

Use a [hashtable](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_splatting#splatting-with-hash-tables) when you want to supply parameter names and values.

```powershell
$Parameters = @{ Name = 'Alice' }
./MyScript.ps1 @Parameters
```

**Output**

```text
Hello, Alice
```

</details>

## What if the script has its own parameters?

Here's where it's easy to get tripped up. Add `param ([string] $Name)` at the very top of `MyScript.ps1` and leave `Invoke-MyScript @args` alone. What do you think you'll get?

```powershell
./MyScript.ps1 -Name Alice
```

**Output**

```text
Hello, World
```

We lost Alice! PowerShell bound `'Alice'` to the script's `$Name` parameter. There's nothing left in `$args` to pass along, so the function uses its default.

One more thing to watch for here--PowerShell binds the script parameters *before* it gets to our gate. A [mandatory parameter](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_functions_advanced_parameters#mandatory-argument) on the script can prompt you for a value just to dot-source the file. If the function requires a value, you can make that parameter mandatory on the function and optional on the script. Just be sure to forward it only when the caller supplies it.

### Pass the value explicitly

For one or two parameters, writing out the call is easy to follow. This also works if the script and function use different parameter names. Replace the contents of `MyScript.ps1` with this version.

```powershell
param (
    [string] $Name = 'World'
)

function Invoke-MyScript {
    param (
        [string] $Name = 'World'
    )

    "Hello, $Name"
}

if ($MyInvocation.InvocationName -ne '.') {
    Invoke-MyScript -Name $Name
}
```

```powershell
./MyScript.ps1 -Name 'Alice'
./MyScript.ps1
```

**Output**

```text
Hello, Alice
Hello, World
```

The script always passes `$Name` to the function, even when it gets the value from the script's default. We gave the function its own default so you can still get `Hello, World` by running `Invoke-MyScript` after dot-sourcing. Now we have `'World'` in two places.

And remember that bit about your current scope? If you already have a variable called `$Name`, dot-sourcing *this version* of the script with no arguments sets it to `'World'`. (Surprise!) You can [replace an existing function](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_scopes#using-dot-source-notation-with-scope) the same way.

### Splat `@PSBoundParameters` when the parameters match

When the script and function accept the same parameters, you can splat [`$PSBoundParameters`](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_automatic_variables#psboundparameters). This dictionary holds the parameter names and values PowerShell bound on the call. If you leave a parameter out, a default in the script's `param` block doesn't add it to the dictionary.

Let's add a switch called `-Uppercase` and keep the default for `$Name` in the function. Replace `MyScript.ps1` with this version and keep it for the Pester tests.

```powershell
[CmdletBinding()]
param (
    [string] $Name,
    [switch] $Uppercase
)

function Invoke-MyScript {
    [CmdletBinding()]
    param (
        [string] $Name = 'World',
        [switch] $Uppercase
    )

    $Greeting = "Hello, $Name"
    if ($Uppercase) {
        $Greeting.ToUpperInvariant()
    } else {
        $Greeting
    }
}

if ($MyInvocation.InvocationName -ne '.') {
    Invoke-MyScript @PSBoundParameters
}
```

```powershell
./MyScript.ps1 -Name Alice -Uppercase
./MyScript.ps1 Alice -Uppercase:$false
./MyScript.ps1 -Uppercase
```

**Output**

```text
HELLO, ALICE
Hello, Alice
HELLO, WORLD
```

Look at that last call. We passed `-Uppercase`, so `@PSBoundParameters` forwards it. We didn't pass `-Name`, so the function gets to use its default. Now `'World'` lives in ONE place!

The middle example works, too. PowerShell figures out that `Alice` goes with `Name` by position and that we explicitly set `Uppercase` to `$false`. Both keys are in the dictionary.

I used [`[CmdletBinding()]`](https://learn.microsoft.com/powershell/module/microsoft.powershell.core/about/about_functions_cmdletbindingattribute) on the script and the function so PowerShell will catch unrecognized parameter names. If only the script accepts `-OutputPath`, for example, passing that key along to the function will cause an error. Pass the shared parameters explicitly or build a hashtable with just the ones the function accepts.

## How do we test both ways with Pester?

Save this Pester test as `MyScript.Tests.ps1` next to the `@PSBoundParameters` version of `MyScript.ps1`. You'll need Pester 6 for the [`Should-Be`](https://pester.dev/docs/commands/Should-Be) and [`Should-BeString`](https://pester.dev/docs/commands/Should-BeString) assertions we're using here.

```powershell
BeforeAll {
    $ScriptPath = Join-Path -Path $PSScriptRoot -ChildPath 'MyScript.ps1'
    $LoadOutput = @(. $ScriptPath)
}

Describe 'MyScript.ps1' {
    It 'loads the function without printing a greeting' {
        $LoadOutput.Count | Should-Be 0
    }

    It 'uses the function default when no name is supplied' {
        Invoke-MyScript -Uppercase | Should-BeString 'HELLO, WORLD' -CaseSensitive
    }

    It 'forwards parameters when the script is called' {
        & $ScriptPath -Name Alice -Uppercase | Should-BeString 'HELLO, ALICE' -CaseSensitive
    }
}
```

Run the tests from that directory and look for the summary at the end.

```powershell
Invoke-Pester -Path ./MyScript.Tests.ps1
```

**Output**

```text
Tests Passed: 3, Failed: 0, Skipped: 0, Inconclusive: 0, NotRun: 0
```

[`BeforeAll`](https://pester.dev/docs/usage/setup-and-teardown#beforeall) dot-sources the file once during Pester's Run phase. Wrapping that call in `@(...)` gives us an array so we can count how many objects the script wrote to the success stream. We're expecting zero.

That first test will catch a stray `Hello, World`. It won't tell us if the script quietly wrote a file.

The second test calls the function we just loaded. The third runs the script the way your colleague might. (There's our `&` again!)

Why `-CaseSensitive`? By default, `Should-BeString` considers `Hello, Alice` and `HELLO, ALICE` a match. We could break `-Uppercase` and still have three passing tests!

## When would I use a module?

I like the gate when I'm handing someone a single `.ps1` file to do one job. Once several scripts depend on the same set of functions, I'd take a look at a [PowerShell module](https://learn.microsoft.com/powershell/scripting/developer/module/understanding-a-windows-powershell-module). A `.psm1` gives you a module scope and lets you choose which functions to export. A [`.psd1` manifest](https://learn.microsoft.com/powershell/scripting/developer/module/how-to-write-a-powershell-module-manifest) can describe versions and dependencies.

You can still give your colleague a little `.ps1` file that imports the module and calls the command for them. They get to run the script, and you get to maintain the function in one place.

The next time you send someone a script, give it a try with test data first. Then dot-source it in a fresh session. Can you load the function without calling it or answering a parameter prompt? You're ready to ship the script with a dot-sourcing gate.

Do you already use this in your own scripts? Let me know!

Photo by <a href="https://unsplash.com/@markuswinkler?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash">Markus Winkler</a> on <a href="https://unsplash.com/photos/jIqivemHqdI?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash">Unsplash</a>
