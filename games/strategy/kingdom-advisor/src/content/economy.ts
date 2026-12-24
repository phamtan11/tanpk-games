/** Eight events about gold and food. */
import type { CouncilEvent } from './types.ts';

export const ECONOMY: readonly CouncilEvent[] = [
  {
    id: 'granaries',
    kind: 'economy',
    domain: 'food',
    title: 'Kho thóc miền bắc',
    text: 'Sau một mùa đông dài, kho thóc miền bắc đã vơi một nửa. Thương nhân Sael có thóc bán, theo giá mùa xuân này.',
    seasons: ['spring'],
    first: true,
    fact: {
      chance: 0.5,
      reveal: [
        'Vụ mùa của chính Sael thất bát, và giá thóc tăng suốt mùa hè.',
        'Kho của Sael đầy ắp, và giá thóc đã giảm khi sang hè.',
      ],
    },
    options: [
      {
        id: 'now',
        label: 'Mua ngay toàn bộ',
        decree: 'mua ngay toàn bộ số thóc miền bắc cần',
        now: { gold: -240, food: 3 },
        outcome: [
          'Kho thóc đã đầy trước khi giá tăng.',
          'Kho thóc đầy, nhưng phải mua với giá cao nhất trong năm.',
        ],
      },
      {
        id: 'half',
        label: 'Mua một nửa bây giờ, một nửa vào mùa hè',
        decree: 'mua một nửa số thóc bây giờ, một nửa vào mùa hè',
        now: { gold: -120, food: 2 },
        ifTrue: { gold: -180, food: 1 },
        ifFalse: { gold: -80, food: 1 },
        outcome: [
          'Nửa mua mùa hè đắt hơn nhiều so với nửa mua mùa xuân.',
          'Nửa mua mùa hè được giá rẻ.',
        ],
      },
      {
        id: 'wait',
        label: 'Đợi giá mùa hè',
        decree: 'đợi đến hè giá xuống rồi mới mua thóc',
        ifTrue: { gold: -360, food: 3 },
        ifFalse: { gold: -160, food: 3 },
        outcome: [
          'Giá tăng gấp đôi, và số thóc tốn cả một gia tài.',
          'Giá xuống, và thóc mua được rẻ.',
        ],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['now', 'now'],
        says: 'Mua ngay đi ạ. Kho trống vào mùa xuân thì sang hè làng xóm sẽ nổi giận.',
      },
      {
        who: 'odran',
        backs: ['wait', 'wait'],
        says: 'Băng tan xong giá lúc nào cũng xuống. Cứ đợi, rồi mua rẻ vào mùa hè.',
      },
      {
        who: 'wren',
        backs: ['now', 'wait'],
        says: [
          'Ruộng của chính Sael đã mất mùa. Sang hè, thương nhân của họ sẽ đẩy giá lên gấp đôi.',
          'Kho của Sael đầy ắp. Sang hè, thương nhân của họ sẽ phải năn nỉ ta mua.',
        ],
      },
    ],
    principle: 'gain',
    lesson:
      'Tomas lúc nào cũng muốn kho đầy, còn Odran lúc nào cũng muốn đợi. Chỉ có Wren nói về Sael.',
  },
  {
    id: 'loan',
    kind: 'economy',
    domain: 'gold',
    title: 'Chủ ngân hàng Kerrowan',
    text: 'Chủ ngân hàng Kerrowan đề nghị cho vay 1.000 đồng vàng, ba mùa sau trả lại kèm 150 đồng lãi. Vùng Bến Sông đang muốn có một con đường buôn.',
    from: 1,
    fact: {
      chance: 0.5,
      reveal: [
        'Con đường buôn đã kéo xe hàng từ ba vương quốc đổ về.',
        'Con đường buôn vẫn vắng tanh.',
      ],
    },
    options: [
      {
        id: 'road',
        label: 'Vay, và làm đường buôn',
        decree: 'vay tiền Kerrowan và làm con đường buôn',
        now: { gold: 300, relations: { kerrowan: 4 }, set: ['loan'] },
        ifTrue: { gold: 900 },
        ifFalse: { gold: 200 },
        later: { in: 3, effects: { gold: -1150 } },
        outcome: [
          'Con đường đã trả hết nợ mà còn dư.',
          'Con đường chẳng thu được bao nhiêu, mà nợ vẫn phải trả.',
        ],
      },
      {
        id: 'keep',
        label: 'Vay, và cất vào ngân khố',
        decree: 'vay tiền Kerrowan và cất vàng vào ngân khố',
        now: { gold: 1000, relations: { kerrowan: 4 }, set: ['loan'] },
        later: { in: 3, effects: { gold: -1150 } },
        outcome: [
          'Vàng nằm yên trong kho trong khi nơi khác làm đường.',
          'Vàng nằm yên trong kho, và giữ nó tốn mất 150 đồng.',
        ],
      },
      {
        id: 'decline',
        label: 'Lịch sự từ chối',
        decree: 'từ chối khoản vay của Kerrowan, kèm lời cảm tạ',
        now: { relations: { kerrowan: -2 } },
        outcome: [
          'Kerrowan đem tiền cho Sael vay, và Sael làm con đường đó.',
          'Chẳng mất gì ngoài một chút thiện cảm.',
        ],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['road', 'decline'],
        says: [
          'Con đường sẽ hoàn vốn gấp đôi. Cứ vay.',
          'Vàng đi vay là vàng đắt nhất. Con đường sẽ không đủ xe hàng qua lại.',
        ],
      },
      {
        who: 'ilse',
        backs: ['road', 'road'],
        says: 'Lời đề nghị của Kerrowan là dấu hiệu hữu nghị. Từ chối là xúc phạm họ.',
      },
      {
        who: 'wren',
        backs: ['road', 'decline'],
        says: [
          'Thương nhân Kerrowan đã tính sẵn chuyện đi con đường đó.',
          'Chủ ngân hàng Kerrowan chỉ muốn nắm thóp ta, không hơn.',
        ],
      },
    ],
    principle: 'second-order',
    lesson:
      'Khoản vay được trả bằng chính thứ nó làm ra. Câu hỏi là con đường mang về được gì, chứ không phải ngân hàng chịu cho vay bao nhiêu.',
  },
  {
    id: 'mine',
    kind: 'economy',
    domain: 'gold',
    title: 'Mạch bạc',
    text: 'Thợ mỏ ở Bến Sông vừa tìm thấy một mạch bạc. Muốn khai thác, triều đình phải bỏ ra 400 đồng vàng và một mùa.',
    from: 2,
    fact: {
      chance: 0.45,
      reveal: ['Mạch bạc ăn sâu vào lòng đồi.', 'Mạch bạc cạn chỉ sau vài thước.'],
    },
    options: [
      {
        id: 'dig',
        label: 'Triều đình tự bỏ vốn khai thác',
        decree: 'khai thác mạch bạc bằng vốn của triều đình',
        now: { gold: -400 },
        ifTrue: { gold: 1000 },
        ifFalse: { gold: 100 },
        outcome: ['Bạc chất đầy ngân khố.', 'Mạch đã cạn, tiền đào còn tốn hơn số bạc thu được.'],
      },
      {
        id: 'lease',
        label: 'Cho phường thợ mỏ thuê',
        decree: 'cho phường thợ mỏ thuê mạch bạc',
        now: { gold: 150, happiness: 2 },
        outcome: [
          'Phường thợ giàu lên nhờ mạch bạc mà triều đình đã có thể tự đào.',
          'Phường thợ chịu rủi ro, còn triều đình vẫn thu tiền thuê.',
        ],
      },
      {
        id: 'leave',
        label: 'Để yên dưới đất',
        decree: 'để yên số bạc dưới đất',
        outcome: ['Bạc vẫn nằm trong đồi.', 'Không được gì, mà cũng chẳng mất gì.'],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['dig', 'lease'],
        says: [
          'Quặng thử ra rất giàu. Ta tự đào, giữ trọn từng đồng.',
          'Cho thuê đi. Để phường thợ gánh rủi ro mạch rỗng.',
        ],
      },
      { who: 'brenna', backs: ['dig', 'dig'], says: 'Bạc mua được giáo. Đào đi.' },
      {
        who: 'ancel',
        backs: ['lease', 'lease'],
        says: 'Phường thợ mỏ cúng dường đền rất hậu. Cứ để họ làm.',
      },
    ],
    principle: 'base-rates',
    lesson: 'Của lạ giàu có dễ khiến người ta đặt cược tất cả. Phần lớn mạch quặng đều sớm cạn.',
  },
  {
    id: 'fair',
    kind: 'economy',
    domain: 'people',
    title: 'Hội chợ giữa hè',
    text: 'Vương Cốc hỏi triều đình năm nay có chi tiền mở hội chợ giữa hè không. Một hội lớn tốn 200 đồng vàng.',
    seasons: ['summer'],
    fact: {
      chance: 0.5,
      reveal: [
        'Làng xóm đang bất yên, và hội chợ đã làm dịu lòng người.',
        'Làng xóm vốn đã yên vui, có hội hay không cũng vậy.',
      ],
    },
    options: [
      {
        id: 'grand',
        label: 'Chi tiền mở hội lớn',
        decree: 'mở một hội chợ giữa hè thật lớn ở Vương Cốc',
        now: { gold: -200, happiness: 6 },
        ifTrue: { stability: 8 },
        ifFalse: { stability: 1 },
        outcome: [
          'Tiếng oán thán hoá thành tiếng hát múa.',
          'Một hội chợ đẹp, cho những người vốn đã vui.',
        ],
      },
      {
        id: 'modest',
        label: 'Hội nhỏ, có đền thờ ban phước',
        decree: 'mở một hội nhỏ, được đền thờ ban phước',
        now: { gold: -80, happiness: 3 },
        ifTrue: { stability: 3 },
        ifFalse: { stability: 1 },
        outcome: ['Hội nhỏ giúp được đôi chút.', 'Một ngày vui, và đền thờ hài lòng.'],
      },
      {
        id: 'none',
        label: 'Năm nay không mở hội',
        decree: 'năm nay không mở hội chợ',
        ifTrue: { happiness: -6, stability: -4 },
        outcome: ['Làng xóm coi đó là một sự xem thường.', 'Chẳng mấy ai bận tâm.'],
      },
    ],
    advice: [
      {
        who: 'ancel',
        backs: ['modest', 'modest'],
        says: 'Hãy cùng dân mở tiệc, và để đền thờ ban phước cho hội. Dân nhớ ai đã cho họ ăn.',
      },
      { who: 'odran', backs: ['none', 'none'], says: 'Mở hội là ném vàng vào đám đông.' },
      {
        who: 'tomas',
        backs: ['grand', 'none'],
        says: [
          'Sau mùa xuân, làng xóm đang bực bội. Hãy cho họ một hội đáng nhớ.',
          'Đồng ruộng cần người làm hơn là hội chợ cần người xem. Năm nay bỏ đi.',
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson: 'Có khoản lời không hiện trên sổ sách, và có khoản phí ẩn trong chi tiết.',
  },
  {
    id: 'salt',
    kind: 'economy',
    domain: 'gold',
    title: 'Thuế muối',
    text: 'Thương nhân Cảng Muối xin triều đình giảm thuế muối. Họ nói số xe hàng sẽ tăng gấp đôi.',
    from: 1,
    fact: {
      chance: 0.5,
      reveal: [
        'Xe hàng kéo đến, buôn bán bù lại phần thuế đã giảm.',
        'Chẳng có thêm chiếc xe nào.',
      ],
    },
    options: [
      {
        id: 'cut',
        label: 'Giảm thuế muối',
        decree: 'giảm một nửa thuế muối',
        now: { happiness: 2 },
        ifTrue: { gold: 300 },
        ifFalse: { gold: -300 },
        outcome: [
          'Xe tăng gấp đôi với thuế một nửa: thu được nhiều vàng hơn.',
          'Thuế một nửa trên từng ấy xe: thu được ít vàng hơn.',
        ],
      },
      {
        id: 'keep',
        label: 'Giữ nguyên thuế',
        decree: 'giữ nguyên thuế muối',
        outcome: ['Chẳng có gì đổi, và Sael giành mất mối buôn mới.', 'Chẳng có gì đổi.'],
      },
      {
        id: 'raise',
        label: 'Tăng thuế',
        decree: 'tăng thuế muối',
        now: { gold: 200, happiness: -4 },
        ifTrue: { gold: -200 },
        outcome: ['Thương nhân chở muối sang chợ của Sael.', 'Thương nhân càu nhàu, rồi vẫn đóng.'],
      },
    ],
    advice: [
      {
        who: 'odran',
        backs: ['cut', 'raise'],
        says: [
          'Giảm đi. Xe gấp đôi với thuế một nửa là nhiều vàng hơn.',
          'Muối thì tự bán được. Cứ tăng thuế, thương nhân sẽ đóng.',
        ],
      },
      {
        who: 'tomas',
        backs: ['keep', 'keep'],
        says: 'Cứ để nguyên. Lần nào động vào thuế muối cũng sinh cãi vã.',
      },
      {
        who: 'wren',
        backs: ['cut', 'raise'],
        says: [
          'Thương nhân Cảng Muối đã có người mua chờ sẵn ở Sael.',
          'Thương nhân đang doạ suông. Họ chẳng còn chỗ nào khác để bán.',
        ],
      },
    ],
    principle: 'opportunity-cost',
    lesson:
      'Giữ nguyên không phải là miễn phí: cái giá chính là những gì thay đổi đã có thể mang lại.',
  },
  {
    id: 'drought',
    kind: 'economy',
    domain: 'food',
    title: 'Mùa khô ở Đầm Lầy',
    text: 'Đã sáu tuần Đầm Lầy không có mưa. Lúa mì non đang ngả vàng.',
    seasons: ['spring', 'summer'],
    fact: {
      chance: 0.5,
      reveal: ['Mưa đến muộn, và hạn hán kéo dài.', 'Tuần sau trời đã mưa.'],
    },
    options: [
      {
        id: 'ditches',
        label: 'Đào mương tưới',
        decree: 'đào mương tưới khắp Đầm Lầy',
        now: { gold: -250 },
        ifTrue: { food: 3 },
        ifFalse: { food: 1 },
        outcome: [
          'Mương tưới đã cứu được vụ mùa.',
          'Mương giúp được đôi chút; còn lại là nhờ mưa.',
        ],
      },
      {
        id: 'pray',
        label: 'Cầu mưa ở đền',
        decree: 'gọi nông dân đến đền cầu mưa',
        now: { gold: -60 },
        ifTrue: { happiness: 2, food: -2 },
        ifFalse: { happiness: 3 },
        outcome: [
          'Lời cầu nguyện an ủi nông dân, còn lúa mì thì chết.',
          'Mưa đến, và đền thờ nhận công.',
        ],
      },
      {
        id: 'wait',
        label: 'Đợi mưa',
        decree: 'đợi trời mưa',
        ifTrue: { food: -2 },
        outcome: ['Lúa mì chết trên đồng.', 'Mưa đến, và chẳng tốn đồng nào.'],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['ditches', 'wait'],
        says: [
          'Mưa không đến đâu. Phải đào mương trước khi mầm chết.',
          'Cứ trời hanh là Đầm Lầy lại lo. Mưa sẽ đến thôi.',
        ],
      },
      {
        who: 'ancel',
        backs: ['pray', 'pray'],
        says: 'Hãy đưa nông dân đến đền. Trời nghe lời một vương quốc biết khiêm nhường.',
      },
      {
        who: 'odran',
        backs: ['wait', 'wait'],
        says: 'Mương thì năm nào cũng tốn tiền. Đợi thêm một tuần rồi hãy chi.',
      },
    ],
    principle: 'base-rates',
    lesson:
      'Phần lớn đợt khô rồi sẽ qua. Quản gia hiểu Đầm Lầy, và biết bao lâu một lần chúng thành hạn hán.',
  },
  {
    id: 'mill',
    kind: 'economy',
    domain: 'food',
    title: 'Cối xay nước kiểu mới',
    text: 'Một thợ cối xay từ Sael đề nghị dựng loại cối xay nước mới trên các con suối ở Đầm Lầy. Người thợ nói nó xay nhanh gấp đôi.',
    from: 2,
    fact: {
      chance: 0.55,
      reveal: ['Cối mới chạy tốt trên suối của Halvorne.', 'Suối đóng băng, và cối mới đứng im.'],
    },
    options: [
      {
        id: 'build',
        label: 'Dựng trên mọi con suối',
        decree: 'dựng cối xay mới trên mọi con suối ở Đầm Lầy',
        now: { gold: -300 },
        ifTrue: { food: 2, gold: 200 },
        ifFalse: { gold: -100 },
        outcome: ['Cối mới xay bột quanh năm.', 'Cối đóng băng, và phải sửa chữa tốn kém.'],
      },
      {
        id: 'trial',
        label: 'Dựng thử một cối',
        decree: 'dựng thử một cối xay mới',
        now: { gold: -120 },
        ifTrue: { food: 2 },
        outcome: ['Cối thử chạy tốt. Có thể dựng thêm.', 'Cối thử hỏng, và chỉ mất đúng một cái.'],
      },
      {
        id: 'old',
        label: 'Giữ cối cũ',
        decree: 'giữ nguyên các cối xay cũ',
        outcome: ['Cối cũ vẫn xay, chậm rãi.', 'Cối cũ vẫn xay.'],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['old', 'old'],
        says: 'Cối cũ đã xay bột cho ta cả trăm năm nay.',
      },
      {
        who: 'odran',
        backs: ['build', 'old'],
        says: [
          'Bột là vàng. Nếu chạy được, một năm là hoàn vốn.',
          'Ba trăm đồng đổ vào những bánh xe chưa chắc quay được? Cứ giữ cối cũ.',
        ],
      },
      {
        who: 'wren',
        backs: ['build', 'old'],
        says: [
          'Cối của thợ ấy quay suốt mùa đông trên sông Sael. Suối của ta chẳng khác gì.',
          'Sông Sael sâu. Suối của ta đóng băng. Bánh xe sẽ đứng im nửa năm.',
        ],
      },
    ],
    principle: 'undo',
    lesson: 'Làm thử thì còn quay lại được. Dựng cối trên mọi con suối thì không.',
  },
  {
    id: 'bridge',
    kind: 'economy',
    domain: 'gold',
    title: 'Cây cầu ở Bến Sông',
    text: 'Cây cầu ở Bến Sông đang nứt. Tiền qua cầu là một phần đáng kể trong nguồn thu của chợ.',
    from: 2,
    fact: {
      chance: 0.5,
      reveal: ['Lũ xuân năm đó rất lớn.', 'Lũ xuân năm đó nhỏ.'],
    },
    options: [
      {
        id: 'stone',
        label: 'Xây lại bằng đá',
        decree: 'xây lại cầu Bến Sông bằng đá',
        now: { gold: -400 },
        ifTrue: { gold: 200 },
        ifFalse: { gold: 100 },
        outcome: [
          'Cầu đá đứng vững qua lũ, và tiền qua cầu vẫn đều.',
          'Một cây cầu đá đẹp, cho những trận lũ không bao giờ đến.',
        ],
      },
      {
        id: 'timber',
        label: 'Sửa bằng gỗ',
        decree: 'sửa cầu Bến Sông bằng gỗ',
        now: { gold: -120 },
        ifTrue: { gold: -300, happiness: -3 },
        ifFalse: { gold: 100 },
        outcome: [
          'Lũ cuốn mất phần gỗ, và cầu phải làm đến hai lần.',
          'Cầu gỗ trụ được, chỉ tốn một phần ba.',
        ],
      },
      {
        id: 'close',
        label: 'Đóng cầu',
        decree: 'đóng cầu Bến Sông',
        now: { gold: -200, happiness: -5 },
        outcome: [
          'Hàng đường sông phải đi đường vòng.',
          'Hàng đường sông phải đi đường vòng, mà chẳng để làm gì.',
        ],
      },
    ],
    advice: [
      {
        who: 'tomas',
        backs: ['stone', 'stone'],
        says: 'Xây bằng đá. Gỗ mục sau ba mùa đông, mà hàng đường sông không đợi được đến mùa thứ tư.',
      },
      {
        who: 'odran',
        backs: ['timber', 'timber'],
        says: 'Sửa bằng gỗ thôi. Đá là thứ xa xỉ dành cho ngân khố đầy.',
      },
      {
        who: 'wren',
        backs: ['stone', 'timber'],
        says: [
          'Băng thượng nguồn năm nay dày. Lũ xuân sẽ lớn.',
          'Băng thượng nguồn mỏng. Gỗ sẽ trụ được.',
        ],
      },
    ],
    principle: 'gain',
    lesson: 'Quản gia và Thủ quỹ đều lập luận theo điều họ luôn muốn. Chính con lũ mới phân xử.',
  },
];
