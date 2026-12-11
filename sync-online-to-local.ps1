param(
  # Par defaut, la base locale est remplacee par la copie en ligne.
  # Utilisez -KeepLocal pour seulement mettre a jour / ajouter les donnees.
  [switch]$KeepLocal,
  [string]$LocalDbPath = ""
)

$ErrorActionPreference = "Stop"

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectDir

if (-not $env:ONLINE_DATABASE_URL) {
  Write-Error "ONLINE_DATABASE_URL est manquante. Definissez-la avec DATABASE_PUBLIC_URL de Railway avant de lancer la synchronisation."
  exit 1
}

# L'URL (qui contient le mot de passe) n'est pas passee en argument :
# server.py la lit directement dans ONLINE_DATABASE_URL, elle reste donc invisible dans la liste des processus.
$arguments = @(
  "server.py",
  "--import-online-to-local"
)

if (-not $KeepLocal) {
  $arguments += "--replace-local"
}

if ($LocalDbPath) {
  $arguments += @("--local-db-path", $LocalDbPath)
}

python @arguments
exit $LASTEXITCODE
