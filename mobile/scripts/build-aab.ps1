# Builds the signed Play Store bundle (.aab) of the Localty app from a copy on C:. Signing key: see plugins/with-release-signing.js.
# The project on D: is only read; everything generated lives in the build folder.
$ErrorActionPreference = 'Continue'
$src = 'D:\Agency Projects\readyus\mobile'
# Short on purpose: the C++ build nests paths and fails past Windows' 260-character limit.
$dst = 'C:\lb'

$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-17.0.11.9-hotspot'
$env:Path = "$env:JAVA_HOME\bin;$env:ANDROID_HOME\platform-tools;$env:Path"
$env:CI = '1'

Write-Host "== copy app source to $dst"
New-Item -ItemType Directory -Force $dst | Out-Null
robocopy $src $dst /MIR /XD node_modules android ios .expo dist web-build /XF *.log /NFL /NDL /NJH /NJS /NP | Out-Null
if ($LASTEXITCODE -ge 8) { throw "robocopy failed ($LASTEXITCODE)" }

Set-Location $dst
Write-Host '== npm ci'
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'npm ci failed' }

Write-Host '== expo prebuild (android)'
npx expo prebuild --platform android --clean --no-install
if ($LASTEXITCODE -ne 0) { throw 'prebuild failed' }

# CMake 4.1.2's ninja understands Windows long paths (LongPathsEnabled is on); 3.22.1's does not.
@(
  "sdk.dir=$($env:ANDROID_HOME -replace '\\','\\')",
  "cmake.dir=$("$env:ANDROID_HOME\cmake\4.1.2" -replace '\\','\\')"
) | Out-File -Encoding ascii android\local.properties

Write-Host '== gradle bundleRelease (all phone types)'
Set-Location android
.\gradlew.bat bundleRelease --no-daemon --console=plain "-Dorg.gradle.internal.http.socketTimeout=180000" "-Dorg.gradle.internal.http.connectionTimeout=180000"
if ($LASTEXITCODE -ne 0) { throw 'gradle build failed' }

$aab = Get-Item 'app\build\outputs\bundle\release\app-release.aab'
New-Item -ItemType Directory -Force (Join-Path $src 'dist') | Out-Null
$out = Join-Path $src 'dist\localty-release.aab'
Copy-Item $aab $out -Force
Write-Host "== AAB: $out ($([math]::Round($aab.Length/1MB,1)) MB)"
