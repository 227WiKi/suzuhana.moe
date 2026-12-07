import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-content-center gap-4 px-4 text-center">
      <div className="absolute right-4 top-2 lg:hidden">
        <ThemeToggle className="min-h-11 min-w-11" />
      </div>
      <h1 className="text-2xl font-bold">404 · 找不到页面</h1>
      <Link href="/" className="font-bold text-accent underline">返回首页</Link>
    </main>
  );
}
