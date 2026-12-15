/* Stronghold Crusader: The Amber Valley — classic browser edition. */
(function () {
  'use strict';
  function createUuid() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
      return crypto.randomUUID();
    const bytes = new Uint8Array(16);
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function')
      crypto.getRandomValues(bytes);
    else
      for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }
  var modules = {
    "js/game/types.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.RESOURCE_KEYS = void 0;
      exports.RESOURCE_KEYS = [
          'wood',
          'stone',
          'iron',
          'pitch',
          'food',
          'wheat',
          'flour',
          'hops',
          'ale',
          'bows',
          'crossbows',
          'spears',
          'pikes',
          'maces',
          'swords',
          'armor',
          'leather',
          'horses',
          'gold',
      ];
      
    },
    "js/game/buildings.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.TYPES = void 0;
      const B = (name, category, size, hp, cost, description, extra = {}) => ({
          name,
          category,
          size,
          hp,
          cost,
          description,
          ...extra,
      });
      exports.TYPES = {
          keep: B('دژ فرمانروا', 'Castle', 3, 2600, {}, 'Your lord resides here. Losing the keep loses the realm.', { housing: 16 }),
          well: B('چاه آب', 'Town', 1, 280, { wood: 20, stone: 10 }, 'دو کارگر یک آتش نزدیک را خاموش می‌کنند. برای جلوگیری از سرایت آتش، بین ساختمان‌ها یک خانه فاصله بگذارید.', { workers: 2 }),
          house: B('خانه مسکونی', 'Town', 2, 260, { wood: 35 }, 'برای ده شهروند و سرباز جا فراهم می‌کند.', {
              housing: 10,
          }),
          garden: B('باغ', 'Town', 2, 180, { wood: 25, gold: 30 }, 'حکومت مهربانانه روحیه و محبوبیت را افزایش می‌دهد، اما کارگران زمان استراحت بیشتری دارند.'),
          gallows: B('چوبه دار', 'Town', 2, 220, { wood: 35, gold: 15 }, 'ترس کارگران را به کار بیشتر وادار می‌کند، اما روحیه و محبوبیت را کاهش می‌دهد.'),
          lumber: B('اردوگاه چوب‌بری', 'Industry', 2, 220, { wood: 35 }, 'سه کارگر از درختان اطراف چوب جمع‌آوری می‌کنند.', { workers: 3, rate: { wood: 2.5 }, requires: 'trees' }),
          quarry: B('معدن سنگ', 'Industry', 2, 320, { wood: 45, gold: 20 }, 'چهار کارگر از صخره‌های نزدیک سنگ استخراج می‌کنند.', { workers: 4, rate: { stone: 1.4 }, requires: 'stone' }),
          ironmine: B('معدن آهن', 'Industry', 2, 300, { wood: 55, gold: 30 }, 'چهار کارگر از ذخایر نزدیک آهن استخراج می‌کنند.', { workers: 4, rate: { iron: 0.7 }, requires: 'iron' }),
          pitchrig: B('کارگاه قیر', 'Industry', 2, 220, { wood: 45 }, 'دو کارگر از چاله‌های قیر اطراف قیر جمع‌آوری می‌کنند.', { workers: 2, rate: { pitch: 0.5 }, requires: 'pitch' }),
          farm: B('نخلستان خرما', 'Food', 3, 190, { wood: 45 }, 'سه کارگر در زمین حاصلخیز خرما برداشت می‌کنند.', { workers: 3, rate: { food: 3 }, fertile: true }),
          wheatfarm: B('مزرعه گندم', 'Food', 3, 190, { wood: 45 }, 'سه کارگر در زمین حاصلخیز گندم می‌کارند.', { workers: 3, rate: { wheat: 2 }, fertile: true }),
          mill: B('آسیاب آرد', 'Food', 2, 260, { wood: 55, stone: 15 }, 'دو کارگر گندم را به آرد تبدیل می‌کنند.', { workers: 2, input: { wheat: 1.5 }, rate: { flour: 1.5 } }),
          bakery: B('نانوایی', 'Food', 2, 240, { wood: 45, stone: 10 }, 'دو نانوا آرد را به نان تبدیل می‌کنند و در انبار غذا ذخیره می‌کنند.', { workers: 2, input: { flour: 1 }, rate: { food: 4 } }),
          hopsfarm: B('مزرعه رازک', 'Food', 3, 190, { wood: 40 }, 'دو کارگر در زمین حاصلخیز رازک می‌کارند.', { workers: 2, rate: { hops: 1 }, fertile: true }),
          brewery: B('کارخانه نوشیدنی', 'Town', 2, 230, { wood: 50 }, 'دو کارگر رازک را به نوشیدنی تبدیل می‌کنند.', {
              workers: 2,
              input: { hops: 0.7 },
              rate: { ale: 0.7 },
          }),
          inn: B('مسافرخانه', 'Town', 2, 300, { wood: 60, gold: 40 }, 'با مصرف نوشیدنی، محبوبیت را هشت واحد افزایش می‌دهد.', { workers: 1, input: { ale: 0.18 }, bonus: 'ale' }),
          chapel: B('کلیسا', 'Town', 3, 500, { stone: 85, gold: 100 }, 'کشیش فعال محبوبیت را شش واحد افزایش می‌دهد.', { workers: 1, bonus: 'faith' }),
          market: B('بازار', 'Town', 2, 300, { wood: 50, stone: 20 }, 'امکان خریدوفروش منابع ذخیره‌شده را فراهم می‌کند.'),
          stockpile: B('انبار منابع', 'Storage', 2, 200, { wood: 20 }, 'ظرفیت ذخیره هر ماده خام را ۶۰۰ واحد افزایش می‌دهد.', { storage: 'raw', storageCapacity: 600 }),
          granary: B('انبار آذوقه', 'Storage', 2, 250, { wood: 35 }, 'ظرفیت ذخیره هر منبع زنجیره غذایی را ۸۰۰ واحد افزایش می‌دهد.', { storage: 'food', storageCapacity: 800 }),
          armory: B('زرادخانه', 'Storage', 2, 350, { wood: 45, stone: 20 }, 'ظرفیت ذخیره هر سلاح و تجهیزات را ۱۰۰ واحد افزایش می‌دهد.', { storage: 'arms', storageCapacity: 100 }),
          fletcher: B('کارگاه کمان‌سازی', 'Weapons', 2, 230, { wood: 55, gold: 30 }, 'دو کارگر با چوب کمان و کمان‌زنبوری می‌سازند.', { workers: 2, input: { wood: 0.8 }, rate: { bows: 0.13, crossbows: 0.065 } }),
          poleturner: B('کارگاه نیزه‌سازی', 'Weapons', 2, 240, { wood: 50, gold: 25 }, 'دو کارگر با چوب نیزه و نیزه سنگین می‌سازند.', { workers: 2, input: { wood: 0.7 }, rate: { spears: 0.14, pikes: 0.1 } }),
          blacksmith: B('آهنگری', 'Weapons', 2, 320, { wood: 50, stone: 25, gold: 40 }, 'دو آهنگر با آهن شمشیر و گرز می‌سازند.', { workers: 2, input: { iron: 0.35 }, rate: { swords: 0.1, maces: 0.1 } }),
          armorer: B('زره‌سازی', 'Weapons', 2, 340, { wood: 50, stone: 30, gold: 50 }, 'دو زره‌ساز از آهن زره فلزی تولید می‌کنند.', { workers: 2, input: { iron: 0.3 }, rate: { armor: 0.12 } }),
          tanner: B('چرم‌سازی', 'Weapons', 2, 230, { wood: 45, gold: 20 }, 'دو کارگر با مصرف غذا و طلا زره چرمی تولید می‌کنند.', { workers: 2, input: { food: 0.25, gold: 0.1 }, rate: { leather: 0.15 } }),
          stable: B('اصطبل', 'Weapons', 3, 300, { wood: 70, gold: 60 }, 'دو اصطبل‌دار با مصرف غذا اسب پرورش می‌دهند.', { workers: 2, input: { food: 0.5 }, rate: { horses: 0.055 } }),
          barracks: B('پادگان', 'Military', 2, 500, { wood: 60, stone: 40 }, 'با مصرف شهروند، طلا و تجهیزات، نیروهای اروپایی استخدام می‌کند.'),
          mercenary: B('اردوگاه مزدوران', 'Military', 2, 380, { wood: 60, gold: 50 }, 'نیروهای عرب را در برابر طلا و یک شهروند برای هر نفر استخدام می‌کند.'),
          siege: B('کارگاه ادوات محاصره', 'Military', 3, 420, { wood: 90, stone: 35, gold: 80 }, 'با مصرف طلا، چوب، آهن و دو شهروند ادوات محاصره می‌سازد.'),
          wall: B('دیوار سنگی', 'Castle', 1, 850, { stone: 8 }, 'حرکت دشمن را مسدود می‌کند و از آبادی محافظت می‌کند.'),
          gate: B('دروازه قلعه', 'Castle', 2, 1350, { wood: 25, stone: 55 }, 'دروازه باز به همه نیروها اجازه عبور می‌دهد؛ دروازه بسته همه را متوقف می‌کند.', { open: true }),
          tower: B('برج نگهبانی', 'Castle', 2, 1100, { wood: 25, stone: 90, gold: 30 }, 'نگهبان برج تیراندازی می‌کند. تا شش نیروی دوربرد را برای سه واحد برد بیشتر و محافظت در برج مستقر کنید.', { range: 7, damage: 8, garrison: 6 }),
          stairs: B('پله برج', 'Castle', 1, 350, { stone: 12 }, 'پله مجاور یک واحد دیگر به برد نیروهای مستقر در برج اضافه می‌کند.'),
          moat: B('خندق', 'Castle', 1, 600, { gold: 8 }, 'خندقی دفاعی است که حرکت را متوقف می‌کند و مهاجم باید آن را پر کند.'),
          pitchtrap: B('تله قیر', 'Castle', 1, 90, { pitch: 12, wood: 4 }, 'با نزدیک‌شدن نیروهای دشمن یک‌بار مشتعل می‌شود و به دشمنان اطراف آسیب می‌زند.', { trap: true }),
      };
      
    },
    "js/game/troops.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.TROOPS = void 0;
      const U = (name, facility, cost, hp, damage, range, speed, cooldown, armor, description, extra = {}) => ({
          name,
          category: facility === 'siege' ? 'Siege' : facility === 'mercenary' ? 'Mercenary' : 'European',
          facility,
          cost,
          hp,
          damage,
          range,
          speed,
          cooldown,
          armor,
          description,
          buildingDamage: damage * 0.65,
          canGarrison: facility !== 'siege' && range >= 3 && !extra.cavalry,
          ...extra,
      });
      exports.TROOPS = {
          archer: U('کماندار', 'barracks', { gold: 20, bows: 1 }, 65, 13, 6, 2.25, 1.15, 0.05, 'نیروی پیاده دوربرد و سریع؛ به کمان نیاز دارد.'),
          crossbowman: U('تیرانداز کمان‌زنبوری', 'barracks', { gold: 35, crossbows: 1, leather: 1 }, 100, 34, 6.5, 1.6, 1.8, 0.25, 'تیرهای زره‌شکاف با سرعت شلیک پایین.', { pierce: 0.7 }),
          spearman: U('نیزه‌دار', 'barracks', { gold: 12, spears: 1 }, 85, 16, 1.25, 2.3, 0.9, 0.08, 'نیروی پیاده ارزان و سریع؛ مؤثر در برابر سواره‌نظام.', { antiCavalry: 1.8 }),
          pikeman: U('نیزه‌دار سنگین', 'barracks', { gold: 25, pikes: 1, armor: 1 }, 160, 19, 1.65, 1.5, 1.15, 0.45, 'نیروی پیاده زره‌پوش دفاعی؛ متوقف‌کننده سواره‌نظام.', { antiCavalry: 2.5 }),
          maceman: U('گرزدار', 'barracks', { gold: 25, maces: 1, leather: 1 }, 110, 29, 1.1, 2.7, 0.8, 0.2, 'نیروی پیاده تهاجمی و سریع.'),
          swordsman: U('شمشیرزن', 'barracks', { gold: 35, swords: 1, armor: 1 }, 230, 32, 1.15, 1.3, 1, 0.6, 'سرباز خط مقدم با زره سنگین و حرکت آهسته.'),
          knight: U('شوالیه', 'barracks', { gold: 70, swords: 1, armor: 1, horses: 1 }, 260, 36, 1.4, 3.5, 0.95, 0.55, 'جنگجوی سواره‌سنگین.', { cavalry: true }),
          slave: U('برده جنگجو', 'mercenary', { gold: 8 }, 45, 8, 1.1, 2.7, 0.9, 0, 'نیروی مهاجم ارزان؛ ساختمان‌های آسیب‌پذیر را برای مدت محدودی به آتش می‌کشد.', { buildingDamage: 20 }),
          slinger: U('سنگ‌انداز', 'mercenary', { gold: 15 }, 55, 10, 4.5, 2.5, 0.85, 0.02, 'نیروی ارزان برای درگیری در برد کوتاه.'),
          arabianarcher: U('کماندار عرب', 'mercenary', { gold: 45 }, 80, 16, 6.5, 2.4, 1, 0.1, 'مزدور حرفه‌ای دوربرد.'),
          horse_archer: U('کماندار سواره', 'mercenary', { gold: 85 }, 115, 15, 6, 3.7, 1, 0.15, 'کماندار سواره و سریع.', { cavalry: true }),
          assassin: U('آدمکش', 'mercenary', { gold: 65 }, 105, 40, 1.1, 2.8, 0.9, 0.15, 'جنگجوی چابک نزدیک‌زن با توان نفوذ به زره.', { pierce: 0.6 }),
          arabianswordsman: U('شمشیرزن عرب', 'mercenary', { gold: 75 }, 205, 30, 1.2, 1.8, 1, 0.45, 'مزدور زره‌پوش با توانایی متعادل.'),
          firethrower: U('آتش‌افکن', 'mercenary', { gold: 90 }, 85, 20, 3.3, 1.7, 1.8, 0.05, 'آتش را در محدوده‌ای کوچک پرتاب می‌کند و ساختمان‌های آسیب‌پذیر را شعله‌ور می‌سازد.', { splash: 1.3, buildingDamage: 48 }),
          catapult: U('منجنیق', 'siege', { gold: 100, wood: 70, iron: 8 }, 190, 45, 9, 1.05, 3, 0.15, 'سلاح پرتاب سنگ متحرک؛ بسیار مؤثر علیه ساختمان‌ها.', { buildingDamage: 145, splash: 1.1, civilians: 2 }),
          trebuchet: U('ترابوشه', 'siege', { gold: 180, wood: 120, iron: 15 }, 220, 60, 13, 0.55, 4.5, 0.1, 'ادوات محاصره با برد بسیار زیاد.', { buildingDamage: 240, splash: 1.5, civilians: 2, minRange: 3 }),
          ram: U('دژکوب', 'siege', { gold: 100, wood: 90, iron: 10 }, 650, 8, 1.2, 0.8, 1.5, 0.8, 'ماشین محاصره زره‌پوش برای شکستن دیوارها.', { buildingDamage: 180, civilians: 2 }),
          ballista: U('بالستیک', 'siege', { gold: 130, wood: 80, iron: 12 }, 200, 65, 8, 1, 2.5, 0.15, 'تیرهای زره‌شکاف برای هدف‌گیری نیروها و برج‌ها.', { buildingDamage: 90, pierce: 0.85, civilians: 2 }),
          raider: U('Raider', 'mercenary', {}, 80, 12, 1.1, 2, 1, 0.05, 'Survival raider.', {
              untrainable: true,
          }),
          brute: U('فرمانده محاصره', 'mercenary', {}, 230, 28, 1.2, 1.2, 1.2, 0.3, 'نیروی پیاده ادوات محاصره در حالت بقا.', { buildingDamage: 65, untrainable: true }),
      };
      
    },
    "js/game/catalog.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.SCENARIOS = exports.OPPONENTS = exports.TROOPS = exports.TYPES = exports.PRICES = exports.MAX_BUILDINGS = exports.MAX_UNITS = exports.RESOURCE_KEYS = void 0;
      const types_js_1 = require("./types.js");
      var types_js_2 = require("./types.js");
      Object.defineProperty(exports, "RESOURCE_KEYS", { enumerable: true, get: function () { return types_js_2.RESOURCE_KEYS; } });
      exports.MAX_UNITS = 160, exports.MAX_BUILDINGS = 1600;
      exports.PRICES = Object.fromEntries(types_js_1.RESOURCE_KEYS.map((k) => [
          k,
          {
              buy: {
                  gold: 1,
                  wood: 3,
                  stone: 5,
                  iron: 8,
                  pitch: 7,
                  food: 2,
                  wheat: 2,
                  flour: 3,
                  hops: 3,
                  ale: 5,
                  bows: 15,
                  crossbows: 25,
                  spears: 10,
                  pikes: 15,
                  maces: 18,
                  swords: 25,
                  armor: 30,
                  leather: 15,
                  horses: 35,
              }[k],
              sell: Math.max(1, Math.floor({
                  gold: 1,
                  wood: 3,
                  stone: 5,
                  iron: 8,
                  pitch: 7,
                  food: 2,
                  wheat: 2,
                  flour: 3,
                  hops: 3,
                  ale: 5,
                  bows: 15,
                  crossbows: 25,
                  spears: 10,
                  pikes: 15,
                  maces: 18,
                  swords: 25,
                  armor: 30,
                  leather: 15,
                  horses: 35,
              }[k] * 0.55)),
          },
      ]));
      var buildings_js_1 = require("./buildings.js");
      Object.defineProperty(exports, "TYPES", { enumerable: true, get: function () { return buildings_js_1.TYPES; } });
      var troops_js_1 = require("./troops.js");
      Object.defineProperty(exports, "TROOPS", { enumerable: true, get: function () { return troops_js_1.TROOPS; } });
      exports.OPPONENTS = [
          { name: 'امیر', description: 'اقتصاد متعادل و ترکیب متنوع نیروها.' },
          { name: 'گرگ', description: 'یورش زودهنگام مزدورها و حمله‌های پی‌درپی.' },
          { name: 'نگهبان', description: 'برج‌های بیشتر و اقتصاد دفاعی برای محاصره.' },
      ];
      exports.SCENARIOS = [
          {
              name: 'جاده واحه',
              description: 'از آبادی کاروانی خود در برابر چهار یورش دفاع کنید.',
              objective: 'چهار یورش را پشت سر بگذارید',
              kind: 'survival',
              waves: 4,
          },
          {
              name: 'دژ امیر',
              description: 'ارتشی بسازید و دژ امیر را نابود کنید.',
              objective: 'دژ دشمن را نابود کنید',
              kind: 'skirmish',
          },
          {
              name: 'آخرین کاروان',
              description: 'آبادی مرزی کوچکی با پنج یورش پیاپی روبه‌رو است.',
              objective: 'با آذوقه محدود پنج یورش را پشت سر بگذارید',
              kind: 'survival',
              waves: 5,
          },
      ];
      
    },
    "js/game/sha256.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.sha256 = sha256;
      exports.bytesToHex = bytesToHex;
      const ROUND_CONSTANTS = new Uint32Array([
          0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4,
          0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe,
          0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f,
          0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7,
          0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc,
          0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
          0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116,
          0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
          0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
          0xc67178f2,
      ]);
      const rotateRight = (value, shift) => (value >>> shift) | (value << (32 - shift));
      function sha256(input) {
          const bitLength = input.byteLength * 8;
          const paddedLength = Math.ceil((input.byteLength + 9) / 64) * 64;
          const padded = new Uint8Array(paddedLength);
          padded.set(input);
          padded[input.byteLength] = 0x80;
          const view = new DataView(padded.buffer);
          view.setUint32(paddedLength - 8, Math.floor(bitLength / 0x100000000), false);
          view.setUint32(paddedLength - 4, bitLength >>> 0, false);
          const hash = new Uint32Array([
              0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
              0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
          ]);
          const words = new Uint32Array(64);
          for (let offset = 0; offset < paddedLength; offset += 64) {
              for (let i = 0; i < 16; i++)
                  words[i] = view.getUint32(offset + i * 4, false);
              for (let i = 16; i < 64; i++) {
                  const x = words[i - 15];
                  const y = words[i - 2];
                  const sigma0 = rotateRight(x, 7) ^ rotateRight(x, 18) ^ (x >>> 3);
                  const sigma1 = rotateRight(y, 17) ^ rotateRight(y, 19) ^ (y >>> 10);
                  words[i] = (words[i - 16] + sigma0 + words[i - 7] + sigma1) >>> 0;
              }
              let a = hash[0], b = hash[1], c = hash[2], d = hash[3];
              let e = hash[4], f = hash[5], g = hash[6], h = hash[7];
              for (let i = 0; i < 64; i++) {
                  const sum1 = rotateRight(e, 6) ^ rotateRight(e, 11) ^ rotateRight(e, 25);
                  const choice = (e & f) ^ (~e & g);
                  const temp1 = (h + sum1 + choice + ROUND_CONSTANTS[i] + words[i]) >>> 0;
                  const sum0 = rotateRight(a, 2) ^ rotateRight(a, 13) ^ rotateRight(a, 22);
                  const majority = (a & b) ^ (a & c) ^ (b & c);
                  const temp2 = (sum0 + majority) >>> 0;
                  h = g;
                  g = f;
                  f = e;
                  e = (d + temp1) >>> 0;
                  d = c;
                  c = b;
                  b = a;
                  a = (temp1 + temp2) >>> 0;
              }
              hash[0] = (hash[0] + a) >>> 0;
              hash[1] = (hash[1] + b) >>> 0;
              hash[2] = (hash[2] + c) >>> 0;
              hash[3] = (hash[3] + d) >>> 0;
              hash[4] = (hash[4] + e) >>> 0;
              hash[5] = (hash[5] + f) >>> 0;
              hash[6] = (hash[6] + g) >>> 0;
              hash[7] = (hash[7] + h) >>> 0;
          }
          const digest = new Uint8Array(32);
          const output = new DataView(digest.buffer);
          for (let i = 0; i < hash.length; i++)
              output.setUint32(i * 4, hash[i], false);
          return digest;
      }
      function bytesToHex(bytes) {
          return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      }
      
    },
    "js/game/maps/small.json": function (module, exports, require) {
      module.exports = {"version":2,"width":128,"height":128,"name":"حوضه بزرگ کهربایی","author":"تیم بازی","description":"سه دژ در پیرامون واحه‌ای گسترده با زمین‌های حاصلخیز در مرکز دره.","terrain":["ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssisssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiissssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiisssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssisssssssssssssss","ssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssgssssssssssssssstttttttttgggggggssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssgggggggggggsssssssssssssssssstssssgggggggssssssssssssstttttttggggggssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggssssssssssssssstttttsgggggggggssssssssssssssstssssssgssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggggsssssssssssstttttttggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggggssssssssssstttttttgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssggggggggggwggggggggggssssssssstttttttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssgggggggwwwwwwwgggggggsssssssssstttttttgggggggggggsrsssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssggggggwwwwwwwwwwwggggggssssssssstttttttggggggggggrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssggggggwwwwwwwwwwwwwggggggssssssssstttttggggggggggrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssggggggwwwwwwwwwwwwwggggggssssssssssstsgggggggggggrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggsssssssssssssggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssrsssssssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggssssssssssssssggggggggggrrrrrrrssssssssssssssssssssssssssssssssrrrrrsssssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggsssssssssssssssgggggggggrrrrrrrsssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","sssssssssssssssssssgggggwwwwwwwwwwwwwwwwwgggggsssssssssssssssgggggggssrrrrrssssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggsssssssssssssssssssgsssssssrsssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssssssssssssgggggwwwwwwwwwwwwwwwgggggssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssssssssssssggggggwwwwwwwwwwwwwggggggssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssrrrrrsssssssssssssss","ssssssssssssssssssssggggggwwwwwwwwwwwwwggggggssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssrsssssssssssssssss","sssssssssssssssssssssggggggwwwwwwwwwwwggggggssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssgggggggwwwwwwwgggggggssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssggggggggggwggggggggggssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppppssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssstssssgggggggsssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssstttttsgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggssssssssssssssssssssssssstssssgggggggsssssssssssssssssssssss","ssssssssssssssssssssssssgsssssssssssssssssssssssstttttttttggggggggggssssssssssssssssssssssstttttsgggggggggssssssssssssssssssssss","sssssssssssssssstssssgggggggsssssssssssssssssssssstttttttgggggggggggsrsssssssssssssssssssstttttttggggggggggsssssssssssssssssssss","sssssssssssssstttttsgggggggggssssssssssssssssssssstttttttggggggggggrrrrrsssssssssssssssssstttttttgggggggggggssssssssssssssssssss","ssssssssssssstttttttggggggggggssssssssssssssssssssstttttggggggggggrrrrrrrsssssssssssssssstttttttttggggggggggssssssssssssssssssss","ssssssssssssstttttttgggggggggggsssssssssssssssssssssstsgggggggggggrrrrrrrssssssssssssssssstttttttgggggggggggsrssssssssssssssssss","sssssssssssstttttttttggggggggggssssssssssssssssssssssssggggggggggrrrrrrrrrsssssssssssssssstttttttggggggggggrrrrrssssssssssssssss","ssssssssssssstttttttgggggggggggsrsssssssssssssssssssssssggggggggggrrrrrrrsssssssssssssssssstttttggggggggggrrrrrrrsssssssssssssss","ssssssssssssstttttttggggggggggrrrrrssssssssssssssssssssssgggggggggrrrrrrrsssssssssssssssssssstsgggggggggggrrrrrrrsssssssssssssss","sssssssssssssstttttggggggggggrrrrrrrssssssssssssssssssssssgggggggssrrrrrsssssssssssssssssssssssggggggggggrrrrrrrrrssssssssssssss","sssssssssssssssstsgggggggggggrrrrrrrsssssssssssssssssssssssssgsssssssrssssssssssssssssssssssssssggggggggggrrrrrrrsssssssssssssss","ssssssssssssssssssggggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggrrrrrrrsssssssssssssss","sssssssssssssssssssggggggggggrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssrrrrrssssssssssssssss","ssssssssssssssssssssgggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssrssssssssssssssssss","sssssssssssssssssssssgggggggssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgsssssssrsssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssgssssssssssssssssssssssssssssssssssss","sssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssss","ssssssssstssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggssssssssssssssssssssssssssssssss","sssssstttttttgggggggggsssssssssssssssissssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssisssssssssssssss","ssssstttttttttggggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","ssssstttttttttggggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","ssssstttttttttgggggggggsssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiissssssssssss","sssstttttttttttgggggggsssssssssssssiiiiissssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiisssssssssssss","ssssstttttttttggggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssss","ssssstttttttttggggggggsssssssssssssssisssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssisssssssssssssss","ssssstttttttttgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggssssssssssssssssssssssssssssssss","sssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggssssssssssssssssssssssssssssssssss","ssssssssstssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssgssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssstssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssstttttsgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssrssssssstttttttgggggggggggsrsssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssss","sssssssssssssssssssssssssssssssssrrrrrssssstttttttggggggggggrrrrrsssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssss","ssssssssssssssssssssssssssssssssrrrrrrrssssstttttggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssssssssssssssssssssssssrrrrrrrssssssstsgggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","sssssssssssssssssssssssssssssssrrrrrrrrrssssssssggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssss","ssssssssssssssssssssssssssssssssrrrrrrrssssssssssggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssssspssssssssssssssssssrrrrrrrsssssssssssgggggggggrrrrrrrsssssssssssssssssssssspssssssssssssssssssrrrrrrrssssssssssssss","ssssssssssspppppsssssssssssssssssrrrrrsssssssssssssgggggggssrrrrrssssssssssssssssssssspppppsssssssssssssssssrrrrrsssssssssssssss","ssssssssssspppppsssssssssssssssssssrssssssssssssssssssgsssssssrssssssssssssssssssssssspppppsssssssssssssssssssrsssssssssssssssss","sssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssss","ssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssss","ssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssss","ssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"],"spawns":{"player":{"x":24,"y":94},"player2":{"x":99,"y":94},"enemy":{"x":99,"y":24}},"raid":{"x":5,"y":5}};
    },
    "js/game/maps/medium.json": function (module, exports, require) {
      module.exports = {"version":2,"width":256,"height":256,"name":"مرز دو واحه","author":"تیم بازی","description":"دو واحه بزرگ و زنجیره‌ای از آبادی‌های مرزی، گذرگاه‌های گسترده کویری را در بر گرفته‌اند.","terrain":["ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssissssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsgsssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssstsgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssstttgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssgssssssssssssssssssssssssssssssssssssssssstttttttggggggsgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrgggggggggssssssssssssssssssssssssssssssssssstttttttttsgsssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrgggggggggggsssssssssssssssssssssssssssssssstttttttttttssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggrrrggggggggggggggsssssssssssssssssssssssssssssstttttttttttssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssssssssstsstsssssssssssssssssssssssssssssssssssssssssssssssggggrggggggggggggggggssssssssssssssssssssssssssssstttttttttttsssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsspsssssssssssssssssssssssstttttttttttttsssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggpppppssssssssssssssssssssssstttttttttttssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssss","ssssssssssssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggpppppppsssssssssssssssssssssstttttttttttssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggpppppppppssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssgssggggggggggggggggggggggpppppppssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssss","sssssssssssssssssssssstttttttssggsssssssssssssssssssssssssssssssggggggggggggggggggggggggggggggggggpppppssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssss","ssssssssssssssssssssssstttttggggggggsssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggsspsssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssstgggggggggggsssssssssssssssssssssgggggggggggggggggggggtgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggsssssssssssssssssggggggggggggggggggggtttttttgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggssssssssssssssssggggggggggggggggggggtttttttttggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggsssssssssssssgggggggggggggggggggggtttttttttttgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggssssrsssssssggggggggggggggggggggggtttttttttttggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggssrrrrrssssgggggggggggggggggggggggtttttttttttgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssgggggggggggggggggggrrrrrrrssggggggggggggggggggggggwtttttttttttttgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggsrrrrrrrsggggggggggggggggwwwwwwwwwtttttttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggrrrrrrrrrgggggggggggggwwwwwwwwwwwwtttttttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssgggggggggggggggggsrrrrrrrggggggggggggwwwwwwwwwwwwwwtttttttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggssrrrrrrrgggggggggggwwwwwwwwwwwwwwwwtttttttttwwggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggsssrrrrrgggggggggggwwwwwwwwwwwwwwwwwwtttttttwwwwggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggsssssssrsggggggggggwwwwwwwwwwwwwwwwwwwwwwwtwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssgggggggggssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssgsssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssstsssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssstttttttssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssstttttttttsssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssptttttttttsssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssptttttttttttsssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssspptttttttttttssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssptttttttttttssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssstttttttttttttsssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssstttttttttttssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssstttttttttttgsssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssstttttttttttggggsssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssstttttttttggggggssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssstttttttttgggggggsssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssstttttttggggggggssssgggggrggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggsrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssgggtggggggggggggssssgggrrrggggggwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggggggggsssggrrrrrgggggggwwwwwwwwwwwwwwwwwwwwwggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggggggggssssgrrrrrggggggggggwwwwwwwwwwwwwwwggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssgggggggggggggggggggggsssrrrrrrrggggggggggggggggwggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssgggggggggggggggggggggssssrrrrrggggggggggggggggggggggggggggtgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggggggggggggggggsssrrrrrgggggggggggggggggggggggggggtttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssgggggggggggggggggggggsssssrrrggggggggggggggggggggggggggggtttggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssgggggggggggggggggggggssssssrssgggggggggggggggggggggggggggtttggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggggggggsssssssssssgggggggggggggggggggggggggtttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssggggggggggggggggggggtttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssggggggggggggggggtttttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssggggggggggggtttttttttttggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssissssssssgssssssssssssssssssssssssssssssssssssgsssstttttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssstttttttsgggggggggggssssssssssssssssssssssssssssssssssssssssssssissssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssssssssstssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssstttttttttsssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssiiissssssssgggggggtttttttsssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssssssssssssssssiiissssssggggggggggggtgggggsssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggsssssssssssssssssssssssssssssssssssssssssssssiiiiisssgggggggggggggggggggggsssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssiiisssgggggggggggggggggggggggsssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssiiisssgggggggggggggggggggggggsssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssiiissgggggggggggggggggggggggggsssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppppsssssssssssssssssssssssssssssssssssssssssssissssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssrssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssrrrrrsssssgggggggggggggssssstsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssrrrrrrrsssssgggggggggggsssstttttsssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssrrrrrrrsssssggggggggggggsstttttttssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssrrrrrrrrrssssgggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssrrrrrrrssssssggggggggggggttttttttssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssggggggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsstttssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssgssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssrsssssssssssssssssssssiiissssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggssstsssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssrrrrrsssssssssssssssssssiiisssssssssssssssssssssssssssggggggggggggggggggggggggggggggggggggggggggggttttttssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssrrrrrssssssssssssssssssssissssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggttttttttssssssssssssssssrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssrrrrrrrsssssssssgsssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggwggggggggggggggggggggtttttttttsssssssssgssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssrrrrrssssssgggggggggssssssssssssssssssssssssssssssggggggggggggggggggwwwwwwwwwwwwwwwwwggggggggggggtttttttttsssssgggggggggsssrrrrrrrsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssrrrrrssssgggggggggggggsssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwggggggggttttttttttssssgggggggggggsssssrssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssgssssssgssssssssssssssssssssssssssssssssrssssssgggggggggggggssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggtttttttttsssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggtttttttttttggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggtttttttttsgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtttttttttggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssggggggggggggggssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgtttttttttggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwtttttttttggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggssssssssssssssssssssssssssssssgggggggtgssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwtttttttggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggsssssssssssssssssssssssssssssssssgtttttssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwtttttggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssgtgggggggggggggggggggssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggsssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggsssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssstttttttttggggggggggggggssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttggggggggggggsssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttsgggggggggssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttsssssgsssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssstttttttttttttsssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssspssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssstttttttttttsssssssssssspppppsssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssstttttttttssssssssssssspppppsssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssstttttttttsssssssssssspppppppssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssstttttttsssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssstssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtgggwwwwwwwwwwwwwwwwwggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggtttggggggggggwgggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggtttgggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggtttgggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggttttttggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggtttttttgggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggtttttttgggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtttttttssssssssssssssssssssssssssssssssspssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssgggggggggggggtttttttttsssssssssssssssssssssssssssssspppppssssssssssgsgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssggggggggggggggtttttttsssssssssssssssssssssssssssssspppppppsssggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssggggggggggggggtttttttssssssssssssssssssssssssssssspppppppppgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssggggggggggggggtttttssssssssssssssssssssssssssssssspppppppgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssrssssggggggggggggggsttsssssssssssssssssssssssssssssssssspppppsgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssrrrrrsssggggggggggggsssssssssssssssssssssssssssssssssssssssspssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssrrrrrssssggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssgssgssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssgssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssgggggsgggggggsssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggsssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssstsggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssstttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssttttttttttgggggggggggggggspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssttttttttttgggggggggggggpppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggpppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggpppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssstttttttssggggggggggpppppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssstsssssssgggggggsspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssstssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssstttttttgggggggggsssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttgggggggggsssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssstttttttttttgggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssstttttttggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssspssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"],"spawns":{"player":{"x":32,"y":216},"player2":{"x":216,"y":216},"enemy":{"x":216,"y":32}},"raid":{"x":5,"y":5}};
    },
    "js/game/maps/large.json": function (module, exports, require) {
      module.exports = {"version":2,"width":512,"height":512,"name":"کرانه‌های دریای کهربایی","author":"تیم بازی","description":"چهار حوضه بزرگ دریاچه و منابع پراکنده، کرانه‌های دریای کهربایی را شکل می‌دهند.","terrain":["ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssissssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssrssssssssssssssgssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrssssssssgggggggggggssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrsssssgggggggggggggggsssssiiissssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrssssgggggggggggggggggsssssisssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssrrrrrrrssgggggggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrsssgggggggggggggggggggssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrssgggggggggggggggggggggssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrssssgggggggggggggggggggsssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssrsssssgggggggggggggggggggssssssssssssssssssssssssssssssssgggggggggggggggggggggggggssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssssssssssgggtggggggggggggggggggissssssssssssssssssssssssspppppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggsssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggsssssssssssssssssssssssssssssssssssgtttttggggggggggggggiiiiisssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssssssssssssstttttttgggggggggggggiiiiiiissssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssstttttttttgggggggggggiiiiiiiiissssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssstttttttttgggggggggggsiiiiiiisssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggtttttttttttssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssstttttsssgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgssttsssssssssssssssssssssssssssssssssssssttttttttttssssgssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtttttttttttttsssssssssssssssssssssssssssgggggggggssssssssrsssssssssssssssssssssssssssssstttttssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssttttttttttssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggstttttttttttsssssssssssssssssssssssssssgggggggggggssssrrrrrrrssssssssssssssssssssssssssstttttsgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggsstttttttttttssssssssssssssssssssssssssgggggggggggggssrrrrrrrrrssssssssssssssssssssssssssstttsggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggssstttttttttttsssssssssssssssssssssssssgggggggggggggggrrrrrrrrrrrssssssssssssssssssssssssssstgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsgsssssssstttttttttssssssssssssssssssssssssssgtgggggggggggggsrrrrrrrrrssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssstttttttgggggggggggsrrrrrrrssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssstttttttsssssssssssssssssssssssstttttttttgggggggggsssssrsssssssssssssssssssssssssssssssgggggggggggggggggssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssstsssssssssssssssssssssssssstttttttttttgggggggggggssssssssssssssssssssssssssssssssssgggggggggggggggggsrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssgsssstttttttttssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggggsssssssssssssssssssssssssssssssggggggggggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssggggggggtttttttttttsssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggsssssssssssssssssssssssssssssssgggggggggggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssggggggggggtttttttttssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssstttggggggggggggggggggggssssssssssssssssssssssssssssssggggggggggggggggrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssssgggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssgggggggggggggggstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstggggggggggggggggggggsssssssssssssssssssssssssssssssgggggggggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssissssssgggggggggggggggstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssggggggggggggggtttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssgggggggggggggggsrrrrrrrrrssssssssssssssssssssssssssssssssiiissssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssgggggggggggggtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggggggsssrrrrrrrsssssssssssssssssssssssssssssssssiiissssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssgggggggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssrsssssssssssssssssssssssssssssssssssiiiiisssggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssgggggggggggggtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssiiisssggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrsssssggggggggggggtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissssggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssgggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssggggggggggggttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssgggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssgsssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssgggggggssttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssggggggggggggggiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssgssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssggggggggggggggggggggiggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssgggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssgggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssgggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssgggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissgggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssgggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggwggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggwgggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssttttttttttssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssttttttttttgsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssggggtttttttgggssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssstggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssggggggtttttgggggsssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggssssssssssssssssssssssssssssssssssssssssstttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssggggggggtggggggggssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggggsssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssstttttttttggggggggggggggggggsssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggsssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssstttttttttggggggggggggggsssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssstttttttttttsssssgsssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissggggggggggggggggssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisgggggggggggggggsssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissgggggggggggggssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisgggggggggggggssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssstttttttttssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssgggggggggggssrssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssstttttttssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssgggggggssrrrrrssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssstttttsssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssgsssssrrrrrssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssstssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssggggggggggggggggsssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggtggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggsssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssrsssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgtttttttttsssssssssssssssssssssssssssssssssssssssssssssssstssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiggggggggggggggsrrrrrrrsssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtttttttgsssssssssssssssssssssssssssssssssssssssssssssstttttsgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssgsssssssrrrrrrrrrssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggtttttggssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssrrrrrrrrrssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggtggggsssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssrrrrrrrrrrrsssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssttttttttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssrrrrrrrrrssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssrrrrrrrrrsssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssrrrrrrrssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssrsssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssstsgggggggggggggggggigggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpppwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggiiigssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpppppwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpppwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwpwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsstssssssgggggsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssgggggggsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssgggggggsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssgggggggsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsgggggggggssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssgggggggggggggggsssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttgggggggggggggggggggsssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggggggssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggggggsssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggwgggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggggggggssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggggggsssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggggggssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsgggggggggggggggggggsssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssgggggggggggggggssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssgsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssstgggggggggsssssssssrrrrrrrssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssstttttggggggggsssssssrrrrrrrrrssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggsssrrrrrrrssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggsrrrrrrrssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggrrrrrrrssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggggrrrrrssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssttttttttgggggggggggggggggsrsssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggggggsssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiiiwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggggggssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssttttttggggggggggggggggggssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssstgtggggggggggggggggggggsssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssrrrrrrrggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsstssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssgggggggsssssssssssssssssssssssssssssssssssssssssrrrrrrrggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssrrrrrrrrrggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssrrrrrrrssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssrrrrrrrsssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggtggggggggggggggggggssssssssssssssssssssssssssssssssssssssrrrrrrrssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggssssssssssssssssssssssssssssssssssssssssrrrrrssssgggggggsssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgsgggggggggggssssssssssssssssssssssssssssssssssssssssssrssssssgggggggssssstttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttttssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssgggggssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggissssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggsssttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggiiiiiiisssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssgssssttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggiiiiiiiiissssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttsssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssgggggggggggggggiiiiiiisssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttsssgggggggggggggggssissssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssstsstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssstttttttsssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssstttttttttssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwggggggggggrgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssstttttttsssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwgggggggggrrrrrrrgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwgggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppppsssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggwgggggggggggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssstttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggggggggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssgssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggsssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssststssssssssssssssssssssssrrrrrrrssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssgssssssssssssssrsssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssstttttttttsssssssgsssssssssssrrrrrrrssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssrrrrrssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssstttttttttttssssgggggssssssssrrrrrrrrrsssssssss","sssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssrrrrrrrsssssssssssssssssssssssssssssrsssgggggggggggggggggggggggsssssssssssssssssssssssstttttttttttsssgggggsssssssssrrrrrrrssssssssss","ssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgtgggggggggggggssssrrrrrssssssssssssssssssssssssssssrrrrrsgggggggggggggggggggggggssssssssssssssssssssssssstttttttttsssgggggggssssssssrrrrrrrssssssssss","sssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssrrrrrgggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggsssssrsssssssssssssssssssssssssssssrrrrrrrggggggggggggggggggggggggssssssssssssssssssssssssstttttttssssgggggggssssssssrrrrrrrssssssssss","sssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssrsssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggssssssssssssssssssssssssssssssssssrrrrrrrggggggggggggggggggggttgssssssssssssssssssssssssssssstsssssssgggggggsssssssssrrrrrsssssssssss","ssssssssssssssssssssrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggssssssssssssssssssssssssssssssssrrrrrrrrrggggggggggggggggtttttttsssssssssssssssssssssssssssssssssssgggggggggssssssssssrsssssssssssss","sssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssgsrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggsssssssssssssssssssssssssssssssssrrrrrrrggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssss","sssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggsssssssssssssssssssssssssssssssssrrrrrrrsggggggggggggggtttttttttttssssssssssssssssssssssssssssssssssggggggggssssssssssssssssssssssss","ssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssstssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttggggggggggssssssssssssssssssssssssssssssssssrrrrrsssgggggggggggggtttttttttttsssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssss","sssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssstttssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttggggggggggggsssssssssssssssssssssssssssssssssssrsssssssggggggggggtttttttttttttssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssstttttssssssssssssssssssssssssssssssssssssssssssssssssgggggggsstsssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssgggggggggtttttttttttssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsstttttssssssssssssssssssssssssssssssssssssssssssssssssgggggggstttsssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssggggggtttttttttttsssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggsstttttsssssssssssssssssssssssssssssssssssssssssssssssssgggggsstttsssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssstttttttttssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssgssstttttttttssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssss","sssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssttttttssssssssssssssssssssssssssssssssssssssssssssssssssgsstttttttsssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssttttttttttssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssss","sssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssstttttttttttgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssstttttttttssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssss","sssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssstttttttttttggggggggggggssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggsstttttssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssstttttttttttgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssgggggggggggggggggggssssssissssssssssssssssssssssssstttttttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsstttttsssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssstttttttttsgggggggggggggssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssggggggggggggggggggggssssiiiiisssssssssssssssssssssstttttttttttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssstttttttttgggggggggggggggsssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssgggggggggggggggggggggsssiiiiisssssssssssssssssssssssttttttttttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggsssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssstttttttttggggggggggggggggssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssss","ssssssssssssssssgggggggggggggggggggggsssiiiiiiisssssssssssssssssssssstttttttttttttgggggggggssssissssssssssssssssssssssssssssssssssssrsssssssssgggggggsssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssgsrssssssssssssssssssssssssssssstttttttttgggggggggggggggggssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssss","sssssssssssssssssggggggggggggggggggggssssiiiiisssssssssssssssssssssssttttttttttttgggggggggssssiiisssssssssssssssssssssssssssssssssrrrrrssssssssssgsssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssstttttttggggggggggggggggggsssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssss","sssssssssssssssssgggggggggggggggggggsssssiiiiissssssssssssssssssssssssttttttttttsgggggggggsssiiiiisssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssstttttgggggggggggggggggggsssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppppsssssssssssssssssssssssssssss","ssssssssssssssssssggggggggggggggggsssssssssissssssssssssssssssssssssssstttttttssssgggggggsssssiiisssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggsssssssssssssssssssssssssssssstsgggggggggggggggggggggssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssss","sssssssssssssssstssgggggggsgsssssssssssssssssssssssssssssssssssssssssssssstssssssssgggggsssssssisssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssss","ssssssssssssssstttssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssss","sssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsggggggggggggggggsssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttggggggggggggggggsssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttgggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssstttttttggggggggggggggssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssstttttttgggggggggggggssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssstttttttttgggggggggggssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssstttttttsgggggggggggssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssstttttttsssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssstttttttssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiissssssssssssssssssssssssssssssssstttttsssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssstttttssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssstttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssiiiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssspsssssssssssssssssssssssssssssssssssssssssssssrsssssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggpppssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggpppppsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggpppsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssgggggggggggggggggggggpgssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssgggggggggggssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssgggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssspsssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssgggggggggggggggstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssspppppsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssgggggggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggspppppppssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssspppppsssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssgggggggggggggggggttttttttttsssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssspsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssgggggggggggggggggtttttttttttsssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggsssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssggggggggggggggggggttttttttttsssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssgssgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttgggggggssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssggggggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssgggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggtgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggtggggsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggrrrrrrrsstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggrrrrrrrrtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssgggggggggggggtttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggrrrrrrrrtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssrssssgggggggggtttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttgggggggggssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggrrrrrrttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssrrrrrssssgggggggsstssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggggsssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggrrrrrrtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssrrrrrrrssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggrrrrrrtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggrrrrrrrrrttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssrrrrrsssssssssssssssssssssssssssssssssssssssssssssisssssggggggggggggggggggrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsrrrrrssssssssssssssssssssssssssssssssssssssssssiiiiiiisssgggggggggggggggggsrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssststsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssrsssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssgggggggggggggggsssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggtggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttggggggggsssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiissssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggssssisssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttgssssssiiiiiiisssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssiiiiiiiiisssssssssssssssiiiiiiiiisssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssiiiiiiisssssssssssssssssiiiiiiisssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssisssssssssssssssssssssiiiiisssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssisssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssgsssssssssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssiiisssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssiiiiissssssssssssssssgssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssiiisssssssssssssgggggggggsstttttttttsssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssissssssssssssgggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssgggggggggggggggggggggssssssssssssssssssssssssssgggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssgsssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssgggggggggggggggggggggggsssssssssssssssssssssssssgggggggggggggtttttttttttsssssssssssssssssssssssssssissssssggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssgggggggggggggggggggggsssssssssssssssssssssssssggggggggggggggtttttttttttsssssssssssssssssssssssssiiiiissggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggtttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssgggggggggggggggggggggssssssssssssssssssssssssssggggggggggggtttttttttttttssssssssssssssssssssssssiiiiisgggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssgggggggggggggggggggsssssssssssssssssssssssssssgggggggggggggtttttttttttssssssssssssssssssssssssiiiiiiiggggggggggtttttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssgggggggggggggggggtgssssssssssssssssssssssssssssggggggggggggtttttttttttsssssssssssssssssssssssssiiiiiggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssggggggggggggtttttttssssssssssssssssssssssssssssggggggggggtttttttttttsssssssssssssssssssssssssiiiiiggggggggggggttttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrssssssssssgggggggggtttttttttssssssssssssssssssssssssssssggggggggggtttttttttssssssssssssssssssssssssssssisgggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssgggggstttttttttssssssssssssssssssrssssssssssgggggggggtttttttttssssssssssssssssssssssssssssssggggggggggggggttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsstttttttttttsssssssssssssssrrrrrsssssssssgggggggggtttttttssssssssssssssssssssssssssssssggggggggggggggggttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssrrrrrrrsssssssssgggggggggsstssssssssssssssssssssssssssssssssssggggggggggggggggggtgtssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssgsssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssrrrrrrrsssssssssssssgsssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssstttttttssssgggggsssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttsssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssssstttttttttssgggggggssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssstttsssssssssssssssssssssssssssssggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssssssssssssttttttttsssssssssssssssssssssssssssssssssssssssssssssstttttttssgggggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssgggtgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssstttttttssgggggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssstttttgggggggggggspssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssstttttttttttttssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssttttttttsssssssssssssssssssssssssssssssssssssssssssssstttttsssgggggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssstttttttggggssssspppppsssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssttsssgggggggggggssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssstttttttsssssgssssssssssssssssssssstttttttsssssssspppppppsssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssstttttttttttggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggrggggsssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggsssssssssssssssstttttttssssssspppppppppsssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssstttttttttttgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssstttgsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggsssssssssssssstttttttttssssssspppppppsssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssstttttttttggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssggtggggggsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssstttttttgggggggggggggsssssssssssssstttttttssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssstttttttgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssssrsssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssstttttggggggggggggggggssssrssssssstttttttssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggttgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssrrrrrsssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssgtgggggggggggggggggggsrrrrrssssttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssrrrrrrrssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggrrrrrsssssttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggsssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssrrrrrrrssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggrrrrrrrssssttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssrrrrrrrrrsssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggrrrrrsssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssrrrrrrrssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggggrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggrrrrrgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssrrrrrrrssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggrgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssrrrrrsssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssrsssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggggggggggggggggwggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssggpggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggwwwwwwwwwwwwwwwgggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssspppppppggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggwwwwwwggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssspppppppggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgwwwwwwwwwwwwwgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssgggggggsssssrrrrrssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssspppppppppsssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssspsssssssssssgsssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssspppppssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssspppppppppssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggsspppppppsssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggsspppppsssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiiiwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggsspssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiiiiiwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssgssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwiwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssgggggggggggssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssgggggggggggggsssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrsssssssssssssssssssssssssssssssssssssgggggggggggggggggggggwgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssgggggggggggggggggssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssgggggggggggggggggggssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwggggggggggggggsssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssgggggggggggggggggggssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssgggggggggggggggggggggisssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggiiiiiiissssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggiiiiiiiiissssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggiiiiiiisssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggisssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssggggggggggggssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssgsssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssstttttttttsssssssssssssssssssssssstssgggggggggggggggggssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgggggggggssssspppppppsssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssstttttttssssssssssssssssssssssstttttgggggggggggggggggggssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssgggggggggggggsspppppppppsssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssggtggssssssssssssssssssssssstttttttgggggggggggggggggggssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssgggggggggggggggsspppppppsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssissssssssssssssgggggggssssssssssssssssssssstttttttttggggggggggggggggggssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssgggggggggggggggggsspppppssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssiiiiisssssssssssgggggggggsssssssssssssssssssstttttttttgggggggggggggggggggssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssgggggggggggggggggsssspssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggtggggssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssiiiiiiissssssssssgggggggggsssssssssssssssssssstttttttttsgggggggggggggggggsssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsstttttttsssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssiiiiiiiiissssggggggggggggggsssssssssssssssssssstttttttttsgggggggggggggggggssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssiiiiiiisssgggggggggggggggggsssssssssssssssssstttttttttttsgggggggggggggggspsssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssgssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssiiiiisssgggggggggggggggggsssssssssssssssssssstttttttttssssgggggggggggspppppssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssgggggggggggssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssggtggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssisssssgggggggggggggggggsssssssssssssssssssstttttttttsssssssssgsssssspppppssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssgggggggggggggsssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssstttttgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssgggggggggggggggggggsssssssssssssssssssttttttttttsssssssssssssspppppppsssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssgggggggggggggggggssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssgggggggggggggggggsssssssssssssssssssstttttttttsssssssssssssssspppppsssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssgggggggggggggggggggssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssgggggggggggggggggsssssssssssssssssssssttttttttsssssssssssssssspppppsssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssgggggggggggggggggggssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttsssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssgggggggggggggggssssssssssssssssssssssstttttttsssssssssssssssssspsssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssgggggggggggggggggsssssssssssssssssrrrrrrrgsssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssgggggggggggssssssssssssssssssssssssssstsstssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssgggggggggggggggssssssssssssssssssrrrrrrrgggggssssssssssissssssssssssssssssssssssssssssssssss","ssssssssssssssssssttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssgsssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssgsssgssssssssssssssisssssssssrrrrrggggggggsssssssiiisssssssssssssssssssssssssssssssssss","sssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssiiiiiiisssssgggrgggggggggggsssssiiiiissssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssiiiiiiiiisssgggggggggggggggggssssiiiiissssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssttssssssssssssssssssssiiiiiiissssgggggggggggggggggsssiiiiiiisssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggttttttsssssssssssssssssssssissssssgggggggggggggggggggsssiiiiissssssssssssssssssssssssssssssssss","ssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggtttttttsssssssssssssssssssssssssssgggggggggggggggggggsssiiiiissssssssssssssssssssssssssssssssss","sssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggtttttttttssssssssssssssssssssssssssgggggggggggggggggggssssiiisssssssssssssssssssssssssssssssssss","ssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggtttttttssssssssssssssssssssssssssgggggggggggggggggggggssssissssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggttttttssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsttsssssssssssssssssssssssssssssggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggsssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssstggtggggggsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggsssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssstttttttgsssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggsssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggsssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggsssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssstsstsssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggggggggggggggggwggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggtgggggggggggggggggggggggggggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtttttttggggggggggggggggggggggggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggtttttttttttgggggggggtggtgggggggggggggggrgggggggggggsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssgggggggtttttttttttgggggggtttttttggggggggggggrrrrrggggggsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssgggtttttttttttttgggggtttttttttggggggggggrrrrrrrggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssgsttttttttttttggggggtttttttttggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssssssssssssssgssssssssssrrrrrrrsssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssggggggtttttttttttgggggtttttttttttgggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssssstssgggggggggggsssssrrrrrrrsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssgggggggtttttttttggggggggtttttttttgggggggggrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssssssssssssssssssssssssssssssttttttgggggggggggggsssrrrrrrrsssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssggggggggggtggtssssssssssstttttttttggggggggggrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssssssssssssssssssssssssssttttttttgggggggggggggsssrrrrrssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssspppppppssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssggggggggggggggggssssssssssstttttttgggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssssssssssssssssssssssssssssttttttttttgggggggggggggssssrssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssstsstsgggggggggggrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssssrssssssssssssssssssssssstttttttttggggggggggggggggsssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssgggggggggsrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssrrrrrrrssssssssssssssssssstttttttttgggggggggggggggggggsssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssspppssssssssssgssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssssssssssssssssgggggggggggggsrsssssssssssssssssssssssssssssssssssssssssssssssssssssssgtgggggggggggggiiiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssrrrrrrrrrsssssssssssssssssssttttttggggggggggggggggggggggssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssspsssssggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssststttgggggggggggggiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssrrrrrrrrrssssssssssssssssssstttttgggggggggggggggggggggggssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttggggggggggggggsisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggsssssssrrrrrrrrrsssssssssssssssssssstttgggggggggggggggggggggggggsssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggtttttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggssssssrrrrrrrrrrrsssssssssssssssssssstssgggggggggggggggggggggggssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggttttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssgggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggssssssssrrrrrrrrrssssssssssssssssssssssssgggggggggggggggggggggggssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssgssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssssssgrrrrrrrrrsssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssgggggrrrrrrrrrsssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggsssgggggggrrrrrrrssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggtggggggggggggrggsssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssrsssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttsssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggtttggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssrsssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggtttgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggstttgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggtttttggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggttttttggggggggggggggggsssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggttttttgggggggggggggggsssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggtttttttgggggggggggggggsssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggstttttggggggggggggggggssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggstttttgggggggggggggggssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggsssstssgggggggggggggggssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwwwwwggggggggggggssssssssssgggggggggggsssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggssssssssssssgggggggggssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggwwwwwwwwwwwwwwwwwwwwwwwgggggggggggggsssssssssssssssssgssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggwwwwwwwwwwwwwwwwwwwggggggggggggggssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggwwwwwwwwwwwwwggggggggggggggggssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggtgigggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggpgggggwgggggggggggggggggggggsssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggtttiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggpppgggggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggttttiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggpppppgggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiissssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggpppppggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttiiiiitsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggpppppppgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttiiiiitsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggpppppggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttittttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggpppppgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggpppgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgpgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssrrrrrssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggssssssssssrsssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssgggggggggssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttgggggggggsssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttssggggggggggsssssssssssssssssssssssssssssrssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssstttsssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggggggggssssssssssssssssssssssssrrrrrggggggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssrrrrrrrsssssssssgsssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttggggggggggggggssssssssssssssssssssssrrrrrrrggggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsstttttssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssstssssrrrrrrrssssssgggggggsssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggtsssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggggggsssssssssssssssssssssrrrrrrrgggggggggggggggggggggstssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggstttttssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggstttttttrrrrrrrrrssssgggggggggsssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtttttsssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttgggggggggggggggssssssssssssssssssssrrrrrrrrrgggggggggggggggggggtttttssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggttttttsssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtttttttttrrrrrrrssssgggggggggggsssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggtttttttssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggggggggggssssssssssssssssssssrrrrrrrgggggggggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggtttttttssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggtttttttttrrrrrrrssssgggggggggggssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtttttttssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssgggggggggggsssssssssssssssssssssrrrrrrrssgggggggggggggggstttttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggtttttttttsssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggtttttttttttrrrrrsssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggttttttttsssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssgggggggggggssssssssssssssssssssssrrrrrsssssgggggggggggggstttttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggtttttttttttssrssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggttttttttttssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssgggggggggsssssssssssssssssssssssssrssssssssgggggggggggsstttttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssrsssssggggggggggggtttttttttttsssssggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssgggggggggggggggttttttttsssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssgggggggssssssssssssssssssssssssssssssssssssgggggggggssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggttttttttsssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssggggggggggtttttttttttttsssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssggggggggggggggtttttttssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssstttttsssssssssssgsssssssssssssssssssssssssssssssssssssssssssgsssssstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggttttttttssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssgggggggggtttttttttttssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssgggggggggggggtttttttssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssstsssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggstttttttssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssgggggggggtttttttttttsssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssgggggggggssstttttsssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssspppppppppsssssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrgggggggggggggssststttssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssgggggggstttttttttttssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssgsgssssssstsssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssrrrsgggggggggsssssssstssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssgssssstttttttttsssssgggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssgssgsssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssrrrrrssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssstttttttttssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssggggggggggssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssstttttttsssssssssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssrrrrrrrrrssssgsssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssstsssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsstttttssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssrsgggggggggggggggsssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggtttttttssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggtttttsssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggttttttsssssssssssssssssspppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsssspssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggtttttssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggggspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggtttttsssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggggsspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggggtttttsssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssrsssssssssssssssssssssssssssssssssssgggggggggggggggggggggsspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggstttssssssssssssssssssspppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssgsssssssrrrrrssssssssssssssssssssssssssssssssssgggggggggggggggggggsssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggssstssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssgggggggggggggggsssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssgggggggsssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiiiisssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssgggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssgsstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssstttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssststttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttsssssssssssssssssssssssssssssssssssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssstttttsggssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssgttggggggggssssssssssssssssssssssssssssssssssssssssgggggggggggggggsstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssstssgggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssggggggggggggggggttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssgggggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssstttttttgggggggggsssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssggggggggggggggtttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttgggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggggggtttttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssrrrrrrrrrsssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssssgggggggggggggtttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttgggggggggsssssssssssiiiiiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrsssssssgssssssssssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssssrssggggggggggggstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggsssssssssssiiiiiiisssssssssssssssssssssss","sssssssssssstttttttttttgggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrsssgggggggggssssssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssssrrrssgggggggggggssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttgggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssrrrrrrrsgggggggggggggsssssssssssssssssssssssssssssgggggggggggggggggggggggsssssssssssssssssssssssssssssssrrrrrssssgggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssiiiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssiiiiissssssssssssssssssssssss","ssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssrrrrrsgggggggggggggggsssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssrrrrrsssssgggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssisssssssssssssssstssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttggggggggsssssssssssssssissssssssssssssssssssssssss","ssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssrssgggggggggggggggggssssssssssssssssssssssssssssgggggggggggggggggggggsssssssssssssssssssssssssssssssrrrrrrrssssssgssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggsssssssssssssssssssssssssssssssssssssssssss","sssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssgggggggggggggggggggggssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggsssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgssgstttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstssssssgsssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggsssssssssssssssssssssssgggggggggggggggggggssssspsssssssssssssssssssssssiggggggggggggggggssrssssssssssssssssssssssssssssssssrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggtttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsgggggggggssssssssssssssssssssssgggggggggggggggggggssspppppssssssssssssssssssssiiiggggggggggggggsrrrrrsssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssspsssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggtttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggssssssssssssssssssssgggggggggggggggggggggspppppppsssssssssssssssssssiiisgggggggggggssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssgggggggggggggggggggsspppppppsssssssssssssssssssiiissssssgssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssggggggggggggggttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssgggggggggggggggggggspppppppppsssssssssssssssssiiiiissssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggtggtgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggssssssssssssssssssssgggggggggggggggggggsspppppppsssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgsspssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgtggggggggggggggggggssssssssssssssssssssgggggggggggggggggssspppppppsssssssssssssssssssiiissssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggsssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttgggggggggggggggsssssssssssssssssssssgggggggggggggggggsssspppppssssssssssssssssssssiiisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssstttttttggggggggggggggsssissssssssssssssssssggtggggggggggggssssssspsssssssssssssssssssssssisssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssstttttttttgggggggggggggssiiisssssssssssssssstttttttggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssttttttttttgggggggggggssiiiiissssssssssssssttttttttttggggssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssssrgggggggsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssgggggggggsssiiiiisssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssssrrrrrsgsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssgggggggsssiiiiiiisssssssssssstttttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssssspssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssstttttttttttsssssgsssssssiiiiisssssssssssssstttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssrrrrrrrsssssssssssssssssssssssss","ssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssiiiiissssssssssssssttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssrrrrrssssssssssssssssssssssssss","ssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssiiisssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppsssssssssssssssssssrssssssssssssssssssssssssssss","sssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttssssssssssssssssisssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppppsssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssspppppsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggggsstsssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspppppssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssgggggggggggggggsttttttsssssssssssssssssssssssssssssssssssssssssssrrrrrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssspssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrsssssssgggggggggggggsttttttttttssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssgggggggggggsstttttttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrsssssgggggggggsssttttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrrrssssssssgsssssstttttttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrrrssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrrrrrrrsssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssrssssssssssssssssssssstttttttssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstttttsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","sssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssstsssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss","ssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssssss"],"spawns":{"player":{"x":32,"y":472},"player2":{"x":472,"y":472},"enemy":{"x":472,"y":32}},"raid":{"x":5,"y":5}};
    },
    "js/game/map-definition.js": function (module, exports, require) {
      "use strict";
      var __importDefault = (this && this.__importDefault) || function (mod) {
          return (mod && mod.__esModule) ? mod : { "default": mod };
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.BUILTIN_MAPS = exports.LARGE_MAP = exports.MEDIUM_MAP = exports.SMALL_MAP = exports.STARTER_BUILDINGS = exports.MAX_MAP_UPLOAD_BYTES = exports.MAX_MAP_BYTES = exports.MAX_MAP_SIZE = exports.TERRAIN_CODES = void 0;
      exports.mapSizeLabel = mapSizeLabel;
      exports.parseMap = parseMap;
      exports.decodeMap = decodeMap;
      exports.encodeMap = encodeMap;
      exports.mapFingerprint = mapFingerprint;
      exports.validateMap = validateMap;
      const sha256_js_1 = require("./sha256.js");
      const small_json_1 = __importDefault(require("./maps/small.json"));
      const medium_json_1 = __importDefault(require("./maps/medium.json"));
      const large_json_1 = __importDefault(require("./maps/large.json"));
      const catalog_js_1 = require("./catalog.js");
      exports.TERRAIN_CODES = {
          s: 'sand',
          w: 'water',
          g: 'grass',
          t: 'trees',
          r: 'stone',
          i: 'iron',
          p: 'pitch',
      };
      function mapSizeLabel(size) {
          return `${{ 128: 'Small', 256: 'Medium', 512: 'Large' }[size]} (${size} × ${size})`;
      }
      const teams = ['player', 'player2', 'enemy'];
      const NEIGHBORS = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
      ];
      function object(v) {
          if (!v || typeof v !== 'object' || Array.isArray(v))
              throw Error('Invalid map object.');
          return v;
      }
      function keys(v, allowed) {
          if (Object.keys(v).some((key) => !allowed.includes(key)))
              throw Error('Unknown map field.');
      }
      function point(v, size) {
          const p = object(v);
          keys(p, ['x', 'y']);
          if (!Number.isSafeInteger(p.x) ||
              !Number.isSafeInteger(p.y) ||
              p.x < 1 ||
              p.y < 1 ||
              p.x > size - 2 ||
              p.y > size - 2)
              throw Error(`Map anchors must be integer coordinates within 1–${size - 2}.`);
          return Object.freeze({ x: p.x, y: p.y });
      }
      const parsedMaps = new WeakSet();
      function parseMap(value) {
          if (value && typeof value === 'object' && parsedMaps.has(value))
              return value;
          const v = object(value);
          keys(v, [
              'version',
              'width',
              'height',
              'name',
              'author',
              'description',
              'terrain',
              'spawns',
              'raid',
          ]);
          if (v.version !== 2 || ![128, 256, 512].includes(v.width) || v.height !== v.width)
              throw Error('Unsupported map format. Use version 2 with a 128 × 128 (Small), 256 × 256 (Medium), or 512 × 512 (Large) grid. Legacy 64 × 64 maps are no longer supported.');
          const size = v.width;
          const text = (key, max) => {
              const t = v[key];
              if (typeof t !== 'string' ||
                  t.length > max ||
                  Array.from(t).some((c) => (c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) &&
                      !(key === 'description' && ['\n', '\r', '\t'].includes(c))) ||
                  (key === 'name' && !t.trim()))
                  throw Error(`Invalid map ${key}.`);
              return t;
          };
          if (!Array.isArray(v.terrain) ||
              v.terrain.length !== size ||
              v.terrain.some((r) => typeof r !== 'string' || r.length !== size || !/^[swgtrip]+$/.test(r)))
              throw Error(`Map terrain must contain ${size} rows of ${size} terrain codes (s,w,g,t,r,i,p).`);
          const anchors = object(v.spawns);
          keys(anchors, teams);
          const map = Object.freeze({
              version: 2,
              width: size,
              height: size,
              name: text('name', 80),
              author: text('author', 80),
              description: text('description', 500),
              terrain: Object.freeze([...v.terrain]),
              spawns: Object.freeze({
                  player: point(anchors.player, size),
                  player2: point(anchors.player2, size),
                  enemy: point(anchors.enemy, size),
              }),
              raid: point(v.raid, size),
          });
          parsedMaps.add(map);
          return map;
      }
      exports.MAX_MAP_SIZE = 512;
      exports.MAX_MAP_BYTES = 327680;
      exports.MAX_MAP_UPLOAD_BYTES = exports.MAX_MAP_BYTES + 65536;
      function decodeMap(raw) {
          if (new TextEncoder().encode(raw).byteLength > exports.MAX_MAP_BYTES)
              throw Error('Map file is too large.');
          return parseMap(JSON.parse(raw));
      }
      function encodeMap(map) {
          return JSON.stringify(parseMap(map), null, 2);
      }
      const fingerprints = new WeakMap();
      function mapFingerprint(map) {
          const cached = fingerprints.get(map);
          if (cached)
              return cached;
          const canonical = JSON.stringify(parseMap(map));
          const result = (0, sha256_js_1.bytesToHex)((0, sha256_js_1.sha256)(new TextEncoder().encode(canonical)));
          if (parsedMaps.has(map))
              fingerprints.set(map, result);
          return result;
      }
      exports.STARTER_BUILDINGS = [
          ['keep', 0, 0],
          ['house', -3, 1],
          ['house', 4, 1],
          ['barracks', -3, -3],
          ['market', 4, -3],
          ['stockpile', 1, 4],
          ['granary', -3, 4],
      ];
      function validateMap(input) {
          let map;
          try {
              map = parseMap(input);
          }
          catch (e) {
              return { errors: [e.message], warnings: [] };
          }
          const errors = [], warnings = [], occupied = new Uint8Array(map.width * map.height);
          const occupiedAt = (x, y) => x >= 0 && y >= 0 && x < map.width && y < map.height && occupied[y * map.width + x] !== 0;
          const walk = (x, y) => x >= 1 &&
              y >= 1 &&
              x <= map.width - 2 &&
              y <= map.height - 2 &&
              !'wtri'.includes(map.terrain[y][x]);
          for (const team of teams) {
              const a = map.spawns[team];
              for (const [type, dx, dy] of exports.STARTER_BUILDINGS)
                  for (let y = 0; y < catalog_js_1.TYPES[type].size; y++)
                      for (let x = 0; x < catalog_js_1.TYPES[type].size; x++) {
                          const px = a.x + dx + x, py = a.y + dy + y, key = py * map.width + px;
                          if (px < 1 ||
                              py < 1 ||
                              px > map.width - 2 ||
                              py > map.height - 2 ||
                              map.terrain[py]?.[px] === 'w')
                              errors.push(`${team} starting camp clips the border or water.`);
                          if (occupiedAt(px, py))
                              errors.push('Starting camps overlap.');
                          if (px >= 0 && py >= 0 && px < map.width && py < map.height)
                              occupied[key] = 1;
                      }
              for (const [dx, dy] of [
                  [0, 3],
                  [2, 3],
                  [-1, 0],
                  [3, 0],
              ])
                  if (!walk(a.x + dx, a.y + dy))
                      errors.push(`${team} starting soldiers need open land.`);
          }
          for (let i = 0; i < teams.length; i++) {
              const team = teams[i], a = map.spawns[team];
              for (const other of teams.slice(i + 1)) {
                  const b = map.spawns[other];
                  if (Math.hypot(a.x - b.x, a.y - b.y) < 14)
                      errors.push('Starting camps must be at least 14 tiles apart.');
              }
              for (const [dx, dy] of [
                  [0, 3],
                  [2, 3],
                  [-1, 0],
                  [3, 0],
              ])
                  if (occupiedAt(a.x + dx, a.y + dy))
                      errors.push(`${team} starting soldiers overlap a camp.`);
              for (const code of ['g', 't', 'r']) {
                  let nearby = false;
                  for (let y = Math.max(1, a.y - 18); y <= Math.min(map.height - 2, a.y + 18); y++)
                      for (let x = Math.max(1, a.x - 18); x <= Math.min(map.width - 2, a.x + 18); x++)
                          if (map.terrain[y][x] === code && Math.hypot(x - a.x, y - a.y) <= 18)
                              nearby = true;
                  if (!nearby)
                      warnings.push(`${team} has no nearby ${exports.TERRAIN_CODES[code]}.`);
              }
          }
          const open = (x, y) => walk(x, y) && !occupied[y * map.width + x];
          if (!open(map.raid.x, map.raid.y))
              errors.push('Raid entry needs open land.');
          const start = map.raid, seen = new Uint8Array(map.width * map.height), queue = new Int32Array(map.width * map.height);
          let head = 0, tail = 0;
          if (open(start.x, start.y)) {
              const key = start.y * map.width + start.x;
              seen[key] = 1;
              queue[tail++] = key;
          }
          while (head < tail) {
              const cell = queue[head++], cx = cell % map.width, cy = Math.floor(cell / map.width);
              for (const [dx, dy] of NEIGHBORS) {
                  const x = cx + dx, y = cy + dy, key = y * map.width + x;
                  if (!seen[key] && open(x, y)) {
                      seen[key] = 1;
                      queue[tail++] = key;
                  }
              }
          }
          for (const team of teams) {
              const a = map.spawns[team];
              if ([
                  [0, 3],
                  [2, 3],
                  [-1, 0],
                  [3, 0],
              ].some(([dx, dy]) => !seen[(a.y + dy) * map.width + a.x + dx]))
                  errors.push(`${team} camp is disconnected from the raid entry and other camps.`);
          }
          for (const code of ['g', 't', 'r', 'i', 'p'])
              if (!map.terrain.some((row) => row.includes(code)))
                  warnings.push(`Map has no ${exports.TERRAIN_CODES[code]} resources.`);
          return { errors: [...new Set(errors)], warnings };
      }
      exports.SMALL_MAP = parseMap(small_json_1.default);
      exports.MEDIUM_MAP = parseMap(medium_json_1.default);
      exports.LARGE_MAP = parseMap(large_json_1.default);
      exports.BUILTIN_MAPS = Object.freeze([exports.SMALL_MAP, exports.MEDIUM_MAP, exports.LARGE_MAP]);
      
    },
    "js/game/map.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.cells = void 0;
      exports.terrain = terrain;
      exports.invalidate = invalidate;
      exports.buildingAt = buildingAt;
      exports.nearTerrain = nearTerrain;
      exports.passable = passable;
      const map_definition_js_1 = require("./map-definition.js");
      const catalog_js_1 = require("./catalog.js");
      function terrain(x, y, map = map_definition_js_1.SMALL_MAP) {
          if (!Number.isInteger(x) ||
              !Number.isInteger(y) ||
              x < 0 ||
              y < 0 ||
              x >= map.width ||
              y >= map.height)
              return 'void';
          return map_definition_js_1.TERRAIN_CODES[map.terrain[y][x]];
      }
      const cells = (b) => Array.from({ length: catalog_js_1.TYPES[b.type].size ** 2 }, (_, i) => ({
          x: b.x + (i % catalog_js_1.TYPES[b.type].size),
          y: b.y + Math.floor(i / catalog_js_1.TYPES[b.type].size),
      }));
      exports.cells = cells;
      const caches = new WeakMap();
      function invalidate(s) {
          s.mapRevision = (s.mapRevision || 0) + 1;
          caches.delete(s);
      }
      function occupancy(s) {
          let c = caches.get(s);
          if (!c || c.ref !== s.buildings || c.length !== s.buildings.length || c.rev !== s.mapRevision) {
              const grid = new Array(s.map.width * s.map.height);
              for (const b of s.buildings)
                  if (b.hp > 0)
                      for (const p of (0, exports.cells)(b))
                          grid[p.y * s.map.width + p.x] = b;
              c = { grid, ref: s.buildings, length: s.buildings.length, rev: s.mapRevision };
              caches.set(s, c);
          }
          return c.grid;
      }
      function buildingAt(s, x, y) {
          if (x < 0 || y < 0 || x >= s.map.width || y >= s.map.height)
              return undefined;
          const b = occupancy(s)[Math.floor(y) * s.map.width + Math.floor(x)];
          return b && b.hp > 0 ? b : undefined;
      }
      function nearTerrain(x, y, t, r = 7, map = map_definition_js_1.SMALL_MAP) {
          for (let a = Math.max(1, x - r); a <= Math.min(map.width - 2, x + r); a++)
              for (let b = Math.max(1, y - r); b <= Math.min(map.height - 2, y + r); b++)
                  if (terrain(a, b, map) === t && Math.hypot(a - x, b - y) <= r)
                      return true;
          return false;
      }
      function passable(s, x, y, _team = 'player') {
          if (!Number.isInteger(x) ||
              !Number.isInteger(y) ||
              x < 1 ||
              y < 1 ||
              x >= s.map.width - 1 ||
              y >= s.map.height - 1 ||
              terrain(x, y, s.map) === 'water')
              return false;
          const b = buildingAt(s, x, y);
          if (b)
              return b.type === 'pitchtrap' || (b.type === 'gate' && b.open);
          return !['trees', 'stone', 'iron'].includes(terrain(x, y, s.map));
      }
      
    },
    "js/game/spatial.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.UnitSpatialIndex = void 0;
      exports.unitRadius = unitRadius;
      exports.staticPositionClear = staticPositionClear;
      exports.staticSweepClear = staticSweepClear;
      exports.positionClear = positionClear;
      exports.findFreePosition = findFreePosition;
      exports.resolveUnitOverlaps = resolveUnitOverlaps;
      const catalog_js_1 = require("./catalog.js");
      const map_js_1 = require("./map.js");
      function unitRadius(unit) {
          const type = typeof unit === 'string' ? unit : unit.type;
          return catalog_js_1.TROOPS[type].facility === 'siege' ? 0.43 : catalog_js_1.TROOPS[type].cavalry ? 0.34 : 0.23;
      }
      const overlapRings = [];
      for (let radius = 0.1; radius <= 12; radius += 0.1) {
          const count = Math.ceil((2 * Math.PI * radius) / 0.15), ring = new Array(count);
          for (let i = 0; i < count; i++) {
              const angle = (i * 2 * Math.PI) / count;
              ring[i] = { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
          }
          overlapRings.push(ring);
      }
      function staticPositionClear(s, p, radius) {
          if (!Number.isFinite(p.x) || !Number.isFinite(p.y))
              return false;
          if (p.x - radius < 1 ||
              p.y - radius < 1 ||
              p.x + radius > s.map.width - 1 ||
              p.y + radius > s.map.width - 1)
              return false;
          for (let y = Math.floor(p.y - radius); y <= Math.floor(p.y + radius); y++)
              for (let x = Math.floor(p.x - radius); x <= Math.floor(p.x + radius); x++) {
                  if ((0, map_js_1.passable)(s, x, y))
                      continue;
                  const dx = p.x - Math.max(x, Math.min(x + 1, p.x));
                  const dy = p.y - Math.max(y, Math.min(y + 1, p.y));
                  if (dx * dx + dy * dy < radius * radius - 1e-9)
                      return false;
              }
          return true;
      }
      function segmentDistance(a, b, p) {
          const dx = b.x - a.x, dy = b.y - a.y, length = dx * dx + dy * dy;
          const t = length ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length)) : 0;
          return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
      }
      function staticSweepClear(s, a, b, radius) {
          if (!staticPositionClear(s, b, radius))
              return false;
          for (let y = Math.floor(Math.min(a.y, b.y) - radius); y <= Math.floor(Math.max(a.y, b.y) + radius); y++)
              for (let x = Math.floor(Math.min(a.x, b.x) - radius); x <= Math.floor(Math.max(a.x, b.x) + radius); x++) {
                  if ((0, map_js_1.passable)(s, x, y))
                      continue;
                  let enter = 0, exit = 1;
                  for (const [start, delta, low, high] of [
                      [a.x, b.x - a.x, x, x + 1],
                      [a.y, b.y - a.y, y, y + 1],
                  ]) {
                      if (Math.abs(delta) < 1e-12) {
                          if (start < low || start > high) {
                              enter = 1;
                              exit = 0;
                              break;
                          }
                      }
                      else {
                          const t1 = (low - start) / delta, t2 = (high - start) / delta;
                          enter = Math.max(enter, Math.min(t1, t2));
                          exit = Math.min(exit, Math.max(t1, t2));
                      }
                  }
                  if (enter <= exit)
                      return false;
                  for (const corner of [
                      { x, y },
                      { x: x + 1, y },
                      { x, y: y + 1 },
                      { x: x + 1, y: y + 1 },
                  ])
                      if (segmentDistance(a, b, corner) < radius - 1e-8)
                          return false;
              }
          return true;
      }
      function positionClear(s, p, radius, ignoreId) {
          return (staticPositionClear(s, p, radius) &&
              !s.units.some((u) => u.hp > 0 &&
                  !u.garrisonId &&
                  u.id !== ignoreId &&
                  Math.hypot(u.x - p.x, u.y - p.y) < radius + unitRadius(u) - 1e-7));
      }
      function findFreePosition(s, origin, type, ignoreId, maxRadius = 12) {
          const radius = unitRadius(type);
          if (positionClear(s, origin, radius, ignoreId))
              return { x: origin.x, y: origin.y };
          for (let r = 0.25; r <= maxRadius; r += 0.25) {
              const count = Math.ceil((2 * Math.PI * r) / 0.25);
              for (let i = 0; i < count; i++) {
                  const a = (i * Math.PI * 2) / count;
                  const p = { x: origin.x + Math.cos(a) * r, y: origin.y + Math.sin(a) * r };
                  if (positionClear(s, p, radius, ignoreId))
                      return p;
              }
          }
          return null;
      }
      class UnitSpatialIndex {
          buckets = new Map();
          indexed = new WeakSet();
          pathContext = null;
          key(p) {
              return Math.floor(p.y) * 1024 + Math.floor(p.x);
          }
          setPathContext(context) {
              this.pathContext = context || null;
          }
          constructor(units) {
              for (const u of units)
                  if (u.hp > 0 && !u.garrisonId)
                      this.add(u);
          }
          refresh(units) {
              for (const u of units)
                  if (u.hp > 0 && !u.garrisonId && !this.indexed.has(u))
                      this.add(u);
          }
          add(u) {
              this.indexed.add(u);
              const key = this.key(u);
              let bucket = this.buckets.get(key);
              if (!bucket)
                  this.buckets.set(key, (bucket = new Set()));
              bucket.add(u);
          }
          relocate(u, p) {
              const oldKey = this.key(u), oldBucket = this.buckets.get(oldKey);
              if (oldBucket) {
                  oldBucket.delete(u);
                  if (!oldBucket.size)
                      this.buckets.delete(oldKey);
              }
              u.x = p.x;
              u.y = p.y;
              this.add(u);
          }
          forEachNear(p, range, visit) {
              const minX = Math.floor(p.x - range), maxX = Math.floor(p.x + range);
              const minY = Math.floor(p.y - range), maxY = Math.floor(p.y + range);
              for (let y = minY; y <= maxY; y++)
                  for (let x = minX; x <= maxX; x++) {
                      const bucket = this.buckets.get(y * 1024 + x);
                      if (!bucket)
                          continue;
                      for (const u of bucket)
                          if (u.hp > 0 && !u.garrisonId && visit(u) === false)
                              return false;
                  }
              return true;
          }
          near(p, range = 1.5) {
              const result = [];
              this.forEachNear(p, range, (u) => result.push(u));
              return result;
          }
          sweepClear(s, u, p) {
              const range = Math.hypot(u.x - p.x, u.y - p.y) / 2 + 1;
              return staticSweepClear(s, u, p, unitRadius(u)) &&
                  this.forEachNear({ x: (u.x + p.x) / 2, y: (u.y + p.y) / 2 }, range,
                      (v) => v === u || segmentDistance(u, p, v) >= unitRadius(u) + unitRadius(v) - 1e-7);
          }
          clear(s, u, p) {
              return staticPositionClear(s, p, unitRadius(u)) &&
                  this.forEachNear(p, 1.5,
                      (v) => v === u || Math.hypot(v.x - p.x, v.y - p.y) >= unitRadius(u) + unitRadius(v) - 1e-7);
          }
      }
      exports.UnitSpatialIndex = UnitSpatialIndex;
      function resolveUnitOverlaps(s) {
          const index = new UnitSpatialIndex([]);
          let ordered = true;
          for (let i = 1; i < s.units.length; i++) {
              if (s.units[i - 1].id > s.units[i].id) {
                  ordered = false;
                  break;
              }
          }
          const orderedUnits = ordered ? s.units : [...s.units].sort((a, b) => a.id - b.id);
          for (const u of orderedUnits) {
              if (u.hp <= 0 || u.garrisonId)
                  continue;
              if (!index.clear(s, u, u)) {
                  let found = null;
                  const candidate = { x: u.x, y: u.y };
                  for (const ring of overlapRings) {
                      for (const offset of ring) {
                          candidate.x = u.x + offset.x;
                          candidate.y = u.y + offset.y;
                          if (index.clear(s, u, candidate)) {
                              found = { x: candidate.x, y: candidate.y };
                              break;
                          }
                      }
                      if (found)
                          break;
                  }
                  if (found) {
                      u.x = found.x;
                      u.y = found.y;
                      u.repath = 0;
                  }
              }
              index.relocate(u, u);
          }
      }
      
    },
    "js/client/ui/interaction.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.clampZoom = clampZoom;
      exports.interpolatePosition = interpolatePosition;
      exports.requiresLeaveConfirmation = requiresLeaveConfirmation;
      exports.modalAfterClose = modalAfterClose;
      function clampZoom(value) {
          return Math.max(0.35, Math.min(1.6, value));
      }
      function interpolatePosition(from, to, elapsedMs) {
          const t = Math.max(0, Math.min(1, elapsedMs / 190));
          return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
      }
      function requiresLeaveConfirmation(online, status) {
          return online && status !== 'finished' && status !== 'aborted';
      }
      function modalAfterClose(options) {
          if (options.current === 'leave-confirm')
              return 'battle-menu';
          if (options.online && options.roomStatus === 'lobby')
              return 'lobby';
          if (options.current === 'battle-menu')
              return null;
          return options.returnModal || (options.started ? null : 'menu');
      }
      
    },
    "js/client/render/interpolation.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.interpolateUnits = interpolateUnits;
      const spatial_js_1 = require("../../game/spatial.js");
      const interaction_js_1 = require("../ui/interaction.js");
      const plans = new WeakMap();
      function tracksOverlap(a, b) {
          const af = a.snap ? a.to : a.from, bf = b.snap ? b.to : b.from;
          const x = af.x - bf.x, y = af.y - bf.y, dx = a.to.x - b.to.x - x, dy = a.to.y - b.to.y - y;
          const radius = a.radius + b.radius - 1e-7;
          if (Math.min(x, x + dx) >= radius ||
              Math.max(x, x + dx) <= -radius ||
              Math.min(y, y + dy) >= radius ||
              Math.max(y, y + dy) <= -radius)
              return false;
          const t = Math.max(0, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy || 1)));
          return (x + dx * t) ** 2 + (y + dy * t) ** 2 < radius ** 2;
      }
      function interpolateUnits(state, from, elapsedMs, bounds = null) {
          let plan = plans.get(state);
          if (!plan || plan.from !== from || plan.boundsKey !== (bounds ? `${Math.floor(bounds.minX)}:${Math.floor(bounds.minY)}:${Math.ceil(bounds.maxX)}:${Math.ceil(bounds.maxY)}` : 'all')) {
              const tracks = [];
              for (const unit of state.units) {
                  if (unit.hp <= 0 || unit.garrisonId)
                      continue;
                  const start = from.get(unit.id) || unit;
                  const radius = (0, spatial_js_1.unitRadius)(unit);
                  const minX = Math.min(start.x, unit.x) - radius - 1;
                  const maxX = Math.max(start.x, unit.x) + radius + 1;
                  const minY = Math.min(start.y, unit.y) - radius - 1;
                  const maxY = Math.max(start.y, unit.y) + radius + 1;
                  if (bounds && (maxX < bounds.minX || minX > bounds.maxX || maxY < bounds.minY || minY > bounds.maxY))
                      continue;
                  tracks.push({
                      unit,
                      from: start,
                      to: unit,
                      radius,
                      snap: !(0, spatial_js_1.staticSweepClear)(state, start, unit, radius),
                  });
              }
              const cellSize = 4;
              const candidatePairs = () => {
                  const buckets = new Map(), pairs = new Set(), wide = [];
                  const add = (i, j) => {
                      if (i === j)
                          return;
                      const a = Math.min(i, j), b = Math.max(i, j);
                      pairs.add(a * tracks.length + b);
                  };
                  for (let i = 0; i < tracks.length; i++) {
                      const track = tracks[i], a = track.snap ? track.to : track.from, b = track.to;
                      const minX = Math.floor((Math.min(a.x, b.x) - track.radius) / cellSize);
                      const maxX = Math.floor((Math.max(a.x, b.x) + track.radius) / cellSize);
                      const minY = Math.floor((Math.min(a.y, b.y) - track.radius) / cellSize);
                      const maxY = Math.floor((Math.max(a.y, b.y) + track.radius) / cellSize);
                      const area = (maxX - minX + 1) * (maxY - minY + 1);
                      if (area > 100) {
                          wide.push(i);
                          continue;
                      }
                      for (let y = minY; y <= maxY; y++)
                          for (let x = minX; x <= maxX; x++) {
                              const key = `${x},${y}`;
                              let bucket = buckets.get(key);
                              if (!bucket)
                                  buckets.set(key, bucket = []);
                              for (const other of bucket)
                                  add(other, i);
                              bucket.push(i);
                          }
                  }
                  if (wide.length) {
                      const isWide = new Set(wide);
                      for (const i of wide)
                          for (let j = 0; j < tracks.length; j++)
                              if (j > i || !isWide.has(j))
                                  add(i, j);
                  }
                  // Dense battles are cheaper with the original ordered pair walk than with bucket bookkeeping.
                  if (pairs.size > tracks.length * tracks.length * 0.32) {
                      const all = [];
                      for (let i = 0; i < tracks.length; i++)
                          for (let j = i + 1; j < tracks.length; j++)
                              all.push(i * tracks.length + j);
                      return all;
                  }
                  return Array.from(pairs).sort((a, b) => a - b);
              };
              let changed = true;
              let passes = 0;
              while (changed && passes++ < tracks.length) {
                  changed = false;
                  for (const pair of candidatePairs()) {
                      const i = Math.floor(pair / tracks.length), j = pair - i * tracks.length;
                      const a = tracks[i], b = tracks[j];
                      if ((a.snap && b.snap) || !tracksOverlap(a, b))
                          continue;
                      a.snap = true;
                      b.snap = true;
                      changed = true;
                  }
              }
              plan = {
                  from,
                  boundsKey: bounds ? `${Math.floor(bounds.minX)}:${Math.floor(bounds.minY)}:${Math.ceil(bounds.maxX)}:${Math.ceil(bounds.maxY)}` : 'all',
                  tracks,
              };
              plans.set(state, plan);
          }
          const positions = new Map();
          for (const track of plan.tracks)
              positions.set(track.unit.id, track.snap
                  ? { x: track.to.x, y: track.to.y }
                  : (0, interaction_js_1.interpolatePosition)(track.from, track.to, elapsedMs));
          return positions;
      }
      
    },
    "js/game/utils.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.isRecord = exports.emptyResources = exports.resourceEntries = exports.finite = exports.clamp = void 0;
      const types_js_1 = require("./types.js");
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      exports.clamp = clamp;
      const finite = (v) => typeof v === 'number' && Number.isFinite(v);
      exports.finite = finite;
      const resourceEntries = (cost) => Object.entries(cost);
      exports.resourceEntries = resourceEntries;
      const emptyResources = () => Object.fromEntries(types_js_1.RESOURCE_KEYS.map((k) => [k, 0]));
      exports.emptyResources = emptyResources;
      const isRecord = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
      exports.isRecord = isRecord;
      
    },
    "js/game/economy.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.population = exports.capacity = exports.workforce = exports.affordable = exports.factionFor = void 0;
      exports.resourcesFor = resourcesFor;
      exports.hostile = hostile;
      exports.storageCapacity = storageCapacity;
      exports.fearFactor = fearFactor;
      exports.popularityBreakdown = popularityBreakdown;
      exports.spend = spend;
      exports.aliases = aliases;
      exports.makeFaction = makeFaction;
      exports.production = production;
      exports.income = income;
      exports.updatePolitics = updatePolitics;
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const FOOD = new Set(['food', 'wheat', 'flour', 'hops', 'ale']), ARMS = new Set([
          'bows',
          'crossbows',
          'spears',
          'pikes',
          'maces',
          'swords',
          'armor',
          'leather',
          'horses',
      ]);
      const factionFor = (s, team = 'player') => s.factions && Object.hasOwn(s.factions, team) ? s.factions[team] : undefined;
      exports.factionFor = factionFor;
      function resourcesFor(s, team = 'player') {
          const f = (0, exports.factionFor)(s, team);
          if (!f)
              throw Error('This faction is not active.');
          return f.resources;
      }
      function hostile(s, a, b) {
          if (a === b)
              return false;
          if (!(0, exports.factionFor)(s, a) || !(0, exports.factionFor)(s, b))
              return false;
          return !(s.multiplayerMode === 'coop' && [a, b].every((t) => t === 'player' || t === 'player2'));
      }
      const affordable = (s, cost, team = 'player') => !!(0, exports.factionFor)(s, team) &&
          (0, utils_js_1.resourceEntries)(cost || {}).every(([k, v]) => (0, utils_js_1.finite)(v) && v >= 0 && (resourcesFor(s, team)[k] || 0) >= v);
      exports.affordable = affordable;
      const workforce = (s, team = 'player') => s.buildings.reduce((n, b) => n + (b.team === team && b.hp > 0 && !b.paused && !b.fire ? catalog_js_1.TYPES[b.type].workers || 0 : 0), 0);
      exports.workforce = workforce;
      const capacity = (s, team = 'player') => s.buildings.reduce((n, b) => n + (b.team === team && b.hp > 0 ? catalog_js_1.TYPES[b.type].housing || 0 : 0), 0);
      exports.capacity = capacity;
      const population = (s, team = 'player') => ((0, exports.factionFor)(s, team)?.civilians || 0) + s.units.filter((u) => u.team === team && u.hp > 0).length;
      exports.population = population;
      function storageCapacity(s, key, team = 'player') {
          if (key === 'gold')
              return 999999;
          const kind = FOOD.has(key) ? 'food' : ARMS.has(key) ? 'arms' : 'raw';
          return ((kind === 'arms' ? 40 : 500) +
              s.buildings.reduce((n, b) => n +
                  (b.team === team && b.hp > 0 && catalog_js_1.TYPES[b.type].storage === kind
                      ? catalog_js_1.TYPES[b.type].storageCapacity || 0
                      : 0), 0));
      }
      function fearFactor(s, team = 'player') {
          const score = (0, utils_js_1.clamp)(s.buildings.reduce((n, b) => n +
              (b.team === team && b.hp > 0
                  ? b.type === 'garden'
                      ? 1
                      : b.type === 'gallows'
                          ? -1
                          : 0
                  : 0), 0), -5, 5);
          return { score, productivity: 1 - score * 0.05, morale: 1 + score * 0.05, popularity: score * 2 };
      }
      function popularityBreakdown(s, team = 'player') {
          const f = (0, exports.factionFor)(s, team);
          return f
              ? {
                  base: 55,
                  rations: f.rations * 10,
                  tax: -f.tax * 9,
                  faith: f.faith || 0,
                  ale: f.aleBonus || 0,
                  hunger: f.resources.food > 0 ? 0 : -45,
                  fear: fearFactor(s, team).popularity,
                  target: (0, utils_js_1.clamp)(55 +
                      f.rations * 10 -
                      f.tax * 9 +
                      (f.faith || 0) +
                      (f.aleBonus || 0) +
                      fearFactor(s, team).popularity -
                      (f.resources.food > 0 ? 0 : 45), 0, 100),
              }
              : null;
      }
      function spend(s, cost, team) {
          for (const [k, v] of (0, utils_js_1.resourceEntries)(cost))
              resourcesFor(s, team)[k] -= v;
      }
      function aliases(s) {
          for (const k of ['resources', 'civilians', 'popularity', 'tax', 'rations'])
              Object.defineProperty(s, k, {
                  configurable: true,
                  enumerable: false,
                  get() {
                      return s.factions.player[k];
                  },
                  set(v) {
                      if (k === 'resources') {
                          if (v && typeof v === 'object')
                              s.factions.player.resources = v;
                      }
                      else if (typeof v === 'number')
                          s.factions.player[k] = v;
                  },
              });
          return s;
      }
      function makeFaction(team, difficulty) {
          const r = (0, utils_js_1.emptyResources)();
          Object.assign(r, {
              wood: 350,
              stone: 250,
              food: 320,
              gold: 400,
              iron: 20,
              pitch: 20,
              bows: 10,
              crossbows: 3,
              spears: 8,
              pikes: 3,
              maces: 3,
              swords: 5,
              armor: 8,
              leather: 6,
              horses: 2,
          });
          if (team === 'enemy') {
              const factor = difficulty === 'easy' ? 0.75 : difficulty === 'hard' ? 1.35 : 1;
              for (const k of ['wood', 'stone', 'food', 'gold'])
                  r[k] *= factor;
          }
          return {
              name: team === 'enemy' ? 'Emir Rashid' : team === 'player2' ? 'Second Lord' : 'Your Lord',
              resources: r,
              civilians: 28,
              popularity: 65,
              tax: 1,
              rations: 2,
              defeated: false,
              growth: 0,
              aiTimer: 7,
              attackTimer: 100,
              aiStep: 0,
              faith: 0,
              aleBonus: 0,
          };
      }
      function production(s, dt, mutate) {
          const all = {};
          for (const [team, f] of Object.entries(s.factions)) {
              let labor = f.civilians;
              const productivity = fearFactor(s, team).productivity;
              // Storage limits are static during one production pass; calculate them once per faction.
              const storageTotals = { raw: 500, food: 500, arms: 40 };
              for (const building of s.buildings) {
                  if (building.team !== team || building.hp <= 0)
                      continue;
                  const storage = catalog_js_1.TYPES[building.type].storage;
                  if (storage && Object.hasOwn(storageTotals, storage))
                      storageTotals[storage] += catalog_js_1.TYPES[building.type].storageCapacity || 0;
              }
              const capacityFor = (key) => key === 'gold' ? 999999 : storageTotals[FOOD.has(key) ? 'food' : ARMS.has(key) ? 'arms' : 'raw'];
              const r = mutate ? f.resources : { ...f.resources }, out = (0, utils_js_1.emptyResources)();
              let faith = 0, ale = 0;
              const ordered = r.food < 10
                  ? [...s.buildings].sort((a, b) => {
                      const priority = (d) => d.rate?.food ? 3 : d.rate?.flour ? 2 : d.rate?.wheat ? 1 : 0;
                      return priority(catalog_js_1.TYPES[b.type]) - priority(catalog_js_1.TYPES[a.type]);
                  })
                  : s.buildings;
              for (const b of ordered) {
                  if (b.team !== team || b.hp <= 0)
                      continue;
                  const d = catalog_js_1.TYPES[b.type];
                  if (!d.workers)
                      continue;
                  if (b.paused || b.fire) {
                      if (mutate)
                          b.active = 0;
                      continue;
                  }
                  const throughput = d.bonus ? 1 : productivity;
                  let factor = Math.min(labor, d.workers) / d.workers;
                  for (const [k, v] of (0, utils_js_1.resourceEntries)(d.input || {}))
                      factor = Math.min(factor, r[k] / Math.max(0.00001, v * throughput * dt));
                  for (const [k, v] of (0, utils_js_1.resourceEntries)(d.rate || {}))
                      factor = Math.min(factor, Math.max(0, capacityFor(k) - r[k]) / Math.max(0.00001, v * throughput * dt));
                  factor = (0, utils_js_1.clamp)(factor, 0, 1);
                  labor = Math.max(0, labor - d.workers * factor);
                  if (mutate)
                      b.active = factor;
                  for (const [k, v] of (0, utils_js_1.resourceEntries)(d.input || {})) {
                      r[k] -= v * factor * throughput * dt;
                      out[k] -= v * factor * throughput;
                  }
                  for (const [k, v] of (0, utils_js_1.resourceEntries)(d.rate || {})) {
                      r[k] += v * factor * throughput * dt;
                      out[k] += v * factor * throughput;
                  }
                  if (d.bonus === 'faith' && factor > 0.5)
                      faith = 6;
                  if (d.bonus === 'ale' && factor > 0.5)
                      ale = 8;
              }
              const food = f.civilians * 0.04 * f.rations, eaten = Math.min(r.food, food * dt);
              r.food -= eaten;
              out.food -= eaten / dt;
              const revenue = f.civilians * 0.012 * f.tax;
              const nextGold = (0, utils_js_1.clamp)(r.gold + revenue * dt, 0, 999999);
              out.gold += (nextGold - r.gold) / dt;
              r.gold = nextGold;
              if (mutate) {
                  f.faith = faith;
                  f.aleBonus = ale;
              }
              all[team] = out;
          }
          return all;
      }
      function income(s, team = 'player') {
          return production(s, 0.05, false)[team] || (0, utils_js_1.emptyResources)();
      }
      function updatePolitics(s, dt) {
          for (const [team, f] of Object.entries(s.factions)) {
              if (f.defeated)
                  continue;
              const target = popularityBreakdown(s, team).target;
              f.popularity = (0, utils_js_1.clamp)(f.popularity + (0, utils_js_1.clamp)(target - f.popularity, -dt * 1.5, dt * 1.5), 0, 100);
              f.growth += dt;
              const period = f.popularity >= 55 ? 8 : f.popularity < 35 ? 6 : 12;
              if (f.growth >= period) {
                  f.growth = 0;
                  if (f.civilians < 2 &&
                      s.buildings.some((b) => b.team === team && b.type === 'keep' && b.hp > 0))
                      f.civilians++;
                  else if (f.popularity >= 55 &&
                      (0, exports.population)(s, team) < (0, exports.capacity)(s, team) &&
                      (0, exports.population)(s, team) < 90)
                      f.civilians++;
                  else if (f.popularity < 35 && f.civilians > 2)
                      f.civilians--;
              }
          }
      }
      
    },
    "js/game/action-schema.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.isStance = exports.isTroopType = exports.isBuildingType = exports.isTeam = void 0;
      exports.parseAction = parseAction;
      const catalog_js_1 = require("./catalog.js");
      const map_definition_js_1 = require("./map-definition.js");
      const types_js_1 = require("./types.js");
      const utils_js_1 = require("./utils.js");
      const isTeam = (value) => value === 'player' || value === 'player2' || value === 'enemy';
      exports.isTeam = isTeam;
      const isBuildingType = (value) => typeof value === 'string' && Object.hasOwn(catalog_js_1.TYPES, value);
      exports.isBuildingType = isBuildingType;
      const isTroopType = (value) => typeof value === 'string' && Object.hasOwn(catalog_js_1.TROOPS, value);
      exports.isTroopType = isTroopType;
      const isResourceKey = (value) => typeof value === 'string' && types_js_1.RESOURCE_KEYS.includes(value);
      const isStance = (value) => value === 'aggressive' || value === 'defensive' || value === 'hold';
      exports.isStance = isStance;
      const ids = (value) => Array.isArray(value) && value.every((v) => Number.isSafeInteger(v));
      function parseAction(value) {
          if (!(0, utils_js_1.isRecord)(value))
              return null;
          switch (value.type) {
              case 'place':
                  return (0, exports.isBuildingType)(value.building) && (0, utils_js_1.finite)(value.x) && (0, utils_js_1.finite)(value.y)
                      ? { type: 'place', building: value.building, x: value.x, y: value.y }
                      : null;
              case 'recruit':
                  return (0, exports.isTroopType)(value.unit) &&
                      (value.facilityId === undefined || Number.isSafeInteger(value.facilityId))
                      ? { type: 'recruit', unit: value.unit, facilityId: value.facilityId }
                      : null;
              case 'rally':
                  return Number.isSafeInteger(value.id) &&
                      (value.point === null ||
                          ((0, utils_js_1.isRecord)(value.point) &&
                              (0, utils_js_1.finite)(value.point.x) &&
                              (0, utils_js_1.finite)(value.point.y) &&
                              value.point.x >= 1 &&
                              value.point.y >= 1 &&
                              value.point.x < map_definition_js_1.MAX_MAP_SIZE - 1 &&
                              value.point.y < map_definition_js_1.MAX_MAP_SIZE - 1))
                      ? {
                          type: 'rally',
                          id: value.id,
                          point: value.point === null
                              ? null
                              : { x: value.point.x, y: value.point.y },
                      }
                      : null;
              case 'command':
                  return ids(value.ids) &&
                      (0, utils_js_1.finite)(value.x) &&
                      (0, utils_js_1.finite)(value.y) &&
                      (value.targetId === undefined || (0, utils_js_1.finite)(value.targetId)) &&
                      (value.attackMove === undefined || typeof value.attackMove === 'boolean')
                      ? {
                          type: 'command',
                          ids: value.ids,
                          x: value.x,
                          y: value.y,
                          targetId: value.targetId,
                          attackMove: value.attackMove,
                      }
                      : null;
              case 'policy':
                  return (value.tax === undefined || (0, utils_js_1.finite)(value.tax)) &&
                      (value.rations === undefined || (0, utils_js_1.finite)(value.rations))
                      ? { type: 'policy', tax: value.tax, rations: value.rations }
                      : null;
              case 'trade':
                  return isResourceKey(value.resource) && (0, utils_js_1.finite)(value.amount) && typeof value.buy === 'boolean'
                      ? { type: 'trade', resource: value.resource, amount: value.amount, buy: value.buy }
                      : null;
              case 'repair':
              case 'demolish':
                  return (0, utils_js_1.finite)(value.id) ? { type: value.type, id: value.id } : null;
              case 'workplace':
                  return Number.isSafeInteger(value.id) && typeof value.paused === 'boolean'
                      ? { type: 'workplace', id: value.id, paused: value.paused }
                      : null;
              case 'gate':
                  return (0, utils_js_1.finite)(value.id) && typeof value.open === 'boolean'
                      ? { type: 'gate', id: value.id, open: value.open }
                      : null;
              case 'stance':
                  return ids(value.ids) && (0, exports.isStance)(value.stance)
                      ? { type: 'stance', ids: value.ids, stance: value.stance }
                      : null;
              case 'garrison':
                  return ids(value.ids) && (0, utils_js_1.finite)(value.buildingId)
                      ? { type: 'garrison', ids: value.ids, buildingId: value.buildingId }
                      : null;
              case 'ungarrison':
                  return (0, utils_js_1.finite)(value.buildingId) ? { type: 'ungarrison', buildingId: value.buildingId } : null;
              case 'invade':
                  return { type: 'invade' };
              default:
                  return null;
          }
      }
      
    },
    "js/game/entities.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.addBuilding = addBuilding;
      exports.addUnit = addUnit;
      exports.findOpen = findOpen;
      const catalog_js_1 = require("./catalog.js");
      const map_js_1 = require("./map.js");
      const spatial_js_1 = require("./spatial.js");
      function addBuilding(s, type, x, y, team) {
          const b = {
              id: s.nextId++,
              type,
              team,
              x,
              y,
              hp: catalog_js_1.TYPES[type].hp,
              shot: 0,
              open: type === 'gate',
              active: 1,
          };
          s.buildings.push(b);
          (0, map_js_1.invalidate)(s);
          return b;
      }
      function addUnit(s, type, team, x, y) {
          const spawn = (0, spatial_js_1.findFreePosition)(s, { x, y }, type, undefined, s.map.width);
          if (!spawn)
              throw new Error('No free ground for this troop.');
          const u = {
              id: s.nextId++,
              type,
              team,
              x: spawn.x,
              y: spawn.y,
              hp: catalog_js_1.TROOPS[type].hp,
              attack: 0,
              path: [],
              goal: null,
              repath: 0,
              stance: 'defensive',
              targetId: null,
              attackMove: false,
              garrisonId: null,
          };
          s.units.push(u);
          return u;
      }
      function findOpen(s, x, y, _team, reserved = new Set(), ignored = new Set(), radius = 9, type = 'spearman', reachable = () => true, candidateAllowed = () => true) {
          for (let r = 0; r <= radius; r++)
              for (let b = -r; b <= r; b++)
                  for (let a = -r; a <= r; a++) {
                      if (Math.max(Math.abs(a), Math.abs(b)) !== r)
                          continue;
                      const tx = Math.floor(x) + a, ty = Math.floor(y) + b, key = ty * s.map.width + tx;
                      if (candidateAllowed({ x: tx + 0.5, y: ty + 0.5 }) &&
                          (0, spatial_js_1.staticPositionClear)(s, { x: tx + 0.5, y: ty + 0.5 }, (0, spatial_js_1.unitRadius)(type)) &&
                          !s.units.some((u) => u.hp > 0 &&
                              !u.garrisonId &&
                              !ignored.has(u.id) &&
                              Math.hypot(u.x - tx - 0.5, u.y - ty - 0.5) < (0, spatial_js_1.unitRadius)(type) + (0, spatial_js_1.unitRadius)(u) - 1e-7) &&
                          !reserved.has(key) &&
                          reachable({ x: tx + 0.5, y: ty + 0.5 }))
                          return { x: tx, y: ty };
                  }
          return null;
      }
      
    },
    "js/game/raids.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.event = event;
      exports.modeKind = modeKind;
      exports.launchWave = launchWave;
      const catalog_js_1 = require("./catalog.js");
      const economy_js_1 = require("./economy.js");
      const entities_js_1 = require("./entities.js");
      const combat_js_1 = require("./combat.js");
      function event(s, text) {
          s.events.push({ time: s.time, text });
          if (s.events.length > 30)
              s.events.shift();
      }
      function modeKind(s) {
          return s.mode === 'campaign' ? catalog_js_1.SCENARIOS[s.scenario].kind : s.mode;
      }
      function launchWave(s) {
          if (s.status !== 'playing')
              return { ok: false, reason: 'Battle has ended.' };
          if (!s.factions.enemy)
              s.factions.enemy = (0, economy_js_1.makeFaction)('enemy', s.difficulty);
          const max = s.mode === 'campaign' ? catalog_js_1.SCENARIOS[s.scenario].waves || 4 : 4;
          if (modeKind(s) !== 'sandbox' && s.wave >= max)
              return { ok: false, reason: 'The last raid has already arrived.' };
          s.wave++;
          s.invasionActive = true;
          s.nextWave = s.time + (s.difficulty === 'hard' ? 70 : 95);
          const count = Math.min(8 + s.wave * 4, s.difficulty === 'easy' ? 22 : 32);
          for (let i = 0; i < count && s.units.length < catalog_js_1.MAX_UNITS; i++) {
              const p = (0, entities_js_1.findOpen)(s, s.map.raid.x + (i % 6), s.map.raid.y + Math.floor(i / 6), 'enemy');
              if (p) {
                  const u = (0, entities_js_1.addUnit)(s, s.wave >= 3 && i % 4 === 0 ? 'brute' : 'raider', 'enemy', p.x + 0.5, p.y + 0.5);
                  const keep = s.buildings.find((b) => b.team === 'player' && b.type === 'keep');
                  if (keep) {
                      u.goal = (0, combat_js_1.center)(keep);
                      u.attackMove = true;
                      u.stance = 'aggressive';
                  }
              }
          }
          event(s, `Raid ${s.wave}${modeKind(s) === 'sandbox' ? '' : ` of ${max}`} approaches from the raid entry.`);
          return { ok: true };
      }
      
    },
    "js/game/fire.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.isFlammable = exports.WELL_RANGE = exports.FIRE_SPREAD_INTERVAL = exports.FIRE_DURATION = void 0;
      exports.igniteBuilding = igniteBuilding;
      exports.igniteNearby = igniteNearby;
      exports.wellTargets = wellTargets;
      exports.updateFires = updateFires;
      const raids_js_1 = require("./raids.js");
      const catalog_js_1 = require("./catalog.js");
      const combat_js_1 = require("./combat.js");
      exports.FIRE_DURATION = 24;
      const FIRE_DAMAGE = 6;
      exports.FIRE_SPREAD_INTERVAL = 6;
      exports.WELL_RANGE = 7;
      const STONE = new Set([
          'keep',
          'wall',
          'gate',
          'tower',
          'stairs',
          'moat',
          'well',
          'pitchtrap',
      ]);
      const isFlammable = (type) => !STONE.has(type);
      exports.isFlammable = isFlammable;
      function igniteBuilding(s, b) {
          if (b.hp <= 0 || b.fire || !(0, exports.isFlammable)(b.type))
              return false;
          b.fire = { remaining: exports.FIRE_DURATION, spread: exports.FIRE_SPREAD_INTERVAL };
          b.active = 0;
          (0, raids_js_1.event)(s, `${catalog_js_1.TYPES[b.type].name} is on fire.`);
          return true;
      }
      function gap(a, b) {
          return Math.hypot(Math.max(0, a.x - b.x - catalog_js_1.TYPES[b.type].size, b.x - a.x - catalog_js_1.TYPES[a.type].size), Math.max(0, a.y - b.y - catalog_js_1.TYPES[b.type].size, b.y - a.y - catalog_js_1.TYPES[a.type].size));
      }
      function igniteNearby(s, source, radius) {
          for (const b of s.buildings)
              if (b !== source && gap(source, b) < radius)
                  igniteBuilding(s, b);
      }
      function allies(s, a, b) {
          return (a.team === b.team ||
              (s.mode === 'multiplayer' &&
                  s.multiplayerMode === 'coop' &&
                  a.team !== 'enemy' &&
                  b.team !== 'enemy'));
      }
      function wellTargets(s) {
          const targets = new Map();
          for (const well of s.buildings) {
              if (well.type !== 'well' || well.hp <= 0 || well.paused || well.fire || !(well.active > 0))
                  continue;
              const p = (0, combat_js_1.center)(well);
              const distance = (b) => Math.hypot((0, combat_js_1.center)(b).x - p.x, (0, combat_js_1.center)(b).y - p.y);
              const nearest = s.buildings
                  .filter((b) => b.hp > 0 && b.fire && allies(s, well, b) && distance(b) <= exports.WELL_RANGE)
                  .sort((a, b) => distance(a) - distance(b) || a.id - b.id)[0];
              if (nearest)
                  targets.set(well.id, nearest);
          }
          return targets;
      }
      function updateFires(s, dt) {
          let hasBurning = false;
          for (const building of s.buildings) {
              if (building.hp > 0 && building.fire) {
                  hasBurning = true;
                  break;
              }
          }
          if (!hasBurning)
              return;
          const burning = s.buildings.filter((b) => b.hp > 0 && b.fire).sort((a, b) => a.id - b.id);
          const targets = wellTargets(s);
          const suppression = new Map();
          for (const well of s.buildings) {
              const target = targets.get(well.id);
              if (target)
                  suppression.set(target.id, (suppression.get(target.id) || 0) + (well.active || 0) * 4);
          }
          const pending = new Set();
          for (const b of burning) {
              const fire = b.fire;
              const elapsed = Math.min(dt, fire.remaining / (1 + (suppression.get(b.id) || 0)));
              fire.remaining = Math.max(0, fire.remaining - dt * (1 + (suppression.get(b.id) || 0)));
              fire.spread -= elapsed;
              (0, combat_js_1.hit)(s, (0, combat_js_1.center)(b), b, FIRE_DAMAGE * elapsed, {}, false);
              if (fire.remaining > 0 && b.hp > 0 && fire.spread <= 0) {
                  fire.spread += exports.FIRE_SPREAD_INTERVAL;
                  const next = s.buildings
                      .filter((target) => target !== b &&
                      target.hp > 0 &&
                      !target.fire &&
                      !pending.has(target) &&
                      (0, exports.isFlammable)(target.type) &&
                      gap(b, target) < 1)
                      .sort((a, c) => gap(b, a) - gap(b, c) || a.id - c.id)[0];
                  if (next)
                      pending.add(next);
              }
              if (fire.remaining <= 0 || b.hp <= 0)
                  delete b.fire;
          }
          for (const b of pending)
              igniteBuilding(s, b);
      }
      
    },
    "js/game/line-of-fire.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.clearShot = void 0;
      exports.fireBlocker = fireBlocker;
      const catalog_js_1 = require("./catalog.js");
      function intersects(a, z, b) {
          let lo = 0, hi = 1;
          const size = catalog_js_1.TYPES[b.type].size;
          for (const axis of ['x', 'y']) {
              const delta = z[axis] - a[axis];
              if (Math.abs(delta) < 1e-10) {
                  if (a[axis] < b[axis] || a[axis] > b[axis] + size)
                      return false;
              }
              else {
                  const first = (b[axis] - a[axis]) / delta;
                  const last = (b[axis] + size - a[axis]) / delta;
                  lo = Math.max(lo, Math.min(first, last));
                  hi = Math.min(hi, Math.max(first, last));
                  if (lo > hi + 1e-10)
                      return false;
              }
          }
          return hi > 1e-8 && lo < 1 - 1e-8;
      }
      function fireBlocker(s, shooter, target) {
          const building = Object.hasOwn(catalog_js_1.TYPES, shooter.type);
          const unit = shooter;
          if (!building &&
              (catalog_js_1.TROOPS[unit.type].range <= 2 || unit.type === 'catapult' || unit.type === 'trebuchet'))
              return;
          const elevated = building ||
              !!unit.garrisonId ||
              (!Object.hasOwn(catalog_js_1.TYPES, target.type) && !!target.garrisonId);
          const origin = building
              ? {
                  x: shooter.x + catalog_js_1.TYPES[shooter.type].size / 2,
                  y: shooter.y + catalog_js_1.TYPES[shooter.type].size / 2,
              }
              : shooter;
          const destination = Object.hasOwn(catalog_js_1.TYPES, target.type)
              ? {
                  x: target.x + catalog_js_1.TYPES[target.type].size / 2,
                  y: target.y + catalog_js_1.TYPES[target.type].size / 2,
              }
              : target;
          let nearest = null;
          let nearestEdge = Infinity;
          for (const fort of s.buildings) {
              if (fort.hp <= 0 || fort.id === shooter.id || fort.id === target.id ||
                  fort.id === target.garrisonId || fort.id === unit.garrisonId ||
                  !(fort.type === 'tower' || fort.type === 'keep' ||
                      (!elevated && (fort.type === 'wall' || (fort.type === 'gate' && !fort.open)))) ||
                  !intersects(origin, destination, fort))
                  continue;
              const edge = Math.hypot(
                  origin.x - Math.max(fort.x, Math.min(fort.x + catalog_js_1.TYPES[fort.type].size, origin.x)),
                  origin.y - Math.max(fort.y, Math.min(fort.y + catalog_js_1.TYPES[fort.type].size, origin.y)),
              );
              if (edge < nearestEdge || (edge === nearestEdge && (!nearest || fort.id < nearest.id))) {
                  nearest = fort;
                  nearestEdge = edge;
              }
          }
          return nearest;
      }
      const clearShot = (s, shooter, target) => !fireBlocker(s, shooter, target);
      exports.clearShot = clearShot;
      
    },
    "js/game/combat.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.distance = exports.center = exports.isBuilding = void 0;
      exports.targetDistance = targetDistance;
      exports.hit = hit;
      exports.shoot = shoot;
      const fire_js_1 = require("./fire.js");
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const map_js_1 = require("./map.js");
      const spatial_js_1 = require("./spatial.js");
      const line_of_fire_js_1 = require("./line-of-fire.js");
      const economy_js_1 = require("./economy.js");
      const isBuilding = (e) => Object.hasOwn(catalog_js_1.TYPES, e.type);
      exports.isBuilding = isBuilding;
      const center = (e) => (0, exports.isBuilding)(e) ? { x: e.x + catalog_js_1.TYPES[e.type].size / 2, y: e.y + catalog_js_1.TYPES[e.type].size / 2 } : e;
      exports.center = center;
      const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
      exports.distance = distance;
      function targetDistance(u, t) {
          if ((0, exports.isBuilding)(t))
              return Math.hypot(u.x - (0, utils_js_1.clamp)(u.x, t.x, t.x + catalog_js_1.TYPES[t.type].size), u.y - (0, utils_js_1.clamp)(u.y, t.y, t.y + catalog_js_1.TYPES[t.type].size));
          return (0, exports.distance)(u, t);
      }
      function hit(s, from, t, damage, def = {}, visual = true) {
          if (t.hp <= 0)
              return;
          const buildingTarget = (0, exports.isBuilding)(t);
          let armor = buildingTarget ? 0 : catalog_js_1.TROOPS[t.type].armor || 0;
          if (!buildingTarget && t.garrisonId)
              armor = Math.min(0.85, armor + 0.35);
          let value = damage * (1 - armor * (1 - (def.pierce || 0)));
          if (def.antiCavalry && !buildingTarget && catalog_js_1.TROOPS[t.type].cavalry)
              value *= def.antiCavalry;
          t.hp = Math.max(0, t.hp - value);
          if (buildingTarget)
              t.lastHit = s.time;
          const p = (0, exports.center)(t);
          if (visual)
              s.effects.push({
                  x: from.x,
                  y: from.y,
                  tx: p.x,
                  ty: p.y,
                  life: 0.25,
                  max: 0.25,
                  type: (def.range || 0) > 2 ? 'arrow' : 'hit',
              });
          if (s.effects.length > 140)
              s.effects.shift();
          if (t.hp === 0) {
              if (buildingTarget)
                  (0, map_js_1.invalidate)(s);
              if (t.team === 'enemy') {
                  s.kills++;
                  s.tutorial.firstRepelled = true;
              }
              if (buildingTarget && catalog_js_1.TYPES[t.type].garrison)
                  for (const u of s.units)
                      if (u.garrisonId === t.id) {
                          u.garrisonId = null;
                          const p = (0, spatial_js_1.findFreePosition)(s, u, u.type, u.id);
                          if (p) {
                              u.x = p.x;
                              u.y = p.y;
                          }
                          else
                              u.hp = 0;
                      }
          }
      }
      function shoot(s, u, target, d) {
          if (!(0, line_of_fire_js_1.clearShot)(s, u, target))
              return;
          const morale = (0, economy_js_1.fearFactor)(s, u.team).morale;
          hit(s, u, target, ((0, exports.isBuilding)(target) ? d.buildingDamage : d.damage) * morale, d);
          if ((0, exports.isBuilding)(target) && (u.type === 'slave' || u.type === 'firethrower'))
              (0, fire_js_1.igniteBuilding)(s, target);
          if (d.splash)
              for (const t of [...s.units, ...s.buildings])
                  if (t !== target &&
                      t.hp > 0 &&
                      (0, economy_js_1.hostile)(s, u.team, t.team) &&
                      targetDistance((0, exports.center)(target), t) <= d.splash) {
                      hit(s, u, t, ((0, exports.isBuilding)(t) ? d.buildingDamage : d.damage) * 0.45 * morale, d);
                      if ((0, exports.isBuilding)(t) && u.type === 'firethrower')
                          (0, fire_js_1.igniteBuilding)(s, t);
                  }
          u.attack = d.cooldown;
      }
      
    },
    "js/game/pathfinding.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.pathfind = pathfind;
      exports.createContext = createContext;
      const utils_js_1 = require("./utils.js");
      const map_js_1 = require("./map.js");
      const economy_js_1 = require("./economy.js");
      const spatial_js_1 = require("./spatial.js");
      const searchBuffers = new Map();
      const neighbours = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
      ];
      const congestionBuffers = new Map();
      const walkabilityCaches = new WeakMap();
      function walkabilityGrid(s, radius) {
          const revision = s.mapRevision || 0;
          let cache = walkabilityCaches.get(s);
          if (!cache || cache.map !== s.map || cache.revision !== revision) {
              cache = { map: s.map, revision, grids: new Map() };
              walkabilityCaches.set(s, cache);
          }
          const key = radius <= 0.5 ? 50 : Math.round(radius * 100);
          let grid = cache.grids.get(key);
          if (!grid) {
              grid = new Int8Array(s.map.width * s.map.height);
              cache.grids.set(key, grid);
          }
          return grid;
      }
      function congestionBuffer(size, radius) {
          const key = `${size}:${Math.round(radius * 100)}`;
          let grid = congestionBuffers.get(key);
          if (!grid) {
              grid = { values: new Float64Array(size * size), touched: [] };
              congestionBuffers.set(key, grid);
          }
          else {
              congestionBuffers.delete(key);
              congestionBuffers.set(key, grid);
          }
          while (congestionBuffers.size > 6)
              congestionBuffers.delete(congestionBuffers.keys().next().value);
          for (const cell of grid.touched)
              grid.values[cell] = 0;
          grid.touched.length = 0;
          return grid;
      }
      function updateCongestionCell(grid, cell, amount) {
          const before = grid.values[cell], after = before + amount;
          if (before === 0 && after !== 0)
              grid.touched.push(cell);
          grid.values[cell] = after > 0 ? after : 0;
      }
      function congestionContribution(grid, unit, x, y, radius, sign) {
          if (!unit || unit.hp <= 0 || unit.garrisonId)
              return;
          const size = Math.round(Math.sqrt(grid.values.length));
          const reach = radius + (0, spatial_js_1.unitRadius)(unit) + 0.15;
          const weight = unit.goal || unit.targetId ? 7 : 13;
          for (let cy = Math.max(1, Math.ceil(y - reach - 0.5)); cy <= Math.min(size - 2, Math.floor(y + reach - 0.5)); cy++)
              for (let cx = Math.max(1, Math.ceil(x - reach - 0.5)); cx <= Math.min(size - 2, Math.floor(x + reach - 0.5)); cx++)
                  if (Math.hypot(x - cx - 0.5, y - cy - 0.5) < reach)
                      updateCongestionCell(grid, cy * size + cx, weight * sign);
      }
      function createContext(s) {
          const size = s.map.width, grids = new Map(), snapshots = new WeakMap();
          const snapshot = (unit) => ({
              x: unit.x,
              y: unit.y,
              weight: unit.goal || unit.targetId ? 7 : 13,
              active: unit.hp > 0 && !unit.garrisonId,
          });
          const ensureGrid = (radius) => {
              const key = Math.round(radius * 100);
              let entry = grids.get(key);
              if (entry)
                  return entry.grid;
              const grid = congestionBuffer(size, radius);
              entry = { radius, grid };
              grids.set(key, entry);
              for (const unit of s.units) {
                  const current = snapshot(unit);
                  snapshots.set(unit, current);
                  if (current.active)
                      congestionContribution(grid, unit, current.x, current.y, radius, 1);
              }
              return grid;
          };
          const syncUnit = (unit) => {
              if (!unit || grids.size === 0)
                  return;
              const previous = snapshots.get(unit), next = snapshot(unit);
              if (previous && previous.x === next.x && previous.y === next.y &&
                  previous.weight === next.weight && previous.active === next.active)
                  return;
              for (const entry of grids.values()) {
                  if (previous?.active)
                      congestionContribution(entry.grid, unit, previous.x, previous.y, entry.radius, -1);
                  if (next.active)
                      congestionContribution(entry.grid, unit, next.x, next.y, entry.radius, 1);
              }
              snapshots.set(unit, next);
          };
          const exclude = (unit, radius) => {
              const entry = grids.get(Math.round(radius * 100));
              const current = snapshots.get(unit);
              if (!entry || !current?.active)
                  return () => { };
              congestionContribution(entry.grid, unit, current.x, current.y, radius, -1);
              return () => congestionContribution(entry.grid, unit, current.x, current.y, radius, 1);
          };
          return { size, grid: ensureGrid, syncUnit, exclude };
      }
      function pathfind(s, start, end, team = 'player', radius = 0.23, context = null) {
          const SIZE = s.map.width;
          if (!start || !end || ![start.x, start.y, end.x, end.y].every(utils_js_1.finite))
              return [];
          const sx = (0, utils_js_1.clamp)(Math.floor(start.x), 1, SIZE - 2), sy = (0, utils_js_1.clamp)(Math.floor(start.y), 1, SIZE - 2), ex = (0, utils_js_1.clamp)(Math.floor(end.x), 1, SIZE - 2), ey = (0, utils_js_1.clamp)(Math.floor(end.y), 1, SIZE - 2), origin = sy * SIZE + sx, target = ey * SIZE + ex;
          let buffers = searchBuffers.get(SIZE);
          if (!buffers) {
              const length = SIZE * SIZE;
              buffers = {
                  dist: new Float64Array(length),
                  from: new Int32Array(length),
                  visited: new Uint32Array(length),
                  congestion: new Float64Array(length),
                  congestionCells: [],
                  stamp: 0,
              };
              searchBuffers.set(SIZE, buffers);
          }
          else {
              searchBuffers.delete(SIZE);
              searchBuffers.set(SIZE, buffers);
          }
          while (searchBuffers.size > 2)
              searchBuffers.delete(searchBuffers.keys().next().value);
          if (++buffers.stamp === 0xffffffff) {
              buffers.visited.fill(0);
              buffers.stamp = 1;
          }
          const { dist, from, visited, stamp } = buffers;
          const walkability = walkabilityGrid(s, radius);
          context = context && context.size === SIZE ? context : createContext(s);
          context.syncUnit(start);
          const congestionGrid = context.grid(radius);
          const restoreCongestion = context.exclude(start, radius);
          const congestion = congestionGrid.values;
          const walkable = (x, y) => {
              const key = y * SIZE + x;
              let value = walkability[key];
              if (value === 0) {
                  value = (radius <= 0.5
                      ? (0, map_js_1.passable)(s, x, y, team)
                      : (0, spatial_js_1.staticPositionClear)(s, { x: x + 0.5, y: y + 0.5 }, radius))
                      ? 1
                      : -1;
                  walkability[key] = value;
              }
              return value > 0;
          };
          const heap = [];
          const push = (k, g) => {
              const n = { k, g, f: g + Math.abs((k % SIZE) - ex) + Math.abs(Math.floor(k / SIZE) - ey) };
              let i = heap.length;
              heap.push(n);
              while (i > 0) {
                  const p = (i - 1) >> 1;
                  if (!before(n, heap[p]))
                      break;
                  heap[i] = heap[p];
                  i = p;
              }
              heap[i] = n;
          };
          const before = (a, b) => a.f < b.f || (a.f === b.f && a.g > b.g);
          const pop = () => {
              const first = heap[0], last = heap.pop();
              if (heap.length) {
                  let i = 0;
                  while (i * 2 + 1 < heap.length) {
                      let c = i * 2 + 1;
                      if (c + 1 < heap.length && before(heap[c + 1], heap[c]))
                          c++;
                      if (!before(heap[c], last))
                          break;
                      heap[i] = heap[c];
                      i = c;
                  }
                  heap[i] = last;
              }
              return first;
          };
          visited[origin] = stamp;
          from[origin] = -1;
          dist[origin] = 0;
          push(origin, 0);
          let closest = origin, best = Infinity, steps = 0;
          while (heap.length && steps++ < Math.max(12000, SIZE * SIZE * 4)) {
              const { k, g } = pop();
              if (g !== dist[k])
                  continue;
              const x = k % SIZE, y = Math.floor(k / SIZE), h = Math.abs(x - ex) + Math.abs(y - ey);
              if (h < best) {
                  best = h;
                  closest = k;
              }
              if (k === target) {
                  closest = k;
                  break;
              }
              for (const [dx, dy] of neighbours) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 1 ||
                      ny < 1 ||
                      nx >= SIZE - 1 ||
                      ny >= SIZE - 1 ||
                      (0, map_js_1.terrain)(nx, ny, s.map) === 'water')
                      continue;
                  const b = (0, map_js_1.buildingAt)(s, nx, ny);
                  let cost = 1;
                  if (b && !(0, map_js_1.passable)(s, nx, ny, team)) {
                      if (!(0, economy_js_1.hostile)(s, team, b.team))
                          continue;
                      cost += 5 + b.hp / 150;
                  }
                  if ((!b || (0, map_js_1.passable)(s, nx, ny, team)) && !walkable(nx, ny))
                      continue;
                  cost += congestion[ny * SIZE + nx];
                  const key = ny * SIZE + nx, ng = g + cost;
                  if (visited[key] !== stamp || ng < dist[key]) {
                      visited[key] = stamp;
                      dist[key] = ng;
                      from[key] = k;
                      push(key, ng);
                  }
              }
          }
          restoreCongestion();
          const path = [];
          while (closest !== origin && from[closest] !== -1) {
              path.push({ x: (closest % SIZE) + 0.5, y: Math.floor(closest / SIZE) + 0.5 });
              closest = from[closest];
          }
          if (origin === target &&
              (0, map_js_1.passable)(s, ex, ey, team) &&
              Math.hypot(start.x - ex - 0.5, start.y - ey - 0.5) > 0.001)
              return [{ x: ex + 0.5, y: ey + 0.5 }];
          return path.reverse();
      }
      
    },
    "js/game/commands.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.validIds = validIds;
      exports.command = command;
      const catalog_js_1 = require("./catalog.js");
      const combat_js_1 = require("./combat.js");
      const utils_js_1 = require("./utils.js");
      const economy_js_1 = require("./economy.js");
      const entities_js_1 = require("./entities.js");
      const map_js_1 = require("./map.js");
      const pathfinding_js_1 = require("./pathfinding.js");
      const spatial_js_1 = require("./spatial.js");
      function commandReachability(s, team) {
          const grids = new Map();
          let nextComponent = 0;
          return (start, goal, radius) => {
              const width = s.map.width, height = s.map.height;
              const clearance = radius <= 0.5 ? 0.5 : radius;
              let grid = grids.get(clearance);
              if (!grid) {
                  grid = new Int32Array(width * height);
                  grids.set(clearance, grid);
              }
              const origin = Math.floor(start.y) * width + Math.floor(start.x);
              const target = Math.floor(goal.y) * width + Math.floor(goal.x);
              if (!grid[origin]) {
                  const component = ++nextComponent, queue = [origin];
                  grid[origin] = component;
                  for (let i = 0; i < queue.length; i++) {
                      const x = queue[i] % width, y = Math.floor(queue[i] / width);
                      for (const [dx, dy] of [
                          [1, 0],
                          [-1, 0],
                          [0, 1],
                          [0, -1],
                      ]) {
                          const nx = x + dx, ny = y + dy, key = ny * width + nx;
                          if (nx < 1 || ny < 1 || nx >= width - 1 || ny >= height - 1 || grid[key])
                              continue;
                          if ((0, map_js_1.terrain)(nx, ny, s.map) === 'water')
                              continue;
                          const b = (0, map_js_1.buildingAt)(s, nx, ny);
                          const open = b && !(0, map_js_1.passable)(s, nx, ny, team)
                              ? (0, economy_js_1.hostile)(s, team, b.team)
                              : radius <= 0.5
                                  ? (0, map_js_1.passable)(s, nx, ny, team)
                                  : (0, spatial_js_1.staticPositionClear)(s, { x: nx + 0.5, y: ny + 0.5 }, radius);
                          if (!open)
                              continue;
                          grid[key] = component;
                          queue.push(key);
                      }
                  }
              }
              return grid[origin] === grid[target];
          };
      }
      function validIds(s, ids, team) {
          return (Array.isArray(ids) &&
              ids.length > 0 &&
              ids.length <= catalog_js_1.MAX_UNITS &&
              new Set(ids).size === ids.length &&
              ids.every((id) => Number.isSafeInteger(id) && s.units.some((u) => u.id === id && u.team === team && u.hp > 0)));
      }
      function command(s, ids, x, y, team = 'player', options = {}) {
          if (!validIds(s, ids, team) ||
              !(0, utils_js_1.finite)(x) ||
              !(0, utils_js_1.finite)(y) ||
              x < 1 ||
              y < 1 ||
              x >= s.map.width - 1 ||
              y >= s.map.width - 1)
              return { ok: false, reason: 'Choose owned troops and a point inside the battlefield.' };
          const target = options.targetId == null
              ? null
              : [...s.units, ...s.buildings].find((e) => e.id === options.targetId && e.hp > 0);
          if (options.targetId != null && (!target || !(0, economy_js_1.hostile)(s, team, target.team)))
              return { ok: false, reason: 'Choose an enemy target.' };
          const reserved = new Set(), selected = new Set(ids), connected = commandReachability(s, team);
          for (const u of s.units) {
              if (!selected.has(u.id))
                  continue;
              const exit = u.garrisonId ? (0, spatial_js_1.findFreePosition)(s, u, u.type, u.id) : null;
              if (u.garrisonId && !exit)
                  continue;
              const start = exit || u;
              let chosenPath = null;
              const p = target
                  ? { x: target.x, y: target.y }
                  : (0, entities_js_1.findOpen)(s, x, y, team, reserved, new Set([u.id]), 12, u.type, (goal) => {
                      const path = (0, pathfinding_js_1.pathfind)(s, start, goal, team, (0, spatial_js_1.unitRadius)(u));
                      const last = path.at(-1);
                      const reachable = (Math.floor(start.x) === Math.floor(goal.x) &&
                          Math.floor(start.y) === Math.floor(goal.y)) ||
                          (!!last && Math.hypot(last.x - goal.x, last.y - goal.y) < 0.01);
                      if (reachable)
                          chosenPath = path;
                      return reachable;
                  }, (goal) => connected(start, goal, (0, spatial_js_1.unitRadius)(u)));
              if (!p)
                  continue;
              if (exit) {
                  u.x = exit.x;
                  u.y = exit.y;
                  u.garrisonId = null;
              }
              u.garrisonId = null;
              reserved.add(Math.floor(p.y) * s.map.width + Math.floor(p.x));
              u.goal =
                  target && !(0, combat_js_1.isBuilding)(target) ? { x: target.x, y: target.y } : { x: p.x + 0.5, y: p.y + 0.5 };
              u.targetId = target?.id || null;
              u.attackMove = !!options.attackMove;
              u.pathBlocked = false;
              u.pathBlockedUntil = 0;
              u.blockedTime = 0;
              u.blockedRetryAt = 0;
              u.blockedAttempts = 0;
              u.path = chosenPath ?? (0, pathfinding_js_1.pathfind)(s, u, u.goal, team, (0, spatial_js_1.unitRadius)(u));
              u.repath = 0;
          }
          return { ok: true };
      }
      
    },
    "js/game/construction.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.canPlace = canPlace;
      exports.place = place;
      exports.canRecruit = canRecruit;
      exports.recruit = recruit;
      const action_schema_js_1 = require("./action-schema.js");
      const catalog_js_1 = require("./catalog.js");
      const map_js_1 = require("./map.js");
      const economy_js_1 = require("./economy.js");
      const entities_js_1 = require("./entities.js");
      const commands_js_1 = require("./commands.js");
      const spatial_js_1 = require("./spatial.js");
      function canPlace(s, type, x, y, team = 'player') {
          if (!(0, action_schema_js_1.isBuildingType)(type) || type === 'keep')
              return { ok: false, reason: 'یک ساختمان انتخاب کنید.' };
          if (s.buildings.length >= catalog_js_1.MAX_BUILDINGS)
              return {
                  ok: false,
                  reason: `The battlefield building limit (${catalog_js_1.MAX_BUILDINGS}) has been reached.`,
              };
          const d = catalog_js_1.TYPES[type];
          if (s.status !== 'playing' || !(0, economy_js_1.factionFor)(s, team) || (0, economy_js_1.factionFor)(s, team)?.defeated)
              return { ok: false, reason: 'This lord cannot build.' };
          if (!Number.isInteger(x) ||
              !Number.isInteger(y) ||
              x < 1 ||
              y < 1 ||
              x + d.size > s.map.width - 1 ||
              y + d.size > s.map.width - 1)
              return { ok: false, reason: 'Build within the valley.' };
          for (const c of (0, map_js_1.cells)({ type, x, y })) {
              if ((0, map_js_1.buildingAt)(s, c.x, c.y))
                  return { ok: false, reason: 'Another building occupies this ground.' };
              if ((0, map_js_1.terrain)(c.x, c.y, s.map) === 'water')
                  return { ok: false, reason: 'The oasis cannot be built over.' };
              if (s.units.some((u) => u.hp > 0 &&
                  !u.garrisonId &&
                  Math.hypot(u.x - Math.max(c.x, Math.min(c.x + 1, u.x)), u.y - Math.max(c.y, Math.min(c.y + 1, u.y))) < (0, spatial_js_1.unitRadius)(u)))
                  return { ok: false, reason: 'A soldier is standing here.' };
          }
          if (!s.buildings.some((b) => b.team === team && b.hp > 0 && Math.hypot(b.x - x, b.y - y) <= 17))
              return { ok: false, reason: 'Build closer to your settlement.' };
          if (d.requires && !(0, map_js_1.nearTerrain)(x, y, d.requires, 7, s.map))
              return { ok: false, reason: `Requires nearby ${d.requires}.` };
          if (d.fertile && !(0, map_js_1.cells)({ type, x, y }).some((c) => (0, map_js_1.terrain)(c.x, c.y, s.map) === 'grass'))
              return { ok: false, reason: 'Farms need fertile green ground.' };
          if (!(0, economy_js_1.affordable)(s, d.cost, team))
              return { ok: false, reason: 'You need more resources.' };
          return { ok: true, reason: d.name };
      }
      function place(s, type, x, y, team = 'player') {
          const v = canPlace(s, type, x, y, team);
          if (!v.ok || !(0, action_schema_js_1.isBuildingType)(type))
              return v;
          (0, economy_js_1.spend)(s, catalog_js_1.TYPES[type].cost, team);
          const b = (0, entities_js_1.addBuilding)(s, type, x, y, team);
          if (team === 'player')
              s.tutorial.built++;
          return { ok: true, building: b };
      }
      function canRecruit(s, type, team = 'player', facilityId) {
          if (!(0, action_schema_js_1.isTroopType)(type))
              return { ok: false, reason: 'Unavailable troop.' };
          const d = catalog_js_1.TROOPS[type], f = (0, economy_js_1.factionFor)(s, team);
          if (s.status !== 'playing' || !f || f.defeated || !Object.hasOwn(catalog_js_1.TROOPS, type) || d.untrainable)
              return { ok: false, reason: 'Unavailable troop.' };
          if (facilityId !== undefined && !Number.isSafeInteger(facilityId))
              return { ok: false, reason: 'Choose an available recruitment building.' };
          const facilities = s.buildings.filter((b) => b.team === team &&
              b.type === d.facility &&
              b.hp > 0 &&
              (facilityId === undefined || b.id === facilityId));
          const facility = facilities.find((b) => !b.fire);
          if (!facility) {
              if (facilities.length)
                  return { ok: false, reason: 'Extinguish this recruitment building first.' };
              return {
                  ok: false,
                  reason: facilityId === undefined
                      ? `Build a ${catalog_js_1.TYPES[d.facility].name.toLowerCase()} first.`
                      : 'Choose an available recruitment building.',
              };
          }
          if (s.units.filter((u) => u.hp > 0).length >= catalog_js_1.MAX_UNITS)
              return { ok: false, reason: 'The battlefield limit is 160 troops.' };
          if (f.civilians < (d.civilians || 1) + 2)
              return { ok: false, reason: 'Keep two civilians to sustain your economy; wait for migrants.' };
          if (!(0, economy_js_1.affordable)(s, d.cost, team))
              return { ok: false, reason: 'Insufficient gold or required equipment.' };
          const p = (0, entities_js_1.findOpen)(s, facility.x + 1, facility.y + catalog_js_1.TYPES[facility.type].size, team, undefined, undefined, 9, type);
          if (!p)
              return { ok: false, reason: 'Clear space around the recruitment building.' };
          return { ok: true, spawn: p, building: facility };
      }
      function recruit(s, type, team = 'player', facilityId) {
          const check = canRecruit(s, type, team, facilityId);
          if (!check.ok || !check.spawn || !(0, action_schema_js_1.isTroopType)(type))
              return check;
          const d = catalog_js_1.TROOPS[type], f = (0, economy_js_1.factionFor)(s, team), p = check.spawn;
          (0, economy_js_1.spend)(s, d.cost, team);
          f.civilians -= d.civilians || 1;
          const unit = (0, entities_js_1.addUnit)(s, type, team, p.x + 0.5, p.y + 0.5);
          const rally = check.building?.rallyPoint;
          if (rally)
              (0, commands_js_1.command)(s, [unit.id], rally.x, rally.y, team);
          if (team === 'player')
              s.tutorial.recruited++;
          return { ok: true, unit };
      }
      
    },
    "js/game/actions.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.applyAction = applyAction;
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const action_schema_js_1 = require("./action-schema.js");
      const economy_js_1 = require("./economy.js");
      const construction_js_1 = require("./construction.js");
      const commands_js_1 = require("./commands.js");
      const entities_js_1 = require("./entities.js");
      const map_js_1 = require("./map.js");
      const spatial_js_1 = require("./spatial.js");
      const combat_js_1 = require("./combat.js");
      const raids_js_1 = require("./raids.js");
      function applyAction(s, input, team = 'player') {
          const a = (0, action_schema_js_1.parseAction)(input);
          if (!a ||
              !(0, action_schema_js_1.isTeam)(team) ||
              s.status !== 'playing' ||
              !(0, economy_js_1.factionFor)(s, team) ||
              (0, economy_js_1.factionFor)(s, team)?.defeated)
              return { ok: false, reason: 'This action is unavailable.' };
          switch (a.type) {
              case 'place':
                  return (0, construction_js_1.place)(s, a.building, a.x, a.y, team);
              case 'recruit':
                  return (0, construction_js_1.recruit)(s, a.unit, team, a.facilityId);
              case 'rally': {
                  const b = s.buildings.find((b) => b.id === a.id && b.team === team && b.hp > 0);
                  if (!b || !Object.values(catalog_js_1.TROOPS).some((d) => !d.untrainable && d.facility === b.type))
                      return { ok: false, reason: 'Choose one of your recruitment buildings.' };
                  if (a.point &&
                      (a.point.x < 1 ||
                          a.point.y < 1 ||
                          a.point.x >= s.map.width - 1 ||
                          a.point.y >= s.map.height - 1))
                      return { ok: false, reason: 'Choose a rally point inside the battlefield.' };
                  if (a.point === null)
                      delete b.rallyPoint;
                  else
                      b.rallyPoint = { ...a.point };
                  return { ok: true };
              }
              case 'command':
                  return (0, commands_js_1.command)(s, a.ids, a.x, a.y, team, a);
              case 'policy': {
                  if ((a.tax !== undefined && (!Number.isInteger(a.tax) || a.tax < -3 || a.tax > 3)) ||
                      (a.rations !== undefined &&
                          (!Number.isInteger(a.rations) || a.rations < 0 || a.rations > 3)))
                      return { ok: false, reason: 'Tax must be −3…3; rations 0…3.' };
                  if (a.tax !== undefined)
                      s.factions[team].tax = a.tax;
                  if (a.rations !== undefined)
                      s.factions[team].rations = a.rations;
                  return { ok: true };
              }
              case 'trade': {
                  if (!catalog_js_1.RESOURCE_KEYS.includes(a.resource) ||
                      a.resource === 'gold' ||
                      !Number.isInteger(a.amount) ||
                      a.amount < 1 ||
                      a.amount > 1000 ||
                      typeof a.buy !== 'boolean')
                      return { ok: false, reason: 'Invalid trade.' };
                  if (!s.buildings.some((b) => b.team === team && b.type === 'market' && b.hp > 0))
                      return { ok: false, reason: 'Build a marketplace first.' };
                  const r = (0, economy_js_1.resourcesFor)(s, team), price = catalog_js_1.PRICES[a.resource];
                  if (a.buy) {
                      if (r.gold < a.amount * price.buy)
                          return { ok: false, reason: 'Insufficient gold.' };
                      if (r[a.resource] + a.amount > (0, economy_js_1.storageCapacity)(s, a.resource, team))
                          return { ok: false, reason: 'Not enough storage.' };
                      r.gold -= a.amount * price.buy;
                      r[a.resource] += a.amount;
                  }
                  else {
                      if (r[a.resource] < a.amount)
                          return { ok: false, reason: 'Insufficient goods.' };
                      r[a.resource] -= a.amount;
                      r.gold += a.amount * price.sell;
                  }
                  return { ok: true };
              }
              case 'workplace': {
                  const b = s.buildings.find((b) => b.id === a.id && b.team === team && b.hp > 0);
                  if (!b || !catalog_js_1.TYPES[b.type].workers)
                      return { ok: false, reason: 'Choose one of your workplaces.' };
                  if (a.paused) {
                      b.paused = true;
                      b.active = 0;
                      const bonus = catalog_js_1.TYPES[b.type].bonus;
                      if (bonus) {
                          const working = s.buildings.some((other) => other.team === team &&
                              other.hp > 0 &&
                              !other.paused &&
                              catalog_js_1.TYPES[other.type].bonus === bonus &&
                              (other.active || 0) > 0.5);
                          if (bonus === 'faith')
                              s.factions[team].faith = working ? 6 : 0;
                          else
                              s.factions[team].aleBonus = working ? 8 : 0;
                      }
                  }
                  else
                      delete b.paused;
                  return { ok: true };
              }
              case 'repair':
              case 'demolish':
              case 'gate': {
                  const b = s.buildings.find((b) => b.id === a.id && b.team === team && b.hp > 0);
                  if (!b)
                      return { ok: false, reason: 'Choose one of your buildings.' };
                  if (a.type === 'gate') {
                      if (b.type !== 'gate' || typeof a.open !== 'boolean')
                          return { ok: false, reason: 'Choose a gate and its open state.' };
                      if (!a.open &&
                          s.units.some((u) => u.hp > 0 &&
                              !u.garrisonId &&
                              Math.hypot(u.x - Math.max(b.x, Math.min(b.x + catalog_js_1.TYPES[b.type].size, u.x)), u.y - Math.max(b.y, Math.min(b.y + catalog_js_1.TYPES[b.type].size, u.y))) < (0, spatial_js_1.unitRadius)(u)))
                          return { ok: false, reason: 'A soldier is standing in the gate.' };
                      b.open = a.open;
                      (0, map_js_1.invalidate)(s);
                      return { ok: true };
                  }
                  if (a.type === 'demolish') {
                      if (b.type === 'keep')
                          return { ok: false, reason: 'Your lord cannot demolish the keep.' };
                      const refund = Object.fromEntries((0, utils_js_1.resourceEntries)(catalog_js_1.TYPES[b.type].cost).map(([k, v]) => [
                          k,
                          (v * 0.4 * b.hp) / catalog_js_1.TYPES[b.type].hp,
                      ]));
                      for (const [k, v] of (0, utils_js_1.resourceEntries)(refund))
                          (0, economy_js_1.resourcesFor)(s, team)[k] = Math.max((0, economy_js_1.resourcesFor)(s, team)[k], Math.min((0, economy_js_1.storageCapacity)(s, k, team), (0, economy_js_1.resourcesFor)(s, team)[k] + v));
                      (0, combat_js_1.hit)(s, (0, combat_js_1.center)(b), b, 99999, {});
                      return { ok: true };
                  }
                  if (b.fire)
                      return { ok: false, reason: 'Extinguish this building before repairing it.' };
                  if ((0, utils_js_1.finite)(b.lastHit) && s.time - b.lastHit < 6)
                      return { ok: false, reason: 'Repairs require six seconds out of combat.' };
                  const missing = 1 - b.hp / catalog_js_1.TYPES[b.type].hp;
                  if (missing <= 0)
                      return { ok: false, reason: 'This building is undamaged.' };
                  const cost = { stone: Math.ceil(12 * missing), wood: Math.ceil(8 * missing) };
                  if (!(0, economy_js_1.affordable)(s, cost, team))
                      return { ok: false, reason: 'Repairs need wood and stone.' };
                  (0, economy_js_1.spend)(s, cost, team);
                  b.hp = catalog_js_1.TYPES[b.type].hp;
                  return { ok: true };
              }
              case 'stance': {
                  if (!(0, commands_js_1.validIds)(s, a.ids, team) || !['aggressive', 'defensive', 'hold'].includes(a.stance))
                      return { ok: false, reason: 'Choose owned troops and a valid stance.' };
                  for (const u of s.units)
                      if (a.ids.includes(u.id)) {
                          u.stance = a.stance;
                          if (a.stance === 'hold') {
                              u.path = [];
                              u.goal = null;
                              u.targetId = null;
                          }
                      }
                  return { ok: true };
              }
              case 'garrison': {
                  const b = s.buildings.find((b) => b.id === a.buildingId && b.team === team && b.hp > 0 && catalog_js_1.TYPES[b.type].garrison);
                  if (!b ||
                      !(0, commands_js_1.validIds)(s, a.ids, team) ||
                      a.ids.some((id) => !catalog_js_1.TROOPS[s.units.find((u) => u.id === id).type].canGarrison))
                      return { ok: false, reason: 'Choose owned ranged infantry and a watchtower.' };
                  const existing = s.units.filter((u) => u.garrisonId === b.id && !a.ids.includes(u.id)).length;
                  if (existing + a.ids.length > (catalog_js_1.TYPES[b.type].garrison || 0))
                      return { ok: false, reason: 'This tower holds six ranged troops.' };
                  if (a.ids.some((id) => (0, combat_js_1.distance)(s.units.find((u) => u.id === id), (0, combat_js_1.center)(b)) > 12))
                      return { ok: false, reason: 'Move troops within twelve tiles of the tower.' };
                  for (const u of s.units)
                      if (a.ids.includes(u.id)) {
                          u.garrisonId = b.id;
                          Object.assign(u, (0, combat_js_1.center)(b));
                          u.path = [];
                          u.goal = null;
                          u.targetId = null;
                      }
                  return { ok: true };
              }
              case 'ungarrison': {
                  const b = s.buildings.find((b) => b.id === a.buildingId && b.team === team && b.hp > 0);
                  if (!b)
                      return { ok: false, reason: 'Choose an owned tower.' };
                  for (const u of s.units)
                      if (u.garrisonId === b.id) {
                          const p = (0, entities_js_1.findOpen)(s, b.x, b.y, team, undefined, undefined, 9, u.type);
                          if (p) {
                              u.garrisonId = null;
                              u.x = p.x + 0.5;
                              u.y = p.y + 0.5;
                          }
                      }
                  return { ok: true };
              }
              case 'invade':
                  if (s.mode !== 'sandbox' || team !== 'player')
                      return { ok: false, reason: 'Manual invasions are available in sandbox.' };
                  if (s.units.some((u) => u.team === 'enemy'))
                      return { ok: false, reason: 'Repel the current invasion first.' };
                  return (0, raids_js_1.launchWave)(s);
              default:
                  return { ok: false, reason: 'Unknown action.' };
          }
      }
      
    },
    "js/game/ai.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.updateAI = updateAI;
      const catalog_js_1 = require("./catalog.js");
      const economy_js_1 = require("./economy.js");
      const construction_js_1 = require("./construction.js");
      const commands_js_1 = require("./commands.js");
      const actions_js_1 = require("./actions.js");
      const raids_js_1 = require("./raids.js");
      const combat_js_1 = require("./combat.js");
      function aiBuild(s, type, team) {
          const keep = s.buildings.find((b) => b.team === team && b.type === 'keep');
          if (!keep)
              return false;
          let budget = 1500;
          for (let r = 3; r < 20; r++)
              for (let dy = -r; dy <= r; dy++)
                  for (let dx = -r; dx <= r; dx++) {
                      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r)
                          continue;
                      if (--budget < 0)
                          return false;
                      const x = keep.x + dx, y = keep.y + dy;
                      if ((0, construction_js_1.canPlace)(s, type, x, y, team).ok)
                          return (0, construction_js_1.place)(s, type, x, y, team).ok;
                  }
          return false;
      }
      function updateAI(s, dt) {
          const f = s.factions.enemy;
          if (!f ||
              f.defeated ||
              !((0, raids_js_1.modeKind)(s) === 'skirmish' || (s.mode === 'multiplayer' && s.multiplayerMode === 'coop')))
              return;
          f.aiTimer -= dt;
          f.attackTimer -= dt;
          if (f.aiTimer <= 0) {
              f.aiTimer = 6;
              const profile = s.mode === 'skirmish' ? s.scenario : 0;
              const buildOrder = profile === 1
                  ? [
                      'mercenary',
                      'house',
                      'gallows',
                      'farm',
                      'fletcher',
                      'ironmine',
                      'stable',
                      'house',
                      'siege',
                  ]
                  : profile === 2
                      ? [
                          'tower',
                          'garden',
                          'fletcher',
                          'house',
                          'ironmine',
                          'armorer',
                          'blacksmith',
                          'farm',
                          'siege',
                          'tower',
                          'wheatfarm',
                          'mill',
                          'bakery',
                      ]
                      : [
                          'house',
                          'fletcher',
                          'ironmine',
                          'armorer',
                          'blacksmith',
                          'mercenary',
                          'farm',
                          'house',
                          'tower',
                          'siege',
                          'wheatfarm',
                          'mill',
                          'bakery',
                      ];
              const owned = s.buildings.filter((b) => b.team === 'enemy' && b.hp > 0);
              const has = (type) => owned.some((b) => b.type === type);
              (0, actions_js_1.applyAction)(s, { type: 'policy', rations: f.resources.food < 30 ? 1 : 2, tax: f.popularity < 45 ? -1 : 1 }, 'enemy');
              const essentials = ['lumber', 'quarry', 'farm', 'market', 'barracks', 'well'];
              let built = false;
              for (const essential of essentials) {
                  if (!has(essential) && aiBuild(s, essential, 'enemy')) {
                      built = true;
                      break;
                  }
              }
              const type = buildOrder[f.aiStep % buildOrder.length];
              const existing = s.buildings.filter((b) => b.team === 'enemy' && b.type === type && b.hp > 0).length;
              if (existing < (type === 'house' ? 5 : type === 'farm' ? 3 : type === 'tower' ? 4 : 1)) {
                  if (!built) {
                      aiBuild(s, type, 'enemy');
                      f.aiStep++;
                  }
              }
              else if (!built)
                  f.aiStep++;
              if (f.resources.gold < 120)
                  for (const resource of ['wood', 'stone', 'food'])
                      if (f.resources[resource] > 300)
                          (0, actions_js_1.applyAction)(s, { type: 'trade', resource, amount: 50, buy: false }, 'enemy');
              const keep = owned.find((b) => b.type === 'keep');
              const threatened = keep &&
                  s.units.some((u) => u.hp > 0 && (0, economy_js_1.hostile)(s, 'enemy', u.team) && (0, combat_js_1.distance)(u, (0, combat_js_1.center)(keep)) < 12);
              if (!threatened) {
                  const damaged = owned.find((b) => !b.fire &&
                      b.hp < catalog_js_1.TYPES[b.type].hp * 0.75 &&
                      (!Number.isFinite(b.lastHit) || s.time - (b.lastHit ?? -Infinity) >= 6));
                  if (damaged)
                      (0, actions_js_1.applyAction)(s, { type: 'repair', id: damaged.id }, 'enemy');
              }
              if (has('market') && f.resources.gold > 140) {
                  for (const resource of [
                      'food',
                      'wood',
                      'stone',
                      'iron',
                      'bows',
                      'crossbows',
                      'spears',
                      'swords',
                      'armor',
                  ]) {
                      const amount = ['food', 'wood', 'stone'].includes(resource)
                          ? 15
                          : resource === 'iron'
                              ? 3
                              : 1;
                      if (f.resources[resource] < amount &&
                          f.resources.gold - amount * catalog_js_1.PRICES[resource].buy >= 100)
                          (0, actions_js_1.applyAction)(s, { type: 'trade', resource, amount, buy: true }, 'enemy');
                  }
              }
              const army = s.units.filter((u) => u.team === 'enemy' && u.hp > 0);
              if (threatened && keep) {
                  const threat = s.units.find((u) => u.hp > 0 && (0, economy_js_1.hostile)(s, 'enemy', u.team) && (0, combat_js_1.distance)(u, (0, combat_js_1.center)(keep)) < 12);
                  if (threat)
                      (0, commands_js_1.command)(s, army
                          .filter((u) => !u.garrisonId)
                          .slice(0, Math.max(4, Math.ceil(army.length / 2)))
                          .map((u) => u.id), threat.x, threat.y, 'enemy', { targetId: threat.id, attackMove: true });
              }
              if (f.civilians > (0, economy_js_1.workforce)(s, 'enemy') + 3 &&
                  f.resources.food > 20 &&
                  army.length < Math.min(48, s.difficulty === 'easy' ? 24 : 40)) {
                  const troopOrder = profile === 1
                      ? ['arabianarcher', 'slave', 'archer', 'spearman']
                      : profile === 2
                          ? ['crossbowman', 'archer', 'swordsman', 'catapult']
                          : ['archer', 'spearman', 'swordsman', 'arabianarcher', 'catapult'];
                  const offset = Math.floor(s.time / 6) % troopOrder.length;
                  for (let i = 0; i < troopOrder.length; i++) {
                      const type = troopOrder[(offset + i) % troopOrder.length];
                      if ((0, construction_js_1.recruit)(s, type, 'enemy').ok)
                          break;
                  }
              }
              if (profile === 2) {
                  const tower = owned.find((b) => b.type === 'tower');
                  const archers = tower
                      ? army
                          .filter((u) => catalog_js_1.TROOPS[u.type].canGarrison && !u.garrisonId && (0, combat_js_1.distance)(u, (0, combat_js_1.center)(tower)) <= 12)
                          .slice(0, Math.max(0, 3 - army.filter((u) => u.garrisonId === tower.id).length))
                      : [];
                  if (tower && archers.length)
                      (0, actions_js_1.applyAction)(s, { type: 'garrison', buildingId: tower.id, ids: archers.map((u) => u.id) }, 'enemy');
              }
          }
          if (f.attackTimer <= 0) {
              f.attackTimer =
                  (s.difficulty === 'easy' ? 100 : s.difficulty === 'hard' ? 45 : 70) *
                      (s.mode === 'skirmish' && s.scenario === 1
                          ? 0.65
                          : s.mode === 'skirmish' && s.scenario === 2
                              ? 1.5
                              : 1);
              const profile = s.mode === 'skirmish' ? s.scenario : 0;
              const home = s.buildings.find((b) => b.type === 'keep' && b.team === 'enemy' && b.hp > 0);
              const targets = s.buildings.filter((b) => b.hp > 0 &&
                  (0, economy_js_1.hostile)(s, 'enemy', b.team) &&
                  (b.type === 'keep' ||
                      (profile === 1 &&
                          ['lumber', 'quarry', 'farm', 'ironmine'].includes(b.type) &&
                          !s.buildings.some((fort) => fort.hp > 0 &&
                              fort.team === b.team &&
                              (fort.type === 'tower' || fort.type === 'keep') &&
                              (0, combat_js_1.distance)((0, combat_js_1.center)(fort), (0, combat_js_1.center)(b)) < 8))));
              targets.sort((a, b) => (profile === 1 && a.type !== b.type
                  ? a.type === 'keep'
                      ? 1
                      : b.type === 'keep'
                          ? -1
                          : 0
                  : 0) ||
                  (home
                      ? (0, combat_js_1.distance)((0, combat_js_1.center)(home), (0, combat_js_1.center)(a)) - (0, combat_js_1.distance)((0, combat_js_1.center)(home), (0, combat_js_1.center)(b))
                      : a.id - b.id));
              const keep = targets[0];
              if (keep) {
                  const army = s.units.filter((u) => u.team === 'enemy' && u.hp > 0);
                  const threatened = home &&
                      s.units.some((u) => u.hp > 0 && (0, economy_js_1.hostile)(s, 'enemy', u.team) && (0, combat_js_1.distance)(u, (0, combat_js_1.center)(home)) < 12);
                  const reserve = threatened ? Math.max(4, Math.ceil(army.length / 2)) : profile === 2 ? 4 : 2;
                  const expedition = army
                      .filter((u) => !u.garrisonId)
                      .sort((a, b) => home ? (0, combat_js_1.distance)(a, (0, combat_js_1.center)(home)) - (0, combat_js_1.distance)(b, (0, combat_js_1.center)(home)) || a.id - b.id : a.id - b.id)
                      .slice(reserve, profile === 1 ? reserve + 8 : undefined);
                  if (profile === 2 &&
                      (expedition.length < 6 ||
                          (expedition.some((u) => catalog_js_1.TROOPS[u.type].facility === 'siege') &&
                              expedition.filter((u) => catalog_js_1.TROOPS[u.type].facility !== 'siege').length < 2))) {
                      f.attackTimer = 10;
                      return;
                  }
                  const ids = expedition.map((u) => u.id);
                  if (ids.length) {
                      (0, commands_js_1.command)(s, ids, keep.x, keep.y, 'enemy', { targetId: keep.id, attackMove: true });
                      for (const u of expedition)
                          u.stance = 'aggressive';
                      (0, raids_js_1.event)(s, `${f.name} has dispatched an army from the citadel.`);
                  }
              }
          }
      }
      
    },
    "js/game/movement.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.moveUnit = moveUnit;
      const spatial_js_1 = require("./spatial.js");
      const economy_js_1 = require("./economy.js");
      const catalog_js_1 = require("./catalog.js");
      const combat_js_1 = require("./combat.js");
      function moveUnit(s, index, u, target, budget) {
          const distance = Math.hypot(target.x - u.x, target.y - u.y);
          if (distance < 0.025)
              return true;
          let remaining = Math.min(distance, Math.max(0, budget));
          const preferredSide = u.id % 2 === 0 ? 1 : -1;
          while (remaining > 1e-8) {
              const dx = target.x - u.x, dy = target.y - u.y;
              const length = Math.hypot(dx, dy);
              if (length < 0.025)
                  return true;
              const angle = Math.atan2(dy, dx);
              const step = Math.min(remaining, 0.08, length);
              const before = length;
              let chosen = null;
              const offsets = [0, preferredSide * 0.18, -preferredSide * 0.18, preferredSide * 0.38, -preferredSide * 0.38, preferredSide * 0.62, -preferredSide * 0.62];
              let bestScore = Infinity;
              for (const offset of offsets) {
                  const candidate = {
                      x: u.x + Math.cos(angle + offset) * step,
                      y: u.y + Math.sin(angle + offset) * step,
                  };
                  const after = Math.hypot(target.x - candidate.x, target.y - candidate.y);
                  if (after >= before - 0.0015 || !index.sweepClear(s, u, candidate))
                      continue;
                  const sidePenalty = offset && Math.sign(offset) !== preferredSide ? 0.001 : 0;
                  const score = after + Math.abs(offset) * 0.0005 + sidePenalty;
                  if (score >= bestScore)
                      continue;
                  chosen = candidate;
                  bestScore = score;
                  if (offset === 0)
                      break;
              }
              if (!chosen)
                  return false;
              index.relocate(u, chosen);
              const afterDistance = Math.hypot(target.x - chosen.x, target.y - chosen.y);
              if (afterDistance >= before - 0.0015)
                  return false;
              remaining = Math.max(0, remaining - step);
          }
          return Math.hypot(target.x - u.x, target.y - u.y) < 0.025;
      }
      
    },
    "js/game/simulation.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.update = update;
      const fire_js_1 = require("./fire.js");
      const ai_js_1 = require("./ai.js");
      const line_of_fire_js_1 = require("./line-of-fire.js");
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const economy_js_1 = require("./economy.js");
      const map_js_1 = require("./map.js");
      const pathfinding_js_1 = require("./pathfinding.js");
      const spatial_js_1 = require("./spatial.js");
      const movement_js_1 = require("./movement.js");
      const combat_js_1 = require("./combat.js");
      const raids_js_1 = require("./raids.js");
      function updateVictory(s) {
          for (const [team, f] of Object.entries(s.factions)) {
              if (team === 'enemy' &&
                  (0, raids_js_1.modeKind)(s) !== 'skirmish' &&
                  !(s.mode === 'multiplayer' && s.multiplayerMode === 'coop'))
                  continue;
              if (!s.buildings.some((b) => b.team === team && b.type === 'keep' && b.hp > 0)) {
                  f.defeated = true;
                  for (const u of s.units)
                      if (u.team === team)
                          u.hp = 0;
              }
          }
          if (s.mode === 'multiplayer' && s.multiplayerMode === 'versus') {
              if (s.factions.player.defeated || s.factions.player2?.defeated) {
                  s.status = 'victory';
                  s.winner = s.factions.player.defeated ? 'player2' : 'player';
              }
              return;
          }
          const allies = Object.entries(s.factions).filter(([t]) => t !== 'enemy');
          if (allies.every(([, f]) => f.defeated)) {
              s.status = 'defeat';
              s.winner = 'enemy';
              return;
          }
          if ((0, raids_js_1.modeKind)(s) === 'skirmish' || (s.mode === 'multiplayer' && s.multiplayerMode === 'coop')) {
              if (s.factions.enemy?.defeated) {
                  s.status = 'victory';
                  s.winner = 'player';
              }
          }
          else if ((0, raids_js_1.modeKind)(s) === 'survival') {
              const max = s.mode === 'campaign' ? catalog_js_1.SCENARIOS[s.scenario].waves || 4 : 4;
              if (s.wave >= max && !s.units.some((u) => u.team === 'enemy' && u.hp > 0)) {
                  s.status = 'victory';
                  s.winner = 'player';
              }
          }
      }
      function noteUnitStall(u, dt, s) {
          u.blockedTime = (u.blockedTime || 0) + dt;
          if (u.blockedTime >= 0.42 && s.time >= (u.blockedRetryAt || 0)) {
              u.path = [];
              u.repath = 0;
              u.blockedAttempts = (u.blockedAttempts || 0) + 1;
              u.blockedRetryAt = s.time + 0.72;
          }
          if (u.blockedTime >= 2.7 || (u.blockedAttempts || 0) >= 4) {
              u.goal = null;
              u.targetId = null;
              u.path = [];
              u.attackMove = false;
              u.pathBlocked = true;
              u.pathBlockedUntil = 0;
              u.blockedTime = 0;
              u.blockedRetryAt = 0;
              u.blockedAttempts = 0;
              u.repath = 0;
              return true;
          }
          return false;
      }
      function noteUnitProgress(u) {
          u.blockedTime = 0;
          u.blockedRetryAt = 0;
          u.blockedAttempts = 0;
      }
      function update(s, dt) {
          if (s.status !== 'playing' || !(0, utils_js_1.finite)(dt) || dt <= 0)
              return;
          dt = Math.min(dt, 0.25);
          s.time += dt;
          (0, economy_js_1.production)(s, dt, true);
          (0, fire_js_1.updateFires)(s, dt);
          (0, economy_js_1.updatePolitics)(s, dt);
          (0, ai_js_1.updateAI)(s, dt);
          if ((0, raids_js_1.modeKind)(s) === 'survival' && s.time >= s.nextWave)
              (0, raids_js_1.launchWave)(s);
          (0, spatial_js_1.resolveUnitOverlaps)(s);
          let hasDeadUnit = false;
          for (const unit of s.units)
              if (unit.hp <= 0) {
                  hasDeadUnit = true;
                  break;
              }
          const live = hasDeadUnit ? s.units.filter((unit) => unit.hp > 0) : s.units;
          const movementIndex = new spatial_js_1.UnitSpatialIndex(live);
          const buildingById = new Map();
          for (const building of s.buildings)
              buildingById.set(building.id, building);
          const entityById = new Map();
          for (const entity of live)
              if (entity.hp > 0)
                  entityById.set(entity.id, entity);
          for (const entity of s.buildings)
              if (entity.hp > 0)
                  entityById.set(entity.id, entity);
          const stairsByTeam = new Map();
          const keepByTeam = new Map();
          const COMBAT_CELL_SIZE = 6;
          const combatStride = Math.ceil(s.map.width / COMBAT_CELL_SIZE);
          let combatBuckets = null, liveOrder = null;
          if (live.length >= 64) {
              let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
              for (const unit of live) {
                  if (unit.x < minX) minX = unit.x;
                  if (unit.y < minY) minY = unit.y;
                  if (unit.x > maxX) maxX = unit.x;
                  if (unit.y > maxY) maxY = unit.y;
              }
              const density = live.length / (Math.max(1, maxX - minX + 1) * Math.max(1, maxY - minY + 1));
              if (density < 0.6) {
                  combatBuckets = new Map();
                  liveOrder = new WeakMap();
                  for (let index = 0; index < live.length; index++) {
                      const unit = live[index];
                      liveOrder.set(unit, index);
                      const key = Math.floor(unit.y / COMBAT_CELL_SIZE) * combatStride + Math.floor(unit.x / COMBAT_CELL_SIZE);
                      let bucket = combatBuckets.get(key);
                      if (!bucket)
                          combatBuckets.set(key, (bucket = []));
                      bucket.push(unit);
                  }
              }
          }
          const visitNearby = (point, range, visit) => {
              if (!combatBuckets) {
                  for (let index = 0; index < live.length; index++)
                      visit(live[index], index);
                  return;
              }
              const minX = Math.max(0, Math.floor((point.x - range) / COMBAT_CELL_SIZE));
              const maxX = Math.min(combatStride - 1, Math.floor((point.x + range) / COMBAT_CELL_SIZE));
              const minY = Math.max(0, Math.floor((point.y - range) / COMBAT_CELL_SIZE));
              const maxY = Math.min(combatStride - 1, Math.floor((point.y + range) / COMBAT_CELL_SIZE));
              for (let by = minY; by <= maxY; by++)
                  for (let bx = minX; bx <= maxX; bx++) {
                      const bucket = combatBuckets.get(by * combatStride + bx);
                      if (bucket)
                          for (const unit of bucket)
                              visit(unit, liveOrder.get(unit));
                  }
          };
          const countNearby = (point, range) => {
              if (!combatBuckets)
                  return live.length;
              const minX = Math.max(0, Math.floor((point.x - range) / COMBAT_CELL_SIZE));
              const maxX = Math.min(combatStride - 1, Math.floor((point.x + range) / COMBAT_CELL_SIZE));
              const minY = Math.max(0, Math.floor((point.y - range) / COMBAT_CELL_SIZE));
              const maxY = Math.min(combatStride - 1, Math.floor((point.y + range) / COMBAT_CELL_SIZE));
              let count = 0;
              for (let by = minY; by <= maxY; by++)
                  for (let bx = minX; bx <= maxX; bx++)
                      count += combatBuckets.get(by * combatStride + bx)?.length || 0;
              return count;
          };
          for (const building of s.buildings) {
              if (building.type === 'stairs') {
                  const list = stairsByTeam.get(building.team) || [];
                  list.push(building);
                  stairsByTeam.set(building.team, list);
              }
          }
          for (const team of Object.keys(s.factions)) {
              keepByTeam.set(team, s.buildings.find((b) => b.type === 'keep' && (0, economy_js_1.hostile)(s, team, b.team)) || null);
          }
          const hostileUnitsByTeam = new Map();
          const hostileUnits = (team) => {
              let foes = hostileUnitsByTeam.get(team);
              if (!foes) {
                  foes = live.filter((unit) => (0, economy_js_1.hostile)(s, team, unit.team));
                  hostileUnitsByTeam.set(team, foes);
              }
              return foes;
          };
          for (const b of s.buildings) {
              if (b.hp <= 0)
                  continue;
              if (b.type === 'pitchtrap') {
                  const center = (0, combat_js_1.center)(b);
                  let triggerOrder = Infinity;
                  visitNearby(center, 1.5, (unit, order) => {
                      if (order < triggerOrder && unit.hp > 0 && !unit.garrisonId &&
                          (0, economy_js_1.hostile)(s, b.team, unit.team) &&
                          (0, combat_js_1.distance)(center, unit) < 1.5)
                          triggerOrder = order;
                  });
                  if (triggerOrder !== Infinity) {
                      const affected = [];
                      visitNearby(center, 2.4, (unit, order) => {
                          if (unit.hp > 0 && !unit.garrisonId &&
                              (0, economy_js_1.hostile)(s, b.team, unit.team) &&
                              (0, combat_js_1.distance)(center, unit) < 2.4)
                              affected.push({ unit, order });
                      });
                      affected.sort((a, b) => a.order - b.order);
                      for (const entry of affected)
                          (0, combat_js_1.hit)(s, center, entry.unit, 90, { range: 1 });
                      (0, fire_js_1.igniteNearby)(s, b, 1.5);
                      b.hp = 0;
                      (0, map_js_1.invalidate)(s);
                  }
                  continue;
              }
              if (b.type !== 'tower')
                  continue;
              b.shot -= dt;
              const towerCenter = (0, combat_js_1.center)(b), towerRange = catalog_js_1.TYPES.tower.range || 7;
              let t = null, towerTargetOrder = Infinity;
              visitNearby(towerCenter, towerRange, (unit, order) => {
                  if (order < towerTargetOrder && unit.hp > 0 &&
                      (0, economy_js_1.hostile)(s, b.team, unit.team) &&
                      (0, combat_js_1.distance)(towerCenter, unit) <= towerRange &&
                      (0, line_of_fire_js_1.clearShot)(s, b, unit)) {
                      t = unit;
                      towerTargetOrder = order;
                  }
              });
              if (t && b.shot <= 0) {
                  (0, combat_js_1.hit)(s, (0, combat_js_1.center)(b), t, catalog_js_1.TYPES.tower.damage || 8, { range: 7 });
                  b.shot = 1.3;
              }
          }
          let pathContext = null;
          const getPathContext = () => {
              if (!pathContext) {
                  pathContext = (0, pathfinding_js_1.createContext)(s);
                  movementIndex.setPathContext(pathContext);
              }
              return pathContext;
          };
          const attack = (u, target, definition) => {
              (0, combat_js_1.shoot)(s, u, target, definition);
              if (pathContext && catalog_js_1.TROOPS[target.type])
                  pathContext.syncUnit(target);
          };
          for (const u of live) {
              try {
                  if (u.hp <= 0)
                  continue;
              const d = catalog_js_1.TROOPS[u.type];
              u.attack -= dt;
              u.repath -= dt;
              let range = d.range;
              if (u.garrisonId) {
                  const tower = buildingById.get(u.garrisonId);
                  if (!tower) {
                      u.garrisonId = null;
                      continue;
                  }
                  const p = (0, combat_js_1.center)(tower);
                  u.x = p.x;
                  u.y = p.y;
                  range +=
                      3 +
                          ((stairsByTeam.get(u.team) || []).some((b) => (0, combat_js_1.distance)((0, combat_js_1.center)(b), p) < 3)
                              ? 1
                              : 0);
              }
              const candidateTarget = u.targetId ? entityById.get(u.targetId) : null;
              const explicit = candidateTarget && candidateTarget.hp > 0 && (0, economy_js_1.hostile)(s, u.team, candidateTarget.team)
                  ? candidateTarget
                  : null;
              if (u.targetId && !explicit) {
                  u.targetId = null;
                  u.goal = null;
                  u.path = [];
              }
              const nearbyLimit = u.stance === 'aggressive' ? 9 : d.range + 2;
              const obstruction = explicit ? (0, line_of_fire_js_1.fireBlocker)(s, u, explicit) : undefined;
              const breach = obstruction &&
                  (0, economy_js_1.hostile)(s, u.team, obstruction.team) &&
                  (0, combat_js_1.targetDistance)(u, obstruction) <= range &&
                  (!d.minRange || (0, combat_js_1.targetDistance)(u, obstruction) >= d.minRange) &&
                  (0, line_of_fire_js_1.clearShot)(s, u, obstruction)
                  ? obstruction
                  : null;
              let bestFoe = null;
              let bestFoeDistance = Infinity;
              let bestFoeOrder = Infinity;
              let nearby = null;
              let nearbyDistance = nearbyLimit;
              let nearbyOrder = Infinity;
              const searchRange = Math.max(nearbyLimit, range);
              const localPopulation = countNearby(u, searchRange);
              if (localPopulation >= live.length * 0.6) {
                  const foes = hostileUnits(u.team);
                  for (const foe of foes) {
                      if (foe === u || foe.hp <= 0)
                          continue;
                      const foeDistance = (0, combat_js_1.distance)(u, foe);
                      if (foeDistance < nearbyDistance) {
                          nearby = foe;
                          nearbyDistance = foeDistance;
                      }
                      if (foeDistance > range || foeDistance >= bestFoeDistance ||
                          (d.minRange && foeDistance < d.minRange) || !(0, line_of_fire_js_1.clearShot)(s, u, foe))
                          continue;
                      bestFoe = foe;
                      bestFoeDistance = foeDistance;
                  }
              }
              else {
                  visitNearby(u, searchRange, (foe, order) => {
                      if (foe === u || foe.hp <= 0 || !(0, economy_js_1.hostile)(s, u.team, foe.team))
                          return;
                      const foeDistance = (0, combat_js_1.distance)(u, foe);
                      if (foeDistance < nearbyDistance || foeDistance === nearbyDistance && order < nearbyOrder) {
                          nearby = foe;
                          nearbyDistance = foeDistance;
                          nearbyOrder = order;
                      }
                      if (foeDistance > range || (foeDistance === bestFoeDistance && order >= bestFoeOrder) ||
                          (d.minRange && foeDistance < d.minRange) || !(0, line_of_fire_js_1.clearShot)(s, u, foe))
                          return;
                      if (foeDistance < bestFoeDistance || foeDistance === bestFoeDistance && order < bestFoeOrder) {
                          bestFoe = foe;
                          bestFoeDistance = foeDistance;
                          bestFoeOrder = order;
                      }
                  });
              }
              const explicitDistance = explicit ? (0, combat_js_1.targetDistance)(u, explicit) : Infinity;
              const target = explicit && explicitDistance <= range &&
                  (0, line_of_fire_js_1.clearShot)(s, u, explicit) &&
                  (!d.minRange || explicitDistance >= d.minRange)
                  ? explicit
                  : breach || bestFoe;
              if (target && (!d.minRange || (0, combat_js_1.targetDistance)(u, target) >= d.minRange)) {
                  if (u.attack <= 0)
                      attack(u, target, { ...d, range });
                  continue;
              }
              // A route that failed all reroute attempts stays stopped until a new command arrives.
              if (u.pathBlocked)
                  continue;
              if (u.garrisonId || (u.stance === 'hold' && !u.goal && !explicit))
                  continue;
              let destination = explicit ? (0, combat_js_1.center)(explicit) : u.goal;
              if (nearby && u.stance !== 'hold' && (!destination || u.attackMove))
                  destination = nearby;
              if (!destination &&
                  u.team === 'enemy' &&
                  (0, raids_js_1.modeKind)(s) !== 'skirmish' &&
                  s.mode !== 'multiplayer') {
                  const keep = keepByTeam.get(u.team);
                  if (keep && keep.hp > 0)
                      destination = (0, combat_js_1.center)(keep);
              }
              if (!destination)
                  continue;
              if (explicit &&
                  (0, combat_js_1.isBuilding)(explicit) &&
                  (0, combat_js_1.targetDistance)(u, explicit) <= range &&
                  (0, line_of_fire_js_1.clearShot)(s, u, explicit)) {
                  if ((!d.minRange || (0, combat_js_1.targetDistance)(u, explicit) >= d.minRange) && u.attack <= 0)
                      attack(u, explicit, d);
                  continue;
              }
              if (u.repath <= 0) {
                  u.path = (0, pathfinding_js_1.pathfind)(s, u, destination, u.team, (0, spatial_js_1.unitRadius)(u), getPathContext());
                  u.repath = 2.2 + (u.id % 7) * 0.07;
              }
              if (u.path.length > 1 &&
                  (0, combat_js_1.distance)(u, u.path[0]) < 0.35 &&
                  movementIndex.sweepClear(s, u, u.path[1]))
                  u.path.shift();
              const p = u.path[0];
              if (!p) {
                  if (!explicit && u.goal && (0, combat_js_1.distance)(u, destination) < 0.32) {
                      u.goal = null;
                      u.attackMove = false;
                      noteUnitProgress(u);
                  }
                  else {
                      noteUnitStall(u, dt, s);
                  }
                  continue;
              }
              const blocking = (0, map_js_1.buildingAt)(s, Math.floor(p.x), Math.floor(p.y));
              if (blocking && !(0, map_js_1.passable)(s, Math.floor(p.x), Math.floor(p.y), u.team)) {
                  if ((0, economy_js_1.hostile)(s, u.team, blocking.team)) {
                      if ((0, combat_js_1.targetDistance)(u, blocking) <= range && (0, line_of_fire_js_1.clearShot)(s, u, blocking)) {
                          if ((!d.minRange || (0, combat_js_1.targetDistance)(u, blocking) >= d.minRange) && u.attack <= 0)
                              attack(u, blocking, d);
                          continue;
                      }
                  }
                  else {
                      u.path = [];
                      noteUnitStall(u, dt, s);
                      continue;
                  }
              }
              const distanceBefore = (0, combat_js_1.distance)(u, p);
              const reachedWaypoint = (0, movement_js_1.moveUnit)(s, movementIndex, u, p, d.speed * dt);
              const distanceAfter = (0, combat_js_1.distance)(u, p);
              if (reachedWaypoint) {
                  u.path.shift();
                  if (!u.path.length && !explicit) {
                      if ((0, combat_js_1.distance)(u, destination) < 0.32) {
                          u.goal = null;
                          u.attackMove = false;
                          noteUnitProgress(u);
                      }
                      else {
                          // A* may return the nearest reachable point when the requested tile is cut off.
                          // Reaching that partial endpoint is not the same as completing the order.
                          noteUnitStall(u, dt, s);
                      }
                  }
              }
                  if (!reachedWaypoint && distanceBefore - distanceAfter > 0.0025)
                      noteUnitProgress(u);
                  else if (!reachedWaypoint)
                      noteUnitStall(u, dt, s);
              }
              finally {
                  if (pathContext)
                      pathContext.syncUnit(u);
              }
          }
          let effectWrite = 0;
          for (let effectRead = 0; effectRead < s.effects.length; effectRead++) {
              const effect = s.effects[effectRead];
              effect.life -= dt;
              if (effect.life > 0)
                  s.effects[effectWrite++] = effect;
          }
          s.effects.length = effectWrite;
          updateVictory(s);
          let unitWrite = 0;
          for (let unitRead = 0; unitRead < s.units.length; unitRead++) {
              const unit = s.units[unitRead];
              if (unit.hp > 0)
                  s.units[unitWrite++] = unit;
          }
          s.units.length = unitWrite;
          let buildingWrite = 0;
          for (let buildingRead = 0; buildingRead < s.buildings.length; buildingRead++) {
              const building = s.buildings[buildingRead];
              if (building.hp > 0)
                  s.buildings[buildingWrite++] = building;
          }
          s.buildings.length = buildingWrite;
      }
      
    },
    "js/game/save.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.serialize = serialize;
      exports.deserialize = deserialize;
      exports.deserializeSnapshot = deserializeSnapshot;
      const fire_js_1 = require("./fire.js");
      const map_definition_js_1 = require("./map-definition.js");
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const economy_js_1 = require("./economy.js");
      const map_js_1 = require("./map.js");
      const pathfinding_js_1 = require("./pathfinding.js");
      const spatial_js_1 = require("./spatial.js");
      const action_schema_js_1 = require("./action-schema.js");
      function serialize(s, { includeMap = true } = {}) {
          return JSON.stringify({
              version: 3,
              map: includeMap ? s.map : undefined,
              time: s.time,
              mode: s.mode,
              difficulty: s.difficulty,
              scenario: s.scenario,
              multiplayerMode: s.multiplayerMode,
              status: s.status,
              winner: s.winner,
              factions: Object.fromEntries(Object.entries(s.factions).map(([team, f]) => [
                  team,
                  {
                      name: f.name,
                      resources: Object.fromEntries(catalog_js_1.RESOURCE_KEYS.map((k) => [k, f.resources[k]])),
                      civilians: f.civilians,
                      popularity: f.popularity,
                      tax: f.tax,
                      rations: f.rations,
                      defeated: f.defeated,
                      growth: f.growth,
                      aiTimer: f.aiTimer,
                      attackTimer: f.attackTimer,
                      aiStep: f.aiStep,
                      faith: f.faith,
                      aleBonus: f.aleBonus,
                  },
              ])),
              buildings: s.buildings
                  .filter((b) => b.hp > 0)
                  .map((b) => ({
                  id: b.id,
                  type: b.type,
                  team: b.team,
                  x: b.x,
                  y: b.y,
                  hp: b.hp,
                  shot: b.shot,
                  open: b.open,
                  active: b.active,
                  ...(b.paused === true ? { paused: true } : {}),
                  lastHit: b.lastHit,
                  fire: b.fire ? { ...b.fire } : undefined,
                  rallyPoint: b.rallyPoint ? { ...b.rallyPoint } : undefined,
              })),
              units: s.units
                  .filter((u) => u.hp > 0)
                  .map((u) => ({
                  id: u.id,
                  type: u.type,
                  team: u.team,
                  x: u.x,
                  y: u.y,
                  hp: u.hp,
                  attack: u.attack,
                  repath: u.repath,
                  goal: u.goal ? { x: u.goal.x, y: u.goal.y } : null,
                  stance: u.stance,
                  garrisonId: u.garrisonId,
                  attackMove: u.attackMove,
                  path: [],
                  targetId: [...s.units, ...s.buildings].some((e) => e.id === u.targetId && e.hp > 0)
                      ? u.targetId
                      : null,
              })),
              nextId: s.nextId,
              wave: s.wave,
              nextWave: s.nextWave,
              kills: s.kills,
              tutorial: s.tutorial,
              invasionActive: s.invasionActive,
              events: s.events.slice(-10),
          });
      }
      function invalid(message = 'This save is not valid.') {
          throw Error(message);
      }
      function record(value, message) {
          if (!(0, utils_js_1.isRecord)(value))
              invalid(message);
          return value;
      }
      function number(value, message, min = -Infinity, max = Infinity, integer = false) {
          if (!(0, utils_js_1.finite)(value) || value < min || value > max || (integer && !Number.isSafeInteger(value)))
              invalid(message);
          return value;
      }
      function choice(value, values, message = 'This save is not valid.') {
          if (typeof value !== 'string' || !values.includes(value))
              invalid(message);
          return value;
      }
      const counter = (value) => (0, utils_js_1.finite)(value) && Number.isSafeInteger(value) && value >= 0 ? Math.min(value, 1000000) : 0;
      const bounded = (value, min, max, fallback) => (0, utils_js_1.finite)(value) ? (0, utils_js_1.clamp)(value, min, max) : fallback;
      function deserialize(raw, { rebuildPaths = true } = {}) {
          let parsed;
          try {
              parsed = JSON.parse(raw);
          }
          catch {
              invalid('This save could not be read.');
          }
          return hydrateState(parsed, rebuildPaths);
      }
      function deserializeSnapshot(value, map) {
          const data = record(value, 'Invalid network state.');
          if (data.version !== 3)
              invalid('Invalid network state version.');
          return hydrateState({ ...data, map: (0, map_definition_js_1.parseMap)(map) }, false);
      }
      function hydrateState(parsed, rebuildPaths) {
          const data = record(parsed, 'This save is not valid.');
          if (data.version !== 3)
              invalid('Unsupported save format. Only version 3 saves with a 128, 256, or 512 square map are supported. Start a new realm.');
          const mode = choice(data.mode, [
              'skirmish',
              'survival',
              'sandbox',
              'campaign',
              'multiplayer',
          ]), difficulty = choice(data.difficulty, ['easy', 'normal', 'hard']), multiplayerMode = choice(data.multiplayerMode, ['coop', 'versus']), status = choice(data.status, ['playing', 'victory', 'defeat']), scenario = number(data.scenario, 'Invalid saved scenario.', 0, catalog_js_1.SCENARIOS.length - 1, true);
          const time = number(data.time, 'Invalid saved time.', 0), nextId = number(data.nextId, 'Invalid saved identifier.', 1, Number.MAX_SAFE_INTEGER, true), wave = number(data.wave, 'Invalid saved wave.', 0, 10000, true), nextWave = number(data.nextWave, 'Invalid saved wave time.');
          if (!Array.isArray(data.buildings) ||
              !Array.isArray(data.units) ||
              data.buildings.length > catalog_js_1.MAX_BUILDINGS ||
              data.units.length > catalog_js_1.MAX_UNITS)
              invalid();
          const factionData = record(data.factions, 'Invalid saved factions.');
          const parsedFactions = {};
          for (const [team, value] of Object.entries(factionData)) {
              if (!(0, action_schema_js_1.isTeam)(team))
                  invalid('Invalid saved faction.');
              const f = record(value, 'Invalid saved faction.'), r = record(f.resources, 'Invalid saved resources.');
              const resources = (0, utils_js_1.emptyResources)();
              for (const key of catalog_js_1.RESOURCE_KEYS)
                  resources[key] = number(r[key], 'Invalid saved resources.', 0, 999999);
              if (typeof f.defeated !== 'boolean')
                  invalid('Invalid saved faction.');
              parsedFactions[team] = {
                  name: typeof f.name === 'string' ? f.name.slice(0, 80) : team,
                  resources,
                  civilians: number(f.civilians, 'Invalid saved faction.', 0, 160, true),
                  popularity: number(f.popularity, 'Invalid saved faction.', 0, 100),
                  tax: number(f.tax, 'Invalid saved faction.', -3, 3, true),
                  rations: number(f.rations, 'Invalid saved faction.', 0, 3, true),
                  defeated: f.defeated,
                  growth: bounded(f.growth, 0, 20, 0),
                  aiTimer: bounded(f.aiTimer, 0, 10, 5),
                  attackTimer: bounded(f.attackTimer, 0, 200, 70),
                  aiStep: (0, utils_js_1.finite)(f.aiStep) && Number.isInteger(f.aiStep) ? (0, utils_js_1.clamp)(f.aiStep, 0, 100000) : 0,
                  faith: bounded(f.faith, 0, 6, 0),
                  aleBonus: bounded(f.aleBonus, 0, 8, 0),
              };
          }
          if (!parsedFactions.player)
              invalid('The saved player faction is missing.');
          const factions = { ...parsedFactions, player: parsedFactions.player };
          if ((mode !== 'multiplayer' || multiplayerMode === 'coop') && !factions.enemy)
              invalid('The saved opposing faction is missing.');
          if (mode === 'multiplayer' && !factions.player2)
              invalid('The saved second lord is missing.');
          const tutorial = (0, utils_js_1.isRecord)(data.tutorial) ? data.tutorial : {};
          const s = (0, economy_js_1.aliases)({
              version: 3,
              map: (0, map_definition_js_1.parseMap)(data.map),
              time,
              mode,
              difficulty,
              scenario,
              multiplayerMode,
              status,
              winner: (0, action_schema_js_1.isTeam)(data.winner) ? data.winner : null,
              factions,
              buildings: [],
              units: [],
              effects: [],
              events: [],
              nextId,
              mapRevision: 0,
              wave,
              nextWave,
              kills: (0, utils_js_1.finite)(data.kills) && Number.isInteger(data.kills) ? Math.max(0, data.kills) : 0,
              tutorial: {
                  built: counter(tutorial.built),
                  recruited: counter(tutorial.recruited),
                  firstRepelled: !!tutorial.firstRepelled,
              },
              invasionActive: !!data.invasionActive,
          });
          const SIZE = s.map.width;
          const ids = new Set(), occupied = new Set();
          function entity(value) {
              const e = record(value, 'Invalid saved entity.');
              if (!(0, utils_js_1.finite)(e.x) || !(0, utils_js_1.finite)(e.y) || e.x >= SIZE - 1 || e.y >= SIZE - 1)
                  invalid('Invalid saved entity.');
              const id = number(e.id, 'Invalid saved entity.', 1, nextId - 1, true);
              if (ids.has(id) || !(0, action_schema_js_1.isTeam)(e.team) || !Object.hasOwn(factions, e.team))
                  invalid('Invalid saved entity.');
              ids.add(id);
              return {
                  data: e,
                  id,
                  team: e.team,
                  x: number(e.x, 'Invalid saved entity.', 1),
                  y: number(e.y, 'Invalid saved entity.', 1),
                  hp: number(e.hp, 'Invalid saved entity.', Number.MIN_VALUE),
              };
          }
          for (const value of data.buildings) {
              const e = entity(value), b = e.data;
              if (!(0, action_schema_js_1.isBuildingType)(b.type) ||
                  !Number.isInteger(e.x) ||
                  !Number.isInteger(e.y) ||
                  e.x + catalog_js_1.TYPES[b.type].size > SIZE - 1 ||
                  e.y + catalog_js_1.TYPES[b.type].size > SIZE - 1 ||
                  (Object.hasOwn(b, 'paused') && typeof b.paused !== 'boolean') ||
                  e.hp > catalog_js_1.TYPES[b.type].hp)
                  invalid('Invalid saved building.');
              const building = {
                  id: e.id,
                  type: b.type,
                  team: e.team,
                  x: e.x,
                  y: e.y,
                  hp: e.hp,
                  lastHit: (0, utils_js_1.finite)(b.lastHit) ? (0, utils_js_1.clamp)(b.lastHit, 0, time) : undefined,
                  open: b.type === 'gate' && !!b.open,
                  shot: bounded(b.shot, 0, 5, 0),
                  active: b.paused === true ? 0 : bounded(b.active, 0, 1, 1),
                  ...(b.paused === true ? { paused: true } : {}),
              };
              if (Object.hasOwn(b, 'fire')) {
                  const fire = record(b.fire, 'Invalid saved fire.');
                  if (!(0, fire_js_1.isFlammable)(building.type) ||
                      Object.keys(fire).some((key) => !['remaining', 'spread'].includes(key)))
                      invalid('Invalid saved fire.');
                  building.fire = {
                      remaining: number(fire.remaining, 'Invalid saved fire.', Number.MIN_VALUE, fire_js_1.FIRE_DURATION),
                      spread: number(fire.spread, 'Invalid saved fire.', Number.MIN_VALUE, fire_js_1.FIRE_SPREAD_INTERVAL),
                  };
                  building.active = 0;
              }
              if (Object.hasOwn(b, 'rallyPoint')) {
                  const point = record(b.rallyPoint, 'Invalid saved rally point.');
                  if (Object.keys(point).some((key) => !['x', 'y'].includes(key)) ||
                      !['barracks', 'mercenary', 'siege'].includes(building.type))
                      invalid('Invalid saved rally point.');
                  building.rallyPoint = {
                      x: number(point.x, 'Invalid saved rally point.', 1, SIZE - 1),
                      y: number(point.y, 'Invalid saved rally point.', 1, SIZE - 1),
                  };
                  if (building.rallyPoint.x >= SIZE - 1 || building.rallyPoint.y >= SIZE - 1)
                      invalid('Invalid saved rally point.');
              }
              for (const p of (0, map_js_1.cells)(building)) {
                  const key = p.y * SIZE + p.x;
                  if (occupied.has(key) || (0, map_js_1.terrain)(p.x, p.y, s.map) === 'water')
                      invalid('Saved buildings overlap or occupy water.');
                  occupied.add(key);
              }
              s.buildings.push(building);
          }
          const pending = data.units.map((value) => entity(value));
          for (const e of pending) {
              const u = e.data;
              if (!(0, action_schema_js_1.isTroopType)(u.type) || e.hp > catalog_js_1.TROOPS[u.type].hp || e.x >= SIZE - 1 || e.y >= SIZE - 1)
                  invalid('Invalid saved soldier.');
              let goal = null;
              if (u.goal) {
                  const g = record(u.goal, 'Invalid saved troop destination.');
                  goal = {
                      x: number(g.x, 'Invalid saved troop destination.', 1),
                      y: number(g.y, 'Invalid saved troop destination.', 1),
                  };
                  if (goal.x >= SIZE - 1 || goal.y >= SIZE - 1)
                      invalid('Invalid saved troop destination.');
              }
              let targetId = null;
              if (u.targetId != null) {
                  targetId = number(u.targetId, 'Invalid saved attack target.', 1, Number.MAX_SAFE_INTEGER, true);
                  if (!ids.has(targetId))
                      invalid('Invalid saved attack target.');
              }
              let garrisonId = null;
              if (u.garrisonId != null) {
                  garrisonId = number(u.garrisonId, 'Invalid saved garrison.', 1, Number.MAX_SAFE_INTEGER, true);
                  if (!catalog_js_1.TROOPS[u.type].canGarrison ||
                      !s.buildings.some((b) => b.id === garrisonId && b.team === e.team && catalog_js_1.TYPES[b.type].garrison))
                      invalid('Invalid saved garrison.');
              }
              s.units.push({
                  id: e.id,
                  type: u.type,
                  team: e.team,
                  x: e.x,
                  y: e.y,
                  hp: e.hp,
                  attack: bounded(u.attack, 0, 5, 0),
                  repath: 0,
                  path: [],
                  goal,
                  targetId,
                  garrisonId,
                  stance: (0, action_schema_js_1.isStance)(u.stance) ? u.stance : 'defensive',
                  attackMove: !!u.attackMove,
              });
          }
          for (const b of s.buildings)
              if (catalog_js_1.TYPES[b.type].garrison &&
                  s.units.filter((u) => u.garrisonId === b.id).length > (catalog_js_1.TYPES[b.type].garrison || 0))
                  invalid('Saved tower is over capacity.');
          const kind = mode === 'campaign' ? catalog_js_1.SCENARIOS[scenario].kind : mode;
          for (const [team, f] of Object.entries(factions))
              if (status === 'playing' &&
                  !f.defeated &&
                  (team !== 'enemy' || kind === 'skirmish' || mode === 'multiplayer') &&
                  !s.buildings.some((b) => b.team === team && b.type === 'keep'))
                  invalid('The saved keep is missing.');
          if (Array.isArray(data.effects))
              for (const value of data.effects.slice(0, 140)) {
                  if (!(0, utils_js_1.isRecord)(value))
                      continue;
                  const e = value;
                  if (!(0, utils_js_1.finite)(e.x) ||
                      !(0, utils_js_1.finite)(e.y) ||
                      !(0, utils_js_1.finite)(e.life) ||
                      !(0, utils_js_1.finite)(e.max) ||
                      e.x < 0 ||
                      e.y < 0 ||
                      e.x >= SIZE ||
                      e.y >= SIZE ||
                      e.life <= 0 ||
                      e.life > 1 ||
                      e.max <= 0 ||
                      e.max > 1 ||
                      (e.tx !== undefined && (!(0, utils_js_1.finite)(e.tx) || e.tx < 0 || e.tx >= SIZE)) ||
                      (e.ty !== undefined && (!(0, utils_js_1.finite)(e.ty) || e.ty < 0 || e.ty >= SIZE)) ||
                      (e.type !== 'arrow' && e.type !== 'hit'))
                      continue;
                  s.effects.push({
                      x: e.x,
                      y: e.y,
                      tx: e.tx,
                      ty: e.ty,
                      life: e.life,
                      max: e.max,
                      type: e.type,
                  });
              }
          if (Array.isArray(data.events))
              for (const value of data.events.slice(-10)) {
                  if ((0, utils_js_1.isRecord)(value) &&
                      (0, utils_js_1.finite)(value.time) &&
                      value.time >= 0 &&
                      value.time <= time &&
                      typeof value.text === 'string')
                      s.events.push({ time: value.time, text: value.text.slice(0, 200) });
              }
          if (rebuildPaths)
              (0, spatial_js_1.resolveUnitOverlaps)(s);
          if (rebuildPaths)
              for (const u of s.units)
                  if (u.goal && !u.garrisonId)
                      u.path = (0, pathfinding_js_1.pathfind)(s, u, u.goal, u.team);
          return s;
      }
      
    },
    "js/game/factory.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.createGame = createGame;
      const map_definition_js_1 = require("./map-definition.js");
      const catalog_js_1 = require("./catalog.js");
      const utils_js_1 = require("./utils.js");
      const economy_js_1 = require("./economy.js");
      const entities_js_1 = require("./entities.js");
      function isPresetMap(map) {
          return map_definition_js_1.BUILTIN_MAPS.some((preset) => map.width === preset.width &&
              map.terrain.every((row, i) => row === preset.terrain[i]) &&
              ['player', 'player2', 'enemy'].every((team) => map.spawns[team].x === preset.spawns[team].x &&
                  map.spawns[team].y === preset.spawns[team].y));
      }
      function starter(s, team, x, y) {
          (0, entities_js_1.addBuilding)(s, 'keep', x, y, team);
          for (const [type, dx, dy] of [
              ['house', -3, 1],
              ['house', 4, 1],
              ['barracks', -3, -3],
              ['market', 4, -3],
              ['stockpile', 1, 4],
              ['granary', -3, 4],
          ])
              (0, entities_js_1.addBuilding)(s, type, x + dx, y + dy, team);
          if (isPresetMap(s.map)) {
              (0, entities_js_1.addBuilding)(s, 'lumber', x - 11, y - 9, team);
              (0, entities_js_1.addBuilding)(s, 'quarry', x + 8, y + 8, team);
              (0, entities_js_1.addBuilding)(s, 'farm', x - 8, y - 10, team);
          }
          for (const [type, dx, dy] of [
              ['archer', 0, 3],
              ['archer', 2, 3],
              ['spearman', -1, 0],
              ['swordsman', 3, 0],
          ])
              (0, entities_js_1.addUnit)(s, type, team, x + dx + 0.5, y + dy + 0.5);
      }
      function createGame(options = {}) {
          const mode = options.mode &&
              ['skirmish', 'survival', 'sandbox', 'campaign', 'multiplayer'].includes(options.mode)
              ? options.mode
              : 'skirmish', difficulty = options.difficulty && ['easy', 'normal', 'hard'].includes(options.difficulty)
              ? options.difficulty
              : 'normal', scenario = (0, utils_js_1.finite)(options.scenario) && Number.isInteger(options.scenario)
              ? (0, utils_js_1.clamp)(options.scenario, 0, 2)
              : 0;
          const map = options.map ? (0, map_definition_js_1.parseMap)(options.map) : map_definition_js_1.SMALL_MAP;
          if (options.map) {
              const issues = (0, map_definition_js_1.validateMap)(map);
              if (issues.errors.length)
                  throw Error(issues.errors.join(' '));
          }
          const s = (0, economy_js_1.aliases)({
              version: 3,
              map,
              time: 0,
              mode,
              difficulty,
              scenario,
              multiplayerMode: options.multiplayerMode === 'versus' ? 'versus' : 'coop',
              status: 'playing',
              winner: null,
              factions: { player: (0, economy_js_1.makeFaction)('player', difficulty) },
              buildings: [],
              units: [],
              effects: [],
              events: [],
              nextId: 1,
              mapRevision: 0,
              wave: 0,
              nextWave: 100,
              kills: 0,
              tutorial: { built: 0, recruited: 0, firstRepelled: false },
              invasionActive: false,
          });
          starter(s, 'player', map.spawns.player.x, map.spawns.player.y);
          const kind = mode === 'campaign' ? catalog_js_1.SCENARIOS[scenario].kind : mode;
          if (mode === 'multiplayer') {
              s.factions.player2 = (0, economy_js_1.makeFaction)('player2', difficulty);
              starter(s, 'player2', map.spawns.player2.x, map.spawns.player2.y);
          }
          if (kind === 'skirmish' || (mode === 'multiplayer' && s.multiplayerMode === 'coop')) {
              s.factions.enemy = (0, economy_js_1.makeFaction)('enemy', difficulty);
              starter(s, 'enemy', map.spawns.enemy.x, map.spawns.enemy.y);
              if (isPresetMap(map))
                  for (const [type, x, y] of [
                      ['tower', -3, 7],
                      ['wall', 0, 7],
                      ['wall', 1, 7],
                  ])
                      (0, entities_js_1.addBuilding)(s, type, x + map.spawns.enemy.x, y + map.spawns.enemy.y, 'enemy');
          }
          else if (kind === 'survival' || mode === 'sandbox')
              s.factions.enemy = (0, economy_js_1.makeFaction)('enemy', difficulty);
          if (mode === 'skirmish') {
              const f = s.factions.enemy;
              f.name = catalog_js_1.OPPONENTS[scenario].name;
              if (scenario === 1) {
                  f.attackTimer = 60;
                  if (isPresetMap(map))
                      (0, entities_js_1.addBuilding)(s, 'mercenary', map.spawns.enemy.x + 4, map.spawns.enemy.y + 4, 'enemy');
              }
              if (scenario === 2) {
                  if (isPresetMap(map))
                      for (const [x, y] of [
                          [4, 4],
                          [-5, 1],
                      ])
                          (0, entities_js_1.addBuilding)(s, 'tower', x + map.spawns.enemy.x, y + map.spawns.enemy.y, 'enemy');
                  f.attackTimer = 140;
              }
          }
          if (mode === 'campaign' && scenario === 2) {
              s.resources.wood = 180;
              s.resources.stone = 140;
              s.resources.gold = 220;
              s.nextWave = 75;
          }
          s.events.push({
              time: 0,
              text: mode === 'sandbox'
                  ? 'Peaceful sandbox: build freely; use Call invasion when ready.'
                  : mode === 'campaign'
                      ? catalog_js_1.SCENARIOS[scenario].description
                      : 'Build an economy, equip your troops and defend your lord.',
          });
          return s;
      }
      
    },
    "js/game/index.js": function (module, exports, require) {
      "use strict";
      var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          var desc = Object.getOwnPropertyDescriptor(m, k);
          if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
            desc = { enumerable: true, get: function() { return m[k]; } };
          }
          Object.defineProperty(o, k2, desc);
      }) : (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          o[k2] = m[k];
      }));
      var __exportStar = (this && this.__exportStar) || function(m, exports) {
          for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
      };
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.launchWave = void 0;
      __exportStar(require("./types.js"), exports);
      __exportStar(require("./catalog.js"), exports);
      __exportStar(require("./map.js"), exports);
      __exportStar(require("./economy.js"), exports);
      __exportStar(require("./construction.js"), exports);
      __exportStar(require("./pathfinding.js"), exports);
      __exportStar(require("./commands.js"), exports);
      __exportStar(require("./simulation.js"), exports);
      __exportStar(require("./save.js"), exports);
      __exportStar(require("./factory.js"), exports);
      var raids_js_1 = require("./raids.js");
      Object.defineProperty(exports, "launchWave", { enumerable: true, get: function () { return raids_js_1.launchWave; } });
      __exportStar(require("./actions.js"), exports);
      __exportStar(require("./map-definition.js"), exports);
      
    },
    "js/client/qa.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.attachQa = attachQa;
      const index_js_1 = require("../game/index.js");
      function attachQa(app) {
          const snapshot = () => (0, index_js_1.deserialize)((0, index_js_1.serialize)(app.state), { rebuildPaths: false });
          window.__game = Object.freeze({
              snapshot,
              start: app.begin,
              restart: () => app.begin(),
              step: async (seconds) => {
                  if (!app.online) {
                      if (app.simWorkerActive) {
                          await app.workerStep(seconds);
                      }
                      else {
                          const bounded = Math.min(Math.max(Number(seconds) || 0, 0), 120);
                          for (let t = 0; t < bounded; t += 0.05)
                              (0, index_js_1.update)(app.state, Math.min(0.05, bounded - t));
                          app.refresh();
                      }
                  }
                  return snapshot();
              },
              place: (type, x, y) => app.act({ type: 'place', building: type, x, y }),
              recruit: (type) => app.act({ type: 'recruit', unit: type }),
              command: (ids, x, y, targetId) => app.act({ type: 'command', ids, x, y, targetId }),
              action: app.act,
              save: () => (app.online ? null : (0, index_js_1.serialize)(app.state)),
              load: app.load,
              team: () => app.team,
              worker: () => ({ active: app.simWorkerActive, ready: app.simWorkerReady }),
              network: () => ({
                  online: app.online,
                  room: app.room ? { code: app.room.code, status: app.room.status, team: app.room.team } : null,
              }),
          });
      }
      
    },
    "js/client/render/clock.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.visualTime = visualTime;
      const anchors = new WeakMap();
      function visualTime(state, now = performance.now()) {
          if (state.status !== 'playing')
              return state.time;
          let anchor = anchors.get(state);
          if (!anchor || anchor.simulationTime !== state.time) {
              anchor = { simulationTime: state.time, wallTime: now };
              anchors.set(state, anchor);
          }
          return state.time + Math.max(0, Math.min(0.2, (now - anchor.wallTime) / 1000));
      }
      
    },
    "js/client/render/building-fire.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.drawBuildingFire = drawBuildingFire;
      const index_js_1 = require("../../game/index.js");
      const clock_js_1 = require("./clock.js");
      const fireHeight = {
          tower: 72,
          keep: 56,
          stockpile: 10,
          farm: 5,
          wheatfarm: 4,
          hopsfarm: 8,
          garden: 4,
          quarry: 8,
          gallows: 8,
      };
      let smoke;
      const fireGlowSprites = new Map();
      function fireGlowSprite() {
          let sprite = fireGlowSprites.get('amber');
          if (sprite)
              return sprite;
          const canvas = document.createElement('canvas');
          canvas.width = canvas.height = 192;
          const c = canvas.getContext('2d');
          if (!c)
              return null;
          const gradient = c.createRadialGradient(96, 96, 2, 96, 96, 94);
          gradient.addColorStop(0, 'rgba(255,218,139,0.42)');
          gradient.addColorStop(0.22, 'rgba(255,157,72,0.28)');
          gradient.addColorStop(0.56, 'rgba(226,95,34,0.12)');
          gradient.addColorStop(1, 'rgba(226,95,34,0)');
          c.fillStyle = gradient;
          c.fillRect(0, 0, 192, 192);
          sprite = canvas;
          fireGlowSprites.set('amber', sprite);
          return sprite;
      }
      function smokeSprite() {
          if (smoke)
              return smoke;
          smoke = document.createElement('canvas');
          smoke.width = smoke.height = 64;
          const c = smoke.getContext('2d');
          const gradient = c.createRadialGradient(29, 28, 3, 32, 32, 31);
          gradient.addColorStop(0, '#514a40b0');
          gradient.addColorStop(0.5, '#68605279');
          gradient.addColorStop(1, '#71685900');
          c.fillStyle = gradient;
          c.fillRect(0, 0, 64, 64);
          return smoke;
      }
      function tongue(c, w, h, sway, fill) {
          c.beginPath();
          c.moveTo(-w, 0);
          c.bezierCurveTo(-w * 1.4, -h * 0.38, sway - w * 0.3, -h * 0.55, sway, -h);
          c.bezierCurveTo(sway + w * 0.3, -h * 0.55, w * 1.5, -h * 0.3, w, 0);
          c.quadraticCurveTo(0, h * 0.2, -w, 0);
          c.fillStyle = fill;
          c.fill();
      }
      function drawBuildingFire(r, b, s) {
          const z = r.camera.zoom, n = index_js_1.TYPES[b.type].size, c = r.ctx, t = (0, clock_js_1.visualTime)(s);
          const count = r.lowGraphics ? 2 : z < 0.55 ? 3 : 6;
          const height = fireHeight[b.type] ?? 28;
          if (r.superGraphics) {
              const glow = fireGlowSprite();
              if (glow) {
                  const center = r.project(b.x + n * 0.5, b.y + n * 0.5, height * 0.42);
                  const glowSize = (115 + Math.min(42, n * 8)) * z;
                  c.save();
                  c.globalCompositeOperation = 'screen';
                  c.globalAlpha = 0.72;
                  c.drawImage(glow, center.x - glowSize, center.y - glowSize, glowSize * 2, glowSize * 2);
                  c.restore();
              }
          }
          for (let i = 0; i < count; i++) {
              const u = 0.23 + (i % 3) * 0.27, v = 0.25 + Math.floor(i / 3) * 0.48;
              const roof = r.roofPlane;
              const x = roof.valid ? roof.x + roof.w * u : b.x + n * u;
              const y = roof.valid ? roof.y + roof.d * v : b.y + n * v;
              const surfaceHeight = roof.valid
                  ? roof.base + roof.rise * (1 - Math.abs(v - 0.5) * 2)
                  : b.type === 'market'
                      ? 38 - v * 16
                      : height;
              const q = r.project(x, y, surfaceHeight + 1);
              const phase = t * 5.5 + b.id * 0.7 + i * 2.3;
              const flicker = Math.sin(phase), sway = Math.sin(phase * 0.73) * 5;
              if (z > 0.55) {
                  const half = 0.1;
                  const slope = roof.valid
                      ? ((v < 0.5 ? 1 : -1) * roof.rise * 2) / roof.d
                      : b.type === 'market'
                          ? -8
                          : 0;
                  r.poly([
                      r.project(x - half, y - half, surfaceHeight - half * slope + 0.5),
                      r.project(x + half, y - half, surfaceHeight - half * slope + 0.5),
                      r.project(x + half, y + half, surfaceHeight + half * slope + 0.5),
                      r.project(x - half, y + half, surfaceHeight + half * slope + 0.5),
                  ], '#54301d55');
              }
              c.save();
              c.translate(q.x, q.y);
              c.scale(z, z);
              tongue(c, 9, 27 + flicker * 6, sway, '#a83e2470');
              tongue(c, 6.8, 23 + flicker * 6, sway, '#e77b30dc');
              tongue(c, 4.3, 16 + flicker * 4, sway * 0.5, '#ffd071f0');
              tongue(c, 2, 8 + flicker * 2, -sway * 0.2, '#fff0b5');
              c.restore();
              for (let j = 0; j < (r.lowGraphics ? 0 : z < 0.55 ? 1 : 3); j++) {
                  const age = (((t * 0.32 + i * 0.173 + j / 3) % 1) + 1) % 1;
                  const size = (19 + age * 29) * z;
                  c.save();
                  c.globalAlpha = Math.sin(age * Math.PI) * 0.66;
                  c.drawImage(smokeSprite(), q.x + (age * 18 + Math.sin(i + age * 5) * 5) * z - size / 2, q.y - (22 + age * 65) * z - size / 2, size, size);
                  c.restore();
              }
              if (z > 0.55) {
                  const age = (t * 0.7 + i * 0.37) % 1;
                  c.save();
                  c.globalAlpha = 1 - age;
                  r.ellipse(q.x + (Math.sin(i + age * 6) * 8 + age * 9) * z, q.y - (12 + age * 53) * z, 0.9, 1.8, '#ffe09b');
                  c.restore();
              }
          }
      }
      
    },
    "js/client/render/architecture.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.archedDoor = archedDoor;
      exports.windowOpening = windowOpening;
      exports.arrowLoop = arrowLoop;
      exports.castBuildingShadow = castBuildingShadow;
      const archSpring = (height, width) => Math.max(0, height - width * 11);
      function facade(r, x, y, u, z, side) {
          return side === 'front' ? r.project(x + u, y, z) : r.project(x, y + u, z);
      }
      function archPath(r, x, y, z, width, height, side) {
          const spring = archSpring(height, width), points = [
              facade(r, x, y, -width / 2, z, side),
              facade(r, x, y, width / 2, z, side),
              facade(r, x, y, width / 2, z + spring, side),
          ];
          for (let i = 0; i <= 8; i++) {
              const a = (i * Math.PI) / 8;
              points.push(facade(r, x, y, (Math.cos(a) * width) / 2, z + spring + Math.sin(a) * (height - spring), side));
          }
          points.push(facade(r, x, y, -width / 2, z, side));
          return points;
      }
      function archedDoor(r, x, y, z, width, height, closed = true, side = 'front') {
          r.poly(archPath(r, x, y, z - 0.5, width + 0.17, height + 3.5, side), '#e8d4ad', '#59472f');
          const opening = archPath(r, x, y, z, width, height, side);
          r.poly(opening, '#1c1712');
          if (closed) {
              r.poly(archPath(r, x, y, z + 0.5, width * 0.91, height - 1, side), '#7c431f');
              if (r.camera.zoom > 0.48) {
                  const c = r.ctx;
                  c.save();
                  c.beginPath();
                  opening.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
                  c.closePath();
                  c.clip();
                  for (let u = -width / 2 + 0.09; u < width / 2; u += 0.115)
                      r.line(facade(r, x, y, u, z, side), facade(r, x, y, u, z + height, side), '#bd8a47', 0.55);
                  for (const level of [height * 0.22, height * 0.59]) {
                      r.line(facade(r, x, y, -width * 0.46, z + level, side), facade(r, x, y, width * 0.46, z + level, side), '#191611', 2);
                      for (const u of [-width * 0.29, width * 0.29]) {
                          const p = facade(r, x, y, u, z + level, side);
                          r.ellipse(p.x, p.y, 0.65, 0.65, '#d2c49f');
                      }
                  }
                  r.line(facade(r, x, y, 0, z, side), facade(r, x, y, 0, z + height, side), '#332a1e', 0.8);
                  c.restore();
              }
          }
          if (r.camera.zoom > 0.55) {
              const spring = archSpring(height, width);
              for (let i = 0; i <= 6; i++) {
                  const a = (i * Math.PI) / 6;
                  r.line(facade(r, x, y, Math.cos(a) * width * 0.51, z + spring + Math.sin(a) * (height - spring), side), facade(r, x, y, Math.cos(a) * (width * 0.51 + 0.08), z + spring + Math.sin(a) * (height - spring + 3), side), '#6b5438', 0.65);
              }
          }
      }
      function windowOpening(r, x, y, z, side = 'front', shutters = false) {
          archedDoor(r, x, y, z, 0.22, 9, false, side);
          if (shutters) {
              r.line(facade(r, x, y, -0.16, z + 1, side), facade(r, x, y, -0.16, z + 8, side), '#87542b', 2);
              r.line(facade(r, x, y, 0.16, z + 1, side), facade(r, x, y, 0.16, z + 8, side), '#9d713b', 2);
          }
          r.line(facade(r, x, y, -0.17, z, side), facade(r, x, y, 0.17, z, side), '#f0dcae', 1.7);
      }
      function arrowLoop(r, x, y, z, side = 'front') {
          r.line(facade(r, x, y, 0, z - 5, side), facade(r, x, y, 0, z + 5, side), '#493a2a', 2.5);
          r.line(facade(r, x, y, 0, z - 4, side), facade(r, x, y, 0, z + 4, side), '#1a1713', 1);
          r.line(facade(r, x, y, -0.05, z - 1, side), facade(r, x, y, 0.05, z - 1, side), '#241d14', 1);
      }
      const buildingShadowPaths = new Map();
      function buildingShadowPath(size, height) {
          const key = `${size}:${height}`;
          let path = buildingShadowPaths.get(key);
          if (path || typeof Path2D === 'undefined')
              return path;
          path = new Path2D();
          const dx = height * 0.52, dy = height * 0.23;
          path.moveTo(0, 0);
          path.lineTo(size * 32, size * 16);
          path.lineTo(size * 32 + dx, size * 16 + dy);
          path.lineTo(dx, size * 32 + dy);
          path.lineTo(-size * 32 + dx, size * 16 + dy);
          path.lineTo(-size * 32, size * 16);
          path.closePath();
          buildingShadowPaths.set(key, path);
          return path;
      }
      const softBuildingShadows = new Map();
      function softBuildingShadow(size, height) {
          const key = `${size}:${height}`;
          let entry = softBuildingShadows.get(key);
          if (entry)
              return entry;
          const scale = 1.5, pad = 14, dx = height * 0.52, dy = height * 0.23;
          const minX = -size * 32, maxX = size * 32 + dx, minY = 0, maxY = size * 32 + dy;
          const width = Math.ceil((maxX - minX + pad * 2) * scale), heightPx = Math.ceil((maxY - minY + pad * 2) * scale);
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = heightPx;
          const context = canvas.getContext('2d');
          if (!context)
              return null;
          context.scale(scale, scale);
          context.translate(-minX + pad, -minY + pad);
          const path = buildingShadowPath(size, height);
          context.shadowColor = 'rgba(20, 14, 8, 0.52)';
          context.shadowBlur = 9;
          context.fillStyle = '#1e170fd0';
          context.fill(path);
          context.shadowColor = 'transparent';
          context.shadowBlur = 0;
          context.fill(path);
          entry = { canvas, scale, minX, minY, pad };
          softBuildingShadows.set(key, entry);
          if (softBuildingShadows.size > 64)
              softBuildingShadows.delete(softBuildingShadows.keys().next().value);
          return entry;
      }
      function castBuildingShadow(r, x, y, size, height) {
          const c = r.ctx, z = r.camera.zoom, path = buildingShadowPath(size, height);
          if (path) {
              const origin = r.project(x, y);
              if (r.superGraphics) {
                  const shadow = softBuildingShadow(size, height);
                  if (shadow) {
                      c.drawImage(shadow.canvas,
                          origin.x + (shadow.minX - shadow.pad) * z,
                          origin.y - shadow.pad * z,
                          (shadow.canvas.width / shadow.scale) * z,
                          (shadow.canvas.height / shadow.scale) * z);
                      return;
                  }
              }
              c.save();
              c.translate(origin.x, origin.y);
              c.scale(z, z);
              c.fillStyle = '#1e170fd0';
              c.fill(path);
              c.restore();
              return;
          }
          const corners = [
              r.project(x, y),
              r.project(x + size, y),
              r.project(x + size, y + size),
              r.project(x, y + size),
          ], dx = height * 0.52 * z, dy = height * 0.23 * z;
          r.poly([
              corners[0],
              corners[1],
              { x: corners[1].x + dx, y: corners[1].y + dy },
              { x: corners[2].x + dx, y: corners[2].y + dy },
              { x: corners[3].x + dx, y: corners[3].y + dy },
              corners[3],
          ], '#1e170fd0');
      }
      
    },
    "js/client/render/props.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.barrel = barrel;
      exports.crate = crate;
      exports.sack = sack;
      exports.pot = pot;
      exports.logPile = logPile;
      exports.cart = cart;
      function barrel(r, x, y, height = 10) {
          const p = r.project(x, y), z = r.camera.zoom, w = 4.5;
          const c = r.ctx;
          if (r.shadowsEnabled)
              r.ellipse(p.x + 2 * z, p.y + 1 * z, 6, 2.4, '#1e170fc4');
          r.poly([
              { x: p.x - w * z, y: p.y - height * z },
              { x: p.x + w * z, y: p.y - height * z },
              { x: p.x + (w + 1) * z, y: p.y - height * 0.45 * z },
              { x: p.x + w * z, y: p.y },
              { x: p.x - w * z, y: p.y },
              { x: p.x - (w + 1) * z, y: p.y - height * 0.45 * z },
          ], '#9c7343');
          r.ellipse(p.x, p.y - height * z, w, 2, '#c29b61');
          if (z > 0.55) {
              for (const dx of [-2.5, 0, 2.5])
                  r.line({ x: p.x + dx * z, y: p.y - height * z }, { x: p.x + dx * z, y: p.y }, '#674b2f', 0.65);
              for (const h of [height * 0.22, height * 0.75]) {
                  c.beginPath();
                  c.ellipse(p.x, p.y - h * z, (w + 0.3) * z, 1.8 * z, 0, 0, Math.PI);
                  c.strokeStyle = '#484537';
                  c.lineWidth = 1.2 * z;
                  c.stroke();
              }
          }
      }
      function crate(r, x, y, w = 0.36, h = 9) {
          r.prism(x, y, w, w, h, '#c59f63', '#a57b44', '#775934');
          const p = (a, b, z) => r.project(a, b, z);
          r.line(p(x, y + w, 0), p(x + w, y + w, h), '#685031', 1);
          r.line(p(x + w, y + w, 0), p(x, y + w, h), '#d4b27a', 1.1);
          r.line(p(x + w, y, 0), p(x + w, y + w, h), '#a18752', 0.8);
      }
      function sack(r, x, y) {
          const p = r.project(x, y), z = r.camera.zoom;
          r.ellipse(p.x, p.y - 3 * z, 4.4, 5, '#c7b383');
          r.ellipse(p.x - 1 * z, p.y - 4 * z, 2, 3, '#dec99c');
          r.line({ x: p.x - 1.5 * z, y: p.y - 7 * z }, { x: p.x + 2 * z, y: p.y - 8 * z }, '#74633e', 1);
      }
      function pot(r, x, y) {
          const p = r.project(x, y), z = r.camera.zoom;
          r.ellipse(p.x, p.y - 4 * z, 4.5, 6, '#a56d44');
          r.ellipse(p.x - 1 * z, p.y - 5 * z, 2.5, 4, '#bd8653');
          r.ellipse(p.x, p.y - 9 * z, 2.7, 1.8, '#6c4b33');
          r.ellipse(p.x, p.y - 10 * z, 2.6, 1, '#cd9a65');
      }
      function logPile(r, x, y) {
          const z = r.camera.zoom;
          for (let row = 0; row < 2; row++)
              for (let i = 0; i < 3 - row; i++) {
                  const a = r.project(x + row * 0.1 + i * 0.2, y, 3 + row * 6), b = r.project(x + row * 0.1 + i * 0.2, y + 0.65, 3 + row * 6);
                  r.line(a, b, '#755431', 5);
                  r.line({ x: a.x - 1 * z, y: a.y - 1 * z }, { x: b.x - 1 * z, y: b.y - 1 * z }, '#b18b4e', 1.2);
                  r.ellipse(b.x, b.y, 2.7, 2.4, '#d3b276');
                  r.ellipse(b.x, b.y, 1, 1, '#8c653c');
              }
      }
      function cart(r, x, y) {
          r.prism(x, y, 0.65, 0.5, 7, '#bc965e', '#8b683f', '#624c33', 4);
          for (const u of [0, 0.64]) {
              const p = r.project(x + u, y + 0.28, 3);
              r.ellipse(p.x, p.y, 5, 6, '#4e4432');
              r.ellipse(p.x, p.y, 3.5, 4.5, '#b3945d');
              r.line({ x: p.x - 3 * r.camera.zoom, y: p.y }, { x: p.x + 3 * r.camera.zoom, y: p.y }, '#6e5635', 1);
          }
          r.line(r.project(x + 0.12, y + 0.5, 6), r.project(x + 0.12, y + 0.94, 5), '#9c7946', 2);
          r.line(r.project(x + 0.53, y + 0.5, 6), r.project(x + 0.53, y + 0.94, 5), '#9c7946', 2);
      }
      
    },
    "js/client/render/materials.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.tint = tint;
      exports.materialFace = materialFace;
      exports.isMasonry = isMasonry;
      const panels = new Map();
      const noise = (x, y) => {
          const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
          return n - Math.floor(n);
      };
      function tint(color, toward, amount) {
          if (!/^#[\da-f]{6}$/i.test(color) || !/^#[\da-f]{6}$/i.test(toward))
              return color;
          const channels = [1, 3, 5].map((index) => Math.round(parseInt(color.slice(index, index + 2), 16) * (1 - amount) +
              parseInt(toward.slice(index, index + 2), 16) * amount));
          return '#' + channels.map((value) => value.toString(16).padStart(2, '0')).join('');
      }
      function panel(kind, width, height, color, seed, superGraphics = false, lowGraphics = false) {
          const w = Math.max(2, Math.ceil(width)), h = Math.max(2, Math.ceil(height));
          const variant = ((seed % 3) + 3) % 3;
          const key = `${kind}:${w}:${h}:${color}:${variant}:${superGraphics ? 'super' : lowGraphics ? 'low' : 'base'}`;
          const existing = panels.get(key);
          if (existing) {
              panels.delete(key);
              panels.set(key, existing);
              return existing;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const c = canvas.getContext('2d');
          if (!c)
              return canvas;
          c.fillStyle = color;
          c.fillRect(0, 0, w, h);
          if (lowGraphics) {
              const shade = c.createLinearGradient(0, 0, 0, h);
              shade.addColorStop(0, 'rgba(255,244,218,0.12)');
              shade.addColorStop(1, 'rgba(20,14,8,0.14)');
              c.fillStyle = shade;
              c.fillRect(0, 0, w, h);
              if (panels.size >= 384) panels.delete(panels.keys().next().value ?? '');
              panels.set(key, canvas);
              return canvas;
          }
          const course = kind === 'roof' ? 5 : 7, block = kind === 'roof' ? 8 : 13;
          for (let row = 0; row < h / course; row++)
              for (let column = -1; column < w / block + 1; column++) {
                  const x = column * block + (row % 2) * block * 0.5, y = row * course, v = noise(column + variant, row + variant);
                  c.fillStyle = tint(color, v > 0.5 ? '#fff8e2' : '#342315', kind === 'roof' ? 0.15 + v * 0.25 : 0.14 + v * 0.23);
                  c.fillRect(x + 0.5, y + 0.5, block - 1, course - 1);
                  c.fillStyle = kind === 'roof' ? '#241a14a0' : '#fff2ce98';
                  c.fillRect(x + 1, y + 0.5, block - 2, 0.6);
                  c.fillStyle = kind === 'roof' ? '#130b07e8' : '#24170ec4';
                  c.fillRect(x, y + course - 0.8, block, 0.8);
                  c.fillRect(x, y + 0.5, 0.6, course - 1);
                  if (kind === 'limestone' && v > 0.66) {
                      c.fillStyle = '#49382246';
                      c.fillRect(x + block * 0.5, y + course * 0.7, 2.4, 0.6);
                  }
                  if (v > 0.83) {
                      c.fillStyle = kind === 'roof' ? '#ffe0a66d' : '#fff4dca0';
                      c.fillRect(x + 2, y + 2, 1.2, 0.7);
                  }
              }
          if (superGraphics) {
              const density = Math.max(8, Math.floor((w * h) / 900));
              for (let i = 0; i < density; i++) {
                  const nx = noise(seed * 7 + i, variant + 11), ny = noise(seed + i * 3, variant + 23);
                  const px = nx * w, py = ny * h, tone = noise(i + seed * 13, variant + 31);
                  c.fillStyle = tone > 0.55 ? '#fff2d13d' : '#1a120b38';
                  c.fillRect(px, py, 1 + tone * 1.4, 0.55 + tone * 0.55);
              }
              if (kind === 'limestone' || kind === 'roof') {
                  c.strokeStyle = kind === 'roof' ? '#fff0cc38' : '#30241645';
                  c.lineWidth = 0.55;
                  c.beginPath();
                  for (let row = 1; row < h / (kind === 'roof' ? 5 : 7); row += 3) {
                      const y = row * (kind === 'roof' ? 5 : 7) + 1.5;
                      const x = noise(seed + row, variant + 5) * Math.max(1, w - 16);
                      c.moveTo(x, y);
                      c.lineTo(x + 4 + noise(row, seed) * 8, y + 1 + noise(seed, row) * 2);
                  }
                  c.stroke();
              }
              const edge = c.createLinearGradient(0, 0, 0, h);
              edge.addColorStop(0, '#fff3d43d');
              edge.addColorStop(0.08, '#fff3d400');
              edge.addColorStop(0.92, '#21170a00');
              edge.addColorStop(1, '#21170a48');
              c.fillStyle = edge;
              c.fillRect(0, 0, w, h);
          }
          if (kind === 'limestone') {
              const shade = c.createLinearGradient(0, 0, 0, h);
              shade.addColorStop(0, '#21150fb0');
              shade.addColorStop(Math.min(0.28, 5 / h), '#241d1600');
              shade.addColorStop(0.72, '#241d1600');
              shade.addColorStop(1, '#21150fd0');
              c.fillStyle = shade;
              c.fillRect(0, 0, w, h);
          }
          if (panels.size >= 384)
              panels.delete(panels.keys().next().value ?? '');
          panels.set(key, canvas);
          return canvas;
      }
      function materialFace(r, topLeft, topRight, bottomLeft, width, height, color, kind, seed = 0) {
          if (width < 2 || height < 2)
              return;
          const image = panel(kind, width, height, color, seed, r.superGraphics === true, r.lowGraphics === true), c = r.ctx;
          c.save();
          c.transform((topRight.x - topLeft.x) / image.width, (topRight.y - topLeft.y) / image.width, (bottomLeft.x - topLeft.x) / image.height, (bottomLeft.y - topLeft.y) / image.height, topLeft.x, topLeft.y);
          c.drawImage(image, 0, 0);
          c.restore();
      }
      function isMasonry(color, w, d, h) {
          if (w < 0.3 || d < 0.3 || h < 14 || !/^#[\da-f]{6}$/i.test(color))
              return false;
          const red = parseInt(color.slice(1, 3), 16), green = parseInt(color.slice(3, 5), 16), blue = parseInt(color.slice(5, 7), 16);
          return red > 150 && green > 135 && blue > 90 && red - blue < 75;
      }
      
    },
    "js/client/render/drawing.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.DrawingSurface = exports.teamColor = void 0;
      const architecture_js_1 = require("./architecture.js");
      const materials_js_1 = require("./materials.js");
      const index_js_1 = require("../../game/index.js");
      const teamColor = (team) => ({ player: '#00aeb0', player2: '#477cff', enemy: '#ed382b' })[team];
      exports.teamColor = teamColor;
      const hash = (x, y) => {
          const a = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
          return a - Math.floor(a);
      };
      exports.hash = hash;
      class DrawingSurface {
          map = index_js_1.SMALL_MAP;
          mapIdentity = (0, index_js_1.encodeMap)(index_js_1.SMALL_MAP);
          mapIdentities = new WeakMap();
          canvas;
          ctx;
          camera;
          tiles;
          terrainChunks = new Map();
          terrainContours = null;
          visualPositions;
          width;
          height;
          hover;
          buildType;
          valid;
          selected;
          selection;
          activeTeamColor = '';
          shadowsEnabled = true;
          superGraphics = false;
          lowGraphics = false;
          roofPlane = { valid: false, x: 0, y: 0, w: 0, d: 0, rise: 0, base: 0 };
          constructor(canvas, willReadFrequently = false) {
              this.canvas = canvas;
              const context = canvas.getContext('2d', willReadFrequently ? { willReadFrequently: true } : undefined);
              if (!context)
                  throw new Error('Canvas 2D rendering is unavailable.');
              this.ctx = context;
              this.camera = { x: 16.5, y: 44.5, zoom: 0.83 };
              this.tiles = [];
              this.visualPositions = new Map();
              this.width = 0;
              this.height = 0;
              this.hover = null;
              this.buildType = null;
              this.valid = false;
              this.selected = new Set();
              this.selection = null;
          }
          setMap(map) {
              if (map === this.map)
                  return false;
              let identity = this.mapIdentities.get(map);
              if (!identity) {
                  identity = (0, index_js_1.encodeMap)(map);
                  this.mapIdentities.set(map, identity);
              }
              this.map = map;
              if (identity === this.mapIdentity)
                  return false;
              this.mapIdentity = identity;
              this.tiles = [];
              this.terrainChunks.clear();
              this.terrainContours = null;
              return true;
          }
          resize() {
              const dpr = Math.min(devicePixelRatio || 1, this.lowGraphics ? 1 : 2), r = this.canvas.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0)
                  return;
              const pixelWidth = Math.max(1, Math.round(r.width * dpr)), pixelHeight = Math.max(1, Math.round(r.height * dpr));
              if (this.width !== r.width ||
                  this.height !== r.height ||
                  this.canvas.width !== pixelWidth ||
                  this.canvas.height !== pixelHeight) {
                  this.width = r.width;
                  this.height = r.height;
                  this.canvas.width = pixelWidth;
                  this.canvas.height = pixelHeight;
                  this.ctx.setTransform(pixelWidth / r.width, 0, 0, pixelHeight / r.height, 0, 0);
              }
          }
          project(x, y, z = 0) {
              const c = this.camera;
              return {
                  x: this.width / 2 + (x - y - c.x + c.y) * 32 * c.zoom,
                  y: this.height / 2 + (x + y - c.x - c.y) * 16 * c.zoom - z * c.zoom,
              };
          }
          inverse(px, py) {
              const c = this.camera, a = (px - this.width / 2) / (32 * c.zoom), b = (py - this.height / 2) / (16 * c.zoom);
              return { x: (a + b) / 2 + c.x, y: (b - a) / 2 + c.y };
          }
          visibleWorldBounds(padding = 3) {
              this.resize();
              const corners = [this.inverse(-120, -150), this.inverse(this.width + 120, -150), this.inverse(this.width + 120, this.height + 180), this.inverse(-120, this.height + 180)];
              return {
                  minX: Math.max(0, Math.min(...corners.map((p) => p.x)) - padding),
                  minY: Math.max(0, Math.min(...corners.map((p) => p.y)) - padding),
                  maxX: Math.min(this.map.width, Math.max(...corners.map((p) => p.x)) + padding),
                  maxY: Math.min(this.map.height, Math.max(...corners.map((p) => p.y)) + padding),
              };
          }
          poly(points, fill, stroke) {
              const c = this.ctx;
              c.beginPath();
              points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
              c.closePath();
              c.fillStyle = fill;
              c.fill();
              if (stroke) {
                  c.strokeStyle = stroke;
                  c.lineWidth = 0.7 * this.camera.zoom;
                  c.stroke();
              }
          }
          ground(x, y, w, d, fill, stroke) {
              this.poly([
                  this.project(x, y),
                  this.project(x + w, y),
                  this.project(x + w, y + d),
                  this.project(x, y + d),
              ], fill, stroke);
          }
          prism(x, y, w, d, h, top = '#cbb687', left = '#b39563', right = '#8f754e', z = 0) {
              const stone = (0, materials_js_1.isMasonry)(top, w, d, h);
              if (stone) {
                  top = (0, materials_js_1.tint)(top, '#fff0cc', 0.40);
                  left = (0, materials_js_1.tint)(left, '#e8d09a', 0.24);
                  right = (0, materials_js_1.tint)(right, '#51432f', 0.22);
              }
              const p = (a, b, c) => this.project(a, b, c);
              this.poly([p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x, y + d, z + h)], left);
              this.poly([p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d, z + h), p(x + w, y, z + h)], right);
              if (stone && this.camera.zoom > 0.48) {
                  const seed = Math.floor(x * 3 + y * 5);
                  (0, materials_js_1.materialFace)(this, p(x, y + d, z + h), p(x + w, y + d, z + h), p(x, y + d, z), w * 32, h, left, 'limestone', seed);
                  (0, materials_js_1.materialFace)(this, p(x + w, y, z + h), p(x + w, y + d, z + h), p(x + w, y, z), d * 32, h, right, 'limestone', seed + 2);
              }
              if (stone && this.camera.zoom > 0.55) {
                  this.line(p(x + w, y + d, z + 1), p(x + w, y + d, z + h), '#fff0d7a0', 0.8);
                  this.line(p(x, y + d, z + 0.5), p(x + w, y + d, z + 0.5), '#382c2180', 1.2);
                  this.line(p(x + w, y, z + 0.5), p(x + w, y + d, z + 0.5), '#30271d78', 1.2);
              }
              this.poly([p(x, y, z + h), p(x + w, y, z + h), p(x + w, y + d, z + h), p(x, y + d, z + h)], top);
          }
          line(a, b, color, width = 1) {
              const c = this.ctx;
              c.beginPath();
              c.moveTo(a.x, a.y);
              c.lineTo(b.x, b.y);
              c.strokeStyle = color;
              c.lineWidth = width * this.camera.zoom;
              c.stroke();
          }
          ellipse(x, y, rx, ry, color) {
              const c = this.ctx;
              c.beginPath();
              c.ellipse(x, y, rx * this.camera.zoom, ry * this.camera.zoom, 0, 0, Math.PI * 2);
              c.fillStyle = color;
              c.fill();
          }
          roof(x, y, w, d, h, z, color = '#a55435') {
              const roof = this.roofPlane;
              roof.valid = true;
              roof.x = x;
              roof.y = y;
              roof.w = w;
              roof.d = d;
              roof.rise = h;
              roof.base = z;
              const p = (a, b, c) => this.project(a, b, c), light = (0, materials_js_1.tint)(color, '#f1b879', 0.43), shade = (0, materials_js_1.tint)(color, '#2d2118', 0.25);
              this.poly([p(x, y, z), p(x + w, y, z), p(x + w, y + d / 2, z + h), p(x, y + d / 2, z + h)], light);
              this.poly([p(x, y + d, z), p(x + w, y + d, z), p(x + w, y + d / 2, z + h), p(x, y + d / 2, z + h)], color);
              if (this.camera.zoom > 0.45) {
                  (0, materials_js_1.materialFace)(this, p(x, y + d / 2, z + h), p(x + w, y + d / 2, z + h), p(x, y, z), w * 32, h + d * 8, light, 'roof', 1);
                  (0, materials_js_1.materialFace)(this, p(x, y + d / 2, z + h), p(x + w, y + d / 2, z + h), p(x, y + d, z), w * 32, h + d * 8, color, 'roof', 2);
              }
              this.poly([p(x + w, y, z), p(x + w, y + d, z), p(x + w, y + d / 2, z + h)], shade);
              this.line(p(x, y + d, z), p(x + w, y + d, z), '#3f2d20', 2.5);
              this.line(p(x + w, y, z), p(x + w, y + d / 2, z + h), '#49311f', 2);
              this.line(p(x + w, y + d, z), p(x + w, y + d / 2, z + h), '#452d1e', 2);
              this.line(p(x, y + d / 2, z + h + 1), p(x + w, y + d / 2, z + h + 1), '#d99a4e', 3);
              this.line(p(x, y + d / 2, z + h + 2), p(x + w, y + d / 2, z + h + 2), '#ffe0a0', 0.8);
              if (this.camera.zoom > 0.7) {
                  for (let i = 0.2; i < w; i += 0.22)
                      this.line(p(x + i, y + d / 2, z + h), p(x + i, y + d / 2, z + h + 3), '#5a3824', 0.9);
                  this.line(p(x + w, y + d * 0.5, z + 2), p(x + w, y + d * 0.5, z + h - 3), '#35261b', 1.6);
              }
          }
          banner(x, y, z, time, color = this.activeTeamColor || '#1d8183') {
              const p = this.project(x, y, z), q = this.project(x, y, z + 27);
              this.line(p, q, '#50412c', 1.5);
              const wave = Math.sin(time * 3 + x) * 2 * this.camera.zoom;
              this.poly([
                  q,
                  { x: q.x + 17 * this.camera.zoom, y: q.y + 3 * this.camera.zoom + wave },
                  { x: q.x + 17 * this.camera.zoom, y: q.y + 14 * this.camera.zoom + wave },
                  { x: q.x, y: q.y + 11 * this.camera.zoom },
              ], color);
              this.line(q, { x: q.x + 17 * this.camera.zoom, y: q.y + 3 * this.camera.zoom + wave }, (0, materials_js_1.tint)(color, '#f1ddb0', 0.4), 0.8);
              this.line({ x: q.x + 7 * this.camera.zoom, y: q.y + 3 * this.camera.zoom }, { x: q.x + 7 * this.camera.zoom, y: q.y + 12 * this.camera.zoom }, '#eec574', 1.5);
          }
          tower(x, y, size = 1, h = 55, time = 0) {
              this.prism(x - 0.04, y - 0.04, size + 0.08, size + 0.08, 5, '#e7d2a3', '#ad8a5d', '#655039');
              this.prism(x, y, size, size, h, '#f0dba9', '#ac895d', '#6b5336');
              const belt = h * 0.34, p = (u, v, z) => this.project(u, v, z);
              this.poly([
                  p(x - 0.035, y + size + 0.035, belt),
                  p(x + size + 0.035, y + size + 0.035, belt),
                  p(x + size + 0.035, y + size + 0.035, belt + 3),
                  p(x - 0.035, y + size + 0.035, belt + 3),
              ], '#e2ce9f');
              this.poly([
                  p(x + size + 0.035, y - 0.035, belt),
                  p(x + size + 0.035, y + size + 0.035, belt),
                  p(x + size + 0.035, y + size + 0.035, belt + 3),
                  p(x + size + 0.035, y - 0.035, belt + 3),
              ], '#76583a');
              this.line(p(x - 0.035, y + size + 0.035, belt + 3), p(x + size + 0.035, y + size + 0.035, belt + 3), '#f5e5bd', 0.7);
              this.prism(x - 0.08, y - 0.08, size + 0.16, size + 0.16, 6, '#e7d2a6', '#a8895f', '#705235', h - 5);
              this.prism(x + 0.1, y + 0.1, size - 0.2, size - 0.2, 1, '#9b8a6a', '#9b8a6a', '#9b8a6a', h + 1);
              for (let i = 0; i < 3; i++) {
                  const a = (i * size) / 3;
                  this.prism(x + a, y - 0.05, size / 5, 0.16, 9, '#f0ddaa', '#ae8a5c', '#765638', h);
                  this.prism(x + a, y + size - 0.12, size / 5, 0.18, 9, '#f0ddaa', '#ae8a5c', '#765638', h);
                  this.prism(x + size - 0.12, y + a, 0.18, size / 5, 9, '#f0ddaa', '#ae8a5c', '#765638', h);
              }
              if (this.camera.zoom > 0.5) {
                  (0, architecture_js_1.arrowLoop)(this, x + size * 0.47, y + size + 0.005, h * 0.53);
                  (0, architecture_js_1.arrowLoop)(this, x + size + 0.005, y + size * 0.47, h * 0.57, 'right');
                  if (h > 65) {
                      (0, architecture_js_1.arrowLoop)(this, x + size * 0.47, y + size + 0.005, h * 0.26);
                      (0, architecture_js_1.arrowLoop)(this, x + size + 0.005, y + size * 0.47, h * 0.29, 'right');
                  }
              }
              this.line(this.project(x, y + size, h - 6), this.project(x + size, y + size, h - 6), '#776849', 1.8);
              this.line(this.project(x + size, y, h - 6), this.project(x + size, y + size, h - 6), '#5f5743', 1.8);
              if (time !== null)
                  this.banner(x + size * 0.5, y + size * 0.5, h + 8, time);
          }
          tree(x, y, time = 0) {
              const p = this.project(x + 0.5, y + 0.5), z = this.camera.zoom, h = 36 + hash(x, y) * 11, c = this.ctx, tip = { x: p.x - 3 * z, y: p.y - h * z };
              if (this.shadowsEnabled)
                  this.ellipse(p.x + 10 * z, p.y + 4 * z, 18, 5, '#1e170fa8');
              c.save();
              c.beginPath();
              c.moveTo(p.x, p.y);
              c.quadraticCurveTo(p.x + 3 * z, p.y - h * 0.55 * z, tip.x, tip.y);
              c.strokeStyle = '#49301a';
              c.lineWidth = 4 * z;
              c.stroke();
              c.beginPath();
              c.moveTo(p.x - 1 * z, p.y - 1 * z);
              c.quadraticCurveTo(p.x + 1 * z, p.y - h * 0.55 * z, tip.x - 1 * z, tip.y);
              c.strokeStyle = '#edbd70';
              c.lineWidth = 1.35 * z;
              c.stroke();
              if (z > 0.6)
                  for (let i = 6; i < h; i += 5)
                      this.line({ x: p.x - 1 * z, y: p.y - i * z }, { x: p.x + 2 * z, y: p.y - (i + 1) * z }, '#3d2a18', 0.8);
              for (let i = 0; i < 9; i++) {
                  const angle = (i * Math.PI * 2) / 9 + hash(x, y) * 0.5, length = i % 2 ? 21 : 26, sway = Math.sin(time * 0.8 + i + x) * 0.8;
                  const end = {
                      x: tip.x + (Math.cos(angle) * length + sway) * z,
                      y: tip.y + (Math.sin(angle) * length * 0.4 + 9) * z,
                  }, mid = {
                      x: tip.x + Math.cos(angle) * length * 0.5 * z,
                      y: tip.y + (Math.sin(angle) * length * 0.2 - 7) * z,
                  };
                  c.beginPath();
                  c.moveTo(tip.x, tip.y);
                  c.quadraticCurveTo(mid.x - 3 * z, mid.y - 2 * z, end.x, end.y);
                  c.quadraticCurveTo(mid.x + 4 * z, mid.y + 5 * z, tip.x, tip.y);
                  c.fillStyle = i % 3 === 0 ? '#c1e34a' : i % 2 ? '#2c7026' : '#0c2d1b';
                  c.fill();
                  c.beginPath();
                  c.moveTo(tip.x, tip.y);
                  c.quadraticCurveTo(mid.x, mid.y, end.x, end.y);
                  c.strokeStyle = '#f8f18a';
                  c.lineWidth = 0.6 * z;
                  c.stroke();
                  if (z > 0.65)
                      for (const t of [0.35, 0.56, 0.74]) {
                          const q = {
                              x: (1 - t) ** 2 * tip.x + 2 * (1 - t) * t * mid.x + t * t * end.x,
                              y: (1 - t) ** 2 * tip.y + 2 * (1 - t) * t * mid.y + t * t * end.y,
                          };
                          this.line(q, { x: q.x + Math.sin(angle) * 3 * z, y: q.y + 4 * z }, '#071f13', 0.95);
                      }
              }
              for (const dx of [-3, 2, 5])
                  this.ellipse(tip.x + dx * z, tip.y + 5 * z, 1.8, 3, '#c08035');
              c.restore();
          }
      }
      exports.DrawingSurface = DrawingSurface;
      
    },
    "js/client/render/troops/sprite.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.Sprite = void 0;
      class Sprite {
          c;
          detail;
          constructor(c, detail) {
              this.c = c;
              this.detail = detail;
          }
          line(ax, ay, bx, by, color, width = 1) {
              const c = this.c;
              c.beginPath();
              c.moveTo(ax, ay);
              c.lineTo(bx, by);
              c.strokeStyle = color;
              c.lineWidth = width;
              c.lineCap = 'round';
              c.lineJoin = 'round';
              c.stroke();
          }
          oval(x, y, rx, ry, fill, stroke) {
              const c = this.c;
              c.beginPath();
              c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
              c.fillStyle = fill;
              c.fill();
              if (stroke) {
                  c.strokeStyle = stroke;
                  c.lineWidth = 0.9;
                  c.stroke();
              }
          }
          shape(points, fill, stroke = '#302b28', width = 0.9) {
              const c = this.c;
              c.beginPath();
              points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
              c.closePath();
              c.fillStyle = fill;
              c.fill();
              if (stroke) {
                  c.strokeStyle = stroke;
                  c.lineWidth = width;
                  c.lineJoin = 'round';
                  c.stroke();
              }
          }
          limb(ax, ay, kx, ky, bx, by, color, width) {
              this.line(ax, ay, kx, ky, '#302c29', width + 1.4);
              this.line(kx, ky, bx, by, '#302c29', width + 1.4);
              this.line(ax, ay, kx, ky, color, width);
              this.line(kx, ky, bx, by, color, width);
          }
      }
      exports.Sprite = Sprite;
      
    },
    "js/client/render/troops/motion.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.motion = motion;
      exports.facing = facing;
      const index_js_1 = require("../../../game/index.js");
      const clock_js_1 = require("../clock.js");
      function motion(u, s) {
          const moving = s.status === 'playing' &&
              (u.path.length > 0 ||
                  (u.goal !== null && Math.hypot(u.goal.x - u.x, u.goal.y - u.y) > 0.6 && u.attack <= 0));
          const time = (0, clock_js_1.visualTime)(s);
          const attack = Math.max(0, u.attack - (time - s.time));
          const stride = moving ? Math.sin(time * 10.5 + u.id * 1.7) : 0;
          return {
              walk: moving ? time * 10.5 + u.id * 1.7 : 0,
              stride,
              strike: Math.max(0, Math.min(1, (attack / index_js_1.TROOPS[u.type].cooldown - 0.5) * 2)),
              breath: Math.sin(time * 2 + u.id) * 0.4,
          };
      }
      function facing(u, s) {
          const target = u.targetId
              ? s.units.find((e) => e.id === u.targetId) || s.buildings.find((e) => e.id === u.targetId)
              : null;
          const goal = target || u.goal || u.path[0];
          return goal && Math.abs(goal.x - u.x - goal.y + u.y) > 0.05
              ? Math.sign(goal.x - u.x - goal.y + u.y)
              : u.id % 3 === 0
                  ? -1
                  : 1;
      }
      
    },
    "js/client/render/troops/overlays.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.selection = selection;
      exports.health = health;
      const index_js_1 = require("../../../game/index.js");
      function selection(r, p, u, radius) {
          if (!r.selected.has(u.id))
              return;
          const c = r.ctx, z = r.camera.zoom;
          c.beginPath();
          c.ellipse(p.x, p.y + 2 * z, radius * z, radius * 0.43 * z, 0, 0, Math.PI * 2);
          c.strokeStyle = '#342c24';
          c.lineWidth = 3 * z;
          c.stroke();
          c.strokeStyle = '#ffe6a0';
          c.lineWidth = 1.5 * z;
          c.stroke();
      }
      function health(r, p, u, height) {
          const d = index_js_1.TROOPS[u.type];
          if (u.hp >= d.hp && !r.selected.has(u.id))
              return;
          const c = r.ctx, z = r.camera.zoom;
          c.fillStyle = '#272b29';
          c.fillRect(p.x - 10 * z, p.y - height * z, 20 * z, 4 * z);
          c.fillStyle = u.team === 'enemy' ? '#f09270' : '#a6d185';
          c.fillRect(p.x - 9 * z, p.y - (height - 1) * z, 18 * z * Math.max(0, Math.min(1, u.hp / d.hp)), 2 * z);
      }
      
    },
    "js/client/render/troops/mounted.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.horseSprite = horseSprite;
      exports.horse = horse;
      const sprite_js_1 = require("./sprite.js");
      function horseSprite(g, col, phase, armoredHorse = false) {
          const moving = phase !== 0, step = moving ? Math.sin(phase) * 3 : 0;
          for (const [hip, offset] of [
              [-8, 0],
              [7, Math.PI],
          ]) {
              const v = moving ? Math.sin(phase + offset) * 3 : 1;
              g.limb(hip, -9, hip + v, -3, hip - v * 0.7, 4, '#47301f', 2.7);
              g.line(hip - v * 0.7 - 1, 4, hip - v * 0.7 + 2, 4, '#171b1a', 2.2);
          }
          g.shape([
              [-11, -15],
              [-3, -20],
              [8, -19],
              [12, -12],
              [6, -6],
              [-8, -7],
          ], '#ac713d');
          g.oval(-7, -13, 6.5, 6, '#ac713d');
          g.oval(5, -13, 8, 6, '#bd884c');
          g.shape([
              [6, -15],
              [9, -26],
              [13, -28],
              [17, -19],
              [13, -11],
          ], '#c28c4e');
          g.oval(15, -26, 5.4, 3.8, '#d2a16a', '#342519');
          g.shape([
              [17, -27],
              [23, -25],
              [23, -22],
              [17, -21],
          ], '#bd874b');
          g.shape([
              [11, -28],
              [10, -33],
              [13, -30],
          ], '#4b301d');
          g.shape([
              [15, -29],
              [16, -33],
              [18, -28],
          ], '#b27b43');
          g.line(8, -24, 11, -29, '#2b2118', 3);
          g.line(7, -20, 9, -24, '#2d2117', 3);
          g.line(-12, -14, -17, -7 + step * 0.4, '#2b2118', 3.7);
          g.line(-17, -7 + step * 0.4, -18, -3 + step * 0.4, '#2b2118', 2);
          g.shape([
              [-8, -19],
              [5, -20],
              [8, -10],
              [-7, -9],
          ], col);
          g.line(-6, -17, 4, -18, '#e3c17a', 1.1);
          g.shape([
              [-5, -20],
              [3, -21],
              [5, -17],
              [-4, -15],
          ], '#44301d');
          g.line(3, -16, 2, -6, '#302217', 1.1);
          if (armoredHorse) {
              g.shape([
                  [6, -19],
                  [10, -23],
                  [15, -21],
                  [12, -12],
                  [7, -10],
              ], '#cedbd2');
              g.line(10, -21, 11, -13, '#edf0dd', 1);
              g.shape([
                  [-11, -16],
                  [-7, -18],
                  [-5, -10],
                  [-9, -8],
              ], '#adc5b9');
          }
          for (const [hip, offset] of [
              [-9, Math.PI],
              [7, 0],
          ]) {
              const v = moving ? Math.sin(phase + offset) * 3 : -0.7;
              g.limb(hip, -9, hip + v, -3, hip - v, 4, '#bd8d50', 3);
              g.line(hip - v - 1, 4, hip - v + 2, 4, '#181d19', 2.2);
          }
          if (g.detail) {
              g.line(17, -26, 18, -22, '#302419', 1);
              g.line(18, -24, 8, -17, '#302319', 0.8);
              g.oval(15, -26, 0.65, 0.65, '#282c29');
              g.line(-5, -13, 1, -13, '#e1c684', 0.8);
          }
      }
      function horse(r, p, col, walk) {
          const c = r.ctx, z = r.camera.zoom;
          if (r.shadowsEnabled)
              r.ellipse(p.x + 4 * z, p.y + 3 * z, 17, 5, '#1e170fc4');
          c.save();
          c.translate(p.x, p.y);
          c.scale(z, z);
          horseSprite(new sprite_js_1.Sprite(c, z > 0.7), col, walk);
          c.restore();
      }
      
    },
    "js/client/render/troops/style.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.skin = exports.armored = exports.arabian = void 0;
      const arabian = (type) => [
          'slinger',
          'arabianarcher',
          'horse_archer',
          'assassin',
          'arabianswordsman',
          'firethrower',
          'slave',
      ].includes(type);
      exports.arabian = arabian;
      const armored = (type) => ['swordsman', 'knight', 'pikeman', 'crossbowman', 'brute'].includes(type);
      exports.armored = armored;
      const skin = (id) => ['#e3b98e', '#b9784d', '#965a3b', '#ebc59f'][id % 4];
      exports.skin = skin;
      
    },
    "js/client/render/troops/weapons.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.weapon = weapon;
      const style_js_1 = require("./style.js");
      function shield(g, x, y, col, round) {
          if (round) {
              g.oval(x, y, 4.6, 5.2, col, '#382e27');
              g.oval(x - 0.5, y - 0.3, 3.5, 4.1, col, '#e3be74');
              g.oval(x, y, 1.1, 1.3, '#c7bda4');
          }
          else {
              g.shape([
                  [x - 4, y - 5],
                  [x + 4, y - 5],
                  [x + 3.3, y + 2],
                  [x, y + 6],
                  [x - 3.3, y + 2],
              ], col);
              g.line(x - 2.8, y - 3.8, x + 2.8, y - 3.8, '#e8c57d', 1);
              g.line(x, y - 3.5, x, y + 3.5, '#e5d7a8', 1.1);
          }
      }
      function weapon(g, u, strike, col, time) {
          const type = u.type, handX = 6 + strike * 3, handY = -14 - strike * 3;
          if (['archer', 'arabianarcher', 'horse_archer'].includes(type)) {
              const c = g.c, x = handX + 3, y = -16;
              c.beginPath();
              c.moveTo(x, -25);
              c.quadraticCurveTo(x + 7 + strike * 2, y, x, -7);
              c.strokeStyle = '#322e26';
              c.lineWidth = 2.8;
              c.stroke();
              c.strokeStyle = '#c49a57';
              c.lineWidth = 1.4;
              c.stroke();
              g.line(x, -25, x - strike * 3, y, '#e7d9b1', 0.7);
              g.line(x - strike * 3, y, x, -7, '#e7d9b1', 0.7);
              g.line(x - 5, y, x + 10, y - 1, '#ddd3ad', 0.9);
              g.shape([
                  [x + 11, y - 1],
                  [x + 8, y - 2.5],
                  [x + 8, y + 0.5],
              ], '#d7ded0', '', 0);
              g.limb(-4, -18, 0, -16, x - strike * 3, y, (0, style_js_1.skin)(u.id), 2);
              if (g.detail) {
                  g.shape([
                      [-7, -22],
                      [-4, -22],
                      [-4, -10],
                      [-7, -11],
                  ], '#775239');
                  for (let i = 0; i < 3; i++)
                      g.line(-7 + i, -22, -9 + i, -27, '#dfd1a0', 0.7);
              }
          }
          else if (type === 'crossbowman') {
              g.line(1, -13, 15 + strike * 2, -19, '#302e27', 4);
              g.line(1, -13, 15 + strike * 2, -19, '#a07c48', 2.3);
              g.line(7, -24, 13, -12, '#a3b4b4', 2);
              g.line(7, -24, 6, -17, '#e7d8a7', 0.7);
              g.line(13, -12, 6, -17, '#e7d8a7', 0.7);
              g.line(8, -17, 19, -22, '#e1e1cc', 1);
              g.limb(-4, -18, 0, -13, 7, -15, (0, style_js_1.skin)(u.id), 2.3);
          }
          else if (type === 'slinger') {
              const angle = time * 10 + u.id, spin = u.targetId !== null ? 1 : 0.2;
              g.limb(5, -18, 8, -22, 10, -26, (0, style_js_1.skin)(u.id), 2);
              g.line(10, -26, 10 + Math.cos(angle) * 8 * spin, -28 + Math.sin(angle) * 4 * spin, '#baa47b', 0.8);
              g.oval(10 + Math.cos(angle) * 8 * spin, -28 + Math.sin(angle) * 4 * spin, 1.5, 1.2, '#8c816a');
              g.oval(-5, -9, 3.5, 4, '#9e7749', '#56442e');
          }
          else if (type === 'firethrower') {
              g.oval(handX + 1, handY + 3, 3.6, 5, '#b17d45', '#4c372b');
              g.line(handX - 1, handY - 1, handX + 3, handY - 1, '#e0b97a', 1.2);
              g.shape([
                  [handX, handY - 3],
                  [handX - 1, handY - 6],
                  [handX + 2, handY - 10],
                  [handX + 3, handY - 6],
                  [handX + 5, handY - 4],
              ], '#e69a39', '', 0);
              g.oval(handX + 2, handY - 5, 1.3, 2, '#ffe6a0');
          }
          else if (type === 'spearman' || type === 'pikeman') {
              const top = type === 'pikeman' ? -43 : -36, thrust = strike * 11;
              g.line(handX - 1, -4, handX + 5 + thrust, top, '#342d25', 2.8);
              g.line(handX - 1, -4, handX + 5 + thrust, top, '#b29258', 1.4);
              g.shape([
                  [handX + 5 + thrust, top - 7],
                  [handX + 7 + thrust, top],
                  [handX + 4 + thrust, top + 1],
              ], '#cbd3c7');
              g.line(handX + 4 + thrust, top + 2, handX + 7 + thrust, top + 1, col, 2);
              shield(g, -7, -14, col, type === 'spearman');
          }
          else if (type === 'maceman' || type === 'brute') {
              g.line(handX, handY, handX + 4 + strike * 4, -28 + strike * 12, '#362d25', 3.7);
              g.line(handX, handY, handX + 4 + strike * 4, -28 + strike * 12, '#a0814c', 2);
              g.oval(handX + 4 + strike * 4, -29 + strike * 12, type === 'brute' ? 4.5 : 3.1, 4, '#9ca8a3', '#353c3c');
              if (g.detail)
                  for (const dy of [-2, 1])
                      g.line(handX + 2 + strike * 4, -29 + strike * 12 + dy, handX + 6 + strike * 4, -29 + strike * 12 + dy, '#dce0cd', 0.8);
              shield(g, -7, -13, col, true);
          }
          else if (type === 'assassin') {
              g.line(handX, handY, handX + 6, -23 + strike * 8, '#dce0d3', 2);
              g.line(-5, -14, -10, -19 - strike * 4, '#aabbb6', 1.7);
              g.line(handX - 2, handY - 1, handX + 2, handY + 1, '#be9754', 1.3);
          }
          else {
              const curved = type === 'arabianswordsman' || type === 'slave';
              const x = handX + 2 + strike * 9, y = -28 + strike * 11;
              g.line(handX, handY, x, y, '#303438', 3.5);
              if (curved) {
                  const c = g.c;
                  c.beginPath();
                  c.moveTo(handX, handY);
                  c.quadraticCurveTo(x + 6, y + 7, x + 4, y - 2);
                  c.strokeStyle = '#d4ddce';
                  c.lineWidth = 2.3;
                  c.stroke();
              }
              else {
                  g.shape([
                      [handX - 1, handY],
                      [x - 1, y - 4],
                      [x + 1.5, y],
                      [handX + 1, handY],
                  ], '#c5d2cd');
                  g.line(handX, handY, x, y - 3, '#f2ecd5', 0.8);
              }
              g.line(handX - 3, handY - 1, handX + 3, handY + 1, '#d3b168', 1.6);
              if (type !== 'slave')
                  shield(g, -7, -14, col, (0, style_js_1.arabian)(type) || type === 'raider');
          }
      }
      
    },
    "js/client/render/troops/infantry.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.soldier = soldier;
      const index_js_1 = require("../../../game/index.js");
      const drawing_js_1 = require("../drawing.js");
      const motion_js_1 = require("./motion.js");
      const style_js_1 = require("./style.js");
      const weapons_js_1 = require("./weapons.js");
      const clock_js_1 = require("../clock.js");
      function head(g, type, col, id) {
          const arab = (0, style_js_1.arabian)(type), heavy = (0, style_js_1.armored)(type), face = (0, style_js_1.skin)(id);
          if (type === 'assassin') {
              g.shape([
                  [-4, -24],
                  [-3, -29],
                  [0, -31],
                  [4, -27],
                  [4, -22],
                  [1, -20],
                  [-3, -21],
              ], '#252d2d');
              g.oval(1, -25, 2.2, 2.3, face);
              g.line(-0.5, -24, 3, -24, '#171716', 1.5);
          }
          else if (arab) {
              g.oval(0, -25, 3.6, 4, face, '#44352d');
              g.shape([
                  [-4, -27],
                  [-4, -29],
                  [0, -30],
                  [4, -28],
                  [4, -25],
                  [0, -26],
              ], type === 'slave' ? '#ddd0aa' : '#fff0c8');
              g.line(-3, -28, 3, -27, '#94784d', 0.8);
              if (g.detail)
                  g.line(-2, -26, 3, -25, '#e9d5ac', 0.8);
              if (type !== 'slave')
                  g.shape([
                      [-3, -26],
                      [-5, -21],
                      [-2, -20],
                      [0, -25],
                  ], '#e4d0a8');
              g.line(1, -24, 2.6, -24, '#211912', 0.8);
          }
          else if (type === 'archer' || type === 'raider') {
              g.oval(0, -25, 3.5, 3.9, face, '#2d2119');
              g.shape([
                  [-4, -26],
                  [-3, -29],
                  [1, -30],
                  [4, -27],
                  [4, -25],
              ], type === 'archer' ? '#594529' : '#4e3824');
              g.line(-4, -26, 4, -25, '#e0c48d', 1.2);
              if (g.detail)
                  g.line(2, -24, 3, -24, '#352e2a', 0.8);
          }
          else {
              g.oval(0, -25, 3.7, 4, heavy ? '#c7d7d6' : face, '#172126');
              g.shape([
                  [-4.2, -26],
                  [-3.5, -29],
                  [0, -30.5],
                  [3.5, -28.5],
                  [4.2, -25],
              ], heavy ? '#e0e6d9' : '#c2c2aa');
              g.line(-3, -28.6, 0, -30, '#faf0d5', 1.1);
              g.line(-4.7, -25.3, 4.8, -25.3, '#17242a', 1.6);
              if (heavy) {
                  g.shape([
                      [-3, -25],
                      [3.3, -25],
                      [3, -21],
                      [-2.3, -21],
                  ], '#c8d4d0');
                  g.line(-2.5, -24.3, 3, -24.3, '#172128', 1.25);
                  g.line(0.7, -23.5, 0.7, -21.3, '#dde0ce', 0.8);
              }
              else
                  g.line(1, -25, 1, -22, '#485b61', 1.1);
              if (type === 'knight' || type === 'swordsman')
                  g.shape([
                      [-1, -30],
                      [0, -34],
                      [3, -32],
                      [2, -28],
                  ], col);
          }
      }
      function soldier(g, u, s, mounted) {
          const col = ({ player: '#00c8ca', player2: '#558dff', enemy: '#ff4033' })[u.team] || (0, drawing_js_1.teamColor)(u.team), pose = (0, motion_js_1.motion)(u, s), heavy = (0, style_js_1.armored)(u.type), arab = (0, style_js_1.arabian)(u.type), bare = u.type === 'slave';
          const width = u.type === 'brute' ? 7 : heavy ? 6 : 5.4;
          const leg = heavy ? '#294d65' : '#62351a';
          if (!mounted) {
              g.limb(-2.7, -9, -3.5 - pose.stride * 1.3, -4, -3.7 + pose.stride * 3, 0, leg, 3);
              g.limb(2.7, -9, 3.5 + pose.stride * 1.3, -4, 3.7 - pose.stride * 3, 0, leg, 3);
              g.line(-5 + pose.stride * 3, 0.1, -2 + pose.stride * 3, 0.1, '#201a14', 2.2);
              g.line(2 - pose.stride * 3, 0.1, 5 - pose.stride * 3, 0.1, '#201a14', 2.2);
          }
          else {
              g.limb(-4, -10, -6, -4, -3, 0, '#52686a', 3);
              g.line(-3, 0, 0, -1, '#211a14', 2);
          }
          const lift = mounted ? 0 : Math.abs(pose.stride) * 0.65 + pose.breath;
          g.c.save();
          g.c.translate(0, -lift);
          if (arab && !bare)
              g.shape([
                  [-width, -20],
                  [width, -20],
                  [width + 1, -6],
                  [2, -5],
                  [0, -9],
                  [-2, -5],
                  [-width - 1, -6],
              ], u.type === 'assassin' ? '#14221f' : '#ffe5ae');
          else
              g.shape([
                  [-width, -21],
                  [width, -21],
                  [width + 1, -10],
                  [width - 1, -7],
                  [-width + 1, -7],
                  [-width - 1, -10],
              ], bare ? (0, style_js_1.skin)(u.id) : heavy ? '#edf8f7' : '#c6531d');
          if (!bare) {
              g.shape([
                  [-3.8, -21],
                  [3.8, -21],
                  [4.4, -9],
                  [-4.4, -9],
              ], col);
              g.line(-3.4, -20, -2.7, -10, '#fff5dc', 1);
              g.line(-width, -9, width, -9, '#1d150f', 2.2);
              g.oval(1, -9, 0.9, 1, '#e2bf72');
          }
          else
              g.line(-5, -8, 5, -8, col, 2.2);
          if (heavy) {
              g.oval(-width, -19, 2.6, 2.2, '#f0f8ed', '#172b34');
              g.oval(width, -19, 2.6, 2.2, '#eaf3ea', '#172b34');
              if (g.detail) {
                  g.line(-4, -14, 4, -14, '#e3e5d1', 0.8);
                  g.line(-4, -12, 4, -12, '#354f55', 0.7);
                  for (let x = -4; x <= 4; x += 2)
                      g.oval(x, -16, 0.45, 0.45, '#ede9d3');
              }
          }
          else if (g.detail && !bare) {
              g.line(-2, -18, -2, -12, '#e8d7b4', 0.6);
              g.line(2, -18, 2, -12, '#28584f', 0.6);
          }
          g.limb(width, -18, 7 + pose.strike * 2, -14, 6 + pose.strike * 3, -14 - pose.strike * 3, heavy ? '#d0dbd2' : (0, style_js_1.skin)(u.id), 2.4);
          if (index_js_1.TROOPS[u.type].range < 4 && !['slinger', 'firethrower'].includes(u.type))
              g.limb(-width, -18, -7, -14, -7, -12, heavy ? '#c8d6ce' : (0, style_js_1.skin)(u.id), 2.3);
          head(g, u.type, col, u.id);
          (0, weapons_js_1.weapon)(g, u, pose.strike, col, (0, clock_js_1.visualTime)(s));
          g.c.restore();
      }
      
    },
    "js/client/render/troops/siege.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.siegeUnit = siegeUnit;
      const drawing_js_1 = require("../drawing.js");
      const sprite_js_1 = require("./sprite.js");
      const motion_js_1 = require("./motion.js");
      const overlays_js_1 = require("./overlays.js");
      function wheel(g, x, y, phase) {
          g.oval(x, y, 4.4, 5.1, '#554331', '#2f3030');
          g.oval(x, y, 3.1, 3.9, '#aa8450', '#b2afa0');
          if (g.detail)
              for (let n = 0; n < 4; n++) {
                  const a = phase + (n * Math.PI) / 2;
                  g.line(x, y, x + Math.cos(a) * 3, y + Math.sin(a) * 3.7, '#4c3c2c', 0.9);
              }
          g.oval(x, y, 1.1, 1.2, '#b9b7a1');
      }
      function timber(g, ax, ay, bx, by, width = 4) {
          g.line(ax, ay, bx, by, '#392e24', width + 1.3);
          g.line(ax, ay, bx, by, '#987244', width);
          g.line(ax - 0.5, ay - 1, bx - 0.5, by - 1, '#c5a76d', 0.8);
          if (g.detail) {
              g.line(ax + 0.8, ay + 1, bx + 0.8, by + 1, '#705230', 0.5);
              g.oval(ax, ay, 0.8, 0.8, '#d0c5a4');
              g.oval(bx, by, 0.8, 0.8, '#c1baa2');
          }
      }
      function siegeUnit(r, u, s, p) {
          const c = r.ctx, z = r.camera.zoom, pose = (0, motion_js_1.motion)(u, s), col = (0, drawing_js_1.teamColor)(u.team);
          c.save();
          c.translate(p.x, p.y);
          c.scale(z * (0, motion_js_1.facing)(u, s), z);
          const g = new sprite_js_1.Sprite(c, z > 0.67);
          wheel(g, -12, -6, pose.walk * 0.5);
          wheel(g, 13, -5, pose.walk * 0.5);
          g.shape([
              [-21, -5],
              [1, -13],
              [23, -3],
              [1, 7],
          ], '#bd8a43');
          g.shape([
              [-21, -5],
              [1, 7],
              [1, 12],
              [-21, 0],
          ], '#5b3b20');
          g.shape([
              [1, 7],
              [23, -3],
              [23, 2],
              [1, 12],
          ], '#3f2a19');
          if (g.detail)
              for (let n = 0; n < 4; n++)
                  g.line(-16 + n * 7, -6 + n * 0.9, -1 + n * 6, 3 - n * 2, '#d8b46c', 0.7);
          timber(g, -15, 2, 15, -5, 3);
          timber(g, -10, -8, 14, 3, 3);
          if (u.type === 'ram') {
              for (const x of [-13, 11]) {
                  timber(g, x, 0, x, -21, 3);
                  g.line(x, -21, x, -10, '#c6c6ae', 1);
              }
              const swing = pose.strike * 5;
              timber(g, -20 + swing, -10, 23 + swing, -10, 6);
              g.oval(24 + swing, -10, 4.5, 4, '#9ca8a0', '#303a39');
              g.line(24 + swing, -13, 27 + swing, -10, '#d9d9be', 1.2);
              g.shape([
                  [-24, -23],
                  [-5, -34],
                  [24, -22],
                  [6, -12],
              ], '#9a925e');
              g.shape([
                  [-24, -23],
                  [6, -12],
                  [6, -8],
                  [-24, -19],
              ], '#383b2a');
              g.shape([
                  [-5, -34],
                  [24, -22],
                  [24, -18],
                  [6, -8],
                  [6, -12],
              ], '#454a30');
              if (g.detail)
                  for (let n = 0; n < 4; n++)
                      g.line(-19 + n * 9, -23 + n * 2, -1 + n * 7, -15 + n * 0.6, '#d1bc88', 0.7);
          }
          else if (u.type === 'trebuchet') {
              timber(g, -15, 1, -3, -38, 4);
              timber(g, 14, 2, -3, -38, 4);
              timber(g, -11, -5, 1, -37, 3);
              timber(g, -11, -8, 10, -4, 2);
              const angle = -0.75 + pose.strike * 1.7, ax = -3, ay = -36, tip = { x: ax + Math.cos(angle) * 34, y: ay + Math.sin(angle) * 34 }, counter = { x: ax - Math.cos(angle) * 14, y: ay - Math.sin(angle) * 14 };
              timber(g, counter.x, counter.y, tip.x, tip.y, 4);
              g.line(tip.x, tip.y, tip.x + 5, tip.y + 13, '#ddc990', 1);
              g.shape([
                  [tip.x + 2, tip.y + 13],
                  [tip.x + 9, tip.y + 13],
                  [tip.x + 6, tip.y + 17],
              ], '#6e5a3f');
              g.shape([
                  [counter.x - 5, counter.y],
                  [counter.x + 5, counter.y],
                  [counter.x + 5, counter.y + 10],
                  [counter.x - 5, counter.y + 10],
              ], '#7c7b62');
              g.line(counter.x - 3, counter.y + 2, counter.x + 3, counter.y + 2, '#c3b68e', 1);
              g.oval(ax, ay, 2, 2, '#bec1a9');
          }
          else if (u.type === 'ballista') {
              timber(g, -9, 0, -4, -22, 4);
              timber(g, 12, 2, 5, -20, 4);
              timber(g, -6, -25, 12, -9, 4);
              g.line(-22, -25, 22, -11, '#333a37', 4);
              g.line(-22, -25, -2, -13, '#b8bca3', 2);
              g.line(-2, -13, 22, -11, '#bac0a9', 2);
              g.line(-22, -25, -5, -7, '#ded0a1', 0.8);
              g.line(22, -11, -5, -7, '#ded0a1', 0.8);
              g.line(-8, -29, 14, -7, '#e1d7b2', 2);
              g.shape([
                  [-10, -33],
                  [-9, -25],
                  [-5, -28],
              ], '#c7d5c8');
          }
          else {
              timber(g, -13, 0, -3, -22, 4);
              timber(g, 12, 1, -3, -22, 4);
              g.line(-15, -8, 11, -10, '#d2bc83', 1);
              g.line(-13, -6, 10, -8, '#d2bc83', 1);
              const angle = -1.1 + pose.strike * 1.5, tx = -3 + Math.cos(angle) * 23, ty = -19 + Math.sin(angle) * 23;
              timber(g, -9, -7, tx, ty, 4);
              g.oval(tx, ty, 6, 3.2, '#68553a', '#d2b27a');
              g.oval(tx, ty - 1.4, 3.2, 2.8, '#7c7e6b');
              g.oval(-3, -19, 2, 2, '#b7b8a4');
          }
          wheel(g, -10, 8, pose.walk * 0.5);
          wheel(g, 15, 4, pose.walk * 0.5);
          g.shape([
              [-15, -14],
              [-7, -12],
              [-7, -3],
              [-15, -5],
          ], col);
          g.line(-14, -13, -8, -11, '#e1bf78', 1);
          c.restore();
          (0, overlays_js_1.health)(r, p, u, u.type === 'trebuchet' ? 72 : 48);
      }
      
    },
    "js/client/render/troops/civilian.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.villager = villager;
      const drawing_js_1 = require("../drawing.js");
      const sprite_js_1 = require("./sprite.js");
      const style_js_1 = require("./style.js");
      const clock_js_1 = require("../clock.js");
      function villager(r, x, y, b, s, i) {
          const p = r.project(x, y), z = r.camera.zoom;
          if (p.x < -30 || p.x > r.width + 30 || p.y < -30 || p.y > r.height + 30)
              return;
          const c = r.ctx, phase = (0, clock_js_1.visualTime)(s) * 8 + b.id + i * 2, stride = Math.sin(phase), col = (0, drawing_js_1.teamColor)(b.team), id = b.id + i;
          if (r.shadowsEnabled)
              r.ellipse(p.x + 3 * z, p.y + z, 5, 2.3, '#1e170fc4');
          c.save();
          c.translate(p.x, p.y);
          c.scale(z * (i % 2 ? -1 : 1), z);
          const g = new sprite_js_1.Sprite(c, z > 0.72);
          g.limb(-1.7, -6, -2.2, -3, -2 + stride * 1.8, 0, '#6a614d', 1.8);
          g.limb(1.7, -6, 2.2, -3, 2 - stride * 1.8, 0, '#6a614d', 1.8);
          g.shape([
              [-3.3, -14],
              [3, -14],
              [4, -5],
              [-3.5, -5],
          ], i % 2 ? '#c4af83' : '#d9c8a2');
          g.line(-3, -6, 3.5, -6, col, 1.5);
          g.oval(0, -17, 2.8, 3.1, (0, style_js_1.skin)(id), '#5b4632');
          const mining = ['quarry', 'ironmine', 'pitchrig'].includes(b.type), wood = b.type === 'lumber', arms = ['blacksmith', 'armorer', 'fletcher', 'poleturner', 'tanner'].includes(b.type), ale = ['inn', 'brewery', 'hopsfarm'].includes(b.type);
          if (wood || mining) {
              g.oval(0, -19, 4, 1.4, '#c1a05f', '#6d573a');
              g.oval(0, -20, 2.5, 1.8, '#be9f66');
          }
          else {
              g.line(-3, -19, 3, -19, '#dfd4b6', 1.8);
              g.shape([
                  [-2, -20],
                  [2, -20],
                  [3, -17],
                  [-3, -17],
              ], '#cfc2a1');
          }
          g.limb(3, -12, 5, -9, 8, -10, (0, style_js_1.skin)(id), 1.8);
          g.limb(-3, -12, -4, -8, 2, -8, (0, style_js_1.skin)(id), 1.8);
          if (z > 0.56) {
              if (wood) {
                  g.line(3, -10, 10, -12, '#4e3a29', 4);
                  g.line(3, -11, 10, -13, '#b99457', 1.8);
                  g.oval(10, -12, 1.8, 2, '#d1b37b', '#725230');
                  g.line(-5, -8, -6, -20, '#887044', 1.3);
                  g.shape([
                      [-6, -20],
                      [-10, -20],
                      [-9, -16],
                      [-6, -17],
                  ], '#a9b6a6');
              }
              else if (mining) {
                  g.shape([
                      [2, -11],
                      [9, -12],
                      [11, -6],
                      [3, -5],
                  ], '#8d8066');
                  g.shape([
                      [4, -12],
                      [7, -14],
                      [10, -12],
                      [8, -9],
                  ], b.type === 'ironmine' ? '#718781' : '#a99f85');
                  g.line(-5, -8, -8, -22, '#8b6e42', 1.4);
                  g.line(-12, -21, -4, -23, '#b3b9a8', 2);
              }
              else if (ale) {
                  g.oval(6, -9, 3.5, 4.2, '#a58248', '#493d2c');
                  g.line(3, -10, 9, -10, '#6b6b53', 1);
                  g.line(3, -7, 9, -7, '#6b6b53', 1);
              }
              else if (arms) {
                  g.shape([
                      [3, -12],
                      [9, -12],
                      [9, -6],
                      [3, -6],
                  ], '#776f55');
                  g.line(-5, -10, -7, -18, '#7d613b', 1.2);
                  g.line(-10, -18, -5, -19, '#b0b7a7', 2.5);
              }
              else {
                  g.oval(6, -9, 4, 3.6, '#ad8a50', '#655034');
                  g.line(3, -10, 9, -10, '#d5b97b', 0.7);
                  if (g.detail)
                      for (let n = 0; n < 3; n++)
                          g.line(5 + n, -12, 4 + n, -16, '#d4ba64', 0.8);
              }
          }
          c.restore();
      }
      
    },
    "js/client/render/units.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.villager = exports.horse = void 0;
      exports.unitGround = unitGround;
      exports.unit = unit;
      const index_js_1 = require("../../game/index.js");
      const drawing_js_1 = require("./drawing.js");
      const sprite_js_1 = require("./troops/sprite.js");
      const motion_js_1 = require("./troops/motion.js");
      const overlays_js_1 = require("./troops/overlays.js");
      const mounted_js_1 = require("./troops/mounted.js");
      const infantry_js_1 = require("./troops/infantry.js");
      const siege_js_1 = require("./troops/siege.js");
      var mounted_js_2 = require("./troops/mounted.js");
      Object.defineProperty(exports, "horse", { enumerable: true, get: function () { return mounted_js_2.horse; } });
      var civilian_js_1 = require("./troops/civilian.js");
      Object.defineProperty(exports, "villager", { enumerable: true, get: function () { return civilian_js_1.villager; } });
      const unitShadowPaths = new Map();
      const softUnitShadowSprites = new Map();
      function softUnitShadowSprite(siege, mounted) {
          const key = `${siege ? 1 : 0}:${mounted ? 1 : 0}`;
          let entry = softUnitShadowSprites.get(key);
          if (entry)
              return entry;
          const rx = siege ? 25 : mounted ? 18 : 9, ry = siege ? 9 : mounted ? 5 : 3.3, scale = 2, pad = 9;
          const canvas = document.createElement('canvas');
          canvas.width = Math.ceil((rx * 2 + pad * 2 + 5) * scale);
          canvas.height = Math.ceil((ry * 2 + pad * 2 + 5) * scale);
          const context = canvas.getContext('2d');
          if (!context)
              return null;
          context.scale(scale, scale);
          const cx = pad + rx + 5, cy = pad + ry + (siege ? 4 : 3);
          context.shadowColor = 'rgba(18, 12, 7, 0.58)';
          context.shadowBlur = 5;
          context.fillStyle = '#1e170fc4';
          context.beginPath();
          context.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          context.fill();
          context.shadowBlur = 0;
          context.fill();
          entry = { canvas, scale, cx, cy };
          softUnitShadowSprites.set(key, entry);
          return entry;
      }
      function unitShadowPath(siege, mounted) {
          const rx = siege ? 25 : mounted ? 18 : 9, ry = siege ? 9 : mounted ? 5 : 3.3;
          const key = `${rx}:${ry}`;
          let path = unitShadowPaths.get(key);
          if (path || typeof Path2D === 'undefined')
              return path;
          path = new Path2D();
          path.ellipse(5, siege ? 4 : 3, rx, ry, 0, 0, Math.PI * 2);
          unitShadowPaths.set(key, path);
          return path;
      }
      function unitGround(r, u) {
          const visual = r.visualPositions.get(u.id) || u, p = r.project(visual.x, visual.y), z = r.camera.zoom, c = r.ctx;
          const siege = index_js_1.TROOPS[u.type].facility === 'siege', mounted = !!index_js_1.TROOPS[u.type].cavalry;
          if (r.shadowsEnabled) {
              if (r.superGraphics) {
                  const soft = softUnitShadowSprite(siege, mounted);
                  if (soft) {
                      const zScale = z / soft.scale;
                      c.drawImage(soft.canvas, p.x + 5 * z - soft.cx * zScale, p.y + (siege ? 4 : 3) * z - (soft.cy - (siege ? 4 : 3)) * zScale,
                          soft.canvas.width * zScale, soft.canvas.height * zScale);
                  }
              }
              else {
              const path = unitShadowPath(siege, mounted);
              if (path) {
                  c.save();
                  c.translate(p.x, p.y);
                  c.scale(z, z);
                  c.fillStyle = '#1e170fc4';
                  c.fill(path);
                  c.restore();
              }
              else
                  r.ellipse(p.x + 5 * z, p.y + (siege ? 4 : 3) * z, siege ? 25 : mounted ? 18 : 9, siege ? 9 : mounted ? 5 : 3.3, '#1e170fc4');
              }
          }
          (0, overlays_js_1.selection)(r, p, u, siege ? 25 : mounted ? 19 : 10);
      }
      function unit(r, u, s, position) {
          const visual = position || r.visualPositions.get(u.id) || u, p = r.project(visual.x, visual.y, u.garrisonId ? 87 : 0), z = r.camera.zoom;
          if (p.x < -100 * z || p.x > r.width + 100 * z || p.y < -30 * z || p.y > r.height + 100 * z)
              return;
          if (index_js_1.TROOPS[u.type].facility === 'siege') {
              (0, siege_js_1.siegeUnit)(r, u, s, p);
              return;
          }
          const mounted = !!index_js_1.TROOPS[u.type].cavalry, pose = (0, motion_js_1.motion)(u, s), c = r.ctx;
          c.save();
          c.translate(p.x, p.y);
          c.scale(z * (0, motion_js_1.facing)(u, s), z);
          const superDetail = r.superGraphics && z >= 0.55;
          const g = new sprite_js_1.Sprite(c, !r.lowGraphics && (superDetail || z > 0.68));
          if (mounted) {
              (0, mounted_js_1.horseSprite)(g, (0, drawing_js_1.teamColor)(u.team), pose.walk, u.type === 'knight');
              c.translate(-1, -11 + Math.abs(pose.stride) * 0.6);
          }
          (0, infantry_js_1.soldier)(g, u, s, mounted);
          c.restore();
          (0, overlays_js_1.health)(r, p, u, mounted ? 51 : 39);
      }
      
    },
    "js/client/render/buildings.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.buildingShadow = buildingShadow;
      exports.building = building;
      const building_fire_js_1 = require("./building-fire.js");
      const architecture_js_1 = require("./architecture.js");
      const props_js_1 = require("./props.js");
      const index_js_1 = require("../../game/index.js");
      const drawing_js_1 = require("./drawing.js");
      const units_js_1 = require("./units.js");
      function buildingShadow(r, b) {
          const { x, y, type } = b, size = index_js_1.TYPES[type].size;
          (0, architecture_js_1.castBuildingShadow)(r, x, y, size, type === 'keep'
              ? 100
              : type === 'tower' || type === 'chapel'
                  ? 92
                  : ['farm', 'wheatfarm', 'hopsfarm', 'moat', 'pitchtrap', 'garden'].includes(type)
                      ? 16
                      : 48);
      }
      function building(r, b, s) {
          r.roofPlane.valid = false;
          r.activeTeamColor = (0, drawing_js_1.teamColor)(b.team);
          const { x, y, type } = b, z = r.camera.zoom, d = index_js_1.TYPES[type], size = d.size;
          if (type === 'keep') {
              r.ground(x - 0.25, y - 0.25, 3.5, 3.5, '#aa9468');
              r.prism(x + 0.3, y + 0.3, 2.4, 2.4, 44, '#e4d0a8', '#b18c5e', '#745537');
              r.roof(x + 0.2, y + 0.15, 2.5, 2.5, 27, 44, '#996a45');
              r.tower(x - 0.12, y - 0.12, 0.85, 76, s.time);
              r.tower(x + 2.3, y - 0.12, 0.85, 76, s.time);
              r.tower(x - 0.12, y + 2.3, 0.85, 68, s.time);
              r.tower(x + 2.3, y + 2.3, 0.85, 68, s.time);
              r.prism(x + 1.15, y + 2.72, 0.7, 0.12, 26, '#695136', '#59412d', '#493626');
              (0, architecture_js_1.archedDoor)(r, x + 1.5, y + 2.85, 0, 0.68, 28);
              r.prism(x + 1.05, y + 2.9, 0.9, 0.3, 3, '#d5c49c', '#a99570', '#8d7858');
              (0, architecture_js_1.windowOpening)(r, x + 1.5, y + 2.72, 31);
              (0, architecture_js_1.windowOpening)(r, x + 2.71, y + 1.5, 28, 'right');
          }
          else if (type === 'tower')
              r.tower(x + 0.25, y + 0.25, 1.5, 86, s.time);
          else if (type === 'wall') {
              r.prism(x + 0.02, y + 0.02, 0.96, 0.96, 30, '#dfcba2', '#a9875c', '#6d5035');
              for (let i = 0; i < 3; i++) {
                  r.prism(x + i * 0.34, y, 0.19, 1, 8, '#e9d4aa', '#a8895f', '#735437', 30);
              }
              for (let h = 10; h < 30; h += 10) {
                  r.line(r.project(x, y + 1, h), r.project(x + 1, y + 1, h), '#8e7956', 0.7);
                  r.line(r.project(x + 1, y, h), r.project(x + 1, y + 1, h), '#776648', 0.7);
              }
          }
          else if (type === 'gate') {
              r.prism(x, y + 0.65, 2, 0.7, 42, '#e4cda0', '#a27c50', '#735437');
              if (!b.open)
                  r.prism(x + 0.55, y + 1.36, 0.9, 0.02, 29, '#6c4b2a', '#765634', '#5c4027');
              for (let i = 0; i < 5; i++)
                  if (!b.open)
                      r.line(r.project(x + 0.65 + i * 0.17, y + 1.38, 1), r.project(x + 0.65 + i * 0.17, y + 1.38, 28), '#332a22', 1.4);
              (0, architecture_js_1.archedDoor)(r, x + 1, y + 1.375, 0.5, 0.85, 31, !b.open);
              r.tower(x, y, 0.6, 51, null);
              r.tower(x + 1.4, y + 0.8, 0.6, 51, s.time);
          }
          else if (type === 'farm') {
              r.ground(x, y, 3, 3, '#92905a', '#706a43');
              for (const row of [0.45, 1.4, 2.35]) {
                  r.ground(x + 0.12, y + row, 2.7, 0.1, '#526f59');
                  r.line(r.project(x + 0.12, y + row + 0.12), r.project(x + 2.82, y + row + 0.12), '#c4b16f', 1.2);
              }
              r.ground(x + 1.45, y + 0.1, 0.15, 2.75, '#a78f5e');
              for (const [u, v] of [
                  [0.4, 0.6],
                  [0.8, 1.5],
                  [0.4, 2.5],
              ]) {
                  const q = r.project(x + u, y + v);
                  r.ellipse(q.x, q.y, 13, 5, '#667c4b');
                  r.ellipse(q.x + 2 * z, q.y + 1 * z, 7, 2, '#aa9b60');
              }
              r.prism(x + 1.9, y + 0.05, 0.85, 0.85, 15, '#dfc99b', '#9b7950', '#6c4c2f');
              r.roof(x + 1.85, y, 1, 0.95, 12, 15, '#967044');
              r.tree(x + 0.05, y + 0.3, s.time);
          }
          else if (type === 'house') {
              r.prism(x + 0.2, y + 0.3, 1.6, 1.4, 25, '#ead4a6', '#a98a5e', '#705236');
              r.roof(x + 0.08, y + 0.18, 1.84, 1.65, 20, 25);
              r.prism(x + 1.2, y + 0.7, 0.22, 0.25, 44, '#efd39c', '#a38355', '#6c4b2b');
              (0, architecture_js_1.archedDoor)(r, x + 1.1, y + 1.72, 0, 0.35, 17);
              (0, architecture_js_1.windowOpening)(r, x + 0.5, y + 1.72, 12, 'front', true);
              (0, architecture_js_1.windowOpening)(r, x + 1.8, y + 0.8, 12, 'right', true);
              r.prism(x + 0.25, y + 1.4, 0.35, 0.35, 4, '#bd783f', '#794626', '#4c2d1a');
          }
          else if (type === 'barracks') {
              r.prism(x + 0.05, y + 0.1, 1.9, 1.8, 32, '#e0c99d', '#9b7549', '#664a2d');
              r.roof(x, y, 2, 1.9, 17, 32, '#8c4334');
              r.banner(x + 0.5, y + 0.7, 54, s.time);
              (0, architecture_js_1.archedDoor)(r, x + 1, y + 1.92, 0, 0.62, 26);
              (0, architecture_js_1.windowOpening)(r, x + 0.37, y + 1.92, 17);
              (0, architecture_js_1.windowOpening)(r, x + 1.95, y + 0.85, 17, 'right');
              for (let i = 0; i < 4; i++) {
                  const p = r.project(x + 0.2 + i * 0.3, y + 2, 20);
                  r.line(p, { x: p.x + 4 * z, y: p.y - 18 * z }, '#5c4c35', 1.5);
              }
          }
          else if (type === 'market') {
              r.prism(x + 0.05, y + 0.05, 1.9, 1.9, 17, '#dfc18d', '#997044', '#694a28');
              for (let i = 0; i < 4; i++)
                  r.poly([
                      r.project(x + i * 0.5, y, 38),
                      r.project(x + (i + 1) * 0.5, y, 38),
                      r.project(x + (i + 1) * 0.5, y + 2, 22),
                      r.project(x + i * 0.5, y + 2, 22),
                  ], i % 2 ? '#d17c35' : '#f1dfaa');
              r.line(r.project(x, y + 2), r.project(x, y + 2, 24), '#6e5537', 2);
              r.line(r.project(x + 2, y + 2), r.project(x + 2, y + 2, 24), '#6e5537', 2);
              for (let i = 0; i < 4; i++) {
                  const p = r.project(x + 0.3 + i * 0.45, y + 1.9, 14);
                  r.ellipse(p.x, p.y, 5, 4, ['#a35d3b', '#c8a14a', '#6b7450', '#ac6a3e'][i]);
              }
          }
          else if (type === 'lumber') {
              r.prism(x + 0.7, y + 0.2, 1.1, 1.3, 22, '#c69c5c', '#704d2a', '#4d351e');
              r.roof(x + 0.6, y + 0.1, 1.3, 1.5, 15, 22, '#674a2b');
              for (let i = 0; i < 5; i++) {
                  r.prism(x + 0.05, y + 0.8 + i * 0.22, 0.48, 0.17, 7, '#c2944b', '#704625', '#49311c');
              }
              const p = r.project(x + 1.5, y + 1.7);
              r.ellipse(p.x, p.y, 10, 5, '#c0a477');
          }
          else if (type === 'quarry') {
              r.ground(x, y, 2, 2, '#a0957c');
              for (let i = 0; i < 6; i++)
                  r.prism(x + 0.12 + (i % 3) * 0.5, y + 0.3 + Math.floor(i / 3) * 0.8, 0.4, 0.6, 9 + (i % 2) * 4, '#d7cdb5', '#8e8772', '#625c4e');
              r.line(r.project(x + 0.3, y + 0.3), r.project(x + 0.3, y + 0.3, 50), '#705635', 4);
              r.line(r.project(x + 0.3, y + 0.3, 48), r.project(x + 1.7, y + 0.3, 42), '#705635', 4);
              r.line(r.project(x + 1.5, y + 0.3, 42), r.project(x + 1.5, y + 0.3, 12), '#554b36', 1);
              r.line(r.project(x + 0.3, y + 0.3, 20), r.project(x + 1.5, y + 0.3, 43), '#826b44', 2);
          }
          else
              expandedBuilding(r, b, s);
          facadeDetails(r, b, s);
          if (b.fire)
              (0, building_fire_js_1.drawBuildingFire)(r, b, s);
          if (!['wall', 'moat', 'stairs', 'pitchtrap'].includes(type)) {
              const q = r.project(x + size * 0.48, y + size, 9);
              r.line({ x: q.x - 4 * z, y: q.y }, { x: q.x + 4 * z, y: q.y }, (0, drawing_js_1.teamColor)(b.team), 4);
          }
          if (b.hp < d.hp) {
              const q = r.project(x + size / 2, y + size / 2, type === 'tower' ? 101 : type === 'keep' ? 105 : 60), w = 38 * z;
              r.ctx.fillStyle = '#211d18e8';
              r.ctx.fillRect(q.x - w / 2 - z, q.y - z, w + 2 * z, 6 * z);
              r.ctx.fillStyle = b.hp / d.hp > 0.35 ? '#91ac70' : '#d37356';
              r.ctx.fillRect(q.x - w / 2, q.y, (w * b.hp) / d.hp, 4 * z);
          }
      }
      function expandedBuilding(r, b, s) {
          const { x, y, type } = b, n = index_js_1.TYPES[type].size, z = r.camera.zoom, p = (a, c, h = 0) => r.project(a, c, h);
          const farm = ['wheatfarm', 'hopsfarm'].includes(type);
          if (farm) {
              r.ground(x, y, n, n, type === 'hopsfarm' ? '#9b9c5a' : '#b29a55');
              for (let i = 0.25; i < n; i += 0.45) {
                  r.line(p(x + i, y + 0.15), p(x + i, y + n - 0.15), '#7e7641', 4);
                  for (let j = 0.3; j < n; j += 0.45) {
                      const q = p(x + i, y + j, 3);
                      r.line(q, { x: q.x + 2 * z, y: q.y - (type === 'hopsfarm' ? 15 : 7) * z }, type === 'hopsfarm' ? '#728947' : '#ddbd64', 2);
                  }
              }
              return;
          }
          if (type === 'well') {
              r.ground(x + 0.03, y + 0.03, 0.94, 0.94, '#b3a17b');
              const base = p(x + 0.5, y + 0.5, 0), rim = p(x + 0.5, y + 0.5, 14);
              if (r.shadowsEnabled)
                  r.ellipse(base.x, base.y + z, 19, 9, '#1e170fc4');
              const c = r.ctx;
              c.beginPath();
              c.ellipse(rim.x, rim.y, 16 * z, 7.5 * z, 0, 0, Math.PI);
              c.lineTo(base.x - 16 * z, base.y);
              c.ellipse(base.x, base.y, 16 * z, 7.5 * z, 0, Math.PI, 0, true);
              c.closePath();
              c.fillStyle = '#b6a07a';
              c.fill();
              r.ellipse(rim.x, rim.y, 16, 7.5, '#e0cda3');
              r.ellipse(rim.x, rim.y, 10.5, 4.6, '#443e30');
              r.ellipse(rim.x, rim.y + 1.5 * z, 8.6, 2.7, '#41777b');
              r.line({ x: rim.x - 5 * z, y: rim.y + 2 * z }, { x: rim.x + 4 * z, y: rim.y + 2 * z }, '#98c2b4', 0.7);
              if (z > 0.5) {
                  for (let i = 0; i < 12; i++) {
                      const a = (i * Math.PI) / 6;
                      r.line({ x: rim.x + Math.cos(a) * 10.7 * z, y: rim.y + Math.sin(a) * 4.8 * z }, { x: rim.x + Math.cos(a) * 15.8 * z, y: rim.y + Math.sin(a) * 7.3 * z }, '#968160', 0.65);
                      if (i > 0 && i < 6)
                          r.line({ x: rim.x + Math.cos(a) * 16 * z, y: rim.y + Math.sin(a) * 7.5 * z }, { x: base.x + Math.cos(a) * 16 * z, y: base.y + Math.sin(a) * 7.5 * z }, '#8b7659', 0.65);
                  }
              }
              for (const u of [0.13, 0.87])
                  r.line(p(x + u, y + 0.45, 12), p(x + u, y + 0.45, 36), '#755839', 3);
              r.line(p(x + 0.08, y + 0.45, 36), p(x + 0.92, y + 0.45, 36), '#a17a4b', 4);
              r.line(p(x + 0.5, y + 0.45, 35), p(x + 0.5, y + 0.45, 17), '#584936', 1);
              r.line(p(x + 0.25, y + 0.45, 29), p(x + 0.75, y + 0.45, 29), '#594530', 4);
              r.line(p(x + 0.25, y + 0.45, 30), p(x + 0.75, y + 0.45, 30), '#c29a60', 1);
              r.line(p(x + 0.9, y + 0.45, 29), p(x + 0.9, y + 0.45, 23), '#4c4535', 1.5);
              r.line(p(x + 0.9, y + 0.45, 23), p(x + 1, y + 0.45, 23), '#4c4535', 2);
              r.prism(x + 0.62, y + 0.76, 0.2, 0.19, 8, '#b18b55', '#88633c', '#694b2e');
              return;
          }
          if (type === 'garden') {
              r.ground(x + 0.04, y + 0.04, 1.92, 1.92, '#7d925b', '#bbab78');
              r.ground(x + 0.88, y + 0.08, 0.24, 1.84, '#e4d0aa');
              r.ground(x + 0.08, y + 0.88, 1.84, 0.24, '#e4d0aa');
              for (const [u, v] of [
                  [0.25, 0.3],
                  [1.4, 0.3],
                  [0.25, 1.4],
                  [1.4, 1.4],
              ]) {
                  r.prism(x + u, y + v, 0.4, 0.35, 3, '#9c7955', '#836343', '#715237');
                  for (let i = 0; i < 3; i++) {
                      const q = p(x + u + 0.08 + i * 0.12, y + v + 0.18, 7);
                      r.ellipse(q.x, q.y, 2.5, 2, i % 2 ? '#e5b777' : '#bd6671');
                  }
              }
              r.prism(x + 0.77, y + 0.77, 0.46, 0.46, 7, '#d4c6a4', '#b7aa87', '#95886d');
              const water = p(x + 1, y + 1, 8);
              r.ellipse(water.x, water.y, 7, 3, '#77aaa6');
              r.line(p(x + 1, y + 1, 8), p(x + 1, y + 1, 19), '#abd3c5', 1.5);
              for (const u of [0.2, 1.8])
                  r.line(p(x + u, y + 0.18), p(x + u, y + 0.18, 27), '#806640', 2);
              for (let i = 0; i < 5; i++)
                  r.line(p(x + 0.14, y + 0.08 + i * 0.1, 27), p(x + 1.86, y + 0.08 + i * 0.1, 27), '#9b8b57', 2);
              return;
          }
          if (type === 'gallows') {
              r.ground(x + 0.05, y + 0.05, 1.9, 1.9, '#a99370');
              r.prism(x + 0.18, y + 0.3, 1.64, 1.4, 8, '#aa8556', '#87633f', '#684d34');
              for (const u of [0.4, 1.6]) {
                  r.line(p(x + u, y + 0.65, 8), p(x + u, y + 0.65, 49), '#735436', 4);
                  r.line(p(x + u, y + 1.4, 8), p(x + u, y + 0.65, 30), '#8d6b43', 2);
              }
              r.line(p(x + 0.28, y + 0.65, 49), p(x + 1.72, y + 0.65, 49), '#87613c', 5);
              r.prism(x + 0.65, y + 1.7, 0.7, 0.18, 4, '#b89a69', '#97774d', '#785d3c');
              return;
          }
          if (type === 'moat') {
              r.ground(x + 0.05, y + 0.05, 0.9, 0.9, '#6d694b', '#ba9b64');
              r.ground(x + 0.2, y + 0.2, 0.6, 0.6, '#638a80');
              return;
          }
          if (type === 'pitchtrap') {
              r.ground(x + 0.05, y + 0.05, 0.9, 0.9, '#69533d');
              for (let i = 0; i < 4; i++)
                  r.line(p(x + 0.1 + i * 0.2, y + 0.05), p(x + 0.1 + i * 0.2, y + 0.95), '#9c7e51', 2);
              return;
          }
          if (type === 'stairs') {
              for (let i = 0; i < 5; i++)
                  r.prism(x + i * 0.18, y, 0.18, 1, 5 + i * 7, '#cfbf97', '#b19d78', '#8e7a59');
              return;
          }
          if (type === 'stockpile') {
              r.ground(x, y, n, n, '#b39b71');
              for (let i = 0; i < 6; i++)
                  r.prism(x + 0.15 + (i % 3) * 0.52, y + 0.3 + Math.floor(i / 3) * 0.7, 0.42, 0.55, 8 + (i % 2) * 7, '#d0a05a', '#8a5e2e', '#5c3c21');
              return;
          }
          if (type === 'pitchrig' || type === 'ironmine') {
              r.ground(x, y, n, n, type === 'pitchrig' ? '#5f5b3f' : '#97836c');
              r.prism(x + 0.5, y + 0.5, 1, 0.9, 18, '#c59b5e', '#6b4b28', '#49321d');
              r.roof(x + 0.4, y + 0.4, 1.2, 1.1, 15, 18, '#756244');
              r.line(p(x + 0.3, y + 0.2), p(x + 0.3, y + 0.2, 48), '#806440', 4);
              r.line(p(x + 0.3, y + 0.2, 48), p(x + 1.6, y + 0.2, 43), '#806440', 4);
              r.line(p(x + 1.5, y + 0.2, 43), p(x + 1.5, y + 0.2, 5), '#50442d', 1);
              return;
          }
          if (type === 'stable') {
              r.prism(x + 0.1, y + 0.1, n - 0.2, n - 0.2, 24, '#ddc596', '#96734b', '#654a30');
              r.roof(x, y, n, n, 23, 24, '#9b6240');
              for (let i = 0; i < 3; i++) {
                  const q = p(x + 0.5 + i * 0.8, y + n, 12);
                  r.ellipse(q.x, q.y, 6, 8, '#51432e');
              }
              (0, units_js_1.horse)(r, p(x + n - 0.4, y + n + 0.05), '#a89366', 0);
              return;
          }
          if (type === 'chapel') {
              r.prism(x + 0.2, y + 0.25, 2.6, 2.4, 38, '#dfcea2', '#c9b48b', '#ab946e');
              r.roof(x + 0.1, y + 0.1, 2.8, 2.7, 33, 38, '#a97650');
              r.tower(x + 1.6, y + 0.2, 0.9, 84, null);
              r.line(p(x + 2, y + 0.6, 89), p(x + 2, y + 0.6, 110), '#8b744e', 2);
              r.line(p(x + 1.8, y + 0.6, 104), p(x + 2.2, y + 0.6, 104), '#8b744e', 2);
              return;
          }
          if (type === 'mercenary') {
              r.ground(x, y, n, n, '#b6a373');
              r.prism(x + 0.1, y + 0.1, n - 0.2, n - 0.2, 12, '#ddba7b', '#825d34', '#5e4228');
              r.roof(x, y, n, n, 26, 12, '#807663');
              for (let i = 0; i < 4; i++)
                  r.line(p(x + i * 0.5, y + n, 12), p(x + i * 0.5, y + n / 2, 38), i % 2 ? '#cbb889' : '#547b74', 3);
              r.banner(x + 0.2, y + 0.3, 39, s.time);
              return;
          }
          if (type === 'siege') {
              r.ground(x, y, n, n, '#a8946e');
              r.prism(x + 0.2, y + 0.2, n - 0.4, n - 0.4, 14, '#b69b6d', '#977a4f', '#78603e');
              r.roof(x + 0.05, y + 0.05, n - 0.1, n - 0.1, 20, 34, '#76674c');
              for (const [a, c] of [
                  [0.1, 0.1],
                  [2.7, 0.1],
                  [0.1, 2.7],
                  [2.7, 2.7],
              ])
                  r.line(p(x + a, y + c), p(x + a, y + c, 34), '#7e643e', 3);
              const q = p(x + 1.5, y + 2.4);
              r.ellipse(q.x, q.y, 12, 5, '#6b5539');
              r.line({ x: q.x - 10 * z, y: q.y }, { x: q.x + 8 * z, y: q.y - 23 * z }, '#c0a477', 4);
              r.banner(x + 0.4, y + 0.4, 56, s.time);
              return;
          }
          const h = type === 'granary' ? 31 : type === 'armory' ? 34 : type === 'inn' ? 35 : 25;
          r.prism(x + 0.13, y + 0.18, n - 0.26, n - 0.32, h, '#e4d0aa', '#bca273', '#9b8056');
          r.roof(x + 0.03, y + 0.05, n - 0.06, n - 0.1, type === 'granary' ? 26 : 18, h, type === 'armory'
              ? '#747367'
              : type === 'inn'
                  ? '#9d6040'
                  : type === 'tanner'
                      ? '#b49968'
                      : '#916d46');
          (0, architecture_js_1.archedDoor)(r, x + n * 0.6, y + n - 0.11, 0, 0.37, 18);
          (0, architecture_js_1.windowOpening)(r, x + 0.4, y + n - 0.11, 13, 'front', true);
          (0, architecture_js_1.windowOpening)(r, x + n - 0.12, y + 0.75, 14, 'right', true);
          if (['blacksmith', 'armorer', 'bakery', 'brewery'].includes(type)) {
              r.prism(x + n - 0.5, y + 0.45, 0.32, 0.4, h + 27, '#bfa67b', '#a1845c', '#866945');
              const q = p(x + n - 0.35, y + 0.6, h + 33);
              for (let i = 0; !b.fire && !b.paused && b.active !== 0 && i < 3; i++)
                  r.ellipse(q.x + Math.sin(s.time + i) * 3 * z, q.y - (i * 7 + ((s.time * 8) % 7)) * z, 4 + i * 2, 3 + i * 1.6, '#655e4b20');
              if (type === 'blacksmith' || type === 'armorer') {
                  r.prism(x + 0.1, y + n - 0.2, 0.6, 0.45, 6, '#7c7766', '#5d5b50', '#494d43');
                  const q = p(x + 0.4, y + n - 0.1, 9);
                  if (!b.fire && !b.paused && b.active !== 0)
                      r.ellipse(q.x, q.y, 3, 2, '#e29b47');
              }
          }
          if (type === 'mill') {
              r.tower(x + 0.7, y + 0.6, 0.9, 54, null);
              const q = p(x + 1.15, y + 1.1, 65), a = !b.fire && !b.paused && b.active !== 0 ? s.time * 0.7 : 0;
              for (let i = 0; i < 4; i++) {
                  const v = a + (i * Math.PI) / 2;
                  r.line(q, { x: q.x + Math.cos(v) * 30 * z, y: q.y + Math.sin(v) * 30 * z }, '#715c3c', 3);
                  r.line({ x: q.x + Math.cos(v) * 10 * z, y: q.y + Math.sin(v) * 10 * z }, { x: q.x + Math.cos(v) * 28 * z + 5 * z, y: q.y + Math.sin(v) * 28 * z }, '#d8c89b', 5);
              }
          }
          if (['fletcher', 'poleturner', 'armory'].includes(type)) {
              for (let i = 0; i < 4; i++)
                  r.line(p(x + 0.25 + i * 0.28, y + n, 7), p(x + 0.25 + i * 0.28, y + n, 26), '#7d6441', 2);
          }
          if (type === 'inn') {
              r.banner(x + 0.4, y + 0.3, h + 20, s.time);
              for (let i = 0; i < 3; i++) {
                  const q = p(x + 0.2 + i * 0.4, y + n);
                  r.ellipse(q.x, q.y, 6, 5, '#88643c');
              }
          }
          if (type === 'tanner')
              r.poly([p(x, y + n, 6), p(x + 0.7, y + n, 6), p(x + 0.7, y + n, 24), p(x, y + n, 24)], '#ac7b49');
      }
      function facadeDetails(r, b, s) {
          const { x, y, type } = b, n = index_js_1.TYPES[type].size, z = r.camera.zoom, p = (u, v, h = 0) => r.project(x + u, y + v, h);
          if (type === 'wall') {
              if (z > 0.6) {
                  (0, architecture_js_1.arrowLoop)(r, x + 0.52, y + 1.01, 21);
                  r.line(p(0.03, 1, 29), p(0.97, 1, 29), '#eee0b7', 1.2);
              }
          }
          if (type === 'market') {
              for (let i = 0; i < 4; i++) {
                  const a = p(i * 0.5, 2, 23), c = p((i + 1) * 0.5, 2, 23);
                  r.poly([a, c, { x: c.x, y: c.y + 4 * z }, { x: a.x, y: a.y + 4 * z }], i % 2 ? '#a35c36' : '#d8c291');
              }
              r.line(p(0, 2, 22), p(2, 2, 22), '#564630', 1.5);
              (0, props_js_1.pot)(r, x + 0.2, y + 1.95);
              (0, props_js_1.pot)(r, x + 0.5, y + 2);
              (0, props_js_1.sack)(r, x + 1.6, y + 1.98);
              (0, props_js_1.crate)(r, x + 1.72, y + 0.08, 0.3, 8);
          }
          else if (type === 'lumber') {
              (0, props_js_1.logPile)(r, x + 0.12, y + 0.62);
              (0, props_js_1.cart)(r, x + 0.85, y + 1.6);
              r.line(p(0.5, 1.3, 6), p(0.5, 1.3, 23), '#5f5139', 1.5);
          }
          else if (type === 'quarry') {
              (0, props_js_1.cart)(r, x + 1.1, y + 1.5);
              r.line(p(0.3, 0.3, 48), p(1.6, 0.3, 18), '#aa8a53', 1.2);
              (0, props_js_1.crate)(r, x + 0.1, y + 1.6, 0.3, 7);
          }
          else if (type === 'farm') {
              r.tree(x + 0.4, y + 1.2, s.time);
              r.tree(x + 0.2, y + 2.2, s.time);
              (0, props_js_1.sack)(r, x + 2.55, y + 0.5);
              r.line(p(0, 2.95, 3), p(2.9, 2.95, 3), '#8c7749', 1.2);
          }
          else if (type === 'wheatfarm') {
              (0, props_js_1.sack)(r, x + 2.75, y + 2.6);
              (0, props_js_1.sack)(r, x + 2.45, y + 2.65);
              r.line(p(0.08, 0, 5), p(0.08, 3, 5), '#a18e55', 1.6);
          }
          else if (type === 'hopsfarm') {
              for (let i = 0.3; i < n; i += 0.6) {
                  r.line(p(i, 0.18, 0), p(i, 0.18, 24), '#a58b56', 1.3);
                  r.line(p(i, 2.8, 0), p(i, 2.8, 24), '#a58b56', 1.3);
                  r.line(p(i, 0.18, 23), p(i, 2.8, 23), '#718253', 1.5);
              }
          }
          else if (type === 'stockpile') {
              (0, props_js_1.logPile)(r, x + 0.1, y + 0.3);
              (0, props_js_1.crate)(r, x + 1.1, y + 0.4, 0.5, 15);
              (0, props_js_1.barrel)(r, x + 1.6, y + 1.5);
              (0, props_js_1.sack)(r, x + 0.7, y + 1.6);
          }
          else if (type === 'granary') {
              for (let i = 0; i < 4; i++)
                  (0, props_js_1.sack)(r, x + 0.25 + i * 0.35, y + n - 0.03);
              r.line(p(0.1, n - 0.1, 5), p(n - 0.1, n - 0.1, 5), '#73593c', 3);
          }
          else if (type === 'brewery' || type === 'inn') {
              (0, props_js_1.barrel)(r, x + 0.1, y + n - 0.03, 13);
              (0, props_js_1.barrel)(r, x + 0.45, y + n + 0.02, 11);
              (0, props_js_1.barrel)(r, x + 0.28, y + n - 0.3, 10);
              if (type === 'inn') {
                  const sign = p(1.6, n, 28);
                  r.line(sign, { x: sign.x, y: sign.y + 9 * z }, '#5d4b30', 1);
                  r.poly([
                      { x: sign.x - 5 * z, y: sign.y + 7 * z },
                      { x: sign.x + 5 * z, y: sign.y + 7 * z },
                      { x: sign.x + 5 * z, y: sign.y + 16 * z },
                      { x: sign.x - 5 * z, y: sign.y + 16 * z },
                  ], '#815d36', '#d1ac68');
                  r.ellipse(sign.x, sign.y + 11 * z, 2.4, 3, '#d3b678');
              }
          }
          else if (type === 'bakery') {
              (0, props_js_1.sack)(r, x + 0.1, y + n - 0.02);
              (0, props_js_1.sack)(r, x + 0.42, y + n + 0.03);
              const q = p(1.25, n, 6);
              r.ellipse(q.x, q.y, 7, 3, '#aa8148');
              for (let i = 0; i < 3; i++)
                  r.ellipse(q.x + (i - 1) * 4 * z, q.y - 1 * z, 2.5, 1.8, '#d8b871');
          }
          else if (type === 'blacksmith' || type === 'armorer') {
              const furnace = p(0.55, n - 0.1, 9);
              r.ellipse(furnace.x, furnace.y, 6, 8, '#40372b');
              if (!b.fire && !b.paused && (b.active ?? 1) > 0.1) {
                  r.ellipse(furnace.x, furnace.y + 2 * z, 4, 4, '#b6622e');
                  r.ellipse(furnace.x + Math.sin(s.time * 7) * z, furnace.y + 2 * z, 2.5, 3, '#f0bc59');
              }
              r.prism(x + 0.05, y + n - 0.07, 0.48, 0.28, 5, '#7b7c70', '#4f554c', '#373e36', 6);
              r.line(p(0.08, n + 0.1, 12), p(0.5, n + 0.1, 12), '#d8d1b3', 2);
              (0, props_js_1.crate)(r, x + 1.45, y + n - 0.15, 0.32, 8);
          }
          else if (type === 'fletcher') {
              for (let i = 0; i < 3; i++) {
                  const q = p(0.3 + i * 0.3, n, 13);
                  const c = r.ctx;
                  c.beginPath();
                  c.arc(q.x, q.y, 7 * z, -1.3, 1.3);
                  c.strokeStyle = '#715739';
                  c.lineWidth = 1.5 * z;
                  c.stroke();
                  r.line({ x: q.x + 2 * z, y: q.y - 7 * z }, { x: q.x + 2 * z, y: q.y + 7 * z }, '#e0d2a7', 0.5);
              }
              (0, props_js_1.crate)(r, x + 1.5, y + n - 0.2, 0.3, 9);
          }
          else if (type === 'poleturner') {
              for (let i = 0; i < 5; i++) {
                  const q = p(0.25 + i * 0.16, n, 4);
                  r.line(q, { x: q.x + 3 * z, y: q.y - 26 * z }, '#9c7b4b', 1.5);
                  r.line({ x: q.x + 3 * z, y: q.y - 24 * z }, { x: q.x + 3 * z, y: q.y - 29 * z }, '#c9c9b4', 1.8);
              }
          }
          else if (type === 'tanner') {
              (0, props_js_1.pot)(r, x + 0.2, y + n);
              (0, props_js_1.pot)(r, x + 0.5, y + n);
              (0, props_js_1.barrel)(r, x + 1.65, y + n - 0.1, 8);
          }
          else if (type === 'stable') {
              (0, props_js_1.logPile)(r, x + 0.1, y + 2.5);
              (0, props_js_1.sack)(r, x + 2.8, y + 2.5);
              r.line(p(0.05, n - 0.05, 11), p(2.5, n - 0.05, 11), '#b39a68', 1.5);
          }
          else if (type === 'armory' || type === 'barracks') {
              const q = p(0.3, n - 0.05, 17);
              r.poly([
                  { x: q.x - 4 * z, y: q.y - 6 * z },
                  { x: q.x + 4 * z, y: q.y - 6 * z },
                  { x: q.x + 4 * z, y: q.y + 2 * z },
                  { x: q.x, y: q.y + 7 * z },
                  { x: q.x - 4 * z, y: q.y + 2 * z },
              ], (0, drawing_js_1.teamColor)(b.team), '#dac394');
              r.line({ x: q.x, y: q.y - 5 * z }, { x: q.x, y: q.y + 5 * z }, '#dbbd74', 1.1);
          }
          else if (type === 'mercenary') {
              (0, props_js_1.pot)(r, x + 0.15, y + 1.8);
              (0, props_js_1.crate)(r, x + 1.55, y + 0.2, 0.3, 8);
              r.line(p(0, 2, 2), p(0, 1, 26), '#d6c697', 0.7);
          }
          else if (type === 'siege') {
              (0, props_js_1.logPile)(r, x + 0.15, y + 2.1);
              const q = p(2.3, 2.55, 8);
              r.ctx.beginPath();
              r.ctx.ellipse(q.x, q.y, 10 * z, 12 * z, 0, 0, Math.PI * 2);
              r.ctx.strokeStyle = '#9d7d49';
              r.ctx.lineWidth = 3 * z;
              r.ctx.stroke();
              for (let i = 0; i < 6; i++) {
                  const a = (i * Math.PI) / 3;
                  r.line(q, { x: q.x + Math.cos(a) * 9 * z, y: q.y + Math.sin(a) * 11 * z }, '#6c5635', 1.3);
              }
              (0, props_js_1.crate)(r, x + 2.5, y + 0.2, 0.35, 9);
          }
          else if (type === 'chapel') {
              (0, architecture_js_1.archedDoor)(r, x + 1.2, y + 2.66, 0, 0.52, 25);
              const q = p(1.25, 2.67, 47);
              r.ellipse(q.x, q.y, 6, 7, '#796d4d');
              r.ellipse(q.x, q.y, 4.5, 5.5, '#6d8b85');
              r.line({ x: q.x - 4 * z, y: q.y }, { x: q.x + 4 * z, y: q.y }, '#d7bd7b', 1);
              r.line({ x: q.x, y: q.y - 5 * z }, { x: q.x, y: q.y + 5 * z }, '#d7bd7b', 1);
          }
          else if (type === 'ironmine') {
              (0, props_js_1.cart)(r, x + 0.3, y + 1.45);
              (0, props_js_1.crate)(r, x + 1.5, y + 1.4, 0.3, 7);
          }
          else if (type === 'pitchrig') {
              (0, props_js_1.barrel)(r, x + 0.3, y + 1.6, 10);
              (0, props_js_1.barrel)(r, x + 0.65, y + 1.6, 10);
              r.line(p(0.3, 0.2, 42), p(1.5, 0.2, 12), '#b39b66', 1);
          }
          if (b.hp < index_js_1.TYPES[type].hp * 0.78 &&
              z > 0.5 &&
              !['farm', 'wheatfarm', 'hopsfarm', 'garden', 'moat', 'pitchtrap', 'stockpile', 'well'].includes(type)) {
              const q = p(n * 0.73, n - 0.08, 22), f = 1 - b.hp / index_js_1.TYPES[type].hp;
              r.line(q, { x: q.x - 4 * z, y: q.y + 6 * z }, '#655039', 1.3);
              r.line({ x: q.x - 4 * z, y: q.y + 6 * z }, { x: q.x + 2 * z, y: q.y + 12 * z }, '#6a543b', 1.1);
              if (f > 0.55) {
                  r.line({ x: q.x + 2 * z, y: q.y + 12 * z }, { x: q.x - 2 * z, y: q.y + 20 * z }, '#5e4934', 1.5);
                  for (let i = 0; i < 3; i++)
                      r.prism(x + n * 0.5 + i * 0.2, y + n - 0.05, 0.14, 0.12, 3, '#d5c49d', '#88633f', '#594832');
              }
          }
      }
      
    },
    "js/client/render/environment-geometry.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.environmentNoise = void 0;
      exports.smoothNoise = smoothNoise;
      exports.viewportBounds = viewportBounds;
      exports.regionContours = regionContours;
      const environmentNoise = (x, y) => {
          const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
          return n - Math.floor(n);
      };
      exports.environmentNoise = environmentNoise;
      function smoothNoise(x, y) {
          const ix = Math.floor(x), iy = Math.floor(y), tx = x - ix, ty = y - iy, sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
          const a = (0, exports.environmentNoise)(ix, iy) * (1 - sx) + (0, exports.environmentNoise)(ix + 1, iy) * sx, b = (0, exports.environmentNoise)(ix, iy + 1) * (1 - sx) + (0, exports.environmentNoise)(ix + 1, iy + 1) * sx;
          return a * (1 - sy) + b * sy;
      }
      function viewportBounds(inverse, width, height, size, margin = 140) {
          const corners = [
              inverse(-margin, -margin),
              inverse(width + margin, -margin),
              inverse(width + margin, height + margin),
              inverse(-margin, height + margin),
          ];
          return {
              minX: Math.max(0, Math.floor(Math.min(...corners.map((p) => p.x)))),
              minY: Math.max(0, Math.floor(Math.min(...corners.map((p) => p.y)))),
              maxX: Math.min(size - 1, Math.ceil(Math.max(...corners.map((p) => p.x)))),
              maxY: Math.min(size - 1, Math.ceil(Math.max(...corners.map((p) => p.y)))),
          };
      }
      function regionContours(size, contains, bounds = null) {
          const minX = bounds ? Math.max(0, bounds.minX) : 0;
          const minY = bounds ? Math.max(0, bounds.minY) : 0;
          const maxX = bounds ? Math.min(size - 1, bounds.maxX) : size - 1;
          const maxY = bounds ? Math.min(size - 1, bounds.maxY) : size - 1;
          const edges = new Map();
          const add = (a, b) => {
              const key = `${a.x},${a.y}`;
              const ends = edges.get(key);
              if (ends)
                  ends.push(b);
              else
                  edges.set(key, [b]);
          };
          const inside = (x, y) => x >= minX && y >= minY && x <= maxX && y <= maxY && contains(x, y);
          for (let y = minY; y <= maxY; y++)
              for (let x = minX; x <= maxX; x++) {
                  if (!inside(x, y))
                      continue;
                  if (!inside(x, y - 1))
                      add({ x, y }, { x: x + 1, y });
                  if (!inside(x + 1, y))
                      add({ x: x + 1, y }, { x: x + 1, y: y + 1 });
                  if (!inside(x, y + 1))
                      add({ x: x + 1, y: y + 1 }, { x, y: y + 1 });
                  if (!inside(x - 1, y))
                      add({ x, y: y + 1 }, { x, y });
              }
          const loops = [];
          let remaining = Math.max(1, (maxX - minX + 1) * (maxY - minY + 1) * 4);
          const takeNext = (key, previous) => {
              const ends = edges.get(key);
              if (!ends?.length)
                  return null;
              const [cx, cy] = key.split(',').map(Number);
              let chosen = 0;
              if (previous && ends.length > 1) {
                  const inX = cx - previous.x, inY = cy - previous.y;
                  const rank = (point) => {
                      const outX = point.x - cx, outY = point.y - cy;
                      const cross = inX * outY - inY * outX;
                      const dot = inX * outX + inY * outY;
                      // For clockwise cell edges in canvas coordinates, positive cross is a right turn.
                      return cross > 0 ? 0 : dot > 0 ? 1 : cross < 0 ? 2 : 3;
                  };
                  let best = 4;
                  for (let i = 0; i < ends.length; i++) {
                      const value = rank(ends[i]);
                      if (value < best) {
                          best = value;
                          chosen = i;
                      }
                  }
              }
              const next = ends.splice(chosen, 1)[0];
              if (!ends.length)
                  edges.delete(key);
              return next;
          };
          while (edges.size && remaining > 0) {
              const first = edges.keys().next().value;
              if (first === undefined)
                  break;
              const [x, y] = first.split(',').map(Number);
              const start = { x, y };
              const loop = [start];
              let previous = null;
              let current = start;
              let currentKey = first;
              while (remaining-- > 0) {
                  const next = takeNext(currentKey, previous);
                  if (!next)
                      break;
                  previous = current;
                  current = next;
                  currentKey = `${next.x},${next.y}`;
                  if (currentKey === first)
                      break;
                  loop.push(next);
              }
              if (loop.length >= 4)
                  loops.push(loop);
          }
          return loops;
      }
      
    },
    "js/client/render/environment.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.EnvironmentScene = void 0;
      const index_js_1 = require("../../game/index.js");
      const drawing_js_1 = require("./drawing.js");
      const environment_geometry_js_1 = require("./environment-geometry.js");
      const sprites = new Map();
      const MAX_SPRITE_CACHE = 96;
      const DEFAULT_SPRITE_CACHE = 64;
      const MAX_ENVIRONMENT_CHUNKS = 32;
      function polygon(c, points, fill) {
          c.beginPath();
          points.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y)));
          c.closePath();
          c.fillStyle = fill;
          c.fill();
      }
      function ellipse(c, x, y, rx, ry, color) {
          c.beginPath();
          c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
          c.fillStyle = color;
          c.fill();
      }
      function softEllipse(c, x, y, rx, ry, alpha = 0.82) {
          c.save();
          c.translate(x, y);
          c.scale(1, ry / Math.max(1, rx));
          const gradient = c.createRadialGradient(0, 0, rx * 0.08, 0, 0, rx);
          gradient.addColorStop(0, `rgba(30,23,15,${alpha})`);
          gradient.addColorStop(0.56, `rgba(30,23,15,${alpha * 0.72})`);
          gradient.addColorStop(1, 'rgba(30,23,15,0)');
          c.fillStyle = gradient;
          c.beginPath();
          c.arc(0, 0, rx, 0, Math.PI * 2);
          c.fill();
          c.restore();
      }
      function palm(c, variant, shadows = true, soft = false) {
          const base = { x: 65, y: 108 }, height = 55 + (0, environment_geometry_js_1.environmentNoise)(variant, 4) * 22, tip = { x: base.x - 5 + (0, environment_geometry_js_1.environmentNoise)(variant, 5) * 7, y: base.y - height }, lean = (0, environment_geometry_js_1.environmentNoise)(variant, 12) * 7;
          if (shadows) {
              if (soft) softEllipse(c, 78, 114, 36, 9.5, 0.82);
              else ellipse(c, 78, 114, 36, 9.5, '#1e170fd0');
          }
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(base.x, base.y);
          c.quadraticCurveTo(base.x + lean, base.y - height * 0.4, tip.x, tip.y);
          c.strokeStyle = '#070604';
          c.lineWidth = 6.4;
          c.stroke();
          c.strokeStyle = '#ffe1a0';
          c.lineWidth = 2.2;
          c.stroke();
          for (let i = 5; i < height; i += 4) {
              const t = i / height, x = base.x + (tip.x - base.x) * t + Math.sin(t * Math.PI) * lean * 0.45, y = base.y - i;
              c.strokeStyle = i % 8 < 4 ? '#100a06f2' : '#ffe8a6e8';
              c.lineWidth = 1;
              c.beginPath();
              c.moveTo(x - 2, y);
              c.lineTo(x + 2, y - 1.6);
              c.stroke();
          }
          for (let i = 0; i < 11; i++) {
              const angle = (i / 11) * Math.PI * 2 + variant * 0.33, length = 25 + (0, environment_geometry_js_1.environmentNoise)(variant + i, 9) * 14, dx = Math.cos(angle) * length, dy = Math.sin(angle) * length * 0.35, end = { x: tip.x + dx, y: tip.y + dy + 12 }, mid = { x: tip.x + dx * 0.6, y: tip.y + dy * 0.6 - 9 };
              c.beginPath();
              c.moveTo(tip.x, tip.y);
              c.quadraticCurveTo(mid.x, mid.y, end.x, end.y);
              c.strokeStyle = i % 3 === 0 ? '#031007' : i % 2 ? '#0c3517' : '#c6e75b';
              c.lineWidth = 2.5;
              c.stroke();
              for (let k = 1; k <= 8; k++) {
                  const t = k / 9, px = (1 - t) * (1 - t) * tip.x + 2 * (1 - t) * t * mid.x + t * t * end.x, py = (1 - t) * (1 - t) * tip.y + 2 * (1 - t) * t * mid.y + t * t * end.y, leaf = (1 - t) * 8 + 2, sign = dx < 0 ? -1 : 1;
                  c.beginPath();
                  c.moveTo(px, py);
                  c.quadraticCurveTo(px + sign * leaf * 0.4, py + leaf * 0.4, px + sign * leaf * 0.45, py + leaf + 2);
                  c.strokeStyle = i % 2 ? '#051d0c' : '#f5ff8b';
                  c.lineWidth = 1.3;
                  c.stroke();
                  c.beginPath();
                  c.moveTo(px, py);
                  c.lineTo(px - sign * leaf * 0.8, py + leaf * 0.5 + 1);
                  c.strokeStyle = '#04130b';
                  c.lineWidth = 1.1;
                  c.stroke();
              }
              c.beginPath();
              c.moveTo(tip.x, tip.y);
              c.quadraticCurveTo(mid.x, mid.y, end.x, end.y);
              c.strokeStyle = '#fff8c6';
              c.lineWidth = 0.85;
              c.stroke();
          }
          ellipse(c, tip.x, tip.y + 5, 4, 3, '#402514');
          for (let i = 0; i < 4; i++)
              ellipse(c, tip.x - 3 + i * 2, tip.y + 7 + (i % 2) * 2, 1.7, 2.2, '#bd7b3c');
      }
      function boulder(c, x, y, w, h, seed, ore) {
          const base = [
              { x: x - w * 0.5, y: y - h * 0.08 },
              { x: x - w * 0.36, y: y + h * 0.23 },
              { x: x + w * 0.14, y: y + h * 0.28 },
              { x: x + w * 0.5, y: y + h * 0.03 },
              { x: x + w * 0.41, y: y - h * 0.27 },
              { x: x - w * 0.07, y: y - h * 0.43 },
          ], cap = [
              { x: x - w * 0.32, y: y - h * 0.57 },
              { x: x - w * 0.1, y: y - h * (0.86 + (0, environment_geometry_js_1.environmentNoise)(seed, 3) * 0.12) },
              { x: x + w * 0.23, y: y - h * 0.72 },
              { x: x + w * 0.33, y: y - h * 0.31 },
          ];
          const colors = ore
              ? ['#12251d', '#91a878', '#0d1d16', '#cbd19a', '#fff1be', '#20382b']
              : ['#49301f', '#c39a5d', '#302013', '#e4bf79', '#fff5d8', '#50341f'];
          polygon(c, [base[0], base[1], cap[0]], colors[0]);
          polygon(c, [base[1], base[2], cap[3], cap[0]], colors[1]);
          polygon(c, [base[2], base[3], base[4], cap[3]], colors[2]);
          polygon(c, [base[0], cap[0], cap[1], base[5]], colors[3]);
          polygon(c, cap, colors[4]);
          polygon(c, [cap[2], base[4], cap[3]], colors[5]);
          c.strokeStyle = ore ? '#ffe19cff' : '#fff9e6';
          c.lineWidth = 0.8;
          c.beginPath();
          c.moveTo(x - w * 0.3, y - h * 0.1);
          c.lineTo(x - w * 0.03, y - h * 0.4);
          c.lineTo(x + w * 0.27, y - h * 0.24);
          c.stroke();
          if (ore)
              for (let i = 0; i < 5; i++) {
                  const a = x - w * 0.25 + (0, environment_geometry_js_1.environmentNoise)(seed + i, 2) * w * 0.6, b = y - h * 0.15 - (0, environment_geometry_js_1.environmentNoise)(seed + i, 3) * h * 0.5;
                  polygon(c, [
                      { x: a, y: b },
                      { x: a + 4, y: b - 3 },
                      { x: a + 7, y: b + 1 },
                      { x: a + 2, y: b + 3 },
                  ], i % 2 ? '#9a4f2b' : '#f0ad58');
              }
          else {
              c.strokeStyle = '#1a100bf5';
              c.lineWidth = 0.9;
              c.beginPath();
              c.moveTo(x - w * 0.1, y - h * 0.6);
              c.lineTo(x + w * 0.04, y - h * 0.25);
              c.lineTo(x + w * 0.2, y + h * 0.05);
              c.stroke();
          }
      }
      function rocks(c, variant, ore, shadows = true, soft = false) {
          if (shadows) {
              if (soft) softEllipse(c, 64, 103, 37, 10.5, 0.84);
              else ellipse(c, 64, 103, 37, 10.5, '#1e170fd6');
          }
          // One cluster shadow only: individual boulder shadows previously stacked into a dark double edge.
          boulder(c, 48, 97, 33, 10 + (0, environment_geometry_js_1.environmentNoise)(variant, 3) * 5, variant + 0.1, ore);
          boulder(c, 72, 96, 43, 14 + (0, environment_geometry_js_1.environmentNoise)(variant, 5) * 8, variant + 0.3, ore);
          boulder(c, 60, 106, 22, 7, variant + 0.6, ore);
          for (let i = 0; i < 7; i++) {
              const x = 34 + (0, environment_geometry_js_1.environmentNoise)(variant + i, 7) * 59, y = 100 + (0, environment_geometry_js_1.environmentNoise)(variant + i, 9) * 12;
              polygon(c, [
                  { x, y },
                  { x: x + 3, y: y - 2 },
                  { x: x + 5, y: y + 1 },
                  { x: x + 1, y: y + 2 },
              ], ore ? '#765034' : '#f0dfba');
          }
      }
      function foliage(c, kind, variant, shadows = true, soft = false) {
          const dry = kind === 'dryshrub', reeds = kind === 'reeds';
          if (shadows) {
              if (soft) softEllipse(c, 65, 110, reeds ? 15 : 12, 4, 0.76);
              else ellipse(c, 65, 110, reeds ? 15 : 12, 4, '#1e170fc0');
          }
          const count = reeds ? 12 : kind === 'tuft' ? 6 : 10;
          for (let i = 0; i < count; i++) {
              const x = 57 + (0, environment_geometry_js_1.environmentNoise)(variant * 5 + i, 7) * 16, y = 109 + (0, environment_geometry_js_1.environmentNoise)(i, variant) * 3, height = (reeds ? 17 : kind === 'tuft' ? 7 : 11) + (0, environment_geometry_js_1.environmentNoise)(variant + i, 3) * (reeds ? 17 : 9), bend = ((0, environment_geometry_js_1.environmentNoise)(i, variant + 3) - 0.5) * 15;
              c.beginPath();
              c.moveTo(x, y);
              c.quadraticCurveTo(x + bend * 0.2, y - height * 0.7, x + bend, y - height);
              c.strokeStyle = dry ? '#1e1007' : i % 3 === 0 ? '#f7ff81' : i % 2 ? '#28691b' : '#061b0b';
              c.lineWidth = reeds ? 1.2 : 1.85;
              c.stroke();
              if (reeds && i % 3 === 0) {
                  c.strokeStyle = '#6a5835';
                  c.lineWidth = 2;
                  c.beginPath();
                  c.moveTo(x + bend, y - height);
                  c.lineTo(x + bend * 0.9, y - height + 5);
                  c.stroke();
              }
              if (kind === 'shrub' || dry) {
                  ellipse(c, x + bend, y - height * 0.7, 3, 1.8, dry ? '#3d250e' : '#061f0b');
                  ellipse(c, x + bend - 2, y - height * 0.5, 3.5, 1.5, dry ? '#ffe08a' : '#f6ff8c');
              }
          }
      }
      function pitch(c, variant) {
          const points = [];
          for (let i = 0; i < 14; i++) {
              const a = (i / 14) * Math.PI * 2, r = 19 + (0, environment_geometry_js_1.environmentNoise)(variant + i, 12) * 8;
              points.push({ x: 65 + Math.cos(a) * r, y: 105 + Math.sin(a) * r * 0.36 });
          }
          polygon(c, points, '#211b15');
          polygon(c, points.map((p) => ({ x: 65 + (p.x - 65) * 0.84, y: 105 + (p.y - 105) * 0.78 })), '#050c09');
          ellipse(c, 63, 102, 15, 3, '#14231da0');
          for (let i = 0; i < 3; i++)
              ellipse(c, 56 + i * 7, 105 + (i % 2), 2, 1, '#e1e2b5b8');
      }
      function spriteFor(kind, variant, shadows = true, soft = false) {
          const key = `${kind}:${variant}:${shadows ? 1 : 0}:${soft ? 1 : 0}`;
          const cached = sprites.get(key);
          if (cached) {
              sprites.delete(key);
              sprites.set(key, cached);
              return cached;
          }
          const scale = 1.25;
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(132 * scale);
          canvas.height = Math.round(132 * scale);
          const c = canvas.getContext('2d');
          if (!c)
              throw Error('Canvas2D unavailable');
          c.scale(scale, scale);
          if (kind === 'palm')
              palm(c, variant, shadows, soft);
          else if (kind === 'rock' || kind === 'ore')
              rocks(c, variant, kind === 'ore', shadows, soft);
          else if (kind === 'pitch')
              pitch(c, variant);
          else
              foliage(c, kind, variant, shadows, soft);
          const sprite = { canvas, scale, anchorX: 65 * scale, anchorY: 108 * scale };
          sprites.set(key, sprite);
          const spriteLimit = soft ? MAX_SPRITE_CACHE : DEFAULT_SPRITE_CACHE;
          while (sprites.size > spriteLimit)
              sprites.delete(sprites.keys().next().value);
          return sprite;
      }
      class EnvironmentScene {
          buckets = new Map();
          size;
          stride;
          generated = new Set();
          map;
          constructor(map = index_js_1.SMALL_MAP) {
              this.size = map.width;
              this.stride = Math.ceil(map.width / 8);
              this.map = map;
          }
          generate(bx, by) {
              const key = by * this.stride + bx;
              if (this.generated.has(key))
                  return;
              this.generated.add(key);
              const map = this.map;
              const bucket = [];
              this.buckets.set(key, bucket);
              const add = (kind, x, y, variant) => {
                  bucket.push({ kind, x: x + 0.5, y: y + 0.5, variant });
              };
              for (let y = by * 8; y < Math.min(map.height, (by + 1) * 8); y++)
                  for (let x = bx * 8; x < Math.min(map.width, (bx + 1) * 8); x++) {
                      const t = (0, index_js_1.terrain)(x, y, map), h = (0, environment_geometry_js_1.environmentNoise)(x, y), variant = Math.floor((0, environment_geometry_js_1.environmentNoise)(y + 11, x + 9) * 9);
                      if (t === 'trees')
                          add('palm', x, y, variant);
                      else if (t === 'stone' && h > 0.54)
                          add('rock', x, y, variant);
                      else if (t === 'iron' && h > 0.5)
                          add('ore', x, y, variant);
                      else if (t === 'pitch' && h > 0.25)
                          add('pitch', x, y, variant);
                      else if (t === 'grass' && h > 0.57)
                          add(h > 0.82 ? 'shrub' : 'tuft', x, y, variant);
                      else if (t === 'sand' && h > 0.972)
                          add('dryshrub', x, y, variant);
                      if (t === 'water')
                          add('water', x, y, variant);
                      else if (t !== 'trees' &&
                          t !== 'stone' &&
                          t !== 'iron' &&
                          h > 0.48 &&
                          [
                              [1, 0],
                              [-1, 0],
                              [0, 1],
                              [0, -1],
                          ].some(([dx, dy]) => (0, index_js_1.terrain)(x + dx, y + dy, map) === 'water'))
                          add('reeds', x, y, variant);
                  }
          }
          visible(r, s) {
              const bounds = (0, environment_geometry_js_1.viewportBounds)((x, y) => r.inverse(x, y), r.width, r.height, this.size), visible = [];
              for (let by = Math.floor(bounds.minY / 8); by <= Math.floor(bounds.maxY / 8); by++)
                  for (let bx = Math.floor(bounds.minX / 8); bx <= Math.floor(bounds.maxX / 8); bx++) {
                      const chunkKey = by * this.stride + bx;
                      this.generate(bx, by);
                      const chunk = this.buckets.get(chunkKey);
                      if (chunk) {
                          this.buckets.delete(chunkKey);
                          this.buckets.set(chunkKey, chunk);
                      }
                      for (const item of chunk || []) {
                          if (item.x < bounds.minX ||
                              item.x > bounds.maxX + 1 ||
                              item.y < bounds.minY ||
                              item.y > bounds.maxY + 1 ||
                              (0, index_js_1.buildingAt)(s, Math.floor(item.x), Math.floor(item.y)))
                              continue;
                          const p = r.project(item.x, item.y);
                          if (p.x < -90 || p.x > r.width + 90 || p.y < -30 || p.y > r.height + 120)
                              continue;
                          visible.push(item);
                      }
                  }
              const minChunkX = Math.max(0, Math.floor(bounds.minX / 8) - 1);
              const maxChunkX = Math.min(this.stride - 1, Math.floor(bounds.maxX / 8) + 1);
              const minChunkY = Math.max(0, Math.floor(bounds.minY / 8) - 1);
              const maxChunkY = Math.min(Math.ceil(this.size / 8) - 1, Math.floor(bounds.maxY / 8) + 1);
              for (const key of this.buckets.keys()) {
                  const by = Math.floor(key / this.stride), bx = key - by * this.stride;
                  if (bx < minChunkX || bx > maxChunkX || by < minChunkY || by > maxChunkY) {
                      this.buckets.delete(key);
                      this.generated.delete(key);
                  }
              }
              const chunkLimit = r.lowGraphics ? 12 : MAX_ENVIRONMENT_CHUNKS;
              while (this.buckets.size > chunkLimit) {
                  const oldest = this.buckets.keys().next().value;
                  this.buckets.delete(oldest);
                  this.generated.delete(oldest);
              }
              return visible;
          }
          draw(r, item, time) {
              if (item.kind === 'water')
                  return;
              if (r.lowGraphics && item.kind !== 'palm' && item.variant % 2 === 1)
                  return;
              const sprite = spriteFor(item.kind, item.variant, r.lowGraphics ? false : r.shadowsEnabled !== false, r.superGraphics === true && r.shadowsEnabled !== false), p = r.project(item.x, item.y), z = r.camera.zoom, sway = item.kind === 'palm' ? Math.sin(time * 0.65 + item.x) * 0.4 : 0;
              r.ctx.drawImage(sprite.canvas, p.x - sprite.anchorX * z + sway * z, p.y - sprite.anchorY * z, (sprite.canvas.width / sprite.scale) * z, (sprite.canvas.height / sprite.scale) * z);
          }
          water(r, items, time) {
              if (r.lowGraphics) return;
              const c = r.ctx, z = r.camera.zoom;
              c.save();
              c.lineCap = 'round';
              for (const item of items) {
                  if (item.kind !== 'water' || item.variant % 3)
                      continue;
                  const p = r.project(item.x, item.y), phase = (time * 0.22 + (0, environment_geometry_js_1.environmentNoise)(item.x, item.y)) % 1, alpha = Math.sin(phase * Math.PI) * 0.23, spread = 5 + phase * 10;
                  c.strokeStyle = `rgba(205,241,218,${alpha})`;
                  c.lineWidth = 0.8 * z;
                  c.beginPath();
                  c.ellipse(p.x, p.y, spread * z, spread * 0.23 * z, -0.1, Math.PI * 0.1, Math.PI * 1.15);
                  c.stroke();
                  c.strokeStyle = `rgba(225,245,218,${alpha * 0.7})`;
                  c.beginPath();
                  c.moveTo(p.x - 5 * z, p.y - 2 * z);
                  c.quadraticCurveTo(p.x, p.y - 3 * z, p.x + 7 * z, p.y - 2 * z);
                  c.stroke();
                  if (r.superGraphics && item.variant % 9 === 0) {
                      c.strokeStyle = 'rgba(255,250,220,0.28)';
                      c.lineWidth = 0.55 * z;
                      c.beginPath();
                      c.moveTo(p.x - 3 * z, p.y + 1.5 * z);
                      c.quadraticCurveTo(p.x + 1 * z, p.y + 0.4 * z, p.x + 5 * z, p.y + 1.2 * z);
                      c.stroke();
                  }
              }
              c.restore();
          }
      }
      exports.EnvironmentScene = EnvironmentScene;
      
    },
    "js/client/render/combat-effects.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.drawCombatEffects = drawCombatEffects;
      const index_js_1 = require("../../game/index.js");
      const clock_js_1 = require("./clock.js");
      const clamp = (n) => Math.max(0, Math.min(1, n));
      function flight(start, end, t, arc) {
          return {
              x: start.x + (end.x - start.x) * t,
              y: start.y + (end.y - start.y) * t - Math.sin(t * Math.PI) * arc,
          };
      }
      function projectile(r, s, e) {
          if (e.tx === undefined || e.ty === undefined)
              return;
          const z = r.camera.zoom, c = r.ctx, t = clamp(1 - (e.life - ((0, clock_js_1.visualTime)(s) - s.time)) / e.max);
          const shooter = s.units.find((u) => Math.abs(u.x - e.x) < 0.7 && Math.abs(u.y - e.y) < 0.7);
          const tower = shooter?.garrisonId
              ? s.buildings.find((b) => b.id === shooter.garrisonId)
              : s.buildings.find((b) => b.type === 'tower' &&
                  Math.hypot(b.x + index_js_1.TYPES[b.type].size / 2 - e.x, b.y + index_js_1.TYPES[b.type].size / 2 - e.y) < 0.5);
          const stone = shooter !== undefined &&
              index_js_1.TROOPS[shooter.type].facility === 'siege' &&
              shooter.type !== 'ballista';
          const fire = shooter?.type === 'firethrower';
          const start = r.project(e.x, e.y, tower ? 91 : 18), end = r.project(e.tx, e.ty, 9), arc = (stone ? 58 : fire ? 24 : 30) * z;
          const p = flight(start, end, t, arc);
          if (p.x < -60 || p.x > r.width + 60 || p.y < -60 || p.y > r.height + 60)
              return;
          const previous = flight(start, end, Math.max(0, t - 0.025), arc), dx = p.x - previous.x, dy = p.y - previous.y, length = Math.hypot(dx, dy) || 1, ux = dx / length, uy = dy / length;
          c.save();
          const tail = z < 0.6 ? 2 : 4;
          for (let n = tail; n > 0; n--) {
              const a = flight(start, end, Math.max(0, t - n * 0.025), arc), b = flight(start, end, Math.max(0, t - (n - 1) * 0.025), arc);
              c.globalAlpha = (1 - n / (tail + 1)) * (fire ? 0.7 : 0.4);
              r.line(a, b, fire ? '#eea14a' : stone ? '#c0ac7c' : '#f5e5ad', stone ? 2.5 : 1.3);
          }
          c.globalAlpha = 1;
          if (stone) {
              const radius = (shooter?.type === 'trebuchet' ? 3.7 : 2.8) * z;
              r.poly([
                  { x: p.x - radius, y: p.y - 1.3 * radius },
                  { x: p.x + radius, y: p.y - radius * 0.4 },
                  { x: p.x + radius * 0.6, y: p.y + radius },
                  { x: p.x - radius, y: p.y + radius * 0.5 },
              ], '#727769', '#343c36');
              r.line({ x: p.x - radius * 0.6, y: p.y - radius }, { x: p.x + radius * 0.6, y: p.y - radius * 0.3 }, '#c1bd9c', 0.8);
          }
          else if (fire) {
              c.globalAlpha = 0.27;
              r.ellipse(p.x, p.y, 8, 5, '#e99039');
              c.globalAlpha = 0.9;
              r.ellipse(p.x, p.y, 3.2, 2.5, '#edac49');
              r.ellipse(p.x + ux * z, p.y + uy * z, 1.5, 1.5, '#fff0ab');
          }
          else {
              const back = { x: p.x - ux * 10 * z, y: p.y - uy * 10 * z };
              r.line(back, p, '#343d36', 2.6);
              r.line(back, p, '#e2cc8e', 1.1);
              if (z > 0.62) {
                  r.poly([
                      { x: p.x + ux * 2.4 * z, y: p.y + uy * 2.4 * z },
                      { x: p.x - ux * 1.7 * z - uy * 1.8 * z, y: p.y - uy * 1.7 * z + ux * 1.8 * z },
                      { x: p.x - ux * 1.7 * z + uy * 1.8 * z, y: p.y - uy * 1.7 * z - ux * 1.8 * z },
                  ], '#d7dfcc');
                  r.line(back, { x: back.x + (-ux * 2 - uy * 2) * z, y: back.y + (-uy * 2 + ux * 2) * z }, '#f2e3b6', 1);
              }
          }
          c.restore();
      }
      function impact(r, s, e) {
          const p = r.project(e.x, e.y), z = r.camera.zoom, c = r.ctx, t = clamp(1 - (e.life - ((0, clock_js_1.visualTime)(s) - s.time)) / e.max), fade = 1 - t;
          if (p.x < -30 || p.x > r.width + 30 || p.y < -30 || p.y > r.height + 30)
              return;
          c.save();
          c.globalAlpha = fade * 0.4;
          r.ellipse(p.x + 3 * z, p.y + z, 4 + t * 10, 2 + t * 3, '#8b7046');
          const particles = z < 0.6 ? 2 : 5;
          for (let n = 0; n < particles; n++) {
              const angle = n * 2.4 + e.x * 0.7 + e.y * 0.3, spread = (3 + t * 12) * z;
              c.globalAlpha = fade * (n % 2 ? 0.35 : 0.5);
              r.ellipse(p.x + Math.cos(angle) * spread, p.y + Math.sin(angle) * spread * 0.35 - t * 5 * z, 2.2 + t * 2.5, 1.6 + t, '#d2bb84');
          }
          if (z > 0.6 && t < 0.68) {
              c.globalAlpha = (1 - t / 0.68) * 0.9;
              for (let n = 0; n < 3; n++) {
                  const angle = -2.8 + n * 0.9 + Math.sin(e.x + e.y) * 0.3, reach = (4 + t * 18) * z;
                  const end = { x: p.x + Math.cos(angle) * reach, y: p.y - 7 * z + Math.sin(angle) * reach };
                  r.line({ x: end.x - Math.cos(angle) * 3 * z, y: end.y - Math.sin(angle) * 3 * z }, end, n % 2 ? '#d5dfc2' : '#f5d38c', 1);
              }
          }
          c.restore();
      }
      function drawCombatEffects(r, s) {
          for (let n = Math.max(0, s.effects.length - (r.lowGraphics ? 40 : 100)); n < s.effects.length; n++) {
              const effect = s.effects[n];
              if (!Number.isFinite(effect.max) || effect.max <= 0 || effect.life < 0)
                  continue;
              if (effect.type === 'arrow')
                  projectile(r, s, effect);
              else if (!r.lowGraphics)
                  impact(r, s, effect);
          }
      }
      
    },
    "js/client/render/terrain.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.TERRAIN_CHUNK_LIMIT = exports.TERRAIN_CHUNK_SIZE = void 0;
      exports.terrainContourBounds = terrainContourBounds;
      exports.terrainChunkBounds = terrainChunkBounds;
      exports.terrainRasterScale = terrainRasterScale;
      exports.drawTerrain = drawTerrain;
      const index_js_1 = require("../../game/index.js");
      const drawing_js_1 = require("./drawing.js");
      const environment_geometry_js_1 = require("./environment-geometry.js");
      const contourBounds = new WeakMap();
      function terrainContourBounds(points) {
          const cached = contourBounds.get(points);
          if (cached)
              return cached;
          const bounds = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
          for (const point of points) {
              const x = (point.x - point.y) * 32, y = (point.x + point.y) * 16;
              bounds.minX = Math.min(bounds.minX, x);
              bounds.maxX = Math.max(bounds.maxX, x);
              bounds.minY = Math.min(bounds.minY, y);
              bounds.maxY = Math.max(bounds.maxY, y);
          }
          contourBounds.set(points, bounds);
          return bounds;
      }
      function mapPerimeterPath(r) {
          const c = r.ctx, w = r.map.width, h = r.map.height;
          const p = [r.project(0, 0), r.project(w, 0), r.project(w, h), r.project(0, h)];
          c.beginPath();
          c.moveTo(p[0].x, p[0].y);
          c.lineTo(p[1].x, p[1].y);
          c.lineTo(p[2].x, p[2].y);
          c.lineTo(p[3].x, p[3].y);
          c.closePath();
      }
      function regionPath(r, points) {
          const c = r.ctx, p = points.map((point) => r.project(point.x, point.y));
          if (p.length < 3)
              return;
          const last = p[p.length - 1], first = p[0];
          c.beginPath();
          c.moveTo((last.x + first.x) / 2, (last.y + first.y) / 2);
          for (let i = 0; i < p.length; i++) {
              const a = p[i], b = p[(i + 1) % p.length];
              c.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
          }
          c.closePath();
      }
      function paintSand(r) {
          const c = r.ctx;
          c.save();
          mapPerimeterPath(r);
          c.clip();
          c.fillStyle = '#bd9258';
          c.fillRect(0, 0, r.width, r.height);
          // Deterministic, sparse grain is baked into the terrain chunk, not drawn per frame.
          // Batched paths keep the original cost low and avoid the old diagonal stripe pattern.
          const dark = new Path2D(), mid = new Path2D(), light = new Path2D(), flecks = [dark, mid, light];
          const grainNoise = (x, y, i, salt) => {
              let h = (Math.imul((x + salt) | 0, 0x45d9f3b) ^ Math.imul((y + i * 13) | 0, 0x27d4eb2d) ^ Math.imul((i + salt * 3) | 0, 0x165667b1)) >>> 0;
              h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
              h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
              return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
          };
          for (const { x, y, t } of r.tiles) {
              if (t !== 'sand')
                  continue;
              for (let i = 0; i < 5; i++) {
                  const nx = grainNoise(x, y, i, 19), ny = grainNoise(x, y, i, 73),
                    tone = grainNoise(x, y, i, 131),
                    q = r.project(x + 0.1 + nx * 0.8, y + 0.1 + ny * 0.8),
                    rx = 1.35 + tone * 1.5,
                    ry = 0.58 + tone * 0.62;
                  const path = flecks[tone > 0.76 ? 0 : tone > 0.36 ? 1 : 2];
                  path.moveTo(q.x + rx, q.y);
                  path.ellipse(q.x, q.y, rx, ry, -0.35 + nx * 0.7, 0, Math.PI * 2);
                  if (tone > 0.965) {
                      path.moveTo(q.x - rx, q.y);
                      path.lineTo(q.x, q.y - ry * 1.4);
                      path.lineTo(q.x + rx * 1.1, q.y + ry * 0.35);
                      path.lineTo(q.x - rx, q.y);
                  }
              }
          }
          c.fillStyle = '#4f2e1dcc';
          c.fill(dark);
          c.fillStyle = '#81522d9c';
          c.fill(mid);
          c.fillStyle = '#ffe0a2b0';
          c.fill(light);
          c.restore();
      }
      function paintFertileGround(r) {
          const c = r.ctx;
          for (const points of r.terrainContours.grass) {
              regionPath(r, points);
              c.lineJoin = 'round';
              c.lineCap = 'round';
              c.strokeStyle = '#1b3515f0';
              c.lineWidth = 29;
              c.stroke();
              c.strokeStyle = '#55752beF';
              c.lineWidth = 15;
              c.stroke();
              const gradient = c.createLinearGradient(0, 0, 0, r.height);
              gradient.addColorStop(0, '#2b4d1f');
              gradient.addColorStop(0.5, '#688b2f');
              gradient.addColorStop(1, '#a4b94d');
              c.fillStyle = gradient;
              c.fill();
          }
          for (const { x, y, t } of r.tiles) {
              if (t !== 'grass' && t !== 'trees')
                  continue;
              const p = r.project(x + 0.5, y + 0.5);
              // Keep the old soft oval blades; group fills preserve the light render path.
              const flecks = [new Path2D(), new Path2D(), new Path2D()];
              for (let i = 0; i < (t === 'grass' ? 21 : 8); i++) {
                  const q = r.project(x + (0, environment_geometry_js_1.environmentNoise)(x * 13 + i, y), y + (0, environment_geometry_js_1.environmentNoise)(y * 17 + i, x));
                  const v = (0, environment_geometry_js_1.environmentNoise)(i + x * 2, y);
                  const group = v > 0.68 ? 0 : v > 0.34 ? 1 : 2;
                  const rx = 1.35 + v * 1.55, ry = 0.58 + v * 0.45;
                  flecks[group].moveTo(q.x + rx, q.y);
                  flecks[group].ellipse(q.x, q.y, rx, ry, -0.3, 0, Math.PI * 2);
              }
              c.fillStyle = '#102814ed';
              c.fill(flecks[0]);
              c.fillStyle = '#f2f68fe0';
              c.fill(flecks[1]);
              c.fillStyle = '#315f25e0';
              c.fill(flecks[2]);
          }
      }
            function paintWater(r) {
          const c = r.ctx;
          for (const points of r.terrainContours.water) {
              regionPath(r, points);
              c.lineJoin = 'round';
              c.miterLimit = 2;
              c.lineCap = 'round';
              c.strokeStyle = '#191c17f2';
              c.lineWidth = 30;
              c.stroke();
              c.strokeStyle = '#ead3a0';
              c.lineWidth = 17;
              c.stroke();
              c.strokeStyle = '#174d3c';
              c.lineWidth = 13;
              c.stroke();
              const bounds = terrainContourBounds(points), top = bounds.minY, bottom = bounds.maxY;
              const gradient = c.createLinearGradient(0, top, 0, bottom);
              gradient.addColorStop(0, '#69b6a0');
              gradient.addColorStop(0.44, '#032b45');
              gradient.addColorStop(1, '#10483f');
              c.fillStyle = gradient;
              c.fill();
              c.save();
              c.clip();
              for (const { x, y, t } of r.tiles) {
                  if (t !== 'water')
                      continue;
                  const p = r.project(x + 0.5, y + 0.5);
                  if (p.x < bounds.minX + r.map.width * 32 - 74 ||
                      p.x > bounds.maxX + r.map.width * 32 + 74 ||
                      p.y < bounds.minY - 74 ||
                      p.y > bounds.maxY + 74)
                      continue;
                  let depth = 5;
                  for (let dy = -4; dy <= 4; dy++)
                      for (let dx = -4; dx <= 4; dx++)
                          if ((0, index_js_1.terrain)(x + dx, y + dy, r.map) !== 'water')
                              depth = Math.min(depth, Math.hypot(dx, dy));
                  if (depth > 1.2) {
                      const pool = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 42 + depth * 6);
                      pool.addColorStop(0, '#124f6dcc');
                      pool.addColorStop(1, '#164c6800');
                      c.fillStyle = pool;
                      c.fillRect(p.x - 74, p.y - 74, 148, 148);
                  }
                  for (let i = 0; i < 3; i++) {
                      const a = r.project(x + 0.12 + i * 0.23, y + 0.15 + (0, environment_geometry_js_1.environmentNoise)(x + i, y) * 0.65);
                      c.strokeStyle = i % 2 ? '#d5ffebd8' : '#fff7cdeb';
                      c.lineWidth = 0.65;
                      c.beginPath();
                      c.moveTo(a.x - 5, a.y);
                      c.quadraticCurveTo(a.x, a.y - 1.8, a.x + 7, a.y + 0.4);
                      c.stroke();
                  }
              }
              c.restore();
              regionPath(r, points);
              c.strokeStyle = '#f1e6bdde';
              c.lineWidth = 1.5;
              c.stroke();
          }
      }
      function paintResourceSoil(r) {
          const c = r.ctx;
          for (const { x, y, t, h } of r.tiles) {
              if (t !== 'stone' && t !== 'iron' && t !== 'pitch')
                  continue;
              const p = r.project(x + 0.5, y + 0.5), gradient = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 29);
              gradient.addColorStop(0, t === 'iron' ? '#47251ddd' : t === 'pitch' ? '#1b1712e8' : '#8b704dc9');
              gradient.addColorStop(1, '#6d512d00');
              c.fillStyle = gradient;
              c.fillRect(p.x - 29, p.y - 29, 58, 58);
              for (let i = 0; i < 4; i++) {
                  const q = r.project(x + (0, environment_geometry_js_1.environmentNoise)(x + i, y), y + (0, environment_geometry_js_1.environmentNoise)(y + i, x));
                  r.ellipse(q.x, q.y, 0.8 + h, 0.45, t === 'iron' ? '#2f1b12ed' : '#fff0c8e8');
              }
          }
      }
      exports.TERRAIN_CHUNK_SIZE = 512;
      exports.TERRAIN_CHUNK_LIMIT = 48;
      function terrainChunkBounds(width, height, mapSize, camera, chunkSize = exports.TERRAIN_CHUNK_SIZE) {
          const left = mapSize * 32 + (camera.x - camera.y) * 32 - width / (2 * camera.zoom), top = (camera.x + camera.y) * 16 - height / (2 * camera.zoom);
          return {
              minX: Math.max(0, Math.floor(left / chunkSize)),
              maxX: Math.min(Math.ceil((mapSize * 64) / chunkSize) - 1, Math.floor((left + width / camera.zoom) / chunkSize)),
              minY: Math.max(0, Math.floor(top / chunkSize)),
              maxY: Math.min(Math.ceil((mapSize * 32 + 2) / chunkSize) - 1, Math.floor((top + height / camera.zoom) / chunkSize)),
          };
      }
      function terrainRasterScale(width, height, zoom, chunkLimit = exports.TERRAIN_CHUNK_LIMIT) {
          let scale = 1;
          while ((Math.ceil(width / zoom / (exports.TERRAIN_CHUNK_SIZE * scale)) + 1) *
              (Math.ceil(height / zoom / (exports.TERRAIN_CHUNK_SIZE * scale)) + 1) >
              chunkLimit)
              scale *= 2;
          return scale;
      }
      function drawTerrain(r) {
          if (!r.terrainContours)
              r.terrainContours = { grass: [], water: [] };
          // Default mode retains fewer terrain textures; Super Graphic reserves the full-resolution budget.
          const chunkLimit = r.lowGraphics ? 10 : r.superGraphics ? exports.TERRAIN_CHUNK_LIMIT : 24;
          const scale = terrainRasterScale(r.width, r.height, r.camera.zoom, chunkLimit);
          const chunkSize = exports.TERRAIN_CHUNK_SIZE * scale;
          const bounds = terrainChunkBounds(r.width, r.height, r.map.width, r.camera, chunkSize), origin = r.project(0, 0), z = r.camera.zoom;
          const keepMinX = Math.max(0, bounds.minX - 1), keepMaxX = bounds.maxX + 1;
          const keepMinY = Math.max(0, bounds.minY - 1), keepMaxY = bounds.maxY + 1;
          for (const key of r.terrainChunks.keys()) {
              const [cachedScale, cachedX, cachedY] = key.split(':').map(Number);
              if (cachedScale !== scale || cachedX < keepMinX || cachedX > keepMaxX || cachedY < keepMinY || cachedY > keepMaxY)
                  r.terrainChunks.delete(key);
          }
          for (let y = bounds.minY; y <= bounds.maxY; y++)
              for (let x = bounds.minX; x <= bounds.maxX; x++) {
                  const key = `${scale}:${x}:${y}`;
                  let canvas = r.terrainChunks.get(key);
                  if (!canvas)
                      canvas = cacheTerrainChunk(r, x, y, scale);
                  r.terrainChunks.delete(key);
                  r.terrainChunks.set(key, canvas);
                  while (r.terrainChunks.size > chunkLimit)
                      r.terrainChunks.delete(r.terrainChunks.keys().next().value);
                  const pixelX = r.canvas.width / r.width, pixelY = r.canvas.height / r.height, left = Math.round((origin.x + (x * chunkSize - r.map.width * 32) * z) * pixelX) / pixelX, top = Math.round((origin.y + y * chunkSize * z) * pixelY) / pixelY, right = Math.round((origin.x + ((x + 1) * chunkSize - r.map.width * 32) * z) * pixelX) / pixelX, bottom = Math.round((origin.y + (y + 1) * chunkSize * z) * pixelY) / pixelY;
                  r.ctx.drawImage(canvas, left, top, right - left, bottom - top);
              }
      }
      function cacheTerrainChunk(r, x, y, scale) {
          const chunkSize = exports.TERRAIN_CHUNK_SIZE * scale;
          const cache = document.createElement('canvas');
          cache.width = exports.TERRAIN_CHUNK_SIZE;
          cache.height = exports.TERRAIN_CHUNK_SIZE;
          const old = {
              ctx: r.ctx,
              width: r.width,
              height: r.height,
              camera: r.camera,
              tiles: r.tiles,
              terrainContours: r.terrainContours,
          }, context = cache.getContext('2d');
          if (!context)
              throw Error('Canvas2D unavailable');
          r.ctx = context;
          r.width = r.map.width * 64;
          r.height = r.map.height * 32;
          r.camera = { x: r.map.width / 2, y: r.map.height / 2, zoom: 1 };
          context.scale(1 / scale, 1 / scale);
          context.translate(-x * chunkSize, -y * chunkSize);
          r.tiles = [];
          const left = x * chunkSize - 150 - r.map.width * 32;
          const right = (x + 1) * chunkSize + 150 - r.map.width * 32;
          const top = y * chunkSize - 150;
          const bottom = (y + 1) * chunkSize + 150;
          const minX = Math.max(0, Math.floor(left / 64 + top / 32) - 1);
          const maxX = Math.min(r.map.width - 1, Math.ceil(right / 64 + bottom / 32));
          const minY = Math.max(0, Math.floor(top / 32 - right / 64) - 1);
          const maxY = Math.min(r.map.height - 1, Math.ceil(bottom / 32 - left / 64));
          for (let ty = minY; ty <= maxY; ty++)
              for (let tx = minX; tx <= maxX; tx++) {
                  const p = r.project(tx + 0.5, ty + 0.5);
                  if (p.x >= left + r.map.width * 32 &&
                      p.x <= right + r.map.width * 32 &&
                      p.y >= top &&
                      p.y <= bottom) {
                      const t = (0, index_js_1.terrain)(tx, ty, r.map);
                      r.tiles.push({ x: tx, y: ty, t, h: (0, drawing_js_1.hash)(tx, ty) });
                  }
              }
          const contourBounds = {
              minX: Math.max(0, minX - 10),
              minY: Math.max(0, minY - 10),
              maxX: Math.min(r.map.width - 1, maxX + 10),
              maxY: Math.min(r.map.height - 1, maxY + 10),
          };
          r.terrainContours = {
              grass: (0, environment_geometry_js_1.regionContours)(r.map.width, (tx, ty) => (0, index_js_1.terrain)(tx, ty, r.map) === 'grass', contourBounds),
              water: (0, environment_geometry_js_1.regionContours)(r.map.width, (tx, ty) => (0, index_js_1.terrain)(tx, ty, r.map) === 'water', contourBounds),
          };
          try {
              paintSand(r);
              paintFertileGround(r);
              paintWater(r);
              paintResourceSoil(r);
          }
          finally {
              Object.assign(r, old);
          }
          return cache;
      }
      
    },
    "js/client/render/depth.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.buildingFootprint = buildingFootprint;
      exports.visualUnitPosition = visualUnitPosition;
      exports.garrisonPosition = garrisonPosition;
      exports.sortByFootprint = sortByFootprint;
      const index_js_1 = require("../../game/index.js");
      function buildingFootprint(b) {
          return { x: b.x, y: b.y, width: index_js_1.TYPES[b.type].size, height: index_js_1.TYPES[b.type].size };
      }
      function visualUnitPosition(u, positions) {
          return positions.get(u.id) || u;
      }
      function garrisonPosition(b, index) {
          return { x: b.x + 0.55 + (index % 3) * 0.45, y: b.y + 0.65 + Math.floor(index / 3) * 0.65 };
      }
      const groundDetailKinds = new Set(['rock', 'ore', 'pitch', 'shrub', 'tuft', 'dryshrub', 'reeds']);
      function fallback(a, b) {
          return (a.x + a.y + (a.width + a.height) / 2 - (b.x + b.y + (b.width + b.height) / 2) ||
              a.x - a.y - (b.x - b.y) ||
              (a.layer || 0) - (b.layer || 0) ||
              a.key.localeCompare(b.key));
      }
      function sortByFootprint(items) {
          const sorted = items.sort(fallback), edges = sorted.map(() => []), incoming = new Uint32Array(sorted.length);
          const buildingTypes = new Map(sorted
              .filter((item) => item.kind === 'building')
              .map((item) => [item.objectId, item.buildingType]));
          const foliageKinds = ['palm', 'shrub', 'tuft', 'dryshrub', 'reeds'];
          // Worksite exceptions: each extractor sits above its own deposit, and its crew stays visible over that deposit.
          const resourceBuildings = { rock: 'quarry', ore: 'ironmine', pitch: 'pitchrig' };
          const workerShouldOverlay = (detail, worker) =>
              foliageKinds.includes(detail.detailKind) ||
              resourceBuildings[detail.detailKind] === buildingTypes.get(worker.sourceBuildingId);
          const spans = sorted
              .map((item, index) => ({
              index,
              min: item.x - item.y - item.height,
              max: item.x - item.y + item.width + 0.8,
          }))
              .sort((a, b) => a.min - b.min || a.index - b.index);
          for (let left = 0; left < spans.length; left++) {
              const i = spans[left].index, a = sorted[i];
              for (let right = left + 1; right < spans.length; right++) {
                  if (spans[right].min > spans[left].max)
                      break;
                  const j = spans[right].index, b = sorted[j];
                  let from, to;
                  const aGroundDetail = a.kind === 'environment' && groundDetailKinds.has(a.detailKind);
                  const bGroundDetail = b.kind === 'environment' && groundDetailKinds.has(b.detailKind);
                  const groundDetailBeforeEntity = aGroundDetail && b.kind !== 'environment';
                  const reverseGroundDetailBeforeEntity = bGroundDetail && a.kind !== 'environment';
                  const workerAfterParent = a.kind === 'building' && b.kind === 'worker' && a.objectId === b.sourceBuildingId;
                  const workerAfterDetail = a.kind === 'environment' && b.kind === 'worker' && workerShouldOverlay(a, b);
                  const mineAfterDeposit = a.kind === 'environment' && b.kind === 'building' && resourceBuildings[a.detailKind] === b.buildingType;
                  const reverseWorkerAfterParent = b.kind === 'building' && a.kind === 'worker' && b.objectId === a.sourceBuildingId;
                  const reverseWorkerAfterDetail = b.kind === 'environment' && a.kind === 'worker' && workerShouldOverlay(b, a);
                  const reverseMineAfterDeposit = b.kind === 'environment' && a.kind === 'building' && resourceBuildings[b.detailKind] === a.buildingType;
                  if (groundDetailBeforeEntity || reverseGroundDetailBeforeEntity || workerAfterParent || workerAfterDetail || mineAfterDeposit) {
                      from = groundDetailBeforeEntity || workerAfterParent || workerAfterDetail || mineAfterDeposit ? i : j;
                      to = from === i ? j : i;
                  }
                  else if (reverseWorkerAfterParent || reverseWorkerAfterDetail || reverseMineAfterDeposit) {
                      from = j;
                      to = i;
                  }
                  else {
                      const behind = a.x + a.width <= b.x || a.y + a.height <= b.y, ahead = b.x + b.width <= a.x || b.y + b.height <= a.y;
                      if (behind === ahead)
                          continue;
                      from = behind ? i : j;
                      to = behind ? j : i;
                  }
                  // Each unordered span pair is visited exactly once.
                  edges[from].push(to);
                  incoming[to]++;
              }
          }
          const result = [], done = new Uint8Array(sorted.length), heap = [];
          const push = (value) => {
              let index = heap.length;
              heap.push(value);
              while (index > 0) {
                  const parent = (index - 1) >> 1;
                  if (heap[parent] <= value)
                      break;
                  heap[index] = heap[parent];
                  index = parent;
              }
              heap[index] = value;
          };
          const pop = () => {
              const first = heap[0], last = heap.pop();
              if (heap.length) {
                  let index = 0;
                  while (true) {
                      const left = index * 2 + 1, right = left + 1;
                      if (left >= heap.length)
                          break;
                      const child = right < heap.length && heap[right] < heap[left] ? right : left;
                      if (heap[child] >= last)
                          break;
                      heap[index] = heap[child];
                      index = child;
                  }
                  heap[index] = last;
              }
              return first;
          };
          for (let i = 0; i < incoming.length; i++)
              if (incoming[i] === 0)
                  push(i);
          while (result.length < sorted.length) {
              let next;
              while (heap.length) {
                  const candidate = pop();
                  if (!done[candidate]) {
                      next = candidate;
                      break;
                  }
              }
              if (next === undefined) {
                  next = done.findIndex((value) => value === 0);
                  if (next < 0)
                      break;
              }
              done[next] = 1;
              result.push(sorted[next]);
              for (const target of edges[next]) {
                  incoming[target]--;
                  if (incoming[target] === 0 && !done[target])
                      push(target);
              }
          }
          return result;
      }
      
    },
    "js/client/render/renderer.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.Renderer = void 0;
      const index_js_1 = require("../../game/index.js");
      const fire_js_1 = require("../../game/fire.js");
      const spatial_js_1 = require("../../game/spatial.js");
      const buildings_js_1 = require("./buildings.js");
      const drawing_js_1 = require("./drawing.js");
      const environment_js_1 = require("./environment.js");
      const clock_js_1 = require("./clock.js");
      const combat_effects_js_1 = require("./combat-effects.js");
      const terrain_js_1 = require("./terrain.js");
      const units_js_1 = require("./units.js");
      const depth_js_1 = require("./depth.js");
      class Renderer extends drawing_js_1.DrawingSurface {
          selectedBuilding = null;
          rallyBuilding = null;
          environment = new environment_js_1.EnvironmentScene();
          minimapGround = null;
          unitRenderCache = [];
          unitRenderCacheSource = null;
          unitRenderCacheLength = -1;
          unitRenderCacheBuildingsSource = null;
          unitRenderCacheBuildingLength = -1;
          unitRenderCacheBounds = null;
          unitRenderCacheAt = 0;
          workerBuildingCells = new Map();
          workerBuildingSource = null;
          workerBuildingLength = -1;
          workerBuildingMap = null;
          getWorkerBuildingCells(s) {
              if (this.workerBuildingSource === s.buildings && this.workerBuildingLength === s.buildings.length && this.workerBuildingMap === s.map)
                  return this.workerBuildingCells;
              const width = s.map.width, height = s.map.height, cells = new Map();
              for (const building of s.buildings) {
                  const size = index_js_1.TYPES[building.type].size;
                  const minX = Math.max(0, Math.floor(building.x - 0.25));
                  const maxX = Math.min(width - 1, Math.floor(building.x + size + 0.25));
                  const minY = Math.max(0, Math.floor(building.y - 0.25));
                  const maxY = Math.min(height - 1, Math.floor(building.y + size + 0.25));
                  for (let y = minY; y <= maxY; y++) {
                      for (let x = minX; x <= maxX; x++) {
                          const key = y * width + x;
                          let list = cells.get(key);
                          if (!list)
                              cells.set(key, list = []);
                          list.push(building);
                      }
                  }
              }
              this.workerBuildingCells = cells;
              this.workerBuildingSource = s.buildings;
              this.workerBuildingLength = s.buildings.length;
              this.workerBuildingMap = s.map;
              return cells;
          }
          workerNearBuilding(s, cells, x, y) {
              const ix = Math.floor(x), iy = Math.floor(y);
              if (ix < 0 || iy < 0 || ix >= s.map.width || iy >= s.map.height)
                  return false;
              const candidates = cells.get(iy * s.map.width + ix);
              if (!candidates)
                  return false;
              for (const other of candidates) {
                  const size = index_js_1.TYPES[other.type].size;
                  if (x > other.x - 0.25 && y > other.y - 0.25 &&
                      x < other.x + size + 0.25 && y < other.y + size + 0.25)
                      return true;
              }
              return false;
          }
          getRenderUnits(s, viewBounds) {
              const now = performance.now();
              const cached = this.unitRenderCacheBounds;
              const minInsetX = cached?.minX === 0 ? 0 : 2;
              const minInsetY = cached?.minY === 0 ? 0 : 2;
              const maxInsetX = cached?.maxX >= s.map.width ? 0 : 2;
              const maxInsetY = cached?.maxY >= s.map.height ? 0 : 2;
              const contained = !!cached &&
                  viewBounds.minX >= cached.minX + minInsetX && viewBounds.maxX <= cached.maxX - maxInsetX &&
                  viewBounds.minY >= cached.minY + minInsetY && viewBounds.maxY <= cached.maxY - maxInsetY;
              const due = !cached || !contained || this.unitRenderCacheSource !== s.units ||
                  this.unitRenderCacheLength !== s.units.length || this.unitRenderCacheBuildingsSource !== s.buildings ||
                  this.unitRenderCacheBuildingLength !== s.buildings.length || now - this.unitRenderCacheAt >= 160;
              if (due) {
                  const padding = 10;
                  const bounds = {
                      minX: Math.max(0, viewBounds.minX - padding),
                      minY: Math.max(0, viewBounds.minY - padding),
                      maxX: Math.min(s.map.width, viewBounds.maxX + padding),
                      maxY: Math.min(s.map.height, viewBounds.maxY + padding),
                  };
                  const cacheBuildingIds = new Set();
                  for (const building of s.buildings) {
                      const size = index_js_1.TYPES[building.type].size;
                      if (building.x + size >= bounds.minX && building.x <= bounds.maxX &&
                          building.y + size >= bounds.minY && building.y <= bounds.maxY)
                          cacheBuildingIds.add(building.id);
                  }
                  const visible = [];
                  for (const unit of s.units) {
                      if (unit.garrisonId) {
                          if (cacheBuildingIds.has(unit.garrisonId))
                              visible.push(unit);
                      }
                      else if (unit.x >= bounds.minX && unit.x <= bounds.maxX &&
                          unit.y >= bounds.minY && unit.y <= bounds.maxY) {
                          visible.push(unit);
                      }
                  }
                  this.unitRenderCache = visible;
                  this.unitRenderCacheSource = s.units;
                  this.unitRenderCacheLength = s.units.length;
                  this.unitRenderCacheBuildingsSource = s.buildings;
                  this.unitRenderCacheBuildingLength = s.buildings.length;
                  this.unitRenderCacheBounds = bounds;
                  this.unitRenderCacheAt = now;
              }
              return this.unitRenderCache;
          }
          syncMap(s) {
              if (this.setMap(s.map)) {
                  this.minimapGround = null;
                  this.environment = new environment_js_1.EnvironmentScene(s.map);
                  this.unitRenderCache = [];
                  this.unitRenderCacheSource = null;
                  this.unitRenderCacheLength = -1;
                  this.unitRenderCacheBuildingsSource = null;
                  this.unitRenderCacheBuildingLength = -1;
                  this.unitRenderCacheBounds = null;
                  this.workerBuildingCells.clear();
                  this.workerBuildingSource = null;
                  this.workerBuildingLength = -1;
                  this.workerBuildingMap = null;
                  this.visualPositions.clear();
              }
          }
          render(s) {
              this.syncMap(s);
              this.resize();
              const c = this.ctx, z = this.camera.zoom;
              c.clearRect(0, 0, this.width, this.height);
              // Uniform warm desert base without a central shading overlay.
              c.fillStyle = '#d2b276';
              c.fillRect(0, 0, this.width, this.height);
              // Render stack: base ground -> grass/water/resource textures ->
              // surface props -> troops/civilians -> structures (depth-safe tie priority).
              (0, terrain_js_1.drawTerrain)(this);
              const decor = [];
              const visibleBuildings = [];
              const visibleBuildingIds = new Set();
              for (const b of s.buildings) {
                  const p = this.project(b.x, b.y);
                  if (p.x < -250 || p.x > this.width + 250 || p.y < -120 || p.y > this.height + 230)
                      continue;
                  visibleBuildings.push(b);
                  visibleBuildingIds.add(b.id);
              }
              const viewBounds = this.visibleWorldBounds(0);
              const renderUnits = this.getRenderUnits(s, viewBounds);
              const garrisons = new Map();
              for (const u of renderUnits) {
                  if (!u.garrisonId || !visibleBuildingIds.has(u.garrisonId))
                      continue;
                  let occupants = garrisons.get(u.garrisonId);
                  if (!occupants)
                      garrisons.set(u.garrisonId, occupants = []);
                  occupants.push(u);
              }
              for (const occupants of garrisons.values())
                  occupants.sort((a, b) => a.id - b.id);
              // World depth stack: cached ground/grass/water first; environment details use layer 10,
              // people and troops 20, ordinary buildings 30, walls/gates 35, and tall structures 40.
              // sortByFootprint keeps true isometric front/back occlusion ahead of these tie priorities.
              const environment = this.environment.visible(this, s), visualTime = (0, clock_js_1.visualTime)(s);
              this.environment.water(this, environment, visualTime);
              for (const detail of environment)
                  if (detail.kind !== 'water')
                      decor.push({
                          x: detail.x - (detail.kind === 'palm' ? 0.34 : 0.28),
                          y: detail.y - (detail.kind === 'palm' ? 0.28 : 0.18),
                          width: detail.kind === 'palm' ? 0.68 : 0.56,
                          height: detail.kind === 'palm' ? 0.56 : 0.36,
                          layer: 10,
                          kind: 'environment',
                          detailKind: detail.kind,
                          key: `terrain:${detail.x}:${detail.y}:${detail.kind}`,
                          draw: () => this.environment.draw(this, detail, visualTime),
                      });
              for (const b of visibleBuildings) {
                  if (this.shadowsEnabled)
                      (0, buildings_js_1.buildingShadow)(this, b);
                  decor.push({
                      ...(0, depth_js_1.buildingFootprint)(b),
                      layer: ['quarry', 'ironmine', 'pitchrig'].includes(b.type) ? 52 : ['keep', 'tower', 'chapel'].includes(b.type) ? 40 : ['wall', 'gate'].includes(b.type) ? 35 : 30,
                      kind: 'building',
                      objectId: b.id,
                      buildingType: b.type,
                      key: `building:${b.id}`,
                      draw: () => {
                          (0, buildings_js_1.building)(this, b, s);
                          const occupants = garrisons.get(b.id) || [];
                          const slots = occupants.map((u, index) => ({ u, position: (0, depth_js_1.garrisonPosition)(b, index) }));
                          slots.sort((a, b) => a.position.x + a.position.y - b.position.x - b.position.y || a.u.id - b.u.id);
                          for (const { u, position } of slots)
                              (0, units_js_1.unit)(this, u, s, position);
                      },
                  });
              }
              const troopBuckets = new Map();
              for (const u of renderUnits) {
                  if (u.garrisonId)
                      continue;
                  const visual = (0, depth_js_1.visualUnitPosition)(u, this.visualPositions);
                  const p = this.project(visual.x, visual.y);
                  if (p.x < -100 || p.x > this.width + 100 || p.y < -100 || p.y > this.height + 140)
                      continue;
                  const cellKey = Math.floor(visual.y) * 512 + Math.floor(visual.x);
                  let bucket = troopBuckets.get(cellKey);
                  if (!bucket)
                      troopBuckets.set(cellKey, (bucket = []));
                  bucket.push(visual);
                  (0, units_js_1.unitGround)(this, u);
                  decor.push({
                      x: visual.x,
                      y: visual.y,
                      width: 0,
                      height: 0,
                      layer: 20,
                      kind: 'unit',
                      key: `unit:${u.id}`,
                      draw: () => (0, units_js_1.unit)(this, u, s),
                  });
              }
              const workerBuildingCells = this.getWorkerBuildingCells(s);
              const troopNear = (x, y) => {
                  for (let by = Math.floor(y - 0.65); by <= Math.floor(y + 0.65); by++)
                      for (let bx = Math.floor(x - 0.65); bx <= Math.floor(x + 0.65); bx++) {
                          const bucket = troopBuckets.get(by * 512 + bx);
                          if (!bucket)
                              continue;
                          for (const point of bucket)
                              if (Math.hypot(point.x - x, point.y - y) < 0.65)
                                  return true;
                      }
                  return false;
              };
              for (const b of visibleBuildings) {
                  if (b.fire || !index_js_1.TYPES[b.type].workers || b.paused || b.active === 0)
                      continue;
                  const bp = this.project(b.x, b.y);
                  if (bp.x < -160 || bp.x > this.width + 160 || bp.y < -100 || bp.y > this.height + 160)
                      continue;
                  const count = Math.min(2, index_js_1.TYPES[b.type].workers ?? 0);
                  for (let i = 0; i < count; i++) {
                      const size = index_js_1.TYPES[b.type].size, a = s.time * 0.35 + b.id + i * 2,
                          x = b.x + 0.38 + (i % 3) * Math.max(0.55, (size - 0.76) / 2) + Math.sin(a) * 0.14,
                          y = b.y + size + 0.42 + Math.floor(i / 3) * 0.28 + Math.cos(a) * 0.12;
                      if (!(0, spatial_js_1.staticPositionClear)(s, { x, y }, 0.2) ||
                          this.workerNearBuilding(s, workerBuildingCells, x, y) ||
                          troopNear(x, y))
                          continue;
                      decor.push({
                          x,
                          y,
                          width: 0.16,
                          height: 0.16,
                          layer: 50,
                          kind: 'worker',
                          sourceBuildingId: b.id,
                          key: `worker:${b.id}:${i}`,
                          draw: () => (0, units_js_1.villager)(this, x, y, b, s, i),
                      });
                  }
              }
              for (const d of (0, depth_js_1.sortByFootprint)(decor))
                  d.draw();
              if (this.buildType && this.hover) {
                  const t = index_js_1.TYPES[this.buildType], x = Math.floor(this.hover.x), y = Math.floor(this.hover.y), color = this.valid ? '#73b4a080' : '#cc6d5780';
                  this.ground(x, y, t.size, t.size, color, this.valid ? '#c7e8b6' : '#ffd6be');
                  this.prism(x + 0.05, y + 0.05, t.size - 0.1, t.size - 0.1, 22, this.valid ? '#a6c7a84d' : '#cc79654d', this.valid ? '#77aa8555' : '#b9675355', '#547a7255');
              }
              const inspected = s.buildings.find((b) => b.id === this.selectedBuilding);
              const well = inspected?.type === 'well'
                  ? { x: inspected.x + 0.5, y: inspected.y + 0.5 }
                  : this.buildType === 'well' && this.hover
                      ? { x: Math.floor(this.hover.x) + 0.5, y: Math.floor(this.hover.y) + 0.5 }
                      : null;
              if (well) {
                  this.poly(Array.from({ length: 64 }, (_, i) => this.project(well.x + Math.cos((i * Math.PI) / 32) * fire_js_1.WELL_RANGE, well.y + Math.sin((i * Math.PI) / 32) * fire_js_1.WELL_RANGE)), '#62b6bd12', '#8fd4d6aa');
              }
              if (inspected && ['barracks', 'mercenary', 'siege'].includes(inspected.type)) {
                  const point = this.rallyBuilding === inspected.id
                      ? (this.hover ?? inspected.rallyPoint)
                      : inspected.rallyPoint;
                  if (point) {
                      const q = this.project(point.x, point.y), start = this.project(inspected.x + index_js_1.TYPES[inspected.type].size / 2, inspected.y + index_js_1.TYPES[inspected.type].size / 2);
                      c.save();
                      c.setLineDash([5 * z, 4 * z]);
                      this.line(start, q, '#e8d18eb0', 1.5);
                      c.restore();
                      this.line(q, { x: q.x, y: q.y - 28 * z }, '#f5dfa5', 2);
                      this.poly([
                          { x: q.x, y: q.y - 28 * z },
                          { x: q.x + 16 * z, y: q.y - 22 * z },
                          { x: q.x, y: q.y - 17 * z },
                      ], (0, drawing_js_1.teamColor)(inspected.team));
                      this.ellipse(q.x, q.y, 7, 3, '#efdc9c70');
                  }
              }
              (0, combat_effects_js_1.drawCombatEffects)(this, s);
              if (this.selection) {
                  const { a, b } = this.selection;
                  c.fillStyle = '#e4d9a418';
                  c.strokeStyle = '#f0db9b';
                  c.lineWidth = 1;
                  c.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
                  c.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
              }
          }
          hitTestBuilding(state, px, py) {
              const heights = {
                  keep: 105,
                  tower: 112,
                  house: 48,
                  wall: 39,
                  gate: 72,
                  farm: 45,
                  barracks: 66,
                  market: 39,
                  lumber: 39,
                  quarry: 52,
              };
              const ordered = (0, depth_js_1.sortByFootprint)(state.buildings.map((b) => ({
                  ...(0, depth_js_1.buildingFootprint)(b),
                  key: `building:${b.id}`,
                  building: b,
              })));
              for (const { building: b } of ordered.reverse()) {
                  const size = index_js_1.TYPES[b.type].size;
                  const points = [0, heights[b.type] || 62]
                      .flatMap((z) => [
                      this.project(b.x, b.y, z),
                      this.project(b.x + size, b.y, z),
                      this.project(b.x + size, b.y + size, z),
                      this.project(b.x, b.y + size, z),
                  ])
                      .sort((a, b) => a.x - b.x || a.y - b.y);
                  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
                  const lower = [], upper = [];
                  for (const p of points) {
                      while (lower.length > 1 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0)
                          lower.pop();
                      lower.push(p);
                  }
                  for (const p of [...points].reverse()) {
                      while (upper.length > 1 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0)
                          upper.pop();
                      upper.push(p);
                  }
                  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
                  let inside = false;
                  for (let i = 0, j = hull.length - 1; i < hull.length; j = i++) {
                      const a = hull[i], c = hull[j];
                      if (a.y > py !== c.y > py && px < ((c.x - a.x) * (py - a.y)) / (c.y - a.y) + a.x)
                          inside = !inside;
                  }
                  if (inside)
                      return b;
              }
              return null;
          }
          minimap(canvas, s) {
              this.syncMap(s);
              const c = canvas.getContext('2d');
              if (!c)
                  return;
              const w = canvas.width, h = canvas.height, k = w / s.map.width;
              if (!this.minimapGround || this.minimapGround.width !== w || this.minimapGround.height !== h) {
                  const cache = document.createElement('canvas');
                  cache.width = w;
                  cache.height = h;
                  const context = cache.getContext('2d');
                  if (!context)
                      return;
                  const pixels = context.createImageData(w, h);
                  const colors = {
                      void: [216, 181, 116],
                      sand: [216, 181, 116],
                      water: [50, 139, 142],
                      trees: [78, 111, 54],
                      stone: [180, 157, 118],
                      grass: [130, 158, 78],
                      iron: [137, 95, 67],
                      pitch: [82, 72, 56],
                  };
                  for (let y = 0; y < h; y++)
                      for (let x = 0; x < w; x++) {
                          const color = colors[(0, index_js_1.terrain)(Math.floor(x / k), Math.floor(y / k), s.map)];
                          const offset = (y * w + x) * 4;
                          pixels.data[offset] = color[0];
                          pixels.data[offset + 1] = color[1];
                          pixels.data[offset + 2] = color[2];
                          pixels.data[offset + 3] = 255;
                      }
                  context.putImageData(pixels, 0, 0);
                  this.minimapGround = cache;
              }
              c.drawImage(this.minimapGround, 0, 0);
              for (const b of s.buildings) {
                  c.fillStyle = (0, drawing_js_1.teamColor)(b.team);
                  c.fillRect(b.x * k, b.y * k, index_js_1.TYPES[b.type].size * k, index_js_1.TYPES[b.type].size * k);
              }
              for (const u of s.units) {
                  c.fillStyle = (0, drawing_js_1.teamColor)(u.team);
                  c.fillRect(u.x * k - 1, u.y * k - 1, 2.5, 2.5);
              }
              const corners = [
                  [0, 0],
                  [this.width, 0],
                  [this.width, this.height],
                  [0, this.height],
              ].map(([x, y]) => this.inverse(x, y));
              c.beginPath();
              corners.forEach((p, i) => (i ? c.lineTo(p.x * k, p.y * k) : c.moveTo(p.x * k, p.y * k)));
              c.closePath();
              c.strokeStyle = '#f4e5b8';
              c.lineWidth = 1;
              c.stroke();
          }
      }
      exports.Renderer = Renderer;
      
    },
    "js/client/render/catalog-preview.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.catalogPreview = catalogPreview;
      const index_js_1 = require("../../game/index.js");
      const buildings_js_1 = require("./buildings.js");
      const drawing_js_1 = require("./drawing.js");
      const units_js_1 = require("./units.js");
      const previews = new Map();
      let surface;
      let scene;
      let output;
      function catalogPreview(type, troop) {
          if (!(troop ? Object.hasOwn(index_js_1.TROOPS, type) : Object.hasOwn(index_js_1.TYPES, type)))
              return '';
          const key = `${troop ? 'unit' : 'building'}:${type}`;
          const cached = previews.get(key);
          if (cached)
              return cached;
          if (!surface) {
              const canvas = document.createElement('canvas');
              canvas.width = 256;
              canvas.height = 256;
              surface = new drawing_js_1.DrawingSurface(canvas, true);
              surface.width = 256;
              surface.height = 256;
              output = document.createElement('canvas');
              output.width = 144;
              output.height = 128;
              scene = (0, index_js_1.createGame)({ mode: 'sandbox' });
              scene.status = 'victory';
              scene.time = 0;
          }
          const r = surface, s = scene;
          r.ctx.setTransform(1, 0, 0, 1, 0, 0);
          r.ctx.clearRect(0, 0, 256, 256);
          if (troop) {
              const kind = type, d = index_js_1.TROOPS[kind];
              const u = {
                  id: 1,
                  type: kind,
                  team: 'player',
                  hp: d.hp,
                  x: 0,
                  y: 0,
                  attack: 0,
                  path: [],
                  goal: null,
                  repath: 0,
                  stance: 'defensive',
                  targetId: null,
                  garrisonId: null,
              };
              const zoom = d.facility === 'siege' ? 2 : d.cavalry ? 2.1 : 2.8;
              r.camera = { x: -48 / (32 * zoom), y: -48 / (32 * zoom), zoom };
              (0, units_js_1.unitGround)(r, u);
              (0, units_js_1.unit)(r, u, s);
          }
          else {
              const kind = type, d = index_js_1.TYPES[kind], n = d.size;
              const height = kind === 'tower' || kind === 'chapel'
                  ? 115
                  : kind === 'keep'
                      ? 110
                      : kind === 'mill'
                          ? 100
                          : 75;
              const zoom = Math.min(1.6, 240 / (n * 64 + 12), 250 / (n * 32 + height));
              r.camera = { x: n / 2 - height / 64, y: n / 2 - height / 64, zoom };
              const b = { id: 1, type: kind, x: 0, y: 0, team: 'player', hp: d.hp, shot: 0 };
              (0, buildings_js_1.buildingShadow)(r, b);
              (0, buildings_js_1.building)(r, b, s);
          }
          const pixels = r.ctx.getImageData(0, 0, 256, 256).data;
          let left = 256, top = 256, right = 0, bottom = 0;
          for (let y = 0; y < 256; y++)
              for (let x = 0; x < 256; x++) {
                  if (pixels[(y * 256 + x) * 4 + 3] > 8) {
                      left = Math.min(left, x);
                      top = Math.min(top, y);
                      right = Math.max(right, x);
                      bottom = Math.max(bottom, y);
                  }
              }
          const width = Math.max(1, right - left + 1), height = Math.max(1, bottom - top + 1);
          const scale = Math.min(128 / width, 112 / height);
          const c = output.getContext('2d');
          c.clearRect(0, 0, 144, 128);
          c.drawImage(r.canvas, left, top, width, height, (144 - width * scale) / 2, (128 - height * scale) / 2, width * scale, height * scale);
          const url = output.toDataURL('image/webp', 0.88);
          previews.set(key, url);
          return url;
      }
      
    },
    "js/client/ui/dom.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.costText = exports.esc = exports.time = exports.fmt = exports.names = void 0;
      exports.element = element;
      exports.optionalElement = optionalElement;
      exports.patchContent = patchContent;
      exports.buttonTarget = buttonTarget;
      exports.errorMessage = errorMessage;
      exports.entries = entries;
      function element(id) {
          const result = document.getElementById(id);
          if (!result)
              throw new Error(`Missing interface element: ${id}`);
          return result;
      }
      function optionalElement(id) {
          return document.getElementById(id);
      }
      exports.names = {
          settlement: 'آبادی',
          Town: 'آبادی', Storage: 'انبار', Weapons: 'سلاح‌ها', Military: 'نظامی', Industry: 'صنعت', Food: 'خوراک', Castle: 'قلعه', European: 'نیروهای اروپایی', Mercenary: 'مزدورها', Siege: 'ادوات محاصره',
          food: 'خوراک',
          industry: 'صنعت',
          castle: 'قلعه',
          defenses: 'قلعه',
          european: 'نیروهای اروپایی',
          mercenary: 'مزدورها',
          siege: 'ادوات محاصره',
          army: 'ارتش',
      };
      const faResourceNames = {
          wood: 'چوب', stone: 'سنگ', iron: 'آهن', pitch: 'قیر', food: 'غذا', wheat: 'گندم',
          flour: 'آرد', hops: 'رازک', ale: 'نوشیدنی', bows: 'کمان', crossbows: 'کمان‌زنبوری',
          spears: 'نیزه', pikes: 'نیزه سنگین', maces: 'گرز', swords: 'شمشیر', armor: 'زره',
          leather: 'چرم', horses: 'اسب', gold: 'طلا',
      };
      const fmt = (value) => faResourceNames[value] || String(value)
          .replaceAll('_', ' ')
          .replace(/([a-z])([A-Z])/g, '$1 $2');
      exports.fmt = fmt;
      const time = (n) => `${Math.floor(n / 60)}:${String(Math.floor(n % 60)).padStart(2, '0')}`;
      exports.time = time;
      const esc = (value) => String(value ?? '')
          .replaceAll('&', '&amp;')
          .replaceAll('<', '&lt;')
          .replaceAll('>', '&gt;')
          .replaceAll('"', '&quot;');
      exports.esc = esc;
      const costText = (cost) => Object.entries(cost)
          .map(([key, value]) => `${value} ${(0, exports.fmt)(key)}`)
          .join(' · ') || 'No resource cost';
      exports.costText = costText;
      function patchContent(root, html) {
          const template = document.createElement('template');
          template.innerHTML = html;
          const patch = (parent, desired) => {
              const next = [...desired.childNodes];
              for (let i = 0; i < next.length; i++) {
                  const incoming = next[i];
                  const current = parent.childNodes[i];
                  if (!current ||
                      current.nodeType !== incoming.nodeType ||
                      current.nodeName !== incoming.nodeName) {
                      const copy = incoming.cloneNode(true);
                      if (current)
                          current.replaceWith(copy);
                      else
                          parent.appendChild(copy);
                      continue;
                  }
                  if (current.nodeType === Node.TEXT_NODE) {
                      if (current.nodeValue !== incoming.nodeValue)
                          current.nodeValue = incoming.nodeValue;
                  }
                  else if (current.nodeType === Node.ELEMENT_NODE) {
                      if (!(current instanceof Element) || !(incoming instanceof Element))
                          continue;
                      for (const attr of [...current.attributes]) {
                          if (!incoming.hasAttribute(attr.name))
                              current.removeAttribute(attr.name);
                      }
                      for (const attr of incoming.attributes) {
                          if (current.getAttribute(attr.name) !== attr.value)
                              current.setAttribute(attr.name, attr.value);
                      }
                      patch(current, incoming);
                  }
              }
              while (parent.childNodes.length > next.length)
                  parent.removeChild(parent.lastChild);
          };
          patch(root, template.content);
      }
      function buttonTarget(event) {
          return event.target instanceof Element ? event.target.closest('button') : null;
      }
      function errorMessage(error) {
          return error instanceof Error ? error.message : 'The operation could not be completed.';
      }
      function entries(value) {
          return Object.entries(value);
      }
      
    },
    "js/client/ui/catalog.js": function (module, exports, require) {
      "use strict";
      var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          var desc = Object.getOwnPropertyDescriptor(m, k);
          if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
            desc = { enumerable: true, get: function() { return m[k]; } };
          }
          Object.defineProperty(o, k2, desc);
      }) : (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          o[k2] = m[k];
      }));
      var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
          Object.defineProperty(o, "default", { enumerable: true, value: v });
      }) : function(o, v) {
          o["default"] = v;
      });
      var __importStar = (this && this.__importStar) || (function () {
          var ownKeys = function(o) {
              ownKeys = Object.getOwnPropertyNames || function (o) {
                  var ar = [];
                  for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
                  return ar;
              };
              return ownKeys(o);
          };
          return function (mod) {
              if (mod && mod.__esModule) return mod;
              var result = {};
              if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
              __setModuleDefault(result, mod);
              return result;
          };
      })();
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.requirement = requirement;
      exports.badge = badge;
      exports.renderLedger = renderLedger;
      exports.refreshAffordability = refreshAffordability;
      exports.bindCatalog = bindCatalog;
      const catalog_preview_js_1 = require("../render/catalog-preview.js");
      const sim = __importStar(require("../../game/index.js"));
      const index_js_1 = require("../../game/index.js");
      const dom_js_1 = require("./dom.js");
      function catalog() {
          return [
              ...Object.keys(index_js_1.TYPES)
                  .filter((type) => type !== 'keep')
                  .map((type) => ({ type, d: index_js_1.TYPES[type], troop: false })),
              ...Object.keys(index_js_1.TROOPS)
                  .filter((type) => !index_js_1.TROOPS[type].untrainable)
                  .map((type) => ({ type, d: index_js_1.TROOPS[type], troop: true })),
          ];
      }
      function requirement(app, d, troop, type) {
          if (troop && sim.canRecruit) {
              const facility = app.state.buildings.find((b) => b.id === app.selectedBuilding &&
                  app.owned(b) &&
                  b.type === index_js_1.TROOPS[type].facility);
              const result = sim.canRecruit(app.state, type, app.team, facility?.id);
              return result.ok ? '' : (result.reason ?? 'Recruitment unavailable');
          }
          const need = (0, dom_js_1.entries)(d.cost || {})
              .filter(([k, v]) => (app.resources()[k] || 0) < (v ?? 0))
              .map(([k, v]) => `${Math.ceil((v ?? 0) - (app.resources()[k] || 0))} ${(0, dom_js_1.fmt)(k)}`);
          return need.length ? `Need ${need.join(', ')}` : '';
      }
      function badge(type, troop) {
          const preview = (0, catalog_preview_js_1.catalogPreview)(type, troop);
          if (!preview)
              return '';
          const name = troop ? index_js_1.TROOPS[type].name : index_js_1.TYPES[type].name;
          return `<span class="catalog-icon ${troop ? 'troop' : ''}" aria-hidden="true"><img src="${preview}" alt="${(0, dom_js_1.esc)(name)}" width="72" height="64" decoding="async" loading="lazy" /></span>`;
      }
      function renderLedger(app) {
          const all = catalog(), cats = [...new Set(all.map((v) => v.d.category || (v.troop ? 'army' : 'settlement')))];
          if (!cats.includes(app.tab))
              app.tab = cats[0];
          (0, dom_js_1.element)('tabs').innerHTML = cats
              .map((c) => `<button role="tab" aria-selected="${c === app.tab}" data-tab="${(0, dom_js_1.esc)(c)}" class="${c === app.tab ? 'active' : ''}">${(0, dom_js_1.esc)(dom_js_1.names[c] || (0, dom_js_1.fmt)(c))}</button>`)
              .join('');
          (0, dom_js_1.element)('build-list').innerHTML = all
              .filter((v) => (v.d.category || (v.troop ? 'army' : 'settlement')) === app.tab)
              .map(({ type, d, troop }) => `<button class="build-card ${app.buildType === type ? 'selected' : ''}" data-type="${type}" data-troop="${troop}" title="${(0, dom_js_1.esc)(`${d.description || ''} ${('facility' in d ? d.facility : undefined) ? `نیازمند ${'facility' in d ? index_js_1.TYPES[d.facility].name : ''}. ` : ''}${(0, dom_js_1.costText)(d.cost)}`)}">${app.badge(type, troop)}<span><span class="build-title">${(0, dom_js_1.esc)(d.name)}<small>${troop ? 'استخدام' : `${'size' in d ? d.size : 0}×${'size' in d ? d.size : 0}`}</small></span><span class="cost">${(0, dom_js_1.esc)((0, dom_js_1.costText)(d.cost))}</span><span class="build-description">${(0, dom_js_1.esc)(d.description || `${d.hp} health · ${d.damage} attack`)}</span><span class="requirement"></span></span></button>`)
              .join('');
          (0, dom_js_1.element)('ledger-note').textContent = all.some((v) => v.troop && (v.d.category || 'army') === app.tab)
              ? 'نیروها را انتخاب کنید و برای حرکت یا حمله، مقصد را روی نقشه مشخص کنید.'
              : 'ساختمان را انتخاب کنید و روی زمین مجاز کلیک کنید. برای دیوار، روی نقشه بکشید. لغو با دکمهٔ لغو انتخاب.';
          app.refreshAffordability();
      }
      function refreshAffordability(app) {
          for (const b of document.querySelectorAll('.build-card')) {
              const d = b.dataset.troop === 'true'
                  ? index_js_1.TROOPS[b.dataset.type]
                  : index_js_1.TYPES[b.dataset.type], reason = app.requirement(d, b.dataset.troop === 'true', b.dataset.type);
              b.disabled = !!reason || app.state.status !== 'playing';
              b.classList.toggle('unaffordable', !!reason);
              b.querySelector('.requirement').textContent = reason;
              b.title = `${d.description || d.name}. ${reason || (0, dom_js_1.costText)(d.cost)}${('facility' in d ? d.facility : undefined) ? `. نیازمند ${'facility' in d ? index_js_1.TYPES[d.facility].name : ''}` : ''}`;
          }
      }
      function bindCatalog(app) {
          const pendingRecruit = new Set();
          (0, dom_js_1.element)('tabs').onclick = (e) => {
              const b = (0, dom_js_1.buttonTarget)(e);
              if (!b)
                  return;
              app.rallyBuilding = null;
              app.tab = b.dataset.tab ?? 'Town';
              app.buildType = null;
              app.renderer.buildType = null;
              app.renderLedger();
              app.selectionInfo();
          };
          (0, dom_js_1.element)('build-list').onclick = async (e) => {
              const b = (0, dom_js_1.buttonTarget)(e);
              if (!b || b.disabled)
                  return;
              e.preventDefault();
              e.stopPropagation();
              const type = b.dataset.type;
              if (b.dataset.troop === 'true') {
                  if (pendingRecruit.has(type))
                      return;
                  pendingRecruit.add(type);
                  b.disabled = true;
                  b.setAttribute('aria-busy', 'true');
                  const facility = app.state.buildings.find((v) => v.id === app.selectedBuilding &&
                      app.owned(v) &&
                      v.type === index_js_1.TROOPS[type].facility);
                  try {
                      const result = await app.act({
                          type: 'recruit',
                          unit: type,
                          ...(facility ? { facilityId: facility.id } : {}),
                      });
                      if (result.ok) {
                          app.toast(`${index_js_1.TROOPS[type].name} استخدام شد.`);
                          app.clearSelection();
                          app.renderLedger();
                          app.refresh();
                      }
                  }
                  finally {
                      pendingRecruit.delete(type);
                      b.removeAttribute('aria-busy');
                      if (b.isConnected)
                          app.refreshAffordability();
                  }
              }
              else {
                  app.rallyBuilding = null;
                  app.buildType = app.buildType === type ? null : type;
                  app.renderer.buildType = app.buildType;
                  app.selectedBuilding = null;
                  app.renderLedger();
                  app.selectionInfo();
                  app.updateHover();
              }
          };
      }
      
    },
    "js/client/ui/map-library.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.readMaps = readMaps;
      exports.mapLibraryNotice = mapLibraryNotice;
      exports.deleteUnsupportedMaps = deleteUnsupportedMaps;
      exports.saveMapCopy = saveMapCopy;
      exports.deleteMap = deleteMap;
      exports.getSelectedMap = getSelectedMap;
      exports.refreshMapSelectors = refreshMapSelectors;
      const index_js_1 = require("../../game/index.js");
      const KEY = 'crusader.maps.v1';
      const MAP_LIMIT = 20;
      function readMaps() {
          try {
              const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
              if (!Array.isArray(raw))
                  return [];
              return raw.slice(0, MAP_LIMIT).flatMap((entry) => {
                  try {
                      return typeof entry.id === 'string'
                          ? [{ id: entry.id, map: (0, index_js_1.decodeMap)(JSON.stringify(entry.map)) }]
                          : [];
                  }
                  catch {
                      return [];
                  }
              });
          }
          catch {
              return [];
          }
      }
      function mapLibraryNotice() {
          try {
              const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
              if (Array.isArray(raw) && raw.length === readMaps().length)
                  return '';
          }
          catch {
          }
          return 'Library contains unsupported or corrupt maps. Only 128 × 128, 256 × 256, and 512 × 512 version 2 maps are supported. Original browser storage was preserved. Remove unsupported legacy maps explicitly in the editor to save new maps; corrupt entries require recovery.';
      }
      function deleteUnsupportedMaps() {
          let raw;
          try {
              raw = JSON.parse(localStorage.getItem(KEY) || '[]');
          }
          catch {
              throw Error('Library data is corrupt or unavailable. Original storage was preserved.');
          }
          if (!Array.isArray(raw))
              throw Error('Library data is corrupt. Original storage was preserved.');
          const retained = raw.filter((entry) => {
              const map = entry?.map;
              return !(map && (map.version === 1 || map.width === 64 || map.height === 64));
          });
          const removed = raw.length - retained.length;
          if (removed)
              localStorage.setItem(KEY, JSON.stringify(retained));
          return removed;
      }
      function mutableMaps() {
          let raw;
          try {
              raw = JSON.parse(localStorage.getItem(KEY) || '[]');
          }
          catch {
              throw Error('Library data is corrupt or unavailable. Original storage was preserved. Export your editor draft; recover the library before saving or deleting.');
          }
          const maps = readMaps();
          if (!Array.isArray(raw) ||
              raw.length > MAP_LIMIT ||
              maps.length !== raw.length ||
              new Set(maps.map((item) => item.id)).size !== maps.length)
              throw Error('Library contains unsupported or corrupt entries. Original storage was preserved. Export your editor draft; recover the library before saving or deleting.');
          return maps;
      }
      function saveMapCopy(map) {
          const maps = mutableMaps();
          if (maps.length >= MAP_LIMIT)
              throw Error(`Library is full (${MAP_LIMIT} maps). Delete a map first.`);
          maps.push({ id: createUuid(), map: (0, index_js_1.decodeMap)((0, index_js_1.encodeMap)(map)) });
          try {
              localStorage.setItem(KEY, JSON.stringify(maps));
          }
          catch {
              throw Error('Map could not be saved. Browser storage is unavailable or full; export JSON to keep your work.');
          }
      }
      function deleteMap(id) {
          localStorage.setItem(KEY, JSON.stringify(mutableMaps().filter((item) => item.id !== id)));
      }
      function getSelectedMap(selector) {
          const value = document.getElementById(selector);
          const builtin = index_js_1.BUILTIN_MAPS.find((map) => `builtin-${map.width}` === value?.value);
          if (builtin)
              return builtin;
          if (!value?.value)
              throw Error('No map is selected. Choose a supported map before starting.');
          const map = readMaps().find((entry) => entry.id === value.value)?.map;
          if (!map || (0, index_js_1.validateMap)(map).errors.length)
              throw Error('The selected map is unavailable or no longer playable. Legacy 64 × 64 maps are unsupported. Choose a supported map again.');
          return map;
      }
      function refreshMapSelectors() {
          for (const id of ['skirmish-map', 'multiplayer-map']) {
              const select = document.getElementById(id);
              if (!select)
                  continue;
              const previous = select.value;
              select.replaceChildren(...index_js_1.BUILTIN_MAPS.map((map) => new Option(`${(0, index_js_1.mapSizeLabel)(map.width)} · ${map.name}`, `builtin-${map.width}`)));
              for (const { id, map } of readMaps())
                  if (!(0, index_js_1.validateMap)(map).errors.length)
                      select.add(new Option(`${map.name} · ${(0, index_js_1.mapSizeLabel)(map.width)}`, id));
              const notice = mapLibraryNotice();
              if (notice) {
                  const option = new Option(notice, '__unsupported-library');
                  option.disabled = true;
                  select.add(option);
              }
              if (previous && ![...select.options].some((option) => option.value === previous)) {
                  const unavailable = new Option('Selected map unavailable or unsupported · choose another map', previous);
                  unavailable.disabled = true;
                  select.add(unavailable);
              }
              if ([...select.options].some((option) => option.value === previous))
                  select.value = previous;
          }
      }
      
    },
    "js/client/ui/session-state.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.resetOfflineSession = resetOfflineSession;
      const index_js_1 = require("../../game/index.js");
      function resetOfflineSession(app) {
          app.online = false;
          app.room = null;
          app.team = 'player';
          app.started = false;
          app.paused = false;
          app.speed = 1;
          app.returnModal = null;
          app.networkMotion = null;
          app.pointer = null;
          app.accumulator = 0;
          app.selected.clear();
          app.pendingSelected.clear();
          app.groups.clear();
          app.selectedBuilding = null;
          app.rallyBuilding = null;
          app.buildType = null;
          app.orderMode = null;
          app.renderer.visualPositions.clear();
          app.renderer.selection = null;
          app.renderer.buildType = null;
          app.state = (0, index_js_1.createGame)({ mode: 'skirmish' });
          app.lastEvent = app.state.events.length;
          const event = app.state.events.at(-1);
          app.lastEventSignature = event ? `${event.time}:${event.text}` : '';
      }
      
    },
    "js/shared/protocol.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.isRecord = isRecord;
      exports.parseView = parseView;
      exports.parseReply = parseReply;
      const index_js_1 = require("../game/index.js");
      function isRecord(value) {
          return typeof value === 'object' && value !== null && !Array.isArray(value);
      }
      const playerTeam = (value) => value === 'player' || value === 'player2';
      const roomStatus = (value) => value === 'lobby' ||
          value === 'playing' ||
          value === 'paused' ||
          value === 'finished' ||
          value === 'aborted';
      const safeCount = (value) => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
      function parseView(value, knownMap) {
          const invalid = () => {
              throw Error('The host returned an invalid room snapshot.');
          };
          if (!isRecord(value))
              return invalid();
          const { code, team, isHost, status, revision, tick, multiplayerMode, difficulty, players, pauseReason, winner, } = value;
          if (typeof code !== 'string' ||
              !/^[A-Z0-9]{6}$/.test(code) ||
              !playerTeam(team) ||
              typeof isHost !== 'boolean' ||
              isHost !== (team === 'player') ||
              !roomStatus(status) ||
              !safeCount(revision) ||
              !safeCount(tick) ||
              (multiplayerMode !== 'coop' && multiplayerMode !== 'versus') ||
              (difficulty !== 'easy' && difficulty !== 'normal' && difficulty !== 'hard') ||
              !Array.isArray(players) ||
              players.length < 1 ||
              players.length > 2 ||
              (pauseReason !== null && typeof pauseReason !== 'string') ||
              (winner !== null && winner !== 'enemy' && !playerTeam(winner)))
              return invalid();
          const parsedPlayers = [];
          for (const raw of players) {
              const player = raw;
              if (!isRecord(player) ||
                  typeof player.name !== 'string' ||
                  player.name.length < 1 ||
                  player.name.length > 24 ||
                  !playerTeam(player.team) ||
                  typeof player.connected !== 'boolean' ||
                  parsedPlayers.some((p) => p.team === player.team))
                  return invalid();
              parsedPlayers.push({ name: player.name, team: player.team, connected: player.connected });
          }
          if (!parsedPlayers.some((p) => p.team === team))
              return invalid();
          const map = value.map === undefined && knownMap ? knownMap : (0, index_js_1.parseMap)(value.map);
          const fingerprint = (0, index_js_1.mapFingerprint)(map);
          if (value.mapFingerprint !== fingerprint)
              return invalid();
          let state = null;
          if (value.state !== null) {
              if (!isRecord(value.state))
                  return invalid();
              if (value.state.map !== undefined && (0, index_js_1.mapFingerprint)((0, index_js_1.parseMap)(value.state.map)) !== fingerprint)
                  return invalid();
              state = (0, index_js_1.deserializeSnapshot)(value.state, map);
              if ((0, index_js_1.mapFingerprint)(state.map) !== fingerprint ||
                  state.mode !== 'multiplayer' ||
                  state.multiplayerMode !== multiplayerMode ||
                  state.difficulty !== difficulty)
                  return invalid();
              const events = value.state.events;
              if (!Array.isArray(events))
                  return invalid();
              state.events = events
                  .map((event) => {
                  if (!isRecord(event) ||
                      typeof event.text !== 'string' ||
                      event.text.length > 500 ||
                      typeof event.time !== 'number' ||
                      !Number.isFinite(event.time) ||
                      event.time < 0)
                      return invalid();
                  return { text: event.text, time: event.time };
              })
                  .slice(-10);
          }
          if (status !== 'lobby' && status !== 'aborted' && state === null)
              return invalid();
          return {
              code,
              map,
              mapFingerprint: fingerprint,
              team,
              isHost,
              status,
              revision,
              tick,
              multiplayerMode,
              difficulty,
              players: parsedPlayers,
              state,
              pauseReason,
              winner,
          };
      }
      function parseReply(value, httpStatus, knownMap) {
          if (!isRecord(value) || typeof value.ok !== 'boolean')
              throw Error('The game host returned an invalid response.');
          const result = { ok: value.ok, httpStatus };
          if (value.reason !== undefined) {
              if (typeof value.reason !== 'string')
                  throw Error('Invalid response reason.');
              result.reason = value.reason;
          }
          if (value.token !== undefined) {
              if (typeof value.token !== 'string' || !/^[\w-]{43}$/.test(value.token))
                  throw Error('Invalid player token.');
              result.token = value.token;
          }
          if (value.view !== undefined)
              result.view = parseView(value.view, knownMap);
          if (value.unit !== undefined) {
              if (!isRecord(value.unit) || !safeCount(value.unit.id) || value.unit.id === 0)
                  throw Error('Invalid action receipt.');
              result.unitId = value.unit.id;
          }
          return result;
      }
      
    },
    "js/client/network.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.MultiplayerSession = void 0;
      const protocol_js_1 = require("../shared/protocol.js");
      const browserEnvironment = {
          request: (input, init) => fetch(input, init),
          storage: {
              getItem: (key) => sessionStorage.getItem(key),
              setItem: (key, value) => sessionStorage.setItem(key, value),
              removeItem: (key) => sessionStorage.removeItem(key),
          },
          openStream(url) {
              const source = new EventSource(url);
              return {
                  get readyState() {
                      return source.readyState;
                  },
                  onOpen(listener) {
                      source.onopen = listener;
                  },
                  onUpdate(listener) {
                      source.addEventListener('update', (event) => listener(String(event.data)));
                  },
                  onError(listener) {
                      source.onerror = listener;
                  },
                  close() {
                      source.close();
                  },
              };
          },
      };
      const STORAGE_KEY = 'stronghold-crusader-multiplayer-v2';
      class MultiplayerSession {
          onUpdate;
          onConnection;
          credentials = null;
          source = null;
          environment;
          view = null;
          generation = 0;
          pendingConnect = null;
          clientId;
          constructor({ onUpdate = () => { }, onConnection = () => { }, environment = browserEnvironment, } = {}) {
              this.environment = environment;
              this.onUpdate = onUpdate;
              this.onConnection = onConnection;
              this.credentials = null;
              this.source = null;
              this.view = null;
              this.generation = 0;
              this.pendingConnect = null;
              this.clientId = createUuid();
          }
          _save(credentials) {
              this.credentials = credentials;
              try {
                  if (credentials)
                      this.environment.storage.setItem(STORAGE_KEY, JSON.stringify(credentials));
                  else
                      this.environment.storage.removeItem(STORAGE_KEY);
              }
              catch {
              }
          }
          async _request(path, data, { authenticated = true, method = 'POST' } = {}) {
              const headers = { 'Content-Type': 'application/json' };
              if (authenticated && this.credentials)
                  headers.Authorization = `Bearer ${this.credentials.token}`;
              const response = await this.environment.request(path, {
                  method,
                  headers,
                  body: method === 'GET' ? undefined : JSON.stringify(data || {}),
                  cache: 'no-store',
                  referrerPolicy: 'no-referrer',
                  signal: AbortSignal.timeout(10000),
              });
              let result;
              try {
                  result = await response.json();
              }
              catch {
                  throw Error('The game host returned an invalid response.');
              }
              return (0, protocol_js_1.parseReply)(result, response.status, this.view?.map);
          }
          _publish(view) {
              this.view = view;
              this.onUpdate(view);
              return view;
          }
          async create({ name = 'Crusader', map, multiplayerMode = 'coop', difficulty = 'normal', } = {}) {
              const result = await this._request('/api/rooms', { name, multiplayerMode, difficulty, map }, { authenticated: false });
              if (!result.ok)
                  throw Error(result.reason);
              if (!result.view || !result.token)
                  throw Error('The host omitted player credentials.');
              this.disconnect();
              this._save({ code: result.view.code, token: result.token });
              this._publish(result.view);
              await this.connect();
              return this.view;
          }
          async join({ code = '', name = 'Crusader', } = {}) {
              code = String(code || '')
                  .trim()
                  .toUpperCase();
              if (!/^[A-Z0-9]{6}$/.test(code))
                  throw Error('Enter the six-character room code.');
              const result = await this._request(`/api/rooms/${code}/join`, { name }, { authenticated: false });
              if (!result.ok)
                  throw Error(result.reason);
              if (!result.view || !result.token)
                  throw Error('The host omitted player credentials.');
              this.disconnect();
              this._save({ code, token: result.token });
              this._publish(result.view);
              await this.connect();
              return this.view;
          }
          async reconnect() {
              let credentials;
              try {
                  credentials = JSON.parse(this.environment.storage.getItem(STORAGE_KEY) || 'null');
              }
              catch {
                  return false;
              }
              if (!(0, protocol_js_1.isRecord)(credentials) ||
                  typeof credentials.code !== 'string' ||
                  !/^[A-Z0-9]{6}$/.test(credentials.code) ||
                  typeof credentials.token !== 'string')
                  return false;
              this.credentials = { code: credentials.code, token: credentials.token };
              try {
                  const result = await this._request(`/api/session?code=${credentials.code}`, null, {
                      method: 'GET',
                  });
                  if (!result.ok) {
                      if ([401, 404, 410].includes(result.httpStatus))
                          this._save(null);
                      return false;
                  }
                  if (!result.view || result.view.status === 'aborted') {
                      this._save(null);
                      return false;
                  }
                  await this.connect();
                  return true;
              }
              catch (error) {
                  if (!(error instanceof Error && 'connectionHandled' in error && error.connectionHandled))
                      this.onConnection('disconnected');
                  return false;
              }
          }
          async connect(allowSettledRetry = true) {
              if (!this.credentials)
                  throw Error('Join or create a room first.');
              this.disconnect();
              const generation = this.generation;
              this.onConnection('connecting');
              const { code, token } = this.credentials;
              const source = this.environment.openStream(`/api/rooms/${code}/events?token=${encodeURIComponent(token)}&clientId=${this.clientId}`);
              this.source = source;
              let opened = false;
              return new Promise((resolve, reject) => {
                  const timeout = setTimeout(() => {
                      if (opened)
                          return;
                      source.close();
                      if (this.source === source)
                          this.source = null;
                      this.pendingConnect = null;
                      this.onConnection('disconnected');
                      reject(Error('Could not connect to the room. Refresh to reconnect.'));
                  }, 10000);
                  this.pendingConnect = () => {
                      clearTimeout(timeout);
                      reject(Error('Connection cancelled.'));
                  };
                  source.onOpen(() => {
                      if (generation !== this.generation)
                          return;
                      opened = true;
                      clearTimeout(timeout);
                      this.pendingConnect = null;
                      this.onConnection('connected');
                      resolve(this.view);
                  });
                  source.onUpdate((data) => {
                      if (generation !== this.generation)
                          return;
                      try {
                          this._publish((0, protocol_js_1.parseView)(JSON.parse(data), this.view?.map));
                      }
                      catch {
                          this.onConnection('disconnected');
                      }
                  });
                  source.onError(() => {
                      void handleError();
                  });
                  const handleError = async () => {
                      if (generation !== this.generation)
                          return;
                      if (source.readyState !== 2) {
                          this.onConnection('reconnecting');
                          return;
                      }
                      source.close();
                      clearTimeout(timeout);
                      let result = null;
                      let sawConflict = false;
                      for (let attempt = 0; attempt < 3; attempt++) {
                          try {
                              result = await this._request(`/api/session?code=${code}&clientId=${this.clientId}`, null, { method: 'GET' });
                          }
                          catch {
                          }
                          if (generation !== this.generation)
                              return;
                          if (result?.httpStatus === 409)
                              sawConflict = true;
                          if (result?.httpStatus !== 409 || attempt === 2)
                              break;
                          await new Promise((resolve) => setTimeout(resolve, 300));
                      }
                      if (generation !== this.generation)
                          return;
                      if (result?.ok && sawConflict && !opened && allowSettledRetry) {
                          this.source = null;
                          this.pendingConnect = null;
                          try {
                              await this.connect(false);
                              resolve(this.view);
                          }
                          catch (error) {
                              reject(error);
                          }
                          return;
                      }
                      this.source = null;
                      this.pendingConnect = null;
                      const conflict = result?.httpStatus === 409;
                      if (conflict || [401, 404, 410].includes(result?.httpStatus ?? 0))
                          this._save(null);
                      const message = conflict
                          ? result?.reason
                          : 'The multiplayer connection has closed. Return to the menu or refresh to reconnect.';
                      this.onConnection(conflict ? 'conflict' : 'disconnected', message);
                      if (!opened)
                          reject(Object.assign(Error(message), { connectionHandled: true }));
                  };
              });
          }
          async start() {
              if (!this.credentials)
                  throw Error('No active multiplayer session.');
              const result = await this._request(`/api/rooms/${this.credentials.code}/start`, {});
              if (!result.ok)
                  throw Error(result.reason);
              if (result.view)
                  this._publish(result.view);
              return result;
          }
          async action(action) {
              if (!this.credentials)
                  return { ok: false, reason: 'No active multiplayer session.', httpStatus: 401 };
              const requestId = createUuid();
              return this._request(`/api/rooms/${this.credentials.code}/action`, { action, requestId });
          }
          async leave() {
              const credentials = this.credentials;
              try {
                  if (credentials)
                      await this._request(`/api/rooms/${credentials.code}/leave`, {});
              }
              finally {
                  this.disconnect();
                  this._save(null);
                  this.view = null;
              }
          }
          disconnect() {
              this.generation++;
              if (this.pendingConnect) {
                  this.pendingConnect();
                  this.pendingConnect = null;
              }
              if (this.source) {
                  this.source.close();
                  this.source = null;
              }
              this.onConnection('disconnected');
          }
      }
      exports.MultiplayerSession = MultiplayerSession;
      
    },
    "js/client/ui/connection.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.resetTerminatedConnection = resetTerminatedConnection;
      exports.networkCall = networkCall;
      exports.leaveOnline = leaveOnline;
      exports.bindConnection = bindConnection;
      const map_library_js_1 = require("./map-library.js");
      const session_state_js_1 = require("./session-state.js");
      const index_js_1 = require("../../game/index.js");
      const network_js_1 = require("../network.js");
      const dom_js_1 = require("./dom.js");
      function resetToOffline(app) {
          (0, session_state_js_1.resetOfflineSession)(app);
          (0, dom_js_1.optionalElement)('menu-connection-notice')?.setAttribute('hidden', '');
          (0, dom_js_1.element)('connection-state').textContent = '';
          (0, dom_js_1.element)('network-error').textContent = '';
          app.center();
          app.renderLedger();
          app.refresh();
      }
      function resetTerminatedConnection(app, message) {
          resetToOffline(app);
          app.setModal('menu');
          let notice = (0, dom_js_1.optionalElement)('menu-connection-notice');
          if (!notice) {
              notice = document.createElement('p');
              notice.id = 'menu-connection-notice';
              notice.className = 'intro-copy';
              notice.setAttribute('role', 'status');
              notice.style.color = '#934d36';
              (0, dom_js_1.element)('menu').insertBefore(notice, (0, dom_js_1.element)('menu').querySelector('.menu-grid'));
          }
          notice.textContent = message;
          notice.hidden = false;
          app.toast(message);
      }
      async function networkCall(app, fn) {
          (0, dom_js_1.optionalElement)('menu-connection-notice')?.setAttribute('hidden', '');
          (0, dom_js_1.element)('network-error').textContent = 'Connecting…';
          try {
              await fn();
              (0, dom_js_1.element)('network-error').textContent = '';
          }
          catch (e) {
              (0, dom_js_1.element)('network-error').textContent = (0, dom_js_1.errorMessage)(e);
              app.toast((0, dom_js_1.errorMessage)(e));
          }
      }
      async function leaveOnline(app) {
          try {
              await app.net.leave();
          }
          catch {
          }
          resetToOffline(app);
      }
      function bindConnection(app) {
          app.net = new network_js_1.MultiplayerSession({
              onUpdate(view) {
                  const previousRoom = app.room;
                  app.room = view;
                  app.online = true;
                  app.team = view.team;
                  if (view.state) {
                      const next = view.state;
                      app.networkMotion = {
                          at: performance.now(),
                          from: new Map(next.units.map((u) => [
                              u.id,
                              app.renderer.visualPositions.get(u.id) ||
                                  app.state.units.find((v) => v.id === u.id) ||
                                  u,
                          ])),
                      };
                      app.state = next;
                      const first = !app.started || app.modal === 'lobby' || app.modal === 'multiplayer';
                      app.started = true;
                      app.lastEvent = Math.min(app.lastEvent, app.state.events.length);
                      if (first) {
                          app.clearSelection();
                          app.center();
                          app.renderLedger();
                      }
                      if (view.status === 'playing' &&
                          ['lobby', 'multiplayer', 'menu'].some((id) => id === app.modal))
                          app.setModal(null);
                      app.refresh();
                  }
                  if (view.status === 'lobby') {
                      app.started = false;
                      (0, dom_js_1.element)('lobby-code').textContent = view.code;
                      if (!(0, dom_js_1.optionalElement)('export-room-map')) {
                          const button = document.createElement('button');
                          button.id = 'export-room-map';
                          button.type = 'button';
                          button.textContent = 'Download shared map';
                          button.onclick = () => {
                              if (!app.room)
                                  return;
                              const map = app.room.map;
                              const url = URL.createObjectURL(new Blob([(0, index_js_1.encodeMap)(map)], { type: 'application/json' }));
                              const link = document.createElement('a');
                              link.href = url;
                              link.download = `${map.name.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64) || 'shared-map'}.crusader-map.json`;
                              link.click();
                              setTimeout(() => URL.revokeObjectURL(url), 1000);
                          };
                          (0, dom_js_1.element)('lobby-copy').insertAdjacentElement('afterend', button);
                      }
                      (0, dom_js_1.element)('lobby-copy').textContent =
                          `${view.multiplayerMode === 'coop' ? 'Cooperative defense' : 'Head-to-head conquest'} · ${view.map.name} (${view.map.width} × ${view.map.height}, ${view.mapFingerprint}) · Share this room code with the second player.`;
                      (0, dom_js_1.element)('lobby-players').innerHTML = view.players
                          .map((p) => `<div class="lobby-player"><i class="${p.team}"></i><b>${(0, dom_js_1.esc)(p.name)}</b><span>${p.connected ? 'Connected' : 'Disconnected'}</span></div>`)
                          .join('');
                      (0, dom_js_1.element)('start-room').hidden = !view.isHost;
                      (0, dom_js_1.element)('start-room').disabled =
                          view.players.length < 2 || view.players.some((p) => !p.connected);
                      if (previousRoom?.status !== 'lobby' || previousRoom.code !== view.code)
                          app.setModal('lobby');
                  }
                  if (view.status === 'paused' &&
                      (previousRoom?.status !== 'paused' || previousRoom.pauseReason !== view.pauseReason))
                      app.toast(view.pauseReason || 'The battle is paused while a player reconnects.');
                  if (view.status === 'aborted' && previousRoom?.status !== 'aborted') {
                      app.toast('The room has closed. Return to the menu to begin again.');
                      (0, dom_js_1.element)('connection-state').textContent = 'Room closed';
                  }
              },
              onConnection(status, message) {
                  if (message && (status === 'conflict' || status === 'disconnected')) {
                      app.resetTerminatedConnection(message);
                      return;
                  }
                  if (message)
                      app.toast(message);
                  (0, dom_js_1.element)('connection-state').textContent = app.online
                      ? `${status} · ${app.team === 'player2' ? 'Blue' : 'Teal'} realm`
                      : '';
              },
          });
          (0, dom_js_1.element)('create-room').onclick = () => app.networkCall(() => app.net.create({
              map: (0, map_library_js_1.getSelectedMap)('multiplayer-map'),
              name: (0, dom_js_1.element)('player-name').value,
              multiplayerMode: (0, dom_js_1.element)('multiplayer-mode').value === 'versus' ? 'versus' : 'coop',
              difficulty: 'normal',
          }));
          (0, dom_js_1.element)('join-room').onclick = () => app.networkCall(() => app.net.join({
              code: (0, dom_js_1.element)('room-code').value.trim().toUpperCase(),
              name: (0, dom_js_1.element)('player-name').value,
          }));
          (0, dom_js_1.element)('start-room').onclick = () => app.networkCall(() => app.net.start());
          (0, dom_js_1.element)('leave-room').onclick = async () => {
              await app.leaveOnline();
              app.setModal('menu');
          };
      }
      
    },
    "js/client/ui/map-editor-model.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.EditorDraftStorage = exports.EditorHistory = exports.cloneMap = void 0;
      exports.strokeCells = strokeCells;
      exports.paintStroke = paintStroke;
      exports.decodeDraft = decodeDraft;
      exports.updateMetadata = updateMetadata;
      const index_js_1 = require("../../game/index.js");
      const cloneMap = (map) => JSON.parse(JSON.stringify(map));
      exports.cloneMap = cloneMap;
      function strokeCells(from, to) {
          let x = from.x, y = from.y;
          const dx = Math.abs(to.x - x), dy = -Math.abs(to.y - y), sx = x < to.x ? 1 : -1, sy = y < to.y ? 1 : -1;
          let error = dx + dy;
          const points = [];
          for (;;) {
              points.push({ x, y });
              if (x === to.x && y === to.y)
                  return points;
              const twice = 2 * error;
              if (twice >= dy) {
                  error += dy;
                  x += sx;
              }
              if (twice <= dx) {
                  error += dx;
                  y += sy;
              }
          }
      }
      function paintStroke(map, from, to, brush, size) {
          const anchor = {
              x: Math.max(1, Math.min(map.width - 2, to.x)),
              y: Math.max(1, Math.min(map.height - 2, to.y)),
          };
          if (brush === 'raid')
              return { ...map, raid: anchor };
          if (['player', 'player2', 'enemy'].includes(brush))
              return { ...map, spawns: { ...map.spawns, [brush]: anchor } };
          if (!'swgtrip'.includes(brush) || brush.length !== 1)
              return map;
          const rows = [...map.terrain], changed = new Map(), radius = (size - 1) / 2;
          for (const { x, y } of strokeCells(from, to))
              for (let yy = Math.max(0, y - radius); yy <= Math.min(map.height - 1, y + radius); yy++)
                  for (let xx = Math.max(0, x - radius); xx <= Math.min(map.width - 1, x + radius); xx++) {
                      let row = changed.get(yy);
                      if (!row) {
                          row = [...rows[yy]];
                          changed.set(yy, row);
                      }
                      row[xx] = brush;
                  }
          for (const [y, row] of changed)
              rows[y] = row.join('');
          return { ...map, terrain: rows };
      }
      class EditorHistory {
          past = [];
          future = [];
          get canUndo() {
              return this.past.length > 0;
          }
          get canRedo() {
              return this.future.length > 0;
          }
          checkpoint(map) {
              this.past.push((0, exports.cloneMap)(map));
              if (this.past.length > 60)
                  this.past.shift();
              this.future = [];
          }
          undo(map) {
              const previous = this.past.pop();
              if (!previous)
                  return map;
              this.future.push((0, exports.cloneMap)(map));
              return previous;
          }
          redo(map) {
              const next = this.future.pop();
              if (!next)
                  return map;
              this.past.push((0, exports.cloneMap)(map));
              return next;
          }
      }
      exports.EditorHistory = EditorHistory;
      function decodeDraft(raw) {
          if (new TextEncoder().encode(raw).length > index_js_1.MAX_MAP_BYTES)
              throw Error('Recovery draft is too large.');
          const candidate = JSON.parse(raw);
          if (!candidate ||
              typeof candidate !== 'object' ||
              !('name' in candidate) ||
              typeof candidate.name !== 'string')
              throw Error('Invalid recovery draft.');
          const map = (0, index_js_1.parseMap)({
              ...candidate,
              name: candidate.name.trim() ? candidate.name : 'Untitled map',
          });
          return { ...map, name: candidate.name };
      }
      function updateMetadata(map, fields) {
          return map.name === fields.name &&
              map.author === fields.author &&
              map.description === fields.description
              ? map
              : { ...map, ...fields };
      }
      class EditorDraftStorage {
          read;
          write;
          protectedDraft = false;
          constructor(read, write) {
              this.read = read;
              this.write = write;
          }
          recover() {
              try {
                  const raw = this.read();
                  return raw ? decodeDraft(raw) : undefined;
              }
              catch (error) {
                  this.protectedDraft = true;
                  throw error;
              }
          }
          persist(raw) {
              if (this.protectedDraft)
                  return false;
              this.write(raw);
              return true;
          }
          replace(raw) {
              this.write(raw);
              this.protectedDraft = false;
          }
      }
      exports.EditorDraftStorage = EditorDraftStorage;
      
    },
    "js/client/ui/map-editor.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.bindMapEditor = bindMapEditor;
      const index_js_1 = require("../../game/index.js");
      const map_library_js_1 = require("./map-library.js");
      const colors = {
          s: '#d3b47b',
          w: '#438f94',
          g: '#95aa61',
          t: '#446a3c',
          r: '#b5a586',
          i: '#827b63',
          p: '#514d38',
      };
      const map_editor_model_js_1 = require("./map-editor-model.js");
      const DRAFT_KEY = 'crusader.editor-draft.v1';
      function bindMapEditor(app) {
          const backdrop = document.getElementById('modal-backdrop');
          const panel = document.createElement('section');
          panel.id = 'maps';
          panel.className = 'modal map-editor';
          panel.hidden = true;
          panel.setAttribute('role', 'dialog');
          panel.setAttribute('aria-modal', 'true');
          panel.setAttribute('aria-label', 'Map builder');
          panel.innerHTML = `<header><div><div class="eyebrow">THE CARTOGRAPHER</div><h1>Maps & editor</h1></div><button id="map-close">Back to menu</button></header>
        <div class="map-workspace"><div class="map-tools"><label>Name<input id="map-name" maxlength="80"></label><label>Author<input id="map-author" maxlength="80"></label><label>Description<textarea id="map-description" maxlength="500" rows="2"></textarea></label>
        <label>Paint / place<select id="map-brush"><option value="s">Sand</option><option value="w">Water</option><option value="g">Grass</option><option value="t">Trees</option><option value="r">Stone</option><option value="i">Iron</option><option value="p">Pitch</option><option value="player">Player keep</option><option value="player2">Second player keep</option><option value="enemy">Enemy keep</option><option value="raid">Raid entry</option></select></label><label>Brush size<select id="map-size"><option>1</option><option>3</option><option>5</option></select></label>
        <div class="map-actions"><button id="map-undo">Undo</button><button id="map-redo">Redo</button><button id="map-template">Default template</button><label>New map size<select id="map-dimensions"><option value="128">Small · 128 × 128</option><option value="256">Medium · 256 × 256</option><option value="512">Large · 512 × 512</option></select></label><button id="map-blank">Blank sand</button></div>
        <small id="map-library-notice" role="status"></small><label>Local library<select id="map-library"><option value="">Choose saved map</option></select></label><div class="map-actions"><button id="map-open">Open copy</button><button id="map-delete">Delete selected</button><button id="map-delete-unsupported">Delete unsupported legacy maps</button><button id="map-save">Save new copy / draft</button></div><small>Up to 20 maps in this browser. Each save creates a new copy. Export for a durable backup. Drafts with errors cannot be played.</small></div>
        <div class="map-canvas-wrap"><small id="map-current-size"></small><label>Editor zoom<select id="map-zoom"><option value="1">Fit</option><option value="2">2×</option><option value="4">4×</option><option value="8">8×</option></select></label><div class="map-viewport"><canvas id="map-canvas" width="768" height="768" aria-label="128 by 128 map painting canvas"></canvas></div><small>برای رسیدن به خانه‌های دورتر نقشه را پیمایش کنید. با کشیدن روی نقشه نقاشی کنید. P1 / P2 / E محل دژها و R ورودی یورش را نشان می‌دهند.</small></div>
        <div class="map-tools"><div id="map-draft-state" role="status"></div><button id="map-replace-draft" hidden>Replace unsupported browser draft</button><div id="map-status" role="status"></div><div id="map-issues"></div><label>Play mode<select id="map-mode"><option value="sandbox">Sandbox playtest</option><option value="skirmish">Skirmish</option><option value="survival">Survival</option></select></label><label>Difficulty<select id="map-difficulty"><option value="easy">Easy</option><option value="normal" selected>Normal</option><option value="hard">Hard</option></select></label><button id="map-play" class="primary">Play this map</button><small>Use Return to editor during playtest to keep editing the same draft.</small><button id="map-export">Export .crusader-map.json</button><label>Import map file<input id="map-file" type="file" accept=".json,.crusader-map.json,application/json"></label><label>Paste map JSON / export text<textarea id="map-json" rows="7" spellcheck="false"></textarea></label><button id="map-import">Import pasted JSON</button><button id="map-json-export">Show export JSON</button></div></div>`;
          backdrop.append(panel);
          const el = (id) => document.getElementById(id);
          const input = (id) => el(id);
          const status = (message) => {
              el('map-status').textContent = message;
          };
          let draft = (0, map_editor_model_js_1.cloneMap)(index_js_1.SMALL_MAP), painting = false, metadataPending = false, lastCell = null;
          const history = new map_editor_model_js_1.EditorHistory();
          let savedContent = JSON.stringify(draft);
          const checkpoint = () => history.checkpoint(draft);
          const draftStorage = new map_editor_model_js_1.EditorDraftStorage(() => localStorage.getItem(DRAFT_KEY), (raw) => localStorage.setItem(DRAFT_KEY, raw));
          function recover() {
              try {
                  const recovered = draftStorage.recover();
                  if (recovered) {
                      draft = recovered;
                      status('Recovered editor draft from this browser.');
                  }
              }
              catch (error) {
                  el('map-replace-draft').hidden = false;
                  status(`Draft recovery unavailable: ${String(error)}. Only version 2 maps of 128 × 128, 256 × 256, or 512 × 512 are supported. Original browser draft was preserved; showing a new Small template. Recovery stays protected until you explicitly replace the browser draft.`);
              }
          }
          function persistDraft() {
              if (draftStorage.protectedDraft) {
                  el('map-draft-state').textContent =
                      'Original browser draft preserved · current edits are not saved for recovery. Export your work or explicitly replace the browser draft.';
                  return;
              }
              el('map-draft-state').textContent =
                  JSON.stringify(draft) === savedContent
                      ? 'Saved copy / template'
                      : 'Unsaved library changes · recovery saved';
              try {
                  const raw = JSON.stringify(draft);
                  if (new TextEncoder().encode(raw).length > index_js_1.MAX_MAP_BYTES)
                      throw Error('Draft too large');
                  draftStorage.persist(raw);
              }
              catch (error) {
                  el('map-draft-state').textContent = 'Unsaved changes · recovery unavailable';
                  status(`Keep an export backup. ${String(error)}`);
              }
          }
          el('map-replace-draft').onclick = () => {
              if (!window.confirm('Replace the unsupported browser draft with the current map? The original draft will be permanently overwritten.'))
                  return;
              try {
                  const raw = JSON.stringify(draft);
                  if (new TextEncoder().encode(raw).length > index_js_1.MAX_MAP_BYTES)
                      throw Error('Draft too large');
                  draftStorage.replace(raw);
                  el('map-replace-draft').hidden = true;
                  persistDraft();
                  status('Browser recovery draft replaced with the current map.');
              }
              catch (error) {
                  status(`Original browser draft remains protected. ${String(error)}`);
              }
          };
          recover();
          const canvas = el('map-canvas'), ctx = canvas.getContext('2d');
          function library() {
              const select = el('map-library');
              select.replaceChildren(new Option('Choose saved map', ''));
              el('map-library-notice').textContent = (0, map_library_js_1.mapLibraryNotice)();
              for (const item of (0, map_library_js_1.readMaps)())
                  select.add(new Option(`${item.map.name} · ${(0, index_js_1.mapSizeLabel)(item.map.width)}${(0, index_js_1.validateMap)(item.map).errors.length ? ' (draft)' : ''}`, item.id));
              (0, map_library_js_1.refreshMapSelectors)();
          }
          const terrainCanvas = document.createElement('canvas'), terrainContext = terrainCanvas.getContext('2d');
          let drawnRows = [];
          function fitCanvas() {
              const viewport = canvas.parentElement, width = viewport.getBoundingClientRect().width;
              if (width <= 0)
                  return;
              const fit = Math.min(width, window.innerHeight * 0.65);
              viewport.style.height = `${fit}px`;
              canvas.style.width = `${fit * Number(input('map-zoom').value)}px`;
          }
          input('map-zoom').onchange = fitCanvas;
          window.addEventListener('resize', fitCanvas);
          function draw() {
              const resolution = Math.max(768, draft.width * 2);
              if (canvas.width !== resolution) {
                  canvas.width = resolution;
                  canvas.height = resolution;
              }
              const cell = canvas.width / draft.width;
              fitCanvas();
              el('map-current-size').textContent = `Editing ${(0, index_js_1.mapSizeLabel)(draft.width)}`;
              canvas.setAttribute('aria-label', `${(0, index_js_1.mapSizeLabel)(draft.width)} map painting canvas`);
              if (terrainCanvas.width !== draft.width) {
                  terrainCanvas.width = draft.width;
                  terrainCanvas.height = draft.height;
                  drawnRows = [];
              }
              for (let y = 0; y < draft.height; y++) {
                  if (drawnRows[y] === draft.terrain[y])
                      continue;
                  const row = terrainContext.createImageData(draft.width, 1);
                  for (let x = 0; x < draft.width; x++) {
                      const color = colors[draft.terrain[y][x]];
                      row.data[x * 4] = parseInt(color.slice(1, 3), 16);
                      row.data[x * 4 + 1] = parseInt(color.slice(3, 5), 16);
                      row.data[x * 4 + 2] = parseInt(color.slice(5, 7), 16);
                      row.data[x * 4 + 3] = 255;
                  }
                  terrainContext.putImageData(row, 0, y);
              }
              drawnRows = draft.terrain;
              ctx.imageSmoothingEnabled = false;
              ctx.drawImage(terrainCanvas, 0, 0, canvas.width, canvas.height);
              ctx.strokeStyle = '#00000012';
              ctx.lineWidth = 1;
              ctx.beginPath();
              for (let i = 0; i <= draft.width; i++) {
                  ctx.moveTo(i * cell, 0);
                  ctx.lineTo(i * cell, canvas.height);
                  ctx.moveTo(0, i * cell);
                  ctx.lineTo(canvas.width, i * cell);
              }
              ctx.stroke();
              for (const [team, point] of Object.entries(draft.spawns)) {
                  ctx.strokeStyle = team === 'enemy' ? '#a23625' : team === 'player2' ? '#345795' : '#126569';
                  ctx.lineWidth = 2;
                  for (const [type, dx, dy] of index_js_1.STARTER_BUILDINGS) {
                      const size = index_js_1.TYPES[type].size;
                      ctx.fillStyle = '#ffffff30';
                      ctx.fillRect((point.x + dx) * cell, (point.y + dy) * cell, size * cell, size * cell);
                      ctx.strokeRect((point.x + dx) * cell, (point.y + dy) * cell, size * cell, size * cell);
                  }
              }
              for (const [name, point] of Object.entries({ ...draft.spawns, raid: draft.raid })) {
                  ctx.fillStyle =
                      name === 'raid'
                          ? '#a73529'
                          : name === 'enemy'
                              ? '#bc523c'
                              : name === 'player2'
                                  ? '#456fbd'
                                  : '#127f80';
                  ctx.fillRect(point.x * cell, point.y * cell, name === 'raid' ? cell : cell * 3, name === 'raid' ? cell : cell * 3);
                  ctx.fillStyle = '#fff';
                  ctx.font = 'bold 12px Inter';
                  ctx.fillText({ player: 'P1', player2: 'P2', enemy: 'E', raid: 'R' }[name], Math.min(canvas.width - 18, point.x * cell + 1), Math.min(canvas.height - 2, point.y * cell + 12));
              }
              el('map-undo').disabled = !history.canUndo;
              el('map-redo').disabled = !history.canRedo;
              if (painting || metadataPending) {
                  el('map-play').disabled = true;
                  el('map-issues').textContent = painting
                      ? 'Painting · readiness checks resume when the stroke ends.'
                      : 'Checking updated map details…';
                  return;
              }
              const { errors, warnings } = (0, index_js_1.validateMap)(draft);
              el('map-issues').replaceChildren();
              for (const message of [
                  ...errors.map((e) => `Error: ${e}`),
                  ...warnings.map((e) => `Warning: ${e}`),
              ]) {
                  const p = document.createElement('p');
                  p.textContent = message;
                  el('map-issues').append(p);
              }
              if (!errors.length && !warnings.length)
                  el('map-issues').textContent = 'Ready to play.';
              el('map-play').disabled = errors.length > 0;
          }
          function load(map) {
              checkpoint();
              draft = (0, map_editor_model_js_1.cloneMap)(map);
              persistDraft();
              input('map-name').value = draft.name;
              input('map-author').value = draft.author;
              input('map-description').value = draft.description;
              draw();
          }
          let metadataSession = false;
          let recoveryTimer;
          function flushMetadata() {
              const updated = (0, map_editor_model_js_1.updateMetadata)(draft, {
                  name: input('map-name').value,
                  author: input('map-author').value,
                  description: input('map-description').value,
              });
              if (updated !== draft) {
                  if (!metadataSession)
                      checkpoint();
                  metadataSession = true;
                  draft = updated;
              }
              clearTimeout(recoveryTimer);
              metadataPending = false;
              draw();
              persistDraft();
          }
          for (const field of ['name', 'author', 'description']) {
              const control = input(`map-${field}`);
              control.addEventListener('focus', () => {
                  metadataSession = false;
              });
              control.addEventListener('input', () => {
                  const updated = (0, map_editor_model_js_1.updateMetadata)(draft, {
                      name: input('map-name').value,
                      author: input('map-author').value,
                      description: input('map-description').value,
                  });
                  if (updated !== draft) {
                      if (!metadataSession)
                          checkpoint();
                      metadataSession = true;
                      draft = updated;
                      metadataPending = true;
                      draw();
                  }
                  clearTimeout(recoveryTimer);
                  recoveryTimer = setTimeout(() => {
                      metadataPending = false;
                      draw();
                      persistDraft();
                  }, 250);
              });
              control.addEventListener('blur', () => {
                  flushMetadata();
                  metadataSession = false;
              });
          }
          panel.addEventListener('click', (event) => {
              if (event.target instanceof Element && event.target.closest('button'))
                  flushMetadata();
          }, true);
          function paint(e) {
              const rect = canvas.getBoundingClientRect(), x = Math.max(0, Math.min(draft.width - 1, Math.floor(((e.clientX - rect.left) / rect.width) * draft.width))), y = Math.max(0, Math.min(draft.height - 1, Math.floor(((e.clientY - rect.top) / rect.height) * draft.height)));
              const cell = { x, y };
              if (lastCell?.x === x && lastCell.y === y)
                  return;
              draft = (0, map_editor_model_js_1.paintStroke)(draft, lastCell || cell, cell, input('map-brush').value, Number(input('map-size').value));
              lastCell = cell;
              draw();
          }
          canvas.onpointerdown = (e) => {
              if (e.button !== 0)
                  return;
              e.preventDefault();
              flushMetadata();
              metadataSession = false;
              checkpoint();
              painting = true;
              lastCell = null;
              canvas.setPointerCapture(e.pointerId);
              paint(e);
          };
          canvas.onpointermove = (e) => {
              if (painting)
                  paint(e);
          };
          function finishStroke() {
              if (!painting)
                  return;
              painting = false;
              lastCell = null;
              draw();
              persistDraft();
          }
          canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = finishStroke;
          window.addEventListener('blur', finishStroke);
          el('map-undo').onclick = () => {
              draft = history.undo(draft);
              persistDraft();
              sync();
          };
          el('map-redo').onclick = () => {
              draft = history.redo(draft);
              persistDraft();
              sync();
          };
          function sync() {
              input('map-name').value = draft.name;
              input('map-author').value = draft.author;
              input('map-description').value = draft.description;
              draw();
          }
          el('map-template').onclick = () => load(index_js_1.BUILTIN_MAPS.find((map) => map.width === Number(input('map-dimensions').value)));
          el('map-blank').onclick = () => {
              const template = index_js_1.BUILTIN_MAPS.find((map) => map.width === Number(input('map-dimensions').value));
              load({
                  ...template,
                  name: 'Untitled map',
                  author: '',
                  description: '',
                  terrain: Array(template.height).fill('s'.repeat(template.width)),
              });
          };
          el('map-close').onclick = () => app.setModal('menu');
          el('map-delete-unsupported').onclick = () => {
              try {
                  if (!window.confirm('Permanently delete unsupported version 1 and 64 × 64 library maps? All other entries will be preserved.'))
                      return;
                  const removed = (0, map_library_js_1.deleteUnsupportedMaps)();
                  library();
                  status(`${removed} unsupported legacy library map${removed === 1 ? '' : 's'} deleted. Other entries were preserved.${(0, map_library_js_1.mapLibraryNotice)() ? ' Unsupported or corrupt entries remain and require manual recovery.' : ''}`);
              }
              catch (error) {
                  status(String(error));
              }
          };
          el('map-save').onclick = () => {
              try {
                  (0, map_library_js_1.saveMapCopy)(draft);
                  savedContent = JSON.stringify(draft);
                  persistDraft();
                  library();
                  status((0, index_js_1.validateMap)(draft).errors.length
                      ? 'Draft saved. Resolve errors before playing.'
                      : 'Playable map saved as a new copy.');
              }
              catch (e) {
                  status(String(e));
              }
          };
          el('map-open').onclick = () => {
              const item = (0, map_library_js_1.readMaps)().find((item) => item.id === input('map-library').value);
              if (item) {
                  load(item.map);
                  status('Opened a copy. Current work remains available with Undo.');
              }
          };
          el('map-delete').onclick = () => {
              try {
                  (0, map_library_js_1.deleteMap)(input('map-library').value);
                  library();
                  status('Selected library copy deleted. Editor draft retained.');
              }
              catch (e) {
                  status(String(e));
              }
          };
          function importRaw(raw) {
              try {
                  load((0, index_js_1.decodeMap)(raw));
                  status('Imported into editor. Save a copy to add it to your library.');
              }
              catch (e) {
                  status(`Import failed: ${String(e)}`);
              }
          }
          el('map-import').onclick = () => importRaw(input('map-json').value);
          input('map-file').onchange = async () => {
              const file = input('map-file').files?.[0];
              if (!file)
                  return;
              if (file.size > index_js_1.MAX_MAP_BYTES) {
                  status(`Map file is too large (${index_js_1.MAX_MAP_BYTES / 1024} KB maximum).`);
                  return;
              }
              try {
                  importRaw(await file.text());
              }
              catch (e) {
                  status(String(e));
              }
              input('map-file').value = '';
          };
          el('map-json-export').onclick = () => {
              try {
                  input('map-json').value = (0, index_js_1.encodeMap)(draft);
                  status('Export JSON is ready to copy.');
              }
              catch (error) {
                  status(`Export failed: ${String(error)}`);
              }
          };
          el('map-export').onclick = () => {
              let json;
              try {
                  json = (0, index_js_1.encodeMap)(draft);
              }
              catch (error) {
                  status(`Export failed: ${String(error)}`);
                  return;
              }
              const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
              const a = document.createElement('a');
              a.href = url;
              a.download = `${draft.name.replace(/[^a-z0-9_-]/gi, '-') || 'map'}.crusader-map.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 1000);
          };
          const returnButton = document.createElement('button');
          returnButton.id = 'return-map-editor';
          returnButton.textContent = 'Return to editor';
          returnButton.hidden = true;
          el('menu-button').after(returnButton);
          returnButton.onclick = () => {
              if (app.online)
                  return;
              app.setModal('maps');
              fitCanvas();
              returnButton.hidden = true;
          };
          el('map-play').onclick = () => {
              if ((0, index_js_1.validateMap)(draft).errors.length)
                  return;
              app.begin({
                  mode: input('map-mode').value,
                  difficulty: input('map-difficulty').value,
                  map: (0, index_js_1.decodeMap)((0, index_js_1.encodeMap)(draft)),
              });
              returnButton.hidden = false;
          };
          for (const id of ['skirmish', 'multiplayer']) {
              const label = document.createElement('label');
              label.className = 'form-label';
              label.textContent = 'Map';
              const select = document.createElement('select');
              select.id = `${id}-map`;
              label.append(select);
              el(id).querySelector('h1').after(label);
          }
          el('open-maps').onclick = () => {
              library();
              app.setModal('maps');
              fitCanvas();
          };
          library();
          sync();
          el('map-draft-state').textContent = draftStorage.protectedDraft
              ? 'Original browser draft preserved · export current edits or explicitly replace the browser draft.'
              : JSON.stringify(draft) === savedContent
                  ? 'Default template'
                  : 'Recovered draft · save a library copy or export';
          draw();
      }
      
    },
    "js/client/ui/hud.js": function (module, exports, require) {
      "use strict";
      var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          var desc = Object.getOwnPropertyDescriptor(m, k);
          if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
            desc = { enumerable: true, get: function() { return m[k]; } };
          }
          Object.defineProperty(o, k2, desc);
      }) : (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          o[k2] = m[k];
      }));
      var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
          Object.defineProperty(o, "default", { enumerable: true, value: v });
      }) : function(o, v) {
          o["default"] = v;
      });
      var __importStar = (this && this.__importStar) || (function () {
          var ownKeys = function(o) {
              ownKeys = Object.getOwnPropertyNames || function (o) {
                  var ar = [];
                  for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
                  return ar;
              };
              return ownKeys(o);
          };
          return function (mod) {
              if (mod && mod.__esModule) return mod;
              var result = {};
              if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
              __setModuleDefault(result, mod);
              return result;
          };
      })();
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.refresh = refresh;
      exports.bindHud = bindHud;
      const sim = __importStar(require("../../game/index.js"));
      const index_js_1 = require("../../game/index.js");
      const dom_js_1 = require("./dom.js");
      function refresh(app) {
          if (app.rallyBuilding != null &&
              !app.state.buildings.some((b) => b.id === app.rallyBuilding &&
                  b.hp > 0 &&
                  app.owned(b) &&
                  ['barracks', 'mercenary', 'siege'].includes(b.type))) {
              app.rallyBuilding = null;
              app.toast('Rally placement cancelled: the recruiting facility is no longer available.');
          }
          for (const [id, expires] of app.pendingSelected) {
              if (app.state.units.some((u) => u.id === id && app.owned(u))) {
                  app.selected.add(id);
                  app.pendingSelected.delete(id);
              }
              else if (performance.now() > expires)
                  app.pendingSelected.delete(id);
          }
          const r = app.resources(), f = app.faction(), rates = (0, index_js_1.income)(app.state, app.viewTeam());
          (0, dom_js_1.element)('resources').innerHTML = ['wood', 'stone', 'food', 'gold']
              .map((k) => `<div class="resource" title="${(0, dom_js_1.fmt)(k)} · net ${Number(rates[k] || 0).toFixed(1)} per second"><span class="resource-icon ${k}">${{ wood: '▰', stone: '◆', food: '♧', gold: '◉' }[k]}</span><span><b>${Math.floor(r[k] || 0)}</b><small>${Number(rates[k] || 0) >= 0 ? '+' : ''}${Number(rates[k] || 0).toFixed(1)} /s</small></span><label>${k.toUpperCase()}</label></div>`)
              .join('');
          (0, dom_js_1.element)('population').textContent =
              `${(0, index_js_1.population)(app.state, app.team)} / ${(0, index_js_1.capacity)(app.state, app.team)}`;
          (0, dom_js_1.element)('workers').textContent =
              `${Math.min((0, index_js_1.workforce)(app.state, app.team), f.civilians)} / ${f.civilians} کارگر مشغول`;
          (0, dom_js_1.element)('popularity').textContent = `${Math.round(f.popularity)}%`;
          const politics = (0, index_js_1.popularityBreakdown)(app.state, app.viewTeam()), rule = (0, index_js_1.fearFactor)(app.state, app.viewTeam()), signed = (n) => `${n >= 0 ? '+' : ''}${n}`;
          (0, dom_js_1.element)('popularity-detail').textContent =
              `هدف ${politics.target}% · جیره ${signed(politics.rations)}، مالیات ${signed(politics.tax)}، ایمان ${signed(politics.faith)}، نوشیدنی ${signed(politics.ale)}، حکومت ${signed(politics.fear)}${politics.hunger ? `، گرسنگی ${politics.hunger}` : ''}. ${f.popularity >= 55 ? 'ممکن است ساکنان تازه وارد شوند.' : f.popularity < 35 ? 'ساکنان در حال ترک آبادی هستند.' : 'جمعیت پایدار است.'}`;
          (0, dom_js_1.element)('ruler-status').textContent =
              `${rule.score > 0 ? 'مهربانانه' : rule.score < 0 ? 'هراس‌انگیز' : 'متعادل'} · ${signed(rule.score)} / ±۵`;
          (0, dom_js_1.element)('ruler-meter').value = rule.score;
          (0, dom_js_1.element)('ruler-effects').textContent =
              `بهره‌وری ${Math.round(rule.productivity * 100)}٪ · قدرت نیروها ${Math.round(rule.morale * 100)}٪`;
          if (document.activeElement !== (0, dom_js_1.element)('tax'))
              (0, dom_js_1.element)('tax').value = String(f.tax);
          if (document.activeElement !== (0, dom_js_1.element)('rations'))
              (0, dom_js_1.element)('rations').value = String(f.rations);
          const keep = app.state.buildings.find((b) => app.owned(b) && b.type === 'keep'), hp = Math.round(((keep?.hp || 0) / index_js_1.TYPES.keep.hp) * 100);
          const fires = app.state.buildings.filter((b) => app.owned(b) && b.fire).length;
          (0, dom_js_1.element)('keep-status').textContent =
              `سلامت دژ · ${hp}٪${fires ? ` · ${fires} ساختمان در آتش` : ''}`;
          (0, dom_js_1.element)('keep-health').style.width = hp + '%';
          (0, dom_js_1.element)('clock').textContent = `${(0, dom_js_1.time)(app.state.time)} · روز ${Math.floor(app.state.time / 300) + 1}`;
          (0, dom_js_1.element)('quick-raid-tab').hidden = app.state.mode !== 'sandbox';
          (0, dom_js_1.element)('invasion').hidden = app.state.mode !== 'sandbox';
          (0, dom_js_1.element)('invasion').disabled = !!app.state.invasionActive;
          for (const id of app.selected)
              if (!app.state.units.some((u) => u.id === id && app.owned(u)))
                  app.selected.delete(id);
          app.selectionInfo();
          app.refreshAffordability();
          (0, dom_js_1.element)('pause').textContent = app.paused ? '▶' : 'Ⅱ';
          (0, dom_js_1.element)('pause').setAttribute('aria-label', app.paused ? 'ادامه بازی' : 'توقف بازی');
          for (const b of document.querySelectorAll('[data-speed]'))
              b.classList.toggle('active', Number(b.dataset.speed) === app.speed);
          for (const id of ['save', 'load', 'pause'])
              (0, dom_js_1.element)(id).disabled = app.online;
          (0, dom_js_1.element)('save').disabled = app.online || !app.started || app.state.status !== 'playing';
          (0, dom_js_1.element)('save').hidden = app.online;
          (0, dom_js_1.element)('load').hidden = app.online;
          document.querySelector('.quick-speed-pane .time-controls>div').hidden = app.online;
          for (const b of document.querySelectorAll('[data-speed]'))
              b.disabled = app.online;
          if (app.state.events.length) {
              const e = app.state.events.at(-1), signature = `${e.time}:${e.text}`;
              if (signature !== app.lastEventSignature) {
                  app.lastEventSignature = signature;
                  app.toast(e.text);
              }
          }
          if (app.started && app.state.status !== 'playing' && app.modal !== 'result')
              app.showResult();
          if (app.modal === 'stockpile')
              app.renderStockpile();
      }
      function bindHud(app) {
          (0, dom_js_1.element)('tax').onchange = () => app.act({ type: 'policy', tax: Number((0, dom_js_1.element)('tax').value) });
          (0, dom_js_1.element)('rations').onchange = () => app.act({ type: 'policy', rations: Number((0, dom_js_1.element)('rations').value) });
          (0, dom_js_1.element)('invasion').onclick = () => app.act({ type: 'invade' });
          const dock = (0, dom_js_1.element)('quick-dock');
          const sharedPanel = (0, dom_js_1.element)('quick-panel');
          const buttons = [...dock.querySelectorAll('[data-quick]')];
          const panes = [...sharedPanel.querySelectorAll('[data-quick-pane]')];
          let activePane = null;
          const setQuickPane = (name) => {
              activePane = activePane === name ? null : name;
              sharedPanel.hidden = !activePane;
              dock.dataset.active = activePane || '';
              for (const button of buttons) {
                  const active = button.dataset.quick === activePane;
                  button.classList.toggle('active', active);
                  button.setAttribute('aria-expanded', String(active));
              }
              for (const pane of panes)
                  pane.hidden = pane.dataset.quickPane !== activePane;
          };
          for (const button of buttons)
              button.addEventListener('click', () => setQuickPane(button.dataset.quick));
          document.addEventListener('pointerdown', (event) => {
              if (activePane && !dock.contains(event.target)) {
                  activePane = null;
                  sharedPanel.hidden = true;
                  dock.dataset.active = '';
                  for (const button of buttons) {
                      button.classList.remove('active');
                      button.setAttribute('aria-expanded', 'false');
                  }
                  for (const pane of panes)
                      pane.hidden = true;
              }
          });
          const mapButton = (0, dom_js_1.element)('map-toggle');
          const mapPanel = (0, dom_js_1.element)('minimap-popover');
          mapButton.onclick = () => {
              mapPanel.hidden = !mapPanel.hidden;
              mapButton.setAttribute('aria-expanded', String(!mapPanel.hidden));
              if (!mapPanel.hidden)
                  app.renderer.minimap((0, dom_js_1.element)('minimap'), app.state);
          };
      }
      
    },
    "js/client/render/unit-picking.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.hitRenderedUnit = hitRenderedUnit;
      const index_js_1 = require("../../game/index.js");
      const motion_js_1 = require("./troops/motion.js");
      function ellipse(p, x, y, rx, ry) {
          return ((p.x - x) / rx) ** 2 + ((p.y - y) / ry) ** 2;
      }
      function capsule(p, ax, ay, bx, by, radius) {
          const dx = bx - ax, dy = by - ay;
          const along = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy || 1)));
          return ((p.x - ax - dx * along) ** 2 + (p.y - ay - dy * along) ** 2) / radius ** 2;
      }
      function silhouetteScore(p, u, padding) {
          const oval = (x, y, rx, ry) => ellipse(p, x, y, rx + padding, ry + padding);
          const beam = (ax, ay, bx, by, width) => capsule(p, ax, ay, bx, by, width + padding);
          const troop = index_js_1.TROOPS[u.type];
          if (troop.cavalry)
              return Math.min(oval(1, -13, 17, 9), oval(17, -26, 7, 6), oval(-1, -28, 8, 12), oval(-1, -39, 5, 7), oval(0, 1, 12, 4));
          if (troop.facility !== 'siege')
              return Math.min(oval(0, -16, 8.5, 12), oval(0, -28, 5, 6), oval(0, -2, 7, 4));
          const deck = oval(1, 2, 24, 10);
          const strike = Math.max(0, Math.min(1, (u.attack / troop.cooldown - 0.5) * 2));
          if (u.type === 'ram')
              return Math.min(deck, oval(0, -21, 25, 14), oval(24 + strike * 5, -10, 6, 5));
          if (u.type === 'trebuchet') {
              const angle = -0.75 + strike * 1.7;
              return Math.min(deck, beam(-15, 1, -3, -38, 4), beam(14, 2, -3, -38, 4), beam(-3 - Math.cos(angle) * 14, -36 - Math.sin(angle) * 14, -3 + Math.cos(angle) * 34, -36 + Math.sin(angle) * 34, 3));
          }
          if (u.type === 'ballista')
              return Math.min(deck, beam(-22, -25, -2, -13, 3), beam(-2, -13, 22, -11, 3), beam(-8, -29, 14, -7, 3));
          const angle = -1.1 + strike * 1.5, tx = -3 + Math.cos(angle) * 23, ty = -19 + Math.sin(angle) * 23;
          return Math.min(deck, beam(-13, 0, -3, -22, 4), beam(12, 1, -3, -22, 4), beam(-9, -7, tx, ty, 3), oval(tx, ty, 6, 4));
      }
      function hitRenderedUnit(state, surface, point, eligible = () => true) {
          const zoom = surface.camera.zoom;
          if (!Number.isFinite(zoom) || zoom <= 0)
              return undefined;
          let nearest, best = Infinity, front = -Infinity;
          for (const unit of state.units) {
              if (unit.garrisonId || !eligible(unit))
                  continue;
              const visual = surface.visualPositions.get(unit.id) || unit, anchor = surface.project(visual.x, visual.y);
              const local = {
                  x: ((point.x - anchor.x) / zoom) * (0, motion_js_1.facing)(unit, state),
                  y: (point.y - anchor.y) / zoom,
              };
              const score = silhouetteScore(local, unit, Math.min(3, 1.5 / zoom));
              if (score <= 1 &&
                  (score < best - 0.001 || (Math.abs(score - best) <= 0.001 && anchor.y > front))) {
                  nearest = unit;
                  best = score;
                  front = anchor.y;
              }
          }
          return nearest;
      }
      
    },
    "js/client/ui/input.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.pos = pos;
      exports.zoom = zoom;
      exports.updateHover = updateHover;
      exports.hitUnit = hitUnit;
      exports.issue = issue;
      exports.bindInput = bindInput;
      const interaction_js_1 = require("./interaction.js");
      const unit_picking_js_1 = require("../render/unit-picking.js");
      const index_js_1 = require("../../game/index.js");
      const dom_js_1 = require("./dom.js");
      function pos(app, e) {
          const r = app.renderer.canvas.getBoundingClientRect();
          return { x: e.clientX - r.left, y: e.clientY - r.top };
      }
      function zoom(app, delta, point) {
          const old = point && app.renderer.inverse(point.x, point.y);
          app.renderer.camera.zoom = (0, interaction_js_1.clampZoom)(app.renderer.camera.zoom + delta);
          if (old) {
              const n = app.renderer.inverse(point.x, point.y);
              app.renderer.camera.x += old.x - n.x;
              app.renderer.camera.y += old.y - n.y;
          }
          (0, dom_js_1.element)('zoom-label').textContent = Math.round(app.renderer.camera.zoom * 100) + '%';
      }
      function updateHover(app) {
          const hint = (0, dom_js_1.element)('placement-hint');
          hint.hidden = !app.buildType || !app.renderer.hover;
          if (!app.buildType || !app.renderer.hover)
              return;
          const { x, y } = app.renderer.hover, v = (0, index_js_1.canPlace)(app.state, app.buildType, Math.floor(x), Math.floor(y), app.team);
          app.renderer.valid = v.ok;
          hint.textContent = v.ok
              ? `${index_js_1.TYPES[app.buildType].name} · برای ساخت کلیک کنید`
              : (v.reason ?? 'ساختمان در این محل قابل ساخت نیست.');
          hint.classList.toggle('invalid', !v.ok);
      }
      function hitUnit(app, point, friendlyOnly = false) {
          return (0, unit_picking_js_1.hitRenderedUnit)(app.state, app.renderer, point, (unit) => !friendlyOnly || app.owned(unit));
      }
      async function issue(app, point, world) {
          const b = app.renderer.hitTestBuilding(app.state, point.x, point.y), u = app.hitUnit(point);
          if (b &&
              app.owned(b) &&
              index_js_1.TYPES[b.type].garrison &&
              (app.orderMode === 'garrison' || !app.orderMode)) {
              await app.act({ type: 'garrison', ids: [...app.selected], buildingId: b.id });
          }
          else {
              const target = u && (0, index_js_1.hostile)(app.state, app.team, u.team)
                  ? u
                  : b && (0, index_js_1.hostile)(app.state, app.team, b.team)
                      ? b
                      : null;
              await app.act({
                  type: 'command',
                  ids: [...app.selected],
                  x: world.x,
                  y: world.y,
                  ...(target ? { targetId: target.id } : {}),
                  ...(app.orderMode === 'attack' ? { attackMove: true } : {}),
              });
          }
          app.orderMode = null;
      }
      function bindInput(app) {
          const canvas = app.renderer.canvas;
          let placementPending = false;
          const touchPointers = new Map();
          let touchSelection = null;

          (0, dom_js_1.element)('zoom-in').onclick = () => app.zoom(0.1);
          (0, dom_js_1.element)('zoom-out').onclick = () => app.zoom(-0.1);
          (0, dom_js_1.element)('home').onclick = app.center;
          canvas.oncontextmenu = (e) => e.preventDefault();
          canvas.addEventListener('wheel', (e) => {
              e.preventDefault();
              app.zoom(e.deltaY < 0 ? 0.08 : -0.08, app.pos(e));
              app.renderer.hover = app.renderer.inverse(app.mouse.x, app.mouse.y);
              app.updateHover();
          }, { passive: false });

          function panBy(dx, dy) {
              const a = app.renderer.inverse(0, 0), b = app.renderer.inverse(dx, dy);
              app.renderer.camera.x -= b.x - a.x;
              app.renderer.camera.y -= b.y - a.y;
          }

          async function releasePointer(p, point) {
              const world = app.renderer.inverse(point.x, point.y);
              const drag = Math.hypot(point.x - p.start.x, point.y - p.start.y) > 6;
              if (!app.started || app.modal)
                  return;
              if (p.button === 2) {
                  if (app.rallyBuilding) {
                      app.rallyBuilding = null;
                      app.refresh();
                      return;
                  }
                  if (app.buildType) {
                      app.buildType = null;
                      app.renderer.buildType = null;
                      app.renderLedger();
                      app.updateHover();
                  }
                  else if (app.selected.size)
                      await app.issue(point, world);
              }
              else if (p.button === 0) {
                  if (app.rallyBuilding) {
                      const result = await app.act({ type: 'rally', id: app.rallyBuilding, point: world });
                      if (result.ok) {
                          app.rallyBuilding = null;
                          app.toast('نقطه تجمع تعیین شد.');
                      }
                  }
                  else if (app.buildType) {
                      if (placementPending)
                          return;
                      placementPending = true;
                      const type = app.buildType;
                      try {
                          if (type === 'wall' && drag) {
                              const dx = Math.floor(world.x) - Math.floor(p.world.x), dy = Math.floor(world.y) - Math.floor(p.world.y), steps = Math.min(app.state.map.width, Math.max(Math.abs(dx), Math.abs(dy)));
                              let count = 0;
                              for (let i = 0; i <= steps; i++) {
                                  const result = await app.act({
                                      type: 'place',
                                      building: type,
                                      x: Math.floor(p.world.x) + Math.round((dx * i) / (steps || 1)),
                                      y: Math.floor(p.world.y) + Math.round((dy * i) / (steps || 1)),
                                  }, true);
                                  if (result.ok)
                                      count++;
                              }
                              if (count > 0) {
                                  app.toast(`${count} بخش دیوار ساخته شد.`);
                                  app.clearSelection();
                                  app.renderLedger();
                                  app.updateHover();
                              }
                          }
                          else {
                              const result = await app.act({
                                  type: 'place',
                                  building: type,
                                  x: Math.floor(world.x),
                                  y: Math.floor(world.y),
                              });
                              if (result.ok) {
                                  app.toast(`${index_js_1.TYPES[type].name} ساخته شد.`);
                                  app.clearSelection();
                                  app.renderLedger();
                                  app.updateHover();
                              }
                          }
                      }
                      finally {
                          placementPending = false;
                      }
                  }
                  else if (app.orderMode && app.selected.size)
                      await app.issue(point, world);
                  else {
                      app.selected.clear();
                      app.selectedBuilding = null;
                      if (drag) {
                          for (const u of app.state.units) {
                              if (!app.owned(u) || u.garrisonId)
                                  continue;
                              const q = app.renderer.project(u.x, u.y, 9);
                              if (q.x >= Math.min(p.start.x, point.x) &&
                                  q.x <= Math.max(p.start.x, point.x) &&
                                  q.y >= Math.min(p.start.y, point.y) &&
                                  q.y <= Math.max(p.start.y, point.y))
                                  app.selected.add(u.id);
                          }
                      }
                      else {
                          const u = app.hitUnit(point, true);
                          if (u)
                              app.selected.add(u.id);
                          else
                              app.selectedBuilding =
                                  app.renderer.hitTestBuilding(app.state, point.x, point.y)?.id || null;
                      }
                  }
              }
              app.refresh();
          }

          function drawTouchSelection() {
              if (!touchSelection)
                  return;
              const a = touchSelection.points.get(touchSelection.ids[0]);
              const b = touchSelection.points.get(touchSelection.ids[1]);
              if (a && b)
                  app.renderer.selection = { a, b };
          }

          function finishTouchSelection() {
              if (!touchSelection)
                  return;
              const a = touchSelection.points.get(touchSelection.ids[0]);
              const b = touchSelection.points.get(touchSelection.ids[1]);
              touchSelection = null;
              app.renderer.selection = null;
              if (!a || !b || !app.started || app.modal) {
                  app.refresh();
                  return;
              }
              const left = Math.min(a.x, b.x), right = Math.max(a.x, b.x);
              const top = Math.min(a.y, b.y), bottom = Math.max(a.y, b.y);
              if (right - left >= 4 && bottom - top >= 4) {
                  app.selected.clear();
                  app.selectedBuilding = null;
                  for (const u of app.state.units) {
                      if (!app.owned(u) || u.garrisonId)
                          continue;
                      const q = app.renderer.project(u.x, u.y, 9);
                      if (q.x >= left && q.x <= right && q.y >= top && q.y <= bottom)
                          app.selected.add(u.id);
                  }
              }
              app.refresh();
          }

          canvas.onpointerdown = (e) => {
              if (!app.started || app.modal)
                  return;
              if (e.pointerType === 'touch') {
                  e.preventDefault();
                  app.pendingSelected.clear();
                  const point = app.pos(e);
                  const unit = app.hitUnit(point);
                  const building = app.renderer.hitTestBuilding(app.state, point.x, point.y);
                  touchPointers.set(e.pointerId, {
                      start: point,
                      last: point,
                      current: point,
                      empty: !unit && !building,
                      dragged: false,
                      panned: false,
                  });
                  try {
                      canvas.setPointerCapture(e.pointerId);
                  }
                  catch {
                  }
                  if (touchPointers.size >= 2 && !touchSelection) {
                      const entries = [...touchPointers.entries()].slice(0, 2);
                      touchSelection = {
                          ids: entries.map(([id]) => id),
                          points: new Map(entries.map(([id, value]) => [id, value.current])),
                      };
                      app.pointer = null;
                      drawTouchSelection();
                  }
                  return;
              }
              app.pendingSelected.clear();
              app.mouse = app.pos(e);
              app.pointer = {
                  button: e.button,
                  start: app.mouse,
                  last: app.mouse,
                  world: app.renderer.inverse(app.mouse.x, app.mouse.y),
              };
              canvas.setPointerCapture(e.pointerId);
          };

          canvas.onpointermove = (e) => {
              if (touchPointers.has(e.pointerId)) {
                  const record = touchPointers.get(e.pointerId);
                  const point = app.pos(e);
                  record.current = point;
                  if (touchSelection) {
                      touchSelection.points.set(e.pointerId, point);
                      drawTouchSelection();
                  }
                  else if (touchPointers.size === 1 && record.empty &&
                      Math.hypot(point.x - record.start.x, point.y - record.start.y) > 5) {
                      record.dragged = true;
                      record.panned = true;
                      panBy(point.x - record.last.x, point.y - record.last.y);
                  }
                  else if (Math.hypot(point.x - record.start.x, point.y - record.start.y) > 5) {
                      record.dragged = true;
                  }
                  record.last = point;
                  return;
              }
              app.mouse = app.pos(e);
              app.renderer.hover = app.renderer.inverse(app.mouse.x, app.mouse.y);
              app.updateHover();
              if (!app.pointer)
                  return;
              const dx = app.mouse.x - app.pointer.last.x, dy = app.mouse.y - app.pointer.last.y;
              if (app.pointer.button === 1)
                  panBy(dx, dy);
              else if (app.pointer.button === 0 &&
                  !app.buildType &&
                  !app.orderMode &&
                  !app.rallyBuilding &&
                  Math.hypot(app.mouse.x - app.pointer.start.x, app.mouse.y - app.pointer.start.y) > 5)
                  app.renderer.selection = { a: app.pointer.start, b: app.mouse };
              app.pointer.last = app.mouse;
          };

          canvas.onpointerleave = () => {
              if (!app.pointer && !touchSelection && !touchPointers.size) {
                  app.renderer.hover = null;
                  app.updateHover();
              }
          };

          canvas.onpointercancel = (e) => {
              if (touchPointers.has(e.pointerId)) {
                  touchPointers.clear();
                  touchSelection = null;
              }
              app.pointer = null;
              app.renderer.selection = null;
          };

          canvas.onpointerup = async (e) => {
              if (touchPointers.has(e.pointerId)) {
                  const record = touchPointers.get(e.pointerId);
                  record.current = app.pos(e);
                  if (touchSelection) {
                      touchSelection.points.set(e.pointerId, record.current);
                      touchPointers.delete(e.pointerId);
                      drawTouchSelection();
                      if (!touchPointers.size)
                          finishTouchSelection();
                  }
                  else {
                      touchPointers.delete(e.pointerId);
                      if (!touchPointers.size) {
                          if (!record.panned && !record.dragged) {
                              const p = {
                                  button: 0,
                                  start: record.start,
                                  world: app.renderer.inverse(record.start.x, record.start.y),
                              };
                              await releasePointer(p, record.current);
                          }
                          else {
                              app.renderer.selection = null;
                              app.renderer.hover = app.renderer.inverse(record.current.x, record.current.y);
                              app.updateHover();
                          }
                      }
                  }
                  return;
              }
              if (!app.pointer)
                  return;
              const p = app.pointer;
              app.pointer = null;
              app.renderer.selection = null;
              await releasePointer(p, app.pos(e));
          };

          (0, dom_js_1.element)('minimap').onpointerdown = (e) => {
              const r = (0, dom_js_1.element)('minimap').getBoundingClientRect();
              app.renderer.camera.x = Math.max(0, Math.min(app.state.map.width, ((e.clientX - r.left) / r.width) * app.state.map.width));
              app.renderer.camera.y = Math.max(0, Math.min(app.state.map.height, ((e.clientY - r.top) / r.height) * app.state.map.height));
          };
          window.onblur = () => {
                  touchPointers.clear();
              touchSelection = null;
              app.pointer = null;
              app.renderer.selection = null;
          };
      }
      
    },
    "js/client/ui/services.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.ToastPresenter = exports.SETTINGS_KEY = exports.PROGRESS_KEY = exports.SAVE_KEY = void 0;
      exports.readPreferences = readPreferences;
      exports.readProgress = readProgress;
      exports.SAVE_KEY = 'stronghold-crusader-save-v2';
      exports.PROGRESS_KEY = 'stronghold-crusader-campaign-v2';
      exports.SETTINGS_KEY = 'stronghold-crusader-settings-v2';
      function readStored(key) {
          try {
              return JSON.parse(localStorage.getItem(key) ?? 'null');
          }
          catch {
              return null;
          }
      }
      function record(value) {
          return typeof value === 'object' && value !== null;
      }
      function readPreferences() {
          const value = readStored(exports.SETTINGS_KEY);
          const source = record(value) && record(value.autoSell) ? value.autoSell : {};
          const autoSell = {};
          for (const key of ['wood', 'stone', 'iron', 'pitch', 'food', 'wheat', 'flour', 'hops', 'ale', 'bows', 'crossbows', 'spears', 'pikes', 'maces', 'swords', 'armor', 'leather', 'horses']) {
              const rule = record(source[key]) ? source[key] : {};
              const defaultReserve = ['bows', 'crossbows', 'spears', 'pikes', 'maces', 'swords', 'armor', 'leather', 'horses'].includes(key) ? 20 : 100;
              autoSell[key] = {
                  enabled: rule.enabled === true,
                  reserve: typeof rule.reserve === 'number' && Number.isFinite(rule.reserve)
                      ? Math.min(999999, Math.max(0, Math.floor(rule.reserve)))
                      : defaultReserve,
              };
          }
          return {
              cameraSpeed: record(value) && typeof value.cameraSpeed === 'number'
                  ? Math.min(24, Math.max(5, value.cameraSpeed))
                  : 12,
              shadows: !(record(value) && value.shadows === false),
              graphicsQuality: record(value) && ['low', 'standard', 'super'].includes(value.graphicsQuality)
                  ? value.graphicsQuality
                  : record(value) && value.superGraphics === true ? 'super' : 'standard',
              superGraphics: record(value) && value.graphicsQuality ? value.graphicsQuality === 'super' : record(value) && value.superGraphics === true,
              lowGraphics: record(value) && value.graphicsQuality === 'low',
              autoSell,
          };
      }
      function readProgress() {
          const value = readStored(exports.PROGRESS_KEY);
          return {
              unlocked: record(value) && typeof value.unlocked === 'number' && Number.isInteger(value.unlocked)
                  ? Math.min(3, Math.max(0, value.unlocked))
                  : 0,
          };
      }
      class ToastPresenter {
          element;
          timer;
          constructor(element) {
              this.element = element;
          }
          show(message) {
              this.element.textContent = message;
              this.element.classList.add('visible');
              clearTimeout(this.timer);
              this.timer = setTimeout(() => this.element.classList.remove('visible'), 4200);
          }
      }
      exports.ToastPresenter = ToastPresenter;
      
    },
    "js/client/ui/menus.js": function (module, exports, require) {
      "use strict";
      var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          var desc = Object.getOwnPropertyDescriptor(m, k);
          if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
            desc = { enumerable: true, get: function() { return m[k]; } };
          }
          Object.defineProperty(o, k2, desc);
      }) : (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          o[k2] = m[k];
      }));
      var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
          Object.defineProperty(o, "default", { enumerable: true, value: v });
      }) : function(o, v) {
          o["default"] = v;
      });
      var __importStar = (this && this.__importStar) || (function () {
          var ownKeys = function(o) {
              ownKeys = Object.getOwnPropertyNames || function (o) {
                  var ar = [];
                  for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
                  return ar;
              };
              return ownKeys(o);
          };
          return function (mod) {
              if (mod && mod.__esModule) return mod;
              var result = {};
              if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
              __setModuleDefault(result, mod);
              return result;
          };
      })();
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.setModal = setModal;
      exports.closeModal = closeModal;
      exports.showResult = showResult;
      exports.renderMissions = renderMissions;
      exports.menu = menu;
      exports.bindMenus = bindMenus;
      const map_library_js_1 = require("./map-library.js");
      const interaction_js_1 = require("./interaction.js");
      const sim = __importStar(require("../../game/index.js"));
      const dom_js_1 = require("./dom.js");
      const services_js_1 = require("./services.js");
      function setModal(app, name) {
          app.modal = name;
          app.rallyBuilding = null;
          app.pointer = null;
          (0, dom_js_1.element)('modal-backdrop').hidden = !name;
          for (const section of (0, dom_js_1.element)('modal-backdrop').children)
              if (section instanceof HTMLElement)
                  section.hidden = section.id !== name;
          (0, dom_js_1.element)('resume').hidden = !app.started || app.online;
          if (name === 'campaign')
              app.renderMissions();
          if (name === 'stockpile')
              app.renderStockpile();
      }
      function closeModal(app) {
          if (app.modal === 'result' && app.state.status !== 'playing') {
              void app.menu();
              return;
          }
          app.setModal((0, interaction_js_1.modalAfterClose)({
              current: app.modal,
              returnModal: app.returnModal,
              online: app.online,
              started: app.started,
              roomStatus: app.room?.status,
          }));
          app.returnModal = null;
      }
      function showResult(app) {
          const won = app.online
              ? app.state.winner === app.team ||
                  (app.room?.multiplayerMode === 'coop' && app.state.status === 'victory')
              : app.state.status === 'victory';
          if (won && app.state.mode === 'campaign') {
              app.progress.unlocked = Math.max(app.progress.unlocked, (app.state.scenario || 0) + 1);
              try {
                  localStorage.setItem(services_js_1.PROGRESS_KEY, JSON.stringify(app.progress));
              }
              catch {
              }
          }
          (0, dom_js_1.element)('result-icon').textContent = won ? '♜' : '⚑';
          (0, dom_js_1.element)('result-title').textContent = won ? 'دره از آن شماست.' : 'دژ سقوط کرد.';
          (0, dom_js_1.element)('result-copy').textContent = won
              ? 'مردم شما پایداری کردند و پرچم شما بر فراز شن‌ها برافراشته است.'
              : 'قلمرو شما سقوط کرد. اقتصاد قوی‌تر، مسیرهای محافظت‌شده و ارتشی مجهز می‌تواند نتیجه نبرد بعدی را تغییر دهد.';
          (0, dom_js_1.element)('result-stats').innerHTML =
              `<span><b>${(0, dom_js_1.time)(app.state.time)}</b><small>زمان در دره</small></span><span><b>${app.state.kills || 0}</b><small>دشمنان شکست‌خورده</small></span><span><b>${app.state.buildings.filter(app.owned).length}</b><small>ساختمان‌های پابرجا</small></span>`;
          (0, dom_js_1.element)('next-mission').hidden = !(won && app.state.mode === 'campaign' && app.state.scenario < 2);
          app.setModal('result');
      }
      function renderMissions(app) {
          (0, dom_js_1.element)('missions').innerHTML = [
              ['A foothold in the sands', 'Establish the first desert stronghold.'],
              ['The caravan road', 'Break the rival hold on the trade route.'],
              ['The last citadel', 'Overcome the strongest rival in the valley.'],
          ]
              .map(([name, copy], i) => `<button class="mission" data-scenario="${i}" ${i > app.progress.unlocked ? 'disabled' : ''}><b>${String(i + 1).padStart(2, '0')} · ${(0, dom_js_1.esc)(sim.SCENARIOS?.[i]?.name || name)}</b><small>${(0, dom_js_1.esc)(sim.SCENARIOS?.[i]?.description || copy)}</small><span>${i > app.progress.unlocked ? 'Locked · complete the previous chapter' : i < app.progress.unlocked ? 'Completed · play again' : 'Begin chapter →'}</span></button>`)
              .join('');
      }
      async function menu(app) {
          if ((0, interaction_js_1.requiresLeaveConfirmation)(app.online, app.room?.status)) {
              app.returnModal = null;
              app.setModal('battle-menu');
              return;
          }
          if (app.online)
              await app.leaveOnline();
          if (app.state.status !== 'playing')
              app.started = false;
          app.returnModal = null;
          app.setModal('menu');
      }
      function bindMenus(app) {
          let setupMode = 'skirmish';
          function configureSetup(mode) {
              setupMode = mode;
              document.querySelector('#skirmish h1').textContent =
                  mode === 'sandbox'
                      ? 'قلمرو خود را بسازید.'
                      : mode === 'survival'
                          ? 'برای محاصره آماده شوید.'
                          : 'رقیب خود را انتخاب کنید.';
              document.querySelector('#skirmish p').textContent =
                  mode === 'sandbox'
                      ? 'نقشه‌ای انتخاب کنید و با سرعت دلخواه بسازید. پس از آماده‌شدن، یورش را آغاز کنید.'
                      : mode === 'survival'
                          ? 'نقشه‌ای انتخاب کنید، دفاع را تقویت کنید و چهار یورش را پشت سر بگذارید.'
                          : 'اقتصاد را گسترش دهید، سربازان را مسلح کنید و دژ دشمن را نابود سازید.';
              (0, dom_js_1.element)('opponent').closest('label').hidden = mode !== 'skirmish';
          }
          for (const b of document.querySelectorAll('[data-open]'))
              b.onclick = () => {
                  app.returnModal = 'menu';
                  if (b.dataset.open === 'skirmish')
                      configureSetup('skirmish');
                  app.setModal(b.dataset.open);
              };
          for (const b of document.querySelectorAll('[data-mode]'))
              b.onclick = () => {
                  configureSetup(b.dataset.mode === 'sandbox' ? 'sandbox' : 'survival');
                  app.returnModal = 'menu';
                  app.setModal('skirmish');
              };
          for (const b of document.querySelectorAll('[data-back]'))
              b.onclick = () => app.setModal('menu');
          for (const b of document.querySelectorAll('[data-close]'))
              b.onclick = app.closeModal;
          (0, dom_js_1.element)('missions').onclick = (e) => {
              const b = (0, dom_js_1.buttonTarget)(e);
              if (b && !b.disabled)
                  app.begin({ mode: 'campaign', scenario: Number(b.dataset.scenario), difficulty: 'normal' });
          };
          const setupError = document.createElement('p');
          setupError.setAttribute('role', 'alert');
          (0, dom_js_1.element)('start-skirmish').before(setupError);
          (0, dom_js_1.element)('start-skirmish').onclick = () => {
              setupError.textContent = '';
              try {
                  app.begin({
                      mode: setupMode,
                      map: (0, map_library_js_1.getSelectedMap)('skirmish-map'),
                      difficulty: (0, dom_js_1.element)('difficulty').value === 'easy'
                          ? 'easy'
                          : (0, dom_js_1.element)('difficulty').value === 'hard'
                              ? 'hard'
                              : 'normal',
                      scenario: Number((0, dom_js_1.element)('opponent').value),
                  });
              }
              catch (error) {
                  setupError.textContent = error instanceof Error ? error.message : String(error);
              }
          };
          (0, dom_js_1.element)('resume').onclick = () => app.setModal(null);
          (0, dom_js_1.element)('menu-button').onclick = () => app.menu();
          (0, dom_js_1.element)('help').onclick = () => {
              app.returnModal = app.modal;
              app.setModal('guide');
          };
          (0, dom_js_1.element)('stockpile-button').onclick = () => {
              app.returnModal = null;
              app.setModal('stockpile');
          };
          (0, dom_js_1.element)('resume-battle').onclick = () => app.setModal(null);
          (0, dom_js_1.element)('request-leave').onclick = () => app.setModal('leave-confirm');
          (0, dom_js_1.element)('cancel-leave').onclick = () => app.setModal('battle-menu');
          (0, dom_js_1.element)('confirm-leave').onclick = async () => {
              await app.leaveOnline();
              app.returnModal = null;
              app.setModal('menu');
          };
          (0, dom_js_1.element)('result-menu').onclick = app.menu;
          (0, dom_js_1.element)('play-again').onclick = async () => {
              const options = {
                  mode: app.state.mode === 'multiplayer' ? 'skirmish' : app.state.mode,
                  difficulty: app.state.difficulty,
                  scenario: app.state.scenario,
                  map: app.state.map,
              };
              if (app.online)
                  await app.leaveOnline();
              app.begin(options);
          };
          (0, dom_js_1.element)('next-mission').onclick = () => app.begin({
              mode: 'campaign',
              scenario: app.state.scenario + 1,
              difficulty: app.state.difficulty,
          });
      }
      
    },
    "js/client/ui/persistence.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.saveSettings = saveSettings;
      exports.save = save;
      exports.load = load;
      exports.bindPersistence = bindPersistence;
      const index_js_1 = require("../../game/index.js");
      const dom_js_1 = require("./dom.js");
      const services_js_1 = require("./services.js");
      function saveSettings(app) {
          app.settings = {
              cameraSpeed: Number((0, dom_js_1.element)('camera-speed').value),
              shadows: (0, dom_js_1.element)('shadows').checked,
              graphicsQuality: (0, dom_js_1.element)('graphics-quality').value,
              superGraphics: (0, dom_js_1.element)('graphics-quality').value === 'super',
              lowGraphics: (0, dom_js_1.element)('graphics-quality').value === 'low',
              autoSell: app.settings.autoSell || {},
          };
          app.renderer.shadowsEnabled = app.settings.shadows;
          app.renderer.superGraphics = app.settings.graphicsQuality === 'super';
          app.renderer.lowGraphics = app.settings.graphicsQuality === 'low';
          try {
              localStorage.setItem(services_js_1.SETTINGS_KEY, JSON.stringify(app.settings));
          }
          catch {
          }
      }
      function save(app) {
          if (app.online || !app.started || app.state.status !== 'playing')
              return;
          try {
              localStorage.setItem(services_js_1.SAVE_KEY, (0, index_js_1.serialize)(app.state));
              app.toast('Your kingdom has been saved in this browser.');
          }
          catch {
              app.toast('Browser storage is unavailable.');
          }
      }
      function load(app, raw) {
          if (app.online)
              return;
          try {
              const source = raw || localStorage.getItem(services_js_1.SAVE_KEY);
              if (!source) {
                  app.toast(localStorage.getItem('saffron-keep-save-v1')
                      ? 'An older Saffron Keep save was found. Version 1 saves cannot be loaded in this expanded game. Start a new kingdom.'
                      : 'No saved kingdom yet. Save a local game first.');
                  return;
              }
              const loaded = (0, index_js_1.deserialize)(source);
              (0, dom_js_1.optionalElement)('menu-connection-notice')?.setAttribute('hidden', '');
              app.state = loaded;
              app.team = 'player';
              app.started = true;
              app.paused = false;
              app.lastEvent = app.state.events.length;
              app.clearSelection();
              app.groups.clear();
              app.center();
              app.setModal(null);
              app.renderLedger();
              app.refresh();
              app.toast('Your saved kingdom has been restored.');
              return app.state;
          }
          catch (e) {
              app.toast((0, dom_js_1.errorMessage)(e) || 'This save could not be loaded.');
          }
      }
      function bindPersistence(app) {
          (0, dom_js_1.element)('camera-speed').value = String(app.settings.cameraSpeed);
          (0, dom_js_1.element)('shadows').checked = app.settings.shadows;
          (0, dom_js_1.element)('graphics-quality').value = app.settings.graphicsQuality || (app.settings.superGraphics ? 'super' : 'standard');
          (0, dom_js_1.element)('camera-speed').onchange = app.saveSettings;
          (0, dom_js_1.element)('shadows').onchange = app.saveSettings;
          (0, dom_js_1.element)('graphics-quality').onchange = app.saveSettings;
          (0, dom_js_1.element)('load-saved').onclick = () => app.load();
          (0, dom_js_1.element)('save').onclick = app.save;
          (0, dom_js_1.element)('load').onclick = () => app.load();
          (0, dom_js_1.element)('pause').onclick = () => {
              if (!app.online) {
                  app.paused = !app.paused;
                  app.refresh();
              }
          };
          for (const b of document.querySelectorAll('[data-speed]'))
              b.onclick = () => {
                  if (!app.online) {
                      app.speed = Number(b.dataset.speed);
                      app.paused = false;
                      app.refresh();
                  }
              };
      }
      
    },
    "js/client/ui/selection.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.selectionInfo = selectionInfo;
      exports.bindSelection = bindSelection;
      const index_js_1 = require("../../game/index.js");
      const fire_js_1 = require("../../game/fire.js");
      const line_of_fire_js_1 = require("../../game/line-of-fire.js");
      const dom_js_1 = require("./dom.js");
      function selectionInfo(app) {
          const info = (0, dom_js_1.element)('selection-info'), units = app.state.units.filter((u) => app.selected.has(u.id) && app.owned(u));
          const active = Boolean(app.buildType || units.length || app.selectedBuilding);
          info.hidden = !active;
          const ledger = info.closest('.ledger');
          if (ledger)
              ledger.classList.toggle('has-selection', active);
          if (!active) {
              (0, dom_js_1.patchContent)(info, '');
              return;
          }
          let html;
          if (app.buildType) {
              const d = index_js_1.TYPES[app.buildType];
              html = `<span class="eyebrow">در حال ساخت ساختمان</span><b>${(0, dom_js_1.esc)(d.name)}</b><p>${(0, dom_js_1.esc)(d.description)} · برای ساخت روی زمین کلیک کنید.</p><div class="command-actions"><button type="button" data-cancel-build>لغو ساخت</button></div>`;
          }
          else if (units.length) {
              const entities = new Map([...app.state.units, ...app.state.buildings].map((e) => [e.id, e])), types = [...new Set(units.map((u) => index_js_1.TROOPS[u.type].name))], blocked = units.filter((u) => {
                  if (u.targetId == null)
                      return false;
                  const target = entities.get(u.targetId);
                  return target && target.hp > 0 && (0, line_of_fire_js_1.fireBlocker)(app.state, u, target);
              }).length;
              html = `<span class="eyebrow">فرمان شما · ${units.length} نیروی انتخاب‌شده</span><b>${(0, dom_js_1.esc)(types.join(' · '))}</b>${blocked ? `<p>مسیر تیراندازی مسدود است · ${blocked} نیرو درگیر هستند. موقعیت را تغییر دهید یا از نیروهای مستقر در برج و ادوات پرتابی استفاده کنید.</p>` : ''}<div class="command-actions"><button data-order="move">حرکت</button><button data-order="attack">حمله هنگام حرکت</button><button data-stance="hold">حفظ موقعیت</button><button data-stance="defensive">دفاعی</button><button data-stance="aggressive">تهاجمی</button><button data-order="garrison">استقرار در برج</button></div>`;
          }
          else if (app.selectedBuilding) {
              const b = app.state.buildings.find((v) => v.id === app.selectedBuilding);
              if (!b) {
                  app.selectedBuilding = null;
                  return app.selectionInfo();
              }
              const d = index_js_1.TYPES[b.type], throughput = d.bonus ? 1 : (0, index_js_1.fearFactor)(app.state, b.team).productivity;
              html = `<span class="eyebrow">${(0, dom_js_1.esc)(b.team === app.team ? 'ساختمان شما' : (0, index_js_1.factionFor)(app.state, b.team)?.name || 'رقیب')} · ${Math.ceil(b.hp)} / ${d.hp} واحد سلامت</span><b>${(0, dom_js_1.esc)(d.name)}</b><p>${b.fire ? `<strong>در حال سوختن · ${Math.ceil(b.fire.remaining)} ثانیه باقی‌مانده · تعمیر و استخدام ممکن نیست</strong> · ` : ''}${b.type === 'well' ? `${b.paused ? 'متوقف' : (b.active ?? 0) > 0 ? `فعال · ${Math.round((b.active ?? 0) * 100)}٪ نیروی کاری` : 'بدون کارگر'} · شعاع ${fire_js_1.WELL_RANGE} · ${(0, fire_js_1.wellTargets)(app.state).has(b.id) ? 'در حال خاموش‌کردن آتش' : 'آتش فعالی برای خاموش‌کردن نیست'} · ` : ''}${app.rallyBuilding === b.id ? 'برای تعیین محل تجمع کلیک کنید.' : ''}${b.rallyPoint ? `نقطه تجمع: ${b.rallyPoint.x.toFixed(1)}، ${b.rallyPoint.y.toFixed(1)}. ` : ''}${(0, dom_js_1.esc)(d.description || 'قلب فرمانروایی.')}${d.workers ? ` · ${d.workers} کارگر` : ''}${d.input ? ` · ورودی در ثانیه: ${(0, dom_js_1.costText)(d.input)}` : ''}${d.rate ? ` · خروجی در ثانیه: ${(0, dom_js_1.costText)(d.rate)}` : ''}${d.workers ? ` · ${b.fire ? 'کار به‌دلیل آتش‌سوزی متوقف است' : b.paused ? `متوقف · ${d.workers} کارگر آزاد شده‌اند و تولید و مصرف منابع متوقف است` : `نیروی فعال ${Math.round((b.active ?? 1) * 100)}٪${b.type === 'well' ? '' : ` · تولید ${Math.round((b.active ?? 1) * throughput * 100)}٪`}`} ${!b.paused && Object.keys(d.input || {}).some((k) => !((0, index_js_1.resourcesFor)(app.state, b.team)[k] > 0)) ? ' · مواد اولیه تولید کافی نیست' : ''}` : ''}</p>${app.owned(b) ? `<div class="command-actions"><button data-building-action="repair" ${b.fire || b.hp >= d.hp || app.state.time - (b.lastHit ?? -99) < 6 ? 'disabled' : ''} title="${b.fire ? 'ساختمان در حال سوختن قابل تعمیر نیست' : 'پس از شش ثانیه دور از درگیری، با چوب و سنگ تعمیر کنید'}">تعمیر</button>${d.workers ? `<button data-building-action="workplace" title="با توقف کار، کارگران آزاد می‌شوند و مصرف منابع و تولید متوقف می‌شود">${b.paused ? 'ادامه کار' : 'توقف کار'}</button>` : ''}${b.type !== 'keep' ? '<button data-building-action="demolish">تخریب</button>' : ''}${b.type === 'gate' ? `<button data-building-action="gate">${b.open ? 'بستن' : 'بازکردن'} دروازه</button>` : ''}${d.garrison ? `<button data-building-action="ungarrison" ${app.state.units.some((u) => u.garrisonId === b.id) ? '' : 'disabled'}>خروج نیروها</button>` : ''}${['barracks', 'mercenary', 'siege'].includes(b.type) ? `<button data-rally="set">تعیین نقطه تجمع</button><button data-rally="clear" ${b.rallyPoint ? '' : 'disabled'}>پاک‌کردن نقطه تجمع</button>${app.rallyBuilding === b.id ? '<button data-rally="cancel">لغو انتخاب</button>' : ''}` : ''}${b.type === 'market' ? '<button data-stockpile>تجارت</button>' : ''}</div>` : ''}`;
          }
          (0, dom_js_1.patchContent)(info, html);
      }
      function bindSelection(app) {
          (0, dom_js_1.element)('selection-info').onclick = (e) => {
              const b = (0, dom_js_1.buttonTarget)(e);
              if (!b)
                  return;
              if (b.hasAttribute('data-cancel-build')) {
                  app.buildType = null;
                  app.renderer.buildType = null;
                  app.rallyBuilding = null;
                  app.renderLedger();
                  app.selectionInfo();
                  app.updateHover();
                  app.refresh();
                  return;
              }
              if (b.dataset.rally === 'cancel') {
                  app.rallyBuilding = null;
                  app.selectionInfo();
                  app.updateHover();
                  return;
              }
              if (b.dataset.rally && app.selectedBuilding) {
                  if (b.dataset.rally === 'clear') {
                      app.rallyBuilding = null;
                      void app.act({ type: 'rally', id: app.selectedBuilding, point: null });
                  }
                  else {
                      app.rallyBuilding = app.selectedBuilding;
                      app.orderMode = null;
                      app.toast('برای تعیین محل تجمع کلیک کنید؛ برای لغو از دکمهٔ لغو استفاده کنید.');
                      app.selectionInfo();
                  }
              }
              if (b.dataset.stance)
                  void app.act({ type: 'stance', ids: [...app.selected], stance: b.dataset.stance });
              if (b.dataset.order) {
                  app.orderMode = b.dataset.order;
                  app.toast(app.orderMode === 'garrison'
                      ? 'پس از انتخاب نیروهای دوربرد، روی برج خودی کلیک کنید.'
                      : `برای تعیین مقصد ${app.orderMode === 'attack' ? 'حمله هنگام حرکت' : 'حرکت'} کلیک کنید.`);
              }
              if (b.hasAttribute('data-stockpile')) {
                  app.returnModal = null;
                  app.setModal('stockpile');
              }
              if (b.dataset.buildingAction) {
                  const building = app.state.buildings.find((v) => v.id === app.selectedBuilding), type = b.dataset.buildingAction;
                  if (!building)
                      return;
                  void app.act(type === 'workplace'
                      ? { type, id: building.id, paused: !building.paused }
                      : type === 'ungarrison'
                          ? { type, buildingId: building.id }
                          : type === 'gate'
                              ? { type, id: building.id, open: !building.open }
                              : { type, id: building.id });
              }
          };
      }
      
    },
    "js/client/ui/stockpile.js": function (module, exports, require) {
      "use strict";
      var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          var desc = Object.getOwnPropertyDescriptor(m, k);
          if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
            desc = { enumerable: true, get: function() { return m[k]; } };
          }
          Object.defineProperty(o, k2, desc);
      }) : (function(o, m, k, k2) {
          if (k2 === undefined) k2 = k;
          o[k2] = m[k];
      }));
      var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
          Object.defineProperty(o, "default", { enumerable: true, value: v });
      }) : function(o, v) {
          o["default"] = v;
      });
      var __importStar = (this && this.__importStar) || (function () {
          var ownKeys = function(o) {
              ownKeys = Object.getOwnPropertyNames || function (o) {
                  var ar = [];
                  for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
                  return ar;
              };
              return ownKeys(o);
          };
          return function (mod) {
              if (mod && mod.__esModule) return mod;
              var result = {};
              if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
              __setModuleDefault(result, mod);
              return result;
          };
      })();
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.renderStockpile = renderStockpile;
      exports.bindStockpile = bindStockpile;
      const sim = __importStar(require("../../game/index.js"));
      const index_js_1 = require("../../game/index.js");
      const dom_js_1 = require("./dom.js");
      function renderStockpile(app) {
          const market = app.state.buildings.some((b) => app.owned(b) && b.type === 'market' && b.hp > 0);
          const resources = app.resources();
          const rates = (0, index_js_1.income)(app.state, app.team);
          const autoSell = app.settings.autoSell || {};
          const html = (0, dom_js_1.entries)(resources)
              .map(([key, value]) => {
              const p = sim.PRICES?.[key], buy = typeof p === 'number' ? p : p?.buy, sell = typeof p === 'number' ? Math.max(1, Math.floor(p * 0.6)) : p?.sell;
              const setting = autoSell[key] || { enabled: false, reserve: ['bows', 'crossbows', 'spears', 'pikes', 'maces', 'swords', 'armor', 'leather', 'horses'].includes(key) ? 20 : 100 };
              const reserve = Number.isFinite(setting.reserve) ? Math.max(0, Math.min(999999, Math.floor(setting.reserve))) : 100;
              const capacity = key === 'gold' ? 999999 : sim.storageCapacity(app.state, key, app.team);
              const tradeButtons = key !== 'gold' && buy
                  ? `<button data-trade="${key}" data-buy="true" ${!market || (resources.gold || 0) < buy * 10 || value + 10 > capacity ? 'disabled' : ''} title="Buy 10 for ${buy * 10} gold · capacity ${capacity}">+10 <small>${buy * 10}g</small></button><button data-trade="${key}" data-buy="false" ${!market || value < 10 ? 'disabled' : ''} title="Sell 10 for ${sell * 10} gold">−10 <small>${sell * 10}g</small></button>`
                  : '<small>RESERVE</small>';
              const autoControls = key !== 'gold'
                  ? `<label class="stock-auto-toggle" title="فروش خودکار مازاد این کالا"><input type="checkbox" data-auto-sell="${key}" ${setting.enabled === true ? 'checked' : ''} ${app.online ? 'disabled' : ''}> خودکار</label><label class="stock-reserve">ذخیره <input type="number" min="0" max="999999" step="10" inputmode="numeric" value="${reserve}" data-auto-reserve="${key}" title="این مقدار از کالا نگه داشته می‌شود" ${app.online ? 'disabled' : ''}></label>`
                  : '<span class="stock-auto-empty">—</span>';
              return `<div class="stock-row"><span>${(0, dom_js_1.esc)((0, dom_js_1.fmt)(key))}<small>${Number(rates[key] || 0).toFixed(1)} /s</small></span><b>${Math.floor(value)}</b>${tradeButtons}${autoControls}</div>`;
          })
              .join('') +
              (!market ? '<p class="trade-note">برای خریدوفروش و فروش خودکار، ابتدا بازار بسازید.</p>' : app.online ? '<p class="trade-note">فروش خودکار فقط در بازی محلی فعال است؛ تجارت دستی در بازی آنلاین در دسترس است.</p>' : '<p class="trade-note">فروش خودکار در هر چرخه، مازاد بر مقدار ذخیره‌شده را می‌فروشد.</p>');
          (0, dom_js_1.patchContent)((0, dom_js_1.element)('stockpile-list'), html);
      }
      function bindStockpile(app) {
          const list = (0, dom_js_1.element)('stockpile-list');
          list.onclick = (e) => {
              const b = (0, dom_js_1.buttonTarget)(e);
              if (b)
                  void app.act({
                      type: 'trade',
                      resource: b.dataset.trade,
                      amount: 10,
                      buy: b.dataset.buy === 'true',
                  });
          };
          list.onchange = (e) => {
              const input = e.target;
              if (!(input instanceof HTMLInputElement)) return;
              const key = input.dataset.autoSell || input.dataset.autoReserve;
              if (!key) return;
              if (!app.settings.autoSell) app.settings.autoSell = {};
              const previous = app.settings.autoSell[key] || { enabled: false, reserve: ['bows', 'crossbows', 'spears', 'pikes', 'maces', 'swords', 'armor', 'leather', 'horses'].includes(key) ? 20 : 100 };
              if (input.dataset.autoSell) {
                  previous.enabled = input.checked;
              } else {
                  const value = Number(input.value);
                  previous.reserve = Number.isFinite(value) ? Math.min(999999, Math.max(0, Math.floor(value))) : 100;
                  input.value = String(previous.reserve);
              }
              app.settings.autoSell[key] = previous;
              app.saveSettings();
              app.syncAutoSellConfig();
          };
      }
      
    },
    "js/client/app.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      exports.GameApplication = void 0;
      const interpolation_js_1 = require("./render/interpolation.js");
      const index_js_1 = require("../game/index.js");
      const qa_js_1 = require("./qa.js");
      const renderer_js_1 = require("./render/renderer.js");
      const catalog_js_1 = require("./ui/catalog.js");
      const connection_js_1 = require("./ui/connection.js");
      const dom_js_1 = require("./ui/dom.js");
      const map_editor_js_1 = require("./ui/map-editor.js");
      const hud_js_1 = require("./ui/hud.js");
      const input_js_1 = require("./ui/input.js");
      const menus_js_1 = require("./ui/menus.js");
      const persistence_js_1 = require("./ui/persistence.js");
      const selection_js_1 = require("./ui/selection.js");
      const services_js_1 = require("./ui/services.js");
      const stockpile_js_1 = require("./ui/stockpile.js");
      class GameApplication {
          renderer = new renderer_js_1.Renderer((0, dom_js_1.element)('world'));
          selected = new Set();
          groups = new Map();
          pendingSelected = new Map();
          settings = (0, services_js_1.readPreferences)();
          progress = (0, services_js_1.readProgress)();
          state = (0, index_js_1.createGame)({ mode: 'skirmish' });
          networkMotion = null;
          simWorker = null;
          simWorkerActive = false;
          simWorkerReady = false;
          simWorkerRequestId = 0;
          simWorkerRequests = new Map();
          simWorkerMotion = null;
          simWorkerRunning = null;
          simWorkerSpeed = 1;
          autoSellAccumulator = 0;
          lastEventSignature = '';
          started = false;
          paused = false;
          speed = 1;
          buildType = null;
          tab = 'settlement';
          selectedBuilding = null;
          rallyBuilding = null;
          modal = 'menu';
          returnModal = null;
          lastEvent = 0;
          lastUi = 0;
          lastRenderAt = 0;
          renderCostEma = 0;
          lastHoverAt = 0;
          online = false;
          team = 'player';
          room = null;
          orderMode = null;
          mouse = { x: 0, y: 0 };
          pointer = null;
          previous = performance.now();
          accumulator = 0;
          net;
          notices = new services_js_1.ToastPresenter((0, dom_js_1.element)('toast'));
          center = () => {
              const k = this.state.buildings.find((b) => this.owned(b) && b.type === 'keep');
              this.renderer.camera.x = k ? k.x + 1.5 : this.state.map.width / 2;
              this.renderer.camera.y = k ? k.y + 1.5 : this.state.map.width / 2;
          };
          clearSelection = () => {
              this.selected.clear();
              this.pendingSelected.clear();
              this.selectedBuilding = null;
              this.buildType = null;
              this.renderer.buildType = null;
              this.orderMode = null;
              this.rallyBuilding = null;
              this.renderer.selection = null;
          };
          syncWorkerState = (nextState, refresh = false) => {
              if (!nextState || !Array.isArray(nextState.units))
                  return;
              if (!nextState.map && this.state?.map)
                  nextState = { ...nextState, map: this.state.map };
              if (nextState.map)
                  this.renderer.syncMap(nextState);
              const view = this.renderer.visibleWorldBounds(12);
              const from = new Map();
              for (const u of this.state?.units || []) {
                  if (u.x >= view.minX && u.x <= view.maxX && u.y >= view.minY && u.y <= view.maxY)
                      from.set(u.id, { x: u.x, y: u.y });
              }
              this.state = nextState;
              this.simWorkerMotion = from.size ? { from, at: performance.now() } : null;
              if (refresh)
                  this.refresh();
          };
          handleWorkerMessage = (message) => {
              if (!message || typeof message !== 'object')
                  return;
              if (message.type === 'ready') {
                  this.simWorkerReady = true;
                  this.simWorkerRunning = null;
                  return;
              }
              if (message.type === 'state') {
                  this.syncWorkerState(message.state, false);
                  return;
              }
              if (message.type === 'action-result' || message.type === 'step-result') {
                  this.syncWorkerState(message.state, true);
                  const pending = this.simWorkerRequests.get(message.id);
                  if (pending) {
                      this.simWorkerRequests.delete(message.id);
                      pending.resolve(message.result ?? this.state);
                  }
                  return;
              }
              if (message.type === 'worker-error') {
                  const pending = this.simWorkerRequests.get(message.id);
                  if (pending) {
                      this.simWorkerRequests.delete(message.id);
                      pending.reject(new Error(message.error || 'Simulation worker failed.'));
                  }
              }
          };
          fallbackSimulationWorker = () => {
              this.simWorkerActive = false;
              this.simWorkerReady = false;
              this.simWorkerRunning = null;
              this.simWorkerMotion = null;
              if (this.simWorker) {
                  this.simWorker.terminate();
                  this.simWorker = null;
              }
              for (const pending of this.simWorkerRequests.values())
                  pending.reject(new Error('Simulation worker is unavailable; main-thread simulation resumed.'));
              this.simWorkerRequests.clear();
              this.accumulator = 0;
          };
          syncAutoSellConfig = () => {
              if (this.simWorkerActive && this.simWorker) {
                  this.simWorker.postMessage({
                      type: 'auto-sell-config',
                      team: this.team,
                      settings: this.settings.autoSell || {},
                  });
              }
          };
          autoSellFallback = () => {
              if (this.online || !this.started || this.state.status !== 'playing') return;
              const rules = this.settings.autoSell || {};
              if (!Object.values(rules).some((rule) => rule?.enabled === true)) return;
              if (!this.state.buildings.some((b) => b.team === this.team && b.type === 'market' && b.hp > 0)) return;
              const resources = (0, index_js_1.resourcesFor)(this.state, this.team);
              for (const key of index_js_1.RESOURCE_KEYS) {
                  if (key === 'gold') continue;
                  const rule = rules[key];
                  if (rule?.enabled !== true) continue;
                  const reserve = Number.isFinite(rule.reserve) ? Math.max(0, Math.min(999999, Math.floor(rule.reserve))) : 100;
                  const amount = Math.min(1000, Math.floor((resources[key] || 0) - reserve));
                  if (amount > 0) (0, index_js_1.applyAction)(this.state, { type: 'trade', resource: key, amount, buy: false }, this.team);
              }
          };
          initSimulationWorker = (initialState) => {
              if (typeof Worker === 'undefined' || typeof location !== 'undefined' && location.protocol === 'file:' || this.online)
                  return false;
              try {
                  if (!this.simWorker) {
                      this.simWorker = new Worker(new URL('simulation-worker.js', document.baseURI), { name: 'crusader-simulation' });
                      this.simWorker.onmessage = (event) => this.handleWorkerMessage(event.data);
                      this.simWorker.onerror = () => this.fallbackSimulationWorker();
                  }
                  this.simWorkerActive = true;
                  this.simWorkerReady = false;
                  this.simWorkerMotion = null;
                  this.simWorkerRunning = null;
                  this.simWorker.postMessage({ type: 'init', state: initialState, team: this.team });
                  this.syncAutoSellConfig();
                  return true;
              }
              catch {
                  this.fallbackSimulationWorker();
                  return false;
              }
          };
          workerRequest = (type, payload = {}) => {
              if (!this.simWorkerActive || !this.simWorker)
                  return Promise.reject(new Error('Simulation worker is not active.'));
              const id = ++this.simWorkerRequestId;
              return new Promise((resolve, reject) => {
                  this.simWorkerRequests.set(id, { resolve, reject });
                  try {
                      this.simWorker.postMessage({ type, id, ...payload });
                  }
                  catch (error) {
                      this.simWorkerRequests.delete(id);
                      reject(error);
                  }
              });
          };
          workerStep = async (seconds) => {
              if (!this.simWorkerActive)
                  return null;
              return this.workerRequest('step', { seconds: Math.min(Math.max(Number(seconds) || 0, 0), 120) });
          };
          begin = (options = {}) => {
              if (this.online)
                  return;
              (0, dom_js_1.optionalElement)('menu-connection-notice')?.setAttribute('hidden', '');
              this.state = (0, index_js_1.createGame)(options);
              this.team = 'player';
              this.online = false;
              this.room = null;
              this.started = true;
              this.paused = false;
              this.speed = 1;
              this.autoSellAccumulator = 0;
              this.lastEvent = this.state.events.length;
              this.clearSelection();
              this.groups.clear();
              this.center();
              this.setModal(null);
              this.renderLedger();
              this.refresh();
              this.initSimulationWorker(this.state);
              this.toast('Your people await your orders. Open the field guide for production chains.');
          };
          act = async (action, quiet = false) => {
              if (this.online && this.room?.status !== 'playing')
                  return { ok: false, reason: 'The room is waiting for both players to reconnect.' };
              if (!this.started || this.state.status !== 'playing')
                  return { ok: false, reason: 'This kingdom is no longer in play.' };
              try {
                  const result = this.online
                      ? await this.net.action(action)
                      : this.simWorkerActive
                          ? await this.workerRequest('action', { action, team: this.team })
                          : (0, index_js_1.applyAction)(this.state, action, this.team);
                  if (action.type === 'recruit' && result.ok) {
                      this.clearSelection();
                  }
                  if (!result.ok && !quiet)
                      this.toast(result.reason || 'That order could not be completed.');
                  else if (result.ok)
                  if (!this.online)
                      this.refresh();
                  return result;
              }
              catch (e) {
                  if (!quiet)
                      this.toast((0, dom_js_1.errorMessage)(e));
                  return { ok: false, reason: (0, dom_js_1.errorMessage)(e) };
              }
          };
          frame = (now) => {
              const elapsed = Math.min((now - this.previous) / 1000, 0.1);
              this.previous = now;
              if (this.started && !this.modal) {
                  if (!this.online && !this.paused && !this.simWorkerActive) {
                      this.accumulator += elapsed * this.speed;
                      while (this.accumulator >= 0.05) {
                          (0, index_js_1.update)(this.state, 0.05);
                          this.accumulator -= 0.05;
                          this.autoSellAccumulator += 0.05;
                          if (this.autoSellAccumulator >= 1) {
                              this.autoSellAccumulator -= 1;
                              this.autoSellFallback();
                          }
                      }
                  }
                  if (this.simWorkerActive && this.simWorker) {
                      const running = !this.paused && !this.online && this.state.status === 'playing';
                      if (running !== this.simWorkerRunning || this.speed !== this.simWorkerSpeed) {
                          this.simWorkerRunning = running;
                          this.simWorkerSpeed = this.speed;
                          this.simWorker.postMessage({ type: 'control', running, speed: this.speed });
                      }
                  }
              }
              else {
                  this.accumulator = 0;
                  if (this.simWorkerActive && this.simWorker && this.simWorkerRunning !== false) {
                      this.simWorkerRunning = false;
                      this.simWorker.postMessage({ type: 'control', running: false, speed: this.speed });
                  }
              }
              if (this.buildType && this.renderer.hover && now - this.lastHoverAt >= 80) {
                  this.updateHover();
                  this.lastHoverAt = now;
              }
              const graphicsQuality = this.settings.graphicsQuality || (this.settings.superGraphics ? 'super' : 'standard');
              const superGraphics = graphicsQuality === 'super';
              this.renderer.superGraphics = superGraphics;
              this.renderer.lowGraphics = graphicsQuality === 'low';
              const adaptiveInterval = superGraphics
                  ? (this.renderCostEma > 22 ? 1000 / 30 : this.renderCostEma > 16.5 ? 1000 / 45 : 1000 / 60)
                  : graphicsQuality === 'low' ? 1000 / 24 : 1000 / 30;
              const renderInterval = this.modal ? 1000 / 12 : adaptiveInterval;
              if (now - this.lastRenderAt >= renderInterval) {
                  const renderStarted = performance.now();
                  if (this.online && this.networkMotion) {
                      const motion = this.networkMotion;
                      const bounds = this.renderer.visibleWorldBounds(3);
                      this.renderer.visualPositions = (0, interpolation_js_1.interpolateUnits)(this.state, motion.from, now - motion.at, bounds);
                  }
                  else if (this.simWorkerActive && this.simWorkerMotion) {
                      const motion = this.simWorkerMotion;
                      const bounds = this.renderer.visibleWorldBounds(3);
                      this.renderer.visualPositions = (0, interpolation_js_1.interpolateUnits)(this.state, motion.from, now - motion.at, bounds);
                  }
                  else
                      this.renderer.visualPositions.clear();
                  this.renderer.selectedBuilding = this.selectedBuilding;
                  this.renderer.rallyBuilding = this.rallyBuilding;
                  this.renderer.render(this.state);
                  const renderCost = performance.now() - renderStarted;
                  this.renderCostEma = this.renderCostEma ? this.renderCostEma * 0.82 + renderCost * 0.18 : renderCost;
                  this.lastRenderAt = now;
              }
              if (now - this.lastUi >= 1000) {
                  this.refresh();
                  const minimap = (0, dom_js_1.element)('minimap');
                  if (!minimap.closest('[hidden]'))
                      this.renderer.minimap(minimap, this.state);
                  this.lastUi = now;
              }
              requestAnimationFrame(this.frame);
          };
          viewTeam = () => (this.state.factions[this.team] ? this.team : 'player');
          resources = () => (0, index_js_1.resourcesFor)(this.state, this.viewTeam());
          faction = () => (0, index_js_1.factionFor)(this.state, this.viewTeam());
          owned = (entity) => entity.team === this.team;
          toast = (message) => this.notices.show(message);
          requirement = (d, troop, type) => (0, catalog_js_1.requirement)(this, d, troop, type);
          badge = (type, troop) => (0, catalog_js_1.badge)(type, troop);
          renderLedger = () => (0, catalog_js_1.renderLedger)(this);
          refreshAffordability = () => (0, catalog_js_1.refreshAffordability)(this);
          selectionInfo = () => (0, selection_js_1.selectionInfo)(this);
          refresh = () => (0, hud_js_1.refresh)(this);
          setModal = (name) => (0, menus_js_1.setModal)(this, name);
          closeModal = () => (0, menus_js_1.closeModal)(this);
          showResult = () => (0, menus_js_1.showResult)(this);
          renderMissions = () => (0, menus_js_1.renderMissions)(this);
          menu = () => (0, menus_js_1.menu)(this);
          renderStockpile = () => (0, stockpile_js_1.renderStockpile)(this);
          saveSettings = () => (0, persistence_js_1.saveSettings)(this);
          save = () => (0, persistence_js_1.save)(this);
          load = (raw) => {
              const loaded = (0, persistence_js_1.load)(this, raw);
              if (loaded && this.simWorkerActive && this.simWorker)
                  this.simWorker.postMessage({ type: 'load', state: this.state, team: this.team });
              return loaded;
          };
          resetTerminatedConnection = (message) => (0, connection_js_1.resetTerminatedConnection)(this, message);
          networkCall = (fn) => (0, connection_js_1.networkCall)(this, fn);
          leaveOnline = () => (0, connection_js_1.leaveOnline)(this);
          pos = (e) => (0, input_js_1.pos)(this, e);
          zoom = (delta, point) => (0, input_js_1.zoom)(this, delta, point);
          updateHover = () => (0, input_js_1.updateHover)(this);
          hitUnit = (point, friendlyOnly = false) => (0, input_js_1.hitUnit)(this, point, friendlyOnly);
          issue = (point, world) => (0, input_js_1.issue)(this, point, world);
          constructor() {
              this.renderer.selected = this.selected;
              this.renderer.shadowsEnabled = this.settings.shadows;
              this.renderer.superGraphics = this.settings.graphicsQuality === 'super' || this.settings.superGraphics === true;
              this.renderer.lowGraphics = this.settings.graphicsQuality === 'low';
              (0, catalog_js_1.bindCatalog)(this);
              (0, selection_js_1.bindSelection)(this);
              (0, hud_js_1.bindHud)(this);
              (0, menus_js_1.bindMenus)(this);
              (0, map_editor_js_1.bindMapEditor)(this);
              (0, stockpile_js_1.bindStockpile)(this);
              (0, persistence_js_1.bindPersistence)(this);
              (0, connection_js_1.bindConnection)(this);
              (0, input_js_1.bindInput)(this);
              this.center();
              this.renderLedger();
              this.refresh();
              this.setModal('menu');
              requestAnimationFrame(this.frame);
              this.net.reconnect().catch(() => { });
              (0, qa_js_1.attachQa)(this);
          }
      }
      exports.GameApplication = GameApplication;
      
    },
    "js/client/main.js": function (module, exports, require) {
      "use strict";
      Object.defineProperty(exports, "__esModule", { value: true });
      const app_js_1 = require("./app.js");
      new app_js_1.GameApplication();
      
    },
  };
  var cache = Object.create(null);
  function normalize(from, request) {
    var parts = (from.slice(0, from.lastIndexOf('/') + 1) + request).split('/');
    var clean = [];
    for (var i = 0; i < parts.length; i++) { if (!parts[i] || parts[i] === '.') continue; if (parts[i] === '..') clean.pop(); else clean.push(parts[i]); }
    var id = clean.join('/');
    if (modules[id]) return id;
    if (!/\.[a-z0-9]+$/i.test(id) && modules[id + '.js']) return id + '.js';
    if (!/\.[a-z0-9]+$/i.test(id) && modules[id + '.json']) return id + '.json';
    throw new Error('Module not found: ' + request + ' from ' + from);
  }
  function load(id) {
    if (cache[id]) return cache[id].exports;
    if (!modules[id]) throw new Error('Unknown module: ' + id);
    var module = { exports: {} };
    cache[id] = module;
    modules[id](module, module.exports, function (request) { return load(normalize(id, request)); });
    return module.exports;
  }
  if (typeof self !== 'undefined' && self.__CRUSADER_SIM_WORKER__) {
    self.__CRUSADER_BUNDLE__ = { load };
  } else {
    load("js/client/main.js");
  }
})();
