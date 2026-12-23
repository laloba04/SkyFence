import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ApiService, describeError } from '../../core/api.service';
import { LiveAlertsService } from '../../core/live-alerts.service';
import { Alert, Page, Severity } from '../../core/models';

@Component({
  selector: 'app-alerts',
  imports: [DatePipe],
  templateUrl: './alerts.html',
  styleUrl: './alerts.css',
})
export class Alerts implements OnInit {
  private readonly api = inject(ApiService);
  protected readonly live = inject(LiveAlertsService);

  protected readonly severity = signal<Severity | ''>('');
  protected readonly hours = signal<number | null>(null);
  protected readonly result = signal<Page<Alert> | null>(null);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.load(0);
  }

  protected filterBySeverity(value: string): void {
    this.severity.set(value as Severity | '');
    this.load(0);
  }

  protected filterByHours(value: string): void {
    this.hours.set(value ? Number(value) : null);
    this.load(0);
  }

  protected load(page: number): void {
    this.loading.set(true);
    this.error.set('');
    this.api.alerts({ page, severity: this.severity(), hours: this.hours() }).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(describeError(e, 'No se ha podido cargar el histórico'));
        this.loading.set(false);
      },
    });
  }
}
