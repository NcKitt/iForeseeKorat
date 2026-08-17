import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signInDemo } from "@/lib/demo-access";

type DemoButtonProps = {
  size?: "sm" | "default" | "lg";
  variant?: "default" | "secondary" | "outline";
  className?: string;
  label?: string;
};

/**
 * ปุ่ม "ทดลองใช้งาน" — เข้าสู่ระบบด้วยบัญชี demo ระดับสูงสุด (Strategy) อัตโนมัติ
 * แล้วพาไปหน้าแอปทันที ไม่ต้องกรอกอีเมล/รหัสผ่าน
 */
export function DemoButton({
  size = "lg",
  variant = "secondary",
  className,
  label = "ทดลองใช้งาน — เข้าใช้ระดับสูงสุด",
}: DemoButtonProps) {
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setPending(true);
    setError(null);
    const { error: signInError } = await signInDemo();
    setPending(false);
    if (signInError) {
      setError(signInError);
      return;
    }
    navigate({ to: "/app", replace: true });
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        onClick={onClick}
        disabled={pending}
        size={size}
        variant={variant}
        className={className}
      >
        <Sparkles className="mr-1.5 h-4 w-4" aria-hidden />
        {pending ? "กำลังเข้าสู่ระบบ…" : label}
        {!pending && <ArrowRight className="ml-1.5 h-4 w-4" aria-hidden />}
      </Button>
      {error && (
        <p role="alert" className="rounded-md bg-risk-bg px-3 py-2 text-xs font-medium text-risk">
          {error}
        </p>
      )}
    </div>
  );
}
