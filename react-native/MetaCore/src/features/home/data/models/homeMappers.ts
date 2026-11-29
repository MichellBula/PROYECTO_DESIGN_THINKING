import type { HomeEvent, EventKind } from '../../domain/entities/HomeEvent';
import type { HomePost, PostCategory } from '../../domain/entities/HomePost';
import type { PostComment } from '../../domain/entities/PostComment';
import type { HomeFeed } from '../../domain/repositories/HomeRepository';

export type RobleRow = Record<string, unknown>;

export type HomeRawData = {
  userId: number;
  userName: string;
  projects: RobleRow[];
  categories: RobleRow[];
  users: RobleRow[];
  memberships: RobleRow[];
  publications: RobleRow[];
  comments: RobleRow[];
  likes: RobleRow[];
  events: RobleRow[];
};

// Convertir IDs de Roble a números
export function toId(value: unknown): number | null {
  if (
    value === null ||
    value === undefined ||
    String(value).trim() === ''
  ) {
    return null;
  }

  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

// Convertir valores a texto
function asText(value: unknown, fallback = ''): string {
  const text = value == null ? '' : String(value).trim();
  return text || fallback;
}

// Convertir fechas de Roble
function toDate(value: unknown): Date | null {
  if (value == null) return null;

  const date = new Date(value as string | number);

  return Number.isNaN(date.getTime()) ? null : date;
}

// Formatear horas
function formatTime(date: Date): string {
  const hour = date.getHours() % 12 || 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const period = date.getHours() >= 12 ? 'pm' : 'am';

  return `${hour}:${minutes} ${period}`;
}

// Formatear la fecha de un evento
function eventDateLabel(date: Date, today: Date): string {
  const eventDay = Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );

  const currentDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );

  const difference = Math.round(
    (eventDay - currentDay) / 86400000
  );

  const day =
    difference === 0
      ? 'Hoy'
      : difference === 1
        ? 'Mañana'
        : `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;

  return `${day} - ${formatTime(date)}`;
}

// Calcular cuánto tiempo ha pasado desde una publicación
function postTimeLabel(date: Date | null, now: Date): string {
  if (!date) return 'Sin fecha';

  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - date.getTime()) / 60000)
  );

  if (minutes < 1) return 'Ahora';
  if (minutes < 60) return `Hace ${minutes} min`;
  if (minutes < 1440) return `Hace ${Math.floor(minutes / 60)} h`;
  if (minutes < 2880) return 'Ayer';
  if (minutes < 10080) {
    return `Hace ${Math.floor(minutes / 1440)} días`;
  }

  return `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
}

// Identificar el tipo de evento
function eventKind(type: string): EventKind {
  const normalized = type
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('reunion')) return 'reunion';
  if (normalized.includes('avance')) return 'avance';
  if (normalized.includes('entrega')) return 'avance';
  if (normalized.includes('tarea')) return 'tarea';

  return 'evento';
}

// Elegir la categoría visual de una publicación
function postCategory(category: string): PostCategory {
  const normalized = category
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (/juego|gaming/.test(normalized)) return 'videojuegos';
  if (/salud|bienestar/.test(normalized)) return 'bienestar';
  if (/educacion|academico|ensenanza/.test(normalized)) {
    return 'educacion';
  }

  return 'general';
}

