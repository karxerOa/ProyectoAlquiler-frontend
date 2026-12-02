import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../services/auth.service';
import { ReferenciasService } from '../../services/referencias.service';
import { LayoutComponent } from './layout.component';

describe('LayoutComponent', () => {
  const isAdmin = signal(false);
  const username = signal('elena');

  beforeEach(() => {
    isAdmin.set(false);
    username.set('elena');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: { isAdmin, username, canWrite: () => true } },
      ],
    }).overrideComponent(LayoutComponent, {
      set: { providers: [{ provide: ReferenciasService, useValue: { cargar: () => {} } }] },
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('obtiene la ficha del empleado de la sesión actual', () => {
    const layout = TestBed.createComponent(LayoutComponent).componentInstance;
    layout.abrirPerfil();
    expect(layout.cargandoPerfil()).toBe(true);
    TestBed.inject(HttpTestingController).expectOne(`${environment.apiUrl}/empleados/me`).flush({
      nombres: 'Elena',
      apellidos: 'López',
      dni: '00123456',
      telefono: '987654321',
      cargo: 'Asesora',
      estado: 'Activo',
    });

    expect(layout.rol()).toBe('Empleado');
    expect(layout.cargandoPerfil()).toBe(false);
    expect(layout.datosPerfil()).toContainEqual({
      etiqueta: 'Nombre completo',
      valor: 'Elena López',
    });
    expect(layout.datosPerfil()).toContainEqual({ etiqueta: 'DNI', valor: '00123456' });
  });

  it('muestra el estado de la cuenta del administrador que inició sesión', () => {
    isAdmin.set(true);
    username.set('lucy');
    const layout = TestBed.createComponent(LayoutComponent).componentInstance;
    layout.abrirPerfil();
    TestBed.inject(HttpTestingController)
      .expectOne(`${environment.apiUrl}/usuarios`)
      .flush([
        { username: 'otra-cuenta', enabled: false },
        { username: 'lucy', enabled: true },
      ]);

    expect(layout.rol()).toBe('Administrador');
    expect(layout.datosPerfil()).toEqual([{ etiqueta: 'Estado de la cuenta', valor: 'Activa' }]);
  });
});
