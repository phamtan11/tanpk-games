/** Six events about the neighbours. */
import type { CouncilEvent } from './types.ts';

export const DIPLOMACY: readonly CouncilEvent[] = [
  {
    id: 'envoy',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Sứ giả từ Dunmarch',
    text: 'Một sứ giả từ Dunmarch xin mở lại giao thương. Đổi lại, thủ lĩnh hứa không để kỵ sĩ quấy phá trang trại của Halvorne.',
    from: 1,
    when: { tradeClosed: 'dunmarch' },
    fact: {
      chance: 0.5,
      reveal: [
        'Dunmarch đã giữ lời.',
        'Các con trai của thủ lĩnh không nghe lời cha, và cướp phá vẫn tiếp diễn.',
      ],
    },
    options: [
      {
        id: 'reopen',
        label: 'Mở lại giao thương',
        decree: 'mở lại giao thương với Dunmarch',
        now: { trade: { dunmarch: true }, relations: { dunmarch: 10 } },
        ifTrue: { threats: { raids: -1 }, gold: 100 },
        ifFalse: { threats: { raids: 2 }, relations: { dunmarch: -10 } },
        outcome: [
          'Giao thương mở lại, và biên giới yên dần.',
          'Giao thương mở lại, và quân cướp theo xe hàng kéo vào.',
        ],
      },
      {
        id: 'first',
        label: 'Mở lại khi hết cướp phá',
        decree: 'mở lại giao thương với Dunmarch khi cướp phá đã dứt',
        now: { relations: { dunmarch: 3 } },
        ifTrue: { relations: { dunmarch: 5 }, threats: { raids: -1 } },
        outcome: [
          'Cướp phá đã dứt, giờ có thể buôn bán.',
          'Cướp phá vẫn tiếp diễn, và ta chẳng mất gì.',
        ],
      },
      {
        id: 'home',
        label: 'Đuổi sứ giả về',
        decree: 'đuổi sứ giả Dunmarch về nước',
        now: { relations: { dunmarch: -8 } },
        ifTrue: { threats: { raids: 1 } },
        outcome: [
          'Dunmarch coi đó là một sự sỉ nhục.',
          'Dunmarch hờn dỗi, còn cướp phá thì vẫn như cũ.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['reopen', 'reopen'],
        says: 'Dunmarch đã hứa. Mở lại giao thương đi, biên giới sẽ yên.',
      },
      {
        who: 'brenna',
        backs: ['home', 'home'],
        says: 'Không ai đi buôn với những kẻ đốt trang trại của mình.',
      },
      {
        who: 'wren',
        backs: ['reopen', 'first'],
        says: [
          'Thủ lĩnh cần thóc của ta hơn là cần đám quân cướp.',
          'Các con trai của thủ lĩnh không nghe lời cha. Lời hứa đó chẳng giữ được họ.',
        ],
      },
    ],
    principle: 'base-rates',
    lesson: 'Ilse tin vào lời hứa. Hãy hỏi láng giềng này đã giữ lời được bao nhiêu lần.',
  },
  {
    id: 'alliance',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Liên minh với Sael',
    text: 'Sael mời Halvorne gia nhập hiệp ước chống Kerrowan. Hội đồng Sael nói chủ ngân hàng Kerrowan đang mua gươm.',
    from: 2,
    when: { relationAtLeast: ['sael', 60] },
    fact: {
      chance: 0.4,
      reveal: [
        'Kerrowan đúng là đang chuẩn bị chiến tranh.',
        'Kerrowan muốn buôn bán, không muốn chiến tranh.',
      ],
    },
    options: [
      {
        id: 'join',
        label: 'Gia nhập liên minh',
        decree: 'gia nhập liên minh của Sael',
        now: { relations: { sael: 10, kerrowan: -12 }, set: ['alliance'] },
        ifTrue: { threats: { border: -2 }, stability: 4 },
        ifFalse: { threats: { border: 1 } },
        outcome: [
          'Quân Kerrowan ở yên nhà khi phải đối mặt hai vương quốc.',
          'Kerrowan vốn chỉ muốn buôn bán, giờ coi Halvorne là kẻ thù.',
        ],
      },
      {
        id: 'friendship',
        label: 'Hứa giữ hữu nghị, không ký gì',
        decree: 'hứa giữ tình hữu nghị với Sael, không ký điều gì',
        now: { relations: { sael: 2 } },
        ifTrue: { threats: { border: 1 } },
        outcome: [
          'Kerrowan thấy Sael đơn độc, liền tập hợp quân.',
          'Cả hai láng giềng vẫn là bạn.',
        ],
      },
      {
        id: 'refuse',
        label: 'Từ chối',
        decree: 'từ chối liên minh của Sael',
        now: { relations: { sael: -8 } },
        ifTrue: { threats: { border: 2 } },
        ifFalse: { relations: { kerrowan: 4 } },
        outcome: ['Kerrowan kéo quân đến biên giới.', 'Kerrowan hài lòng, còn Sael thì không.'],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['join', 'friendship'],
        says: [
          'Chủ ngân hàng Kerrowan đang mua gươm. Sael đã thấy, ta cũng nên thấy.',
          'Kerrowan muốn buôn bán chứ không muốn đánh nhau. Đừng vì Sael mà biến họ thành kẻ thù.',
        ],
      },
      {
        who: 'brenna',
        backs: ['join', 'join'],
        says: 'Có liên minh là tàu chiến của Sael đứng cạnh giáo mác của ta.',
      },
      {
        who: 'odran',
        backs: ['friendship', 'friendship'],
        says: 'Kerrowan là khách hàng lớn nhất của ta. Đừng chọc giận họ.',
      },
    ],
    principle: 'dissent',
    lesson: 'Sứ thần thường đoán đúng láng giềng sẽ làm gì, kể cả khi cả hội đồng nghĩ khác.',
  },
  {
    id: 'match',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Mối hôn sự từ Kerrowan',
    text: 'Vua Kerrowan đề nghị hôn sự giữa con trai út của mình và người em họ của bạn. Đám cưới sẽ tổ chức ở Vương Cốc.',
    from: 4,
    because: { flag: 'loan', text: 'Chủ ngân hàng Kerrowan đang nắm khoản nợ của Halvorne.' },
    fact: {
      chance: 0.35,
      reveal: [
        'Hoàng tử Kerrowan đã nhắm đến ngai vàng của Halvorne.',
        'Vua Kerrowan chỉ muốn con trai được yên bề gia thất.',
      ],
    },
    options: [
      {
        id: 'accept',
        label: 'Nhận hôn sự',
        decree: 'nhận lời hôn sự của Kerrowan',
        now: { relations: { kerrowan: 15 }, happiness: 3, set: ['match'] },
        ifTrue: { stability: -10 },
        ifFalse: { stability: 3, gold: 200 },
        outcome: ['Hoàng tử lập phe cánh trong triều.', 'Một đám cưới vui, và sính lễ rất hậu.'],
      },
      {
        id: 'delay',
        label: 'Hoãn lại, kèm quà biếu',
        decree: 'hoãn lời đề nghị của Kerrowan và gửi quà biếu',
        now: { gold: -150, relations: { kerrowan: 3 } },
        ifTrue: { relations: { kerrowan: -3 } },
        outcome: [
          'Kerrowan nhìn thấu ý đồ sau những món quà.',
          'Kerrowan kiên nhẫn chờ, rất lịch sự.',
        ],
      },
      {
        id: 'refuse',
        label: 'Từ chối hôn sự',
        decree: 'từ chối hôn sự của Kerrowan',
        now: { relations: { kerrowan: -10 } },
        ifTrue: { stability: 2 },
        ifFalse: { threats: { border: 1 } },
        outcome: [
          'Triều đình tránh được một đối thủ.',
          'Kerrowan phật lòng vì một lời đề nghị thật tâm bị khước từ.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['refuse', 'accept'],
        says: [
          'Hoàng tử Kerrowan có ba người anh và chẳng có đất đai. Hoàng tử muốn đất của chúng ta.',
          'Kerrowan từng kết thông gia với Sael, và giữ được hoà bình suốt bốn mươi năm.',
        ],
      },
      {
        who: 'ancel',
        backs: ['accept', 'accept'],
        says: 'Một đám cưới hoàng gia trong đền của chúng ta! Cả vương quốc sẽ mừng vui.',
      },
      {
        who: 'wren',
        backs: ['refuse', 'accept'],
        says: [
          'Các thầy dạy đang cho hoàng tử học luật của Halvorne.',
          'Vua Kerrowan chỉ muốn con trai an cư xa triều đình.',
        ],
      },
    ],
    principle: 'second-order',
    lesson: 'Phần lớn hôn sự hoàng gia giữ được hoà bình. Hãy hỏi mối hôn sự này sẽ dẫn đến đâu.',
  },
  {
    id: 'islands',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Những cù lao trên sông',
    text: 'Kerrowan đòi chủ quyền các cù lao trên dòng sông biên giới, cùng ngư trường quanh đó. Dân Halvorne đã đánh cá ở đấy cả trăm năm.',
    from: 2,
    fact: {
      chance: 0.5,
      reveal: [
        'Hiệp ước cũ trao các cù lao cho Halvorne.',
        'Hiệp ước cũ viết mơ hồ, và Kerrowan cũng có lý.',
      ],
    },
    options: [
      {
        id: 'treaty',
        label: 'Cử Ilse mang hiệp ước cũ đi',
        decree: 'cử Sứ thần mang hiệp ước cũ sang Kerrowan',
        now: { relations: { kerrowan: -2 } },
        ifTrue: { relations: { kerrowan: 6 }, gold: 100 },
        ifFalse: { relations: { kerrowan: -8 }, stability: -3 },
        outcome: [
          'Hiệp ước đã phân xử xong, và Kerrowan rút yêu sách.',
          'Luật gia Kerrowan diễn giải hiệp ước theo ý họ, ngay trước bàn dân thiên hạ.',
        ],
      },
      {
        id: 'share',
        label: 'Chia đôi các cù lao',
        decree: 'chia các cù lao trên sông với Kerrowan',
        now: { relations: { kerrowan: 6 }, gold: -50 },
        ifTrue: { happiness: -3 },
        outcome: [
          'Halvorne cho đi một nửa thứ vốn là của mình.',
          'Một thoả thuận công bằng, và một láng giềng biết ơn.',
        ],
      },
      {
        id: 'garrison',
        label: 'Đóng quân trên cù lao',
        decree: 'đóng quân trên các cù lao trên sông',
        now: { gold: -150, military: -2 },
        ifTrue: { relations: { kerrowan: -6 } },
        ifFalse: { relations: { kerrowan: -12 }, threats: { border: 1 } },
        outcome: [
          'Binh lính giữ lấy thứ mà hiệp ước vốn đã trao.',
          'Kerrowan đem quân đáp lại quân.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['treaty', 'share'],
        says: [
          'Hiệp ước hai sông viết rất rõ. Các cù lao là của ta.',
          'Hiệp ước cũ mơ hồ. Hãy đề nghị chia trước khi ta bị bẽ mặt.',
        ],
      },
      {
        who: 'brenna',
        backs: ['garrison', 'garrison'],
        says: 'Đưa lính ra cù lao. Ai chiếm được thì người đó có lý.',
      },
      {
        who: 'tomas',
        backs: ['share', 'share'],
        says: 'Chia đi. Dân chài chẳng quan tâm cờ nào bay trên đầu.',
      },
    ],
    principle: 'dissent',
    lesson: 'Hễ bàn đến hiệp ước thì Sứ thần biết rõ mình đang nói gì.',
  },
  {
    id: 'patrol-fee',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Phí tuần tra của Sael',
    text: 'Sael đề nghị Halvorne góp tiền cho đội tuần tra trên Biển Hẹp: 200 đồng vàng.',
    from: 3,
    when: { tradeOpen: 'sael' },
    because: { flag: 'alliance', text: 'Vì bạn đã gia nhập liên minh của Sael.' },
    fact: {
      chance: 0.5,
      reveal: [
        'Dù sao Sael cũng sẽ tuần tra, để bảo vệ hàng của chính họ.',
        'Hội đồng Sael đã bỏ phiếu gọi tàu về.',
      ],
    },
    options: [
      {
        id: 'pay',
        label: 'Trả phí',
        decree: 'trả phí tuần tra cho Sael',
        now: { gold: -200, relations: { sael: 6 } },
        ifFalse: { threats: { pirates: -1 } },
        outcome: [
          'Sael cảm ơn Halvorne đã trả tiền cho việc đằng nào họ cũng làm.',
          'Tàu Sael ở lại, và hải tặc không dám bén mảng.',
        ],
      },
      {
        id: 'half',
        label: 'Trả một nửa, và góp một tàu',
        decree: 'trả một nửa phí cho Sael và cử một tàu đi tuần cùng',
        now: { gold: -100, military: -2, relations: { sael: 3 } },
        ifFalse: { threats: { pirates: -1 } },
        outcome: [
          'Halvorne trả một nửa cho thứ vẫn có được mà không mất tiền.',
          'Tàu Halvorne và tàu Sael cùng giữ biển yên.',
        ],
      },
      {
        id: 'refuse',
        label: 'Không trả',
        decree: 'từ chối trả phí tuần tra cho Sael',
        now: { relations: { sael: -6 } },
        ifFalse: { threats: { pirates: 2 }, gold: -100 },
        outcome: ['Sael càu nhàu, rồi vẫn tuần tra.', 'Sael gọi tàu về, và hải tặc quay lại.'],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['pay', 'pay'],
        says: 'Sael là người bạn lâu năm nhất của ta. Cứ trả, để giữ tình bạn.',
      },
      {
        who: 'odran',
        backs: ['refuse', 'refuse'],
        says: 'Sael tuần tra cho chính việc buôn của họ. Tàu của họ thì họ tự trả.',
      },
      {
        who: 'wren',
        backs: ['refuse', 'half'],
        says: [
          'Đô đốc Sael tuần ở vùng biển đó là để bảo vệ hàng của chính ông ta.',
          'Hội đồng Sael đã bỏ phiếu: ta không trả thì họ gọi tàu về.',
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson: 'Trước khi trả tiền cho thứ gì, hãy hỏi liệu mình vẫn có nó dù không trả.',
  },
  {
    id: 'hostage',
    kind: 'diplomacy',
    domain: 'neighbours',
    title: 'Con trai thủ lĩnh Dunmarch',
    text: 'Thủ lĩnh Dunmarch đề nghị đưa một người con trai đến sống tại Vương Cốc, để làm tin cho hoà bình.',
    from: 5,
    when: { relationBelow: ['dunmarch', 50] },
    fact: {
      chance: 0.5,
      reveal: [
        'Cậu bé là con cả, người thừa kế của thủ lĩnh.',
        'Cậu bé chỉ là con thứ, một trong rất nhiều người con.',
      ],
    },
    options: [
      {
        id: 'guest',
        label: 'Đón cậu như khách',
        decree: 'đón con trai thủ lĩnh vào triều như một vị khách',
        now: { relations: { dunmarch: 12 }, gold: -60, set: ['hostage'] },
        ifTrue: { threats: { raids: -2 } },
        ifFalse: { relations: { dunmarch: -4 }, threats: { raids: 1 } },
        outcome: [
          'Thủ lĩnh giữ hoà bình vì người thừa kế.',
          'Thủ lĩnh còn nhiều con trai khác, và cướp phá vẫn tiếp diễn.',
        ],
      },
      {
        id: 'guard',
        label: 'Canh giữ cậu',
        decree: 'canh giữ con trai thủ lĩnh',
        now: { relations: { dunmarch: 4 }, set: ['hostage'] },
        ifTrue: { threats: { raids: -1 } },
        outcome: [
          'Người thừa kế được an toàn, dù chẳng vui.',
          'Một cậu bé bị canh giữ, và một thủ lĩnh chẳng mấy để tâm.',
        ],
      },
      {
        id: 'refuse',
        label: 'Từ chối lời làm tin',
        decree: 'từ chối lời làm tin của thủ lĩnh',
        now: { relations: { dunmarch: -6 } },
        ifTrue: { threats: { raids: 1 } },
        outcome: [
          'Thủ lĩnh đưa người thừa kế về, và ôm hận vì bị khước từ.',
          'Thủ lĩnh chỉ nhún vai.',
        ],
      },
    ],
    advice: [
      {
        who: 'ilse',
        backs: ['guest', 'guest'],
        says: 'Hãy đón cậu như khách. Muốn được tin thì phải tin người trước.',
      },
      {
        who: 'brenna',
        backs: ['guard', 'guard'],
        says: 'Canh giữ cậu ta. Con tin là con tin.',
      },
      {
        who: 'wren',
        backs: ['guest', 'guard'],
        says: [
          'Cậu bé là con cả. Thủ lĩnh sẽ giữ hoà bình vì con.',
          'Cậu bé là con thứ. Thủ lĩnh còn những người con khác.',
        ],
      },
    ],
    principle: 'gain',
    lesson: 'Hai cố vấn, hai ý đồ. Chính người biết cậu bé là ai mới giúp quyết định đúng.',
  },
];
