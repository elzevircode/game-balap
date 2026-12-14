# Run on a Windows signing host after building the final EXE and its resources.
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^[0-9a-fA-F]{40}$')][string]$Thumbprint,
  [string]$Executable = "$PSScriptRoot\..\release\ApexRush.exe",
  [string]$TimestampServer = 'http://timestamp.digicert.com'
)
$ErrorActionPreference = 'Stop'
$cert = Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert |
    Where-Object { $_.Thumbprint -eq $Thumbprint -and $_.HasPrivateKey }
if (!$cert -or !$cert.Verify()) { throw 'A trusted code signing certificate with a private key is required.' }
$exe = (Resolve-Path -LiteralPath $Executable).Path
Set-AuthenticodeSignature -FilePath $exe -Certificate $cert -HashAlgorithm SHA256 -TimestampServer $TimestampServer | Out-Null
$check = Get-AuthenticodeSignature -FilePath $exe
if ($check.Status -ne 'Valid' -or !$check.TimeStamperCertificate -or $check.SignerCertificate.Thumbprint -ne $Thumbprint) {
    throw "Signature or timestamp verification failed. $($check.StatusMessage)"
}
$check
Get-FileHash -Algorithm SHA256 -LiteralPath $exe