// Transformar los registros de Roble para el Home
export function mapHomeFeed(
  raw: HomeRawData,
  now = new Date()
): HomeFeed {

  const projectsById = new Map<number, RobleRow>();
  const categoriesById = new Map<number, string>();
  const usersById = new Map<number, string>();
  const commentsByPost = new Map<number, PostComment[]>();
  const likesByPost = new Map<
    number,
    { count: number; mine: boolean }
  >();

  // PROYECTOS

  for (const project of raw.projects) {
    const id = toId(project.id_proyecto);

    if (id !== null) {
      projectsById.set(id, project);
    }
  }

  // CATEGORÍAS

  for (const category of raw.categories) {
    const id = toId(category.id_categoria);

    if (id !== null) {
      categoriesById.set(
        id,
        asText(category.nombre_categoria, 'General')
      );
    }
  }

  // USUARIOS

  for (const user of raw.users) {
    const id = toId(user.id_usuario);

    if (id !== null) {
      usersById.set(
        id,
        asText(user.nombre_usuario, 'Usuario')
      );
    }
  }

  // COMENTARIOS

  for (const comment of raw.comments) {
    const postId = toId(comment.id_publicacion);
    const id = toId(comment.id_comentario);

    if (postId === null || id === null) continue;

    const current = commentsByPost.get(postId) ?? [];

    current.push({
      id: String(id),
      author:
        usersById.get(toId(comment.id_usuario) ?? -1) ??
        'Usuario',
      text: asText(comment.contenido),
    });

    commentsByPost.set(postId, current);
  }

  // LIKES

  for (const like of raw.likes) {
    const postId = toId(like.id_publicacion);

    if (postId === null) continue;

    const current = likesByPost.get(postId) ?? {
      count: 0,
      mine: false,
    };

    current.count += 1;

    if (toId(like.id_usuario) === raw.userId) {
      current.mine = true;
    }

    likesByPost.set(postId, current);
  }

  // PUBLICACIONES

  const posts: HomePost[] = raw.publications
    .filter(row => toId(row.id_publicacion) !== null)
    .sort(
      (a, b) =>
        (toDate(b.fecha_publicacion)?.getTime() ?? 0) -
        (toDate(a.fecha_publicacion)?.getTime() ?? 0)
    )
    .map(row => {
      const id = toId(row.id_publicacion)!;

      const project = projectsById.get(
        toId(row.id_proyecto) ?? -1
      );

      const projectName = asText(
        project?.nombre,
        'Proyecto'
      );

      const leader =
        usersById.get(toId(project?.id_creador) ?? -1) ??
        'Equipo';

      const categoryLabel =
        categoriesById.get(toId(project?.id_categoria) ?? -1) ??
        'General';

      const likeState = likesByPost.get(id) ?? {
        count: 0,
        mine: false,
      };

      return {
        id: String(id),
        author: projectName,
        authorInfo: `@${leader} - ${projectName}`,
        title: asText(row.titulo, 'Sin título'),
        description: asText(row.contenido),
        timeLabel: postTimeLabel(
          toDate(row.fecha_publicacion),
          now
        ),
        category: postCategory(categoryLabel),
        categoryLabel,
        likes: likeState.count,
        likedByMe: likeState.mine,
        comments: commentsByPost.get(id) ?? [],
      };
    });

  // PROYECTOS DEL USUARIO

  const myProjects = new Set<number>();

  for (const membership of raw.memberships) {
    if (toId(membership.id_usuario) !== raw.userId) {
      continue;
    }

    const projectId = toId(membership.id_proyecto);

    if (projectId !== null) {
      myProjects.add(projectId);
    }
  }

  for (const project of raw.projects) {
    if (toId(project.id_creador) !== raw.userId) {
      continue;
    }

    const projectId = toId(project.id_proyecto);

    if (projectId !== null) {
      myProjects.add(projectId);
    }
  }

  // EVENTOS PRÓXIMOS

  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );

  const events: HomeEvent[] = raw.events
    .filter(row => {
      const date = toDate(row.fecha_inicio);
      const projectId = toId(row.id_proyecto);

      return (
        date !== null &&
        date >= midnight &&
        projectId !== null &&
        myProjects.has(projectId)
      );
    })
    .sort(
      (a, b) =>
        (toDate(a.fecha_inicio)?.getTime() ?? 0) -
        (toDate(b.fecha_inicio)?.getTime() ?? 0)
    )
    .map(row => {
      const date = toDate(row.fecha_inicio)!;

      const typeLabel = asText(
        row.tipo_evento,
        'Evento'
      );

      const project = projectsById.get(
        toId(row.id_proyecto) ?? -1
      );

      return {
        id: asText(row.id_evento ?? row._id),
        title: asText(row.nombre, 'Sin nombre'),
        dateLabel: eventDateLabel(date, now),
        projectName: asText(project?.nombre, 'Proyecto'),
        kind: eventKind(typeLabel),
        typeLabel,
      };
    });

  return {
    userName: raw.userName,
    posts,
    events,
  };
}