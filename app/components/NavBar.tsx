"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface UserInfo {
  username: string;
  points: number;
  isAdmin: boolean;
}

export function NavBar() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const router = useRouter();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) return;
    fetch("/api/users/me", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) setUser(data);
      })
      .catch(() => {});
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    router.push("/");
  };

  return (
    <nav className="bg-white border-b border-zinc-200 sticky top-0 z-50">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg text-zinc-900">
          名人卡游戏
        </Link>

        <div className="flex items-center gap-4 text-sm">
          {user ? (
            <>
              <span className="text-zinc-600">
                {user.username} · 积分: <span className="font-semibold text-zinc-900">{user.points}</span>
              </span>
              <Link href="/dashboard" className="text-blue-600 hover:text-blue-800">
                我的
              </Link>
              {user.isAdmin && (
                <Link href="/admin" className="text-red-600 hover:text-red-800">
                  管理
                </Link>
              )}
              <button onClick={logout} className="text-zinc-400 hover:text-zinc-600">
                退出
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-zinc-600 hover:text-zinc-900">
                登录
              </Link>
              <Link
                href="/register"
                className="bg-zinc-900 text-white px-3 py-1.5 rounded-md hover:bg-zinc-700"
              >
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
