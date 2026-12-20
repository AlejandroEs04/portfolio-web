import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Image, Project, ProjectInput } from '../../types';

@Injectable({ providedIn: 'root' })
export class AdminProjectsService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/projects`;

  list(): Observable<Project[]> {
    return this.http.get<Project[]>(this.base);
  }

  create(input: ProjectInput, technologyIds: number[]): Observable<Project> {
    return this.http.post<Project>(this.base, {
      ...input,
      images: [],
      technologies: technologyIds.map((technologyId) => ({ technologyId })),
    });
  }

  update(id: number, input: Partial<ProjectInput>): Observable<Project> {
    return this.http.patch<Project>(`${this.base}/${id}`, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  replaceTechnologies(id: number, technologyIds: number[]): Observable<Project> {
    return this.http.put<Project>(`${this.base}/${id}/technologies`, { technologyIds });
  }

  uploadImage(id: number, file: File, isMain: boolean): Observable<Image> {
    const body = new FormData();
    body.append('file', file);
    body.append('isMain', String(isMain));
    return this.http.post<Image>(`${this.base}/${id}/images`, body);
  }

  setMainImage(id: number, imageId: number): Observable<Image> {
    return this.http.patch<Image>(`${this.base}/${id}/images/${imageId}`, { isMain: true });
  }

  deleteImage(id: number, imageId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/images/${imageId}`);
  }
}
