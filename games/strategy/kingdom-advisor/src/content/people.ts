/** Four events about the people and their faith. */
import type { CouncilEvent } from './types.ts';

export const PEOPLE: readonly CouncilEvent[] = [
  {
    id: 'fever',
    kind: 'people',
    domain: 'people',
    title: 'Dịch sốt ở Cảng Muối',
    text: 'Một cơn sốt bùng lên ở khu bến tàu của Cảng Muối. Tàu từ Sael vẫn vào mỗi ngày.',
    from: 1,
    fact: {
      chance: 0.45,
      reveal: ['Dịch đang lan rộng.', 'Chỉ là sốt đầm lầy như mọi mùa hè, rồi tự qua.'],
    },
    options: [
      {
        id: 'close',
        label: 'Đóng cảng',
        decree: 'đóng Cảng Muối cho đến khi dịch qua',
        now: { gold: -250, relations: { sael: -3 } },
        ifTrue: { happiness: 2, stability: 4 },
        ifFalse: { happiness: -4 },
        outcome: [
          'Đóng cảng đã chặn được dịch ngay tại Cảng Muối.',
          'Cảng bị đóng vì một cơn sốt đằng nào cũng tự hết.',
        ],
      },
      {
        id: 'physicians',
        label: 'Cử thầy thuốc',
        decree: 'cử thầy thuốc triều đình đến Cảng Muối',
        now: { gold: -120 },
        ifTrue: { happiness: -3, stability: -4 },
        ifFalse: { happiness: 4 },
        outcome: [
          'Thầy thuốc quá ít, và dịch lan rộng.',
          'Phố nào cũng gửi lời cảm ơn thầy thuốc.',
        ],
      },
      {
        id: 'pray',
        label: 'Cầu nguyện ở đền',
        decree: 'làm lễ cầu an cho Cảng Muối ở đền',
        now: { gold: -40 },
        ifTrue: { happiness: -8, stability: -8 },
        ifFalse: { happiness: 2 },
        outcome: [
          'Dịch đã lan đến Vương Cốc.',
          'Dịch qua đi, và người ta nhớ đến những lời cầu nguyện.',
        ],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['close', 'pray'],
        says: [
          'Người bệnh đổ về từ khắp các phố. Đóng cảng trước khi dịch đến Vương Cốc.',
          'Chỉ là sốt đầm lầy như mọi mùa hè. Cứ cầu nguyện, rồi sẽ qua.',
        ],
      },
      {
        who: 'odran',
        backs: ['pray', 'pray'],
        says: 'Cầu nguyện chẳng tốn gì. Đóng cảng thì tốn cả gia tài.',
      },
      {
        who: 'tomas',
        backs: ['physicians', 'physicians'],
        says: 'Cử thầy thuốc đi. Dân bến cảng cần được chữa, không phải bị nhốt.',
      },
    ],
    principle: 'base-rates',
    lesson:
      'Phần lớn sốt mùa hè rồi sẽ qua. Giáo sĩ nghe được chuyện phố phường, và biết khi nào một cơn sốt khác thường.',
  },
  {
    id: 'festival',
    kind: 'people',
    domain: 'people',
    title: 'Lễ hội ở đền',
    text: 'Giáo mẫu Ancel xin triều đình chi cho một lễ hội mùa đông ở đền: 200 đồng vàng, kèm bánh mì cho mọi nhà.',
    seasons: ['autumn', 'winter'],
    fact: {
      chance: 0.5,
      reveal: [
        'Dân đang mệt mỏi, và lễ hội đã vực họ dậy.',
        'Dân vốn đã yên vui, có lễ hội hay không cũng vậy.',
      ],
    },
    options: [
      {
        id: 'festival',
        label: 'Chi cho lễ hội',
        decree: 'chi cho lễ hội mùa đông của đền',
        now: { gold: -200, happiness: 4 },
        ifTrue: { stability: 7 },
        outcome: [
          'Lễ hội đã vực dậy một vương quốc mệt mỏi.',
          'Một lễ hội đẹp, chủ yếu cho đền thờ.',
        ],
      },
      {
        id: 'villages',
        label: 'Thay bằng tiệc ở mỗi làng',
        decree: 'chi tiền mở tiệc ở mỗi làng',
        now: { gold: -120, happiness: 3 },
        ifTrue: { stability: 2 },
        ifFalse: { happiness: 2 },
        outcome: [
          'Tiệc làng có giúp, nhưng làng xóm mong nhiều hơn.',
          'Làng nào cũng có tiệc, còn đền thờ thì hờn dỗi.',
        ],
      },
      {
        id: 'none',
        label: 'Năm nay không tổ chức',
        decree: 'năm nay không mở lễ hội',
        ifTrue: { happiness: -5 },
        outcome: ['Mùa đông dài hơn bao giờ hết.', 'Chẳng ai nhớ đến nó, trừ đền thờ.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['festival', 'festival'],
        says: 'Dân cần lễ hội của đền hơn bao giờ hết.',
      },
      {
        who: 'tomas',
        backs: ['villages', 'villages'],
        says: 'Đừng làm ở đền. Đem tiệc về từng làng, nơi dân đang sống.',
      },
      {
        who: 'wren',
        backs: ['festival', 'none'],
        says: [
          'Quán rượu nào ở Vương Cốc cũng đang xì xầm bất mãn.',
          'Các quán rượu đang vui vẻ. Ngoài đền thờ, chẳng ai đòi lễ hội.',
        ],
      },
    ],
    principle: 'gain',
    lesson:
      'Phương thuốc nào của Giáo sĩ cũng có đền thờ trong đó. Đôi khi nó vẫn là phương thuốc đúng.',
  },
  {
    id: 'preacher',
    kind: 'people',
    domain: 'people',
    title: 'Người giảng đạo lang thang',
    text: 'Một người giảng đạo ở Bến Sông lớn tiếng đả kích thuế của triều đình vào mỗi phiên chợ.',
    from: 3,
    fact: {
      chance: 0.45,
      reveal: ['Nửa vùng Bến Sông đã kéo đến nghe.', 'Chỉ có dăm ba kẻ say đứng nghe.'],
    },
    options: [
      {
        id: 'arrest',
        label: 'Bắt giam',
        decree: 'bắt giam người giảng đạo',
        ifTrue: { happiness: -6, stability: -6 },
        ifFalse: { happiness: -1 },
        outcome: [
          'Việc bắt giữ biến người giảng đạo thành kẻ tử vì đạo.',
          'Chợ lặng đi, và chẳng ai nhớ đến người đó.',
        ],
      },
      {
        id: 'hear',
        label: 'Mời vào triều, lắng nghe',
        decree: 'mời người giảng đạo vào triều, nghe xem có điều gì muốn nói',
        now: { gold: -50 },
        ifTrue: { happiness: 5, stability: 3 },
        ifFalse: { happiness: -2 },
        outcome: [
          'Triều đình biết lắng nghe, và dân Bến Sông ghi nhận.',
          'Triều đình dựng sân khấu cho một kẻ chẳng ai theo.',
        ],
      },
      {
        id: 'ignore',
        label: 'Mặc kệ',
        decree: 'để mặc người giảng đạo',
        ifTrue: { stability: -5 },
        outcome: ['Người theo đạo đông lên suốt cả mùa.', 'Người đó cứ giảng, chẳng ai nghe.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['arrest', 'arrest'],
        says: 'Kẻ đó còn giảng chống cả đền thờ. Bắt nó im đi.',
      },
      {
        who: 'wren',
        backs: ['hear', 'ignore'],
        says: [
          'Phiên chợ nào cũng có nửa vùng Bến Sông đến nghe.',
          'Chỉ giảng cho dăm ba kẻ say. Cứ kệ đi.',
        ],
      },
      {
        who: 'tomas',
        backs: ['hear', 'ignore'],
        says: [
          'Nông dân đang nghe người đó. Hãy nghe điều họ đang nghe.',
          'Cứ để nói. Chẳng ai nghe đâu.',
        ],
      },
    ],
    principle: 'dissent',
    lesson: 'Nghe ý kiến trái chiều tốn rất ít. Bịt miệng nó có thể phải trả giá đắt.',
  },
  {
    id: 'guilds',
    kind: 'people',
    domain: 'people',
    title: 'Đặc quyền của phường hội',
    text: 'Các phường hội ở Vương Cốc xin đặc quyền tự định giá. Họ dâng triều đình khoản phí 200 đồng vàng.',
    from: 6,
    fact: {
      chance: 0.5,
      reveal: ['Các phường hội đã tăng giá.', 'Các phường hội giữ giá phải chăng.'],
    },
    options: [
      {
        id: 'grant',
        label: 'Ban đặc quyền',
        decree: 'ban đặc quyền cho các phường hội',
        now: { gold: 200, set: ['charter'] },
        ifTrue: { happiness: -10, stability: -3 },
        ifFalse: { happiness: 3, gold: 100 },
        outcome: ['Giá bánh mì tăng gấp đôi.', 'Phường hội giữ lời, và buôn bán phát đạt.'],
      },
      {
        id: 'year',
        label: 'Ban trong một năm',
        decree: 'ban đặc quyền cho các phường hội trong một năm',
        now: { gold: 80 },
        ifTrue: { happiness: -4 },
        ifFalse: { happiness: 1 },
        outcome: [
          'Giá tăng, nhưng sang năm đặc quyền hết hạn.',
          'Một năm tốt đẹp. Đặc quyền có thể được gia hạn.',
        ],
      },
      {
        id: 'refuse',
        label: 'Từ chối',
        decree: 'từ chối đặc quyền của các phường hội',
        now: { happiness: -2 },
        outcome: [
          'Phường hội hờn dỗi, và giá vẫn đứng yên.',
          'Phường hội hờn dỗi, và giá phải chăng vẫn chẳng được ghi thành luật.',
        ],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['grant', 'grant'],
        says: 'Phí đặc quyền là hai trăm đồng. Nhận đi.',
      },
      {
        who: 'ancel',
        backs: ['year', 'grant'],
        says: [
          'Phường làm bánh đã bàn chuyện tăng gấp đôi giá bánh mì.',
          'Các phường hội đã giữ giá phải chăng suốt một đời người.',
        ],
      },
      {
        who: 'tomas',
        backs: ['refuse', 'refuse'],
        says: 'Giá cả xưa nay vẫn định ngoài chợ. Cứ giữ như vậy.',
      },
    ],
    principle: 'undo',
    lesson: 'Đặc quyền một năm còn thu lại được. Đặc quyền vĩnh viễn thì không.',
  },
];
