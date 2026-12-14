import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-24 text-center">
      <p className="font-serif text-5xl text-accent">404</p>
      <p className="mt-4 text-sm text-text">ไม่พบหน้าที่ต้องการ</p>
      <Link href="/" className={buttonVariants({ variant: "secondary", className: "mt-6" })}>
        กลับแดชบอร์ด
      </Link>
    </div>
  );
}
