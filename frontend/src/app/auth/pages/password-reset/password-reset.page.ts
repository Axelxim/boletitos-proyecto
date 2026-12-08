import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonText } from '@ionic/angular/standalone';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

@Component({ selector: 'app-password-reset', templateUrl: './password-reset.page.html', styleUrls: ['../login/login.page.scss'], imports: [FormsModule, RouterLink, IonButton, IonContent, IonText] })
export class PasswordResetPage {
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  protected readonly password = signal('');
  protected readonly confirmacion = signal('');
  protected readonly submitting = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly token = this.route.snapshot.queryParamMap.get('token') || '';
  protected readonly canSubmit = computed(() => !!this.token && this.password().length >= 8 && this.password() === this.confirmacion() && !this.submitting());

  protected guardar(): void {
    if (!this.canSubmit()) return;
    this.submitting.set(true); this.errorMessage.set(null);
    this.authService.resetPassword(this.token, this.password(), this.confirmacion()).pipe(catchError((error) => {
      this.errorMessage.set(error instanceof HttpErrorResponse ? error.error?.message || 'No fue posible restablecer la password.' : 'No fue posible restablecer la password.');
      this.submitting.set(false); return of(null);
    })).subscribe((result) => {
      if (result === null) return;
      this.message.set('Password actualizada. Ahora puedes iniciar sesión.'); this.submitting.set(false);
      setTimeout(() => void this.router.navigate(['/login']), 1300);
    });
  }
}
