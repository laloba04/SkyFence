import { TestBed } from '@angular/core/testing';
import { LiveAlertsService } from './live-alerts.service';
import { Alert } from './models';

describe('LiveAlertsService', () => {
  it('pone la más reciente primero y guarda 50 como máximo', () => {
    const service = TestBed.inject(LiveAlertsService);
    for (let id = 1; id <= 60; id++) service.add({ id } as Alert);

    expect(service.alerts().length).toBe(50);
    expect(service.alerts()[0].id).toBe(60);
  });
});
