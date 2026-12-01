[Setup]
AppId=Petty.Desktop
AppName=Petty
AppVersion={#PettyVersion}
AppMutex=Local\Petty.SingleInstance
DefaultDirName={localappdata}\Programs\Petty
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
CloseApplications=no
OutputBaseFilename=Petty-{#PettyVersion}-setup-win-x64
UninstallDisplayIcon={app}\Petty.exe
SetupIconFile=..\assets\sprites\petty.ico
Compression=lzma2
SolidCompression=yes
WizardStyle=modern

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "russian"; MessagesFile: "compiler:Languages\Russian.isl"

[Files]
Source: "{#PettyPayload}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{autoprograms}\Petty"; Filename: "{app}\Petty.exe"; WorkingDir: "{app}"

[Run]
Filename: "{app}\Petty.exe"; Description: "{cm:LaunchProgram,Petty}"; Flags: nowait postinstall skipifsilent

[Code]
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var
  Command: String;
  RunKey: String;
begin
  if CurUninstallStep = usUninstall then
  begin
    RunKey := 'Software\Microsoft\Windows\CurrentVersion\Run';
    if RegQueryStringValue(HKCU, RunKey, 'Petty', Command) and
      (CompareText(Command, '"' + ExpandConstant('{app}\Petty.exe') + '"') = 0) then
      RegDeleteValue(HKCU, RunKey, 'Petty');
  end;
end;
