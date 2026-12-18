# Write the tag version to the build's private copy of the manifest.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$Tag,
    [string]$OutputManifest
)
$ErrorActionPreference = 'Stop'
if ($Tag -cnotmatch '\Av(?<major>0|[1-9][0-9]{0,3})\.(?<minor>0|[1-9][0-9]{0,2})\.(?<patch>0|[1-9][0-9]{0,2})(?<test>-verify)?\z') {
    throw 'Expected vMAJOR.MINOR.PATCH, optionally followed by -verify. No leading zeros.'
}
$versionName = $Tag.Substring(1)
$versionCode = ([long]$Matches.major * 1000000) + ([long]$Matches.minor * 1000) + [long]$Matches.patch
if ($versionCode -gt 2099999999) { throw 'Use major 0–2099, minor 0–999 and patch 0–999.' }

$source = Join-Path $PSScriptRoot 'AndroidManifest.xml'
[xml]$xml = Get-Content -LiteralPath $source -Raw
$android = 'http://schemas.android.com/apk/res/android'
$previousCode = [long]$xml.manifest.GetAttribute('versionCode', $android)
$previousVersion = [version]$xml.manifest.GetAttribute('versionName', $android)
if ($versionCode -le $previousCode -or [version]($versionName -replace '-verify$', '') -le $previousVersion) {
    throw "Choose a version newer than $previousVersion (build $previousCode)."
}
if ($OutputManifest) {
    if (Test-Path -LiteralPath $OutputManifest) { throw 'The staged manifest must be a new file.' }
    [void]$xml.manifest.SetAttribute('versionName', $android, $versionName)
    [void]$xml.manifest.SetAttribute('versionCode', $android, [string]$versionCode)
    $xml.Save([IO.Path]::GetFullPath($OutputManifest))
}
[pscustomobject]@{ Name = $versionName; Code = $versionCode; VerifyOnly = $Tag.EndsWith('-verify') }
