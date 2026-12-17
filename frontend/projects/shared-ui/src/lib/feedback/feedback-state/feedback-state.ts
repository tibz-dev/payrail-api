import { Component, input, output } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'payrail-feedback-state',
  imports: [MatProgressSpinnerModule, MatButtonModule],
  templateUrl: './feedback-state.html',
  styleUrl: './feedback-state.scss',
})
export class FeedbackState {
  readonly kind = input.required<'loading' | 'empty' | 'error'>();
  readonly title = input.required<string>();
  readonly message = input('');
  readonly actionLabel = input('');
  readonly action = output<void>();
}
