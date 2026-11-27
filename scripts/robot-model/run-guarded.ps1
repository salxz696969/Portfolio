# Runs headless Blender with a memory watchdog: kills it if free RAM drops
# below $MinFreeGB, so the laptop never runs out of memory.
param(
  [Parameter(Mandatory)] [string] $Blend,
  [Parameter(Mandatory)] [string] $Script,
  [string[]] $ScriptArgs = @(),
  [double] $MinFreeGB = 1.5,
  [string] $Log
)
$exe = "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe"
$argList = @("-b", "--disable-autoexec", "`"$Blend`"", "--python", "`"$Script`"", "--") + ($ScriptArgs | ForEach-Object { "`"$_`"" })
$p = Start-Process -FilePath $exe -ArgumentList $argList -NoNewWindow -PassThru -RedirectStandardOutput $Log -RedirectStandardError "$Log.err"
$peak = 0
while (-not $p.HasExited) {
  Start-Sleep -Milliseconds 700
  $free = (Get-CimInstance Win32_OperatingSystem).FreePhysicalMemory / 1MB
  try { $p.Refresh(); $peak = [Math]::Max($peak, $p.WorkingSet64 / 1GB) } catch {}
  if ($free -lt $MinFreeGB) {
    Stop-Process -Id $p.Id -Force
    "KILLED: free RAM fell to $([Math]::Round($free, 2)) GB (Blender peak $([Math]::Round($peak, 2)) GB)"
    exit 1
  }
}
"exit=$($p.ExitCode) blender peak RAM=$([Math]::Round($peak, 2)) GB"
