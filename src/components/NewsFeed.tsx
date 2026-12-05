import React, {useRef, useState} from 'react';
import {
  CheckCircle2,
  Globe,
  MessageSquare,
  Newspaper,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import {User} from 'firebase/auth';
import {
  PostItem,
  computeTotalPostLikes,
  formatNumber,
  getDisplayPostText,
  getFallbackAvatar,
  sortCommentsOldestFirst,
} from '../utils/musicLogic';

interface NewsFeedProps {
  posts: PostItem[];
  postsLoaded: boolean;
  currentUser: User | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  onTogglePostLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => Promise<void>;
  onDeletePost: (postId: string) => void;
  onEditPostLikes: (postId: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
}

const AUTHOR_AVATAR = 'https://i.ytimg.com/vi/fj0zgARAJ2E/hqdefault.jpg';

export const NewsFeed: React.FC<NewsFeedProps> = ({
  posts,
  postsLoaded,
  currentUser,
  isAdmin,
  isSuperAdmin,
  onTogglePostLike,
  onAddComment,
  onDeletePost,
  onEditPostLikes,
  onDeleteComment,
}) => {
  const [expandedPosts, setExpandedPosts] = useState<Record<string, boolean>>(
    {}
  );
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const myAvatar = currentUser
    ? currentUser.photoURL || getFallbackAvatar(currentUser.email || 'User')
    : getFallbackAvatar('Guest', 'cccccc');

  const toggleExpand = (postId: string) => {
    setExpandedPosts((prev) => ({...prev, [postId]: !prev[postId]}));
  };

  const handleFocusComment = (postId: string) => {
    inputRefs.current[postId]?.focus();
  };

  const handleSubmitComment = async (postId: string) => {
    const text = (drafts[postId] || '').trim();
    if (!currentUser) {
      await onAddComment(postId, text);
      return;
    }
    if (!text) return;
    setDrafts((prev) => ({...prev, [postId]: ''}));
    await onAddComment(postId, text);
  };

  return (
    <section id="news-feed" className="mt-16 md:mt-20 scroll-mt-6">
      <h2 className="text-center text-3xl md:text-[2.3rem] font-bold mb-2 text-[#1a252f] flex items-center justify-center gap-3">
        <Newspaper className="w-7 h-7 md:w-8 md:h-8 text-[#c5a059] shrink-0" />
        <span>Bảng Tin &amp; Bài Viết Mới Nhất</span>
      </h2>
      <p className="text-center text-[#777] mb-8 md:mb-9 italic text-sm md:text-base px-2">
        Vừa lướt đọc bài viết, bình luận giao lưu — vừa nghe nhạc thu nhỏ ở góc
        màn hình
      </p>

      <div
        id="postsContainer"
        className="max-w-[740px] mx-auto flex flex-col gap-7"
      >
        {!postsLoaded ? (
          <div className="text-center py-8 text-slate-500 bg-white rounded-xl border border-slate-200">
            Đang tải bài viết...
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-8 text-slate-500 bg-white rounded-xl border border-slate-200">
            Chưa có bài viết nào.
          </div>
        ) : (
          posts.map((post) => {
            const likesObj = post.likes || {};
            const likeCount = computeTotalPostLikes(post);
            const isLiked = Boolean(
              currentUser && likesObj[currentUser.uid] === true
            );
            const comments = sortCommentsOldestFirst(post.comments);
            const isExpanded = Boolean(expandedPosts[post.id]);
            const {text: shownText, isLong} = getDisplayPostText(
              post.content,
              isExpanded
            );

            return (
              <article
                key={post.id}
                className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.08)] border border-[#e4e6eb] overflow-hidden"
              >
                {/* Header */}
                <div className="flex items-center px-5 pt-4 pb-2.5 gap-3 flex-wrap">
                  <img
                    src={AUTHOR_AVATAR}
                    alt="Nguyễn Tấn Sao Mai"
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 rounded-full object-cover border-2 border-[#c5a059] shrink-0 bg-slate-200"
                  />
                  <div className="flex-1 min-w-[150px]">
                    <div className="font-bold text-[#1a252f] text-base flex items-center gap-1.5">
                      <span>Nguyễn Tấn Sao Mai</span>
                      <CheckCircle2
                        className="w-4 h-4 text-[#1877f2] shrink-0"
                        aria-label="Trang chính thức"
                      />
                    </div>
                    <div className="text-xs text-[#888] flex items-center gap-1.5 mt-0.5">
                      <span>{post.dateStr || ''}</span>
                      <span aria-hidden="true">•</span>
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    </div>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {isSuperAdmin && (
                        <button
                          type="button"
                          onClick={() => onEditPostLikes(post.id)}
                          className="min-h-[36px] px-2.5 py-1 rounded-md bg-[#eef5ff] text-[#1877f2] border border-[#b8d4fe] hover:bg-[#1877f2] hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span>Sửa Like</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeletePost(post.id)}
                        className="min-h-[36px] px-2.5 py-1 rounded-md bg-[#fee] text-[#e74c3c] border border-[#f5c6cb] hover:bg-[#e74c3c] hover:text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa bài</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Body */}
                <div className="px-5 pt-1.5 pb-3.5">
                  {post.title && (
                    <h3 className="font-serif-display text-xl md:text-[1.45rem] font-bold text-[#1a252f] mb-2.5 leading-snug">
                      {post.title}
                    </h3>
                  )}
                  <p className="text-[#333] text-base leading-[1.75] whitespace-pre-line m-0">
                    {shownText}
                    {isLong && (
                      <button
                        type="button"
                        onClick={() => toggleExpand(post.id)}
                        className="text-[#1877f2] font-bold ml-1.5 hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Thu gọn' : 'Xem thêm'}
                      </button>
                    )}
                  </p>
                </div>

                {/* Post Image */}
                {post.image && !brokenImages[post.id] && (
                  <img
                    src={post.image}
                    alt={post.title || 'Ảnh bài viết'}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setBrokenImages((prev) => ({...prev, [post.id]: true}))
                    }
                    className="w-full max-h-[520px] object-cover block border-y border-slate-100 bg-[#f0f2f5]"
                  />
                )}

                {/* Stats */}
                <div className="flex items-center justify-between px-5 py-2.5 text-sm text-[#65676b] border-b border-[#e4e6eb] tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <ThumbsUp className="w-4 h-4 text-[#1877f2]" />
                    <span>{formatNumber(likeCount)} lượt thích</span>
                  </span>
                  <span>{comments.length} bình luận</span>
                </div>

                {/* Action buttons */}
                <div className="grid grid-cols-2 px-3 py-1 border-b border-[#e4e6eb]">
                  <button
                    type="button"
                    aria-pressed={isLiked}
                    onClick={() => onTogglePostLike(post.id)}
                    className={`min-h-[44px] rounded-lg font-bold text-sm flex items-center justify-center gap-2 hover:bg-[#f0f2f5] transition-colors cursor-pointer ${
                      isLiked ? 'text-[#1877f2]' : 'text-[#65676b]'
                    }`}
                  >
                    <ThumbsUp
                      className={`w-4 h-4 ${isLiked ? 'fill-[#1877f2]' : ''}`}
                    />
                    <span>{isLiked ? 'Đã thích' : 'Thích'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFocusComment(post.id)}
                    className="min-h-[44px] rounded-lg font-bold text-sm text-[#65676b] flex items-center justify-center gap-2 hover:bg-[#f0f2f5] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="w-4 h-4" />
                    <span>Bình luận</span>
                  </button>
                </div>

                {/* Comments section */}
                <div className="px-4 md:px-5 pt-3.5 pb-4 bg-[#fafbfc]">
                  {comments.length > 0 && (
                    <div className="flex flex-col gap-3 mb-3.5">
                      {comments.map((c) => {
                        const canDelete =
                          isAdmin || (currentUser && c.uid === currentUser.uid);
                        return (
                          <div
                            key={c.id}
                            className="flex gap-2.5 items-start"
                          >
                            <img
                              src={c.photo || getFallbackAvatar(c.name)}
                              alt={c.name}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="bg-[#f0f2f5] px-3.5 py-2 rounded-2xl inline-block max-w-full">
                                <div className="font-bold text-xs text-[#1a252f] flex items-center gap-1.5 flex-wrap">
                                  <span>{c.name}</span>
                                  {c.isAdmin && (
                                    <span className="bg-[#e74c3c] text-white px-1.5 py-0.5 rounded text-[10px] font-bold">
                                      ADMIN
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-[#222] mt-0.5 mb-0 break-words leading-snug">
                                  {c.text}
                                </p>
                              </div>
                              <div className="text-[11px] text-[#888] mt-1 ml-2.5 flex items-center gap-3">
                                <span>{c.dateStr || ''}</span>
                                {canDelete && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onDeleteComment(post.id, c.id)
                                    }
                                    className="text-[#e74c3c] font-bold hover:underline cursor-pointer"
                                  >
                                    Xóa
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Comment Input */}
                  <div className="flex items-center gap-2.5">
                    <img
                      src={myAvatar}
                      alt="Ảnh đại diện của bạn"
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 rounded-full object-cover shrink-0 bg-slate-200"
                    />
                    <input
                      ref={(el) => {
                        inputRefs.current[post.id] = el;
                      }}
                      type="text"
                      aria-label={`Bình luận cho bài viết ${
                        post.title || post.id
                      }`}
                      value={drafts[post.id] || ''}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSubmitComment(post.id);
                        }
                      }}
                      placeholder={
                        currentUser
                          ? 'Viết bình luận của bạn...'
                          : 'Đăng nhập Google để bình luận...'
                      }
                      className="flex-1 min-h-[42px] px-4 py-2 rounded-full border border-[#d0d3d8] text-sm bg-white text-slate-900 focus:outline-none focus:border-[#c5a059]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSubmitComment(post.id)}
                      className="min-h-[42px] px-4 py-2 rounded-full bg-[#1a252f] text-[#c5a059] hover:bg-[#c5a059] hover:text-[#1a252f] font-bold text-sm transition-colors shrink-0 cursor-pointer"
                    >
                      Gửi
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
};
