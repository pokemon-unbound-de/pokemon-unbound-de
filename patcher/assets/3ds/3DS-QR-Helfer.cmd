@echo off
chcp 65001 >nul
title Pokemon Unbound DE - 3DS QR-Helfer (nur lokales Heim-WLAN)
echo Starte lokalen 3DS QR-Helfer (keine Admin-Rechte, kein Upload ins Internet)...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$lines = Get-Content -LiteralPath '%~f0' -Encoding UTF8; $idx = [Array]::IndexOf($lines, '###PS_START###'); $code = ($lines[($idx+1)..($lines.Length-1)] -join [Environment]::NewLine); Invoke-Expression $code"
if errorlevel 1 pause
exit /b

###PS_START###
$ErrorActionPreference = 'Stop'
$Port = 18765
$TempFile = Join-Path $env:TEMP 'unbound_3ds_qr_current.cia'
$CurrentName = ''
$CurrentSize = 0L

function Get-LanIp {
    try {
        $s = New-Object System.Net.Sockets.UdpClient
        $s.Connect('192.168.1.1', 80)
        $ip = $s.Client.LocalEndPoint.Address.IPAddressToString
        $s.Close()
        if ($ip -and $ip -ne '0.0.0.0') { return $ip }
    } catch {}
    $addrs = [System.Net.Dns]::GetHostAddresses([System.Net.Dns]::GetHostName()) |
        Where-Object { $_.AddressFamily -eq [System.Net.Sockets.AddressFamily]::InterNetwork -and -not [System.Net.IPAddress]::IsLoopback($_) }
    if ($addrs) { return $addrs[0].IPAddressToString }
    return '127.0.0.1'
}

function Sanitize-CiaName([string]$name) {
    if (-not $name) { return 'Pokemon_Unbound_DE.cia' }
    $base = [System.IO.Path]::GetFileName($name)
    if ($base -match '^[A-Za-z0-9._-]+\.cia$') { return $base }
    return 'Pokemon_Unbound_DE.cia'
}

function Send-Headers($stream, [int]$status, [string]$reason, [string]$contentType, [long]$contentLength, [hashtable]$extra = @{}) {
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append("HTTP/1.1 $status $reason`r`n")
    [void]$sb.Append("Access-Control-Allow-Origin: *`r`n")
    [void]$sb.Append("Access-Control-Allow-Methods: GET, POST, HEAD, OPTIONS`r`n")
    [void]$sb.Append("Access-Control-Allow-Headers: Content-Type`r`n")
    [void]$sb.Append("Access-Control-Allow-Private-Network: true`r`n")
    [void]$sb.Append("Cache-Control: no-store`r`n")
    [void]$sb.Append("Connection: close`r`n")
    if ($contentType) { [void]$sb.Append("Content-Type: $contentType`r`n") }
    if ($contentLength -ge 0) { [void]$sb.Append("Content-Length: $contentLength`r`n") }
    foreach ($k in $extra.Keys) {
        [void]$sb.Append("$k`: $($extra[$k])`r`n")
    }
    [void]$sb.Append("`r`n")
    $bytes = [System.Text.Encoding]::ASCII.GetBytes($sb.ToString())
    $stream.Write($bytes, 0, $bytes.Length)
}

function Read-HttpRequest($stream) {
    $buf = New-Object System.Collections.Generic.List[byte]
    $tmp = New-Object byte[] 1
    while ($buf.Count -lt 32768) {
        $n = $stream.Read($tmp, 0, 1)
        if ($n -le 0) { return $null }
        $buf.Add($tmp[0])
        $c = $buf.Count
        if ($c -ge 4 -and $buf[$c-4] -eq 13 -and $buf[$c-3] -eq 10 -and $buf[$c-2] -eq 13 -and $buf[$c-1] -eq 10) {
            break
        }
    }
    $text = [System.Text.Encoding]::ASCII.GetString($buf.ToArray())
    $lines = $text -split "`r`n"
    if ($lines.Length -lt 1) { return $null }
    $parts = $lines[0] -split ' '
    if ($parts.Length -lt 2) { return $null }
    $headers = @{}
    for ($i = 1; $i -lt $lines.Length; $i++) {
        if (-not $lines[$i]) { continue }
        $idx = $lines[$i].IndexOf(':')
        if ($idx -gt 0) {
            $k = $lines[$i].Substring(0, $idx).Trim().ToLowerInvariant()
            $v = $lines[$i].Substring($idx + 1).Trim()
            $headers[$k] = $v
        }
    }
    return @{ Method = $parts[0].ToUpperInvariant(); Target = $parts[1]; Headers = $headers }
}

