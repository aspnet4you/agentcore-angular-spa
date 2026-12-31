import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AgentcoreService, ChatMessage } from '../../services/agentcore.service';

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './chat.html',
  styleUrl: './chat.scss',
})
export class Chat implements OnInit {
  private readonly agentcore = inject(AgentcoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly sessionId = this.agentcore.sessionId;
  readonly messages = signal<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Hello! I am connected to Amazon Bedrock AgentCore with Microsoft Entra ID OBO authentication and Weather MCP via AgentCore Gateway. Ask me about your Microsoft 365 profile or city weather.',
      timestamp: new Date(),
    },
  ]);
  readonly draftPrompt = signal<string>('');
  readonly isLoading = signal<boolean>(false);

  readonly canSend = computed(
    () => this.draftPrompt().trim().length > 0 && !this.isLoading()
  );

  readonly quickPrompts = [
    "What's the weather in Dallas?",
    'What is the weather in Reston, Virginia?',
    'What is my Microsoft 365 profile?',
    'What is my job title and department?',
  ];

  ngOnInit(): void {
    const initialPrompt = this.route.snapshot.queryParamMap.get('prompt');
    if (initialPrompt?.trim()) {
      // Remove the query param from the URL so refreshing the page doesn't re-send it
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true,
      });

      this.sendPrompt(initialPrompt.trim());
    }
  }

  sendPrompt(overrideText?: string): void {
    const text = (overrideText ?? this.draftPrompt()).trim();
    if (!text || this.isLoading()) {
      return;
    }

    this.appendMessage('user', text);
    if (!overrideText) {
      this.draftPrompt.set('');
    }
    this.isLoading.set(true);

    this.agentcore.sendMessage(text).subscribe({
      next: (reply) => {
        this.appendMessage('assistant', reply);
        this.isLoading.set(false);
      },
      error: (err) => {
        const detail =
          err?.error?.message ||
          err?.message ||
          `HTTP ${err?.status ?? 'Error'}: Failed to reach AgentCore Runtime.`;
        this.appendMessage('error', detail);
        this.isLoading.set(false);
      },
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendPrompt();
    }
  }

  startNewSession(): void {
    this.agentcore.resetSession();
    this.messages.set([
      {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Started a new AgentCore session. How can I help you?',
        timestamp: new Date(),
      },
    ]);
  }

  private appendMessage(role: ChatMessage['role'], content: string): void {
    this.messages.update((list) => [
      ...list,
      {
        id: crypto.randomUUID(),
        role,
        content,
        timestamp: new Date(),
      },
    ]);
  }
}