import type { BoardElement } from '../../domain/entities/BoardElement';
import type { BoardRepository } from '../../domain/repositories/BoardRepository';

import {
    readBoard,
    removeBoard,
    writeBoard,
} from '../datasources/BoardLocalDataSource';

export class BoardRepositoryImpl implements BoardRepository {
  readBoard(
    projectId: string,
    roomId: string
  ): Promise<BoardElement[]> {
    return readBoard(projectId, roomId);
  }

  writeBoard(
    projectId: string,
    roomId: string,
    elements: BoardElement[]
  ): Promise<void> {
    return writeBoard(projectId, roomId, elements);
  }

  removeBoard(
    projectId: string,
    roomId: string
  ): Promise<void> {
    return removeBoard(projectId, roomId);
  }
}