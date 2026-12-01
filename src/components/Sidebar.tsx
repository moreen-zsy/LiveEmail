import { useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  FileText,
  Folder as FolderIcon,
  Inbox,
  Mail,
  PenSquare,
  Plus,
  RefreshCw,
  Send,
  Settings,
  ShieldAlert,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import type { Account, Folder } from "@/lib/types";
import { mailApi } from "@/lib/api";
import { useAppStore, toast } from "@/store/app";
import { cn } from "@/lib/utils";

interface Props {
  accounts: Account[];
  folders: Folder[];
  syncing: boolean;
  onSync: () => void;
}

const KIND_ORDER: Record<string, number> = {
  inbox: 0,
  drafts: 1,
  sent: 2,
  archive: 3,
  junk: 4,
  trash: 5,
  other: 6,
};

function FolderIconFor({ kind }: { kind: string }) {
  switch (kind) {
    case "inbox":
      return <Inbox className="size-3 shrink-0" />;
    case "drafts":
      return <FileText className="size-3 shrink-0" />;
    case "sent":
      return <Send className="size-3 shrink-0" />;
    case "archive":
      return <Archive className="size-3 shrink-0" />;
    case "junk":
      return <ShieldAlert className="size-3 shrink-0" />;
    case "trash":
      return <Trash2 className="size-3 shrink-0" />;
    default:
      return <FolderIcon className="size-3 shrink-0" />;
  }
}

export function Sidebar({ accounts, folders, syncing, onSync }: Props) {
  const {
    view,
    accountId,
    folderId,
    selectAccount,
    selectFolder,
    setView,
    openCompose,
    setShowDrafts,
  } = useAppStore();

  const queryClient = useQueryClient();
  const activeAccount = accounts.find((a) => a.id === accountId) ?? null;

  const createFolder = async () => {
    if (!accountId) return;
    const name = window.prompt("新建文件夹名称");
    if (!name?.trim()) return;
    try {
      await mailApi.createFolder(accountId, name.trim());
      await queryClient.invalidateQueries({ queryKey: ["folders"] });
      toast.success("文件夹已创建");
    } catch (e) {
      toast.error(String(e));
    }
  };

  const removeFolder = async (folder: Folder) => {
    if (!window.confirm(`确定删除文件夹「${folder.name}」吗？`)) return;
    try {
      await mailApi.deleteFolder(folder.account_id, folder.id);
      await queryClient.invalidateQueries({ queryKey: ["folders"] });
      toast.success("文件夹已删除");
    } catch (e) {
      toast.error(String(e));
    }
  };
  const visibleFolders = useMemo(() => {
    if (!accountId) return [];
    return [...folders]
      .filter((f) => f.account_id === accountId)
      .sort(
        (a, b) =>
          (KIND_ORDER[a.kind] ?? 9) - (KIND_ORDER[b.kind] ?? 9) ||
          a.name.localeCompare(b.name),
      );
  }, [folders, accountId]);

  const inboxUnread = (id: number) =>
    folders
      .filter((f) => f.account_id === id && f.kind === "inbox")
      .reduce((sum, f) => sum + f.unread_count, 0);

  const totalUnread = folders.reduce((sum, f) => sum + f.unread_count, 0);

  return (
    <aside className="plush-panel relative flex w-[248px] shrink-0 flex-col overflow-hidden p-2.5">
      <div className="pixel-banner relative z-10 flex h-[72px] items-center gap-2.5 px-2.5">
        <span className="plush-icon plush-icon-gold plush-doll size-9">
          <Mail className="size-[18px]" />
        </span>
        <div className="min-w-0">
          <div className="plush-embroidery truncate text-[24px] leading-none tracking-wide">
            LiveEmail
          </div>
          <div className="text-muted-foreground text-xs tracking-[0.12em]">
            16-BIT 像素邮箱
          </div>
        </div>
        <button
          onClick={onSync}
          disabled={syncing}
          className="plush-icon-btn ml-auto size-8"
          title="立即同步"
        >
          <RefreshCw className={cn("size-4", syncing && "animate-spin")} />
        </button>
      </div>

      <div className="px-1 pt-2">
        <button
          onClick={() => openCompose({ mode: "new", accountId })}
          className="plush-btn plush-btn-mint h-10 w-full px-4 text-sm"
        >
          <PenSquare className="size-4" />
          写邮件
          <span className="plush-button-deco ml-auto" aria-hidden />
        </button>
      </div>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        <SidebarNavItem
          active={view === "mail" && !accountId && !folderId}
          onClick={() => selectAccount(null)}
          icon={<Inbox className="size-3.5" />}
          label="统一收件箱"
          count={totalUnread}
          tone="mint"
        />

        <div className="text-muted-foreground mt-4 px-3 text-xs tracking-wider">
          账户
        </div>
        <div className="mt-1.5 flex flex-col gap-1">
          {accounts.map((account) => {
            const isActive =
              view === "mail" && accountId === account.id && folderId === null;
            const unread = inboxUnread(account.id);
            return (
              <SidebarNavItem
                key={account.id}
                active={isActive}
                onClick={() => selectAccount(account.id)}
                icon={<UserRound className="size-3.5" />}
                label={account.display_name || account.email}
                count={unread}
                title={`${account.email}${account.last_error ? `\n${account.last_error}` : ""}`}
                tone="taro"
              />
            );
          })}
        </div>

        {activeAccount && (
          <>
            <div className="mt-4 flex items-center px-3">
              <span className="text-muted-foreground text-xs tracking-wider">
                文件夹
              </span>
              <button
                onClick={() => void createFolder()}
                className="plush-icon-btn ml-auto size-5"
                title="新建文件夹"
              >
                <Plus className="size-3" />
              </button>
            </div>
            <div className="mt-1.5 flex flex-col gap-1">
              {visibleFolders.map((folder) => {
                const depth = Math.min(
                  folder.path
                    .split(folder.delimiter || "/")
                    .filter(Boolean).length - 1,
                  3,
                );
                const editable = folder.kind === "other";
                const active = folderId === folder.id;
                return (
                  <div
                    key={folder.id}
                    className={cn(
                      "plush-patch group flex h-8 items-center gap-2 pr-1.5 text-sm",
                      active && "is-active font-semibold",
                    )}
                    style={{ paddingLeft: 6 + depth * 12 }}
                  >
                    <button
                      onClick={() => selectFolder(folder.account_id, folder.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <span
                        className={cn(
                          "plush-icon size-5",
                          active ? "plush-icon-pink" : "plush-icon-taro",
                        )}
                      >
                        <FolderIconFor kind={folder.kind} />
                      </span>
                      <span className="truncate">{folder.name}</span>
                      {folder.unread_count > 0 && (
                        <span className="plush-tag plush-tag-cream ml-auto tabular-nums">
                          {folder.unread_count > 99 ? "99+" : folder.unread_count}
                        </span>
                      )}
                    </button>
                    {editable && (
                      <button
                        onClick={() => void removeFolder(folder)}
                        className="plush-icon-btn hidden size-5 group-hover:inline-flex"
                        title="删除文件夹"
                      >
                        <X className="size-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <div className="px-1 py-2">
        <PixelPostcard />
      </div>

      <div className="plush-seam-top relative flex flex-col gap-1 px-1 pt-2">
        <SidebarNavItem
          onClick={() => setShowDrafts(true)}
          icon={<FileText className="size-3.5" />}
          label="草稿箱"
          tone="taro"
        />
        <SidebarNavItem
          active={view === "accounts"}
          onClick={() => setView("accounts")}
          icon={<UserRound className="size-3.5" />}
          label="账户管理"
          tone="pink"
        />
        <SidebarNavItem
          active={view === "settings"}
          onClick={() => setView("settings")}
          icon={<Settings className="size-3.5" />}
          label="设置"
          tone="mint"
        />
      </div>
    </aside>
  );
}

function SidebarNavItem({
  active = false,
  onClick,
  icon,
  label,
  count,
  title,
  tone = "taro",
}: {
  active?: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
  count?: number;
  title?: string;
  tone?: "mint" | "pink" | "taro";
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "plush-patch flex h-9 w-full items-center gap-2 px-2.5 text-sm",
        active && "is-active font-semibold",
      )}
    >
      <span
        className={cn(
          "plush-icon size-6",
          active
            ? "plush-icon-mint"
            : tone === "mint"
              ? "plush-icon-mint"
              : tone === "pink"
                ? "plush-icon-pink"
                : "plush-icon-taro",
        )}
      >
        {icon}
      </span>
      <span className="truncate">{label}</span>
      {count != null && count > 0 && (
        <span className="plush-tag plush-tag-cream ml-auto tabular-nums">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}

/* 侧栏底部的像素风景明信片 */
function PixelPostcard() {
  return (
    <div className="pixel-postcard w-full" aria-hidden>
      <svg viewBox="0 0 160 100" shapeRendering="crispEdges" role="presentation">
        <rect width="160" height="100" fill="#2b5262" />
        <rect y="0" width="160" height="16" fill="#1d3a4c" />
        <rect y="16" width="160" height="14" fill="#31586a" />
        <rect y="30" width="160" height="14" fill="#4c7683" />
        <rect y="44" width="160" height="12" fill="#7d9a94" />
        <rect y="56" width="160" height="10" fill="#c4b489" />

        <rect x="104" y="20" width="24" height="4" fill="#f9e6b2" />
        <rect x="98" y="24" width="36" height="18" fill="#f3d489" />
        <rect x="104" y="42" width="24" height="4" fill="#e7bb6d" />

        <rect x="16" y="20" width="22" height="4" fill="#e2e6d8" opacity="0.75" />
        <rect x="22" y="16" width="10" height="4" fill="#e2e6d8" opacity="0.75" />
        <rect x="126" y="38" width="18" height="4" fill="#e2e6d8" opacity="0.45" />

        <polygon
          points="0,72 18,44 30,58 44,38 60,60 74,50 88,66 104,48 120,64 136,54 152,70 160,64 160,100 0,100"
          fill="#43665e"
        />
        <polygon points="18,44 25,52 18,52" fill="#d5dcc5" />
        <polygon points="44,38 52,47 44,47" fill="#d5dcc5" />
        <polygon points="104,48 112,57 104,57" fill="#d5dcc5" />

        <polygon
          points="0,80 14,68 30,76 46,66 64,78 82,70 100,80 118,72 138,82 160,74 160,100 0,100"
          fill="#2f5049"
        />

        <rect y="82" width="160" height="18" fill="#3d5a3b" />
        <rect y="88" width="160" height="12" fill="#2f4730" />

        <rect x="70" y="88" width="9" height="2" fill="#c4a86b" />
        <rect x="75" y="90" width="9" height="2" fill="#c4a86b" />
        <rect x="80" y="92" width="9" height="2" fill="#c4a86b" />

        <Pine x={24} y={62} />
        <Pine x={37} y={70} />
        <Pine x={128} y={64} />
        <Pine x={141} y={72} />

        <rect x="86" y="26" width="3" height="1" fill="#1d2b33" />
        <rect x="82" y="24" width="3" height="1" fill="#1d2b33" />
        <rect x="92" y="22" width="3" height="1" fill="#1d2b33" />
      </svg>
      <span className="pixel-postcard-caption">SUNSET TRAIL</span>
    </div>
  );
}

function Pine({ x, y }: { x: number; y: number }) {
  return (
    <g fill="#1f3b2c">
      <polygon points={`${x},${y} ${x - 6},${y + 10} ${x + 6},${y + 10}`} />
      <polygon points={`${x},${y + 4} ${x - 8},${y + 15} ${x + 8},${y + 15}`} />
      <rect x={x - 1} y={y + 15} width="2" height="4" fill="#2a2418" />
    </g>
  );
}
