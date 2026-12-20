export type Image = {
    id: number;
    url: string;
    projectId: number;
    isMain: boolean;
}

export type Technology = {
    id: number;
    name: string;
}

export type ProjectTechnology = {
    projectId: number;
    technologyId: number;
    technology: Technology;
}

export type ContactMessage = {
    name: string;
    company?: string;
    email: string;
    message: string;
}

export type Project = {
    id: number;
    title: string;
    description?: string;
    githubLink?: string;
    customerName?: string;
    images: Image[];
    projectTechnologies: ProjectTechnology[];
}

export type OfferingCategory = 'development' | 'engineering';

export type Offering = {
    id: number;
    category: OfferingCategory;
    title: string;
    description: string;
    skills: string[];
    isActive: boolean;
}

export type ExperienceItem = {
    id: number;
    role: string;
    client: string;
    period: string;
    summary: string;
    highlights?: string[];
    isActive: boolean;
}

export type Client = {
    id: number;
    name: string;
    industry?: string;
    isActive: boolean;
}
export type AdminUser = {
    email: string;
}

export type ServiceType = 'saas' | 'api' | 'other';

export type BillingPeriod = 'monthly' | 'yearly' | 'one_time';

export type ServicePlan = {
    id: number;
    serviceId: number;
    name: string;
    description?: string;
    price: number;
    currency: string;
    billingPeriod: BillingPeriod;
    features?: string[];
    isFeatured: boolean;
}

export type Service = {
    id: number;
    name: string;
    description?: string;
    type: ServiceType;
    link?: string;
    logoUrl?: string;
    isActive: boolean;
    plans: ServicePlan[];
}

export type ProjectInput = {
    title: string;
    description?: string;
    githubLink?: string;
    customerName?: string;
}

export type ServiceInput = Omit<Service, 'id' | 'plans'>;

export type ServicePlanInput = Omit<ServicePlan, 'id' | 'serviceId'>;
