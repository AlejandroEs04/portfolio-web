import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, Observable, switchMap } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../environments/environment';
import { AdminProjectsService } from '../../../services/admin/admin-projects.service';
import { AdminTechnologiesService } from '../../../services/admin/admin-technologies.service';
import { ConfirmService } from '../../../services/admin/confirm.service';
import { Image, Project, ProjectInput, Technology } from '../../../types';
import { apiErrorMessage } from '../../../utils/api-error';

type Selection = number | 'new' | null;

@Component({
  selector: 'app-admin-projects',
  imports: [ReactiveFormsModule],
  templateUrl: './admin-projects.html',
})
export class AdminProjects implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(AdminProjectsService);
  private technologiesApi = inject(AdminTechnologiesService);
  private confirm = inject(ConfirmService);
  private toastr = inject(ToastrService);

  readonly projects = signal<Project[]>([]);
  readonly technologies = signal<Technology[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly error = signal<string | null>(null);

  readonly selectedId = signal<Selection>(null);
  readonly selectedTechIds = signal<ReadonlySet<number>>(new Set());
  readonly uploadAsMain = signal(false);

  readonly selectedProject = computed(() => {
    const id = this.selectedId();
    return typeof id === 'number' ? (this.projects().find((p) => p.id === id) ?? null) : null;
  });
  readonly sortedTechnologies = computed(() => [...this.technologies()].sort((a, b) => a.name.localeCompare(b.name)));

  readonly form = this.fb.nonNullable.group({
    title: ['', Validators.required],
    description: [''],
    githubLink: [''],
    customerName: [''],
  });

  ngOnInit() {
    forkJoin({ projects: this.api.list(), technologies: this.technologiesApi.list() }).subscribe({
      next: ({ projects, technologies }) => {
        this.projects.set(projects);
        this.technologies.set(technologies);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudieron cargar los proyectos');
      },
    });
  }

  select(project: Project) {
    this.selectedId.set(project.id);
    this.error.set(null);
    this.form.reset({
      title: project.title,
      description: project.description ?? '',
      githubLink: project.githubLink ?? '',
      customerName: project.customerName ?? '',
    });
    this.selectedTechIds.set(new Set(project.projectTechnologies.map((pt) => pt.technologyId)));
  }

  startNew() {
    this.selectedId.set('new');
    this.error.set(null);
    this.form.reset();
    this.selectedTechIds.set(new Set());
  }

  close() {
    this.selectedId.set(null);
    this.error.set(null);
  }

  toggleTechnology(id: number, checked: boolean) {
    this.selectedTechIds.update((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('El título es obligatorio.');
      return;
    }

    const raw = this.form.getRawValue();
    const input: ProjectInput = {
      title: raw.title.trim(),
      description: raw.description.trim(),
      githubLink: raw.githubLink.trim(),
      customerName: raw.customerName.trim(),
    };
    const technologyIds = [...this.selectedTechIds()];
    const id = this.selectedId();

    let request$: Observable<Project>;
    if (id === 'new') {
      request$ = this.api.create(input, technologyIds);
    } else if (typeof id === 'number') {
      // PATCH answers without relations; the PUT returns the full project.
      request$ = this.api.update(id, input).pipe(switchMap(() => this.api.replaceTechnologies(id, technologyIds)));
    } else {
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    request$.subscribe({
      next: (project) => {
        this.saving.set(false);
        this.upsert(project);
        this.select(project);
        this.toastr.success(`«${project.title}» guardado.`, id === 'new' ? 'Proyecto creado' : 'Proyecto actualizado');
      },
      error: (err) => {
        // The form keeps what the admin typed.
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
        this.toastr.error(apiErrorMessage(err), 'No se pudo guardar');
      },
    });
  }

  remove(project: Project) {
    if (!this.confirm.ask(`¿Eliminar el proyecto «${project.title}» y todas sus imágenes? Esta acción no se puede deshacer.`)) return;

    this.saving.set(true);
    this.api.delete(project.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.projects.update((list) => list.filter((p) => p.id !== project.id));
        if (this.selectedId() === project.id) this.close();
        this.toastr.success(`«${project.title}» eliminado.`, 'Proyecto eliminado');
      },
      error: (err) => {
        this.saving.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudo eliminar');
      },
    });
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    const project = this.selectedProject();
    if (!file || !project) return;

    this.uploading.set(true);
    this.api.uploadImage(project.id, file, this.uploadAsMain()).subscribe({
      next: (image) => {
        this.uploading.set(false);
        input.value = '';
        this.updateImages(project.id, (images) => [
          ...images.map((img) => (image.isMain ? { ...img, isMain: false } : img)),
          image,
        ]);
        this.toastr.success('Imagen subida.', 'Imagen añadida');
      },
      error: (err) => {
        this.uploading.set(false);
        input.value = '';
        this.toastr.error(apiErrorMessage(err), 'No se pudo subir la imagen');
      },
    });
  }

  setMain(image: Image) {
    this.api.setMainImage(image.projectId, image.id).subscribe({
      next: () => {
        this.updateImages(image.projectId, (images) => images.map((img) => ({ ...img, isMain: img.id === image.id })));
        this.toastr.success('Imagen principal actualizada.', 'Guardado');
      },
      error: (err) => this.toastr.error(apiErrorMessage(err), 'No se pudo actualizar'),
    });
  }

  deleteImage(image: Image) {
    if (!this.confirm.ask('¿Eliminar esta imagen?')) return;

    this.api.deleteImage(image.projectId, image.id).subscribe({
      next: () => {
        this.updateImages(image.projectId, (images) => images.filter((img) => img.id !== image.id));
        this.toastr.success('Imagen eliminada.', 'Eliminada');
      },
      error: (err) => this.toastr.error(apiErrorMessage(err), 'No se pudo eliminar'),
    });
  }

  imageUrl(image: Image): string {
    return `${environment.apiUrl}${image.url}`;
  }

  mainImage(project: Project): Image | undefined {
    return project.images?.find((img) => img.isMain) ?? project.images?.[0];
  }

  private upsert(project: Project) {
    this.projects.update((list) =>
      list.some((p) => p.id === project.id) ? list.map((p) => (p.id === project.id ? project : p)) : [...list, project],
    );
  }

  private updateImages(projectId: number, change: (images: Image[]) => Image[]) {
    this.projects.update((list) =>
      list.map((p) => (p.id === projectId ? { ...p, images: change(p.images ?? []) } : p)),
    );
  }
}
