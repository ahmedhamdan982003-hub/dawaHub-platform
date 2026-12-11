import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, switchMap, tap } from 'rxjs';
import { Session, User } from '../models';
import { readJson, writeJson } from '../storage';

const SESSION_KEY = 'dawahub.session';

export interface RegisterRequest {
  full_name: string;
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly session = signal<Session | null>(this.restoreSession());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isLoggedIn = computed(() => this.session() !== null);

  login(email: string, password: string): Observable<Session> {
    return this.http
      .post<Session>('/api/v1/auth/login', { email, password })
      .pipe(tap(({ token, user }) => this.setSession({ token, user })));
  }

  /** Creates a buyer account, then signs in with it. */
  register(request: RegisterRequest): Observable<Session> {
    return this.http
      .post<{ user: User }>('/api/v1/auth/register', { ...request, role: 'buyer' })
      .pipe(switchMap(() => this.login(request.email, request.password)));
  }

  logout(): void {
    this.setSession(null);
  }

  private setSession(session: Session | null): void {
    this.session.set(session);
    writeJson(SESSION_KEY, session);
  }

  private restoreSession(): Session | null {
    const session = readJson<Session | null>(SESSION_KEY, null);
    if (!session?.token || isExpired(session.token)) {
      writeJson(SESSION_KEY, null);
      return null;
    }
    return session;
  }
}

function isExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.exp === 'number' && payload.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
