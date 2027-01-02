---
image: '/assets/img/banners/adrian-schwarz-XS7q-baZrmE-unsplash.jpg'
thumbnail_image: '/assets/img/thumbnails/adrian-schwarz-XS7q-baZrmE-unsplash.jpg'
social_image: '/assets/img/social/Return-Multiple-Objects-from-a-PowerShell-Function.png'
title: 'Return Multiple Objects from a PowerShell Function'
description: 'Hash tables are back with another slick use case!'
slug: '/2023-12-08-return-multiple-objects-from-a-powershell-function/'
date: '2023-12-08'
authors: [samerde]
tags: [powershell, pki]
last_update:
  date: '2027-01-01'
update_summary: 'Showed how to verify that Get-Food returns three grouped arrays even though the console display looks like one list.'
---

One of the things that makes PowerShell so fun is the endless opportunities to learn new and better ways to do things. We all began learning it by trying out useful cmdlets and following tutorials to write basic functions. However, nothing sinks in as well as when we work on a project with specific goals that stretch our PowerShell knowledge.

<!-- truncate -->

For me, one such project has been <a href="https://github.com/trimarcjake/locksmith" target="_blank" rel="noopener noreferrer">Locksmith</a>, which I had the pleasure of joining earlier this year. While working on an enhancement for the Locksmith PowerShell module, I had to ask myself for the first time, **can I return multiple objects from a PowerShell function?**

The answer is yes, you can return multiple objects from a PowerShell function, and there are multiple ways to do it.

Here is one simple example:

```powershell
function Get-Food {
    $TreeFruit = @("Apple","Orange","Peach")
    $Squash = @("Pumpkin","Acorn Squash","Winter Squash")
    $RootVegetable = @("Potato","Sweet Potato","Turnip","Radish")

    Return $TreeFruit, $Squash, $RootVegetable
}

$Food = Get-Food
```

This function doesn't do anything other than return three arrays, but you get the idea. You can return any kind of object, or a mix of different object types. Cool!

:::note
*At this point, it's helpful to remember that everything in PowerShell is an object. (Yes, even strings are objects!) PowerShell lets us move those objects along the pipeline, doing whatever we need to with them in the process. It’s like a powerful little shell game!* 😉
:::


…but there's a problem! Type `$Food` at the prompt and the results look like an ambiguous list.

```text
Apple
Orange
Peach
Pumpkin
Acorn Squash
Winter Squash
Potato
Sweet Potato
Turnip
Radish
```

That looks like one long grocery list, doesn't it? Let's take a closer look.

```powershell
$Food.Count
$Food[0]
```

`$Food.Count` gives us `3`. Why? The commas in the return statement put the three arrays into an outer array. PowerShell enumerates that outer array as the function writes its results, so each item in `$Food` is still an array. `$Food[0]` gives us all three kinds of tree fruit (Apple, Orange, and Peach).

**January 1, 2027 update.** I added the count and index check to show that the console display hides the grouping.

**Tested with** PowerShell 7.6.11 on Debian 13 (x64) for the first `Get-Food` example, its display, count, and index check.

The groups are still there, but the variable names didn't come along for the ride. What if you need to enumerate the `TreeFruit` array now and the `RootVegetable` array later in a different function?

We can try using `-imatch` to find arrays that might contain words we know:

```powershell
$TreeFruit = $Food -imatch "Apple"
$Squash = $Food -imatch "Squash"
$RootVegetable = $Food -imatch "Turnip"
```

Each match is still wrapped in an outer array, so `$TreeFruit[0]` is the tree-fruit array here. This isn't very friendly code and also depends on you knowing one of the values, which defeats the whole point to begin with.

We could also retrieve each array by its index.

```powershell
$TreeFruit = $Food[0]
$Squash = $Food[1]
$RootVegetable = $Food[2]
```

While this does work, it is still unfriendly, error-prone, and requires you to already know the order of objects being returned. And what if the objects returned aren't arrays? They could be integers or booleans. It is a very unreliable way to manage code for any project, especially one being developed by a team.

After an embarrassingly long time, a light finally came on in my head.

:::note
💡 *The value side of a hash table entry can be any kind of object!* 💡
:::


I then put the *name* of the object (the array, in this case) in the key and stored the actual object (arrays) in the value.

Our function can be thus written to return a hash table like this:

```powershell
function Get-Food {
    $TreeFruit = @("Apple","Orange","Peach")
    $Squash = @("Pumpkin","Acorn Squash","Winter Squash")
    $RootVegetable = @("Potato","Sweet Potato","Turnip","Radish")

    @{
        TreeFruit     = $TreeFruit
        Squash        = $Squash
        RootVegetable = $RootVegetable
    }
}

$Results = Get-Food
```

This is especially useful because of the easy way you can reference the values of hash tables by their key names. Here's what that looks like at the prompt:

