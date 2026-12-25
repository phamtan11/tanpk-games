/** Every text in the game, in Vietnamese. See en.ts. */
import type { Texts } from './en.ts';

export const vi: Texts = {
  title: 'Inner Journey',
  pitch: 'Đi ngược một dòng sông yên tĩnh, và để lại vài điều phía sau.',
  language: 'Ngôn ngữ',
  begin: 'Bắt đầu',
  continue: 'Đi tiếp',
  toTitle: 'Về màn hình đầu',
  loading: 'Đang tải dòng sông…',
  failed:
    'Không tải được dòng sông. Kiểm tra kết nối mạng rồi thử lại. Chuyến đi của bạn vẫn an toàn.',
  retry: 'Thử lại',
  unsupported:
    'Chuyến đi cần WebGL 2, mà trình duyệt này không có. Chrome, Edge, Firefox hoặc Safari bản mới thì có.',
  lost: {
    title: 'Hình ảnh đã dừng lại',
    text: 'Thiết bị cần bộ nhớ đồ hoạ cho việc khác. Chuyến đi của bạn vẫn an toàn.',
    carryOn: 'Đi tiếp',
  },
  early: 'Bản dựng sớm. Hiện mới chỉ có bầu trời.',
};
