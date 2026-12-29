param([string]$OutputDirectory=(Join-Path $PSScriptRoot "dist"),[string]$Wix="wix",[switch]$PublishFeed)
$ErrorActionPreference="Stop"
$env:DOTNET_ROLL_FORWARD="Major"
Push-Location -LiteralPath $PSScriptRoot
try {
 $version=([xml](Get-Content Series.csproj -Raw)).Project.PropertyGroup.Version
 $out=[IO.Path]::GetFullPath($OutputDirectory)
 $stage=Join-Path $PSScriptRoot "obj\package-$version"
 [IO.Directory]::CreateDirectory($out)|Out-Null
 dotnet publish Series.csproj -c Release "-p:PublishDir=obj/package-$version/"
 if($LASTEXITCODE){throw "Publish failed"}
 $files=Get-ChildItem -LiteralPath "$stage\ui" -File
 $xmlFiles=foreach($f in $files){
   $id=$f.Name.Replace(".","_").Replace("-","_")
   "<File Id=""ui_$id"" Source=""obj\package-$version\ui\$($f.Name)"" />"
 }
 $wxs=@"
<Wix xmlns="http://wixtoolset.org/schemas/v4/wxs">
<Package Name="Kixha's Techtical Series" Manufacturer="Kixha" Version="$version" UpgradeCode="A3B1BB8D-28F8-4040-B5A4-965C9AE835D2" Scope="perUser" Language="1033" InstallerVersion="500">
 <MajorUpgrade DowngradeErrorMessage="A newer version is already installed." Schedule="afterInstallInitialize" />
 <MediaTemplate EmbedCab="yes" CompressionLevel="high"/>
 <Icon Id="AppIcon" SourceFile="Keyboard.ico"/>
 <Property Id="ARPPRODUCTICON" Value="AppIcon"/>
 <StandardDirectory Id="LocalAppDataFolder">
   <Directory Id="ProgramsDir" Name="Programs">
    <Directory Id="AppDir" Name="Kixha Techtical Series">
     <Component Id="Program" Guid="B3D1FD90-7167-4325-8072-3EE10AD2045B">
      <File Id="Host" Source="obj\package-$version\KixhaSeries.exe"/>
      <RegistryValue Root="HKCU" Key="Software\Kixha\TechticalSeries" Name="Version" Value="$version" Type="string" KeyPath="yes"/>
      <Shortcut Id="Menu" Directory="ProgramMenuFolder" Name="Kixha's Techtical Series" Target="[#Host]" WorkingDirectory="AppDir" Icon="AppIcon"/>
      <RemoveFolder Id="RemoveApp" On="uninstall"/>
      <RemoveFolder Id="RemovePrograms" Directory="ProgramsDir" On="uninstall"/>
     </Component>
     <Directory Id="UiDir" Name="ui">
      <Component Id="Interface" Guid="032C6BD3-49BA-44F8-966B-5B19DC02E91F">
       <RegistryValue Root="HKCU" Key="Software\Kixha\TechticalSeries" Name="Assets" Value="$version" Type="string" KeyPath="yes"/>
       $($xmlFiles -join [Environment]::NewLine)
       <RemoveFolder Id="RemoveUi" On="uninstall"/>
      </Component>
     </Directory>
    </Directory>
   </Directory>
 </StandardDirectory>
 <StandardDirectory Id="ProgramMenuFolder"/>
 <Feature Id="Complete"><ComponentRef Id="Program"/><ComponentRef Id="Interface"/></Feature>
</Package>
</Wix>
"@
 $wxs | Set-Content "obj\installer.wxs" -Encoding UTF8
 $file=Join-Path $out "Kixha-Techtical-Series-$version.msi"
 & $Wix build "obj\installer.wxs" -arch x64 -pdbtype none -o $file
 if($LASTEXITCODE){throw "MSI build failed"}
 if($PublishFeed){
   $key=[Security.Cryptography.CngKey]::Open("KixhaTechticalSeries.Release.1")
   $signer=[Security.Cryptography.ECDsaCng]::new($key)
   try{
     $hash=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
     $data=[Text.Encoding]::UTF8.GetBytes($version+[char]10+$hash)
     $sig=[Convert]::ToBase64String($signer.SignData($data,[Security.Cryptography.HashAlgorithmName]::SHA256))
     [ordered]@{version=$version;sha256=$hash;signature=$sig} | ConvertTo-Json | Set-Content -LiteralPath "$out\update.json" -Encoding utf8NoBOM
   }finally{$signer.Dispose();$key.Dispose()}
 }
} finally {Pop-Location}
