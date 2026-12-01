param(
    [string]$Compiler = 'ISCC.exe',
    [string]$OutputDirectory
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$compilerPath = (Get-Command $Compiler -CommandType Application).Source
$appProject = Join-Path $repo 'src/Petty.App/Petty.App.csproj'
[xml]$project = Get-Content -LiteralPath $appProject -Raw
$version = $project.Project.PropertyGroup.Version | Where-Object { $_ } | Select-Object -First 1
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected an explicit semantic release version.' }

if (!$OutputDirectory) {
    $OutputDirectory = Join-Path $repo 'artifacts/installer'
}
$output = [System.IO.Path]::GetFullPath($OutputDirectory)
$payload = Join-Path $repo ('artifacts/installer-payload-' + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $payload, $output -Force | Out-Null
$payloadPath = (Resolve-Path -LiteralPath $payload).Path
$artifactRoot = (Resolve-Path -LiteralPath (Join-Path $repo 'artifacts')).Path
if (![string]::Equals((Split-Path $payloadPath -Parent), $artifactRoot, [StringComparison]::OrdinalIgnoreCase)) {
    throw 'Installer payload must be staged directly under artifacts.'
}
try {
    dotnet publish $appProject -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=false -p:PublishTrimmed=false -p:DebugType=None -p:DebugSymbols=false -m:1 -o $payloadPath
    if ($LASTEXITCODE -ne 0) { throw 'Installer payload publish failed.' }

    $files = @(Get-ChildItem -LiteralPath $payloadPath -Recurse -File)
    if ($files.Count -ne 1 -or $files[0].Name -ne 'Petty.exe') {
        throw 'Installer payload must contain only the self-contained Petty.exe.'
    }

    & $compilerPath "/DPettyVersion=$version" "/DPettyPayload=$payloadPath" "/O$output" (Join-Path $PSScriptRoot 'Petty.iss')
    if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed.' }
    Get-Item -LiteralPath (Join-Path $output "Petty-$version-setup-win-x64.exe") | Select-Object FullName, Length
}
finally {
    Remove-Item -LiteralPath $payloadPath -Recurse -Force
}
