# API Key Management in CertCop

This document describes the API key system used for agent authentication and authorization in CertCop.

## Overview

CertCop uses API keys to authenticate agents when they communicate with the server. Each user has a unique API key that they can use to connect their agents to the CertCop server. Administrators have additional capabilities to generate temporary global API keys for testing purposes.

## User API Keys

### Key Features

- Each user has a personal API key generated automatically
- Keys are unique and tied to a specific user account
- Keys can be regenerated at any time
- Keys are used to authenticate agent requests and link agents to user accounts

### Viewing and Managing API Keys

Users can view and manage their API keys on the Agents > Downloads page. The interface provides:

1. A display of the current API key
2. A copy button for easy clipboard copying
3. A regenerate button to create a new key
4. Usage examples showing how to use the key with CertCop agents

### Regenerating API Keys

When a user regenerates their API key:

- The previous key is immediately invalidated
- A new key is generated and displayed
- All existing agents using the old key will need to be updated
- Activities are logged for security purposes

## Administrator API Keys

### Key Features

- Administrators (both admin and superadmin roles) can generate temporary global API keys
- Admin keys are prefixed with `admin_` for easy identification
- Admin keys are not stored in the database and are temporary
- Used primarily for testing and troubleshooting agents

### Security Considerations

- Admin keys should only be used for testing
- Admin keys should not be shared with non-administrative users
- Actions performed with admin keys are logged with special flags

## API Key Usage in Agents

### Configuration

API keys must be specified when configuring CertCop agents:

```bash
# Linux Agent
./certcop-agent-linux-amd64 --api-key YOUR_API_KEY

# Windows Agent
certcop-agent-windows-amd64.exe --api-key YOUR_API_KEY
```

Alternatively, the API key can be specified in the agent configuration file:

```json
{
  "serverUrl": "http://your-certcop-server",
  "apiKey": "YOUR_API_KEY",
  "agentName": "certcop-agent",
  "scanInterval": 60,
  "discoveryPaths": [
    "localhost",
    "example.com"
  ]
}
```

### API Endpoints Using API Keys

The following API endpoints require API key authentication:

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/agents/register` | POST | Register a new agent with the server |
| `/api/agents/heartbeat` | POST | Send a heartbeat to keep agent status current |
| `/api/agents/certificates` | POST | Report discovered certificates to the server |
| `/api/agents/status` | POST | Update agent status (active, inactive, etc.) |

### Authentication Methods

API keys can be provided in one of two ways:

1. Via the `X-API-Key` HTTP header (recommended)
2. Via the `apiKey` field in the request body JSON

## Implementation Details

1. **API Key Generation**: Keys are generated using cryptographically secure random methods
2. **Storage**: Keys are stored hashed in the database to prevent exposure
3. **Validation**: All agent API endpoints validate the key before proceeding
4. **Key Differentiation**: User keys and admin keys are differentiated by format

## Best Practices

1. Keep your API key secure and never share it publicly
2. Regenerate your key if you suspect it has been compromised
3. Administrators should only use admin keys for temporary testing
4. When updating agents, ensure they are configured with the latest API key
5. Consider using environment variables to store API keys in production

## Troubleshooting

- **"Agent not found" errors**: Check that you're using the correct API key
- **"Invalid API key" errors**: Your key may have been regenerated; check the latest key
- **Connection failures**: Verify the API key is correctly configured in the agent