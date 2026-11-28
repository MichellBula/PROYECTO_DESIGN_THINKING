export const BOARD_WIDTH = 1600;
export const BOARD_HEIGHT = 1200;
export const MAX_ELEMENTS = 400;
export const MAX_POINTS_PER_STROKE = 1800;
export const MAX_TOTAL_POINTS = 18000;
export const MAX_HISTORY = 50;

export type Point = {
  x: number;
  y: number;
};

export type Brush = 'pen' | 'marker' | 'highlighter';

export type ShapeKind =
  | 'rectangle'
  | 'ellipse'
  | 'triangle'
  | 'line'
  | 'arrow'
  | 'curve'
  | 'star';

export type BoardTool =
  | 'select'
  | 'hand'
  | Brush
  | ShapeKind
  | 'text'
  | 'eraser';

export type Transform = {
  rotation?: number;
  scale?: number;
};

export type BoardElement =
  | ({
      id: string;
      type: 'stroke';
      brush: Brush;
      points: Point[];
      color: string;
      size: number;
      opacity: number;
    } & Transform)
  | ({
      id: string;
      type: 'shape';
      shape: ShapeKind;
      start: Point;
      end: Point;
      color: string;
      size: number;
      opacity: number;
    } & Transform)
  | ({
      id: string;
      type: 'text';
      position: Point;
      text: string;
      color: string;
      fontSize: number;
      opacity: number;
    } & Transform);

export type Viewport = {
  x: number;
  y: number;
  zoom: number;
};

export type Bounds = {
  x: number;
  y: number;
  width: number;
  height: number;
};