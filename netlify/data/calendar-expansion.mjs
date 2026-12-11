const uww = 'https://uww.org/articles/ranking-series-hosts-2027-zagreb-coralville-ulaanbaatar';
const ijf = 'https://78884ca60822a34fb0e6-082b8fd5551e97bc65e327988b444396.ssl.cf3.rackcdn.com/up/2026/09/IJF_Calendar_2027_version_2026-1790665488.pdf';
const archery = 'https://www.worldarchery.sport/news/202517/world-archery-executive-board-confirms-updates-2027-international-calendar';
const pgl = 'https://www.pglesports.com/events/';
const dated = [
  ['tashkent-judo-27','Judo','Ташкентын Их дуулга','2027-03-05','2027-03-07','Ташкент, Узбекистан',ijf],
  ['tokyo-marathon-27','Marathon','Токиогийн марафон','2027-03-07T08:10','','Токио, Япон','https://www.marathon.tokyo/en/participants/guideline/'],
  ['boston-marathon-27','Marathon','Бостоны марафон','2027-04-19','','Бостон, АНУ','https://www.baa.org/news/qualifier-registration-for-131st-boston-marathon-presented-by-bank-of-america-begins-today/'],
  ['boxing-world-27','Boxing','World Boxing · Боксын ДАШТ','2027-04-10','2027-04-26','Астана, Казахстан · Олимпын эрхийн тэмцээн','https://worldboxing.org/wp-content/uploads/2026/11/World_Boxing_Championships_Astana_2027_Event_Invitation_Information_v1.pdf'],
  ['tokyo-judo-26','Judo','Токиогийн Их дуулга','2026-12-05','2026-12-06','Токио, Япон','https://ijf.org/events/gs_jpn2026','completed'],
  ['pmgc-26','Esports','PUBG Mobile Global Championship · Шигшээ','2026-12-11','2026-12-13','','https://www.pubg.com/en/events/pubgunited2026'],
  ['pgl-singapore-26','Esports','PGL Major Singapore · CS2','2026-11-24','2026-12-13','Сингапур',pgl],
  ['dakar-27','Motorsport','Дакар ралли 2027','2027-01-09','2027-01-23','Португал, Марокко','https://competitors.dakar.com/en/calendar'],
  ['iem-krakow-27','Esports','IEM Kraków · CS2','2027-01-27','2027-02-07','Краков, Польш','https://pro.eslgaming.com/tour/details/iem-krakow-2027/'],
  ['uww-zagreb-27','Wrestling','UWW Ranking Series · Загреб','2027-02-01','2027-02-07','Загреб, Хорват',uww],
  ['six-invitational-27','Esports','Six Invitational 2027','2027-02-01','2027-02-14','Сан-Паулу, Бразил','https://www.ubisoft.com/en-us/esports/rainbow-six/siege/news-updates/uDngXbDiSp1qVCShKhhju/r6se-six-invitational-2027-ticketing-blogpost'],
  ['paris-judo-27','Judo','Парисын Их дуулга','2027-02-05','2027-02-07','Парис, Франц',ijf],
  ['falun-27','Skiing','Цанын ДАШТ · Фалун','2027-02-24','2027-03-07','Фалун, Швед','https://falun2027.com/en/competitions/'],
  ['tbilisi-judo-27','Judo','Тбилисийн Их дуулга','2027-03-26','2027-03-28','Тбилиси, Гүрж',ijf],
  ['archery-shanghai-27','Archery','Байт харвааны Дэлхийн цом · I шат','2027-04-13','2027-04-18','Шанхай, БНХАУ',archery],
  ['pgl-ub-27','Esports','PGL Ulaanbaatar · CS2','2027-04-15','2027-04-25','Улаанбаатар, Монгол',pgl],
  ['archery-antalya-27','Archery','Байт харвааны Дэлхийн цом · II шат','2027-05-04','2027-05-09','Анталья, Турк',archery],
  ['uww-coralville-27','Wrestling','UWW Ranking Series · Коралвилл','2027-05-31','2027-06-06','Коралвилл, АНУ',uww],
  ['astana-judo-27','Judo','Жүдо бөхийн ДАШТ · Астана','2027-06-07','2027-06-14','Астана, Казахстан',ijf],
  ['archery-tijuana-27','Archery','Байт харвааны Дэлхийн цом · III шат','2027-06-08','2027-06-13','Тихуана, Мексик',archery],
  ['fiba-3x3-world-27','Basketball','FIBA 3×3 Дэлхийн цом','2027-06-14','2027-06-20','Сингапур','https://fiba3x3.basketball/'],
  ['archery-madrid-27','Archery','Байт харвааны Дэлхийн цом · IV шат','2027-07-06','2027-07-11','Мадрид, Испани',archery],
  ['iem-cologne-27','Esports','IEM Cologne · CS2','2027-08-04','2027-08-15','Кёльн, Герман','https://pro.eslgaming.com/tour/details/iem-cologne-2027/'],
  ['athletics-beijing-27','Athletics','Хөнгөн атлетикийн ДАШТ · Бээжин','2027-09-10','2027-09-19','Бээжин, БНХАУ','https://worldathletics.org/competitions/world-athletics-championships/beijing27'],
  ['archery-medellin-27','Archery','Байт харвааны ДАШТ','2027-09-20','2027-09-27','Медельин, Колумб',archery]
];

