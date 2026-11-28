import type { Avance, RegistroAvance } from "../entities/Avance";
import type { AvanceRepository } from "../repositories/AvanceRepository";

export class CreateAvance {
  constructor(private readonly repository: AvanceRepository) {}

  execute(avance: Avance): Promise<RegistroAvance> {
    return this.repository.createAvance(avance);
  }
}
