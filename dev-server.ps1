$port = 8080
$root = $PSScriptRoot
$publicKey = $env:NITRO_PUBLIC_KEY
$privateKey = $env:NITRO_PRIVATE_KEY
if (-not $publicKey -or -not $privateKey) {
  Write-Host "Define NITRO_PUBLIC_KEY e NITRO_PRIVATE_KEY no terminal antes de rodar dev-server.ps1" -ForegroundColor Yellow
  exit 1
}
$authHeader = 'Basic ' + [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("${publicKey}:${privateKey}"))

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.mp4'  = 'video/mp4'
}

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "SuperPeso dev server running at http://localhost:$port/ (Ctrl+C to stop)"

try {
  while ($listener.IsListening) {
    $ctx = $listener.GetContext()
    $req = $ctx.Request
    $res = $ctx.Response

    try {
      $path = $req.Url.AbsolutePath

      if ($path -eq '/api/spei') {
        $res.ContentType = 'application/json; charset=utf-8'
        if ($req.HttpMethod -eq 'POST') {
          $reader = New-Object System.IO.StreamReader($req.InputStream, [Text.Encoding]::UTF8)
          $bodyText = $reader.ReadToEnd()
          $body = $bodyText | ConvertFrom-Json
          $amount = [Math]::Round([double]($body.amount), 2)
          $payload = @{
            amount = $amount
            payment_method = 'spei'
            description = 'pago seguro'
            items = @(@{ title = 'pago seguro'; unit_price = $amount; quantity = 1; tangible = $false })
            customer = $body.customer
            metadata = $body.metadata
          } | ConvertTo-Json -Depth 6

          try {
            $nitro = Invoke-WebRequest -Uri 'https://api.nitropagamento.app' -Method POST -Headers @{
              'Authorization' = $authHeader
              'Content-Type'  = 'application/json'
            } -Body $payload -UseBasicParsing -TimeoutSec 20
            $res.StatusCode = [int]$nitro.StatusCode
            $bytes = [Text.Encoding]::UTF8.GetBytes($nitro.Content)
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          } catch {
            $errBody = '{"success":false,"message":"Error en Nitro API"}'
            $res.StatusCode = 400
            if ($_.Exception.Response) {
              $res.StatusCode = [int]$_.Exception.Response.StatusCode
              $sr = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
              $errBody = $sr.ReadToEnd()
            }
            $bytes = [Text.Encoding]::UTF8.GetBytes($errBody)
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          }
        } elseif ($req.HttpMethod -eq 'GET') {
          $txId = $req.QueryString['id']
          try {
            $nitro = Invoke-WebRequest -Uri "https://api.nitropagamento.app/transactions/$txId" -Method GET -Headers @{
              'Authorization' = $authHeader
              'Content-Type'  = 'application/json'
            } -UseBasicParsing -TimeoutSec 15
            $res.StatusCode = [int]$nitro.StatusCode
            $bytes = [Text.Encoding]::UTF8.GetBytes($nitro.Content)
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          } catch {
            $res.StatusCode = 400
            $bytes = [Text.Encoding]::UTF8.GetBytes('{"success":false,"message":"Error consultando transaccion"}')
            $res.OutputStream.Write($bytes, 0, $bytes.Length)
          }
        }
        $res.Close()
        continue
      }

      if ($path -eq '/') { $path = '/index.html' }
      $rel = $path.TrimStart('/').Replace('/', '\')
      $filePath = Join-Path $root $rel

      if (Test-Path $filePath -PathType Leaf) {
        $ext = [IO.Path]::GetExtension($filePath).ToLower()
        $res.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $bytes = [IO.File]::ReadAllBytes($filePath)
        $res.StatusCode = 200
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $res.StatusCode = 404
        $bytes = [Text.Encoding]::UTF8.GetBytes('Not Found')
        $res.OutputStream.Write($bytes, 0, $bytes.Length)
      }
    } finally {
      try { $res.Close() } catch {}
    }
  }
} finally {
  $listener.Stop()
}