const tracking = [
  ['uww-asia-27','Wrestling','Чөлөөт бөхийн Азийн АШТ','2027','Дөрөвдүгээр сар гэж урьдчилан дурдсан','https://uww.org/events'],
  ['uww-world-27','Wrestling','Чөлөөт бөхийн насанд хүрэгчдийн ДАШТ','2027','Есдүгээр сар гэж урьдчилан дурдсан','https://uww.org/events'],
  ['antalya-judo-27','Judo','Антальягийн Их дуулга','2027','','https://www.ijf.org/calendar'],
  ['sambo-asia-27','Sambo','Самбо бөхийн Азийн АШТ','2027','Зургадугаар сар гэж урьдчилан дурдсан','https://sambo.sport/en/events/'],
  ['sambo-world-27','Sambo','Самбо бөхийн ДАШТ','2027','Арван нэгдүгээр сар гэж урьдчилан дурдсан','https://sambo.sport/en/events/'],
  ['boxing-cup-27','Boxing','World Boxing · Дэлхийн цомын цуврал','2027','Хавар, зун гэж урьдчилан дурдсан','https://worldboxing.org/'],
  ['boxing-asia-27','Boxing','Боксын Азийн АШТ','2027','','https://worldboxing.org/'],
  ['wt-world-27','Taekwondo','Таеквондогийн ДАШТ · Астана','2027','Астана, Казахстан','https://www.patutkd.org/en/astana-confirmed-as-host-of-2027-world-taekwondo-championships/'],
  ['wt-grand-prix-27','Taekwondo','World Taekwondo · Гран-при цуврал','2027','','https://www.worldtaekwondo.org/'],
  ['one-fnf-26','ONE','ONE Friday Fights / Fight Night · 2026.12','2026','Бангкок, Тайланд','https://www.onefc.com/events/'],
  ['one-friday-27','ONE','ONE Friday Fights · Монгол тулаанчид','2027','Бангкок, Тайланд','https://www.onefc.com/events/'],
  ['one-night-27','ONE','ONE Fight Night · Монгол тулаанчид','2027','','https://www.onefc.com/events/'],
  ['kickboxing-27','Kickboxing','ONE · Кикбоксын тулаанууд','2027','','https://www.onefc.com/events/'],
  ['immaf-asia-27','MMA','IMMAF · Азийн АШТ','2027','','https://immaf.org/'],
  ['immaf-world-27','MMA','IMMAF · ДАШТ','2027','','https://immaf.org/'],
  ['msbh-26','Basketball','МСБХ · Үндэсний дээд лиг','2026','2026.12–2027.04 · Улаанбаатар'],
  ['fiba-qualifiers-watch-26','Basketball','FIBA · Азийн цом, Дэлхийн цомын эрхийн шат','2026','2026.12–2027.03 гэж урьдчилан дурдсан. Монголын баталгаатай тоглолт зарлагдвал тусад нь харуулна.','https://www.fiba.basketball/'],
  ['fiba-tour-27','Basketball','FIBA 3×3 · World Tour, Challenger','2027','Дөрөвдүгээр сараас арван нэгдүгээр сар гэж урьдчилан дурдсан','https://fiba3x3.basketball/'],
  ['volley-league-26','Volleyball','Волейболын Үндэсний дээд лиг','2026','2026.12–2027.02 гэж урьдчилан дурдсан'],
  ['avc-cup-27','Volleyball','AVC · Азийн цом / Challenge Cup','2027','','https://asianvolleyball.net/'],
  ['avc-club-27','Volleyball','AVC · Азийн клубүүдийн АШТ','2027','','https://asianvolleyball.net/'],
  ['mff-league-27','Football','Монголын хөлбөмбөгийн дээд лиг','2027','Гуравдугаар сараас аравдугаар сар гэж урьдчилан дурдсан','https://the-mff.mn/'],
  ['afc-challenge-27','Football','AFC Challenge League · Монгол клубүүд','2027','','https://www.the-afc.com/'],
  ['issf-cup-27','Shooting','ISSF · Дэлхийн цомын цуврал','2027','','https://www.issf-sports.org/'],
  ['shooting-asia-27','Shooting','Буудлагын Азийн АШТ','2027','','https://www.asia-shooting.org/'],
  ['iwf-asia-27','Weightlifting','Хүндийг өргөлтийн Азийн АШТ','2027','Дөрөвдүгээр сар гэж урьдчилан дурдсан','https://iwf.sport/events/calendar/'],
  ['iwf-world-27','Weightlifting','Хүндийг өргөлтийн ДАШТ','2027','Есөөс аравдугаар сар гэж урьдчилан дурдсан','https://iwf.sport/events/calendar/'],
  ['seoul-marathon-27','Marathon','Сөүлийн марафон','2027','Сөүл, БНСУ','https://www.seoul-marathon.com/'],
  ['ub-marathon-27','Marathon','Улаанбаатар марафон','2027','Тавдугаар сар гэж урьдчилан дурдсан'],
  ['cycling-asia-27','Cycling','Авто замын дугуйн Азийн АШТ','2027','','https://www.uci.org/'],
  ['tour-thailand-27','Cycling','Tour of Thailand','2027','Тайланд','https://www.uci.org/'],
  ['tour-qinghai-27','Cycling','Tour of Qinghai Lake','2027','БНХАУ','https://www.uci.org/'],
  ['isu-speed-cup-26','Skating','ISU · Тэшүүрийн Дэлхийн цом','2026','2026.12–2027.02 улирлын цуврал','https://www.isu.org/'],
  ['isu-short-cup-26','ShortTrack','ISU · Шорт-трекийн Дэлхийн цуврал','2026','2026.12–2027.02 улирлын цуврал','https://www.isu.org/'],
  ['isu-speed-world-27','Skating','Гүйлтийн тэшүүрийн ДАШТ','2027','Гуравдугаар сар гэж урьдчилан дурдсан','https://www.isu.org/'],
  ['isu-short-world-27','ShortTrack','Шорт-трекийн ДАШТ','2027','Гуравдугаар сар гэж урьдчилан дурдсан','https://www.isu.org/'],
  ['fis-world-cup-26','Skiing','FIS · Гүйлтийн цанын Дэлхийн цом','2026','2026.12–2027.03 улирлын цуврал','https://www.fis-ski.com/cross-country'],
  ['ibu-world-cup-26','Biathlon','IBU · Биатлоны Дэлхийн цом','2026','2026.12–2027.03 улирлын цуврал','https://www.biathlonworld.com/'],
  ['silk-way-27','Motorsport','Silk Way Rally','2027','Долоогоос наймдугаар сар гэж урьдчилан дурдсан','https://silkwayrally.com/'],
  ['mongolia-rallies-27','Motorsport','Монголын бартаат замын олон улсын ралли','2027','',''],
  ['ipf-world-27','Powerlifting','IPF · Пауэрлифтингийн ДАШТ','2027','','https://www.powerlifting.sport/'],
  ['ifbb-asia-27','Bodybuilding','IFBB · Бодибилдингийн Азийн АШТ','2027','','https://ifbb.com/'],
  ['ifbb-world-27','Bodybuilding','IFBB · Бодибилдингийн ДАШТ','2027','','https://ifbb.com/'],
  ['fide-asia-27','Chess','FIDE · Азийн бүсийн шатрын АШТ','2027','','https://www.fide.com/'],
  ['fmjd-world-27','Draughts','FMJD · Даамны ДАШТ','2027','','https://www.fmjd.org/'],
  ['wmc-world-27','Memory','WMC · Ой тогтоолтын ДАШТ','2027','','https://www.worldmemorychampionships.com/'],
  ['ewc-27','Esports','Esports World Cup 2027','2027','Эр-Рияд, Саудын Араб','https://esportsworldcup.com/']
];

export const expandedCalendar = [
  ...dated.map(([id, category, title, starts, ends, location, source, status = 'upcoming']) => ({
    id, category, title, starts, ends, source, status, location, year: starts.slice(0, 4),
    participation: 'pending'
  })),
  ...tracking.map(([id, category, title, year, period, source]) => ({
    id, category, title, year, period, source, starts: '', status: 'upcoming',
    participation: 'pending'
  }))
].map((event) => ({
  country: 'MN', athlete: 'Монголын бүрэлдэхүүн хүлээгдэж байна', ...event
}));
