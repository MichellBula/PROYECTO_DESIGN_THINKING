import type { BoardElement } from '../entities/BoardElement';

export interface BoardRepository {
  readBoard(
    projectId: string,
    roomId: string
  ): Promise<BoardElement[]>;

  writeBoard(
    projectId: string,
    roomId: string,
    elements: BoardElement[]
  ): Promise<void>;

  removeBoard(
    projectId: string,
    roomId: string
  ): Promise<void>;
}