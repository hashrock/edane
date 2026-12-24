import { useState } from "react";
import { useAnchoredPopover } from "./useAnchoredPopover";
import ConfirmDialog from "./ConfirmDialog";
import { GlobeIcon, LinkIcon, LockIcon } from "./icons";
import { privateNoteCopyReason } from "../application/publicNoteLink";
import { t } from "../application/i18n";
import { useLocale } from "./useLocale";

interface Props {
  isPublic: boolean;
  /** Called with the newly chosen publicity when the user picks an option. */
  onChange: (next: boolean) => void;
  /**
   * 「リンクをコピー」を押したときのハンドラ。未指定なら項目自体を出さない
   * （共有できるURLが無い＝未保存ノート/ゲスト）。指定した場合、非公開の間は
   * 無効化して理由を見せる（{@link privateNoteCopyReason}）。
   */
  onCopyLink?: () => void;
  /**
   * 「公開ページを開く」を押したときのハンドラ（新しいタブで閲覧ページを開く）。
   * onCopyLink と同じ条件で並び、非公開の間は無効化する。共有した相手に
   * どう見えるかを自分で確かめる導線（usertest #6）。
   */
  onOpenPublicPage?: () => void;
}

// label はカタログキー（描画時に t() で解決 — 言語切り替えに追従する）。
const OPTIONS = [
  { value: false, label: "privateLabel", icon: <LockIcon width="15" height="15" /> },
  { value: true, label: "publicLabel", icon: <GlobeIcon width="15" height="15" /> },
] as const;

/**
 * Publicity selector rendered as a dropdown (replaces the old "公開する"
 * checkbox). The trigger shows the current state; the menu lists both options
 * with a check next to the active one. The top-layer popover + anchor
 * positioning mechanics live in {@link useAnchoredPopover}.
 *
 * Switching to public asks for confirmation first — it is the one choice here
 * that exposes the note to anyone with the link (usertest #14). Switching
 * back to private is immediate.
 *
 * `onCopyLink` / `onOpenPublicPage` を渡すと、公開状態の下に「リンクをコピー」
 * 「公開ページを開く」が並ぶ。共有できるかどうかは公開状態そのものなので、
 * 共有動線もこのメニューに同居させている。
 */
export default function PublicityDropdown({
  isPublic,
  onChange,
  onCopyLink,
  onOpenPublicPage,
}: Props) {
  useLocale(); // 言語切り替えで再レンダー（t() の購読）
  const menu = useAnchoredPopover("down");
  const [confirmPublic, setConfirmPublic] = useState(false);

  const shareItem =
    "flex w-full items-start gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:text-slate-400 disabled:hover:bg-transparent";

  return (
    <>
      <button
        type="button"
        ref={menu.triggerRef}
        popoverTarget={menu.popId}
        style={menu.triggerStyle}
        aria-label={isPublic ? t("publicLabel") : t("privateLabel")}
        className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
        <span className="text-slate-500">
          {isPublic ? (
            <GlobeIcon width="15" height="15" />
          ) : (
            <LockIcon width="15" height="15" />
          )}
        </span>
        <span className="hidden md:inline">
          {isPublic ? t("publicLabel") : t("privateLabel")}
        </span>
        <span
          className={`text-xs text-slate-500 transition-transform ${
            menu.open ? "rotate-180" : ""
          }`}
        >
          ▾
        </span>
      </button>
      <div
        ref={menu.popoverRef}
        id={menu.popId}
        popover="auto"
        onToggle={menu.handleToggle}
        style={menu.popoverStyle}
        className="min-w-[160px] overflow-hidden rounded-lg border border-slate-200 bg-white p-1 shadow-xl"
      >
        {OPTIONS.map((opt) => (
          <button
            key={String(opt.value)}
            type="button"
            data-testid={opt.value ? "publicity-public" : "publicity-private"}
            onClick={() => {
              menu.popoverRef.current?.hidePopover();
              if (opt.value === isPublic) return;
              if (opt.value) setConfirmPublic(true);
              else onChange(false);
            }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <span className="text-slate-500">{opt.icon}</span>
            <span className="flex-1">{t(opt.label)}</span>
            {opt.value === isPublic && <span className="text-slate-900">✓</span>}
          </button>
        ))}
        {(onCopyLink || onOpenPublicPage) && (
          <div className="my-1 border-t border-slate-200" role="separator" />
        )}
        {onCopyLink && (
          <button
            type="button"
            disabled={!isPublic}
            data-testid="copy-link"
            onClick={() => {
              menu.popoverRef.current?.hidePopover();
              onCopyLink();
            }}
            className={shareItem}
          >
            <span className="mt-px text-slate-500">
              <LinkIcon width="15" height="15" />
            </span>
            <span className="flex-1">
              {t("copyLinkLabel")}
              {!isPublic && (
                <span className="mt-0.5 block text-[11px] text-slate-400">
                  {privateNoteCopyReason()}
                </span>
              )}
            </span>
          </button>
        )}
        {onOpenPublicPage && (
          <button
            type="button"
            disabled={!isPublic}
            data-testid="open-public-page"
            onClick={() => {
              menu.popoverRef.current?.hidePopover();
              onOpenPublicPage();
            }}
            className={shareItem}
          >
            <span className="mt-px text-slate-500">
              <GlobeIcon width="15" height="15" />
            </span>
            <span className="flex-1">{t("openPublicPage")}</span>
          </button>
        )}
      </div>
      <ConfirmDialog
        open={confirmPublic}
        title={t("publishConfirmTitle")}
        message={t("publishConfirmMessage")}
        confirmLabel={t("publishConfirmLabel")}
        onConfirm={() => {
          setConfirmPublic(false);
          onChange(true);
        }}
        onCancel={() => setConfirmPublic(false)}
      />
    </>
  );
}
