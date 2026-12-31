# AgentCore Angular SPA (`agentcore-angular-spa`)

An Angular 22 Single-Page Application (SPA) built with **Angular Signals** and **Microsoft Authentication Library (MSAL)** that authenticates users via **Microsoft Entra ID** and invokes an AI agent hosted on **Amazon Bedrock AgentCore Runtime**.

---

## Architecture Overview

This front-end demonstrates an identity-anchored, cross-cloud agentic AI workflow:

1. **Authentication (SPA -> Microsoft Entra ID):** Users sign in via MSAL (`@azure/msal-browser` / `@azure/msal-angular`) using Authorization Code Flow with PKCE and acquire a scoped JWT access token for the AgentCore backend API.
2. **Agent Invocation (SPA -> AWS Bedrock AgentCore Runtime):** The SPA sends chat prompts and session headers (`spa-session-*`) with the Bearer token to the AgentCore Runtime endpoint. Inbound JWT validation verifies the Entra ID token claims (`iss`, `aud`, `azp`).
3. **Downstream Identity Propagation (AgentCore Runtime -> Microsoft Graph):** Using AgentCore Identity and OAuth 2.0 On-Behalf-Of (OBO / RFC 7523), the agent exchanges the inbound token to fetch the signed-in user's profile from Microsoft Graph.
4. **Tool Execution (AgentCore Runtime -> AgentCore Gateway -> AWS Lambda MCP):** The agent invokes external tools (such as a Weather MCP server on AWS Lambda) through AgentCore Gateway with Gateway Interceptor Lambda header propagation and fine-grained tool-level authorization.

---

## Prerequisites

* **Node.js** (v22+ or v24+ recommended)
* **Angular CLI** (`npm install -g @angular/cli`)
* **Microsoft Entra ID App Registrations:**
  * A **SPA App Registration** configured with Single-Page Application redirect URIs (`http://localhost:4200` for local dev and your production domain).
  * A **Backend API App Registration** exposing an API scope (e.g., `api://<BACKEND_API_CLIENT_ID>/Agent.Invoke`) authorized for the SPA client.
* **Amazon Bedrock AgentCore Runtime** configured with an inbound JWT authorizer matching your Entra ID tenant issuer and client IDs.

---

## Configuration

Before running or building the application, update the placeholder values in both `src/environments/environment.ts` (development) and `src/environments/environment.prod.ts` (production).

### Example `src/environments/environment.ts`

```typescript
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
```

> **Note:** Ensure the property names in `environment.ts` and `environment.prod.ts` match what your `app.config.ts` and `agentcore.service.ts` expect. Never commit real tenant IDs, client IDs, or AWS account/runtime ARNs to public repositories.

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Start the development server:**
   ```bash
   ng serve
   ```

3. Open `http://localhost:4200` in your browser, sign in with Entra ID, and navigate to `/chat` (or select a sample prompt from the home page).

---

## Production Build & Hosting Notes

To generate the production bundle:

```bash
ng build --configuration production
```

The compiled static assets are output to `dist/agentcore-angular-spa/browser`.

### SPA Fallback Routing (Azure App Service on Linux)
Because Angular handles client-side routes such as `/chat`, your web server must rewrite unknown paths back to `index.html` with an HTTP `200` status so deep links and post-login redirects do not return `404`:

```bash
npx http-server /home/site/wwwroot -p 8080 -g --proxy?
```