```text
> $Results['TreeFruit']
Apple
Orange
Peach

> $Results['Squash']
Pumpkin
Acorn Squash
Winter Squash

> $Results['RootVegetable']
Potato
Sweet Potato
Turnip
Radish
```

Now you can get fancy and do whatever you want with those results:

```powershell
Write-Output @"
  Tree Fruit:
  $($Results['TreeFruit'] -join ', ')

  Squash:
  $($Results['Squash'] -join ', ')

  Root Vegetables:
  $($Results['RootVegetable'] -join ', ')
"@
```

Which gives you this:

```text
  Tree Fruit:
  Apple, Orange, Peach

  Squash:
  Pumpkin, Acorn Squash, Winter Squash

  Root Vegetables:
  Potato, Sweet Potato, Turnip, Radish
```

I like it! Let's get back to <a href="https://github.com/trimarcjake/locksmith" target="_blank" rel="noopener noreferrer">Locksmith</a> so you can see it put to practical use. My goal was to call a number of scans from a private function and then return the results of each scan back to the main function. We needed to be able to reliably reference each result as a named array for the next steps.

These are historical excerpts from inside the module. They depend on Locksmith's scan helpers and the Active Directory Certificate Services (AD CS) objects and other inputs prepared by the module. Here's how `Invoke-Locksmith` called the private function:

```powershell
$Results = Invoke-Scans -Scans $Scans
```

- [Version discussed](https://github.com/jakehildreth/Locksmith/blob/2d54c5b1171f4a8c392e0b21a3a00eb7dd258149/Public/Invoke-Locksmith.ps1#L189-L202)
- [Latest maintained version](https://github.com/jakehildreth/Locksmith/blob/main/Public/Invoke-Locksmith.ps1)

The private `Invoke-Scans` function runs the selected checks and returns a hash table when there are findings. This condensed excerpt skips the scan selection, the other checks, the combined array, and the early exit when there are no findings.

```powershell
# Start Condensed Example
[array]$AuditingIssues = Find-AuditingIssue -ADCSObjects $ADCSObjects
[array]$ESC1 = Find-ESC1 -ADCSObjects $ADCSObjects -SafeUsers $SafeUsers
[array]$ESC2 = Find-ESC2 -ADCSObjects $ADCSObjects -SafeUsers $SafeUsers
# End Condensed Example

# Later, at the end of the function:
# Return a hash table of array names (keys) and arrays (values)
Return @{
    AllIssues = $AllIssues
    AuditingIssues = $AuditingIssues
    ESC1 = $ESC1
    ESC2 = $ESC2
    ESC3 = $ESC3
    ESC4 = $ESC4
    ESC5 = $ESC5
    ESC6 = $ESC6
    ESC8 = $ESC8
}
```

- [Full script for this example](https://github.com/jakehildreth/Locksmith/blob/2d54c5b1171f4a8c392e0b21a3a00eb7dd258149/Private/Invoke-Scans.ps1)
- [Latest maintained version](https://github.com/jakehildreth/Locksmith/blob/main/Private/Invoke-Scans.ps1)

The maintained `Invoke-Locksmith` passes scan inputs explicitly to `Invoke-Scans` through a splatted parameter table. The maintained functions handle more checks and still use named result keys.

Back in the original `Invoke-Locksmith` function, we can now work with these results much more easily. As noted above, hash table values can be pulled by referencing their key name, like `$Results['ESC1']`, which will return all findings in the `$ESC1` array.

Alternatively, we can save them as new variables in the main function, making things even easier for repeated use.

```powershell
$AllIssues      = $Results['AllIssues']
$AuditingIssues = $Results['AuditingIssues']
$ESC1           = $Results['ESC1']
$ESC2           = $Results['ESC2']
$ESC3           = $Results['ESC3']
$ESC4           = $Results['ESC4']
$ESC5           = $Results['ESC5']
$ESC6           = $Results['ESC6']
$ESC8           = $Results['ESC8']
```

That's it! That's the tip. Return multiple named objects from a function but using a hash table to name and store them. Let me know if this helps with any of your projects, or if you have an even better way to do it!

Be sure to check out the Locksmith project if you're interested in Active Directory, Active Directory Certificate Services, or PKI in general.

<a href="https://github.com/trimarcjake/locksmith" target="_blank" rel="noopener noreferrer"><img src="/assets/img/locksmith.png" alt="An image of the first Locksmith sticker: a coral-colored padlock with the basic PowerShell prompt characters on the front. The top caption says, 'Got AD CS?' and the bottom caption says, 'Invoke-Locksmith' on a purple background." height="250" width="250" /></a>

Peace.
Sam

Photo by <a href="https://unsplash.com/@aeschwarz?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash" target="_blank" rel="noopener noreferrer">Adrian Schwarz</a> on <a href="https://unsplash.com/photos/time-lapse-photography-of-city-night-lights-XS7q-baZrmE?utm_content=creditCopyText&utm_medium=referral&utm_source=unsplash" target="_blank" rel="noopener noreferrer">Unsplash</a>
