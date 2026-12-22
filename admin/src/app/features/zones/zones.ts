import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, inject, signal, viewChild } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService, describeError } from '../../core/api.service';
import { ZONE_TYPE_LABELS, Zone, ZoneInput, ZoneType } from '../../core/models';

@Component({
  selector: 'app-zones',
  imports: [ReactiveFormsModule, DecimalPipe],
  templateUrl: './zones.html',
  styleUrl: './zones.css',
})
export class Zones implements OnInit {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly nameInput = viewChild.required<ElementRef<HTMLInputElement>>('nameInput');

  protected readonly typeLabels = ZONE_TYPE_LABELS;
  protected readonly types = Object.keys(ZONE_TYPE_LABELS) as ZoneType[];

  protected readonly zones = signal<Zone[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly editing = signal<Zone | null>(null);
  protected readonly confirming = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly notice = signal('');

  // Mismos límites que valida el backend en ZoneRequest
  protected readonly form = this.fb.group({
    name: this.fb.nonNullable.control('', [Validators.required, Validators.maxLength(100)]),
    type: this.fb.nonNullable.control<ZoneType>('AIRPORT'),
    latitude: this.numberControl(-90, 90),
    longitude: this.numberControl(-180, 180),
    radiusKm: this.numberControl(0.1, 100),
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.zones().subscribe({
      next: (zones) => {
        this.zones.set(zones);
        this.loading.set(false);
      },
      error: (e) => this.fail(e, 'No se han podido cargar las zonas'),
    });
  }

  protected edit(zone: Zone): void {
    this.editing.set(zone);
    this.form.setValue({
      name: zone.name,
      type: zone.type,
      latitude: zone.latitude,
      longitude: zone.longitude,
      radiusKm: zone.radiusKm,
    });
    this.nameInput().nativeElement.focus();
  }

  protected cancelEdit(): void {
    this.editing.set(null);
    this.form.reset();
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const input = this.form.getRawValue() as ZoneInput;
    const current = this.editing();
    this.start();
    this.saving.set(true);

    const request = current ? this.api.updateZone(current.id, input) : this.api.createZone(input);
    request.subscribe({
      next: (saved) => {
        this.zones.update((zones) =>
          current ? zones.map((z) => (z.id === saved.id ? saved : z)) : [...zones, saved],
        );
        this.saving.set(false);
        this.notice.set(
          current ? `Zona «${saved.name}» guardada.` : `Zona «${saved.name}» creada.`,
        );
        this.cancelEdit();
      },
      error: (e) => this.fail(e, 'No se ha guardado la zona'),
    });
  }

  protected remove(zone: Zone): void {
    this.start();
    this.api.deleteZone(zone.id).subscribe({
      next: () => {
        this.zones.update((zones) => zones.filter((z) => z.id !== zone.id));
        if (this.editing()?.id === zone.id) this.cancelEdit();
        this.notice.set(`Zona «${zone.name}» eliminada.`);
      },
      error: (e) => this.fail(e, 'No se ha eliminado la zona'),
    });
  }

  protected simulate(zone: Zone): void {
    this.start();
    this.api.simulateIntrusion(zone.id).subscribe({
      next: (alert) =>
        this.notice.set(`Intrusión simulada en «${zone.name}» (${alert.aircraftCallsign}).`),
      error: (e) => this.fail(e, 'No se ha simulado la intrusión'),
    });
  }

  protected invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.invalid && control.touched;
  }

  private numberControl(min: number, max: number): FormControl<number | null> {
    return this.fb.control<number | null>(null, [
      Validators.required,
      Validators.min(min),
      Validators.max(max),
    ]);
  }

  private start(): void {
    this.error.set('');
    this.notice.set('');
    this.confirming.set(null);
  }

  private fail(e: HttpErrorResponse, action: string): void {
    this.loading.set(false);
    this.saving.set(false);
    this.error.set(describeError(e, action));
  }
}
