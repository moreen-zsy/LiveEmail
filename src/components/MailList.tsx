import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import {
  Archive,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Flag,
  Inbox,
  Loader2,
  Mail,
  MailOpen,
  Paperclip,
  Rows2,
  ShieldAlert,
  Star,
  Trash2,
} from "lucide-react";
import { mailApi } from "@/lib/api";
import type { MessageQuery } from "@/lib/types";
import { useAppStore, toast } from "@/store/app";
import { useLayoutStore } from "@/store/layout";
import { cn, formatMailDate, senderLabel } from "@/lib/utils";
import { LayoutMenu } from "@/components/LayoutMenu";

const PAGE_SIZE = 200;
const CARD_WIDTH = 320;
const CARD_GAP = 8;

interface MailListProps {
  /** 左右布局时的列表宽度 */
  width: number;
  /** 当前窗口下允许的最大列表宽度 */
  maxWidth: number;
  /** 上下布局时的列表高度 */
  height: number;
  /** 当前窗口下允许的最大列表高度 */
  maxHeight: number;
  /** 上下布局时是否铺满宽度 */
  stacked?: boolean;
}

export function MailList({
  width,
  maxWidth,
  height,
  maxHeight,
  stacked = false,
}: MailListProps) {
  const {
    accountId,
    folderId,
    selectedId,
    search,
    unreadOnly,
    flaggedOnly,
    hasAttachment,
    selection,
    selectMessage,
    toggleSelection,
    setSelection,
    clearSelection,
    setUnreadOnly,
    setFlaggedOnly,
    setHasAttachment,
    setSearch,
  } = useAppStore();
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState(search);
  const [busy, setBusy] = useState(false);
  const parentRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, setSearch]);

  useEffect(() => {
    setSearchInput(search);
  }, [search]);

  const query: MessageQuery = useMemo(
    () => ({
      account_id: accountId,
      folder_id: folderId,
      unified: true,
      search: search || null,
      unread_only: unreadOnly,
      flagged_only: flaggedOnly,
      has_attachment: hasAttachment,
      limit: PAGE_SIZE,
      offset: 0,
    }),
    [accountId, folderId, search, unreadOnly, flaggedOnly, hasAttachment],
  );

  const { data, isLoading, isFetching, error } = useQuery({
    queryKey: ["messages", query],
    queryFn: () => mailApi.list(query),
    refetchOnWindowFocus: false,
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 78,
    overscan: 8,
    enabled: !stacked,
  });

  // 上下布局时列表改为横向卡片带，避免在很矮的区域里继续纵向无限滚动
  const carousel = useVirtualizer({
    count: items.length,
    getScrollElement: () => carouselRef.current,
    estimateSize: () => CARD_WIDTH + CARD_GAP,
    horizontal: true,
    overscan: 4,
    enabled: stacked,
  });

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["messages"] });
    void queryClient.invalidateQueries({ queryKey: ["folders"] });
    void queryClient.invalidateQueries({ queryKey: ["unread"] });
  };

  const handleSelect = async (id: number, isRead: boolean) => {
    selectMessage(id);
    if (!isRead) {
      try {
        await mailApi.setFlags({ message_ids: [id], read: true });
        invalidate();
        void queryClient.invalidateQueries({ queryKey: ["message", id] });
      } catch {
        // 标记已读失败不阻断阅读
      }
    }
  };

  const runFlags = async (read?: boolean, flagged?: boolean) => {
    const ids = selection.size
      ? [...selection]
      : selectedId
        ? [selectedId]
        : [];
    if (!ids.length) return;
    setBusy(true);
    try {
      const result = await mailApi.setFlags({
        message_ids: ids,
        read,
        flagged,
      });
      toast.success(result.message);
      clearSelection();
      invalidate();
      ids.forEach((id) =>
        queryClient.invalidateQueries({ queryKey: ["message", id] }),
      );
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  };

  const runMove = async (action: "archive" | "delete" | "junk") => {
    const ids = selection.size
      ? [...selection]
      : selectedId
        ? [selectedId]
        : [];
    if (!ids.length) return;
    if (action === "delete") {
      const ok = window.confirm(`确定删除选中的 ${ids.length} 封邮件吗？`);
      if (!ok) return;
    }
    setBusy(true);
    try {
      const result = await mailApi.move({
        message_ids: ids,
        target_folder_id: null,
        action,
      });
      toast.success(result.message);
      clearSelection();
      selectMessage(null);
      invalidate();
    } catch (e) {
      toast.error(String(e));
    } finally {
      setBusy(false);
    }
  };

  const allSelected = items.length > 0 && items.every((m) => selection.has(m.id));
  const orientation = useLayoutStore((state) => state.orientation);
  const toggleOrientation = useLayoutStore((state) => state.toggleOrientation);
  const columns = orientation === "columns";

  // 横向卡片带：把滚轮纵向滚动转成横向滚动
  useEffect(() => {
    if (!stacked) return;
    const element = carouselRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      element.scrollLeft += event.deltaY;
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, [stacked]);

  // 选中邮件不在可视范围时，把卡片滚到中间
  useEffect(() => {
    if (!stacked || selectedId == null) return;
    const index = items.findIndex((message) => message.id === selectedId);
    if (index < 0) return;
    carousel.scrollToIndex(index, { align: "center", behavior: "smooth" });
  }, [stacked, selectedId, items, carousel]);

  const scrollCards = (direction: 1 | -1) => {
    const element = carouselRef.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth * 0.85,
      behavior: "smooth",
    });
  };

  const handleCarouselKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    if (!items.length) return;
    event.preventDefault();
    const current = items.findIndex((message) => message.id === selectedId);
    const base = current >= 0 ? current : 0;
    const nextIndex = Math.min(
      items.length - 1,
      Math.max(0, base + (event.key === "ArrowRight" ? 1 : -1)),
    );
    const next = items[nextIndex];
    void handleSelect(next.id, next.is_read);
  };

  return (
    <section
      className="plush-panel flex shrink-0 flex-col overflow-hidden"
      style={stacked ? { height, width: "100%" } : { width }}
    >
      <div className="plush-seam-bottom relative flex h-14 items-center gap-2 px-3">
        <div className="relative flex-1">
          <span className="plush-icon plush-icon-mint pointer-events-none absolute top-1/2 left-1.5 size-6 -translate-y-1/2">
            <Mail className="size-3.5" />
          </span>
          <input
            id="mail-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="搜索主题、发件人、正文…"
            className="plush-input h-9 w-full pr-3 pl-10 text-sm"
          />
        </div>
        {isFetching && (
          <Loader2 className="text-muted-foreground size-4 shrink-0 animate-spin" />
        )}
        <button
          type="button"
          title={columns ? "切换为上下布局" : "切换为左右布局"}
          aria-label={columns ? "切换为上下布局" : "切换为左右布局"}
          onClick={() => {
            toggleOrientation();
            toast.info(columns ? "已切换为上下布局" : "已切换为左右布局");
          }}
          className="plush-icon-btn size-7 shrink-0"
        >
          {columns ? (
            <Rows2 className="size-3.5" />
          ) : (
            <Columns2 className="size-3.5" />
          )}
        </button>
        <LayoutMenu
          width={width}
          maxWidth={maxWidth}
          height={height}
          maxHeight={maxHeight}
        />
      </div>

      <div className="flex items-center gap-1.5 px-3 py-2">
        <FilterChip active={unreadOnly} onClick={() => setUnreadOnly(!unreadOnly)}>
          未读
        </FilterChip>
        <FilterChip active={flaggedOnly} onClick={() => setFlaggedOnly(!flaggedOnly)}>
          星标
        </FilterChip>
        <FilterChip
          active={hasAttachment}
          onClick={() => setHasAttachment(!hasAttachment)}
        >
          附件
        </FilterChip>
        <div className="ml-auto flex items-center gap-1">
          {stacked && (
            <>
              <IconBtn title="向前翻" onClick={() => scrollCards(-1)}>
                <ChevronLeft className="size-4" />
              </IconBtn>
              <IconBtn title="向后翻" onClick={() => scrollCards(1)}>
                <ChevronRight className="size-4" />
              </IconBtn>
            </>
          )}
          <span className="plush-tag plush-tag-cream mr-1 tabular-nums">
            {total} 封
          </span>
        </div>
      </div>

      {selection.size > 0 ? (
        <div className="plush-seam-bottom relative flex items-center gap-1 px-3 py-2 text-sm">
          <span className="plush-tag plush-tag-pink px-2">
            已选 {selection.size} 封
          </span>
          <div className="ml-auto flex items-center gap-1">
            <IconBtn title="归档" onClick={() => void runMove("archive")}>
              <Archive className="size-4" />
            </IconBtn>
            <IconBtn title="标记垃圾" onClick={() => void runMove("junk")}>
              <ShieldAlert className="size-4" />
            </IconBtn>
            <IconBtn title="删除" onClick={() => void runMove("delete")}>
              <Trash2 className="size-4" />
            </IconBtn>
            <IconBtn title="标为已读" onClick={() => void runFlags(true)}>
              <MailOpen className="size-4" />
            </IconBtn>
            <IconBtn title="标为未读" onClick={() => void runFlags(false)}>
              <Mail className="size-4" />
            </IconBtn>
            <IconBtn title="星标" onClick={() => void runFlags(undefined, true)}>
              <Star className="size-4" />
            </IconBtn>
            <button onClick={clearSelection} className="plush-chip ml-1">
              取消
            </button>
          </div>
        </div>
      ) : (
        <div className="plush-seam-bottom relative flex items-center gap-2 px-3 py-2">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => {
              if (allSelected) clearSelection();
              else setSelection(items.map((m) => m.id));
            }}
            className="size-3.5 accent-[#a8d8c0]"
          />
          <span className="text-muted-foreground text-xs">全选</span>
          {busy && <Loader2 className="size-3.5 animate-spin" />}
        </div>
      )}

      {stacked ? (
        <div
          ref={carouselRef}
          tabIndex={0}
          onKeyDown={handleCarouselKeyDown}
          className="mail-carousel min-h-0 flex-1 overflow-x-auto overflow-y-hidden px-2 py-1 outline-none"
        >
          {isLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 p-6 text-sm">
              <Loader2 className="size-4 animate-spin" />
              正在加载邮件…
            </div>
          ) : error ? (
            <div className="text-destructive p-6 text-sm">{String(error)}</div>
          ) : items.length === 0 ? (
            <EmptyList searching={Boolean(search)} compact />
          ) : (
            <div
              style={{
                width: carousel.getTotalSize(),
                height: "100%",
                position: "relative",
              }}
            >
              {carousel.getVirtualItems().map((card) => {
                const message = items[card.index];
                return (
                  <div
                    key={message.id}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: card.size - CARD_GAP,
                      height: "100%",
                      transform: `translateX(${card.start}px)`,
                    }}
                  >
                    <MessageCard
                      message={message}
                      active={selectedId === message.id}
                      checked={selection.has(message.id)}
                      onToggle={() => toggleSelection(message.id)}
                      onOpen={() => void handleSelect(message.id, message.is_read)}
                      showAccount={!accountId}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div ref={parentRef} className="min-h-0 flex-1 overflow-y-auto py-1">
          {isLoading ? (
            <div className="text-muted-foreground flex items-center gap-2 p-6 text-sm">
              <Loader2 className="size-4 animate-spin" />
              正在加载邮件…
            </div>
          ) : error ? (
            <div className="text-destructive p-6 text-sm">{String(error)}</div>
          ) : items.length === 0 ? (
            <EmptyList searching={Boolean(search)} />
          ) : (
            <div
              style={{ height: virtualizer.getTotalSize(), position: "relative" }}
            >
              {virtualizer.getVirtualItems().map((row) => {
                const message = items[row.index];
                return (
                  <div
                    key={message.id}
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: row.size,
                      transform: `translateY(${row.start}px)`,
                    }}
                  >
                    <MessageRow
                      message={message}
                      active={selectedId === message.id}
                      checked={selection.has(message.id)}
                      onToggle={() => toggleSelection(message.id)}
                      onOpen={() => void handleSelect(message.id, message.is_read)}
                      showAccount={!accountId}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function MessageRow({
  message,
  active,
  checked,
  onToggle,
  onOpen,
  showAccount,
}: {
  message: import("@/lib/types").MessageSummary;
  active: boolean;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
  showAccount: boolean;
}) {
  return (
    <div
      onClick={onOpen}
      className={cn(
        "plush-patch mail-row flex cursor-pointer gap-2 px-3 py-2",
        active && "is-active",
        !message.is_read && !active && "mail-row-unread",
      )}
    >
      <div className="flex items-start pt-1">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          onClick={(e) => e.stopPropagation()}
          className="size-3.5 accent-[#a8d8c0]"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {!message.is_read && <span className="pixel-dot" />}
          <span
            className={cn(
              "truncate text-sm",
              message.is_read ? "font-normal" : "font-bold",
            )}
          >
            {senderLabel(message.from_name, message.from_addr)}
          </span>
          {message.is_flagged && (
            <Flag className="size-3 shrink-0 fill-[var(--plush-gold)] text-[var(--plush-gold-deep)]" />
          )}
          {message.has_attachment && (
            <Paperclip className="text-muted-foreground size-3 shrink-0" />
          )}
          <span className="text-muted-foreground ml-auto shrink-0 text-xs">
            {formatMailDate(message.date)}
          </span>
        </div>
        <div
          className={cn(
            "truncate text-sm",
            message.is_read ? "" : "font-semibold",
          )}
        >
          {message.subject || "(无主题)"}
        </div>
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <span className="truncate">{message.preview || "—"}</span>
          {showAccount && (
            <span className="plush-tag plush-tag-cream ml-auto shrink-0 px-1">
              {message.account_email}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageCard({
  message,
  active,
  checked,
  onToggle,
  onOpen,
  showAccount,
}: {
  message: import("@/lib/types").MessageSummary;
  active: boolean;
  checked: boolean;
  onToggle: () => void;
  onOpen: () => void;
  showAccount: boolean;
}) {
  return (
    <div
      onClick={onOpen}
      className={cn(
        "mail-card plush-patch flex h-full cursor-pointer flex-col gap-1 px-3 py-2",
        active && "is-active",
        !message.is_read && !active && "mail-row-unread",
      )}
    >
      <div className="flex items-center gap-1.5">
        <input
          type="checkbox"
          checked={checked}
          onChange={onToggle}
          onClick={(e) => e.stopPropagation()}
          className="size-3.5 shrink-0 accent-[#a8d8c0]"
        />
        {!message.is_read && <span className="pixel-dot" />}
        <span
          className={cn(
            "truncate text-sm",
            message.is_read ? "font-normal" : "font-bold",
          )}
        >
          {senderLabel(message.from_name, message.from_addr)}
        </span>
        {message.is_flagged && (
          <Flag className="size-3 shrink-0 fill-[var(--plush-gold)] text-[var(--plush-gold-deep)]" />
        )}
        {message.has_attachment && (
          <Paperclip className="text-muted-foreground size-3 shrink-0" />
        )}
        <span className="text-muted-foreground ml-auto shrink-0 text-xs">
          {formatMailDate(message.date)}
        </span>
      </div>
      <div
        className={cn(
          "line-clamp-2 text-sm leading-snug",
          message.is_read ? "" : "font-semibold",
        )}
      >
        {message.subject || "(无主题)"}
      </div>
      <div className="text-muted-foreground line-clamp-2 text-xs leading-snug">
        {message.preview || "—"}
      </div>
      {showAccount && (
        <span className="plush-tag plush-tag-cream mt-auto max-w-full self-start truncate px-1 text-[11px]">
          {message.account_email}
        </span>
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button onClick={onClick} className={cn("plush-chip", active && "is-active")}>
      {children}
    </button>
  );
}

function IconBtn({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button title={title} onClick={onClick} className="plush-icon-btn size-7">
      {children}
    </button>
  );
}

function EmptyList({
  searching,
  compact = false,
}: {
  searching: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 px-6 text-center",
        compact ? "py-6" : "py-16",
      )}
    >
      <span
        className={cn(
          "plush-icon plush-icon-taro mb-1",
          compact ? "size-8" : "size-12",
        )}
      >
        <Inbox className={compact ? "size-4" : "size-5"} />
      </span>
      <p className="plush-embroidery text-sm font-bold">
        {searching ? "没有匹配的邮件" : "这里还没有邮件"}
      </p>
      <p className="text-muted-foreground text-xs">
        {searching ? "换个关键词，或清除筛选条件" : "点击左上角同步按钮拉取邮件"}
      </p>
    </div>
  );
}
