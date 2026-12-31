export const environment = {
  production: false,
  entra: {
    tenantId: 'YOUR_TENANT_ID',
    spaClientId: 'YOUR_SPA_CLIENT_ID',
    backendApiScope: 'api://YOUR_BACKEND_API_CLIENT_ID/Agent.Invoke',
    redirectUri: 'http://localhost:4200',
  },
  agentcore: {
    region: 'us-east-1',
    runtimeArn:
      'arn:aws:bedrock-agentcore:YOUR_AWS_REGION:YOUR_AWS_ACCOUNT:runtime/YOUR_AGENTCORE_RUNTIME_ID',
    qualifier: 'DEFAULT',
  },
};