"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore, useGuestbookStore } from "@/store";
import { supabaseClient } from "@/lib/supabase";
import { supabase } from "@/lib/supabase";

const ADMIN_EMAIL = "springdream0406@gmail.com";

interface Post {
  id: number;
  user_id: string;
  user_name: string;
  avatar: string;
  message: string;
  reply: string;
  created_at: string;
  is_secret: boolean;
  is_deleted: boolean;
  is_read: boolean;
}

export default function AdminGuestbookPage() {
  const router = useRouter();
  const { user, loading: authLoading, init } = useAuthStore();
  const { setHasUnread } = useGuestbookStore();

  const refreshHasUnread = async () => {
    const { data } = await supabase
      .from("guestbook")
      .select("id")
      .eq("is_read", false)
      .eq("is_deleted", false)
      .limit(1);
    setHasUnread((data?.length ?? 0) > 0);
  };
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyInputs, setReplyInputs] = useState<Record<number, string>>({});
  const [filterNoReply, setFilterNoReply] = useState(false);
  const [filterFrom, setFilterFrom] = useState("");
  const [filterTo, setFilterTo] = useState("");

  useEffect(() => {
    const unsubscribe = init();
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!user || user.email !== ADMIN_EMAIL) {
      router.replace("/cm");
      return;
    }
    fetchPosts();
  }, [user, authLoading]);

  const fetchPosts = async () => {
    setLoading(true);
    const { data } = await supabase
      .from("guestbook")
      .select("*")
      .eq("is_deleted", false)
      .order("created_at", { ascending: false });
    const posts = (data ?? []) as Post[];
    setPosts(posts);
    setLoading(false);
    return posts;
  };

  const handleDelete = async (post: Post) => {
    if (!confirm("삭제할까요?")) return;
    await supabaseClient.from("guestbook").update({ is_deleted: true }).eq("id", post.id);
    fetchPosts();
  };

  const handleMarkRead = async (post: Post) => {
    if (!confirm("읽음 처리할까요?")) return;
    await supabaseClient.from("guestbook").update({ is_read: true }).eq("id", post.id);
    setPosts((prev) => prev.map((p) => p.id === post.id ? { ...p, is_read: true } : p));
    refreshHasUnread();
  };

  const handleReply = async (post: Post) => {
    const reply = replyInputs[post.id]?.trim();
    if (!reply) return;
    await supabaseClient.from("guestbook").update({ reply, is_read: true }).eq("id", post.id);
    refreshHasUnread();
    setReplyInputs((prev) => { const n = { ...prev }; delete n[post.id]; return n; });
    fetchPosts();
  };

  const handleDeleteReply = async (post: Post) => {
    if (!confirm("답글을 삭제할까요?")) return;
    await supabaseClient.from("guestbook").update({ reply: "" }).eq("id", post.id);
    fetchPosts();
  };

  const filteredPosts = posts.filter((post) => {
    if (filterNoReply && post.reply) return false;
    if (filterFrom && new Date(post.created_at) < new Date(filterFrom)) return false;
    if (filterTo && new Date(post.created_at) > new Date(filterTo + "T23:59:59")) return false;
    return true;
  });

  return (
    <div className="h-screen flex flex-col p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6 shrink-0 gap-4 flex-wrap">
        <h1 className="text-2xl font-bold">방명록 관리 ({filteredPosts.length}/{posts.length})</h1>
        <div className="flex gap-3 items-center flex-wrap">
        <button
          onClick={() => setFilterNoReply((v) => !v)}
          className={`px-3 py-1.5 text-sm rounded border transition-colors cursor-pointer ${filterNoReply ? "bg-blue-600 border-blue-500 text-white" : "bg-gray-800 border-gray-600 text-gray-300 hover:border-gray-400"}`}
        >
          댓글 없는 글
        </button>
        <div className="flex items-center gap-2 text-sm text-gray-400">
          <input
            type="date"
            value={filterFrom}
            onChange={(e) => setFilterFrom(e.target.value)}
            className="px-3 py-1.5 rounded bg-gray-800 border border-gray-600 focus:outline-none text-sm text-gray-300 cursor-pointer"
          />
          <span>~</span>
          <input
            type="date"
            value={filterTo}
            onChange={(e) => setFilterTo(e.target.value)}
            className="px-3 py-1.5 rounded bg-gray-800 border border-gray-600 focus:outline-none text-sm text-gray-300 cursor-pointer"
          />
          {(filterFrom || filterTo) && (
            <button
              onClick={() => { setFilterFrom(""); setFilterTo(""); }}
              className="text-gray-500 hover:text-gray-300 cursor-pointer"
            >
              초기화
            </button>
          )}
        </div>
        </div>
      </div>

      {loading ? (
        <p className="text-gray-400">로딩 중...</p>
      ) : filteredPosts.length === 0 ? (
        <p className="text-gray-400">방명록이 없습니다.</p>
      ) : (
        <div className="flex-1 overflow-y-auto flex flex-col gap-3 px-2">
          {filteredPosts.map((post) => (
            <div key={post.id} className={`relative border rounded-lg p-4 flex flex-col gap-2 ${post.is_read ? "bg-gray-800 border-gray-700" : "bg-gray-800 border-gray-700"}`}>
              {!post.is_read && (
                <span
                  onClick={() => handleMarkRead(post)}
                  className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-red-500 hover:bg-red-400 text-white text-xs font-bold flex items-center justify-center cursor-pointer"
                  title="읽음 처리"
                >N</span>
              )}
              <div className="flex items-center gap-3">
                <img
                  src={`/images/guestbook/${post.avatar}`}
                  alt={post.avatar}
                  className="w-10 h-10 object-contain rounded"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm">{post.user_name}</span>
                    {post.is_secret && <span className="text-xs text-gray-400">🔒 비밀글</span>}
                    <span className="text-xs text-gray-500">{new Date(post.created_at).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-300 mt-0.5 whitespace-pre-wrap">{post.message}</p>
                </div>
                <button
                  onClick={() => handleDelete(post)}
                  className="text-gray-400 hover:text-red-400 bg-gray-700 hover:bg-red-900/40 transition-colors text-sm leading-none w-6 h-6 flex items-center justify-center rounded cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* 기존 답글 */}
              {post.reply && (
                <div className="ml-13 pl-3 border-l-2 border-gray-600 flex items-center gap-2">
                  <span className="text-sm text-gray-300 flex-1">ㄴ춘몽: {post.reply}</span>
                  <button
                    onClick={() => setReplyInputs((prev) => ({ ...prev, [post.id]: post.reply }))}
                    className="text-gray-500 hover:text-blue-400 transition-colors cursor-pointer"
                    title="수정"
                  >
                    ✏
                  </button>
                  <button
                    onClick={() => handleDeleteReply(post)}
                    className="text-gray-400 hover:text-red-400 bg-gray-700 hover:bg-red-900/40 transition-colors text-xs leading-none w-5 h-5 flex items-center justify-center rounded cursor-pointer"
                    title="삭제"
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* 답글 입력 */}
              {(!post.reply || replyInputs[post.id] !== undefined) && (
                <div className="flex gap-2 ml-13">
                  <input
                    type="text"
                    value={replyInputs[post.id] ?? ""}
                    onChange={(e) => setReplyInputs((prev) => ({ ...prev, [post.id]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && handleReply(post)}
                    placeholder="답글 입력..."
                    className="flex-1 px-3 py-1.5 text-sm rounded bg-gray-700 border border-gray-600 focus:outline-none focus:border-gray-400"
                  />
                  <button
                    onClick={() => handleReply(post)}
                    className="px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-500 rounded transition-colors cursor-pointer"
                  >
                    {post.reply ? "수정" : "답글"}
                  </button>
                  {post.reply && replyInputs[post.id] !== undefined && (
                    <button
                      onClick={() => setReplyInputs((prev) => { const n = { ...prev }; delete n[post.id]; return n; })}
                      className="px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 rounded transition-colors cursor-pointer"
                    >
                      취소
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
