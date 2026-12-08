import { Injectable } from '@angular/core';

import type { EventoListado } from './eventos.service';

export interface CatalogoGuardado {
  eventos: EventoListado[];
  actualizadoEn: string;
}

@Injectable({ providedIn: 'root' })
export class CatalogoCacheService {
  private static readonly storageKey = 'boletitos.catalogo-publico.v1';

  obtener(): CatalogoGuardado | null {
    try {
      const raw = localStorage.getItem(CatalogoCacheService.storageKey);
      if (!raw) return null;

      const cached = JSON.parse(raw) as CatalogoGuardado;
      return Array.isArray(cached.eventos) && cached.actualizadoEn ? cached : null;
    } catch {
      return null;
    }
  }

  guardar(eventos: EventoListado[]): CatalogoGuardado {
    const catalogo = { eventos, actualizadoEn: new Date().toISOString() };

    try {
      localStorage.setItem(CatalogoCacheService.storageKey, JSON.stringify(catalogo));
    } catch {
      // La consulta en línea sigue disponible aunque el almacenamiento falle.
    }

    return catalogo;
  }
}
