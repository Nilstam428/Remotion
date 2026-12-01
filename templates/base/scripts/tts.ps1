# Offline narration synthesis (Windows SAPI via System.Speech) with word-boundary timestamps.
# Run with Windows PowerShell 5.1 (System.Speech is not available in pwsh 7):
#   powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/tts.ps1 -Rate 1
param(
  [int]$Rate = 1,
  [string]$Voice = "Microsoft Zira Desktop",
  [string]$OutSub = "assets/audio/vo/raw"
)
$ErrorActionPreference = "Stop"

$speechAsm = [System.Reflection.Assembly]::LoadWithPartialName("System.Speech")
Add-Type -ReferencedAssemblies $speechAsm.Location -TypeDefinition @"
using System;
using System.Collections.Generic;
using System.Globalization;
using System.Speech.AudioFormat;
using System.Speech.Synthesis;
using System.Threading;

public static class OfflineTts {
  public static string Run(string text, string wavPath, string voice, int rate) {
    var events = new List<string>();
    var done = new ManualResetEvent(false);
    using (var s = new SpeechSynthesizer()) {
      s.SelectVoice(voice);
      s.Rate = rate;
      s.SetOutputToWaveFile(wavPath); // engine-native format keeps AudioPosition on the same clock as the samples
      s.SpeakProgress += (o, e) => {
        lock (events) {
          events.Add(e.CharacterPosition.ToString(CultureInfo.InvariantCulture) + "," +
                     e.CharacterCount.ToString(CultureInfo.InvariantCulture) + "," +
                     e.AudioPosition.TotalMilliseconds.ToString(CultureInfo.InvariantCulture));
        }
      };
      s.SpeakCompleted += (o, e) => done.Set();
      s.SpeakAsync(text);
      if (!done.WaitOne(120000)) { throw new Exception("TTS timeout"); }
      Thread.Sleep(150);
      s.SetOutputToNull();
    }
    lock (events) { return string.Join(";", events.ToArray()); }
  }
}
"@

$root = Split-Path -Parent $PSScriptRoot
$nar = Get-Content (Join-Path $root "src/data/narration.json") -Raw | ConvertFrom-Json
$outDir = Join-Path $root $OutSub
New-Item -ItemType Directory -Force $outDir | Out-Null

$results = @()
foreach ($seg in $nar.segments) {
  $wav = Join-Path $outDir ($seg.id + ".wav")
  $ev = [OfflineTts]::Run($seg.tts, $wav, $Voice, $Rate)
  $results += [pscustomobject]@{ id = $seg.id; tts = $seg.tts; rate = $Rate; voice = $Voice; events = $ev }
  Write-Output ("{0}: ok" -f $seg.id)
}
$json = $results | ConvertTo-Json -Depth 4
[System.IO.File]::WriteAllText((Join-Path $root "src/data/vo-raw.json"), $json, (New-Object System.Text.UTF8Encoding($false)))
Write-Output "wrote src/data/vo-raw.json"
