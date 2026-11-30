import type { RegistroComentario } from "../entities/Comentario";
import type { ComentarioRepository } from "../repositories/ComentarioRepository";

export class GetComentarioById {
  constructor(private readonly repository: ComentarioRepository) {}

  execute(idComentario: number): Promise<RegistroComentario | null> {
    return this.repository.getComentarioById(idComentario);
  }
}
