$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$rootDir = Split-Path -Parent $PSScriptRoot
$hdDir = Join-Path $rootDir 'public\textures\hd'
$tmpDir = Join-Path $rootDir '.tmp-hd-download'
$baseUrl = 'https://www.solarsystemscope.com/textures/download/'

New-Item -ItemType Directory -Force -Path $hdDir | Out-Null
New-Item -ItemType Directory -Force -Path $tmpDir | Out-Null

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1

function Save-ResizedJpeg {
  param(
    [string]$SrcPath,
    [string]$DstPath,
    [int]$TargetW,
    [int]$TargetH,
    [long]$Quality = 88
  )

  $src = [System.Drawing.Bitmap]::FromFile($SrcPath)
  try {
    $dst = New-Object System.Drawing.Bitmap($TargetW, $TargetH, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    try {
      $g = [System.Drawing.Graphics]::FromImage($dst)
      try {
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        $g.DrawImage($src, 0, 0, $TargetW, $TargetH)
      } finally {
        $g.Dispose()
      }

      $encParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
      $encParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
        [System.Drawing.Imaging.Encoder]::Quality,
        $Quality
      )
      $dst.Save($DstPath, $jpegCodec, $encParams)
      $encParams.Dispose()
    } finally {
      $dst.Dispose()
    }
  } finally {
    $src.Dispose()
  }
}

function Save-ResizedPngAlpha {
  param(
    [string]$SrcPath,
    [string]$DstPath,
    [int]$TargetW
  )

  $src = [System.Drawing.Bitmap]::FromFile($SrcPath)
  try {
    $targetH = [Math]::Max(1, $src.Height)
    $dst = New-Object System.Drawing.Bitmap($TargetW, $targetH, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
      $g = [System.Drawing.Graphics]::FromImage($dst)
      try {
        $g.Clear([System.Drawing.Color]::Transparent)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.DrawImage($src, 0, 0, $TargetW, $targetH)
      } finally {
        $g.Dispose()
      }
      $dst.Save($DstPath, [System.Drawing.Imaging.ImageFormat]::Png)
    } finally {
      $dst.Dispose()
    }
  } finally {
    $src.Dispose()
  }
}

function Download-SourceFile {
  param([string]$FileName)
  $out = Join-Path $tmpDir $FileName
  if (Test-Path -LiteralPath $out) {
    return $out
  }
  $url = "$baseUrl$FileName"
  curl.exe -sSL --fail --retry 3 --retry-delay 2 $url -o $out
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $out)) {
    throw "Failed to download $url"
  }
  return $out
}

try {
  $jobs = @(
    @{ src = '8k_sun.jpg'; dst = '4k_sun.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_mercury.jpg'; dst = '4k_mercury.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_venus_surface.jpg'; dst = '4k_venus_surface.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '4k_venus_atmosphere.jpg'; dst = '4k_venus_atmosphere.jpg'; mode = 'copy' },
    @{ src = '8k_earth_daymap.jpg'; dst = '4k_earth_daymap.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_earth_nightmap.jpg'; dst = '4k_earth_nightmap.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_earth_clouds.jpg'; dst = '4k_earth_clouds.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '2k_earth_normal_map.tif'; dst = '2k_earth_normal_map.jpg'; mode = 'jpg'; w = 2048; h = 1024; q = 90 },
    @{ src = '2k_earth_specular_map.tif'; dst = '2k_earth_specular_map.jpg'; mode = 'jpg'; w = 2048; h = 1024; q = 90 },
    @{ src = '8k_moon.jpg'; dst = '4k_moon.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_mars.jpg'; dst = '4k_mars.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_jupiter.jpg'; dst = '4k_jupiter.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_saturn.jpg'; dst = '4k_saturn.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 },
    @{ src = '8k_saturn_ring_alpha.png'; dst = '4k_saturn_ring_alpha.png'; mode = 'png'; w = 4096 },
    @{ src = '8k_stars_milky_way.jpg'; dst = '4k_stars_milky_way.jpg'; mode = 'jpg'; w = 4096; h = 2048; q = 88 }
  )

  foreach ($job in $jobs) {
    $dstPath = Join-Path $hdDir $job.dst
    if (Test-Path -LiteralPath $dstPath) {
      $kb = [Math]::Round((Get-Item $dstPath).Length / 1KB)
      Write-Output "[SKIP] $($job.dst) ($kb KB)"
      continue
    }

    $srcPath = Download-SourceFile -FileName $job.src
    if ($job.mode -eq 'copy') {
      Copy-Item -LiteralPath $srcPath -Destination $dstPath -Force
    } elseif ($job.mode -eq 'png') {
      Save-ResizedPngAlpha -SrcPath $srcPath -DstPath $dstPath -TargetW $job.w
    } else {
      Save-ResizedJpeg -SrcPath $srcPath -DstPath $dstPath -TargetW $job.w -TargetH $job.h -Quality $job.q
    }

    $kb = [Math]::Round((Get-Item $dstPath).Length / 1KB)
    Write-Output "[OK]   $($job.dst) ($kb KB)"
  }

  $totalBytes = (Get-ChildItem -LiteralPath $hdDir | Measure-Object -Property Length -Sum).Sum
  $totalMb = [Math]::Round($totalBytes / 1MB, 2)
  Write-Output "`nAll 15 HD textures ready in $hdDir (Total: $totalMb MB)"
} finally {
  if (Test-Path -LiteralPath $tmpDir) {
    Remove-Item -LiteralPath $tmpDir -Recurse -Force -ErrorAction SilentlyContinue
  }
}
