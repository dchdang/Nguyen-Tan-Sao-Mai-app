export interface SongItem {
  id: string;
  title: string;
  meta: string;
  date: string;
  baseViews?: number;
  baseLikes?: number;
  views?: number;
  likes?: number;
  order: number;
}

export interface CommentItem {
  id: string;
  uid: string;
  name: string;
  photo: string;
  isAdmin?: boolean;
  text: string;
  createdAt: number;
  dateStr?: string;
}

export interface PostItem {
  id: string;
  title?: string;
  content?: string;
  image?: string;
  createdAt: number;
  dateStr?: string;
  baseLikes?: number;
  likes?: Record<string, boolean>;
  comments?: Record<string, Omit<CommentItem, 'id'>>;
}

export interface AdminRole {
  isAdmin: boolean;
  isSuperAdmin: boolean;
}

export const SUPER_ADMIN_EMAIL = 'khuedang0711@gmail.com';
export const SUB_ADMIN_EMAILS = ['dshaiytedn@gmail.com'];

export const INITIAL_SONGS: Record<string, Omit<SongItem, 'id'>> = {
  fj0zgARAJ2E: {
    title: 'Biển Chiều Mưa',
    meta: 'Nguyễn Tấn Sao Mai',
    baseViews: 15420,
    baseLikes: 1250,
    date: '19/11/2023',
    order: 1,
  },
  '4FbCZJRVhjQ': {
    title: 'Sông Hàn Mùa Thu Sang',
    meta: 'Hòa âm: AI',
    baseViews: 8300,
    baseLikes: 850,
    date: '12/11/2025',
    order: 2,
  },
  'T8-apPoGQHc': {
    title: 'Vẫn Là Em',
    meta: 'Trữ tình',
    baseViews: 5100,
    baseLikes: 420,
    date: '31/12/2023',
    order: 3,
  },
  '67UpU5Rc6Ls': {
    title: 'Ngày Bình Yên',
    meta: 'Nhẹ nhàng',
    baseViews: 3200,
    baseLikes: 310,
    date: '8/12/2023',
    order: 4,
  },
  lVsZLyapTic: {
    title: 'Dược Khoa Chúng Mình',
    meta: 'Kỷ niệm trường Dược',
    baseViews: 12500,
    baseLikes: 950,
    date: '12/10/2024',
    order: 5,
  },
  aNzzM5S4wqo: {
    title: 'Nốt Trầm Mùa Hạ',
    meta: 'Sáng tác tiêu biểu',
    baseViews: 4500,
    baseLikes: 350,
    date: '13/11/2025',
    order: 6,
  },
  x0GkYdRa5E8: {
    title: 'Chiều Cuối Năm',
    meta: 'Nhạc xuân',
    baseViews: 2800,
    baseLikes: 210,
    date: '23/11/2022',
    order: 7,
  },
};

export const START_DATE_MS = new Date('2025-12-03T00:01:00+07:00').getTime();

export function getSeededRandom(seed: number, min: number, max: number): number {
  let t = seed + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const random = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return Math.floor(random * (max - min + 1)) + min;
}

// Incremental cache so repeating calculateGrowth every second on mobile doesn't
// redo hundreds of thousands of iterations while keeping exact integer parity.
let cachedMinutes = 0;
let cachedViews = 0;
let cachedLikes = 0;

export function calculateGrowth(
  nowMs: number = Date.now(),
  serverTimeOffset: number = 0
): {views: number; likes: number} {
  const estimatedServerTime = nowMs + serverTimeOffset;
  if (estimatedServerTime < START_DATE_MS) {
    return {views: 0, likes: 0};
  }

  const diffMs = estimatedServerTime - START_DATE_MS;
  const minutesElapsed = Math.floor(diffMs / 60000);

  if (minutesElapsed === cachedMinutes) {
    return {views: cachedViews, likes: cachedLikes};
  }

  if (minutesElapsed > cachedMinutes) {
    let addedViews = cachedViews;
    let addedLikes = cachedLikes;
    for (let i = cachedMinutes; i < minutesElapsed; i++) {
      addedViews += getSeededRandom(i * 2, 50, 75);
      addedLikes += getSeededRandom(i * 2 + 1, 25, 30);
    }
    cachedMinutes = minutesElapsed;
    cachedViews = addedViews;
    cachedLikes = addedLikes;
    return {views: addedViews, likes: addedLikes};
  }

  let addedViews = 0;
  let addedLikes = 0;
  for (let i = 0; i < minutesElapsed; i++) {
    addedViews += getSeededRandom(i * 2, 50, 75);
    addedLikes += getSeededRandom(i * 2 + 1, 25, 30);
  }
  return {views: addedViews, likes: addedLikes};
}

