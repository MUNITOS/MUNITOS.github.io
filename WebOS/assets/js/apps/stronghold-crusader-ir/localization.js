(() => {
        const fa = new Map(Object.entries({
          'Stockpile':'انبار', 'Save':'ذخیره', 'Load':'بارگذاری', 'Tax':'مالیات', 'Rations':'جیره غذایی',
          'Balanced rule':'حکومت متعادل', 'Your realm':'قلمرو شما', 'Rival realm':'قلمرو رقیب',
          'THE AMBER VALLEY':'دره کهربایی', 'A REALM IN THE MAKING':'آغاز فرمانروایی',
          'THE CROSSROADS':'چهارراه سرنوشت', 'YOUR STRONGHOLD':'دژ شما', 'The valley watches':'دره نظاره می‌کند', 'Click a destination for movement.':'برای تعیین مقصد حرکت کلیک کنید.', 'Click a destination for attack move.':'برای تعیین مقصد حمله هنگام حرکت کلیک کنید.', 'Click a friendly tower with ranged troops selected.':'پس از انتخاب نیروهای دوربرد، روی برج خودی کلیک کنید.', 'Rally point set.':'نقطه تجمع تعیین شد.', 'Rally point cleared.':'نقطه تجمع پاک شد.', 'Your people await your orders. Open the field guide for production chains':'مردم در انتظار فرمان شما هستند. برای آشنایی با زنجیره تولید، راهنمای بازی را ببینید.', 'Room':'اتاق بازی',
          'Keep integrity':'سلامت دژ', 'POPULATION':'جمعیت', 'Construction ledger':'دفتر ساخت‌وساز',
          'BUILD YOUR KINGDOM':'ساخت قلمرو', "THE PEOPLE'S VOICE":"رضایت مردم",
          'Select a construction.':'یک ساختمان انتخاب کنید.', 'Choose a construction.':'یک ساختمان انتخاب کنید.',
          'Click to construct':'برای ساخت کلیک کنید', 'Click to place':'برای ساخت کلیک کنید',
          'Build within the valley.':'در محدوده دره بسازید.', 'The oasis cannot be built over.':'امکان ساخت روی آب وجود ندارد.',
          'Build closer to your settlement.':'نزدیک‌تر به آبادی خود بسازید.', 'Farms need fertile green ground.':'مزرعه به زمین سبز و حاصلخیز نیاز دارد.',
          'A soldier is standing here.':'یک سرباز در این محل ایستاده است.', 'Another building occupies this ground.':'ساختمان دیگری این زمین را اشغال کرده است.',
          'You need more resources.':'منابع کافی ندارید.', 'Unavailable troop.':'این نیرو در دسترس نیست.',
          'Recruitment unavailable':'استخدام ممکن نیست', 'Insufficient gold or required equipment.':'طلا یا تجهیزات لازم کافی نیست.',
          'Clear space around the recruitment building.':'اطراف ساختمان نظامی را خالی کنید.',
          'Select an available recruitment building.':'یک ساختمان نظامی فعال انتخاب کنید.',
          'Extinguish this recruitment building first.':'ابتدا آتش این ساختمان نظامی را خاموش کنید.',
          'Choose owned troops and a point inside the battlefield.':'نیروهای خود را انتخاب کنید و نقطه‌ای در میدان نبرد مشخص کنید.',
          'Choose an enemy target.':'یک هدف دشمن انتخاب کنید.', 'Move':'حرکت', 'Attack':'حمله', 'Attack move':'حمله هنگام حرکت',
          'Hold':'حفظ موقعیت', 'Defensive':'دفاعی', 'Aggressive':'تهاجمی', 'Garrison':'استقرار در برج',
          'Repair':'تعمیر', 'Pause work':'توقف کار', 'Resume work':'ادامه کار', 'Demolish':'تخریب',
          'Open':'بازکردن', 'Close':'بستن', 'Ungarrison':'خروج نیروها', 'Trade':'تجارت',
          'Your kingdom awaits':'قلمرو شما در انتظار است', 'The valley watches':'دره نظاره می‌کند', 'Click a destination for movement.':'برای تعیین مقصد حرکت کلیک کنید.', 'Click a destination for attack move.':'برای تعیین مقصد حمله هنگام حرکت کلیک کنید.', 'Click a friendly tower with ranged troops selected.':'پس از انتخاب نیروهای دوربرد، روی برج خودی کلیک کنید.', 'Rally point set.':'نقطه تجمع تعیین شد.', 'Rally point cleared.':'نقطه تجمع پاک شد.',
          'Your people await your orders. Open the field guide for production chains.':'مردم در انتظار فرمان شما هستند. برای آشنایی با زنجیره تولید، راهنمای بازی را ببینید.',
          'Your kingdom has been saved in this browser.':'قلمرو شما در این مرورگر ذخیره شد.',
          'Browser storage is unavailable.':'فضای ذخیره‌سازی مرورگر در دسترس نیست.',
          'No saved kingdom yet. Save a local game first.':'هنوز بازی ذخیره‌شده‌ای وجود ندارد. ابتدا بازی را ذخیره کنید.',
          'Your saved kingdom has been restored.':'قلمرو ذخیره‌شده بازیابی شد.',
          'This save could not be loaded.':'بارگذاری این فایل ذخیره ممکن نیست.',
          'The valley is yours.':'دره از آن شماست.', 'The keep has fallen.':'دژ سقوط کرد.',
          'TIME IN VALLEY':'زمان در دره', 'ENEMIES DEFEATED':'دشمنان شکست‌خورده', 'BUILDINGS STANDING':'ساختمان‌های پابرجا',
          'Locked · complete the previous chapter':'قفل · ابتدا فصل قبلی را کامل کنید',
          'Completed · play again':'تکمیل‌شده · اجرای دوباره', 'Begin chapter →':'آغاز فصل ←',
          'A foothold in the sands':'پایگاهی در شن‌زار', 'The caravan road':'جاده کاروان', 'The last citadel':'آخرین دژ',
          'The Emir':'امیر', 'The Wolf':'گرگ', 'The Warden':'نگهبان',
          'Castle Builder':'سازنده قلعه', 'THE RIVAL STANDARD':'پرچم دشمن',
          'YOUR COMMAND':'فرمان شما', 'YOUR BUILDING':'ساختمان شما', 'RIVAL':'رقیب', 'DAY':'روز', 'VERSUS':'رقابت', 'CO-OP':'همکاری', 'WOOD':'چوب', 'STONE':'سنگ', 'FOOD':'غذا', 'GOLD':'طلا',
          'PLACING A BUILDING':'در حال ساخت ساختمان', 'SELECTED':'انتخاب‌شده',

          'The Amber Valley':'دره کهربایی', 'The Amber Valley — The Crossroads':'دره کهربایی — چهارراه سرنوشت',
          'Your people await your orders. Open the field guide for production chains.':'مردم در انتظار فرمان شما هستند. برای آشنایی با زنجیره تولید، راهنمای بازی را ببینید.',
          'Created by David Rajnic · MIT licensed':'',
          'Private browser demo · Original procedural artwork · Inspired by classic castle strategy · No external game assets':'',
          'Room code':'کد اتاق', 'ROOM CODE':'کد اتاق', 'Zoom out':'کوچک‌نمایی', 'Zoom in':'بزرگ‌نمایی',
          'Center on your keep':'مرکز روی دژ', 'Construction categories':'دسته‌بندی‌های ساخت‌وساز',
          'Kindness and fear balance':'توازن مهربانی و ترس', 'The valley watches':'دره نظاره می‌کند',
          'Click to construct':'برای ساخت کلیک کنید', 'Click to place':'برای استقرار کلیک کنید',
          'The battlefield building limit':'محدودیت تعداد ساختمان‌های میدان نبرد',
          'The battlefield limit is 160 troops.':'حداکثر تعداد نیروها در میدان نبرد ۱۶۰ نفر است.',
          'The battlefield building limit':'محدودیت تعداد ساختمان‌های میدان نبرد',
          'This lord cannot build.':'در این وضعیت امکان ساخت وجود ندارد.',
          'The room is waiting for both players to reconnect.':'اتاق در انتظار اتصال دوباره هر دو بازیکن است.',
          'This kingdom is no longer in play.':'این قلمرو دیگر در جریان بازی نیست.',
          'The operation could not be completed.':'انجام این عملیات ممکن نشد.',
          'Attack move: click a destination.':'حمله هنگام حرکت: روی مقصد کلیک کنید.',
          'Garrison: click a friendly tower.':'استقرار: روی برج خودی کلیک کنید.',
          'For movement, right-click a destination.':'برای حرکت، روی مقصد راست‌کلیک کنید.',
          'Choose an available recruitment building.':'یک ساختمان نظامی فعال انتخاب کنید.',
          'Keep two civilians to sustain your economy; wait for migrants.':'برای پایداری اقتصاد، دو شهروند را حفظ کنید و منتظر مهاجران بمانید.',
          'Build a ${catalog_js_1.TYPES[d.facility].name.toLowerCase()} first.':'ابتدا ${catalog_js_1.TYPES[d.facility].name.toLowerCase()} بسازید.',
          'No free ground for this troop.':'فضای خالی برای استقرار این نیرو وجود ندارد.',
          'Choose a rally point inside the battlefield.':'نقطه تجمع را در محدوده میدان نبرد تعیین کنید.',
          'Choose one of your recruitment buildings.':'یکی از ساختمان‌های نظامی خود را انتخاب کنید.',
          'Choose an enemy target.':'یک هدف دشمن انتخاب کنید.',
          'Your people await your orders. Open the field guide for production chains':'مردم در انتظار فرمان شما هستند. برای آشنایی با زنجیره تولید، راهنمای بازی را ببینید.',
          'The valley is yours.':'دره از آن شماست.', 'The keep has fallen.':'دژ سقوط کرده است.',
          'Battlefield':'میدان نبرد', 'Move':'حرکت', 'Attack':'حمله', 'Attack move':'حمله هنگام حرکت',
          'Defensive':'دفاعی', 'Aggressive':'تهاجمی', 'Hold':'حفظ موقعیت', 'Garrison':'استقرار در برج',
          'Paused':'متوقف', 'Staffed':'نیروی فعال', 'workers released':'کارگر آزادشده',
          'no inputs or outputs':'بدون ورودی و خروجی', 'Health':'سلامت', 'HP':'سلامت',
          'EASY':'آسان', 'NORMAL':'معمولی', 'HARD':'سخت', 'ROOM':'اتاق',
          'Small':'کوچک', 'Medium':'متوسط', 'Large':'بزرگ',
          'The Twin Oasis Frontier':'مرز دو واحه', 'The Amber Sea Marches':'کرانه‌های دریای کهربایی',
          'Two great oases and a chain of frontier settlements surround broad desert approaches.':'دو واحه بزرگ و زنجیره‌ای از آبادی‌های مرزی، گذرگاه‌های گسترده کویری را در بر گرفته‌اند.',
          'Four great lake basins and scattered resource frontiers span the Amber Sea marches.':'چهار حوضه بزرگ دریاچه و منابع پراکنده، کرانه‌های دریای کهربایی را شکل می‌دهند.',
          'THE CARTOGRAPHER':'نقشه‌نگار', 'Maps & editor':'نقشه‌ها و ویرایشگر', 'Back to menu':'بازگشت به منو',
          'Map builder':'نقشه‌ساز', 'Map painting canvas':'بوم ترسیم نقشه',
          'Name':'نام نقشه', 'Author':'سازنده', 'Description':'توضیحات', 'Paint / place':'نوع زمین / استقرار',
          'Sand':'شن', 'Water':'آب', 'Grass':'چمن', 'Trees':'درخت', 'Stone':'سنگ', 'Iron':'آهن', 'Pitch':'قیر',
          'Player keep':'دژ بازیکن', 'Second player keep':'دژ بازیکن دوم', 'Enemy keep':'دژ دشمن', 'Raid entry':'ورود یورش',
          'Brush size':'اندازه قلم', 'Undo':'واگرد', 'Redo':'بازانجام', 'Default template':'الگوی پیش‌فرض',
          'New map size':'اندازه نقشه جدید', 'Small · 128 × 128':'کوچک · ۱۲۸ × ۱۲۸',
          'Medium · 256 × 256':'متوسط · ۲۵۶ × ۲۵۶', 'Large · 512 × 512':'بزرگ · ۵۱۲ × ۵۱۲',
          'Blank sand':'زمین شنی خالی', 'Local library':'کتابخانه محلی', 'Choose saved map':'انتخاب نقشه ذخیره‌شده',
          'Open copy':'بازکردن نسخه', 'Delete selected':'حذف مورد انتخاب‌شده',
          'Delete unsupported legacy maps':'حذف نقشه‌های قدیمی پشتیبانی‌نشده', 'Save new copy / draft':'ذخیره نسخه جدید / پیش‌نویس',
          'Up to 20 maps in this browser. Each save creates a new copy. Export for a durable backup. Drafts with errors cannot be played.':'حداکثر ۲۰ نقشه در این مرورگر نگهداری می‌شود. هر بار ذخیره، نسخه تازه‌ای می‌سازد. برای پشتیبان‌گیری خروجی بگیرید. پیش‌نویس دارای خطا قابل اجرا نیست.',
          'Editor zoom':'بزرگ‌نمایی ویرایشگر', 'Fit':'متناسب‌سازی', 'Scroll the zoomed map to reach any tile. Paint by dragging. P1 / P2 / E mark keep origins; R is the raid entry. برای بازگشت یا تکرار از دکمه‌های مربوطه استفاده کنید.':'برای رسیدن به همه خانه‌ها، نقشه بزرگ‌نمایی‌شده را پیمایش کنید. با کشیدن نشانگر نقاشی کنید. P1 / P2 / E محل دژها و R ورودی یورش را مشخص می‌کنند. از دکمه‌های واگرد و بازانجام استفاده کنید.',
          'Play mode':'حالت بازی', 'Sandbox playtest':'آزمایش آزاد', 'Skirmish':'نبرد آزاد', 'Survival':'بقا',
          'Difficulty':'درجه سختی', 'Play this map':'اجرای این نقشه',
          'Use Return to editor during playtest to keep editing the same draft.':'برای ادامه ویرایش همین پیش‌نویس، هنگام آزمایش به ویرایشگر بازگردید.',
          'Export .crusader-map.json':'خروجی فایل نقشه', 'Import map file':'واردکردن فایل نقشه',
          'Paste map JSON / export text':'چسباندن متن JSON نقشه / خروجی', 'Import pasted JSON':'واردکردن JSON چسبانده‌شده',
          'Show export JSON':'نمایش JSON خروجی', 'Choose saved map':'انتخاب نقشه ذخیره‌شده',
          'The map has been saved.':'نقشه ذخیره شد.', 'Map saved.':'نقشه ذخیره شد.',
          'No saved maps yet.':'هنوز نقشه ذخیره‌شده‌ای وجود ندارد.',
          'Editing':'در حال ویرایش', 'Recovered editor draft from this browser.':'پیش‌نویس ویرایشگر از این مرورگر بازیابی شد.',
          'Original browser draft preserved · current edits are not saved for recovery. Export your work or explicitly replace the browser draft.':'پیش‌نویس اصلی مرورگر حفظ شده است؛ تغییرات فعلی برای بازیابی ذخیره نمی‌شوند. از کار خود خروجی بگیرید یا پیش‌نویس قبلی را آگاهانه جایگزین کنید.',
          'Saved copy / template':'نسخه یا الگوی ذخیره‌شده', 'Unsaved library changes · recovery saved':'تغییرات ذخیره‌نشده کتابخانه · نسخه بازیابی ذخیره شد',
          'Unsaved changes · recovery unavailable':'تغییرات ذخیره‌نشده · بازیابی در دسترس نیست',
          'Replace the unsupported browser draft with the current map? The original draft will be permanently overwritten.':'پیش‌نویس پشتیبانی‌نشده مرورگر با نقشه فعلی جایگزین شود؟ پیش‌نویس اصلی برای همیشه بازنویسی خواهد شد.',
          'Browser recovery draft replaced with the current map.':'پیش‌نویس بازیابی مرورگر با نقشه فعلی جایگزین شد.',
          'Original browser draft remains protected.':'پیش‌نویس اصلی مرورگر همچنان محافظت می‌شود.',
          'Choose saved map':'انتخاب نقشه ذخیره‌شده', 'Default template':'الگوی پیش‌فرض',
          'Painting · readiness checks resume when the stroke ends.':'در حال نقاشی · بررسی آمادگی پس از پایان حرکت قلم انجام می‌شود.',
          'Checking updated map details…':'در حال بررسی جزئیات به‌روزشده نقشه…', 'Ready to play.':'آماده اجرا.',
          'Untitled map':'نقشه بدون عنوان', 'Selected library copy deleted. Editor draft retained.':'نسخه انتخاب‌شده از کتابخانه حذف شد. پیش‌نویس ویرایشگر حفظ شد.',
          'Draft saved. Resolve errors before playing.':'پیش‌نویس ذخیره شد. پیش از اجرا خطاها را برطرف کنید.',
          'Playable map saved as a new copy.':'نقشه قابل اجرا به‌صورت نسخه‌ای جدید ذخیره شد.',
          'Opened a copy. Current work remains available with Undo.':'یک نسخه باز شد. کار فعلی با واگرد همچنان در دسترس است.',
          'Imported into editor. Save a copy to add it to your library.':'نقشه به ویرایشگر وارد شد. برای افزودن به کتابخانه، نسخه‌ای از آن را ذخیره کنید.',
          'Export JSON is ready to copy.':'متن JSON خروجی آماده کپی است.', 'Return to editor':'بازگشت به ویرایشگر',
          'Original browser draft preserved · export current edits or explicitly replace the browser draft.':'پیش‌نویس اصلی مرورگر حفظ شده است؛ از تغییرات فعلی خروجی بگیرید یا پیش‌نویس قبلی را آگاهانه جایگزین کنید.',
          'Recovered draft · save a library copy or export':'پیش‌نویس بازیابی شد · نسخه‌ای در کتابخانه ذخیره یا خروجی بگیرید',
          'Build an economy, equip your troops and defend your lord.':'اقتصاد خود را گسترش دهید، نیروها را تجهیز کنید و از فرمانروایی‌تان دفاع کنید.',
          'Peaceful sandbox: build freely; use Call invasion when ready.':'حالت آزاد و آرام: بدون محدودیت بسازید و هر زمان آماده بودید، یورش دشمن را فرا بخوانید.',
          'Replace unsupported browser draft':'جایگزینی پیش‌نویس ناسازگار مرورگر',
          'Library contains unsupported or corrupt maps. Only 128 × 128, 256 × 256, and 512 × 512 version 2 maps are supported. Original browser storage was preserved. Remove unsupported legacy maps explicitly in the editor to save new maps; corrupt entries require recovery.':'کتابخانه شامل نقشه ناسازگار یا آسیب‌دیده است. فقط نقشه‌های نسخه ۲ با اندازه‌های ۱۲۸، ۲۵۶ و ۵۱۲ پشتیبانی می‌شوند. داده‌های اصلی مرورگر حفظ شده‌اند. برای ذخیره نقشه جدید، نقشه‌های قدیمی ناسازگار را از ویرایشگر حذف کنید؛ نقشه‌های آسیب‌دیده به بازیابی نیاز دارند.',
          'Library data is corrupt or unavailable. Original storage was preserved.':'اطلاعات کتابخانه آسیب‌دیده یا در دسترس نیست. داده‌های اصلی حفظ شدند.',
          'Library data is corrupt. Original storage was preserved.':'اطلاعات کتابخانه آسیب‌دیده است. داده‌های اصلی حفظ شدند.',
          'Library contains unsupported or corrupt entries. Original storage was preserved. Export your editor draft; recover the library before saving or deleting.':'کتابخانه دارای موارد ناسازگار یا آسیب‌دیده است. داده‌های اصلی حفظ شدند. از پیش‌نویس ویرایشگر خروجی بگیرید و پیش از ذخیره یا حذف، کتابخانه را بازیابی کنید.',
          'Map could not be saved. Browser storage is unavailable or full; export JSON to keep your work.':'نقشه ذخیره نشد. فضای ذخیره‌سازی مرورگر در دسترس نیست یا پر شده است؛ برای نگهداری کار خود خروجی JSON بگیرید.',
          'No map is selected. Choose a supported map before starting.':'نقشه‌ای انتخاب نشده است. پیش از شروع، یک نقشه پشتیبانی‌شده انتخاب کنید.',
          'Library is full (20 maps). Delete a map first.':'کتابخانه پر است (۲۰ نقشه). ابتدا یک نقشه را حذف کنید.',
          'Map file is too large.':'حجم فایل نقشه بیش از حد مجاز است.',
          'Map file could not be read.':'خواندن فایل نقشه ممکن نشد.',
          'Map data is invalid.':'اطلاعات نقشه معتبر نیست.',
          'Original browser storage was preserved.':'داده‌های اصلی مرورگر حفظ شدند.',
          'Editing Small (128 × 128)':'در حال ویرایش نقشه کوچک (۱۲۸ × ۱۲۸)',
          'Editing Medium (256 × 256)':'در حال ویرایش نقشه متوسط (۲۵۶ × ۲۵۶)',
          'Editing Large (512 × 512)':'در حال ویرایش نقشه بزرگ (۵۱۲ × ۵۱۲)',
          'Map':'نقشه',
          'Small (128 × 128) · حوضه بزرگ کهربایی':'کوچک (۱۲۸ × ۱۲۸) · حوضه بزرگ کهربایی',
          'Medium (256 × 256) · مرز دو واحه':'متوسط (۲۵۶ × ۲۵۶) · مرز دو واحه',
          'Large (512 × 512) · کرانه‌های دریای کهربایی':'بزرگ (۵۱۲ × ۵۱۲) · کرانه‌های دریای کهربایی',
        }));
        const patterns = [
          [/^(\d+) hostile soldiers? in the valley$/, '$1 سرباز دشمن در دره'],
          [/^YOUR COMMAND · (\d+) SELECTED$/, 'فرمان شما · $1 نیروی انتخاب‌شده'],
          [/^SANDBOX · (EASY|NORMAL|HARD)$/, 'سازنده قلعه · $1'],
          [/^CAMPAIGN · (EASY|NORMAL|HARD)$/, 'کارزار · $1'],
          [/^VERSUS · ROOM (.+)$/, 'رقابت · اتاق $1'],
          [/^CO-OP · ROOM (.+)$/, 'همکاری · اتاق $1'],
          [/^RAID (\d+) \/ (\d+)$/, 'یورش $1 از $2'],
          [/^SKIRMISH · (EASY|NORMAL|HARD)$/, 'نبرد آزاد · $1'],
          [/^SURVIVAL · (EASY|NORMAL|HARD)$/, 'بقا · $1'],
          [/^SANDBOX · (EASY|NORMAL|HARD)$/, 'سازنده قلعه · $1'],
          [/^(\d+) SELECTED$/, '$1 نیرو انتخاب شده'],
          [/^(\d+) wall sections constructed\.$/, '$1 بخش دیوار ساخته شد.'],
          [/^(.+) constructed\.$/, 'ساختمان $1 ساخته شد.'],
          [/^(.+) recruited\.$/, 'نیروی $1 استخدام شد.'],
          [/^Need (.+)$/, 'موردنیاز: $1'],
          [/^Requires nearby (.+)\.$/, 'به $1 در نزدیکی نیاز دارد.'],
          [/^Keep integrity · (\d+)%$/, 'سلامت دژ · $1٪'],
          [/^The battlefield building limit \((\d+)\) has been reached\.$/, 'به سقف $1 ساختمان در میدان نبرد رسیده‌اید.'],
          [/^Requires nearby (.+)\.$/, 'وجود $1 در نزدیکی ضروری است.'],
          [/^Build a (.+) first\.$/, 'ابتدا $1 بسازید.'],
          [/^(.+) constructed\.$/, '$1 ساخته شد.'],
          [/^(.+) recruited\.$/, '$1 استخدام شد.'],
          [/^(.+) SELECTED$/, '$1 انتخاب شده'],
          [/^ROOM (.+)$/, 'اتاق $1'],
          [/^(EASY|NORMAL|HARD)$/, '$1'],
          [/^Editing (.+)$/, 'در حال ویرایش $1'],
          [/^Error: (.+)$/, 'خطا: $1'],
          [/^Warning: (.+)$/, 'هشدار: $1'],
          [/^Import failed: (.+)$/, 'واردکردن ناموفق بود: $1'],
          [/^Export failed: (.+)$/, 'خروجی گرفتن ناموفق بود: $1'],
          [/^Keep an export backup\. (.+)$/, 'یک نسخه پشتیبان خروجی نگه دارید. $1'],
          [/^Draft recovery unavailable:[\s\S]*?Only version 2 maps of 128 × 128, 256 × 256, or 512 × 512 are supported\. Original browser draft was preserved; showing a new Small template\. Recovery stays protected until you explicitly replace the browser draft\.$/, 'بازیابی پیش‌نویس در دسترس نیست. فقط نقشه‌های نسخه ۲ با اندازه ۱۲۸، ۲۵۶ یا ۵۱۲ پشتیبانی می‌شوند. پیش‌نویس اصلی مرورگر حفظ شد و یک الگوی کوچک تازه نمایش داده شده است. تا زمان جایگزینی آگاهانه پیش‌نویس، نسخه اصلی محافظت می‌شود.'],
          [/^Permanently delete unsupported version (.+)$/, 'حذف دائمی نسخه پشتیبانی‌نشده $1'],
          [/^Map file is too large (.+)$/, 'حجم فایل نقشه بیش از حد مجاز است $1'],
          [/^Editing (Small|Medium|Large) \(?(128|256|512) × \2\)?$/, 'در حال ویرایش نقشه $1 ($2 × $2)'],
          [/^Error: Library data is corrupt or unavailable\. Original storage was preserved\.$/, 'خطا: اطلاعات کتابخانه آسیب‌دیده یا در دسترس نیست. داده‌های اصلی حفظ شدند.'],
          [/^Error: Library contains unsupported or corrupt entries\. Original storage was preserved\. Export your editor draft; recover the library before saving or deleting\.$/, 'خطا: کتابخانه دارای موارد ناسازگار یا آسیب‌دیده است. از پیش‌نویس خود خروجی بگیرید و پیش از ذخیره یا حذف، کتابخانه را بازیابی کنید.'],
          [/^Error: Map could not be saved\. Browser storage is unavailable or full; export JSON to keep your work\.$/, 'خطا: نقشه ذخیره نشد. فضای مرورگر در دسترس نیست یا پر شده است؛ برای نگهداری کار خود خروجی JSON بگیرید.'],
          [/^(.+) \(128 × 128\)$/, '$1 (۱۲۸ × ۱۲۸)'],
          [/^(.+) \(256 × 256\)$/, '$1 (۲۵۶ × ۲۵۶)'],
          [/^(.+) \(512 × 512\)$/, '$1 (۵۱۲ × ۵۱۲)'],

        ];
        const translate = value => {
          const raw = value.trim();
          if (!raw) return value;
          if (fa.has(raw)) return value.replace(raw, fa.get(raw));
          for (const [pattern, replacement] of patterns) {
            if (pattern.test(raw)) return value.replace(raw, raw.replace(pattern, replacement));
          }
          let out = raw;
          const words = {
            'wood':'چوب','stone':'سنگ','iron':'آهن','pitch':'قیر','food':'غذا','wheat':'گندم','flour':'آرد','hops':'رازک','ale':'نوشیدنی','gold':'طلا',
            'bows':'کمان','crossbows':'کمان‌زنبوری','spears':'نیزه','pikes':'نیزه سنگین','maces':'گرز','swords':'شمشیر','armor':'زره','leather':'چرم','horses':'اسب',
            'Easy':'آسان','Normal':'معمولی','Hard':'سخت','Paused':'متوقف','Active':'فعال','No workers':'بدون کارگر','workers':'کارگر','Selected':'انتخاب‌شده',
          };
          for (const [en, faText] of Object.entries(words)) out = out.replace(new RegExp('\\b' + en + '\\b','gi'), faText);
          return value.replace(raw, out);
        };
        const walk = node => {
          if (node.nodeType === Node.TEXT_NODE) {
            const next = translate(node.nodeValue || '');
            if (next !== node.nodeValue) node.nodeValue = next;
            return;
          }
          if (node.nodeType !== Node.ELEMENT_NODE || node.tagName === 'SCRIPT' || node.tagName === 'STYLE') return;
          for (const attr of ['title','aria-label','placeholder']) {
            if (node.hasAttribute(attr)) {
              const next = translate(node.getAttribute(attr));
              if (next !== node.getAttribute(attr)) node.setAttribute(attr, next);
            }
          }
          for (const child of node.childNodes) walk(child);
        };
        const observer = new MutationObserver(records => {
          for (const record of records) {
            if (record.type === 'characterData' || record.type === 'attributes') walk(record.target);
            else for (const node of record.addedNodes) walk(node);
          }
        });
        observer.observe(document.documentElement, {subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['title','aria-label','placeholder']});
        const initial = () => walk(document.body);
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initial, {once:true});
        else initial();
      })();