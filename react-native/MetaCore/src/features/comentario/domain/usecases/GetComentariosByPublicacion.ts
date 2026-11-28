import type { RegistroComentario } from "../entities/Comentario";
import type { ComentarioRepository } from "../repositories/ComentarioRepository";

export class GetComentariosByPublicacion {
  constructor(private readonly repository: ComentarioRepository) {}

  execute(idPublicacion: number): Promise<RegistroComentario[]> {
    return this.repository.getComentariosByPublicacion(idPublicacion);
  }
}
