import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { AdminTechnologiesService } from '../../../services/admin/admin-technologies.service';
import { AdminProjectsService } from '../../../services/admin/admin-projects.service';
import { ConfirmService } from '../../../services/admin/confirm.service';
import { Project, Technology } from '../../../types';
import { apiErrorMessage } from '../../../utils/api-error';

@Component({
  selector: 'app-admin-technologies',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-technologies.html',
})
export class AdminTechnologies implements OnInit {
  private api = inject(AdminTechnologiesService);
  private projectsApi = inject(AdminProjectsService);
  private confirm = inject(ConfirmService);
  private toastr = inject(ToastrService);

  readonly technologies = signal<Technology[]>([]);
  readonly projects = signal<Project[]>([]);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly editingId = signal<number | null>(null);

  readonly newName = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  readonly editName = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  /** How many projects use each technology, to warn before deleting. */
  readonly usage = computed(() => {
    const counts = new Map<number, number>();
    for (const project of this.projects()) {
      for (const pt of project.projectTechnologies ?? []) {
        counts.set(pt.technologyId, (counts.get(pt.technologyId) ?? 0) + 1);
      }
    }
    return counts;
  });

  readonly sorted = computed(() => [...this.technologies()].sort((a, b) => a.name.localeCompare(b.name)));

  ngOnInit() {
    forkJoin({ technologies: this.api.list(), projects: this.projectsApi.list() }).subscribe({
      next: ({ technologies, projects }) => {
        this.technologies.set(technologies);
        this.projects.set(projects);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudieron cargar las tecnologías');
      },
    });
  }

  create() {
    const name = this.newName.value.trim();
    if (!name) {
      this.toastr.error('Escribe un nombre.', 'Error');
      return;
    }
    this.busy.set(true);
    this.api.create(name).subscribe({
      next: (technology) => {
        this.technologies.update((list) => [...list, technology]);
        this.newName.reset();
        this.busy.set(false);
        this.toastr.success(`«${technology.name}» creada.`, 'Tecnología creada');
      },
      error: (err) => {
        this.busy.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudo crear');
      },
    });
  }

  startEdit(technology: Technology) {
    this.editingId.set(technology.id);
    this.editName.setValue(technology.name);
  }

  cancelEdit() {
    this.editingId.set(null);
  }

  saveEdit(technology: Technology) {
    const name = this.editName.value.trim();
    if (!name) {
      this.toastr.error('El nombre no puede estar vacío.', 'Error');
      return;
    }
    this.busy.set(true);
    this.api.rename(technology.id, name).subscribe({
      next: (updated) => {
        this.technologies.update((list) => list.map((t) => (t.id === updated.id ? { ...t, name: updated.name } : t)));
        this.editingId.set(null);
        this.busy.set(false);
        this.toastr.success('Nombre actualizado.', 'Tecnología guardada');
      },
      error: (err) => {
        this.busy.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudo guardar');
      },
    });
  }

  remove(technology: Technology) {
    const count = this.usage().get(technology.id) ?? 0;
    const usedBy = count > 0 ? ` La usan ${count} proyecto(s); se quitará de ellos.` : '';
    if (!this.confirm.ask(`¿Eliminar la tecnología «${technology.name}»?${usedBy}`)) return;

    this.busy.set(true);
    this.api.delete(technology.id).subscribe({
      next: () => {
        this.technologies.update((list) => list.filter((t) => t.id !== technology.id));
        this.busy.set(false);
        this.toastr.success(`«${technology.name}» eliminada.`, 'Tecnología eliminada');
      },
      error: (err) => {
        this.busy.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudo eliminar');
      },
    });
  }
}
