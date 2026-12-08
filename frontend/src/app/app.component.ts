import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { toSignal } from '@angular/core/rxjs-interop';
import { App } from '@capacitor/app';
import { Capacitor, PluginListenerHandle } from '@capacitor/core';
import { filter, map, startWith } from 'rxjs';

import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrl: 'app.component.scss',
  imports: [IonApp, IonRouterOutlet, RouterLink, RouterLinkActive],
})
export class AppComponent implements OnDestroy {
  private readonly router = inject(Router);
  private readonly authService = inject(AuthService);
  private nativeBackButtonListener: PluginListenerHandle | null = null;
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
      startWith(this.router.url)
    ),
    { initialValue: this.router.url }
  );

  protected readonly showPublicHeader = computed(() => !this.currentUrl().startsWith('/admin'));
  protected readonly usuario = this.authService.usuario;
  protected readonly isAuthenticated = this.authService.autenticado;
  protected readonly isAdmin = computed(() => this.authService.isAdmin());
  protected readonly mobileMenuOpen = signal(false);
  protected readonly userLabel = computed(() => {
    const usuario = this.usuario();

    if (!usuario) {
      return null;
    }

    return `${usuario.nombre ?? ''} ${usuario.apellido ?? ''}`.trim() || usuario.correo;
  });

  constructor() {
    if (Capacitor.isNativePlatform()) {
      document.documentElement.classList.add('boletitos-native');
      void this.configureNativeBackButton();
    }
  }

  public ngOnDestroy(): void {
    void this.nativeBackButtonListener?.remove();
  }

  protected cerrarSesion(): void {
    this.mobileMenuOpen.set(false);
    this.authService.logout();
    void this.router.navigate(['/home']);
  }

  protected toggleMobileMenu(): void {
    this.mobileMenuOpen.update((isOpen) => !isOpen);
  }

  protected closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  private async configureNativeBackButton(): Promise<void> {
    this.nativeBackButtonListener = await App.addListener('backButton', ({ canGoBack }) => {
      if (this.mobileMenuOpen()) {
        this.closeMobileMenu();
        return;
      }

      const currentUrl = this.router.url;

      if (currentUrl.startsWith('/admin')) {
        const destination = currentUrl === '/admin/dashboard' ? '/home' : '/admin/dashboard';
        void this.router.navigate([destination]);
        return;
      }

      if (canGoBack) {
        window.history.back();
        return;
      }

      void this.router.navigate(['/home']);
    });
  }
}
