/**
 * The words of the play page's shell, in the language of the game on it. The rest of the portal
 * is English. A game in one language (GameManifest.language) has its page built in that language.
 * A game with two (GameManifest.translations) has it built in English, and scripts/play-page.ts
 * puts the player's language in when the page starts, and again whenever they switch: every
 * element with `data-shell-word="resume"` gets the string of that name.
 */
import type { Language } from '@tanpk-games/platform';
import { SITE_NAME } from '../site.ts';

export interface PlayStrings {
  /** The page's <title>. */
  pageTitle: string;
  back: string;
  /** Read after "Back", so the link says where it goes. */
  backTo: string;
  sound: string;
  pause: string;
  loading: string;
  failed: string;
  failedHelp: string;
  retry: string;
  backToGame: string;
  paused: string;
  resume: string;
  leave: string;
  cantSave: string;
  away: string;
}

const STRINGS: Record<Language, (title: string) => PlayStrings> = {
  en: (title) => ({
    pageTitle: `Play ${title}: ${SITE_NAME}`,
    back: 'Back',
    backTo: ` to ${title}`,
    sound: 'Sound',
    pause: 'Pause',
    loading: 'Loading the game…',
    failed: 'This game failed to load.',
    failedHelp: 'Check your connection, then try again. Your saved progress is safe.',
    retry: 'Try again',
    backToGame: `Back to ${title}`,
    paused: 'Paused',
    resume: 'Resume',
    leave: 'Leave the game',
    cantSave: "Progress can't be saved in this browser.",
    away: 'The game paused while you were away.',
  }),
  vi: (title) => ({
    pageTitle: `Chơi ${title}: ${SITE_NAME}`,
    back: 'Quay lại',
    backTo: ` trang ${title}`,
    sound: 'Âm thanh',
    pause: 'Tạm dừng',
    loading: 'Đang tải trò chơi…',
    failed: 'Không tải được trò chơi.',
    failedHelp: 'Kiểm tra kết nối mạng rồi thử lại. Tiến trình đã lưu vẫn an toàn.',
    retry: 'Thử lại',
    backToGame: `Quay lại trang ${title}`,
    // A non-breaking space: "tạm dừng" is one word, so a narrow heading keeps it whole.
    paused: 'Đã tạm\u00a0dừng',
    resume: 'Chơi tiếp',
    leave: 'Rời trò chơi',
    cantSave: 'Trình duyệt này không lưu được tiến trình.',
    away: 'Trò chơi đã tạm dừng khi bạn rời đi.',
  }),
};

export const playStrings = (language: Language, title: string): PlayStrings =>
  STRINGS[language](title);
