CertCop Agent for Windows
Version 1.1.0
==========================

Thank you for installing the CertCop Agent. This agent discovers and monitors SSL/TLS certificates on your systems and reports information back to your CertCop dashboard.

CONFIGURATION
------------
The agent requires an API key from your CertCop server to operate. You can run the configuration utility by:

1. Double-clicking the CertCop Agent icon on your desktop
2. Running "certcop-agent.exe" from the installation directory

The configuration utility will guide you through:
- Automatic detection of your CertCop server
- API key entry
- Certificate discovery settings

RUNNING AS A SERVICE
-------------------
If you selected the option to install as a Windows service, the agent will run automatically in the background. You can manage the service through:

1. Windows Services console (services.msc)
2. Command prompt with: 
   - net start CertCopAgent
   - net stop CertCopAgent
   - sc query CertCopAgent

LOGS
----
Logs are stored in the "logs" folder in the installation directory.
- Service logs: logs\service.log
- Error logs: logs\error.log
- Agent logs: logs\agent.log

SUPPORT
-------
For support, please contact your CertCop administrator or visit:
https://certcop.freshbest.ai/support