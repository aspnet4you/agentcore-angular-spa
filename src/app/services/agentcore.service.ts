import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  content: string;
  timestamp: Date;
}

interface AgentCoreInvokeResponse {
  result?: {
    role?: string;
    content?: Array<{ text?: string }>;
  } | string;
}

@Injectable({
  providedIn: 'root',
})
export class AgentcoreService {
  private readonly http = inject(HttpClient);

  readonly sessionId = signal<string>(this.generateSessionId());

  private get invokeUrl(): string {
    const encodedArn = encodeURIComponent(environment.agentcore.runtimeArn);
    const qualifier = encodeURIComponent(environment.agentcore.qualifier || 'DEFAULT');
    const url = `https://bedrock-agentcore.${environment.agentcore.region}.amazonaws.com/runtimes/${encodedArn}/invocations?qualifier=${qualifier}`;
    return url;
  }

  sendMessage(prompt: string): Observable<string> {
    const headers = new HttpHeaders({
      'Content-Type': 'application/json',
      'X-Amzn-Bedrock-AgentCore-Runtime-Session-Id': this.sessionId(),
    });

    return this.http
      .post<AgentCoreInvokeResponse>(this.invokeUrl, { prompt }, { headers })
      .pipe(map((res) => this.extractAssistantText(res)));
  }

  resetSession(): void {
    this.sessionId.set(this.generateSessionId());
  }

  private extractAssistantText(response: AgentCoreInvokeResponse): string {
    const result = response?.result;
    if (typeof result === 'string') {
      return result;
    }
    if (result?.content && Array.isArray(result.content)) {
      const text = result.content
        .map((block) => block.text ?? '')
        .join('')
        .trim();
      if (text) {
        return text;
      }
    }
    return JSON.stringify(response, null, 2);
  }

  private generateSessionId(): string {
    const uuid =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    return `spa-session-${uuid}`;
  }
}