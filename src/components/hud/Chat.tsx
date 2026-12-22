import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Mic, Send, Square } from "lucide-react";

export type ChatMessage = { author: string; text?: string; audio?: string };
export function Chat({
  author,
  onlineMessages,
  sendOnline,
}: {
  author: string;
  onlineMessages?: ChatMessage[];
  sendOnline?: (message: Record<string, unknown>) => void;
}) {
  const [localMessages, setMessages] = useState<ChatMessage[]>([]);
  const messages = onlineMessages ?? localMessages;
  const [draft, setDraft] = useState("");
  const [recording, setRecording] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);
  const urls = useRef<string[]>([]);
  const alive = useRef(true);
  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recorder.current?.stream.getTracks().forEach((track) => track.stop());
      urls.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);
  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages]);

  async function toggleMic() {
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
      return;
    }
    setError("");
    if (
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setError("Mic cần HTTPS hoặc localhost và trình duyệt hỗ trợ ghi âm.");
      return;
    }
    setRequesting(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      const capture = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      const parts: BlobPart[] = [];
      const limit = window.setTimeout(() => {
        if (capture.state === "recording") capture.stop();
      }, 30000);
      capture.ondataavailable = (event) => {
        if (event.data.size) parts.push(event.data);
      };
      capture.onstop = () => {
        window.clearTimeout(limit);
        capture.stream.getTracks().forEach((track) => track.stop());
        if (!alive.current) return;
        setRecording(false);
        if (!parts.length) return;
        const blob = new Blob(parts, { type: capture.mimeType });
        if (sendOnline) {
          if (blob.size > 1024 * 1024) {
            setError("Tin thoại vượt giới hạn 1 MB.");
            return;
          }
          const reader = new FileReader();
          reader.onload = () => {
            if (alive.current)
              sendOnline({ type: "chat", audio: reader.result });
          };
          reader.readAsDataURL(blob);
          return;
        }
        const url = URL.createObjectURL(blob);
        urls.current.push(url);
        setMessages((items) => [...items, { author, audio: url }]);
      };
      recorder.current = capture;
      capture.start();
      setRecording(true);
    } catch (cause) {
      stream?.getTracks().forEach((track) => track.stop());
      if (alive.current)
        setError(
          cause instanceof DOMException && cause.name === "NotAllowedError"
            ? "Hãy cấp quyền mic trong trình duyệt để ghi âm."
            : "Không mở được mic. Hãy kiểm tra thiết bị đầu vào.",
        );
    } finally {
      if (alive.current) setRequesting(false);
    }
  }

  function send(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim()) return;
    if (sendOnline) sendOnline({ type: "chat", text: draft.trim() });
    else setMessages((items) => [...items, { author, text: draft.trim() }]);
    setDraft("");
  }

  return (
    <aside className="chat-panel" aria-label="Trò chuyện">
      <header>
        <MessageCircle size={17} aria-hidden="true" />
        <div>
          <strong>Trò chuyện</strong>
          <small>{sendOnline ? "Phòng bạn bè" : "Ván chơi trên máy này"}</small>
        </div>
      </header>
      <div ref={thread} className="chat-messages" aria-live="polite">
        {messages.length === 0 && (
          <p className="chat-empty">Gửi lời chúc cho bàn chơi 🎄</p>
        )}
        {messages.map((message, index) => (
          <div className="chat-message" key={index}>
            <b>{message.author}</b>
            {message.text && <p>{message.text}</p>}
            {message.audio && (
              <audio controls src={message.audio} preload="metadata" />
            )}
          </div>
        ))}
      </div>
      {(error || recording) && (
        <p className="chat-status" role="status">
          {error || "Đang ghi âm · tối đa 30 giây"}
        </p>
      )}
      <form onSubmit={send}>
        <button
          type="button"
          className={recording ? "plain-icon recording" : "plain-icon"}
          aria-label={recording ? "Dừng và gửi ghi âm" : "Bật mic"}
          disabled={requesting}
          onClick={() => void toggleMic()}
        >
          {recording ? <Square size={17} /> : <Mic size={18} />}
        </button>
        <input
          aria-label="Tin nhắn"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Nhắn gì đó…"
          maxLength={400}
        />
        <button
          type="submit"
          className="plain-icon"
          aria-label="Gửi tin nhắn"
          disabled={!draft.trim()}
        >
          <Send size={18} />
        </button>
      </form>
    </aside>
  );
}
