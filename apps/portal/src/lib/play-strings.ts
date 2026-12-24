/**
 * The words of the play page's shell, in the language of the game on it (GameManifest.language).
 * The rest of the portal is English. The page sets `<html lang>`, and scripts/play-page.ts reads
 * it back to pick the same words.
 */
export interface PlayStrings {
  pageTitle: (title: string) => string;
  back: string;
  /** Read after "Back", so the link says where it goes. */
  backTo: (title: string) => string;
  sound: string;
  pause: string;
  loading: string;
  failed: string;
  failedHelp: string;
  retry: string;
  backToGame: (title: string) => string;
  paused: string;
  resume: string;
  leave: string;
  cantSave: string;
  away: string;
}

export const PLAY_STRINGS: Record<'en' | 'vi', PlayStrings> = {
  en: {
    pageTitle: (title) => `Play ${title}`,
    back: 'Back',
    backTo: (title) => ` to ${title}`,
    sound: 'Sound',
    pause: 'Pause',
    loading: 'Loading the game…',
    failed: 'This game failed to load.',
    failedHelp: 'Check your connection, then try again. Your saved progress is safe.',
    retry: 'Try again',
    backToGame: (title) => `Back to ${title}`,
    paused: 'Paused',
    resume: 'Resume',
    leave: 'Leave the game',
    cantSave: "Progress can't be saved in this browser.",
    away: 'The game paused while you were away.',
  },
  vi: {
    pageTitle: (title) => `Chơi ${title}`,
    back: 'Quay lại',
    backTo: (title) => ` trang ${title}`,
    sound: 'Âm thanh',
    pause: 'Tạm dừng',
    loading: 'Đang tải trò chơi…',
    failed: 'Không tải được trò chơi.',
    failedHelp: 'Kiểm tra kết nối mạng rồi thử lại. Tiến trình đã lưu vẫn an toàn.',
    retry: 'Thử lại',
    backToGame: (title) => `Quay lại trang ${title}`,
    // A non-breaking space: "tạm dừng" is one word, so a narrow heading keeps it whole.
    paused: 'Đã tạm\u00a0dừng',
    resume: 'Chơi tiếp',
    leave: 'Rời trò chơi',
    cantSave: 'Trình duyệt này không lưu được tiến trình.',
    away: 'Trò chơi đã tạm dừng khi bạn rời đi.',
  },
};

/** The shell's words for a page in `lang`: English unless the game says otherwise. */
export const playStrings = (lang: string | undefined): PlayStrings =>
  PLAY_STRINGS[lang === 'vi' ? 'vi' : 'en'];
