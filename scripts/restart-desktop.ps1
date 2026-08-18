# One-shot DSH Desktop restart + verification for the dsh-token-peak install.
# Runs detached so it survives the dsh web server (this agent's host) going down.
$ErrorActionPreference = 'Continue'
$log = 'D:\dsh-plugins\dsh-token-peak\restart-log.txt'
function Log($msg) {
  $line = "[{0}] {1}" -f (Get-Date -Format 'HH:mm:ss'), $msg
  Add-Content -Path $log -Value $line -Encoding UTF8
}
Set-Content -Path $log -Value ('=== restart begin ' + (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + ' ===') -Encoding UTF8

# 1. Kill the DSH Desktop app FIRST (kills its auto-restart), then the dsh web
#    server (node bin.js web) it spawned.
Log 'killing DSH Desktop + dsh web server processes...'
Get-Process -ErrorAction SilentlyContinue |
  Where-Object { $_.ProcessName -match 'DSH Desktop|DSH-Desktop' } |
  ForEach-Object {
    try {
      Log ("killing pid {0} ({1})" -f $_.Id, $_.ProcessName)
      Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
    } catch { Log ("kill failed: " + $_.Exception.Message) }
  }
Start-Sleep -Seconds 2
Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Id -eq 21420 } | ForEach-Object {
  try {
    Log ("killing pid {0} ({1})" -f $_.Id, $_.ProcessName)
    Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
  } catch { Log ("kill failed: " + $_.Exception.Message) }
}
Start-Sleep -Seconds 4

# 2. If a server already answers (stale instance or fast auto-restart), attach
#    instead of stacking a second DSH Desktop window.
$alreadyUp = $false
try {
  $probe = Invoke-WebRequest -Uri 'http://127.0.0.1:3080/' -TimeoutSec 2 -UseBasicParsing -ErrorAction Stop
  if ($probe.StatusCode -lt 500) { $alreadyUp = $true }
} catch { }
if (-not $alreadyUp) {
  Log 'relaunching DSH-Desktop-0.1.0-portable.exe...'
  try {
    Start-Process -FilePath 'D:\dsh\dist\DSH-Desktop-0.1.0-portable.exe' -WorkingDirectory 'D:\dsh\dist'
    Log 'launched.'
  } catch { Log ('launch failed: ' + $_.Exception.Message) }
} else {
  Log 'server already answering — skipping relaunch (attach mode)'
}

# 3. Poll the web UI until it answers.
$ok = $false
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 2
  try {
    $r = Invoke-WebRequest -Uri 'http://127.0.0.1:3080/' -TimeoutSec 3 -UseBasicParsing -ErrorAction Stop
    if ($r.StatusCode -lt 500) {
      Log ("web UI up after ~{0}s (HTTP {1})" -f (($i + 1) * 2), $r.StatusCode)
      $ok = $true
      break
    }
  } catch { }
}
if (-not $ok) { Log 'web UI did NOT come up within 120s' }

# 4. Verify the plugin is served.
if ($ok) {
  try {
    $p = Invoke-WebRequest -Uri 'http://127.0.0.1:3080/plugins/dsh-token-peak/client.js' -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop
    Log ("client.js HTTP {0}, bytes={1}, has-id={2}" -f $p.StatusCode, $p.RawContentLength, ($p.Content -match 'dsh-token-peak'))
  } catch { Log ('client.js fetch failed: ' + $_.Exception.Message) }
  try {
    $h = (Invoke-WebRequest -Uri 'http://127.0.0.1:3080/' -TimeoutSec 5 -UseBasicParsing -ErrorAction Stop).Content
    Log ("boot graph mentions token-peak: " + ($h -match 'dsh-token-peak'))
  } catch { Log ('index fetch failed: ' + $_.Exception.Message) }
}
Log '=== restart done ==='
