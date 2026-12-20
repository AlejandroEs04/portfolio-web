import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { environment } from '../../../environments/environment';
import { AdminProjectsService } from './admin-projects.service';
import { AdminTechnologiesService } from './admin-technologies.service';
import { AdminServicesService } from './admin-services.service';

describe('admin data services', () => {
  const api = environment.apiUrl;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  function expectCall(method: string, url: string) {
    const req = httpMock.expectOne((r) => r.method === method && r.url === url);
    req.flush({});
    return req.request;
  }

  it('AdminProjectsService uses the right method and URL for each operation', () => {
    const s = TestBed.inject(AdminProjectsService);
    s.create({ title: 'P' }, [1, 2]).subscribe();
    expect(expectCall('POST', `${api}/projects`).body).toEqual({
      title: 'P', images: [], technologies: [{ technologyId: 1 }, { technologyId: 2 }],
    });
    s.update(3, { title: 'Q' }).subscribe();
    expectCall('PATCH', `${api}/projects/3`);
    s.delete(3).subscribe();
    expectCall('DELETE', `${api}/projects/3`);
    s.replaceTechnologies(3, [4]).subscribe();
    expect(expectCall('PUT', `${api}/projects/3/technologies`).body).toEqual({ technologyIds: [4] });
    s.uploadImage(3, new File(['x'], 'a.png'), true).subscribe();
    const upload = expectCall('POST', `${api}/projects/3/images`).body as FormData;
    expect(upload.get('isMain')).toBe('true');
    expect(upload.get('file')).toBeInstanceOf(File);
    s.setMainImage(3, 7).subscribe();
    expect(expectCall('PATCH', `${api}/projects/3/images/7`).body).toEqual({ isMain: true });
    s.deleteImage(3, 7).subscribe();
    expectCall('DELETE', `${api}/projects/3/images/7`);
  });

  it('AdminTechnologiesService uses the right method and URL for each operation', () => {
    const s = TestBed.inject(AdminTechnologiesService);
    s.create('Go').subscribe();
    expect(expectCall('POST', `${api}/technologies`).body).toEqual({ name: 'Go' });
    s.rename(2, 'Rust').subscribe();
    expect(expectCall('PATCH', `${api}/technologies/2`).body).toEqual({ name: 'Rust' });
    s.delete(2).subscribe();
    expectCall('DELETE', `${api}/technologies/2`);
  });

  it('AdminServicesService uses the right method and URL for each operation', () => {
    const s = TestBed.inject(AdminServicesService);
    const service = { name: 'S', type: 'saas' as const, isActive: true };
    const plan = { name: 'Pro', price: 9, currency: 'USD', billingPeriod: 'monthly' as const, isFeatured: false };
    s.create(service).subscribe();
    expectCall('POST', `${api}/services`);
    s.update(1, { name: 'T' }).subscribe();
    expectCall('PATCH', `${api}/services/1`);
    s.delete(1).subscribe();
    expectCall('DELETE', `${api}/services/1`);
    s.createPlan(1, plan).subscribe();
    expectCall('POST', `${api}/services/1/plans`);
    s.updatePlan(1, 2, { price: 10 }).subscribe();
    expectCall('PATCH', `${api}/services/1/plans/2`);
    s.deletePlan(1, 2).subscribe();
    expectCall('DELETE', `${api}/services/1/plans/2`);
    s.uploadImage(new File(['x'], 'logo.png')).subscribe();
    expectCall('POST', `${api}/upload`);
  });
});
