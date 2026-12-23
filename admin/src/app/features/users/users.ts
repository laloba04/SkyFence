import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService, describeError } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';
import { AppUser } from '../../core/models';

type PendingAction = { userId: number; kind: 'role' | 'delete' };

@Component({
  selector: 'app-users',
  templateUrl: './users.html',
})
export class Users implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);

  protected readonly users = signal<AppUser[]>([]);
  protected readonly loading = signal(true);
  protected readonly pending = signal<PendingAction | null>(null);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.users().subscribe({
      next: (users) => {
        this.users.set(users);
        this.loading.set(false);
      },
      error: (e) => this.fail(e, 'No se han podido cargar los usuarios'),
    });
  }

  protected isPending(user: AppUser, kind: PendingAction['kind']): boolean {
    return this.pending()?.userId === user.id && this.pending()?.kind === kind;
  }

  protected toggleRole(user: AppUser): void {
    this.start();
    this.api.changeRole(user.id, user.role === 'ADMIN' ? 'OPERATOR' : 'ADMIN').subscribe({
      next: (updated) => {
        this.users.update((users) => users.map((u) => (u.id === updated.id ? updated : u)));
        this.notice.set(
          `${updated.username} ahora es ${updated.role === 'ADMIN' ? 'administrador' : 'operador'}.`,
        );
      },
      error: (e) => this.fail(e, 'No se ha cambiado el rol'),
    });
  }

  protected remove(user: AppUser): void {
    this.start();
    this.api.deleteUser(user.id).subscribe({
      next: () => {
        this.users.update((users) => users.filter((u) => u.id !== user.id));
        this.notice.set(`Usuario ${user.username} eliminado.`);
      },
      error: (e) => this.fail(e, 'No se ha eliminado el usuario'),
    });
  }

  private start(): void {
    this.pending.set(null);
    this.error.set('');
    this.notice.set('');
  }

  private fail(e: HttpErrorResponse, action: string): void {
    this.loading.set(false);
    this.error.set(describeError(e, action));
  }
}
