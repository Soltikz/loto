# Crée (ou met à jour) une tâche planifiée Windows qui lance l'import des lotos chaque jour.
#
#   Installer  : powershell -ExecutionPolicy Bypass -File scripts\planifier-import.ps1
#   Changer l'heure : ... -File scripts\planifier-import.ps1 -Heure 05:30
#   Supprimer  : powershell -ExecutionPolicy Bypass -File scripts\planifier-import.ps1 -Supprimer
#
# Le journal de chaque import est écrit dans logs\import-AAAA-MM-JJ.log.
# Note : la tâche ne tourne que si l'ordinateur est allumé. En production, utilisez le
# planificateur de votre hébergeur (cron) avec la commande « npm run import ».

param(
  [string]$Heure = "06:00",
  [switch]$Supprimer
)

$NomTache = "LotoAvis - import des lotos"

if ($Supprimer) {
  Unregister-ScheduledTask -TaskName $NomTache -Confirm:$false -ErrorAction SilentlyContinue
  Write-Host "Tâche « $NomTache » supprimée."
  exit 0
}

$Projet = Split-Path -Parent $PSScriptRoot
$Npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$Logs = Join-Path $Projet "logs"
New-Item -ItemType Directory -Force $Logs | Out-Null

# cmd /c pour pouvoir rediriger la sortie vers un fichier daté.
$Commande = "/c cd /d `"$Projet`" && `"$Npm`" run import > `"$Logs\import-%date:~6,4%-%date:~3,2%-%date:~0,2%.log`" 2>&1"

$Action = New-ScheduledTaskAction -Execute "cmd.exe" -Argument $Commande -WorkingDirectory $Projet
$Declencheur = New-ScheduledTaskTrigger -Daily -At $Heure
$Reglages = New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Hours 2) -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName $NomTache -Action $Action -Trigger $Declencheur -Settings $Reglages `
  -Description "Importe les lotos depuis DATAtourisme et OpenAgenda (npm run import)." -Force | Out-Null

Write-Host "Tâche « $NomTache » planifiée chaque jour à $Heure."
Write-Host "Journaux : $Logs"
Write-Host "Lancer tout de suite pour tester : Start-ScheduledTask -TaskName `"$NomTache`""
