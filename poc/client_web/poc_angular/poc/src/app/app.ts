import { Component, signal } from '@angular/core';
import { NodeComponent } from './node';

@Component({
  selector: 'app-root',
  imports: [NodeComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly count = signal(0);

  protected changeCount(amount: number): void {
    this.count.update((value) => value + amount);
  }
}
