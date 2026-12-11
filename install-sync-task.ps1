param(
  [string]$TaskName = "RegistreQualite-SyncOnlineToLocal",
  [int]$IntervalMinutes = 60
)

$ErrorActionPreference = "Stop"

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$SyncScript = Join-Path $ProjectDir "sync-online-to-local.ps1"

if (-not (Test-Path $SyncScript)) {
  Write-Error "Script introuvable : $SyncScript"
  exit 1
}

if (-not [Environment]::GetEnvironmentVariable("ONLINE_DATABASE_URL", "User")) {
  Write-Warning "ONLINE_DATABASE_URL n'est pas definie au niveau utilisateur. La tache echouera tant qu'elle ne l'est pas."
}

$action = New-ScheduledTaskAction `
  -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -File `"$SyncScript`"" `
  -WorkingDirectory $ProjectDir

$trigger = New-ScheduledTaskTrigger `
  -Once -At (Get-Date).AddMinutes(1) `
  -RepetitionInterval (New-TimeSpan -Minutes $IntervalMinutes)

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew

Register-ScheduledTask `
  -TaskName $TaskName `
  -Action $action `
  -Trigger $trigger `
  -Settings $settings `
  -Description "Copie la base PostgreSQL en ligne vers quality_sheets.db" `
  -Force | Out-Null

Write-Host "Tache planifiee '$TaskName' installee : synchronisation toutes les $IntervalMinutes minutes."
Write-Host "Pour la supprimer : Unregister-ScheduledTask -TaskName '$TaskName' -Confirm:`$false"
