import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { ToastrService } from 'ngx-toastr';
import { AdminProjects } from './admin-projects';
import { AdminProjectsService } from '../../../services/admin/admin-projects.service';
import { AdminTechnologiesService } from '../../../services/admin/admin-technologies.service';
import { ConfirmService } from '../../../services/admin/confirm.service';
import { Project } from '../../../types';

describe('AdminProjects', () => {
  const project: Project = {
    id: 1, title: 'Portfolio', description: 'Desc', images: [],
    projectTechnologies: [{ projectId: 1, technologyId: 2, technology: { id: 2, name: 'Angular' } }],
  };
  const projectsApi = {
    list: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn(), replaceTechnologies: vi.fn(),
  };
  const ask = vi.fn();
  const toastr = { success: vi.fn(), error: vi.fn(), info: vi.fn() };

  beforeEach(async () => {
    Object.values(projectsApi).forEach((fn) => fn.mockReset());
    ask.mockReset();
    projectsApi.list.mockReturnValue(of([project]));
    await TestBed.configureTestingModule({
      imports: [AdminProjects],
      providers: [
        { provide: AdminProjectsService, useValue: projectsApi },
        { provide: AdminTechnologiesService, useValue: { list: () => of([{ id: 2, name: 'Angular' }, { id: 3, name: 'NestJS' }]) } },
        { provide: ConfirmService, useValue: { ask } },
        { provide: ToastrService, useValue: toastr },
      ],
    }).compileComponents();
  });

  function setup() {
    const fixture = TestBed.createComponent(AdminProjects);
    fixture.detectChanges();
    return { fixture, component: fixture.componentInstance };
  }

  it('does not send anything when the delete confirmation is cancelled', () => {
    ask.mockReturnValue(false);
    const { component } = setup();

    component.remove(project);

    expect(ask).toHaveBeenCalled();
    expect(projectsApi.delete).not.toHaveBeenCalled();
    expect(component.projects()).toHaveLength(1);
  });

  it('deletes after confirming', () => {
    ask.mockReturnValue(true);
    projectsApi.delete.mockReturnValue(of(undefined));
    const { component } = setup();

    component.remove(project);

    expect(projectsApi.delete).toHaveBeenCalledWith(1);
    expect(component.projects()).toHaveLength(0);
  });

  it('keeps what the admin typed when the API answers 400', () => {
    const { fixture, component } = setup();
    component.select(project);
    component.form.controls.title.setValue('New title');
    component.toggleTechnology(3, true);
    projectsApi.update.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 400, error: { message: ['githubLink must be a string'] } })),
    );

    component.save();
    fixture.detectChanges();

    expect(component.form.controls.title.value).toBe('New title');
    expect([...component.selectedTechIds()].sort()).toEqual([2, 3]);
    expect(component.error()).toBe('githubLink must be a string');
    expect(toastr.error).toHaveBeenCalled();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('githubLink');
  });

  it('saves fields and then the technology set', () => {
    const { component } = setup();
    component.select(project);
    component.toggleTechnology(2, false);
    component.toggleTechnology(3, true);
    projectsApi.update.mockReturnValue(of(project));
    projectsApi.replaceTechnologies.mockReturnValue(of({ ...project, projectTechnologies: [] }));

    component.save();

    expect(projectsApi.update).toHaveBeenCalledWith(1, expect.objectContaining({ title: 'Portfolio' }));
    expect(projectsApi.replaceTechnologies).toHaveBeenCalledWith(1, [3]);
    expect(toastr.success).toHaveBeenCalled();
  });
});
