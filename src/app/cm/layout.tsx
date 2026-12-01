"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import Image from "next/image";
import icon from "@/app/icon.png";
import { supabase } from "@/lib/supabase";
import { useGuestbookStore } from "@/store";

const NAV_ITEMS = [
  { label: "노래", href: "/cm/songs", icon: "🎵" },
  { label: "방명록", href: "/cm/guestbook", icon: "📝" },
];

export default function CmLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { hasUnread, setHasUnread } = useGuestbookStore();

  useEffect(() => {
    supabase
      .from("guestbook")
      .select("id")
      .eq("is_read", false)
      .eq("is_deleted", false)
      .limit(1)
      .then(({ data }) => setHasUnread((data?.length ?? 0) > 0));
  }, [pathname]);

  const isLoginPage = pathname === "/cm";

  if (isLoginPage) {
    return <div className="min-h-screen bg-gray-950 text-white">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-950 text-white flex">
      {/* 사이드바 */}
      <div className="w-40 shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
        <button
          onClick={() => router.push("/home")}
          className="flex items-center justify-center py-5 hover:opacity-70 transition-opacity cursor-pointer"
        >
          <Image src={icon} alt="홈" width={32} height={32} />
        </button>
        <div className="w-full h-px bg-gray-800" />
        <nav className="flex flex-col gap-1 p-2 mt-2">
          {NAV_ITEMS.map((item) => {
            const isGuestbook = item.href === "/cm/guestbook";
            return (
              <button
                key={item.href}
                onClick={() => router.push(item.href)}
                className={`relative flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  pathname === item.href
                    ? "bg-gray-700 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                }`}
              >
                <span>{item.icon}</span>
                <span>{item.label}</span>
                {isGuestbook && hasUnread && (
                  <span className="w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    N
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="flex-1 min-w-0">{children}</div>
    </div>
  );
}