function Parse-QueryName([string]$target) {
    $qIdx = $target.IndexOf('?')
    if ($qIdx -lt 0) { return 'Pokemon_Unbound_DE.cia' }
    $q = $target.Substring($qIdx + 1) -split '&'
    foreach ($pair in $q) {
        if ($pair -match '^name=(.+)$') {
            return Sanitize-CiaName ([System.Uri]::UnescapeDataString($Matches[1]))
        }
    }
    return 'Pokemon_Unbound_DE.cia'
}

# Optional: falls bereits eine Pokemon_Unbound_*.cia in Downloads liegt, vorab bereitstellen
try {
    $dl = Join-Path $env:USERPROFILE 'Downloads'
    $found = Get-ChildItem -LiteralPath $dl -Filter 'Pokemon_Unbound_*.cia' -File -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($found) {
        Copy-Item -LiteralPath $found.FullName -Destination $TempFile -Force
        $CurrentName = Sanitize-CiaName $found.Name
        $CurrentSize = (Get-Item -LiteralPath $TempFile).Length
    }
} catch {}

$LanIp = Get-LanIp
$listener = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Any, $Port)
try {
    $listener.Start()
} catch {
    Write-Host "FEHLER: Port $Port konnte nicht geoeffnet werden: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}

Write-Host ""
Write-Host "  Pokemon Unbound DE - 3DS QR-Helfer laeuft!" -ForegroundColor Green
Write-Host "  Lokale WLAN-Adresse: http://${LanIp}:${Port}/" -ForegroundColor Cyan
Write-Host "  Lass dieses Fenster offen, waehrend du im Browser den QR-Code scannst."
Write-Host "  Es werden keine Daten ins Internet hochgeladen. Beenden mit Strg+C."
Write-Host ""
if ($CurrentName) {
    Write-Host "  Bereits gefunden: $CurrentName ($([Math]::Round($CurrentSize / 1MB, 1)) MB)" -ForegroundColor Yellow
}

try {
    while ($true) {
        $client = $listener.AcceptTcpClient()
        try {
            $client.ReceiveTimeout = 30000
            $client.SendTimeout = 60000
            $remoteIp = $client.Client.RemoteEndPoint.Address
            $isLoopback = [System.Net.IPAddress]::IsLoopback($remoteIp) -or ($remoteIp.ToString() -eq '::ffff:127.0.0.1')
            $stream = $client.GetStream()
            $req = Read-HttpRequest $stream
            if (-not $req) { continue }

            $pathOnly = $req.Target
            $qPos = $pathOnly.IndexOf('?')
            if ($qPos -ge 0) { $pathOnly = $pathOnly.Substring(0, $qPos) }

            if ($req.Method -eq 'OPTIONS') {
                Send-Headers $stream 204 'No Content' '' 0
                continue
            }

            if ($pathOnly -eq '/status') {
                $LanIp = Get-LanIp
                $url = if ($CurrentName -and (Test-Path -LiteralPath $TempFile)) { "http://${LanIp}:${Port}/${CurrentName}" } else { '' }
                $json = "{`"ok`":true,`"ip`":`"$LanIp`",`"port`":$Port,`"file`":`"$CurrentName`",`"size`":$CurrentSize,`"url`":`"$url`"}"
                $body = [System.Text.Encoding]::UTF8.GetBytes($json)
                Send-Headers $stream 200 'OK' 'application/json; charset=utf-8' $body.Length
                if ($req.Method -ne 'HEAD') { $stream.Write($body, 0, $body.Length) }
                continue
            }

            if ($pathOnly -eq '/upload' -and $req.Method -eq 'POST') {
                if (-not $isLoopback) {
                    $msg = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"Upload nur lokal erlaubt"}')
                    Send-Headers $stream 403 'Forbidden' 'application/json; charset=utf-8' $msg.Length
                    $stream.Write($msg, 0, $msg.Length)
                    continue
                }
                $cl = 0L
                if ($req.Headers.ContainsKey('content-length')) {
                    [void][long]::TryParse($req.Headers['content-length'], [ref]$cl)
                }
                if ($cl -le 0 -or $cl -gt 67108864) {
                    $msg = [System.Text.Encoding]::UTF8.GetBytes('{"ok":false,"error":"Ungueltige Dateigroesse"}')
                    Send-Headers $stream 400 'Bad Request' 'application/json; charset=utf-8' $msg.Length
                    $stream.Write($msg, 0, $msg.Length)
                    continue
                }
                $newName = Parse-QueryName $req.Target
                $tmpNew = "$TempFile.part"
                $fs = [System.IO.File]::Create($tmpNew)
                try {
                    $remaining = $cl
                    $chunk = New-Object byte[] 65536
                    while ($remaining -gt 0) {
                        $toRead = [int][Math]::Min($chunk.Length, $remaining)
                        $read = $stream.Read($chunk, 0, $toRead)
                        if ($read -le 0) { throw 'Upload abgebrochen' }
                        $fs.Write($chunk, 0, $read)
                        $remaining -= $read
                    }
                } finally {
                    $fs.Close()
                }
                Move-Item -LiteralPath $tmpNew -Destination $TempFile -Force
                $CurrentName = $newName
                $CurrentSize = $cl
                $LanIp = Get-LanIp
                $url = "http://${LanIp}:${Port}/${CurrentName}"
                Write-Host "  Bereitgestellt: $CurrentName ($([Math]::Round($CurrentSize / 1MB, 1)) MB) -> $url" -ForegroundColor Green
                $json = "{`"ok`":true,`"ip`":`"$LanIp`",`"port`":$Port,`"file`":`"$CurrentName`",`"size`":$CurrentSize,`"url`":`"$url`"}"
                $body = [System.Text.Encoding]::UTF8.GetBytes($json)
                Send-Headers $stream 200 'OK' 'application/json; charset=utf-8' $body.Length
                $stream.Write($body, 0, $body.Length)
                continue
            }

            $reqFile = $pathOnly.TrimStart('/')
            if ($reqFile -and $reqFile -eq $CurrentName -and (Test-Path -LiteralPath $TempFile) -and ($req.Method -eq 'GET' -or $req.Method -eq 'HEAD')) {
                $total = (Get-Item -LiteralPath $TempFile).Length
                $start = 0L
                $end = $total - 1L
                $status = 200
                $reason = 'OK'
                $extra = @{ 'Accept-Ranges' = 'bytes'; 'Content-Disposition' = "attachment; filename=`"$CurrentName`"" }
                if ($req.Headers.ContainsKey('range') -and $req.Headers['range'] -match '^bytes=(\d*)-(\d*)$') {
                    if ($Matches[1]) { $start = [long]$Matches[1] }
                    if ($Matches[2]) { $end = [Math]::Min([long]$Matches[2], $total - 1L) }
                    if ($start -gt $end -or $start -ge $total) {
                        Send-Headers $stream 416 'Range Not Satisfiable' '' 0 @{ 'Content-Range' = "bytes */$total" }
                        continue
                    }
                    $status = 206
                    $reason = 'Partial Content'
                    $extra['Content-Range'] = "bytes $start-$end/$total"
                }
                $sendLen = $end - $start + 1L
                Send-Headers $stream $status $reason 'application/octet-stream' $sendLen $extra
                if ($req.Method -eq 'GET') {
                    Write-Host "  Sende an $($remoteIp.ToString()): $CurrentName ($status, $sendLen Bytes)" -ForegroundColor Cyan
                    $fs = [System.IO.File]::OpenRead($TempFile)
                    try {
                        [void]$fs.Seek($start, [System.IO.SeekOrigin]::Begin)
                        $chunk = New-Object byte[] 65536
                        $rem = $sendLen
                        while ($rem -gt 0) {
                            $toRead = [int][Math]::Min($chunk.Length, $rem)
                            $read = $fs.Read($chunk, 0, $toRead)
                            if ($read -le 0) { break }
                            $stream.Write($chunk, 0, $read)
                            $rem -= $read
                        }
                    } catch {
                    } finally {
                        $fs.Close()
                    }
                }
                continue
            }

            $nf = [System.Text.Encoding]::UTF8.GetBytes('Nicht gefunden')
            Send-Headers $stream 404 'Not Found' 'text/plain; charset=utf-8' $nf.Length
            if ($req.Method -ne 'HEAD') { $stream.Write($nf, 0, $nf.Length) }
        } catch {
        } finally {
            try { $client.Close() } catch {}
        }
    }
} finally {
    try { $listener.Stop() } catch {}
    if (Test-Path -LiteralPath $TempFile) { Remove-Item -LiteralPath $TempFile -Force -ErrorAction SilentlyContinue }
    Write-Host "  3DS QR-Helfer beendet. Temporaere Datei geloescht."
}
