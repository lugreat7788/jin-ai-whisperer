import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

interface AuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAuth: (email: string, password: string, isSignUp: boolean) => Promise<void>;
}

export function AuthDialog({ open, onOpenChange, onAuth }: AuthDialogProps) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    try {
      await onAuth(email, password, isSignUp);
      toast.success(isSignUp ? "注册成功！" : "登录成功！");
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message || "操作失败");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-card border-border">
        <DialogHeader>
          <DialogTitle className="font-display text-foreground">
            {isSignUp ? "注册账号" : "登录"}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {isSignUp ? "创建账号以保存对话记录" : "登录以查看历史对话"}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            type="email"
            placeholder="邮箱地址"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-secondary border-border"
          />
          <Input
            type="password"
            placeholder="密码（至少6位）"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-secondary border-border"
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "处理中…" : isSignUp ? "注册" : "登录"}
          </Button>
          <button
            type="button"
            onClick={() => setIsSignUp(!isSignUp)}
            className="w-full text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            {isSignUp ? "已有账号？去登录" : "没有账号？去注册"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
