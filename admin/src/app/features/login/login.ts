import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { describeError } from '../../core/api.service';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });
  protected readonly loading = signal(false);
  protected readonly error = signal(
    inject(ActivatedRoute).snapshot.queryParamMap.has('caducada')
      ? 'La sesión ha caducado. Entra de nuevo.'
      : '',
  );

  protected submit(): void {
    if (this.form.invalid || this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    const { username, password } = this.form.getRawValue();

    this.auth.login(username, password).subscribe({
      next: (isAdmin) => {
        this.loading.set(false);
        if (isAdmin) this.router.navigate(['/zonas']);
        else this.error.set('Esta cuenta es de operador. El panel es solo para administradores.');
      },
      error: (e: HttpErrorResponse) => {
        this.loading.set(false);
        this.error.set(
          e.status === 401
            ? 'Usuario o contraseña incorrectos.'
            : describeError(e, 'No se ha podido entrar'),
        );
      },
    });
  }
}
