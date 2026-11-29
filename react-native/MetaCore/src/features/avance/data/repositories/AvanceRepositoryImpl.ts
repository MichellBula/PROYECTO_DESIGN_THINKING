import type { Avance, RegistroAvance } from "../../domain/entities/avance";
import type { AvanceRepository } from "../../domain/repositories/AvanceRepository";
import { AvanceRemoteDatasource } from "../datasources/AvanceRemoteDatasource";
import { AvanceModel } from "../models/AvanceModel";

export class AvanceRepositoryImpl implements AvanceRepository {
  constructor(private readonly datasource: AvanceRemoteDatasource) {}

  createAvance(avance: Avance): Promise<RegistroAvance> {
    return this.datasource.createAvance(AvanceModel.fromEntity(avance));
  }

  getAvanceById(idAvance: number): Promise<RegistroAvance | null> {
    return this.datasource.getAvanceById(idAvance);
  }

  getAvancesByEtapa(idEtapa: number): Promise<RegistroAvance[]> {
    return this.datasource.getAvancesByEtapa(idEtapa);
  }

  getAvancesByProject(idProyecto: number): Promise<RegistroAvance[]> {
    return this.datasource.getAvancesByProject(idProyecto);
  }

  getPorcentajeByEtapa(idEtapa: number): Promise<number> {
    return this.datasource.getPorcentajeByEtapa(idEtapa);
  }
}
