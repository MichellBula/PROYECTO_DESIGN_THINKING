export type RequestStatus =
  | 'pendiente'
  | 'aceptada'
  | 'rechazada';

export type DemoApplication = {
  id: string;
  projectId: string;
  applicantId: string;
  applicantName: string;
  roleId: string;
  roleName: string;
  motivation: string;
  status: RequestStatus;
  createdAt: string;
};