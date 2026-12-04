// Activity helper: reports how long since the last keyboard/mouse input and which
// app is in front, once a second. Used only so Kitty can copy what you're doing.
// Nothing is saved or sent anywhere: the data goes straight to Kitty's window.
const PS = String.raw`$ErrorActionPreference='SilentlyContinue'
Add-Type @"
using System;using System.Runtime.InteropServices;using System.Text;
public static class KW{
[StructLayout(LayoutKind.Sequential)] public struct LII{public uint cbSize;public uint dwTime;}
[DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII p);
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h,StringBuilder s,int n);
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h,out uint pid);
public static uint Idle(){LII l=new LII();l.cbSize=(uint)Marshal.SizeOf(l);GetLastInputInfo(ref l);return unchecked((uint)Environment.TickCount-l.dwTime);}
}
"@
while($true){
$h=[KW]::GetForegroundWindow()
if($h -ne $lh){$lh=$h;$sb=New-Object System.Text.StringBuilder 512;[void][KW]::GetWindowText($h,$sb,512);$lt=$sb.ToString();$fp=[uint32]0;[void][KW]::GetWindowThreadProcessId($h,[ref]$fp);$pn='';try{$pn=(Get-Process -Id $fp).ProcessName}catch{};$n=0}
else{$n++;if(($n % 5) -eq 0){$sb=New-Object System.Text.StringBuilder 512;[void][KW]::GetWindowText($h,$sb,512);$lt=$sb.ToString()}}
$o=@{i=[KW]::Idle();t=$lt;p=$pn}|ConvertTo-Json -Compress
[Console]::Out.WriteLine($o);[Console]::Out.Flush()
Start-Sleep -Milliseconds 1000
}`;
const SH = String.raw`while true; do i=$(ioreg -c IOHIDSystem | awk '/HIDIdleTime/ {print int($NF/1000000); exit}'); [ -z "$i" ] && i=0; a=$(lsappinfo info -only name "$(lsappinfo front)" 2>/dev/null | sed -E 's/^.*="([^"]*)".*$/\1/' | tr -d '"\\'); printf '{"i":%d,"p":"%s","t":""}\n' "$i" "$a"; sleep 1.2; done`;
module.exports = { PS, SH };
