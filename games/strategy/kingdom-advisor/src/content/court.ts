/**
 * The council, the neighbours, the principles the Chronicle names, and the titles a reign can
 * end with. docs/kingdom-advisor-concept.md, "The council" and "Scoring and outcomes".
 */
import type { Advisor, Neighbour, Principle, Title } from './types.ts';

/**
 * Six advisors. Each is reliable in their own domain and less so elsewhere; Wren is middling
 * everywhere. Their agendas are written into the events, as advice that doesn't change with
 * what they believe.
 */
export const ADVISORS: readonly Advisor[] = [
  {
    id: 'odran',
    name: 'Odran',
    role: 'Thủ quỹ',
    wants: 'một ngân khố đầy ắp',
    reliability: { gold: 0.85, food: 0.5, war: 0.45, neighbours: 0.55, people: 0.35 },
  },
  {
    id: 'brenna',
    name: 'Brenna',
    role: 'Thống chế',
    wants: 'một đội quân lớn hơn',
    reliability: { gold: 0.4, food: 0.45, war: 0.85, neighbours: 0.35, people: 0.4 },
  },
  {
    id: 'ilse',
    name: 'Ilse',
    role: 'Sứ thần',
    wants: 'hoà bình, và uy tín với láng giềng',
    reliability: { gold: 0.55, food: 0.45, war: 0.45, neighbours: 0.8, people: 0.55 },
  },
  {
    id: 'tomas',
    name: 'Tomas',
    role: 'Quản gia',
    wants: 'kho thóc đầy và thôn quê yên ổn',
    reliability: { gold: 0.5, food: 0.85, war: 0.45, neighbours: 0.4, people: 0.6 },
  },
  {
    id: 'ancel',
    name: 'Giáo mẫu Ancel',
    role: 'Giáo sĩ',
    wants: 'thêm ảnh hưởng cho đền thờ',
    reliability: { gold: 0.4, food: 0.55, war: 0.4, neighbours: 0.5, people: 0.8 },
  },
  {
    id: 'wren',
    name: 'Wren',
    role: 'Trưởng thám báo',
    wants: 'được triều đình cần đến',
    reliability: { gold: 0.65, food: 0.65, war: 0.65, neighbours: 0.65, people: 0.65 },
  },
];

export const NEIGHBOURS: readonly Neighbour[] = [
  {
    id: 'sael',
    name: 'Sael',
    character: 'Nền cộng hoà của những thương nhân sông nước. Giữ lời, và giữ sổ sách rất kỹ.',
    relation: 80,
    trade: true,
    tradeIncome: 120,
  },
  {
    id: 'kerrowan',
    name: 'Kerrowan',
    character:
      'Vương quốc của chủ ngân hàng và vườn nho. Ai cũng cho vay, và không quên khoản nào.',
    relation: 60,
    trade: false,
    tradeIncome: 60,
  },
  {
    id: 'dunmarch',
    name: 'Dunmarch',
    character: 'Các bộ tộc miền đồi dưới một thủ lĩnh. Kiêu hãnh, nghèo, và ở ngay sát nách.',
    relation: 30,
    trade: false,
    tradeIncome: 80,
  },
];

export const PRINCIPLES: readonly Principle[] = [
  { id: 'gain', name: 'Hỏi xem cố vấn được lợi gì' },
  { id: 'second-order', name: 'Nhìn xa hơn hệ quả đầu tiên' },
  { id: 'opportunity-cost', name: 'Chọn gì cũng mất thứ mình không chọn' },
  { id: 'undo', name: 'Biết quyết định nào còn đảo ngược được' },
  { id: 'base-rates', name: 'Hỏi xem chuyện này thường xảy ra đến đâu' },
  { id: 'sunk-cost', name: 'Tiền đã chi thì đã mất' },
  { id: 'dissent', name: 'Lắng nghe ý kiến trái chiều' },
];

/** In the order they're checked: the first that fits is the reign's title. */
export const TITLES: readonly Title[] = [
  {
    id: 'overthrown',
    name: 'Người bị lật đổ',
    epitaph: 'Ổn định tan tành, và dân chúng phá cổng thành.',
    rule: 'Ổn định về 0.',
  },
  {
    id: 'bankrupt',
    name: 'Người mắc nợ',
    epitaph: 'Hai mùa liền kho rỗng, và triều thần theo các chủ ngân hàng mà đi.',
    rule: 'Ngân khố còn nợ khi kết thúc hai mùa liên tiếp.',
  },
  {
    id: 'golden',
    name: 'Người hoàng kim',
    epitaph: 'Làm đầy ngân khố, rồi đếm lại lần nữa.',
    rule: 'Kết thúc với từ 2.500 đồng vàng trở lên.',
  },
  {
    id: 'beloved',
    name: 'Người được dân yêu',
    epitaph: 'Dân chúng hát ca ngợi người trị vì này, và hát thật lòng.',
    rule: 'Lòng dân kết thúc từ 70 trở lên.',
  },
  {
    id: 'iron',
    name: 'Người sắt đá',
    epitaph: 'Giữ đội quân mạnh nhất Halvorne từng có.',
    rule: 'Quân lực kết thúc từ 80 trở lên.',
  },
  {
    id: 'peacemaker',
    name: 'Người giữ hoà bình',
    epitaph: 'Để lại ba láng giềng hoà thuận, và biên cương yên tĩnh.',
    rule: 'Cả ba láng giềng từ thân thiện trở lên, và nạn cướp từ mức 1 trở xuống.',
  },
  {
    id: 'prudent',
    name: 'Người cẩn trọng',
    epitaph: 'Nghe mọi tiếng nói, và hỏi từng người muốn gì.',
    rule: 'Ít nhất 60% lời khuyên bạn làm theo đã đúng, và ổn định kết thúc từ 55 trở lên.',
  },
  {
    id: 'steady',
    name: 'Người vững vàng',
    epitaph: 'Mười hai mùa không một lần gục ngã.',
    rule: 'Ổn định kết thúc từ 50 trở lên.',
  },
  {
    id: 'lucky',
    name: 'Người may mắn',
    epitaph: 'Giữ được ngai vàng, dù chẳng ai hiểu bằng cách nào.',
    rule: 'Mọi triều đại khác trụ đủ mười hai mùa.',
  },
];
