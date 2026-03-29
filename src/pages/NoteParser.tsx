import { useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { AuthDialog } from "@/components/AuthDialog";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { supabase } from "@/integrations/supabase/client";
import { streamParseNote } from "@/lib/parse-note";
import { ParsedDashboard } from "@/components/ParsedDashboard";
import { ImportReviewCard } from "@/components/ImportReviewCard";
import { computeChanges, runQualityChecks, buildHistoryEntry } from "@/lib/portfolio-merge";
import type { ImportChange } from "@/lib/portfolio-merge";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  FileText, Upload, Trash2, X, Loader2,
  ClipboardList, History, ArrowLeft, Save, TrendingUp, Briefcase, Download,
} from "lucide-react";
import type { Attachment } from "@/lib/chat";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ACCEPTED =
  "image/jpeg,image/png,image/gif,image/webp,application/pdf,text/plain,text/csv,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

type SavedNote = {
  id: string;
  title: string;
  source_filename: string | null;
  parsed_json: any;
  parsed_markdown: string;
  created_at: string;
};

export default function NoteParser() {
  const { user, signIn, signUp } = useAuth();
  const [authOpen, setAuthOpen] = useState(false);

  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [textInput, setTextInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState("");
  const [parsedJson, setParsedJson] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [savedNoteId, setSavedNoteId] = useState<string | null>(null);

  const [view, setView] = useState<"input" | "result" | "history" | "detail">("input");
  const [notes, setNotes] = useState<SavedNote[]>([]);
  const [selectedNote, setSelectedNote] = useState<SavedNote | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Import to portfolio state
  const [showImportReview, setShowImportReview] = useState(false);
  const [importChanges, setImportChanges] = useState<ImportChange[]>([]);
  const [importWarnings, setImportWarnings] = useState<any[]>([]);
  const [importArticleDate, setImportArticleDate] = useState<string>("");

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files?.length) return;
    if (!user) { toast.error("请先登录"); return; }
    setUploading(true);
    const newAtts: Attachment[] = [];
    for (const file of Array.from(files)) {
      if (file.size > MAX_FILE_SIZE) { toast.error(`${file.name} 超过 10MB`); continue; }
      const ext = file.name.split(".").pop() || "bin";
      const path = `${user.id}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("chat-attachments").upload(path, file);
      if (error) { toast.error(`上传失败: ${file.name}`); continue; }
      const { data } = supabase.storage.from("chat-attachments").getPublicUrl(path);
      newAtts.push({ url: data.publicUrl, name: file.name, type: file.type, size: file.size });
    }
    setAttachments((p) => [...p, ...newAtts]);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const removeAtt = (i: number) => setAttachments((p) => p.filter((_, idx) => idx !== i));

  // Extract JSON from streamed markdown
  const extractJson = (text: string) => {
    const match = text.match(/```json\s*([\s\S]*?)```/);
    if (match) {
      try { return JSON.parse(match[1]); } catch { return null; }
    }
    return null;
  };

  const handleParse = useCallback(async () => {
    if (!textInput.trim() && !attachments.length) {
      toast.error("请输入文字或上传文件");
      return;
    }
    setParsing(true);
    setResult("");
    setParsedJson(null);
    setSavedNoteId(null);
    setView("result");
    let full = "";
    try {
      await streamParseNote({
        text: textInput,
        attachments: attachments.length ? attachments : undefined,
        onDelta: (t) => {
          full += t;
          setResult(full);
        },
        onDone: () => {
          setParsing(false);
          const json = extractJson(full);
          if (json) setParsedJson(json);
        },
        onError: (err) => {
          toast.error(err);
          setParsing(false);
        },
      });
    } catch {
      toast.error("网络连接失败");
      setParsing(false);
    }
  }, [textInput, attachments]);

  const handleSave = async () => {
    if (!user || !result) return;
    setSaving(true);

    const json = extractJson(result);
    const title = attachments[0]?.name || textInput.slice(0, 30) || "投资笔记解析";

    const { data, error } = await supabase.from("parsed_notes").insert({
      user_id: user.id,
      title,
      source_filename: attachments[0]?.name || null,
      parsed_json: json,
      parsed_markdown: result,
    }).select("id").single();

    if (error) {
      toast.error("保存失败");
    } else {
      toast.success("已保存到历史记录");
      setSavedNoteId(data.id);

      // Also save orders to parsed_orders table
      if (json?.orders?.length && data.id) {
        const rows = json.orders.map((o: any) => ({
          note_id: data.id,
          user_id: user.id,
          order_id: o.id || o.order_id || "N/A",
          symbol: o.symbol,
          side: o.side,
          trigger_price: o.price,
          status: o.status || "PENDING",
          notes: o.note || null,
        }));
        await (supabase as any).from("parsed_orders").insert(rows);
      }
    }
    setSaving(false);
  };

  const loadHistory = async () => {
    if (!user) return;
    setLoadingHistory(true);
    const { data, error } = await supabase
      .from("parsed_notes")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      toast.error("加载失败");
    } else {
      setNotes((data || []) as SavedNote[]);
    }
    setLoadingHistory(false);
    setView("history");
  };

  const deleteNote = async (id: string) => {
    await supabase.from("parsed_notes").delete().eq("id", id);
    setNotes((p) => p.filter((n) => n.id !== id));
    if (selectedNote?.id === id) {
      setSelectedNote(null);
      setView("history");
    }
    toast.success("已删除");
  };

  const handleAuth = async (email: string, password: string, isSignUp: boolean) => {
    if (isSignUp) await signUp(email, password);
    else await signIn(email, password);
  };

  // Strip JSON block from markdown for display in report tab
  const reportMarkdown = (md: string) => {
    return md.replace(/```json\s*[\s\S]*?```\s*/, "").trim();
  };

  return (
    <>
      <div className="flex flex-col h-screen max-h-screen overflow-hidden w-full">
        {/* Header */}
        <header className="flex-shrink-0 border-b border-border px-4 py-3 flex items-center justify-between bg-card/50 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-muted-foreground hover:text-foreground" />
            <div className="w-10 h-10 rounded-xl bg-accent/10 border border-accent/20 flex items-center justify-center">
              <ClipboardList className="w-5 h-5 text-accent" />
            </div>
            <div>
              <h1 className="text-base font-semibold font-display text-foreground">投资笔记解析</h1>
              <p className="text-xs text-muted-foreground">上传研报/笔记 · 结构化投资决策看板</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              投资助手
            </Link>
            <Link
              to="/portfolio"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <Briefcase className="w-3.5 h-3.5" />
              持仓看板
            </Link>
            {user && (
              <button
                onClick={loadHistory}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <History className="w-3.5 h-3.5" />
                历史记录
              </button>
            )}
            {!user && (
              <button
                onClick={() => setAuthOpen(true)}
                className="px-3 py-1.5 rounded-lg text-xs bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                登录
              </button>
            )}
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          {/* INPUT VIEW */}
          {view === "input" && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="text-center mb-8">
                <div className="w-16 h-16 rounded-2xl bg-accent/10 border border-accent/20 flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8 text-accent" />
                </div>
                <h2 className="text-xl font-display font-semibold text-foreground mb-2">上传投资笔记</h2>
                <p className="text-sm text-muted-foreground max-w-md mx-auto">
                  支持文字、图片、PDF、Word 等格式，AI 将解析并生成结构化投资决策看板
                </p>
              </div>

              <div>
                <label className="text-xs text-muted-foreground mb-1.5 block">粘贴投资笔记文字（可选）</label>
                <textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder="在此粘贴投资随笔、研报内容，或直接上传文件..."
                  rows={6}
                  className="w-full bg-card border border-border rounded-xl p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:border-primary/50 transition-colors"
                  style={{ fontFamily: "var(--font-body)" }}
                />
              </div>

              <div
                onClick={() => {
                  if (!user) { setAuthOpen(true); return; }
                  fileRef.current?.click();
                }}
                className="border-2 border-dashed border-border rounded-xl p-8 text-center cursor-pointer hover:border-primary/40 transition-colors group"
              >
                {uploading ? (
                  <Loader2 className="w-8 h-8 text-muted-foreground animate-spin mx-auto" />
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-muted-foreground group-hover:text-primary transition-colors mx-auto mb-2" />
                    <p className="text-sm text-muted-foreground">点击上传文件</p>
                    <p className="text-[10px] text-muted-foreground mt-1">支持 PDF、Word、图片、TXT（最大 10MB）</p>
                  </>
                )}
              </div>
              <input ref={fileRef} type="file" accept={ACCEPTED} multiple onChange={handleFileSelect} className="hidden" />

              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-3 bg-card border border-border rounded-lg px-3 py-2">
                      {att.type.startsWith("image/") ? (
                        <img src={att.url} alt={att.name} className="w-10 h-10 rounded object-cover" />
                      ) : (
                        <div className="w-10 h-10 rounded bg-muted flex items-center justify-center">
                          <FileText className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                      <span className="text-sm text-foreground flex-1 truncate">{att.name}</span>
                      <button onClick={() => removeAtt(i)} className="text-muted-foreground hover:text-destructive transition-colors">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleParse}
                disabled={(!textInput.trim() && !attachments.length) || parsing}
                className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center justify-center gap-2"
              >
                {parsing ? <Loader2 className="w-4 h-4 animate-spin" /> : <ClipboardList className="w-4 h-4" />}
                开始解析
              </button>
            </div>
          )}

          {/* RESULT VIEW */}
          {view === "result" && (
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => { setView("input"); setResult(""); setParsedJson(null); }} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-semibold text-foreground flex-1">解析结果</h2>
                {result && !parsing && user && (
                  <button
                    onClick={handleSave}
                    disabled={saving || !!savedNoteId}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                    {savedNoteId ? "已保存" : "保存"}
                  </button>
                )}
              </div>

              {parsing && !result && (
                <div className="flex items-center justify-center h-40">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              )}

              {result && !parsing && parsedJson ? (
                <ParsedDashboard
                  markdown={reportMarkdown(result)}
                  parsedJson={parsedJson}
                  noteId={savedNoteId || undefined}
                  userId={user?.id}
                />
              ) : result ? (
                <div className={`chat-markdown text-sm bg-card border border-border rounded-xl p-5 min-h-[200px] ${parsing ? "typing-cursor" : ""}`}>
                  <ReactMarkdown>{result}</ReactMarkdown>
                </div>
              ) : null}
            </div>
          )}

          {/* HISTORY VIEW */}
          {view === "history" && (
            <div className="max-w-2xl mx-auto">
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setView("input")} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <h2 className="text-sm font-semibold text-foreground flex-1">解析历史</h2>
              </div>
              {loadingHistory ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : notes.length === 0 ? (
                <p className="text-center text-muted-foreground text-sm py-12">暂无历史记录</p>
              ) : (
                <div className="space-y-2">
                  {notes.map((n) => (
                    <div
                      key={n.id}
                      className="flex items-center gap-3 bg-card border border-border rounded-lg px-4 py-3 hover:border-primary/30 transition-colors cursor-pointer group"
                      onClick={() => { setSelectedNote(n); setView("detail"); }}
                    >
                      <FileText className="w-5 h-5 text-muted-foreground flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {new Date(n.created_at).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteNote(n.id); }}
                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition-all"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DETAIL VIEW */}
          {view === "detail" && selectedNote && (
            <div className="max-w-3xl mx-auto">
              <div className="flex items-center gap-2 mb-4">
                <button onClick={() => setView("history")} className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="flex-1 min-w-0">
                  <h2 className="text-sm font-semibold text-foreground truncate">{selectedNote.title}</h2>
                  <p className="text-[10px] text-muted-foreground">
                    {new Date(selectedNote.created_at).toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <button
                  onClick={() => deleteNote(selectedNote.id)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-destructive hover:bg-secondary transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              {selectedNote.parsed_json ? (
                <ParsedDashboard
                  markdown={selectedNote.parsed_markdown.replace(/```json\s*[\s\S]*?```\s*/, "").trim()}
                  parsedJson={selectedNote.parsed_json}
                  noteId={selectedNote.id}
                  userId={user?.id}
                />
              ) : (
                <div className="chat-markdown text-sm bg-card border border-border rounded-xl p-5">
                  <ReactMarkdown>{selectedNote.parsed_markdown}</ReactMarkdown>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} onAuth={handleAuth} />
    </>
  );
}
