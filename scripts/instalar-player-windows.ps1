﻿<#
 Instala o player Enif OOH num mini PC Windows.
 Executar no PowerShell, como administrador:
   .\instalar-player-windows.ps1 -Servidor "http://192.168.1.50:8080" -Codigo "ECR-001" -Chave "abcdef123456"
 Faz: página do player em ecrã inteiro (Microsoft Edge), arranque automático com o Windows,
 reinício automático se o Edge fechar, e desliga a suspensão do PC e do ecrã.
 Tecla M com o player à frente: modo de manutenção (minimiza o player e mostra o ambiente de trabalho; volta sozinho ao fim de 15 minutos).
 Com -SegundoEcra: em modo «Expandir», abre o player só no segundo ecrã (a posição é lida em cada arranque).
#>
param(
  [Parameter(Mandatory = $true)][string]$Servidor,
  [Parameter(Mandatory = $true)][string]$Codigo,
  [Parameter(Mandatory = $true)][string]$Chave,
  [switch]$SegundoEcra   # PC com 2 ecrãs em modo «Expandir»: o player abre só no segundo ecrã (o LED) e o principal fica livre
)
$ErrorActionPreference = 'Stop'
$Servidor = $Servidor.TrimEnd('/')
# procura o Edge (instalado para todos, só para o utilizador, ou registado no Windows) e, em último caso, o Google Chrome
$cands = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe", "$env:LocalAppData\Microsoft\Edge\Application\msedge.exe")
foreach ($k in 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe', 'HKCU:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe') {
  try { $v = (Get-ItemProperty -Path $k -ErrorAction Stop).'(default)'; if ($v) { $cands += $v } } catch { }
}
$cands += @("${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe", "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "$env:LocalAppData\Google\Chrome\Application\chrome.exe")
$edge = $cands | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $edge) { throw 'Não encontrei o Microsoft Edge nem o Google Chrome neste PC. Instala o Edge (https://www.microsoft.com/edge) e corre este comando outra vez.' }
Write-Host "Navegador encontrado: $edge"

# sem o pop-up «Traduzir esta página» (o navegador oferece-o quando o idioma do Windows não é o da página)
foreach ($pol in 'HKLM:\SOFTWARE\Policies\Microsoft\Edge', 'HKLM:\SOFTWARE\Policies\Google\Chrome') {
  try { New-Item -Path $pol -Force | Out-Null; Set-ItemProperty -Path $pol -Name TranslateEnabled -Value 0 -Type DWord } catch { Write-Host "Aviso: não consegui desligar a tradução automática em $pol." }
}

$dir = 'C:\EnifPlayer'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
$url = "$Servidor/player/?code=$Codigo&key=$Chave"

