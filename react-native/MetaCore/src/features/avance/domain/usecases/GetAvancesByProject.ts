import type { RegistroAvance } from "../entities/Avance";
import type { AvanceRepository } from "../repositories/AvanceRepository";

export class GetAvancesByProject {
  constructor(private readonly repository: AvanceRepository) {}

  execute(idProyecto: number): Promise<RegistroAvance[]> {
    return this.repository.getAvancesByProject(idProyecto);
  }
}
