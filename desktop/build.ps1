$ErrorActionPreference = 'Stop'
$folder = $PSScriptRoot
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $compiler)) {
    $compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
Add-Type -AssemblyName System.Drawing
$bitmap = New-Object System.Drawing.Bitmap 64, 64
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.Clear([System.Drawing.Color]::FromArgb(20, 36, 46))
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(186, 255, 72)), 2
$points = [System.Drawing.Point[]]@(
    [System.Drawing.Point]::new(8,20), [System.Drawing.Point]::new(32,6),
    [System.Drawing.Point]::new(56,20), [System.Drawing.Point]::new(56,44),
    [System.Drawing.Point]::new(32,58), [System.Drawing.Point]::new(8,44)
)
$graphics.DrawPolygon($pen, $points)
$brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(186, 255, 72))
$letter = [System.Drawing.Point[]]@(
    [System.Drawing.Point]::new(16,42), [System.Drawing.Point]::new(26,19),
    [System.Drawing.Point]::new(33,19), [System.Drawing.Point]::new(40,32),
    [System.Drawing.Point]::new(46,17), [System.Drawing.Point]::new(53,17),
    [System.Drawing.Point]::new(42,43), [System.Drawing.Point]::new(35,43),
    [System.Drawing.Point]::new(28,30), [System.Drawing.Point]::new(23,43)
)
$graphics.FillPolygon($brush, $letter)
$icon = [System.Drawing.Icon]::FromHandle($bitmap.GetHicon())
$stream = [System.IO.File]::Create((Join-Path $folder 'NeonX.ico'))
try { $icon.Save($stream) } finally { $stream.Dispose(); $icon.Dispose(); $brush.Dispose(); $pen.Dispose(); $graphics.Dispose(); $bitmap.Dispose() }
& $compiler /nologo /target:winexe /codepage:65001 /reference:System.Windows.Forms.dll /reference:System.Drawing.dll "/win32icon:$folder\NeonX.ico" "/out:$folder\NeonX.exe" "$folder\NeonX.cs"
if ($LASTEXITCODE -ne 0) { throw 'Desktop build failed.' }
Write-Output "Built $folder\NeonX.exe"
