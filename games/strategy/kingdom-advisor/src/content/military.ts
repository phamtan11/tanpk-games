/** Six events about the army and the threats it faces. */
import type { CouncilEvent } from './types.ts';

export const MILITARY: readonly CouncilEvent[] = [
  {
    id: 'raiders',
    kind: 'military',
    domain: 'war',
    title: 'Quân cướp ở Trấn Bắc',
    text: 'Kỵ sĩ từ bên kia biên giới Dunmarch đã đốt ba trang trại ở Trấn Bắc. Dân làng muốn triều đình ra tay.',
    when: { threatAtLeast: ['raids', 2] },
    fact: {
      chance: 0.4,
      reveal: [
        'Quân cướp là một toán lính do thủ lĩnh Dunmarch phái đi.',
        'Quân cướp là dân chăn gia súc đói khát, bị chính bộ tộc ruồng bỏ.',
      ],
    },
    options: [
      {
        id: 'army',
        label: 'Đưa quân lên phía bắc',
        decree: 'đưa quân lên phía bắc truy quét quân cướp',
        now: { gold: -150 },
        ifTrue: { military: -4, threats: { raids: -2 }, relations: { dunmarch: -10 } },
        ifFalse: { military: -1, threats: { raids: -1 } },
        outcome: [
          'Quân ta đánh bật toán lính, và Dunmarch coi đó là sự sỉ nhục.',
          'Suốt cả mùa, quân ta đuổi theo đám người chăn gia súc khắp núi đồi.',
        ],
      },
      {
        id: 'grain',
        label: 'Gửi thóc và cho việc làm',
        decree: 'gửi thóc đến các làng biên giới, và cho quân cướp việc làm',
        now: { gold: -80, food: -1 },
        ifTrue: { threats: { raids: 1 }, happiness: -3 },
        ifFalse: { threats: { raids: -2 }, relations: { dunmarch: 5 }, happiness: 3 },
        outcome: [
          'Toán lính nhận thóc rồi vẫn đi cướp.',
          'Đám người chăn gia súc nhận việc, và nạn cướp dứt hẳn.',
        ],
      },
      {
        id: 'protest',
        label: 'Gửi thư phản đối thủ lĩnh Dunmarch',
        decree: 'gửi thư phản đối đến thủ lĩnh Dunmarch',
        ifTrue: { threats: { raids: -1 }, relations: { dunmarch: 2 } },
        ifFalse: { happiness: -3 },
        outcome: [
          'Bị nêu đích danh, thủ lĩnh gọi kỵ sĩ về.',
          'Thủ lĩnh không ngăn được những kẻ ngoài vòng pháp luật không nghe lệnh mình.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['army', 'army'],
        says: 'Đưa quân đi. Quân cướp chỉ hiểu gươm giáo.',
      },
      {
        who: 'ilse',
        backs: ['protest', 'protest'],
        says: 'Viết thư cho thủ lĩnh. Năm ngoái ông ta đã hứa giữ yên biên giới.',
      },
      {
        who: 'wren',
        backs: ['protest', 'grain'],
        says: [
          'Đám kỵ sĩ này mặc màu áo của thủ lĩnh. Cứ nêu đích danh là ông ta phải gọi về.',
          'Họ là dân chăn gia súc đói khát, không phải lính. Cho họ ăn là họ về.',
        ],
      },
    ],
    principle: 'dissent',
    lesson: 'Khi vấn đề nào cũng có người coi là chiến tranh, hãy hỏi nó còn có thể là gì khác.',
  },
  {
    id: 'pirates',
    kind: 'military',
    domain: 'war',
    title: 'Buồm lạ ngoài Cảng Muối',
    text: 'Người ta thấy buồm hải tặc ngoài khơi Cảng Muối. Tháng trước, hai tàu buôn đã bị cướp.',
    when: { threatAtLeast: ['pirates', 1] },
    fact: {
      chance: 0.55,
      reveal: ['Chỉ có vài chiếc tàu hải tặc.', 'Có cả chục chiếc tàu hải tặc.'],
    },
    options: [
      {
        id: 'galley',
        label: 'Đóng một chiến thuyền',
        decree: 'đóng một chiến thuyền ở Cảng Muối',
        now: { gold: -350 },
        ifTrue: { threats: { pirates: -1 } },
        ifFalse: { threats: { pirates: -3 }, gold: 200 },
        outcome: [
          'Cả một chiến thuyền, chỉ để đối phó mấy chiếc xuồng nhỏ.',
          'Chiến thuyền đánh tan hạm đội cướp và giành lại hàng hoá.',
        ],
      },
      {
        id: 'patrol',
        label: 'Nhờ hạm đội Sael tuần tra',
        decree: 'nhờ hạm đội Sael tuần tra Biển Hẹp',
        now: { relations: { sael: -3 } },
        ifTrue: { threats: { pirates: -2 } },
        ifFalse: { threats: { pirates: -1 }, gold: -100 },
        outcome: [
          'Tàu Sael đã đuổi được hải tặc.',
          'Tàu Sael quá ít để đương đầu với cả chục tàu cướp.',
        ],
      },
      {
        id: 'arm',
        label: 'Trang bị vũ khí cho tàu buôn',
        decree: 'cho phép tàu buôn tự trang bị vũ khí',
        now: { gold: -100 },
        ifTrue: { threats: { pirates: -1 } },
        ifFalse: { gold: -250, happiness: -2 },
        outcome: ['Tàu buôn có vũ khí là đủ.', 'Hải tặc cướp thêm ba tàu nữa.'],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['patrol', 'galley'],
        says: [
          'Chỉ vài tên cướp biển. Nhờ tàu Sael đuổi đi là được.',
          'Ngoài đó có cả chục cánh buồm. Ta cần chiến thuyền của riêng mình.',
        ],
      },
      {
        who: 'ilse',
        backs: ['patrol', 'patrol'],
        says: 'Nhờ Sael đi. Họ sẽ vui lòng giúp bạn bè.',
      },
      {
        who: 'odran',
        backs: ['arm', 'arm'],
        says: 'Để thương nhân tự vũ trang cho tàu của họ. Hàng là của họ mà.',
      },
    ],
    principle: 'base-rates',
    lesson:
      'Thống chế thường đoán đúng kẻ địch mạnh đến đâu, kể cả khi đang muốn có đội quân lớn hơn.',
  },
  {
    id: 'levies',
    kind: 'military',
    domain: 'war',
    title: 'Mộ binh cho phương bắc',
    text: 'Brenna xin mộ thêm quân ở phía bắc: hai trăm tay giáo, tuyển từ các làng và do triều đình trả lương.',
    from: 1,
    fact: {
      chance: 0.45,
      reveal: ['Năm đó Dunmarch đã đánh mạnh.', 'Dunmarch lục đục nội bộ, và chẳng ai kéo đến.'],
    },
    options: [
      {
        id: 'levies',
        label: 'Mộ binh',
        decree: 'mộ hai trăm tay giáo ở phía bắc',
        now: { gold: -200, happiness: -3 },
        later: { in: 2, effects: { military: 8 } },
        ifTrue: { stability: 4 },
        outcome: [
          'Phương bắc đứng vững khi Dunmarch kéo đến.',
          'Đám giáo binh đứng gác một biên giới yên ắng.',
        ],
      },
      {
        id: 'archers',
        label: 'Thuê cung thủ Bến Sông một mùa',
        decree: 'thuê cung thủ Bến Sông trong một mùa',
        now: { gold: -120, military: 3 },
        ifTrue: { stability: -3 },
        outcome: ['Cung thủ quá ít.', 'Đám cung thủ có một mùa nhàn hạ.'],
      },
      {
        id: 'garrisons',
        label: 'Tin vào các đồn quân',
        decree: 'giữ nguyên các đồn quân như hiện tại',
        ifTrue: { stability: -8, gold: -200 },
        outcome: [
          'Dunmarch chọc thủng phòng tuyến, và đốt sạch mùa màng.',
          'Chẳng ai kéo đến, và chẳng tốn đồng nào.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['levies', 'levies'],
        says: 'Mộ hai trăm tay giáo ở phía bắc. Thấy gươm giáo là chúng hết dám cướp.',
      },
      {
        who: 'wren',
        backs: ['levies', 'garrisons'],
        says: [
          'Thủ lĩnh Dunmarch đang gom hết kỵ sĩ lại.',
          'Dunmarch đang tự đấu đá lẫn nhau. Chẳng ai đến đâu.',
        ],
      },
      {
        who: 'odran',
        backs: ['garrisons', 'garrisons'],
        says: 'Các đồn quân đã tốn đủ tiền rồi.',
      },
    ],
    principle: 'gain',
    lesson: 'Trước khi trả tiền cho đội quân lớn hơn, hãy hỏi Thống chế được lợi gì từ đó.',
  },
  {
    id: 'deserters',
    kind: 'military',
    domain: 'war',
    title: 'Lính đào ngũ ở Vương Cốc',
    text: 'Hai mươi người lính đã bỏ đồn lâu đài. Họ nói đã hai mùa không được trả lương.',
    from: 2,
    fact: {
      chance: 0.5,
      reveal: [
        'Đội trưởng của họ đã ăn chặn tiền lương.',
        'Lương phát trễ vì ngân khố chậm chi, còn lính thì đã chán chiến tranh.',
      ],
    },
    options: [
      {
        id: 'hang',
        label: 'Trả lương, trừng phạt kẻ đào ngũ',
        decree: 'trả lương cho đồn quân, và trừng phạt kẻ đào ngũ',
        now: { gold: -150, happiness: -4, military: 2 },
        ifTrue: { military: -3 },
        ifFalse: { military: 2 },
        outcome: [
          'Tiền lương lại biến mất, và thêm người bỏ đi.',
          'Đồn quân được trả lương và ở lại.',
        ],
      },
      {
        id: 'audit',
        label: 'Tha cho họ, soát sổ đội trưởng',
        decree: 'tha cho lính đào ngũ, và soát sổ sách của đội trưởng',
        now: { gold: -150 },
        ifTrue: { gold: 200, military: 3 },
        ifFalse: { military: -2, stability: -2 },
        outcome: [
          'Soát sổ ra số lương bị ăn chặn, và lính quay về.',
          'Soát sổ không thấy gì, và việc tha bổng bị xem là yếu đuối.',
        ],
      },
      {
        id: 'release',
        label: 'Cho họ giải ngũ',
        decree: 'cho lính đào ngũ giải ngũ',
        now: { military: -5 },
        outcome: [
          'Đồn quân teo lại, còn kẻ trộm vẫn ăn cắp.',
          'Đồn quân teo lại, và quỹ lương cũng vậy.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['hang', 'hang'],
        says: 'Đào ngũ là đào ngũ. Trả lương cho người ở lại, và lấy chúng làm gương.',
      },
      {
        who: 'odran',
        backs: ['audit', 'release'],
        says: ['Sổ sách của đội trưởng không khớp.', 'Cho đi. Bớt miệng ăn, bớt quỹ lương.'],
      },
      {
        who: 'wren',
        backs: ['audit', 'release'],
        says: [
          'Có người thấy đội trưởng đang mua đất ở Cảng Muối.',
          'Đội trưởng là người ngay thẳng. Lính chỉ chán chiến tranh thôi.',
        ],
      },
    ],
    principle: 'second-order',
    lesson: 'Tìm ra nguyên nhân trước khi chọn hình phạt.',
  },
  {
    id: 'fort',
    kind: 'military',
    domain: 'war',
    title: 'Pháo đài dở dang',
    text: 'Đời trước đã khởi công một pháo đài đá ở Trấn Bắc. Đã đổ vào đó 600 đồng vàng, mới xong một nửa. Muốn hoàn thành phải chi thêm 500 đồng.',
    from: 3,
    when: { threatAtLeast: ['raids', 2] },
    fact: {
      chance: 0.5,
      reveal: [
        'Cướp phá cứ tiếp diễn, năm này qua năm khác.',
        'Thủ lĩnh Dunmarch giảng hoà với các tộc, và cướp phá dần tắt.',
      ],
    },
    options: [
      {
        id: 'finish',
        label: 'Xây cho xong',
        decree: 'hoàn thành pháo đài ở Trấn Bắc',
        now: { gold: -500, set: ['fort'] },
        later: { in: 2, effects: { military: 8, threats: { raids: -1 } } },
        ifTrue: { stability: 8, threats: { raids: -1 } },
        outcome: [
          'Pháo đài giữ vững phương bắc.',
          'Một pháo đài hoàn chỉnh, canh một biên giới yên ắng.',
        ],
      },
      {
        id: 'palisades',
        label: 'Cấp tiền cho làng dựng luỹ gỗ',
        decree: 'cấp tiền cho các làng phía bắc tự dựng luỹ gỗ',
        now: { gold: -150, happiness: 2 },
        ifTrue: { stability: -2 },
        ifFalse: { threats: { raids: -1 } },
        outcome: [
          'Luỹ gỗ không chống nổi một toán quân.',
          'Luỹ gỗ đủ chặn mấy đợt cướp cuối cùng.',
        ],
      },
      {
        id: 'leave',
        label: 'Bỏ dở',
        decree: 'bỏ dở pháo đài',
        ifTrue: { stability: -6, gold: -150 },
        outcome: [
          'Cướp phá tiếp diễn, và nửa cái pháo đài chẳng giúp được gì.',
          'Cướp phá đã dứt, và tiết kiệm được 500 đồng.',
        ],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['finish', 'finish'],
        says: 'Sáu trăm đồng đã nằm trong những bức tường đó. Làm cho xong việc đã khởi công.',
      },
      {
        who: 'odran',
        backs: ['leave', 'leave'],
        says: 'Không thêm một đồng nào cho đống đá đó nữa.',
      },
      {
        who: 'wren',
        backs: ['finish', 'leave'],
        says: [
          'Trai trẻ Dunmarch lớn lên cùng nghề cướp. Một năm chưa hết được đâu.',
          'Thủ lĩnh Dunmarch muốn hoà trước mùa đông. Cướp phá sẽ dừng.',
        ],
      },
    ],
    principle: 'sunk-cost',
    lesson:
      'Xây hay không thì 600 đồng cũng đã mất rồi. Câu hỏi duy nhất là hoàn thành pháo đài sẽ mua được gì.',
  },
  {
    id: 'mercenaries',
    kind: 'military',
    domain: 'war',
    title: 'Gươm cho thuê',
    text: 'Một toán lính đánh thuê đóng trại ngoài Vương Cốc. Đội trưởng đề nghị phục vụ một năm với giá 350 đồng vàng.',
    from: 4,
    fact: {
      chance: 0.5,
      reveal: [
        'Toán quân trung thành với bất cứ ai trả tiền.',
        'Toán quân từng bán đứng chủ trước.',
      ],
    },
    options: [
      {
        id: 'year',
        label: 'Thuê một năm',
        decree: 'thuê toán lính đánh thuê một năm',
        now: { gold: -350, military: 12 },
        ifTrue: { stability: 10, threats: { border: -1 } },
        ifFalse: { military: -12, gold: -200, stability: -6 },
        outcome: [
          'Toán quân phục vụ tốt cả năm.',
          'Toán quân bỏ đi trong đêm, ôm theo rương lương.',
        ],
      },
      {
        id: 'season',
        label: 'Thuê thử một mùa',
        decree: 'thuê thử toán lính đánh thuê một mùa',
        now: { gold: -120, military: 6 },
        ifTrue: { stability: 3 },
        ifFalse: { military: -6, gold: -100 },
        outcome: [
          'Một mùa tốt đẹp. Thuê cả năm thì còn tốt hơn.',
          'Hết một mùa họ rời đi, và mang theo ít hơn.',
        ],
      },
      {
        id: 'away',
        label: 'Đuổi đi',
        decree: 'đuổi toán lính đánh thuê đi',
        outcome: ['Một toán quân trung thành đã sang phục vụ Sael.', 'Họ bỏ đi lừa người khác.'],
      },
    ],
    advice: [
      {
        who: 'brenna',
        backs: ['year', 'year'],
        says: 'Một nghìn hai trăm lưỡi gươm trong một năm. Thuê đi.',
      },
      {
        who: 'odran',
        backs: ['away', 'away'],
        says: 'Lính đánh thuê là loại lính đắt nhất trên đời.',
      },
      {
        who: 'wren',
        backs: ['year', 'away'],
        says: [
          'Đội trưởng của họ đã phục vụ Sael mười năm mà chưa phá một hợp đồng nào.',
          'Toán này từng bán đứng chủ cũ cho Dunmarch.',
        ],
      },
    ],
    principle: 'undo',
    lesson: 'Thuê thử một mùa còn quay lại được. Hợp đồng một năm thì không.',
  },
];
