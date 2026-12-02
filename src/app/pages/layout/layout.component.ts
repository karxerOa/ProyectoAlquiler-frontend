import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter, map, Subscription } from 'rxjs';
import { ReferenciasService } from '../../services/referencias.service';
import { AuthService } from '../../services/auth.service';
import { EmpleadoService } from '../../services/empleado.service';
import { HttpErrorResponse } from '@angular/common/http';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MATERIAL } from '../../shared/material';
import { UsuarioService } from '../../services/usuario.service';
import { normalizar } from '../../model/catalogo';

@Component({
  imports: [...MATERIAL, MatAutocompleteModule, RouterLink, RouterLinkActive, RouterOutlet],
  selector: 'app-layout',
  standalone: true,
  providers: [ReferenciasService],
  styleUrl: './layout.component.css',
  templateUrl: './layout.component.html',
})
export class LayoutComponent {
  readonly ref = inject(ReferenciasService);
  readonly auth = inject(AuthService);
  private readonly empleadoService = inject(EmpleadoService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly router = inject(Router);
  readonly mobile = signal(false);
  readonly query = signal('');
  readonly perfilAbierto = signal(false);
  readonly datosPerfil = signal<{ etiqueta: string; valor: string }[]>([]);
  readonly cargandoPerfil = signal(false);
  readonly errorPerfil = signal('');
  readonly rol = computed(() => (this.auth.isAdmin() ? 'Administrador' : 'Empleado'));
  private consultaPerfil?: Subscription;
  readonly current = signal(this.router.url);
  private readonly empleadoPaths = new Set([
    '/resumen',
    '/alquileres',
    '/alquileres/nuevo',
    '/clientes',
    '/prendas',
    '/devoluciones',
    '/pagos',
    '/penalidades',
    '/mantenimientos',
  ]);
  readonly groups = [
    {
      label: 'PRINCIPAL',
      items: [
        { label: 'Dashboard', path: '/resumen', icon: 'dashboard' },
        { label: 'Alquileres', path: '/alquileres', icon: 'receipt_long' },
        { label: 'Devoluciones', path: '/devoluciones', icon: 'undo' },
      ],
    },
    {
      label: 'GESTIÓN',
      items: [
        { label: 'Clientes', path: '/clientes', icon: 'group' },
        { label: 'Vestimentas', path: '/prendas', icon: 'checkroom' },
        { label: 'Categorías', path: '/categorias', icon: 'format_list_bulleted' },
      ],
    },
    {
      label: 'ADMINISTRACIÓN',
      items: [
        { label: 'Personal', path: '/empleados', icon: 'person' },
        { label: 'Usuarios', path: '/usuarios', icon: 'manage_accounts' },
        { label: 'Roles', path: '/roles', icon: 'shield' },
        { label: 'Reportes', path: '/reportes', icon: 'bar_chart' },
      ],
    },
    {
      label: 'OPERACIONES',
      items: [
        { label: 'Pagos', path: '/pagos', icon: 'payments' },
        { label: 'Penalidades', path: '/penalidades', icon: 'warning' },
        { label: 'Mantenimientos', path: '/mantenimientos', icon: 'build' },
      ],
    },
  ];
  readonly links = computed(() => this.groups.flatMap((g) => g.items));
  readonly results = computed(() => {
    const query = normalizar(this.query());
    return this.links().filter(
      (item) => this.visible(item.path) && normalizar(item.label).includes(query),
    );
  });
  readonly title = computed(() =>
    this.current().startsWith('/alquileres/nuevo')
      ? 'Nuevo alquiler'
      : (this.links().find((x) => this.current().split('?')[0] === x.path)?.label ?? 'Gestión'),
  );
  visible(path: string): boolean {
    return this.auth.isAdmin() || this.empleadoPaths.has(path);
  }
  hasVisibleItems(items: { path: string }[]): boolean {
    return items.some((item) => this.visible(item.path));
  }
  irAPagina(ruta: string, campo: HTMLInputElement): void {
    this.query.set('');
    campo.value = '';
    void this.router.navigateByUrl(ruta);
  }

  abrirPerfil(): void {
    this.consultaPerfil?.unsubscribe();
    this.perfilAbierto.set(true);
    this.datosPerfil.set([]);
    this.errorPerfil.set('');
    this.cargandoPerfil.set(true);

    const esAdmin = this.auth.isAdmin();
    const username = this.auth.username();
    const consulta = esAdmin
      ? this.usuarioService.findAll().pipe(
          map((usuarios) => {
            const usuario = usuarios.find((cuenta) => cuenta.username === username);
            return usuario
              ? [
                  {
                    etiqueta: 'Estado de la cuenta',
                    valor: usuario.enabled ? 'Activa' : 'Inactiva',
                  },
                ]
              : [];
          }),
        )
      : this.empleadoService.findMe().pipe(
          map((empleado) => [
            {
              etiqueta: 'Nombre completo',
              valor: `${empleado.nombres} ${empleado.apellidos}`.trim(),
            },
            { etiqueta: 'DNI', valor: empleado.dni },
            { etiqueta: 'Teléfono', valor: empleado.telefono },
            { etiqueta: 'Cargo', valor: empleado.cargo },
            { etiqueta: 'Estado de la ficha', valor: empleado.estado },
          ]),
        );

    this.consultaPerfil = consulta.subscribe({
      next: (datos) => {
        this.datosPerfil.set(datos);
        if (!datos.length)
          this.errorPerfil.set('No se encontró la cuenta en el registro de usuarios.');
        this.cargandoPerfil.set(false);
      },
      error: (error: HttpErrorResponse) => {
        this.errorPerfil.set(
          !esAdmin && error.status === 404
            ? 'No se encontró una ficha de empleado vinculada a esta cuenta.'
            : 'No se pudieron cargar los datos del perfil.',
        );
        this.cargandoPerfil.set(false);
      },
    });
  }

  cerrarPerfil(): void {
    this.consultaPerfil?.unsubscribe();
    this.perfilAbierto.set(false);
  }

  ngOnDestroy(): void {
    this.consultaPerfil?.unsubscribe();
  }
  constructor() {
    if (this.auth.canWrite()) this.ref.cargar();
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.current.set(this.router.url);
        this.mobile.set(false);
        this.query.set('');
      });
  }
}
