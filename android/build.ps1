# PowerShell 7 on Windows. All intermediate files and keys stay outside the app.
[CmdletBinding()]
param(
    [string]$Sdk = $env:ANDROID_HOME,
    [string]$Tools,
    [string]$Platform,
    [Parameter(Mandatory)][string]$WorkDir,
    [Parameter(Mandatory)][string]$OutputApk,
    [string]$ReleaseTag,
    [switch]$Unsigned
)
$ErrorActionPreference = 'Stop'
$project = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '..')).Path
$WorkDir = [IO.Path]::GetFullPath($WorkDir)
$OutputApk = [IO.Path]::GetFullPath($OutputApk)
if (!$Tools) { $Tools = Join-Path $Sdk 'build-tools/36.0.0' }
if (!$Platform) { $Platform = Join-Path $Sdk 'platforms/android-36/android.jar' }
$Tools = (Resolve-Path -LiteralPath $Tools).Path
$Platform = (Resolve-Path -LiteralPath $Platform).Path
if ($env:GITHUB_ACTIONS -eq 'true' -and !$Unsigned) {
    throw 'GitHub must build unsigned. Signing runs in a separate job.'
}
$stage = Join-Path $WorkDir ('build-' + [guid]::NewGuid().ToString('N'))
$private = Join-Path $WorkDir 'private-signing'
$zxing = Join-Path $PSScriptRoot 'vendor/zxing-core-3.5.4.jar'
$license = Join-Path $PSScriptRoot 'vendor/ZXING-LICENSE.txt'
if ((Get-FileHash -LiteralPath $zxing).Hash -ne '71DE5D89341B5FCF5DD89DA7F44E84D825D0E084CDF3EC77C9ABE26B0F0CEB13') { throw 'Check the bundled ZXing artifact.' }
if ((Get-FileHash -LiteralPath $license).Hash -ne '3F62881F0566227A24B12E5A754CC79F39AAA94883038E95C94812E1F50AF42F') { throw 'Missing or changed ZXing license.' }
function Invoke-IronTool {
    param([string]$Program, [string[]]$Options)
    & $Program @Options
    if ($LASTEXITCODE -ne 0) { throw "$Program exited with code $LASTEXITCODE." }
}
foreach ($folder in @($stage, "$stage/classes", "$stage/dex", "$stage/res/mipmap-xxxhdpi", "$stage/assets", (Split-Path -Parent $OutputApk))) {
    New-Item -ItemType Directory -Force -Path $folder | Out-Null
}
Write-Output "Android staging folder $stage"
Push-Location -LiteralPath $project
try {
    $manifest = "$PSScriptRoot/AndroidManifest.xml"
    if ($ReleaseTag) {
        $manifest = "$stage/AndroidManifest.xml"
        $release = & "$PSScriptRoot/release-version.ps1" -Tag $ReleaseTag -OutputManifest $manifest
        Write-Output "Staging $($release.Name) with versionCode $($release.Code)"
    }
    # Only this build substitutes the browser-only adapters. The source and
    # normal Vite build stay unchanged. Fail if an adapter no longer matches.
    $env:IRONCALC_ANDROID_OUT = "$stage/assets/web"
    @'
import { build } from 'vite'
const seen = new Set()
function swap(source, pattern, replacement, name) {
  const result = source.replace(pattern, replacement)
  if (result === source) throw new Error('Review the Android adapter for ' + name)
  seen.add(name)
  return result
}
await build({
  build: {outDir: process.env.IRONCALC_ANDROID_OUT, manifest: false, emptyOutDir: false, target:'chrome116'},
  plugins: [{
    name: 'ironcalc-android',
    enforce: 'pre',
    transform(source, id) {
      const path = id.replaceAll('\\', '/')
      const use = (name) => "import { " + name + " } from '../../android/bridge.js'\n"
      if (path.endsWith('/src/offline/register.ts')) {
        seen.add('offline')
        return "import '../../android/bridge.js'\nimport { setApp } from '../state/store.ts'\nexport function register(){setApp({offline:true})}"
      }
      if (path.endsWith('/src/export/workout.ts')) {
        return use('saveText') + swap(source, /export function download\([\s\S]*?\r?\n\}/,
          'export function download(text: string, name: string, mime = "text/plain"){ void saveText(text,name) }', 'save')
      }
      if (path.endsWith('/src/nutrition/Scanner.tsx')) {
        return use('LocalBarcodeDetector') + swap(source, /const Detector = [^\r\n]+/,
          'const Detector = LocalBarcodeDetector', 'scan')
      }
      if (path.endsWith('/src/timer/wakeLock.ts')) {
        return use('screenLock') + swap(source, /navigator\.wakeLock/g, 'screenLock', 'timer')
      }
    },
  }]
})
if (seen.size !== 4) throw new Error('Missing Android adapters: ' + [...seen].join(', '))
'@ | node --input-type=module
    if ($LASTEXITCODE -ne 0) { throw 'Android web asset compilation failed.' }
    Copy-Item -LiteralPath $license -Destination "$stage/assets/ZXING-LICENSE.txt"
    Copy-Item -LiteralPath 'public/icons/maskable-512.png' -Destination "$stage/res/mipmap-xxxhdpi/ic_launcher.png"
    Invoke-IronTool "$Tools/aapt2.exe" @('compile', '--dir', "$stage/res", '-o', "$stage/resources.zip")
    Invoke-IronTool "$Tools/aapt2.exe" @('link','-I',$Platform,'--manifest',$manifest,'-o',"$stage/unsigned.apk","$stage/resources.zip")
    Invoke-IronTool 'javac.exe' @('--release','8','-encoding','UTF-8','-classpath',"$Platform;$zxing",'-d',"$stage/classes","$PSScriptRoot/MainActivity.java")
    Invoke-IronTool 'jar.exe' @('cf',"$stage/activities.jar",'-C',"$stage/classes",'.')
    Invoke-IronTool 'java.exe' @('-cp',"$Tools/lib/d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$Platform,'--output',"$stage/dex","$stage/activities.jar",$zxing)
    $apk = [IO.Compression.ZipFile]::Open("$stage/unsigned.apk", [IO.Compression.ZipArchiveMode]::Update)
    try {
        # Some Windows SDK builds emit backslashes for nested -A paths. Insert
        # assets explicitly with APK path separators before alignment/signing.
        $assetList = @(Get-ChildItem -LiteralPath "$stage/assets" -File -Recurse)
        foreach ($asset in $assetList) {
            $name = [IO.Path]::GetRelativePath($stage, $asset.FullName).Replace('\','/')
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apk,$asset.FullName,$name,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
        $dexFiles = @(Get-ChildItem -LiteralPath "$stage/dex" -Filter 'classes*.dex' -File)
        if ($dexFiles.Count -ne 1) { throw 'Expected a single dex file.' }
        foreach ($dex in $dexFiles) {
            [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($apk,$dex.FullName,$dex.Name,[IO.Compression.CompressionLevel]::Optimal) | Out-Null
        }
    } finally { $apk.Dispose() }
    Invoke-IronTool "$Tools/zipalign.exe" @('-P','16','4',"$stage/unsigned.apk","$stage/aligned.apk")

    $artifact = "$stage/aligned.apk"
    if (!$Unsigned) {
        New-Item -ItemType Directory -Force -Path $private | Out-Null
        # New keys use a high-entropy password encrypted by the current Windows
        # account. Never silently replace a missing key or a lost password.
        $keystore = Join-Path $private 'IronCalc.p12'
        $encrypted = Join-Path $private 'IronCalc.dpapi'
        if ((Test-Path -LiteralPath $keystore) -ne (Test-Path -LiteralPath $encrypted)) {
            throw 'The signing key or its credentials are missing. Restore both files before updating.'
        }
        if (!(Test-Path -LiteralPath $keystore)) {
            $random = [byte[]]::new(40)
            [Security.Cryptography.RandomNumberGenerator]::Fill($random)
            $env:IC_ANDROID_PASSWORD = [Convert]::ToBase64String($random)
            $secure = ConvertTo-SecureString $env:IC_ANDROID_PASSWORD -AsPlainText -Force
            ConvertFrom-SecureString $secure | Set-Content -LiteralPath $encrypted -NoNewline
            Invoke-IronTool 'keytool.exe' @('-genkeypair','-alias','ironcalc','-keyalg','RSA','-keysize','3072','-sigalg','SHA256withRSA','-validity','10000','-keystore',$keystore,'-storetype','PKCS12','-storepass:env','IC_ANDROID_PASSWORD','-keypass:env','IC_ANDROID_PASSWORD','-dname','CN=IronCalc Android Release','-noprompt')
        } else {
            $secure = ConvertTo-SecureString (Get-Content -LiteralPath $encrypted -Raw)
            $env:IC_ANDROID_PASSWORD = [Net.NetworkCredential]::new('', $secure).Password
        }
        $signed = "$stage/IronCalc.apk"
        $signer = "$Tools/lib/apksigner.jar"
        Invoke-IronTool 'java.exe' @('-jar',$signer,'sign','--ks',$keystore,'--ks-key-alias','ironcalc','--ks-pass','env:IC_ANDROID_PASSWORD','--v4-signing-enabled','false','--out',$signed,"$stage/aligned.apk")
        Remove-Item -LiteralPath Env:IC_ANDROID_PASSWORD -ErrorAction SilentlyContinue
        Invoke-IronTool 'java.exe' @('-jar',$signer,'verify','--verbose','--print-certs',$signed)
        $artifact = $signed
    }
    Invoke-IronTool "$Tools/zipalign.exe" @('-c','-P','16','4',$artifact)
    $info = Invoke-IronTool "$Tools/aapt.exe" @('dump','badging',$artifact)
    if (!($info -match "^package: name='app.ironcalc.training'") -or !($info -match "^launchable-activity: name='app.ironcalc.training.MainActivity'")) { throw 'Application identity or launcher missing' }
    if ($ReleaseTag -and !$info[0].Contains("versionCode='$($release.Code)' versionName='$($release.Name)'")) {
        throw 'Packaged version differs from the tag.'
    }
    $info | Select-String '^(package:|launchable-activity:|sdkVersion:|targetSdkVersion:|uses-permission:|application-label:)'
    $check = [IO.Compression.ZipFile]::OpenRead($artifact)
    try {
        if (@($check.Entries | Where-Object { $_.FullName.Contains('\') }).Count) { throw 'Invalid APK path separators.' }
        if (!$check.GetEntry('assets/web/index.html') -or !$check.GetEntry('classes.dex') -or
            !($check.Entries.FullName -match '^assets/web/assets/foods-.+\.json$')) { throw 'Missing app assets.' }
        $arsc = $check.GetEntry('resources.arsc')
        if (!$arsc -or $arsc.CompressedLength -ne $arsc.Length) { throw 'Invalid resource table.' }
        foreach ($asset in $assetList) {
            $name = [IO.Path]::GetRelativePath($stage, $asset.FullName).Replace('\','/')
            $stream = $check.GetEntry($name).Open()
            try { $actual = (Get-FileHash -InputStream $stream).Hash } finally { $stream.Dispose() }
            if ($actual -ne (Get-FileHash -LiteralPath $asset.FullName).Hash) { throw "Asset mismatch in $name" }
        }
        Write-Output "All $($assetList.Count) embedded assets matched the staging build."
    } finally { $check.Dispose() }
    Copy-Item -LiteralPath $artifact -Destination $OutputApk -Force
    Get-FileHash -LiteralPath $OutputApk -Algorithm SHA256 | Format-List
} finally {
    Remove-Item -LiteralPath Env:IC_ANDROID_PASSWORD -ErrorAction SilentlyContinue
    Remove-Item -LiteralPath Env:IRONCALC_ANDROID_OUT -ErrorAction SilentlyContinue
    Pop-Location
}
