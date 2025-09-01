# PowerShell script to download and install ngrok to Downloads folder

$ngrokUrl = "https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip"
$downloadPath = "C:\Users\oscar\Downloads\ngrok.zip"
$extractPath = "C:\Users\oscar\Downloads"

Write-Host "Downloading ngrok to Downloads folder..." -ForegroundColor Yellow

# Use System.Net.WebClient for more reliable download
$webClient = New-Object System.Net.WebClient
$webClient.DownloadFile($ngrokUrl, $downloadPath)

Write-Host "Extracting ngrok..." -ForegroundColor Yellow
Expand-Archive -Path $downloadPath -DestinationPath $extractPath -Force

Write-Host "Cleaning up zip file..." -ForegroundColor Yellow
Remove-Item $downloadPath

Write-Host "`nngrok installed successfully!" -ForegroundColor Green
Write-Host "Location: C:\Users\oscar\Downloads\ngrok.exe" -ForegroundColor Cyan
Write-Host "`nTo start ngrok, run:" -ForegroundColor White
Write-Host "C:\Users\oscar\Downloads\ngrok.exe http 4000" -ForegroundColor Yellow