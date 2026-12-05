import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowUp,
  Bell,
  Calendar,
  Eye,
  Film,
  ThumbsUp,
  Volume2,
  X,
} from 'lucide-react';
import {SongItem, formatNumber} from '../utils/musicLogic';

interface MusicGalleryProps {
  songs: SongItem[];
  activeSongId: string;
  autoplayVideo: boolean;
  displayViews: number;
  displayLikes: number;
  isLiked: boolean;
  isSubscribed: boolean;
  channelSubs: number;
  onSelectSong: (songId: string) => void;
  onToggleLike: () => void;
  onToggleSubscribe: () => void;
}

export const MusicGallery: React.FC<MusicGalleryProps> = ({
  songs,
  activeSongId,
  autoplayVideo,
  displayViews,
  displayLikes,
  isLiked,
  isSubscribed,
  channelSubs,
  onSelectSong,
  onToggleLike,
  onToggleSubscribe,
}) => {
  const placeholderRef = useRef<HTMLDivElement | null>(null);
  const [isFloating, setIsFloating] = useState(false);
  const miniDismissedRef = useRef(false);

  const activeSong =
    songs.find((s) => s.id === activeSongId) ||
    songs[0] || {
      id: activeSongId,
      title: 'Biển Chiều Mưa',
      meta: 'Nguyễn Tấn Sao Mai',
      date: '19/11/2023',
      order: 1,
    };

  useEffect(() => {
    const checkFloatState = () => {
      const el = placeholderRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < 40) {
        if (!miniDismissedRef.current) {
          setIsFloating(true);
        }
      } else {
        setIsFloating(false);
        miniDismissedRef.current = false;
      }
    };

    window.addEventListener('scroll', checkFloatState, {passive: true});
    return () => window.removeEventListener('scroll', checkFloatState);
  }, []);

  const handleCloseMini = () => {
    miniDismissedRef.current = true;
    setIsFloating(false);
  };

  const handleBackToVideo = () => {
    miniDismissedRef.current = false;
    placeholderRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  };

  const handleSongClick = (songId: string) => {
    onSelectSong(songId);
    if (window.innerWidth < 900) {
      placeholderRef.current?.scrollIntoView({behavior: 'smooth'});
    }
  };

  const iframeSrc = `https://www.youtube.com/embed/${activeSong.id}?${
    autoplayVideo ? 'autoplay=1&' : ''
  }enablejsapi=1`;

  return (
    <section id="music-gallery" className="scroll-mt-6">
      <h2 className="text-center mb-8 md:mb-10 text-3xl md:text-[2.5rem] font-bold text-[#1a252f]">
        Tuyển Tập Tác Phẩm Chọn Lọc
      </h2>

      <div className="grid grid-cols-1 lg:grid-cols-[70%_30%] bg-black rounded-xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.4)]">
        {/* Video Column */}
        <div className="bg-[#111] flex flex-col">
          <div
            ref={placeholderRef}
            id="videoPlaceholder"
            className="relative pb-[56.25%] h-0 bg-black w-full"
          >
            <div className="absolute inset-0 flex items-center justify-center gap-2 text-[#888] text-sm px-4 text-center pointer-events-none">
              <Film className="w-4 h-4 shrink-0" />
              <span>Video đang phát thu nhỏ ở góc màn hình</span>
            </div>

            <div
              id="videoFrameContainer"
              data-testid="video-frame-container"
              data-floating={isFloating ? 'true' : 'false'}
              className={
                isFloating
                  ? 'fixed bottom-[72px] md:bottom-5 right-3 md:right-5 w-[250px] h-[172px] md:w-[360px] md:h-[235px] z-[90] rounded-xl overflow-hidden shadow-[0_12px_35px_rgba(0,0,0,0.55)] border-2 border-[#c5a059] bg-black flex flex-col'
                  : 'absolute inset-0 w-full h-full bg-black'
              }
            >
              {isFloating && (
                <div className="bg-[#1a252f] text-[#c5a059] px-2.5 py-1.5 text-xs font-bold flex items-center justify-between gap-2 border-b border-[#333]">
                  <span className="truncate max-w-[130px] md:max-w-[180px]">
                    {activeSong.title}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleBackToVideo}
                      title="Quay lại video chính"
                      className="px-2 py-1 rounded bg-white/15 text-white hover:bg-[#c5a059] hover:text-[#1a252f] text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                      <span>Về video</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseMini}
                      aria-label="Ẩn khung thu nhỏ"
                      title="Ẩn khung thu nhỏ"
                      className="p-1 rounded bg-white/15 text-white hover:bg-[#e74c3c] transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <iframe
                id="mainPlayer"
                title={activeSong.title}
                src={iframeSrc}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className={
                  isFloating
                    ? 'flex-1 w-full border-0'
                    : 'absolute inset-0 w-full h-full border-0'
                }
              />
            </div>
          </div>

          {/* Video Info Bar */}
          <div className="px-5 py-5 md:px-9 md:py-6 text-white bg-gradient-to-b from-[#1a1a1a] to-black">
            <h3
              id="displayTitle"
              className="text-2xl md:text-[1.8rem] font-bold mb-3 text-[#c5a059] leading-snug"
            >
              {activeSong.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-sm md:text-[0.95rem] text-[#bbb]">
              <div className="flex items-center gap-2 tabular-nums">
                <Eye className="w-4 h-4 text-[#c5a059]" />
                <span id="displayViews">{formatNumber(displayViews)} views</span>
              </div>

              <button
                type="button"
                id="likeButton"
                aria-pressed={isLiked}
                onClick={onToggleLike}
                className={`min-h-[40px] flex items-center gap-2 px-3 py-1.5 rounded-full transition-all cursor-pointer tabular-nums ${
                  isLiked
                    ? 'text-[#3498db] font-bold bg-white/10'
                    : 'text-[#bbb] hover:bg-white/10'
                }`}
              >
                <ThumbsUp
                  className={`w-4 h-4 transition-transform ${
                    isLiked
                      ? 'text-[#3498db] fill-[#3498db] scale-110'
                      : 'text-[#c5a059]'
                  }`}
                />
                <span id="displayLikes">{formatNumber(displayLikes)} likes</span>
              </button>

              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#c5a059]" />
                <span id="displayDate">{activeSong.date}</span>
              </div>

              <button
                type="button"
                id="subButton"
                aria-pressed={isSubscribed}
                onClick={onToggleSubscribe}
                className={`min-h-[42px] lg:ml-auto px-4 py-2 rounded-full font-bold text-sm flex items-center gap-2 transition-all cursor-pointer tabular-nums ${
                  isSubscribed
                    ? 'bg-[#333] text-[#bbb] border border-[#555] hover:bg-[#444]'
                    : 'bg-[#cc0000] text-white hover:bg-[#ff0000]'
                }`}
              >
                <Bell className="w-4 h-4 text-white" />
                <span id="subText">
                  {isSubscribed ? 'Đã đăng ký' : 'Đăng ký'}
                </span>
                <span
                  id="displaySubs"
                  className="bg-black/30 px-2 py-0.5 rounded-full text-xs"
                >
                  {formatNumber(channelSubs)}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Playlist Column */}
        <div className="bg-[#1a252f] text-white border-t lg:border-t-0 lg:border-l border-[#333] flex flex-col max-h-[450px] lg:max-h-[700px]">
          <div className="px-6 py-5 bg-[#151e26] font-serif-display text-lg md:text-xl text-[#c5a059] text-center border-b border-[#333] tracking-wider font-bold">
            DANH SÁCH PHÁT
          </div>

          <ul
            id="playlistContainer"
            className="list-none p-0 m-0 overflow-y-auto flex-1 playlist-scroll"
          >
            {songs.map((song, idx) => {
              const isActive = song.id === activeSong.id;
              const indexStr = idx + 1 < 10 ? `0${idx + 1}` : `${idx + 1}`;
              return (
                <li key={song.id} className="border-b border-[#2c3e50]">
                  <button
                    type="button"
                    data-id={song.id}
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleSongClick(song.id)}
                    className={`w-full text-left flex items-center px-5 py-4 min-h-[60px] transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#c5a059] text-[#1a252f]'
                        : 'text-white hover:bg-[#243442] hover:pl-6'
                    }`}
                  >
                    {isActive ? (
                      <Volume2 className="w-5 h-5 mr-4 shrink-0" />
                    ) : (
                      <span className="text-sm opacity-60 mr-4 font-bold tabular-nums w-5 shrink-0">
                        {indexStr}
                      </span>
                    )}
                    <div className="flex-1 min-w-0">
                      <span className="font-bold block text-[1rem] leading-snug truncate">
                        {song.title}
                      </span>
                      <span className="text-xs opacity-80 mt-1 block italic truncate">
                        {song.meta}
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
};
