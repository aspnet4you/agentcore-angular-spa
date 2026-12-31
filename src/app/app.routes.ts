import { Routes } from '@angular/router';
import { MsalGuard } from '@azure/msal-angular';
import { Chat } from './pages/chat/chat';
import { Home } from './pages/home/home';

export const routes: Routes = [
  {
    path: '',
    component: Home,
    title: 'Aspnet4you | AgentCore & Entra ID Architecture',
  },
  {
    path: 'chat',
    component: Chat,
    canActivate: [MsalGuard],
    title: 'Aspnet4you | AgentCore Chat',
  },
  {
    path: '**',
    redirectTo: '',
  },
];