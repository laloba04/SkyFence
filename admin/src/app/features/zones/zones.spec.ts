import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { environment } from '../../../environments/environment';
import { Zone } from '../../core/models';
import { Zones } from './zones';

const URL = `${environment.apiUrl}/api/zones`;
const BILBAO: Zone = {
  id: 3,
  name: 'Aeropuerto Bilbao',
  type: 'AIRPORT',
  latitude: 43.3011,
  longitude: -2.9106,
  radiusKm: 4,
};

describe('Zones', () => {
  let fixture: ComponentFixture<Zones>;
  let http: HttpTestingController;
  let page: HTMLElement;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      imports: [Zones],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    fixture = TestBed.createComponent(Zones);
    http = TestBed.inject(HttpTestingController);
    page = fixture.nativeElement;
    fixture.detectChanges();
    http.expectOne(URL).flush([BILBAO]);
    await fixture.whenStable();
  });

  afterEach(() => http.verify());

  const click = async (text: string) => {
    const button = [...page.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
    button!.click();
    await fixture.whenStable();
  };

  const fill = (control: string, value: string) => {
    const input = page.querySelector<HTMLInputElement>(`[formControlName="${control}"]`)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };

  it('no envía una zona con coordenadas imposibles', async () => {
    fill('name', 'Prueba');
    fill('latitude', '430');
    fill('longitude', '-2.9');
    fill('radiusKm', '3');
    await click('Crear zona');

    http.expectNone({ method: 'POST', url: URL });
    expect(page.textContent).toContain('Entre -90 y 90.');
  });

  it('al editar envía un PUT y actualiza la ficha', async () => {
    await click('Editar');
    fill('radiusKm', '6');
    await click('Guardar cambios');

    const request = http.expectOne({ method: 'PUT', url: `${URL}/3` });
    expect(request.request.body.radiusKm).toBe(6);
    request.flush({ ...BILBAO, radiusKm: 6 });
    await fixture.whenStable();

    expect(page.querySelector('.strip')!.textContent).toContain('6 km');
  });

  it('pide confirmación antes de eliminar', async () => {
    await click('Eliminar');
    http.expectNone({ method: 'DELETE', url: `${URL}/3` });

    await click('Sí, eliminar');
    http.expectOne({ method: 'DELETE', url: `${URL}/3` }).flush(null);
    await fixture.whenStable();

    expect(page.querySelectorAll('.strip').length).toBe(0);
  });

  it('muestra el motivo si el backend rechaza el cambio', async () => {
    await click('Eliminar');
    await click('Sí, eliminar');
    http
      .expectOne({ method: 'DELETE', url: `${URL}/3` })
      .flush(null, { status: 403, statusText: 'Forbidden' });
    await fixture.whenStable();

    expect(page.querySelector('[role="alert"]')!.textContent).toContain('no tiene permiso');
    expect(page.querySelectorAll('.strip').length).toBe(1);
  });
});
