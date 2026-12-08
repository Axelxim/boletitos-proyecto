import { AfterViewInit, Component, ElementRef, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { IonButton, IonContent, IonSpinner, IonText } from '@ionic/angular/standalone';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, of } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { CheckoutService } from '../../../public/services/checkout.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  imports: [FormsModule, RouterLink, IonButton, IonContent, IonSpinner, IonText],
})
export class LoginPage implements AfterViewInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly checkoutService = inject(CheckoutService);

  @ViewChild('correoInput') private correoInput?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordInput') private passwordInput?: ElementRef<HTMLInputElement>;

  protected readonly submitting = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly infoMessage = signal<string | null>(null);
  protected readonly canResendVerification = signal(false);
  protected readonly form = signal({
    correo: '',
    password: '',
  });
  protected readonly canSubmit = computed(() => {
    const form = this.form();
    return /\S+@\S+\.\S+/.test(form.correo.trim()) && form.password.trim().length >= 8 && !this.submitting();
  });
  protected readonly emailInvalid = computed(() => {
    const correo = this.form().correo.trim();
    return correo.length > 0 && !/\S+@\S+\.\S+/.test(correo);
  });
  protected readonly passwordInvalid = computed(() => {
    const password = this.form().password;
    return password.length > 0 && password.length < 8;
  });

  constructor() {
    const redirect = this.activatedRoute.snapshot.queryParamMap.get('redirect');
    const returnUrl = this.activatedRoute.snapshot.queryParamMap.get('returnUrl');
    const registered = this.activatedRoute.snapshot.queryParamMap.get('registered');

    if (returnUrl) {
      this.checkoutService.saveReturnUrl(returnUrl);
    }

    if (registered === '1') {
      this.infoMessage.set('Tu cuenta fue creada correctamente. Ahora puedes iniciar sesion.');
    }

    if (this.authService.isAuthenticated()) {
      void this.redirectByRole(returnUrl || redirect);
    }
  }

  ngAfterViewInit(): void {
    // Algunos gestores de contraseñas rellenan los inputs sin emitir `input`.
    // Sincronizamos después del render y una vez más tras el autofill diferido.
    queueMicrotask(() => this.syncAutofilledFields());
    setTimeout(() => this.syncAutofilledFields(), 300);
  }

  protected updateField(field: 'correo' | 'password', event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const value = input?.value ?? '';

    this.form.set({
      ...this.form(),
      [field]: value,
    });
  }

  protected syncAutofilledFields(): void {
    const correo = this.correoInput?.nativeElement.value ?? this.form().correo;
    const password = this.passwordInput?.nativeElement.value ?? this.form().password;

    if (correo === this.form().correo && password === this.form().password) {
      return;
    }

    this.form.set({ correo, password });
  }

  protected togglePasswordVisibility(): void {
    this.showPassword.update((value) => !value);
  }

  protected iniciarSesion(): void {
    if (!this.canSubmit()) {
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);
    this.canResendVerification.set(false);

    this.authService.login({
      correo: this.form().correo.trim(),
      password: this.form().password,
    }).pipe(
      catchError((error) => {
        this.errorMessage.set(this.resolveError(error));
        this.canResendVerification.set(this.shouldOfferResend(error));
        this.submitting.set(false);
        return of(null);
      })
    ).subscribe((result) => {
      if (!result) {
        return;
      }

      this.authService.setSession(result.token.value, result.usuario);
      this.submitting.set(false);

      const returnUrl = this.activatedRoute.snapshot.queryParamMap.get('returnUrl');
      const redirect = this.activatedRoute.snapshot.queryParamMap.get('redirect');
      void this.redirectByRole(returnUrl || redirect);
    });
  }

  private async redirectByRole(redirectUrl: string | null): Promise<void> {
    const returnUrl = this.getSafeReturnUrl(redirectUrl || this.checkoutService.getReturnUrl());

    if (this.authService.isAdmin()) {
      this.checkoutService.clearReturnUrl();
      await this.router.navigateByUrl(returnUrl || '/admin/dashboard');
      return;
    }

    if (this.authService.isUsuario()) {
      if (returnUrl && !returnUrl.startsWith('/admin')) {
        this.checkoutService.clearReturnUrl();
        await this.router.navigateByUrl(returnUrl);
        return;
      }

      await this.router.navigateByUrl('/mis-boletos');
      return;
    }

    this.infoMessage.set('Tu sesion fue iniciada, pero tu cuenta no tiene un rol reconocido.');
    await this.router.navigateByUrl('/eventos');
  }

  private getSafeReturnUrl(url: string | null): string | null {
    return url && url.startsWith('/') && !url.startsWith('//') ? url : null;
  }

  private resolveError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      return error.error?.message || 'No fue posible iniciar sesion. Verifica tus credenciales.';
    }

    return 'No fue posible iniciar sesion. Verifica tus credenciales.';
  }

  protected reenviarVerificacion(): void {
    const correo = this.form().correo.trim();

    if (!/\S+@\S+\.\S+/.test(correo)) {
      this.errorMessage.set('Captura el correo de tu cuenta para reenviar la verificacion.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);
    this.infoMessage.set(null);

    this.authService.resendVerification(correo).pipe(
      catchError((error) => {
        this.errorMessage.set(this.resolveError(error));
        this.submitting.set(false);
        return of(null);
      })
    ).subscribe((result) => {
      if (result === null) {
        return;
      }

      this.submitting.set(false);
      this.infoMessage.set('Si el correo puede recibir verificacion, enviaremos un nuevo enlace.');
    });
  }

  private shouldOfferResend(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse)) {
      return false;
    }

    return String(error.error?.message || '').toLowerCase().includes('confirmar tu correo');
  }
}
