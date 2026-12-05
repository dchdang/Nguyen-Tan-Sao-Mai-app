import React, {useEffect, useRef, useState} from 'react';
import {
  CloudUpload,
  Loader2,
  PenLine,
  PlusCircle,
  Save,
  Send,
  Shield,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  SongItem,
  calculateGrowth,
  compressImageToBase64,
  extractYouTubeId,
} from '../utils/musicLogic';

interface AdminPanelProps {
  userEmail: string;
  isSuperAdmin: boolean;
  songs: SongItem[];
  activeSongId: string;
  serverTimeOffset: number;
  channelSubs: number;
  onAddVideo: (payload: {
    videoId: string;
    title: string;
    meta: string;
    date: string;
    desiredViews: number;
    desiredLikes: number;
  }) => Promise<void>;
  onUpdateSongStats: (
    videoId: string,
    desiredTotalViews: number,
    desiredTotalLikes: number
  ) => Promise<void>;
  onDeleteVideo: (videoId: string, title: string) => void;
  onUpdateSubs: (newSubs: number) => Promise<void>;
  onPublishPost: (payload: {
    title: string;
    content: string;
    image: string;
  }) => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  userEmail,
  isSuperAdmin,
  songs,
  activeSongId,
  serverTimeOffset,
  channelSubs,
  onAddVideo,
  onUpdateSongStats,
  onDeleteVideo,
  onUpdateSubs,
  onPublishPost,
  onNotify,
}) => {
  // Box 1: Upload Video
  const [newVidUrl, setNewVidUrl] = useState('');
  const [newVidTitle, setNewVidTitle] = useState('');
  const [newVidMeta, setNewVidMeta] = useState('');
  const [newVidDate, setNewVidDate] = useState('');
  const [newVidViews, setNewVidViews] = useState('1000');
  const [newVidLikes, setNewVidLikes] = useState('100');

  // Box 2: Edit Stats & Subscribers
  const [selectedVidId, setSelectedVidId] = useState(activeSongId);
  const [editViews, setEditViews] = useState('0');
  const [editLikes, setEditLikes] = useState('0');
  const [editSubs, setEditSubs] = useState(String(channelSubs));
  const subsFocusedRef = useRef(false);

  // Box 3: Publish Facebook-style Post
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImageUrl, setPostImageUrl] = useState('');
  const [publishing, setPublishing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!subsFocusedRef.current) {
      setEditSubs(String(channelSubs));
    }
  }, [channelSubs]);

  useEffect(() => {
    if (songs.some((s) => s.id === activeSongId)) {
      setSelectedVidId(activeSongId);
    }
  }, [activeSongId, songs]);

  useEffect(() => {
    const song = songs.find((s) => s.id === selectedVidId);
    if (!song) return;
    const growth = calculateGrowth(Date.now(), serverTimeOffset);
    const baseViews =
      song.views !== undefined ? song.views : song.baseViews || 0;
    const baseLikes =
      song.likes !== undefined ? song.likes : song.baseLikes || 0;
    setEditViews(String(Math.max(0, baseViews + growth.views)));
    setEditLikes(String(Math.max(0, baseLikes + growth.likes)));
  }, [selectedVidId, songs, serverTimeOffset]);

  const handleAddVideoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const videoId = extractYouTubeId(newVidUrl);
    const title = newVidTitle.trim();
    if (!videoId || videoId.length !== 11 || !title) {
      onNotify(
        'error',
        'Vui lòng nhập đúng Link YouTube (hoặc ID 11 ký tự) và Tên bài hát!'
      );
      return;
    }

    const meta = newVidMeta.trim() || 'Nguyễn Tấn Sao Mai';
    const date = newVidDate.trim() || new Date().toLocaleDateString('vi-VN');
    const desiredViews = isSuperAdmin ? parseInt(newVidViews, 10) || 0 : 0;
    const desiredLikes = isSuperAdmin ? parseInt(newVidLikes, 10) || 0 : 0;

    await onAddVideo({
      videoId,
      title,
      meta,
      date,
      desiredViews,
      desiredLikes,
    });
    setNewVidUrl('');
    setNewVidTitle('');
  };

  const handleUpdateStatsSubmit = async () => {
    if (!isSuperAdmin) {
      onNotify(
        'error',
        'Chỉ tài khoản Admin chính mới có quyền chỉnh sửa số liệu!'
      );
      return;
    }
    if (!selectedVidId) return;
    await onUpdateSongStats(
      selectedVidId,
      parseInt(editViews, 10) || 0,
      parseInt(editLikes, 10) || 0
    );
  };

  const handleDeleteCurrentVideo = () => {
    if (!isSuperAdmin) {
      onNotify('error', 'Chỉ tài khoản Admin chính mới có quyền này!');
      return;
    }
    const song = songs.find((s) => s.id === selectedVidId);
    if (!selectedVidId) return;
    onDeleteVideo(selectedVidId, song?.title || selectedVidId);
  };

  const handleUpdateSubsClick = async () => {
    if (!isSuperAdmin) {
      onNotify(
        'error',
        'Chỉ tài khoản Admin chính mới có quyền chỉnh sửa số liệu!'
      );
      return;
    }
    await onUpdateSubs(parseInt(editSubs, 10) || 0);
  };

  const handlePublishPostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = postTitle.trim();
    const content = postContent.trim();
    if (!title && !content) {
      onNotify('error', 'Vui lòng nhập tiêu đề hoặc nội dung bài viết!');
      return;
    }

    setPublishing(true);
    try {
      let imageData = postImageUrl.trim();
      const file = fileInputRef.current?.files?.[0];
      if (file) {
        imageData = await compressImageToBase64(file);
      }

      await onPublishPost({
        title,
        content,
        image: imageData || '',
      });

      setPostTitle('');
      setPostContent('');
      setPostImageUrl('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      onNotify(
        'error',
        `Lỗi khi đăng bài: ${
          err instanceof Error ? err.message : 'Không xác định'
        }`
      );
    } finally {
      setPublishing(false);
    }
  };

  return (
    <section
      id="adminPanel"
      aria-label="Bảng Điều Khiển Admin"
      className="bg-white p-5 md:p-9 rounded-xl shadow-[0_15px_40px_rgba(231,76,60,0.14)] mb-12 border-2 border-[#e74c3c] overflow-hidden"
    >
      <h2 className="text-[#e74c3c] text-xl md:text-2xl font-bold mb-5 border-b-2 border-slate-100 pb-3 flex items-center gap-2 break-words">
        <Shield className="w-6 h-6 shrink-0" />
        <span>Bảng Điều Khiển Admin ({userEmail})</span>
      </h2>

      <div
        className={`grid gap-6 ${
          isSuperAdmin ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {/* Cột 1: Đăng video mới */}
        <form
          onSubmit={handleAddVideoSubmit}
          className="bg-[#f8f9fa] p-5 rounded-lg border border-slate-200 space-y-3"
        >
          <h3 className="text-lg font-bold text-[#1a252f] flex items-center gap-2 mb-3">
            <CloudUpload className="w-5 h-5 text-[#c5a059]" />
            <span>Đăng Video Mới Lên Web</span>
          </h3>

          <div>
            <label
              htmlFor="newVidUrl"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Link YouTube hoặc Mã Video ID:
            </label>
            <input
              id="newVidUrl"
              type="text"
              value={newVidUrl}
              onChange={(e) => setNewVidUrl(e.target.value)}
              placeholder="VD: https://www.youtube.com/watch?v=fj0zgARAJ2E"
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
            />
          </div>

          <div>
            <label
              htmlFor="newVidTitle"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Tên bài hát:
            </label>
            <input
              id="newVidTitle"
              type="text"
              value={newVidTitle}
              onChange={(e) => setNewVidTitle(e.target.value)}
              placeholder="Nhập tên bài hát..."
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
            />
          </div>

          <div>
            <label
              htmlFor="newVidMeta"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Mô tả phụ (hiển thị dưới tên bài):
            </label>
            <input
              id="newVidMeta"
              type="text"
              value={newVidMeta}
              onChange={(e) => setNewVidMeta(e.target.value)}
              placeholder="VD: Nguyễn Tấn Sao Mai / Trữ tình..."
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
            />
          </div>

          <div>
            <label
              htmlFor="newVidDate"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Ngày phát hành:
            </label>
            <input
              id="newVidDate"
              type="text"
              value={newVidDate}
              onChange={(e) => setNewVidDate(e.target.value)}
              placeholder="VD: 27/11/2026"
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
            />
          </div>

          {isSuperAdmin && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="newVidViews"
                  className="block font-bold text-sm text-slate-800 mb-1"
                >
                  Lượt xem khởi điểm:
                </label>
                <input
                  id="newVidViews"
                  type="number"
                  value={newVidViews}
                  onChange={(e) => setNewVidViews(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
                />
              </div>
              <div>
                <label
                  htmlFor="newVidLikes"
                  className="block font-bold text-sm text-slate-800 mb-1"
                >
                  Lượt Like khởi điểm:
                </label>
                <input
                  id="newVidLikes"
                  type="number"
                  value={newVidLikes}
                  onChange={(e) => setNewVidLikes(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full min-h-[44px] bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] font-bold text-sm rounded-md px-4 py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Đăng Video Lên Danh Sách</span>
          </button>
        </form>

        {/* Cột 2: Chỉnh sửa số liệu (Chỉ Super Admin) */}
        {isSuperAdmin && (
          <div className="bg-[#f8f9fa] p-5 rounded-lg border border-slate-200 space-y-3">
            <h3 className="text-lg font-bold text-[#1a252f] flex items-center gap-2 mb-3">
              <SlidersHorizontal className="w-5 h-5 text-[#c5a059]" />
              <span>Chỉnh Sửa Số Liệu (Like, View, Đăng Ký)</span>
            </h3>

            <div>
              <label
                htmlFor="editVidSelect"
                className="block font-bold text-sm text-slate-800 mb-1"
              >
                Chọn bài hát cần sửa:
              </label>
              <select
                id="editVidSelect"
                value={selectedVidId}
                onChange={(e) => setSelectedVidId(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
              >
                {songs.map((song) => (
                  <option key={song.id} value={song.id}>
                    {song.title} ({song.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="editVidViews"
                  className="block font-bold text-sm text-slate-800 mb-1"
                >
                  Tổng Lượt Xem (Views) muốn hiển thị:
                </label>
                <input
                  id="editVidViews"
                  type="number"
                  value={editViews}
                  onChange={(e) => setEditViews(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
                />
              </div>
              <div>
                <label
                  htmlFor="editVidLikes"
                  className="block font-bold text-sm text-slate-800 mb-1"
                >
                  Tổng Lượt Thích (Likes) muốn hiển thị:
                </label>
                <input
                  id="editVidLikes"
                  type="number"
                  value={editLikes}
                  onChange={(e) => setEditLikes(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={handleUpdateStatsSubmit}
              className="w-full min-h-[44px] bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] font-bold text-sm rounded-md px-4 py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Lưu Chỉnh Sửa Bài Hát</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteCurrentVideo}
              className="w-full min-h-[44px] bg-[#e74c3c] text-white hover:bg-red-700 font-bold text-sm rounded-md px-4 py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>Xóa Bài Hát Này</span>
            </button>

            <hr className="my-4 border-slate-300" />

            <div>
              <label
                htmlFor="editChannelSubs"
                className="block font-bold text-sm text-slate-800 mb-1"
              >
                Chỉnh sửa Tổng Lượt Đăng Ký Kênh (Subscribers):
              </label>
              <div className="flex gap-2">
                <input
                  id="editChannelSubs"
                  type="number"
                  value={editSubs}
                  onFocus={() => {
                    subsFocusedRef.current = true;
                  }}
                  onBlur={() => {
                    subsFocusedRef.current = false;
                  }}
                  onChange={(e) => setEditSubs(e.target.value)}
                  placeholder="Số người đăng ký..."
                  className="flex-1 px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
                />
                <button
                  type="button"
                  onClick={handleUpdateSubsClick}
                  className="min-h-[44px] px-4 bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] font-bold text-sm rounded-md whitespace-nowrap transition-colors cursor-pointer"
                >
                  Cập nhật Sub
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Khối 3: Đăng bài báo kiểu Facebook */}
      <form
        onSubmit={handlePublishPostSubmit}
        className="mt-6 bg-[#f8f9fa] p-5 rounded-lg border border-slate-200 space-y-3"
      >
        <h3 className="text-lg font-bold text-[#1a252f] flex items-center gap-2 mb-3">
          <PenLine className="w-5 h-5 text-[#c5a059]" />
          <span>Đăng Bài Báo / Bài Viết Mới (Kiểu Facebook)</span>
        </h3>

        <div>
          <label
            htmlFor="newPostTitle"
            className="block font-bold text-sm text-slate-800 mb-1"
          >
            Tiêu đề bài báo:
          </label>
          <input
            id="newPostTitle"
            type="text"
            value={postTitle}
            onChange={(e) => setPostTitle(e.target.value)}
            placeholder="VD: Câu chuyện đằng sau ca khúc Biển Chiều Mưa..."
            className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
          />
        </div>

        <div>
          <label
            htmlFor="newPostContent"
            className="block font-bold text-sm text-slate-800 mb-1"
          >
            Nội dung bài viết (nhấn Enter để xuống dòng thoải mái):
          </label>
          <textarea
            id="newPostContent"
            rows={5}
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            placeholder="Viết nội dung bài báo, chia sẻ cảm xúc âm nhạc tại đây..."
            className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 resize-y focus:outline-none focus:border-[#c5a059]"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="newPostImageFile"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Chọn ảnh từ máy tính / điện thoại (tùy chọn):
            </label>
            <input
              ref={fileInputRef}
              id="newPostImageFile"
              type="file"
              accept="image/*"
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-md text-sm text-slate-700"
            />
          </div>
          <div>
            <label
              htmlFor="newPostImageUrl"
              className="block font-bold text-sm text-slate-800 mb-1"
            >
              Hoặc dán link ảnh online (tùy chọn):
            </label>
            <input
              id="newPostImageUrl"
              type="text"
              value={postImageUrl}
              onChange={(e) => setPostImageUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:border-[#c5a059]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={publishing}
          className="w-full min-h-[44px] bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] disabled:opacity-60 font-bold text-sm rounded-md px-4 py-3 flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {publishing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang đăng bài...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4" />
              <span>Đăng Bài Lên Bảng Tin</span>
            </>
          )}
        </button>
      </form>
    </section>
  );
};
