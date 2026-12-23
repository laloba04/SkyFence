import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  it('sin sesión, cualquier dirección lleva al login', async () => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient()],
    });
    TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    for (const url of ['/zonas', '/usuarios', '/no-existe']) {
      await router.navigateByUrl(url);
      expect(router.url).toBe('/login');
    }
  });
});
