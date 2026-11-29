import type { RegistroAvance } from "../entities/avance";
import type { AvanceRepository } from "../repositories/AvanceRepository";

export class GetAvancesByEtapa {
  constructor(private readonly repository: AvanceRepository) {}

  execute(idEtapa: number): Promise<RegistroAvance[]> {
    return this.repository.getAvancesByEtapa(idEtapa);
  }
}
