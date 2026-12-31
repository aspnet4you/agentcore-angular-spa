import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  MSAL_GUARD_CONFIG,
  MsalBroadcastService,
  MsalGuardConfiguration,
  MsalService,
} from '@azure/msal-angular';
import {
  AuthenticationResult,
  EventMessage,
  EventType,
  InteractionStatus,
  PopupRequest,
  RedirectRequest,
} from '@azure/msal-browser';
import { Subject, filter, takeUntil } from 'rxjs';
import { environment } from '../environments/environment';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit, OnDestroy {
  private readonly msalService = inject(MsalService);
  private readonly msalBroadcast = inject(MsalBroadcastService);
  private readonly msalGuardConfig =
    inject<MsalGuardConfiguration>(MSAL_GUARD_CONFIG);
  private readonly destroy$ = new Subject<void>();

  readonly isAuthenticated = signal<boolean>(false);
  readonly userDisplayName = signal<string>('');
  readonly userEmail = signal<string>('');

  ngOnInit(): void {
    // Process redirect responses and set active account
    this.msalService
      .handleRedirectObservable()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (result: AuthenticationResult | null) => {
          if (result?.account) {
            this.msalService.instance.setActiveAccount(result.account);
          }
          this.syncActiveAccount();
        },
        error: (err) => console.error('MSAL redirect error:', err),
      });

    // Update signals whenever login, logout, or active account events occur
    this.msalBroadcast.msalSubject$
      .pipe(
        filter(
          (msg: EventMessage) =>
            msg.eventType === EventType.LOGIN_SUCCESS ||
            msg.eventType === EventType.ACQUIRE_TOKEN_SUCCESS ||
            msg.eventType === EventType.LOGOUT_SUCCESS ||
            msg.eventType === EventType.ACTIVE_ACCOUNT_CHANGED
        ),
        takeUntil(this.destroy$)
      )
      .subscribe((msg: EventMessage) => {
        const payload = msg.payload as AuthenticationResult | null;
        if (payload?.account) {
          this.msalService.instance.setActiveAccount(payload.account);
        }
        this.syncActiveAccount();
      });

    // Re-sync once MSAL finishes any in-progress interaction
    this.msalBroadcast.inProgress$
      .pipe(
        filter((status: InteractionStatus) => status === InteractionStatus.None),
        takeUntil(this.destroy$)
      )
      .subscribe(() => this.syncActiveAccount());
  }

  loginRedirect(): void {
    const authRequest: RedirectRequest = {
      ...(this.msalGuardConfig.authRequest as RedirectRequest),
      scopes: ['openid', 'profile', environment.entra.backendApiScope],
    };
    this.msalService.loginRedirect(authRequest);
  }

  loginPopup(): void {
    const authRequest: PopupRequest = {
      ...(this.msalGuardConfig.authRequest as PopupRequest),
      scopes: ['openid', 'profile', environment.entra.backendApiScope],
    };
    this.msalService.loginPopup(authRequest).subscribe({
      next: (result) => {
        if (result.account) {
          this.msalService.instance.setActiveAccount(result.account);
        }
        this.syncActiveAccount();
      },
      error: (err) => console.error('MSAL popup login error:', err),
    });
  }

  logout(): void {
    const activeAccount = this.msalService.instance.getActiveAccount();
    this.msalService.logoutRedirect({
      account: activeAccount,
      postLogoutRedirectUri: environment.entra.redirectUri,
    });
  }

  private syncActiveAccount(): void {
    let activeAccount = this.msalService.instance.getActiveAccount();
    const allAccounts = this.msalService.instance.getAllAccounts();

    if (!activeAccount && allAccounts.length > 0) {
      activeAccount = allAccounts[0];
      this.msalService.instance.setActiveAccount(activeAccount);
    }

    this.isAuthenticated.set(!!activeAccount);
    this.userDisplayName.set(activeAccount?.name ?? '');
    this.userEmail.set(activeAccount?.username ?? '');
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}