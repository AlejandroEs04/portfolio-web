import { Injectable } from '@angular/core';

/** Wraps the browser confirm dialog so screens can be tested without a real dialog. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  ask(message: string): boolean {
    return window.confirm(message);
  }
}
