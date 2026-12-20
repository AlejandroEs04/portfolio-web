import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormArray, FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { ToastrService } from 'ngx-toastr';
import { environment } from '../../../../environments/environment';
import { AdminServicesService } from '../../../services/admin/admin-services.service';
import { ConfirmService } from '../../../services/admin/confirm.service';
import { BillingPeriod, Service, ServiceInput, ServicePlan, ServicePlanInput, ServiceType } from '../../../types';
import { apiErrorMessage } from '../../../utils/api-error';

@Component({
  selector: 'app-admin-services',
  imports: [ReactiveFormsModule, NgTemplateOutlet],
  templateUrl: './admin-services.html',
})
export class AdminServices implements OnInit {
  private fb = inject(FormBuilder);
  private api = inject(AdminServicesService);
  private confirm = inject(ConfirmService);
  private toastr = inject(ToastrService);

  readonly serviceTypes: { value: ServiceType; label: string }[] = [
    { value: 'saas', label: 'SaaS' },
    { value: 'api', label: 'API' },
    { value: 'other', label: 'Otro' },
  ];
  readonly billingPeriods: { value: BillingPeriod; label: string }[] = [
    { value: 'monthly', label: 'Mensual' },
    { value: 'yearly', label: 'Anual' },
    { value: 'one_time', label: 'Pago único' },
  ];

