/** Every text in the game, in Vietnamese. See en.ts. */
import type { Texts } from './en.ts';

export const vi: Texts = {
  title: 'Inner Journey',
  pitch: 'Đi ngược một dòng sông yên tĩnh, và để lại vài điều phía sau.',
  language: 'Ngôn ngữ',
  begin: 'Bắt đầu',
  continue: 'Đi tiếp',
  breathe: 'Ngồi thở',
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
  scene:
    'Dòng sông. W, A, S, D để đi, phím mũi tên để nhìn quanh, E để dùng thứ ở gần, Esc để tạm dừng.',
  areas: {
    shore: 'Bến Thức Giấc',
    path: 'Lối Thì Thầm',
    river: 'Dòng Sông Trôi',
    falls: 'Thác Lặng',
  },
  hints: {
    look: {
      keys: 'Nhìn quanh: bấm vào cảnh rồi di chuột, hoặc dùng phím mũi tên',
      touch: 'Nhìn quanh: kéo ngón tay trên cảnh',
    },
    walk: {
      keys: 'Đi: W, A, S, D. Giữ Shift để đi nhanh',
      touch: 'Đi: đẩy cần gạt bên trái',
    },
    light: {
      keys: 'Có gì đó phát sáng cạnh khúc gỗ dạt, phía bên phải bạn',
      touch: 'Có gì đó phát sáng cạnh khúc gỗ dạt, phía bên phải bạn',
    },
  },
  prompts: {
    fragments: {
      boat: 'Nhặt chiếc thuyền giấy',
      letter: 'Nhặt lá thư',
      key: 'Nhặt chiếc chìa khoá nhỏ',
      watch: 'Nhặt chiếc đồng hồ',
      cup: 'Nhặt chiếc cốc',
    },
    stones: {
      ripple: 'Chạm vào phiến đá khắc gợn nước',
      leaf: 'Chạm vào phiến đá khắc chiếc lá',
      wave: 'Chạm vào phiến đá khắc con sóng',
    },
    crystal: 'Xoay viên pha lê',
    keepsakes: {
      swing: 'Nhìn chiếc xích đu',
      chair: 'Nhìn chiếc ghế',
      ribbons: 'Nhìn những dải lụa',
    },
    gates: {
      stones: 'Nhìn xuống nước',
      mist: 'Nhìn vào màn sương',
      bridge: 'Nhìn sang bên kia',
      arch: 'Nhìn cổng vòm',
    },
    seats: {
      breathing: 'Ngồi xuống và thở',
      leaf: 'Ngồi xuống và thả một chiếc lá',
    },
  },
  fragments: {
    boat: {
      name: 'Chiếc thuyền giấy',
      line: 'Ai đó gấp nó rất cẩn thận, rồi không bao giờ thả nó trôi.',
    },
    letter: {
      name: 'Lá thư chưa gửi',
      line: 'Từng chữ vẫn còn đây. Chỉ lý do để gửi là không còn nữa.',
    },
    key: {
      name: 'Chiếc chìa khoá nhỏ',
      line: 'Cánh cửa nó từng mở đã mất từ lâu. Nó vẫn vừa lòng bàn tay.',
    },
    watch: {
      name: 'Chiếc đồng hồ đã dừng',
      line: 'Kim đồng hồ dừng lại. Dòng sông thì không.',
    },
    cup: { name: 'Chiếc cốc trống', line: 'Giờ nó có chỗ cho một điều gì đó.' },
  },
  keep: 'Giữ lấy',
  guide: {
    shore: 'Chào buổi sáng. Không có gì phải vội.',
    path: 'Người ta để lại nhiều thứ ở đây. Không phải đánh mất, chỉ là đặt xuống.',
    stones: 'Chúng luôn lên tiếng theo cùng một thứ tự.',
    light: 'Ánh sáng đi theo hướng ta xoay. Hãy bắt đầu từ viên đầu tiên.',
    falls: 'Cuối con đường lại là đầu dòng sông.',
  },
  keepsakes: {
    swing: 'Nó vẫn khẽ đung đưa, như thể ai đó vừa đứng dậy.',
    chair: 'Người từng ngồi đây chắc cũng không vội.',
    ribbons: 'Mỗi dải được buộc vì một ai đó. Gió đi qua tất cả.',
  },
  closed: {
    stones:
      'Dưới nước có những phiến đá phẳng đang chờ. Thứ ở cạnh khúc gỗ dạt có thể đánh thức chúng.',
    mist: 'Trong đó có bậc thang. Mỗi thứ bạn tìm thấy làm sương mỏng đi một chút.',
    bridge: 'Một hòn đảo, mà không có lối sang. Có lẽ ba phiến đá đứng kia biết.',
    arch: 'Dây leo khép kín cổng vòm. Chúng sẽ nhường lối cho ánh sáng.',
  },
  opened: {
    stones: 'Từng phiến đá một nhô lên khỏi mặt nước.',
    mist: 'Sương tan. Những bậc thang vẫn ở đây từ đầu.',
    bridge: 'Từ ba nốt nhạc, một cây cầu ánh sáng lớn dần.',
    arch: 'Ánh sáng chạy dọc cổng vòm, và dây leo lùi lại.',
  },
  sitting: {
    notNow: 'Để sau',
    showTime: 'Hiện thời gian còn lại',
    left: 'Còn lại',
    end: 'Dừng ở đây',
  },
  breathing: {
    name: 'Thở cùng dòng sông',
    text: 'Thở theo ánh sáng, hoặc không cần theo. Cứ thở theo nhịp của bạn. Nếu thấy choáng, hãy thở bình thường.',
    howLong: 'Trong bao lâu',
    minutes: { 1: '1 phút', 2: '2 phút', 3: '3 phút', 5: '5 phút' },
    in: 'Hít vào',
    out: 'Thở ra',
  },
  leaf: {
    name: 'Để nó trôi',
    text: 'Chọn một chiếc lá. Nó có thể mang một từ, hoặc không mang gì cả.',
    carries: 'Chiếc lá mang theo',
    words: {
      worry: 'Lo lắng',
      regret: 'Tiếc nuối',
      expectation: 'Kỳ vọng',
      attachment: 'Níu giữ',
    },
    none: 'Không gì cả',
    write: 'Một hai dòng, nếu bạn muốn',
    note: 'Tối đa 500 ký tự. Những dòng này không được lưu ở đâu cả: chúng đi cùng chiếc lá.',
    go: 'Thả lá',
    lines: {
      first: 'Bạn không cần đẩy. Dòng sông đang mang nó đi.',
      second: 'Bạn có thể nhìn nó trôi mà không cần đi theo.',
      third: 'Nó vẫn có thể quan trọng. Chỉ là lúc này bạn không cầm nó.',
    },
  },
  reflection: {
    questions: {
      breathing: 'Lúc này bạn nhận thấy điều gì?',
      leaf: 'Hôm nay bạn sẵn lòng buông điều gì?',
    },
    after: {
      breathing: 'Bạn có thể ngồi lại bất cứ khi nào bạn muốn.',
      leaf: 'Chiếc lá trôi tiếp theo dòng sông.',
    },
    note: 'Tối đa 500 ký tự. Nếu bạn lưu, chúng chỉ nằm trong trình duyệt này, và trong file nếu bạn xuất tiến trình.',
    save: 'Lưu',
    without: 'Đi tiếp, không lưu',
    goOn: 'Đi tiếp',
    full: 'Trình duyệt này đã giữ 200 dòng suy ngẫm, không còn chỗ cho dòng mới. Những gì bạn đã viết vẫn còn nguyên ở đây.',
    saved: 'Đã lưu, chỉ trong trình duyệt này.',
  },
  skip: 'Bỏ qua',
  graphics: 'Đồ hoạ',
  qualities: { auto: 'Tự động', low: 'Thấp', medium: 'Vừa', high: 'Cao' },
};
