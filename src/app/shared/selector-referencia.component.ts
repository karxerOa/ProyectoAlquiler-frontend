import { Component, computed, effect, forwardRef, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  ControlValueAccessor,
  FormControl,
  NG_VALUE_ACCESSOR,
  ReactiveFormsModule,
} from '@angular/forms';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { OpcionReferencia } from '../services/referencias.service';
import { normalizar } from '../model/catalogo';
@Component({
  selector: 'app-selector-referencia',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
  ],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectorReferenciaComponent),
      multi: true,
    },
  ],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>{{ etiqueta() }}</mat-label>
      <mat-icon matPrefix fontSet="material-symbols-outlined">search</mat-icon>
      <input
        matInput
        placeholder="Escribe para buscar"
        [formControl]="campo"
        [matAutocomplete]="selector"
        (input)="busqueda.set($any($event.target).value)"
        (blur)="tocar()"
        (keydown.enter)="selector.isOpen && $event.preventDefault()"
      />
      <mat-autocomplete
        #selector="matAutocomplete"
        requireSelection
        [displayWith]="mostrarNombre"
        (closed)="busqueda.set('')"
      >
        @for (o of visibles(); track o.valor) {
          <mat-option [value]="'' + o.valor">{{ o.nombre }}</mat-option>
        } @empty {
          <mat-option disabled>No hay opciones coincidentes.</mat-option>
        }
        @if (valor() && !busqueda()) {
          <mat-option value="">Quitar selección</mat-option>
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: ['mat-form-field { width: 100%; }'],
})
export class SelectorReferenciaComponent implements ControlValueAccessor {
  readonly etiqueta = input('Registro');
  readonly opciones = input<OpcionReferencia[]>([]);
  readonly campo = new FormControl<string | null>(null);
  readonly valor = signal('');
  readonly busqueda = signal('');
  readonly visibles = computed(() => {
    const busqueda = normalizar(this.busqueda());
    return this.opciones().filter((opcion) => normalizar(opcion.nombre).includes(busqueda));
  });
  readonly mostrarNombre = (valor: string | null): string =>
    this.opciones().find((opcion) => String(opcion.valor) === valor)?.nombre ?? '';
  private readonly nombreActual = computed(() => this.mostrarNombre(this.valor()));
  private cambiar: (v: string) => void = () => {};
  tocar: () => void = () => {};

  constructor() {
    effect(() => {
      const valor = this.valor();
      this.nombreActual();
      this.campo.setValue(valor, { emitEvent: false });
    });
    this.campo.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => {
      this.valor.set(valor ?? '');
      this.busqueda.set('');
      this.cambiar(valor ?? '');
      this.tocar();
    });
  }

  writeValue(v: unknown) {
    const valor = v == null ? '' : String(v);
    this.valor.set(valor);
    this.campo.setValue(valor, { emitEvent: false });
    this.busqueda.set('');
  }
  registerOnChange(fn: (v: string) => void) {
    this.cambiar = fn;
  }
  registerOnTouched(fn: () => void) {
    this.tocar = fn;
  }
  setDisabledState(v: boolean) {
    if (v) this.campo.disable({ emitEvent: false });
    else this.campo.enable({ emitEvent: false });
  }
}