# script de arranque: espera pelo servidor e volta a abrir o Edge se ele fechar ou falhar
$pos = ''
$calc = ''
if ($SegundoEcra) {
  # pequeno script que diz onde está o segundo ecrã (lido em cada arranque; se não houver, usa o principal)
  $posPs1 = @'
Add-Type -AssemblyName System.Windows.Forms
$s = [System.Windows.Forms.Screen]::AllScreens | Where-Object { -not $_.Primary } | Select-Object -First 1
if ($s) { '{0},{1}' -f $s.Bounds.X, $s.Bounds.Y } else { '0,0' }
'@
  Set-Content -Path "$dir\posicao-ecra.ps1" -Value $posPs1 -Encoding UTF8
  $calc = 'set "POS=0,0"' + "`r`n" + 'for /f %%p in (''powershell -NoProfile -ExecutionPolicy Bypass -File "' + $dir + '\posicao-ecra.ps1"'') do set "POS=%%p"'
  $pos = '--window-position=%POS% '
}
# garante que nada fica à frente do player (esconde a barra de tarefas e põe o player por cima) e trata do «Reiniciar PC» pedido na plataforma
$inteiroPs1 = @'
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class EnifTopo {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] public static extern IntPtr FindWindowEx(IntPtr p, IntPtr a, string c, string t);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
  public static void Barras(bool principal, int n) {
    if (principal) { IntPtr t = FindWindow("Shell_TrayWnd", null); if (t != IntPtr.Zero) ShowWindow(t, n); }
    IntPtr s = IntPtr.Zero;
    while ((s = FindWindowEx(IntPtr.Zero, s, "Shell_SecondaryTrayWnd", null)) != IntPtr.Zero) ShowWindow(s, n);
  }
  public static void PlayerPorCima(bool topo) {
    EnumWindows(delegate(IntPtr h, IntPtr l) {
      if (!IsWindowVisible(h)) return true;
      StringBuilder c = new StringBuilder(64); GetClassName(h, c, 64);
      if (c.ToString() != "Chrome_WidgetWin_1") return true;
      StringBuilder t = new StringBuilder(256); GetWindowText(h, t, 256);
      if (t.ToString().Contains("Estado do player Enif")) return true;
      SetWindowPos(h, new IntPtr(topo ? -1 : -2), 0, 0, 0, 0, 0x0043);
      return true;
    }, IntPtr.Zero);
  }
}
"@
while ($true) {
  # com o ficheiro C:\EnifPlayer\manutencao.txt a barra de tarefas volta e o player deixa de ficar por cima (para o técnico trabalhar no PC)
  try {
    if (Test-Path 'C:\EnifPlayer\manutencao.txt') { [EnifTopo]::Barras(__PRINCIPAL__, 5); [EnifTopo]::PlayerPorCima($false) }
    else { [EnifTopo]::Barras(__PRINCIPAL__, 0); [EnifTopo]::PlayerPorCima($true) }
  } catch { }
  # pedido de «Reiniciar PC» feito na plataforma: consulta o servidor a cada 3 s e reinicia logo
  try {
    $r = Invoke-RestMethod -Uri '__SERV__/api/player/pc-poll' -Method Post -ContentType 'application/json' -Body '{"code":"__COD__","key":"__CHV__"}' -TimeoutSec 4
    if ($r.restart) { shutdown /r /t 3 /c "Reinício pedido na plataforma Enif DOOH" }
  } catch { }
  Start-Sleep -Seconds 3
}
'@
$inteiroPs1 = $inteiroPs1.Replace('__PRINCIPAL__', $(if ($SegundoEcra) { '$false' } else { '$true' })).Replace('__SERV__', $Servidor).Replace('__COD__', $Codigo).Replace('__CHV__', $Chave)
Set-Content -Path "$dir\ecra-inteiro.ps1" -Value $inteiroPs1 -Encoding UTF8
# modo de manutenção (tecla M): com o player à frente, M minimiza-o e devolve a barra de tarefas e o ambiente de trabalho;
# passados 15 minutos (ou com o atalho «Voltar ao ecrã Enif», ou apagando manutencao.txt) o player volta sozinho. Funciona sem internet.
$manutPs1 = @'
$mx = New-Object System.Threading.Mutex($false, 'Global\EnifManutencaoM')
if (-not $mx.WaitOne(0)) { exit }
Add-Type @"
using System;
using System.Collections.Generic;
using System.Text;
using System.Runtime.InteropServices;
public class EnifM {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern short GetAsyncKeyState(int k);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  static List<IntPtr> guardadas = new List<IntPtr>();
  static bool Player(IntPtr h) {
    StringBuilder c = new StringBuilder(64); GetClassName(h, c, 64);
    if (c.ToString() != "Chrome_WidgetWin_1") return false;
    StringBuilder t = new StringBuilder(256); GetWindowText(h, t, 256);
    return !t.ToString().Contains("Estado do player Enif");
  }
  public static bool PlayerEmPrimeiroPlano() { IntPtr h = GetForegroundWindow(); return h != IntPtr.Zero && Player(h); }
  public static void Minimiza() {
    guardadas.Clear();
    EnumWindows(delegate(IntPtr h, IntPtr l) {
      if (IsWindowVisible(h) && Player(h)) { guardadas.Add(h); ShowWindow(h, 6); }
      return true;
    }, IntPtr.Zero);
  }
  public static void Restaura() {
    foreach (IntPtr h in guardadas) { ShowWindow(h, 9); SetForegroundWindow(h); }
    guardadas.Clear();
  }
}
"@
$ficheiro = 'C:\EnifPlayer\manutencao.txt'
$limite = New-TimeSpan -Minutes 15
$em = $false; $antes = $false
while ($true) {
  try {
    $m = (([EnifM]::GetAsyncKeyState(0x4D) -band 0x8000) -ne 0) -and (([EnifM]::GetAsyncKeyState(0x11) -band 0x8000) -eq 0) -and (([EnifM]::GetAsyncKeyState(0x12) -band 0x8000) -eq 0)
    if (-not (Test-Path $ficheiro)) {
      if ($em) { [EnifM]::Restaura(); $em = $false }
      elseif ($m -and -not $antes -and [EnifM]::PlayerEmPrimeiroPlano()) {
        Set-Content -Path $ficheiro -Value (Get-Date -Format s)
        [EnifM]::Minimiza(); $em = $true
      }
    } elseif (((Get-Date) - (Get-Item $ficheiro).LastWriteTime) -ge $limite) {
      Remove-Item $ficheiro -Force
    }
    $antes = $m
  } catch { }
  Start-Sleep -Milliseconds 150
}
'@
Set-Content -Path "$dir\manutencao-m.ps1" -Value $manutPs1 -Encoding UTF8
$bat = @'
@echo off
rem esconde a barra de tarefas e mantem o player por cima (uma so vez por arranque)
start "" /min powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "__DIR__\ecra-inteiro.ps1"
rem vigia da tecla M (modo de manutencao: minimiza o player durante 15 minutos)
start "" /min powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "__DIR__\manutencao-m.ps1"
:loop
:espera
rem espera que o servidor responda antes de abrir o Edge (rede ainda sem ligacao, ou servidor a reiniciar):
rem sem isto, o Edge abria na pagina de erro e ficava la ate alguem carregar em Atualizar
powershell -NoProfile -ExecutionPolicy Bypass -Command "try{if((Invoke-WebRequest -UseBasicParsing '__SERV__/health' -TimeoutSec 5).StatusCode -eq 200){exit 0}}catch{}; exit 1"
if errorlevel 1 (
  timeout /t 5 /nobreak >nul
  goto espera
)
__CALC__
"__EDGE__" __POS__--kiosk "__URL__" --edge-kiosk-type=fullscreen --no-first-run --no-default-browser-check --autoplay-policy=no-user-gesture-required --unsafely-treat-insecure-origin-as-secure="__SERV__" --user-data-dir="__DIR__\profile" --disable-pinch --overscroll-history-navigation=0
timeout /t 5 /nobreak >nul
goto loop
'@
$bat = $bat.Replace('__CALC__', $calc).Replace('__EDGE__', $edge).Replace('__POS__', $pos).Replace('__URL__', $url).Replace('__SERV__', $Servidor).Replace('__DIR__', $dir)
Set-Content -Path "$dir\player.bat" -Value $bat -Encoding ASCII

