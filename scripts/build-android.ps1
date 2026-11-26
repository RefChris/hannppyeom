$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Push-Location $projectRoot
try {
    $studioJava = Join-Path $env:ProgramFiles 'Android/Android Studio/jbr'
    if (Test-Path $studioJava) { $env:JAVA_HOME = $studioJava }
    if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA 'Android/Sdk' }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Web build failed.' }
    & "$projectRoot/android/gradlew.bat" -p "$projectRoot/android" assembleDebug lintDebug --console=plain
    if ($LASTEXITCODE -ne 0) { throw 'Android build or lint failed.' }
    New-Item -ItemType Directory -Force -Path "$projectRoot/deployment" | Out-Null
    Copy-Item -LiteralPath "$projectRoot/android/app/build/outputs/apk/debug/app-debug.apk" -Destination "$projectRoot/deployment/hannppyeom-debug.apk" -Force
    Write-Output "APK: $projectRoot/deployment/hannppyeom-debug.apk"
} finally { Pop-Location }
