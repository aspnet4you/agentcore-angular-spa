import { Component, inject, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MsalService } from '@azure/msal-angular';

interface FlowStep {
  step: string;
  flow: string;
  title: string;
  description: string;
  details: string[];
}

interface SuggestedPrompt {
  category: string;
  text: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly msalService = inject(MsalService);

  readonly isSignedIn = computed(
    () => this.msalService.instance.getAllAccounts().length > 0
  );

  readonly suggestedPrompts: SuggestedPrompt[] = [
    {
      category: 'Weather MCP • Gateway Flow',
      text: 'What is the weather in Dallas, Texas?',
    },
    {
      category: 'Weather MCP • Gateway Flow',
      text: 'What is the weather in Reston, Virginia?',
    },
    {
      category: 'Microsoft Graph • OBO Flow',
      text: 'Who am I? Show my Microsoft Graph profile details.',
    },
  ];

  readonly flowSteps: FlowStep[] = [
    {
      step: '01',
      flow: 'SPA → Entra ID',
      title: 'User Sign-In & Delegated Token Acquisition',
      description:
        'Users authenticate in the Angular 22 Signals SPA via MSAL Browser using Authorization Code + PKCE.',
      details: [
        'Entra ID issues an access token scoped to the AgentCore backend API.',
        'MsalInterceptor automatically attaches the Bearer JWT to outbound agent requests.',
      ],
    },
    {
      step: '02',
      flow: 'SPA → AgentCore Runtime → Graph',
      title: 'Inbound Auth & OBO Exchange for User Profile',
      description:
        'AgentCore Runtime validates the incoming JWT and exchanges it via Outbound Identity for a Microsoft Graph token.',
      details: [
        'Inbound Custom JWT Authorizer verifies Entra ID issuer, audience, and signature.',
        '@requires_access_token triggers RFC 7523 OBO via entra-obo-provider for User.Read.',
        'Agent calls Microsoft Graph GET /v1.0/me with the exchanged delegated token.',
      ],
    },
    {
      step: '03',
      flow: 'Runtime → Gateway + Interceptor → Weather MCP',
      title: 'MCP Tool Invocation via AgentCore Gateway',
      description:
        'For weather queries, the agent exchanges the user JWT for an MCP-scoped OBO token and routes through AgentCore Gateway.',
      details: [
        'AgentCore Gateway validates the MCP OBO token and invokes the Request Interceptor Lambda.',
        'Interceptor Lambda propagates user identity via the X-User-Authorization header.',
        'Weather MCP Lambda executes get_city_weather and returns city weather results.',
      ],
    },
  ];
}