export type CreateProjectInput = {
  name: string;
  description: string;
  category: string;
  objective: string;
  roleQuantities: Record<string, number>;
  skills: string[];
  requirements: string;
  projectType: string;
  startDate: string | null;
  closingDate: string | null;
  wantsAdvisor: boolean;
};

export type CreateProjectResult =
  | { ok: true; projectId: string }
  | { ok: false; message: string };

export function emptyProjectInput(): CreateProjectInput {
  return {
    name: '',
    description: '',
    category: '',
    objective: '',
    roleQuantities: {},
    skills: [],
    requirements: '',
    projectType: '',
    startDate: null,
    closingDate: null,
    wantsAdvisor: false,
  };
}