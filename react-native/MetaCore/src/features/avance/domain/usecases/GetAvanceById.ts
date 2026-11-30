import type { RegistroAvance } from "../entities/Avance";
import type { AvanceRepository } from "../repositories/AvanceRepository";

export class GetAvanceById {
  constructor(private readonly repository: AvanceRepository) {}

  execute(idAvance: number): Promise<RegistroAvance | null> {
    return this.repository.getAvanceById(idAvance);
  }
}
