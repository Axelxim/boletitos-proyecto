import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IonButton, IonContent, IonSpinner, IonText } from '@ionic/angular/standalone';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-password-recovery',
  templateUrl: './password-recovery.page.html',
  styleUrls: ['../login/login.page.scss'],
  imports: [FormsModule, RouterLink, IonButton, IonContent, IonSpinner, IonText],
})
export class PasswordRecoveryPage {
  private readonly authService = inject(AuthService);
  protected readonly correo = signal('');
  protected readonly submitting = signal(false);
  protected readonly message = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly canSubmit = computed(() => /\S+@\S+\.\S+/.test(this.correo().trim()) && !this.submitting());

  protected solicitar(): void {
    if (!this.canSubmit()) return;
    this.submitting.set(true);
    this.errorMessage.set(null);
    this.authService.requestPasswordRecovery(this.correo().trim()).pipe(
      catchError((error) => {
        this.errorMessage.set(error instanceof HttpErrorResponse ? error.error?.message || 'No fue posible procesar la solicitud.' : 'No fue posible procesar la solicitud.');
        this.submitting.set(false);
        return of(null);
      })
    ).subscribe((result) => {
      if (result === null) return;
      this.message.set('Si existe una cuenta con ese correo, recibirás un enlace para restablecer tu password.');
      this.submitting.set(false);
    });
  }
}
