import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  child,
  get,
  onValue,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import {Youtube} from 'lucide-react';
import {auth, db, googleProvider} from './services/firebase';
import {
  INITIAL_SONGS,
  PostItem,
  SongItem,
  calculateGrowth,
  computeTotalPostLikes,
  getAdminRole,
  getFallbackAvatar,
  mergeSongsWithDefaults,
  sortPostsNewestFirst,
  sortSongsByOrder,
} from './utils/musicLogic';
import {AdminPanel} from './components/AdminPanel';
import {MusicGallery} from './components/MusicGallery';
import {NewsFeed} from './components/NewsFeed';
import {
  AndroidInstallModal,
  OfflineIndicator,
  PWAInstallButton,
} from './components/AndroidInstallModal';
import {MobileBottomNav, NavSection} from './components/MobileBottomNav';
import {
  AppDialogs,
  ConfirmState,
  NumberPromptState,
  ToastMessage,
} from './components/AppDialogs';

const SONGS_STORAGE_KEY = 'ntsm_cached_songs_v1';
const POSTS_STORAGE_KEY = 'ntsm_cached_posts_v1';

function readCachedJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [serverTimeOffset, setServerTimeOffset] = useState(0);

  // Cached initial state so Android offline startup renders immediately
  const deletedDefaultsRef = useRef<Set<string>>(new Set());
  const [songsMap, setSongsMap] = useState<Record<string, SongItem>>(() =>
    mergeSongsWithDefaults(readCachedJson(SONGS_STORAGE_KEY, null))
  );
  const [activeSongId, setActiveSongId] = useState<string>('fj0zgARAJ2E');
  const [autoplayVideo, setAutoplayVideo] = useState<boolean>(false);

  // Live song stats & animation state
  const [rawSongBaseViews, setRawSongBaseViews] = useState<number>(
    INITIAL_SONGS.fj0zgARAJ2E.baseViews || 15420
  );
  const [rawSongBaseLikes, setRawSongBaseLikes] = useState<number>(
    INITIAL_SONGS.fj0zgARAJ2E.baseLikes || 1250
  );
  const initialGrowth = calculateGrowth(Date.now(), 0);
  const [displayViews, setDisplayViews] = useState<number>(
    (INITIAL_SONGS.fj0zgARAJ2E.baseViews || 15420) + initialGrowth.views
  );
  const [displayLikes, setDisplayLikes] = useState<number>(
    (INITIAL_SONGS.fj0zgARAJ2E.baseLikes || 1250) + initialGrowth.likes
  );
  const shouldAnimateStatsRef = useRef<boolean>(false);
  const animFrameRef = useRef<number | null>(null);
  const latestViewsRef = useRef<number>(displayViews);
  const latestLikesRef = useRef<number>(displayLikes);

  // Like & Subscribe state
  const [isLiked, setIsLiked] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [channelSubs, setChannelSubs] = useState<number>(1520);

  // News feed state
  const [postsMap, setPostsMap] = useState<
    Record<string, Omit<PostItem, 'id'>>
  >(() => readCachedJson(POSTS_STORAGE_KEY, {}));
  const [postsLoaded, setPostsLoaded] = useState<boolean>(
    () => Object.keys(readCachedJson(POSTS_STORAGE_KEY, {})).length > 0
  );

  // Navigation & modals
  const [activeSection, setActiveSection] = useState<NavSection>('bio');
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [promptState, setPromptState] = useState<NumberPromptState | null>(
    null
  );

  const notify = useCallback(
    (type: 'success' | 'error' | 'info', text: string) => {
      setToast({id: Date.now(), type, text});
    },
    []
  );

  const {isAdmin, isSuperAdmin} = useMemo(
    () => getAdminRole(currentUser?.email),
    [currentUser?.email]
  );

  const sortedSongs = useMemo(() => sortSongsByOrder(songsMap), [songsMap]);
  const sortedPosts = useMemo(() => sortPostsNewestFirst(postsMap), [postsMap]);

  // 1. Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setCurrentUser(firebaseUser || null);
    });
    return () => unsub();
  }, []);

  // 2. Server time offset listener
  useEffect(() => {
    const offsetRef = ref(db, '.info/serverTimeOffset');
    const unsub = onValue(offsetRef, (snap) => {
      setServerTimeOffset(snap.val() || 0);
    });
    return () => unsub();
  }, []);

  // 3. Initial data migration + playlist + subscribers + posts listeners
  useEffect(() => {
    const migrateData = async () => {
      const dbRef = ref(db);
      try {
        const snapshot = await get(child(dbRef, 'songs'));
        if (!snapshot.exists()) {
          for (const [id, data] of Object.entries(INITIAL_SONGS)) {
            await set(ref(db, `songs/${id}`), {
              title: data.title,
              meta: data.meta,
              date: data.date,
              views: data.baseViews,
              likes: data.baseLikes,
              order: data.order,
            });
          }
        } else {
          const existing = snapshot.val();
          for (const [id, data] of Object.entries(INITIAL_SONGS)) {
            if (!existing[id] || !existing[id].title) {
              await update(ref(db, `songs/${id}`), {
                title: data.title,
                meta: data.meta,
                date: data.date,
                order: data.order,
              });
            }
          }
        }

        const subSnap = await get(child(dbRef, 'channel/subscribers'));
        if (!subSnap.exists()) {
          await set(ref(db, 'channel/subscribers'), 1520);
        }

        const postsRef = ref(db, 'posts');
        const postSnap = await get(postsRef);
        if (!postSnap.exists()) {
          await set(ref(db, 'posts/post_sample_1'), {
            title: 'Biển Chiều Mưa & Ký ức Đà Nẵng trong từng nốt nhạc',
            content:
              'Có những buổi chiều tan ca rời chiếc áo blouse trắng, đứng lặng nhìn sóng biển Đà Nẵng dưới cơn mưa lất phất, giai điệu lại tự nhiên tìm về.\n\nCảm ơn quý khán giả đã luôn lắng nghe và đồng hành cùng những sáng tác mộc mạc của Nguyễn Tấn Sao Mai. Mọi người có thể bấm nghe nhạc phía trên rồi cuộn xuống đây đọc bài — khung nhạc sẽ tự thu nhỏ ở góc màn hình để vừa đọc vừa thưởng thức nhé!',
            image: 'https://i.ytimg.com/vi/fj0zgARAJ2E/maxresdefault.jpg',
            createdAt: Date.now(),
            dateStr: new Date().toLocaleDateString('vi-VN'),
            baseLikes: 86,
          });
          await set(ref(db, 'posts/post_sample_2'), {
            title: 'Góc giao lưu cùng khán giả yêu nhạc',
            content:
              'Bạn yêu thích ca khúc nào nhất trong tuyển tập của Nhạc sĩ Nguyễn Tấn Sao Mai? Hãy đăng nhập Google và để lại bình luận phía dưới để cùng trò chuyện nhé!',
            image: '',
            createdAt: Date.now() - 60000,
            dateStr: new Date().toLocaleDateString('vi-VN'),
            baseLikes: 54,
          });
        }
      } catch (error) {
        console.error('Lỗi đồng bộ:', error);
      }
    };

    migrateData();

    const songsRef = ref(db, 'songs');
    const unsubSongs = onValue(songsRef, (snapshot) => {
      const data = snapshot.val() || {};
      const merged = mergeSongsWithDefaults(data, deletedDefaultsRef.current);
      setSongsMap(merged);
      try {
        localStorage.setItem(SONGS_STORAGE_KEY, JSON.stringify(data));
      } catch {
        // Ignore quota errors
      }
    });

    const subRef = ref(db, 'channel/subscribers');
    const unsubSubs = onValue(subRef, (snap) => {
      const count = snap.val() !== null ? snap.val() : 1520;
      setChannelSubs(count);
    });

    const postsRef = ref(db, 'posts');
    const unsubPosts = onValue(postsRef, (snapshot) => {
      const val = snapshot.val() || {};
      setPostsLoaded(true);
      setPostsMap(val);
      try {
        localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(val));
      } catch {
        // Ignore quota errors
      }
    });

    // Increment initial view on startup like original code
    const initialViewsRef = ref(db, 'songs/fj0zgARAJ2E/views');
    runTransaction(initialViewsRef, (v) => (v || 0) + 1).catch(() => {});

    return () => {
      unsubSongs();
      unsubSubs();
      unsubPosts();
    };
  }, []);

  // 4. Listen to active song views/likes
  useEffect(() => {
    const songRef = ref(db, `songs/${activeSongId}`);
    const unsub = onValue(songRef, (snapshot) => {
      const data = snapshot.val();
      const fallback = INITIAL_SONGS[activeSongId];
      if (data) {
        setRawSongBaseViews(
          data.views !== undefined ? data.views : fallback?.baseViews || 0
        );
        setRawSongBaseLikes(
          data.likes !== undefined ? data.likes : fallback?.baseLikes || 0
        );
      } else if (fallback) {
        setRawSongBaseViews(fallback.baseViews || 0);
        setRawSongBaseLikes(fallback.baseLikes || 0);
      } else {
        setRawSongBaseViews(0);
        setRawSongBaseLikes(0);
      }
    });
    return () => unsub();
  }, [activeSongId]);

  // 5. Update and animate active song views & likes every second
  useEffect(() => {
    const applyCounters = () => {
      const growth = calculateGrowth(Date.now(), serverTimeOffset);
      const totalViews = Math.max(0, rawSongBaseViews + growth.views);
      const totalLikes = Math.max(0, rawSongBaseLikes + growth.likes);

      if (shouldAnimateStatsRef.current) {
        shouldAnimateStatsRef.current = false;
        if (animFrameRef.current) {
          cancelAnimationFrame(animFrameRef.current);
        }
        const startViews = latestViewsRef.current;
        const startLikes = latestLikesRef.current;
        const duration = 600;
        let startTs: number | null = null;
        const step = (ts: number) => {
          if (startTs === null) startTs = ts;
          const progress = Math.min((ts - startTs) / duration, 1);
          const nextV = Math.floor(
            startViews + progress * (totalViews - startViews)
          );
          const nextL = Math.floor(
            startLikes + progress * (totalLikes - startLikes)
          );
          latestViewsRef.current = nextV;
          latestLikesRef.current = nextL;
          setDisplayViews(nextV);
          setDisplayLikes(nextL);
          if (progress < 1) {
            animFrameRef.current = requestAnimationFrame(step);
          }
        };
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        latestViewsRef.current = totalViews;
        latestLikesRef.current = totalLikes;
        setDisplayViews(totalViews);
        setDisplayLikes(totalLikes);
      }
    };

    applyCounters();
    const interval = setInterval(applyCounters, 1000);
    return () => {
      clearInterval(interval);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [rawSongBaseViews, rawSongBaseLikes, serverTimeOffset]);

  // 6. Check user like & subscription status
  useEffect(() => {
    const checkStatuses = async () => {
      if (!currentUser) {
        setIsLiked(false);
        setIsSubscribed(false);
        return;
      }
      try {
        const [likeSnap, subSnap] = await Promise.all([
          get(ref(db, `user_likes/${currentUser.uid}/${activeSongId}`)),
          get(ref(db, `user_subscriptions/${currentUser.uid}`)),
        ]);
        setIsLiked(likeSnap.exists() && likeSnap.val() === true);
        setIsSubscribed(subSnap.exists() && subSnap.val() === true);
      } catch {
        // Offline safe
      }
    };
    checkStatuses();
  }, [currentUser, activeSongId]);

  // Auth handlers
  const handleLogin = useCallback(async () => {
    if (window.location.protocol === 'file:') {
      notify(
        'error',
        'Google không cho phép đăng nhập thật khi mở trực tiếp file .html trên máy! Hãy mở qua tên miền online.'
      );
      return;
    }
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result?.user) {
        setCurrentUser(result.user);
      }
    } catch (error: unknown) {
      const err = error as {code?: string; message?: string};
      if (err.code === 'auth/popup-closed-by-user') return;
      if (err.code === 'auth/unauthorized-domain') {
        notify(
          'error',
          `Tên miền web này (${window.location.hostname}) chưa được thêm vào Firebase!\nVào Firebase Console -> Xác thực -> Cài đặt -> Các miền được ủy quyền.`
        );
      } else if (err.code === 'auth/operation-not-allowed') {
        notify(
          'error',
          'Bạn chưa bật đăng nhập Google trong Firebase Console -> Xác thực -> Phương thức kết nối.'
        );
      } else if (err.code === 'auth/popup-blocked') {
        notify(
          'error',
          'Trình duyệt đang chặn cửa sổ bật lên (Popup). Hãy cho phép mở Popup rồi bấm lại nhé!'
        );
      } else {
        notify(
          'error',
          `Không thể đăng nhập Google: ${err.message || 'Lỗi không xác định'}`
        );
      }
    }
  }, [notify]);

  const handleLogout = useCallback(async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.error('Lỗi đăng xuất:', e);
    }
    setCurrentUser(null);
  }, []);

  // Music Gallery handlers
  const handleSelectSong = useCallback((songId: string) => {
    setActiveSongId(songId);
    setAutoplayVideo(true);
    shouldAnimateStatsRef.current = true;
    const viewsRef = ref(db, `songs/${songId}/views`);
    runTransaction(viewsRef, (v) => (v || 0) + 1).catch(() => {});
  }, []);

  const handleToggleLike = useCallback(async () => {
    if (!currentUser) {
      handleLogin();
      return;
    }
    const userLikeRef = ref(db, `user_likes/${currentUser.uid}/${activeSongId}`);
    const likesRef = ref(db, `songs/${activeSongId}/likes`);
    const snap = await get(userLikeRef);
    const alreadyLiked = snap.exists() && snap.val() === true;

    if (alreadyLiked) {
      await set(userLikeRef, null);
      runTransaction(likesRef, (v) => (v || 0) - 1);
      setIsLiked(false);
    } else {
      await set(userLikeRef, true);
      runTransaction(likesRef, (v) => (v || 0) + 1);
      setIsLiked(true);
    }
  }, [currentUser, activeSongId, handleLogin]);

  const handleToggleSubscribe = useCallback(async () => {
    if (!currentUser) {
      handleLogin();
      return;
    }
    const userSubRef = ref(db, `user_subscriptions/${currentUser.uid}`);
    const channelSubRef = ref(db, 'channel/subscribers');
    const snap = await get(userSubRef);
    const alreadySubbed = snap.exists() && snap.val() === true;

    if (alreadySubbed) {
      await set(userSubRef, null);
      runTransaction(channelSubRef, (c) => Math.max(0, (c || 1520) - 1));
      setIsSubscribed(false);
    } else {
      await set(userSubRef, true);
      runTransaction(channelSubRef, (c) => (c || 1520) + 1);
      setIsSubscribed(true);
    }
  }, [currentUser, handleLogin]);

  // Admin handlers
  const handleAddVideo = useCallback(
    async (payload: {
      videoId: string;
      title: string;
      meta: string;
      date: string;
      desiredViews: number;
      desiredLikes: number;
    }) => {
      if (!isAdmin) {
        notify('error', 'Chỉ Admin mới có quyền này!');
        return;
      }
      const growth = calculateGrowth(Date.now(), serverTimeOffset);
      const nextOrder = Object.keys(songsMap).length + 1;

      await set(ref(db, `songs/${payload.videoId}`), {
        title: payload.title,
        meta: payload.meta,
        date: payload.date,
        views: payload.desiredViews - growth.views,
        likes: payload.desiredLikes - growth.likes,
        order: nextOrder,
      });

      notify('success', `Đã đăng bài hát "${payload.title}" thành công!`);
      handleSelectSong(payload.videoId);
    },
    [isAdmin, serverTimeOffset, songsMap, notify, handleSelectSong]
  );

  const handleUpdateSongStats = useCallback(
    async (
      videoId: string,
      desiredTotalViews: number,
      desiredTotalLikes: number
    ) => {
      if (!isSuperAdmin) {
        notify(
          'error',
          'Chỉ tài khoản Admin chính mới có quyền chỉnh sửa số liệu!'
        );
        return;
      }
      const growth = calculateGrowth(Date.now(), serverTimeOffset);
      await update(ref(db, `songs/${videoId}`), {
        views: desiredTotalViews - growth.views,
        likes: desiredTotalLikes - growth.likes,
      });
      notify('success', 'Đã cập nhật lượt Xem và lượt Like thành công!');
    },
    [isSuperAdmin, serverTimeOffset, notify]
  );

  const handleDeleteVideo = useCallback(
    (videoId: string, title: string) => {
      if (!isSuperAdmin) {
        notify('error', 'Chỉ tài khoản Admin chính mới có quyền này!');
        return;
      }
      setConfirmState({
        title: 'Xóa bài hát',
        message: `Bạn có chắc chắn muốn xóa bài "${title}" khỏi danh sách?`,
        confirmLabel: 'Xóa bài hát',
        danger: true,
        onConfirm: async () => {
          deletedDefaultsRef.current.add(videoId);
          await remove(ref(db, `songs/${videoId}`));
          notify('success', 'Đã xóa bài hát!');
        },
      });
    },
    [isSuperAdmin, notify]
  );

  const handleUpdateSubs = useCallback(
    async (newSubs: number) => {
      if (!isSuperAdmin) {
        notify(
          'error',
          'Chỉ tài khoản Admin chính mới có quyền chỉnh sửa số liệu!'
        );
        return;
      }
      await set(ref(db, 'channel/subscribers'), newSubs);
      notify('success', 'Đã cập nhật số người đăng ký kênh!');
    },
    [isSuperAdmin, notify]
  );

  const handlePublishPost = useCallback(
    async (payload: {title: string; content: string; image: string}) => {
      if (!isAdmin) {
        notify('error', 'Chỉ Admin mới có quyền đăng bài!');
        return;
      }
      const now = Date.now();
      const dateStr = new Date(now).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      await set(ref(db, `posts/post_${now}`), {
        title: payload.title,
        content: payload.content,
        image: payload.image || '',
        createdAt: now,
        dateStr,
        baseLikes: 0,
      });
      notify('success', 'Đã đăng bài báo lên Bảng tin thành công!');
      document
        .getElementById('news-feed')
        ?.scrollIntoView({behavior: 'smooth'});
    },
    [isAdmin, notify]
  );

  // News Feed handlers
  const handleTogglePostLike = useCallback(
    async (postId: string) => {
      if (!currentUser) {
        handleLogin();
        return;
      }
      const likeRef = ref(db, `posts/${postId}/likes/${currentUser.uid}`);
      const snap = await get(likeRef);
      await set(likeRef, snap.exists() && snap.val() === true ? null : true);
    },
    [currentUser, handleLogin]
  );

  const handleAddComment = useCallback(
    async (postId: string, text: string) => {
      if (!currentUser) {
        handleLogin();
        return;
      }
      if (!text) return;
      const now = Date.now();
      const dateStr = new Date(now).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      await set(ref(db, `posts/${postId}/comments/cmt_${now}`), {
        uid: currentUser.uid,
        name: currentUser.displayName || currentUser.email || 'Khán giả',
        photo:
          currentUser.photoURL ||
          getFallbackAvatar(currentUser.email || 'Guest'),
        isAdmin,
        text,
        createdAt: now,
        dateStr,
      });
    },
    [currentUser, isAdmin, handleLogin]
  );

  const handleDeletePost = useCallback(
    (postId: string) => {
      if (!isAdmin) {
        notify('error', 'Chỉ Admin mới có quyền xóa bài viết!');
        return;
      }
      setConfirmState({
        title: 'Xóa bài viết',
        message: 'Bạn có chắc muốn xóa bài viết này không?',
        confirmLabel: 'Xóa bài',
        danger: true,
        onConfirm: async () => {
          await remove(ref(db, `posts/${postId}`));
          notify('success', 'Đã xóa bài viết.');
        },
      });
    },
    [isAdmin, notify]
  );

  const handleEditPostLikes = useCallback(
    (postId: string) => {
      if (!isSuperAdmin) {
        notify(
          'error',
          'Chỉ tài khoản Admin (Khuedang0711@gmail.com) mới có quyền sửa lượt Thích!'
        );
        return;
      }
      const post = postsMap[postId];
      if (!post) return;
      const realLikesCount = Object.keys(post.likes || {}).length;
      const currentTotal = computeTotalPostLikes(post);

      setPromptState({
        title: 'Chỉnh sửa lượt Thích',
        label: 'Nhập tổng số lượt Thích (Like) muốn hiển thị cho bài viết này:',
        initialValue: currentTotal,
        onSubmit: async (desiredTotal) => {
          await update(ref(db, `posts/${postId}`), {
            baseLikes: desiredTotal - realLikesCount,
          });
          notify('success', 'Đã cập nhật lượt thích bài viết.');
        },
      });
    },
    [isSuperAdmin, postsMap, notify]
  );

  const handleDeleteComment = useCallback(
    (postId: string, commentId: string) => {
      if (!currentUser) return;
      setConfirmState({
        title: 'Xóa bình luận',
        message: 'Xóa bình luận này?',
        confirmLabel: 'Xóa',
        danger: true,
        onConfirm: async () => {
          await remove(ref(db, `posts/${postId}/comments/${commentId}`));
        },
      });
    },
    [currentUser]
  );

  // Mobile bottom navigation scroll handler
  const handleMobileNavigate = useCallback((section: NavSection) => {
    setActiveSection(section);
    const idMap: Record<NavSection, string> = {
      bio: 'bio-section',
      music: 'music-gallery',
      news: 'news-feed',
      admin: 'adminPanel',
    };
    const target = document.getElementById(idMap[section]);
    target?.scrollIntoView({behavior: 'smooth', block: 'start'});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-[#555] pb-[68px] md:pb-0">
      {/* HERO HEADER (Exact preservation of original branding + Android App Install CTA) */}
      <header className="hero-header-bg relative text-white px-4 md:px-5 pt-6 pb-14 md:pt-28 md:pb-28 text-center pt-safe">
        <div className="max-w-[1200px] mx-auto flex flex-wrap items-center justify-center md:justify-end gap-2.5 md:gap-3 mb-7 md:mb-0 md:absolute md:top-5 md:right-7 z-20">
          <PWAInstallButton onOpenModal={() => setInstallModalOpen(true)} />

          {currentUser ? (
            <div className="flex items-center flex-wrap justify-center gap-2.5 bg-black/60 px-4 py-1.5 rounded-full text-white border border-[#c5a059]">
              <img
                src={
                  currentUser.photoURL ||
                  getFallbackAvatar(currentUser.email || 'User')
                }
                alt="Avatar"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover"
              />
              <span className="text-sm font-medium max-w-[180px] truncate">
                {currentUser.displayName || currentUser.email}
              </span>
              {isAdmin && (
                <span className="bg-[#e74c3c] text-white px-2 py-0.5 rounded-full text-xs font-bold">
                  ADMIN
                </span>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="text-[#ff7675] hover:underline font-bold text-sm ml-1 cursor-pointer"
              >
                Đăng xuất
              </button>
            </div>
          ) : (
            <button
              type="button"
              id="loginBtn"
              onClick={handleLogin}
              className="min-h-[40px] bg-white text-[#1a252f] hover:bg-[#c5a059] hover:text-white px-3.5 md:px-5 py-2 rounded-full font-bold text-xs md:text-sm flex items-center gap-2 shadow-[0_4px_15px_rgba(0,0,0,0.3)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <svg
                className="w-4 h-4 shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fill="#DB4437"
                  d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.71 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.44l2.53-2.44C16.78 4.1 14.69 3.2 12.17 3.2 7.12 3.2 3.02 7.3 3.02 12.5s4.1 9.3 9.15 9.3c5.28 0 8.79-3.71 8.79-8.94 0-.6-.06-1.06-.15-1.76z"
                />
              </svg>
              <span>Đăng nhập Google</span>
            </button>
          )}
        </div>

        <h1 className="text-white text-[2.6rem] md:text-[4rem] font-bold mb-4 drop-shadow-[3px_3px_6px_rgba(0,0,0,0.6)] leading-tight text-balance">
          Nguyễn Tấn Sao Mai
        </h1>
        <div className="inline-block text-lg md:text-[1.6rem] text-[#c5a059] italic font-normal bg-black/25 px-5 py-1.5 rounded-full drop-shadow-[2px_2px_4px_rgba(0,0,0,0.6)]">
          Người Dược sĩ mang tâm hồn Thi sĩ
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-[1200px] w-full mx-auto px-4 md:px-5 py-10 md:py-12 flex-1">
        {/* BẢNG QUẢN TRỊ ADMIN */}
        {isAdmin && currentUser && (
          <AdminPanel
            userEmail={currentUser.email || ''}
            isSuperAdmin={isSuperAdmin}
            songs={sortedSongs}
            activeSongId={activeSongId}
            serverTimeOffset={serverTimeOffset}
            channelSubs={channelSubs}
            onAddVideo={handleAddVideo}
            onUpdateSongStats={handleUpdateSongStats}
            onDeleteVideo={handleDeleteVideo}
            onUpdateSubs={handleUpdateSubs}
            onPublishPost={handlePublishPost}
            onNotify={notify}
          />
        )}

        {/* BIO SECTION (Exact original text preserved verbatim) */}
        <section
          id="bio-section"
          className="bg-white p-6 md:p-12 rounded-xl shadow-[0_15px_40px_rgba(0,0,0,0.08)] mb-14 border-l-[6px] border-[#c5a059] scroll-mt-6"
        >
          <h2 className="text-2xl md:text-[2.2rem] font-bold text-[#1a252f] mb-6 border-b-2 border-[#eee] pb-3.5 inline-block">
            Hành trình giữa Y Dược và Âm Nhạc
          </h2>
          <div className="space-y-6 text-justify text-base md:text-[1.1rem] text-[#555]">
            <p>
              Ở Đà Nẵng,{' '}
              <span className="text-[#1a252f] font-bold border-b-2 border-[#c5a059]">
                Nguyễn Tấn Sao Mai
              </span>{' '}
              là một trường hợp nghệ thuật đầy thú vị. Ông mang trong mình hai
              con người tưởng chừng đối lập: một Dược sĩ tỉ mỉ, khoa học với
              chiếc áo blouse trắng ban ngày, và một người nghệ sĩ đa sầu, lãng
              mạn khi đêm về bên cây đàn guitar. Sự giao thoa này đã tạo nên một
              chất nhạc rất riêng – vừa chân thực, mộc mạc lại vừa sâu lắng,
              tinh tế.
            </p>
            <p>
              Âm nhạc đối với Dược sĩ Sao Mai không phải là sự nghiệp để mưu cầu
              danh tiếng, mà là &ldquo;thánh đường&rdquo; để ông giãi bày tâm sự
              và cân bằng lại những áp lực của công việc chuyên môn. Nguồn cảm
              hứng bất tận trong các sáng tác của ông chính là tình yêu nồng nàn
              dành cho mảnh đất và con người{' '}
              <span className="text-[#1a252f] font-bold border-b-2 border-[#c5a059]">
                Đà Nẵng
              </span>
              . Những dòng sông Hàn thơ mộng, những chiều biển vắng hay những ký
              ức thanh xuân dưới mái trường Dược khoa đều trở thành những nốt
              nhạc đầy hoài niệm.
            </p>
            <p>
              Khán giả yêu mến Nguyễn Tấn Sao Mai qua những bản tình ca đẹp như
              thơ:{' '}
              <i>
                &ldquo;Biển Chiều Mưa&rdquo;, &ldquo;Sông Hàn Mùa Thu
                Sang&rdquo;, &ldquo;Nốt Trầm Mùa Hạ&rdquo;
              </i>
              ... Ông được ví như một &ldquo;người chép sử&rdquo; thầm lặng của
              cảm xúc, dùng giai điệu để lưu giữ lại những khoảnh khắc đẹp đẽ
              của cuộc đời.
            </p>
          </div>
        </section>

        {/* MUSIC GALLERY */}
        <MusicGallery
          songs={sortedSongs}
          activeSongId={activeSongId}
          autoplayVideo={autoplayVideo}
          displayViews={displayViews}
          displayLikes={displayLikes}
          isLiked={isLiked}
          isSubscribed={isSubscribed}
          channelSubs={channelSubs}
          onSelectSong={handleSelectSong}
          onToggleLike={handleToggleLike}
          onToggleSubscribe={handleToggleSubscribe}
        />

        {/* NEWS FEED */}
        <NewsFeed
          posts={sortedPosts}
          postsLoaded={postsLoaded}
          currentUser={currentUser}
          isAdmin={isAdmin}
          isSuperAdmin={isSuperAdmin}
          onTogglePostLike={handleTogglePostLike}
          onAddComment={handleAddComment}
          onDeletePost={handleDeletePost}
          onEditPostLikes={handleEditPostLikes}
          onDeleteComment={handleDeleteComment}
        />
      </main>

      {/* FOOTER */}
      <footer className="bg-[#1a252f] text-[#bbb] text-center px-5 py-12 mt-16">
        <p className="text-sm md:text-base">
          &copy; 2025 Nhạc sĩ Nguyễn Tấn Sao Mai. All Rights Reserved.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <a
            href="https://www.youtube.com/@nguyentansaomaimusic"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#c5a059] inline-flex items-center gap-2 text-base border border-[#c5a059] px-6 py-2.5 rounded-full hover:bg-[#c5a059] hover:text-[#1a252f] transition-colors font-medium"
          >
            <Youtube className="w-5 h-5" />
            <span>Đăng ký kênh YouTube</span>
          </a>
        </div>
      </footer>

      {/* ANDROID APP SHELL COMPONENTS */}
      <MobileBottomNav
        activeSection={activeSection}
        isAdmin={isAdmin}
        onNavigate={handleMobileNavigate}
        onOpenInstall={() => setInstallModalOpen(true)}
      />

      <AndroidInstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
      />

      <OfflineIndicator />

      <AppDialogs
        toast={toast}
        onDismissToast={() => setToast(null)}
        confirmState={confirmState}
        onCloseConfirm={() => setConfirmState(null)}
        promptState={promptState}
        onClosePrompt={() => setPromptState(null)}
      />
    </div>
  );
}
