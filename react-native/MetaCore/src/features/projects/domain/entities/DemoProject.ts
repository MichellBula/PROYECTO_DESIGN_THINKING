import type { ProjectRole } from './ProjectRole';

export type DemoProject = {
  id: string;
  name: string;
  leader: string;
  leaderId: string;
  category: string;
  members: number;
  vacancies: number;
  closingDate: string;
  description: string;
  requirements: string[];
  skills: string[];
  roles: ProjectRole[];

  icon:
    | 'fish'
    | 'pets'
    | 'transport'
    | 'eco'
    | 'study';

  objective?: string;
  projectType?: string;
  startDate?: string;
  wantsAdvisor?: boolean;
};