  readonly services = signal<Service[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly uploadingLogo = signal(false);
  readonly error = signal<string | null>(null);
  readonly planError = signal<string | null>(null);

  readonly selectedId = signal<number | 'new' | null>(null);
  readonly editingPlanId = signal<number | 'new' | null>(null);

  readonly selectedService = computed(() => {
    const id = this.selectedId();
    return typeof id === 'number' ? (this.services().find((s) => s.id === id) ?? null) : null;
  });

  readonly form = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    type: this.fb.nonNullable.control<ServiceType>('other'),
    link: [''],
    logoUrl: [''],
    isActive: [true],
  });

  readonly planForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
    price: this.fb.nonNullable.control<number>(0, [Validators.required, Validators.min(0)]),
    currency: ['USD', Validators.required],
    billingPeriod: this.fb.nonNullable.control<BillingPeriod>('monthly'),
    features: this.fb.array<FormControl<string>>([]),
    isFeatured: [false],
  });

  get features(): FormArray<FormControl<string>> {
    return this.planForm.controls.features;
  }

  ngOnInit() {
    this.api.list().subscribe({
      next: (services) => {
        this.services.set(services);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudieron cargar los servicios');
      },
    });
  }

  // ---- Services ----

  select(service: Service) {
    this.selectedId.set(service.id);
    this.editingPlanId.set(null);
    this.error.set(null);
    this.form.reset({
      name: service.name,
      description: service.description ?? '',
      type: service.type,
      link: service.link ?? '',
      logoUrl: service.logoUrl ?? '',
      isActive: service.isActive,
    });
  }

  startNew() {
    this.selectedId.set('new');
    this.editingPlanId.set(null);
    this.error.set(null);
    this.form.reset();
  }

  close() {
    this.selectedId.set(null);
    this.editingPlanId.set(null);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('El nombre es obligatorio.');
      return;
    }
    const raw = this.form.getRawValue();
    const input: ServiceInput = {
      ...raw,
      name: raw.name.trim(),
      description: raw.description.trim(),
      link: raw.link.trim(),
      logoUrl: raw.logoUrl.trim(),
    };
    const id = this.selectedId();
    const request$ = id === 'new' ? this.api.create(input) : typeof id === 'number' ? this.api.update(id, input) : null;
    if (!request$) return;

    this.saving.set(true);
    this.error.set(null);
    request$.subscribe({
      next: (saved) => {
        this.saving.set(false);
        // PATCH answers without plans: keep the ones we already have.
        const existing = this.services().find((s) => s.id === saved.id);
        const service: Service = { ...saved, plans: saved.plans ?? existing?.plans ?? [] };
        this.services.update((list) =>
          existing ? list.map((s) => (s.id === service.id ? service : s)) : [...list, service],
        );
        this.select(service);
        this.toastr.success(`«${service.name}» guardado.`, id === 'new' ? 'Servicio creado' : 'Servicio actualizado');
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(apiErrorMessage(err));
        this.toastr.error(apiErrorMessage(err), 'No se pudo guardar');
      },
    });
  }

  remove(service: Service) {
    const plans = service.plans?.length ?? 0;
    const extra = plans > 0 ? ` También se eliminarán sus ${plans} plan(es).` : '';
    if (!this.confirm.ask(`¿Eliminar el servicio «${service.name}»?${extra}`)) return;

    this.saving.set(true);
    this.api.delete(service.id).subscribe({
      next: () => {
        this.saving.set(false);
        this.services.update((list) => list.filter((s) => s.id !== service.id));
        if (this.selectedId() === service.id) this.close();
        this.toastr.success(`«${service.name}» eliminado.`, 'Servicio eliminado');
      },
      error: (err) => {
        this.saving.set(false);
        this.toastr.error(apiErrorMessage(err), 'No se pudo eliminar');
      },
    });
  }

  onLogoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    this.uploadingLogo.set(true);
    this.api.uploadImage(file).subscribe({
      next: ({ url }) => {
        this.uploadingLogo.set(false);
        input.value = '';
        this.form.controls.logoUrl.setValue(url);
        this.form.markAsDirty();
        this.toastr.info('Logo subido. Guarda el servicio para aplicarlo.', 'Logo');
      },
      error: (err) => {
        this.uploadingLogo.set(false);
        input.value = '';
        this.toastr.error(apiErrorMessage(err), 'No se pudo subir el logo');
      },
    });
  }

  assetUrl(url: string): string {
    return /^https?:\/\//.test(url) ? url : `${environment.apiUrl}${url}`;
  }

  // ---- Plans ----

  editPlan(plan: ServicePlan) {
    this.editingPlanId.set(plan.id);
    this.planError.set(null);
    this.planForm.reset({
      name: plan.name,
      description: plan.description ?? '',
      price: plan.price,
      currency: plan.currency,
      billingPeriod: plan.billingPeriod,
      isFeatured: plan.isFeatured,
    });
    this.setFeatures(plan.features ?? []);
  }

  newPlan() {
    this.editingPlanId.set('new');
    this.planError.set(null);
    this.planForm.reset();
    this.setFeatures([]);
  }

  cancelPlan() {
    this.editingPlanId.set(null);
  }

  addFeature() {
    this.features.push(this.fb.nonNullable.control(''));
  }

  removeFeature(index: number) {
    this.features.removeAt(index);
  }

  savePlan() {
    const service = this.selectedService();
    const planId = this.editingPlanId();
    if (!service || planId === null) return;

    if (this.planForm.invalid) {
      this.planForm.markAllAsTouched();
      this.planError.set('Revisa el nombre, el precio (0 o más) y la moneda.');
      return;
    }

    const raw = this.planForm.getRawValue();
    const input: ServicePlanInput = {
      ...raw,
      name: raw.name.trim(),
      description: raw.description.trim(),
      price: Number(raw.price),
      currency: raw.currency.trim().toUpperCase(),
      features: raw.features.map((f) => f.trim()).filter((f) => f.length > 0),
    };

    const request$ =
      planId === 'new' ? this.api.createPlan(service.id, input) : this.api.updatePlan(service.id, planId, input);

    this.saving.set(true);
    this.planError.set(null);
    request$.subscribe({
      next: (plan) => {
        this.saving.set(false);
        this.updatePlans(service.id, (plans) =>
          plans.some((p) => p.id === plan.id) ? plans.map((p) => (p.id === plan.id ? plan : p)) : [...plans, plan],
        );
        this.editingPlanId.set(null);
        this.toastr.success(`Plan «${plan.name}» guardado.`, planId === 'new' ? 'Plan creado' : 'Plan actualizado');
      },
      error: (err) => {
        this.saving.set(false);
        this.planError.set(apiErrorMessage(err));
        this.toastr.error(apiErrorMessage(err), 'No se pudo guardar el plan');
      },
    });
  }

  removePlan(plan: ServicePlan) {
    if (!this.confirm.ask(`¿Eliminar el plan «${plan.name}»?`)) return;

    this.api.deletePlan(plan.serviceId, plan.id).subscribe({
      next: () => {
        this.updatePlans(plan.serviceId, (plans) => plans.filter((p) => p.id !== plan.id));
        if (this.editingPlanId() === plan.id) this.editingPlanId.set(null);
        this.toastr.success(`Plan «${plan.name}» eliminado.`, 'Plan eliminado');
      },
      error: (err) => this.toastr.error(apiErrorMessage(err), 'No se pudo eliminar el plan'),
    });
  }

  billingLabel(period: BillingPeriod): string {
    return this.billingPeriods.find((b) => b.value === period)?.label ?? period;
  }

  private setFeatures(features: string[]) {
    this.features.clear();
    for (const feature of features) {
      this.features.push(this.fb.nonNullable.control(feature));
    }
  }

  private updatePlans(serviceId: number, change: (plans: ServicePlan[]) => ServicePlan[]) {
    this.services.update((list) =>
      list.map((s) => (s.id === serviceId ? { ...s, plans: change(s.plans ?? []) } : s)),
    );
  }
}
