
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { consumirAviso, ehForaDoHorario, extrairAviso, textoDoAviso } from '../../../core/auth/fora-do-horario';
import { ToastService } from '../../../core/feedback/toast.service';
import { LogoBadgeComponent } from '../../../shared/components/logo-badge/logo-badge.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, LogoBadgeComponent],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  private fb       = inject(FormBuilder);
  private auth     = inject(AuthService);
  private router   = inject(Router);
  private toast    = inject(ToastService);

  carregando = signal(false);
  erro       = signal<string | null>(null);
  mostrarSenha = signal(false);

  form = this.fb.nonNullable.group({
    email:     ['', [Validators.required]],
    senha:     ['', [Validators.required, Validators.minLength(4)]],
    lembrar:   [true]
  });

  constructor() {
    const aviso = consumirAviso();
    if (aviso) this.erro.set(textoDoAviso(aviso));
  }

  toggleSenha(): void {
    this.mostrarSenha.update(v => !v);
  }

  submeter(): void {
    this.erro.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.carregando.set(true);

    const { email, senha } = this.form.getRawValue();

    this.auth.login({ identificador: email, senha }).subscribe({
      next: () => {
        this.carregando.set(false);
        const ret = new URLSearchParams(window.location.search).get('returnUrl');
        this.router.navigateByUrl(ret ?? '/dashboard');
      },
      error: (err) => {
        this.carregando.set(false);
        if (ehForaDoHorario(err)) {
          this.erro.set(textoDoAviso(extrairAviso(err)));
          return;
        }
        this.erro.set(err?.status === 401
          ? 'Usuário/e-mail ou senha incorretos. Tente novamente.'
          : this.toast.mensagemServidor(err, 'Não foi possível entrar. Tente de novo.'));
      }
    });
  }
}