# arranque automático para todos os utilizadores
$startup = "$env:ProgramData\Microsoft\Windows\Start Menu\Programs\StartUp"
$ws = New-Object -ComObject WScript.Shell
$lnk = $ws.CreateShortcut("$startup\EnifPlayer.lnk")
$lnk.TargetPath = "$dir\player.bat"
$lnk.WindowStyle = 7
$lnk.Save()

# atalho «Estado Enif» no ambiente de trabalho: abre uma janelinha com o estado do player (a mesma informação da tecla D)
# e põe-na sempre no ecrã principal (o canto 40,40 é sempre do principal), mesmo que o player esteja noutro ecrã
$estadoPs1 = @'
Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;
public class EnifJanela {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
  public static IntPtr Procura(string parte) {
    IntPtr r = IntPtr.Zero;
    EnumWindows(delegate(IntPtr h, IntPtr l) {
      if (!IsWindowVisible(h)) return true;
      StringBuilder s = new StringBuilder(256); GetWindowText(h, s, 256);
      if (s.ToString().Contains(parte)) { r = h; return false; }
      return true;
    }, IntPtr.Zero);
    return r;
  }
}
"@
Start-Process -FilePath '__EDGE__' -ArgumentList '--app=__SERV__/player/estado.html', '--user-data-dir="__DIR__\profile"', '--window-size=560,460', '--unsafely-treat-insecure-origin-as-secure=__SERV__'
for ($i = 0; $i -lt 30; $i++) {
  Start-Sleep -Milliseconds 500
  $h = [EnifJanela]::Procura('Estado do player Enif')
  if ($h -ne [IntPtr]::Zero) { [void][EnifJanela]::SetWindowPos($h, [IntPtr]::Zero, 40, 40, 560, 460, 0x0044); break }
}
'@
$estadoPs1 = $estadoPs1.Replace('__EDGE__', $edge).Replace('__SERV__', $Servidor).Replace('__DIR__', $dir)
Set-Content -Path "$dir\estado.ps1" -Value $estadoPs1 -Encoding UTF8
$lnk2 = $ws.CreateShortcut("$env:Public\Desktop\Estado Enif.lnk")
$lnk2.TargetPath = "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe"
$lnk2.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$dir\estado.ps1`""
$lnk2.IconLocation = "$edge,0"
$lnk2.Save()
# atalho «Voltar ao ecrã Enif»: termina já o modo de manutenção (o player volta a ficar à frente)
$lnk3 = $ws.CreateShortcut("$env:Public\Desktop\Voltar ao ecra Enif.lnk")
$lnk3.TargetPath = "$env:SystemRoot\System32\cmd.exe"
$lnk3.Arguments = '/c del /f /q "C:\EnifPlayer\manutencao.txt"'
$lnk3.WindowStyle = 7
$lnk3.IconLocation = "$edge,0"
$lnk3.Save()

# envia ao servidor o espaço livre do disco C: e a hora de arranque do PC (de 5 em 5 minutos), para a "Saúde do ecrã"
$sysPs1 = @'
try {
  $d = Get-PSDrive -Name C
  $boot = [DateTimeOffset]::new((Get-CimInstance Win32_OperatingSystem).LastBootUpTime).ToUnixTimeMilliseconds()
  $corpo = @{ code = '__COD__'; key = '__CHV__'; diskFreeGB = [math]::Round($d.Free / 1GB, 1); diskTotalGB = [math]::Round(($d.Free + $d.Used) / 1GB, 1); boot = $boot } | ConvertTo-Json
  Invoke-RestMethod -Uri '__SERV__/api/player/sysinfo' -Method Post -ContentType 'application/json' -Body $corpo -TimeoutSec 15 | Out-Null
} catch { }
'@
$sysPs1 = $sysPs1.Replace('__SERV__', $Servidor).Replace('__COD__', $Codigo).Replace('__CHV__', $Chave)
Set-Content -Path "$dir\sysinfo.ps1" -Value $sysPs1 -Encoding UTF8
try {
  $acao = New-ScheduledTaskAction -Execute 'powershell.exe' -Argument "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$dir\sysinfo.ps1`""
  $gat = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
  $prin = New-ScheduledTaskPrincipal -UserId 'SYSTEM' -LogonType ServiceAccount -RunLevel Highest
  Register-ScheduledTask -TaskName 'Enif sysinfo' -Action $acao -Trigger $gat -Principal $prin -Force | Out-Null
} catch { Write-Host 'Aviso: não foi possível criar a tarefa do disco (o disco mostrado será aproximado).' -ForegroundColor Yellow }

# nunca suspender nem desligar o ecrã
powercfg /change standby-timeout-ac 0
powercfg /change monitor-timeout-ac 0
powercfg /change hibernate-timeout-ac 0
powercfg /hibernate off

Write-Host ''
Write-Host 'Instalação concluída.' -ForegroundColor Green
Write-Host "Endereço do player: $url"
Write-Host 'Para testar agora: reinicie o PC (o player abre sozinho) ou execute C:\EnifPlayer\player.bat'
Write-Host 'Dica: no ecrã, carregue na tecla D para ver o estado do player.'
Write-Host 'Dica: tecla M no ecrã = modo de manutenção (ambiente de trabalho durante 15 minutos; atalho «Voltar ao ecra Enif» no ambiente de trabalho).'
Write-Host 'Recomendado: ligar o início de sessão automático do Windows (netplwiz) para o PC arrancar sozinho após falhas de energia.'
