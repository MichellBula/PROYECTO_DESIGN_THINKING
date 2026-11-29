import type { Comentario, RegistroComentario } from "../../domain/entities/comentario";
import type { ComentarioRepository } from "../../domain/repositories/ComentarioRepository";
import type { ComentarioRemoteDatasource } from "../datasources/ComentarioRemoteDatasource";
import { ComentarioModel } from "../models/ComentarioModel";

export class ComentarioRepositoryImpl implements ComentarioRepository {
  constructor(private readonly datasource: ComentarioRemoteDatasource) {}

  createComentario(comentario: Comentario): Promise<RegistroComentario> {
    const model = ComentarioModel.fromEntity(comentario);
    return this.datasource.createComentario(model);
  }

  getComentariosByPublicacion(idPublicacion: number): Promise<RegistroComentario[]> {
    return this.datasource.getComentariosByPublicacion(idPublicacion);
  }

  getComentarioById(idComentario: number): Promise<RegistroComentario | null> {
    return this.datasource.getComentarioById(idComentario);
  }
}
