import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatAutocompleteHarness } from '@angular/material/autocomplete/testing';
import { OpcionReferencia } from '../services/referencias.service';
import { SelectorReferenciaComponent } from './selector-referencia.component';

@Component({
  imports: [ReactiveFormsModule, SelectorReferenciaComponent],
  template: `
    <app-selector-referencia [formControl]="registro" [opciones]="opciones()" />
    <button type="button">Fuera del selector</button>
  `,
})
class FormularioPrueba {
  readonly registro = new FormControl('12', { nonNullable: true });
  readonly opciones = signal<OpcionReferencia[]>([]);
}

describe('SelectorReferenciaComponent', () => {
  it('muestra el nombre al cargar las opciones y guarda el ID de la búsqueda seleccionada', async () => {
    const fixture = TestBed.createComponent(FormularioPrueba);
    const formulario = fixture.componentInstance;
    const selector =
      await TestbedHarnessEnvironment.loader(fixture).getHarness(MatAutocompleteHarness);

    formulario.opciones.set([
      { valor: 12, nombre: 'Azul' },
      { valor: 18, nombre: 'Índigo' },
    ]);
    expect(await selector.getValue()).toBe('Azul');

    await selector.clear();
    await selector.enterText('indigo');
    expect((await selector.getOptions()).length).toBe(1);
    await selector.selectOption({ text: 'Índigo' });

    expect(formulario.registro.value).toBe('18');
    expect(await selector.getValue()).toBe('Índigo');

    await selector.clear();
    await selector.enterText('sin coincidencias');
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    boton.focus();
    boton.click();
    expect(await selector.getValue()).toBe('');
    expect(formulario.registro.value).toBe('');
  });
});
