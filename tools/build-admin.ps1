$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$stage=Join-Path $root ('artifacts/admin-build-'+(Get-Date -Format 'yyyyMMddHHmmss'))
New-Item -ItemType Directory -Path $stage | Out-Null
robocopy (Join-Path $root 'source/admin') $stage /E /XD node_modules /NFL /NDL /NJH /NJS | Out-Null
if($LASTEXITCODE -ge 8){throw 'Admin source staging failed'}
$env:VITE_APP_TITLE='DDLI Tab 管理'
$env:VITE_APP_NAMESPACE='ddlitab2331-admin'
$env:VITE_APP_STORE_SECURE_KEY='ddlitab-public-cache-not-a-credential'
$env:VITE_BASE='/admin/'
$env:VITE_GLOB_API_URL='/dtab'
$env:VITE_ROUTER_HISTORY='hash'
$env:VITE_COMPRESS='none'
$env:VITE_PWA='false'
$env:VITE_ARCHIVER='false'
$env:VITE_INJECT_APP_LOADING='true'
Set-Content (Join-Path $root 'artifacts/vben-import/current-build.txt') $stage
Push-Location $stage
try {
 pnpm install --ignore-scripts --frozen-lockfile
 if($LASTEXITCODE -ne 0){throw 'Admin staged install failed'}
 pnpm -r run --if-present stub
 if($LASTEXITCODE -ne 0){throw 'Admin internal package build failed'}
 pnpm --filter @vben/web-antd build
 if($LASTEXITCODE -ne 0){throw 'Admin app build failed'}
 Write-Output "Admin build output: $stage/apps/web-antd/dist"
}finally{Pop-Location}
