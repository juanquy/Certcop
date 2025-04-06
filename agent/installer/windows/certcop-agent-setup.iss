#define MyAppName "CertCop Agent"
#define MyAppVersion "1.1.0"
#define MyAppPublisher "CertCop"
#define MyAppURL "https://certcop.freshbest.ai"
#define MyAppExeName "certcop-agent-windows-amd64.exe"
#define MyAppServiceName "CertCopAgent"
#define MyAppServiceDisplayName "CertCop Certificate Discovery Agent"
#define MyAppServiceDescription "Discovers and monitors SSL/TLS certificates and reports to the CertCop server"

[Setup]
; NOTE: The value of AppId uniquely identifies this application.
; Do not use the same AppId value in installers for other applications.
AppId={{FF35D003-6929-4575-9B4E-B8C2EBFC7E21}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppPublisherURL={#MyAppURL}
AppSupportURL={#MyAppURL}
AppUpdatesURL={#MyAppURL}
DefaultDirName={autopf}\CertCop
DefaultGroupName=CertCop
DisableProgramGroupPage=yes
LicenseFile=LICENSE.txt
OutputDir=.
OutputBaseFilename=certcop-agent-setup
Compression=lzma
SolidCompression=yes
PrivilegesRequired=admin
SetupIconFile=certcop.ico
UninstallDisplayIcon={app}\certcop.ico
CloseApplications=yes
CloseApplicationsFilter=*.exe
WizardStyle=modern
WizardImageFile=wizard-image.bmp
WizardSmallImageFile=wizard-small.bmp

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "installservice"; Description: "Install as Windows Service"; GroupDescription: "Service Installation Options"
Name: "startservice"; Description: "Start service after installation"; GroupDescription: "Service Installation Options"; Flags: unchecked

[Files]
Source: "..\build\certcop-agent-windows-amd64.exe"; DestDir: "{app}"; DestName: "certcop-agent.exe"; Flags: ignoreversion
Source: "certcop.ico"; DestDir: "{app}"; Flags: ignoreversion
Source: "sample-agent-config.json"; DestDir: "{app}"; DestName: "agent-config.json"; Flags: onlyifdoesntexist
Source: "README.txt"; DestDir: "{app}"; Flags: isreadme ignoreversion
Source: "LICENSE.txt"; DestDir: "{app}"; Flags: ignoreversion
Source: "nssm.exe"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\{#MyAppName} Configuration"; Filename: "{app}\{#MyAppExeName}"; Parameters: "--configure"
Name: "{group}\{#MyAppName} Website"; Filename: "{#MyAppURL}"
Name: "{commondesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Registry]
Root: HKLM; Subkey: "SYSTEM\CurrentControlSet\Services\{#MyAppServiceName}\Parameters"; ValueType: string; ValueName: "AppDirectory"; ValueData: "{app}"; Flags: uninsdeletekey
Root: HKLM; Subkey: "SOFTWARE\{#MyAppPublisher}\{#MyAppName}"; ValueType: string; ValueName: "InstallDir"; ValueData: "{app}"; Flags: uninsdeletekey
Root: HKLM; Subkey: "SOFTWARE\{#MyAppPublisher}\{#MyAppName}"; ValueType: string; ValueName: "Version"; ValueData: "{#MyAppVersion}"; Flags: uninsdeletekey

[Run]
; Display the README file
Filename: "{app}\README.txt"; Description: "View the README file"; Flags: postinstall shellexec skipifsilent

; Launch configuration UI
Filename: "{app}\certcop-agent.exe"; Description: "Configure CertCop Agent"; Flags: postinstall runasoriginaluser nowait skipifsilent unchecked

; Install service if selected
Filename: "{app}\nssm.exe"; Parameters: "install {#MyAppServiceName} ""{app}\certcop-agent.exe"""; Flags: runhidden; Tasks: installservice; StatusMsg: "Registering CertCop Agent service..."
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} DisplayName ""{#MyAppServiceDisplayName}"""; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} Description ""{#MyAppServiceDescription}"""; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppDirectory ""{app}"""; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} Start SERVICE_AUTO_START"; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} ObjectName LocalSystem"; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppStdout ""{app}\logs\service.log"""; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppStderr ""{app}\logs\error.log"""; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppRotateFiles 1"; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppRotateOnline 1"; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppRotateSeconds 86400"; Flags: runhidden; Tasks: installservice
Filename: "{app}\nssm.exe"; Parameters: "set {#MyAppServiceName} AppRotateBytes 10485760"; Flags: runhidden; Tasks: installservice

; Start service if selected
Filename: "net"; Parameters: "start {#MyAppServiceName}"; Flags: runhidden; Tasks: installservice startservice; StatusMsg: "Starting CertCop Agent service..."

[Dirs]
Name: "{app}\logs"; Permissions: everyone-full

[UninstallRun]
; Stop and remove service if installed
Filename: "net"; Parameters: "stop {#MyAppServiceName}"; Flags: runhidden
Filename: "{app}\nssm.exe"; Parameters: "remove {#MyAppServiceName} confirm"; Flags: runhidden

[Messages]
WelcomeLabel2=This will install the [name/ver] on your computer.%n%nThe CertCop Agent discovers and monitors SSL/TLS certificates, reporting information back to your CertCop server.%n%nIt is recommended that you close all other applications before continuing.

[CustomMessages]
InstallingService=Installing CertCop Agent service...
StartingService=Starting CertCop Agent service...