export function formatNumber(num: number): string {
  return Math.max(0, Math.floor(num))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function extractYouTubeId(input: string): string {
  const trimmed = (input || '').trim();
  const regExp =
    /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = trimmed.match(regExp);
  return match && match[2].length === 11 ? match[2] : trimmed;
}

export function getAdminRole(email?: string | null): AdminRole {
  const emailLower = (email || '').trim().toLowerCase();
  if (!emailLower) {
    return {isAdmin: false, isSuperAdmin: false};
  }
  const isSuperAdmin = emailLower === SUPER_ADMIN_EMAIL;
  const isAdmin = isSuperAdmin || SUB_ADMIN_EMAILS.includes(emailLower);
  return {isAdmin, isSuperAdmin};
}

export function mergeSongsWithDefaults(
  remoteSongs: Record<string, Partial<SongItem>> | null | undefined,
  deletedDefaults: Set<string> = new Set()
): Record<string, SongItem> {
  const data = remoteSongs || {};
  const merged: Record<string, SongItem> = {};

  for (const [id, def] of Object.entries(INITIAL_SONGS)) {
    if (deletedDefaults.has(id)) continue;
    const remote = data[id] || {};
    merged[id] = {
      id,
      title: remote.title || def.title,
      meta: remote.meta || def.meta,
      date: remote.date || def.date,
      baseViews: def.baseViews,
      baseLikes: def.baseLikes,
      views: remote.views !== undefined ? remote.views : def.baseViews,
      likes: remote.likes !== undefined ? remote.likes : def.baseLikes,
      order: remote.order !== undefined ? remote.order : def.order,
    };
  }

  for (const [id, val] of Object.entries(data)) {
    if (!merged[id] && val) {
      merged[id] = {
        id,
        title: val.title || 'Bài hát mới',
        meta: val.meta || 'Nguyễn Tấn Sao Mai',
        date: val.date || '2025',
        views: val.views || 0,
        likes: val.likes || 0,
        order: val.order || 99,
      };
    }
  }

  return merged;
}

export function sortSongsByOrder(songs: Record<string, SongItem>): SongItem[] {
  return Object.values(songs).sort((a, b) => (a.order || 99) - (b.order || 99));
}

export function sortPostsNewestFirst(
  posts: Record<string, Omit<PostItem, 'id'>>
): PostItem[] {
  return Object.entries(posts)
    .map(([id, post]) => ({id, ...post}))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

export function sortCommentsOldestFirst(
  comments: Record<string, Omit<CommentItem, 'id'>> | undefined
): CommentItem[] {
  if (!comments) return [];
  return Object.entries(comments)
    .map(([id, comment]) => ({id, ...comment}))
    .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
}

export function computeTotalPostLikes(post: Pick<PostItem, 'baseLikes' | 'likes'>): number {
  const realLikesCount = Object.keys(post.likes || {}).length;
  return Math.max(0, (post.baseLikes || 0) + realLikesCount);
}

export function getDisplayPostText(
  content: string | undefined,
  isExpanded: boolean,
  maxLength: number = 350
): {text: string; isLong: boolean} {
  const raw = content || '';
  const isLong = raw.length > maxLength;
  const text = isLong && !isExpanded ? `${raw.slice(0, maxLength)}...` : raw;
  return {text, isLong};
}

export function getFallbackAvatar(seed: string, bg: string = 'c5a059'): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(
    seed || 'Guest'
  )}&background=${bg}&color=fff`;
}

export function compressImageToBase64(
  file: File,
  maxWidth: number = 900,
  quality: number = 0.75
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let w = img.width;
        let h = img.height;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Không thể khởi tạo canvas'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = String(e.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
