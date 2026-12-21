export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night';

export type LocationId =
  | 'overview'
  | 'office'
  | 'entrance'
  | 'shrine'
  | 'flagpole'
  | 'parking'
  | 'carport'
  | 'rearBuilding'
  | 'sportsCourt'
  | 'lawn'
  | 'skywalk'
  | 'viewpoint'
  | 'pavilion'
  | 'garden';

export interface LocationInfo {
  id: LocationId;
  name: string;
  labelText: string;
  primaryLabel: boolean;
  labelAnchor: [number, number, number];
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  description: string;
  details: string[];
  tourDuration: number;
  iconKey: string;
}

export const INITIAL_CAMERA = {
  pos: [1.5, 34.0, 58.0] as [number, number, number],
  target: [-0.8, 3.0, 2.0] as [number, number, number],
};

export const TOP_CAMERA = {
  pos: [0.0, 68.0, 14.0] as [number, number, number],
  target: [0.0, 0.0, 4.0] as [number, number, number],
};

export const FRONT_CAMERA = {
  pos: [0.0, 11.5, 50.0] as [number, number, number],
  target: [-0.5, 4.2, -2.0] as [number, number, number],
};

export const LOCATIONS: LocationInfo[] = [
  {
    id: 'overview',
    name: 'ภาพรวมสำนักงาน',
    labelText: 'ภาพรวม',
    primaryLabel: false,
    labelAnchor: [0, 15, 0],
    cameraPos: INITIAL_CAMERA.pos,
    cameraTarget: INITIAL_CAMERA.target,
    description:
      'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาเลย หนองบัวลำภู (สพม.เลย หนองบัวลำภู) ตั้งอยู่ท่ามกลางบรรยากาศสีเขียวและแนวภูเขาอันเป็นเอกลักษณ์ของจังหวัดเลย',
    details: [
      'อาคารสำนักงานหลัก 3 ชั้น รูปทรงตัว L',
      'สกายวอล์กโค้งด้านหน้าพร้อมต้นมะขาม 6 ต้น',
      'โอบล้อมด้วยลานจอดรถ สนามกีฬา และศาลาพักผ่อน',
    ],
    tourDuration: 6.5,
    iconKey: 'compass',
  },
  {
    id: 'office',
    name: 'อาคารสำนักงาน',
    labelText: 'อาคารสำนักงาน',
    primaryLabel: true,
    labelAnchor: [-2.0, 15.2, -8.5],
    cameraPos: [-3.5, 16.5, 22.0],
    cameraTarget: [-1.5, 6.2, -8.0],
    description:
      'อาคารสำนักงานหลักสูง 3 ชั้น รูปทรงตัว L โดยปีกอาคารด้านขวายื่นออกมาด้านหน้า โดดเด่นด้วยหลังคากระเบื้องสีส้มอิฐ ผนังสีขาวสลับสีส้มพีช และขอบอาคารสีแดงเลือดหมู',
    details: [
      'ผนังชั้นล่างปีกขวามีภาพวาดทิวทัศน์ภูเขาจังหวัดเลย',
      'โถงระเบียงและหน้าต่างกระจกรอบอาคาร',
      'มุมด้านในตัว L มีโถงบันไดกระจกเชื่อมต่อปีกอาคาร',
    ],
    tourDuration: 6.5,
    iconKey: 'building',
  },
  {
    id: 'entrance',
    name: 'ทางเข้าอาคาร',
    labelText: 'ทางเข้าอาคาร',
    primaryLabel: false,
    labelAnchor: [-9.0, 6.8, -2.5],
    cameraPos: [-8.0, 7.2, 13.0],
    cameraTarget: [-8.2, 3.0, -3.5],
    description:
      'ซุ้มทางเข้าหลักหลังคาทรงจั่วสีส้มอิฐ เสาตกแต่งด้วยกระเบื้องสีส้มพร้อมตราสัญลักษณ์หน่วยงาน มีป้ายชื่อสำนักงานตัวอักษรสีทอง บันได และทางลาดสำหรับผู้พิการ',
    details: [
      'ป้ายชื่อสำนักงานเขตพื้นที่การศึกษามัธยมศึกษาเลย หนองบัวลำภู',
      'ทางลาดพร้อมราวจับสเตนเลสสำหรับผู้พิการและผู้สูงอายุ',
      'กันสาดโถงทางเข้าสีเทาเข้มกันแดดและฝน',
    ],
    tourDuration: 5.5,
    iconKey: 'door',
  },
  {
    id: 'shrine',
    name: 'ซุ้มพระพุทธรูป',
    labelText: 'ซุ้มพระ',
    primaryLabel: true,
    labelAnchor: [-25.4, 6.2, -3.4],
    cameraPos: [-32.5, 6.2, 8.5],
    cameraTarget: [-25.2, 2.5, -3.4],
    description:
      'ซุ้มพระพุทธรูปประจำสำนักงาน ตั้งอยู่ทางซ้ายสุดของอาคารสำนักงาน (เมื่อหันหน้าเข้าหาอาคาร) ภายในประดิษฐานพระพุทธรูปปางสมาธิสีทองบนแท่นบูชาประดับแจกันดอกไม้',
    details: [
      'หลังคาไทยสองชั้นสีส้มอิฐยอดแหลมสีทอง',
      'พระพุทธรูปปางสมาธิสีทองบนฐานบัว',
      'สว่างไสวด้วยแสงไฟสีทองอันอบอุ่นในยามค่ำคืน',
    ],
    tourDuration: 5.0,
    iconKey: 'shrine',
  },
  {
    id: 'flagpole',
    name: 'เสาธงชาติ',
    labelText: 'เสาธง',
    primaryLabel: true,
    labelAnchor: [-1.2, 12.2, 9.5],
    cameraPos: [4.0, 8.8, 22.5],
    cameraTarget: [-1.2, 5.2, 9.0],
    description:
      'เสาธงชาติไทยตั้งตระหง่านอยู่กึ่งกลางลานด้านหน้าอาคารสำนักงาน บนฐานยกระดับคอนกรีต 3 ชั้น เป็นจุดศูนย์รวมพิธีการและกิจกรรมสำคัญของหน่วยงาน',
    details: [
      'ฐานยกระดับรูปสี่เหลี่ยม 3 ชั้น สีขาวเทา',
      'เสาธงสีขาวปลายยอดสีทอง',
      'ธงชาติไทยโบกสะบัดตามลมอย่างสง่างาม',
    ],
    tourDuration: 5.0,
    iconKey: 'flag',
  },
  {
    id: 'parking',
    name: 'ลานจอดรถ',
    labelText: 'ลานจอดรถ',
    primaryLabel: true,
    labelAnchor: [-12.5, 4.6, 4.8],
    cameraPos: [-13.5, 11.5, 22.0],
    cameraTarget: [-10.0, 1.0, 4.5],
    description:
      'ลานคอนกรีตกว้างด้านหน้าอาคารสำนักงาน แบ่งเป็นช่องจอดรถฝั่งซ้ายและฝั่งขวาอย่างเป็นระเบียบ รองรับรถยนต์ผู้มาติดต่อ พร้อมช่องจอดรถสำหรับผู้พิการสีฟ้าเด่นชัด',
    details: [
      'ช่องจอดรถผู้พิการสัญลักษณ์สีฟ้า-ขาว ฝั่งขวา',
      'พื้นคอนกรีตเรียบสะอาด ตีเส้นช่องจอดชัดเจน',
      'ร่มรื่นด้วยต้นไม้ใหญ่บริเวณขอบลานจอด',
    ],
    tourDuration: 5.5,
    iconKey: 'car',
  },
  {
    id: 'carport',
    name: 'โรงจอดรถ',
    labelText: 'โรงจอดรถ',
    primaryLabel: true,
    labelAnchor: [-6.5, 7.6, -22.2],
    cameraPos: [-32.0, 14.5, -15.5],
    cameraTarget: [-5.5, 2.2, -19.5],
    description:
      'โรงจอดรถขนาดยาวหลังคาเมทัลชีทสีเทาขาว ทอดยาวขนานด้านหลังอาคารสำนักงาน โดยมีถนนเชื่อมต่อคั่นกลางระหว่างตัวอาคารสำนักงานกับโรงจอดรถ สำหรับจอดรถราชการและรถบุคลากร',
    details: [
      'มีถนนลาดยางกั้นกลางระหว่างตัวอาคารกับโรงจอดรถ',
      'หลังคาเมทัลชีทสีเทาขาวทรงลาดเอียง',
      'โครงสร้างเสาเหล็กแข็งแรงตลอดแนว',
    ],
    tourDuration: 5.5,
    iconKey: 'warehouse',
  },
  {
    id: 'rearBuilding',
    name: 'อาคารด้านหลัง',
    labelText: 'อาคารด้านหลัง',
    primaryLabel: false,
    labelAnchor: [-11.5, 8.2, -31.8],
    cameraPos: [-24.0, 12.5, -45.5],
    cameraTarget: [-11.5, 3.0, -31.5],
    description:
      'อาคารชั้นเดียวหลังคาทรงจั่วสีขาว ตั้งอยู่ถัดจากโรงจอดรถออกไปทางด้านหลังค่อนไปทางซ้าย ด้านหน้าเป็นประตูกระจกกรอบสีเข้มเรียงต่อกัน 3 ช่อง',
    details: [
      'สถาปัตยกรรมสีขาวสะอาดตา หลังคาทรงจั่ว',
      'ประตูและหน้าต่างกระจกสีเข้มขนาดใหญ่ 3 ช่อง',
      'รายล้อมด้วยต้นไม้ใหญ่สีเขียวร่มรื่น',
    ],
    tourDuration: 5.5,
    iconKey: 'home',
  },
  {
    id: 'sportsCourt',
    name: 'สนามกีฬา',
    labelText: 'สนามกีฬา',
    primaryLabel: true,
    labelAnchor: [-14.2, 4.4, 16.8],
    cameraPos: [-25.5, 13.5, 29.5],
    cameraTarget: [-14.0, 1.0, 16.5],
    description:
      'สนามกีฬากลางแจ้งพื้นสีเขียวขอบสีน้ำเงิน ตั้งอยู่ด้านซ้ายของสนามหญ้าหน้าสำนักงาน มีตาข่ายกั้นกลางสนามสำหรับออกกำลังกายและทำกิจกรรมสันทนาการ',
    details: [
      'พื้นสนามสีเขียวสด ขอบนอกสีน้ำเงิน ตีเส้นมาตรฐานสีขาว',
      'ตาข่ายกั้นกลางสนามพร้อมเสาเหล็กแข็งแรง',
      'ล้อมรอบด้วยต้นไม้ใหญ่ให้ร่มเงาตลอดวัน',
    ],
    tourDuration: 5.5,
    iconKey: 'trophy',
  },
  {
    id: 'lawn',
    name: 'สนามหญ้า',
    labelText: 'สนามหญ้า',
    primaryLabel: false,
    labelAnchor: [0.0, 3.2, 16.5],
    cameraPos: [0.5, 13.0, 32.0],
    cameraTarget: [0.0, 1.0, 15.0],
    description:
      'สนามหญ้าสีเขียวขจีขนาดใหญ่บริเวณด้านหน้าสำนักงาน ตกแต่งด้วยไม้พุ่ม ไม้ดอก และต้นไม้ใหญ่ที่ให้ร่มเงา สร้างบรรยากาศสดชื่นและผ่อนคลายให้กับผู้มาเยือน',
    details: [
      'พื้นที่สีเขียวเปิดโล่งเชื่อมโยงทุกโซนด้านหน้า',
      'แนวต้นมะขาม 6 ต้นเรียงตัวสวยตามโค้งสกายวอล์ก',
      'ไม้ดอกและไม้พุ่มตกแต่งสีสันสดใส',
    ],
    tourDuration: 5.0,
    iconKey: 'trees',
  },
  {
    id: 'skywalk',
    name: 'สกายวอล์ก',
    labelText: 'สกายวอล์ก',
    primaryLabel: true,
    labelAnchor: [-1.0, 5.2, 26.8],
    cameraPos: [14.5, 9.5, 42.0],
    cameraTarget: [-2.0, 2.2, 24.5],
    description:
      'สะพานทางเดินยกระดับโค้งเป็นรูปครึ่งวงกลมด้านหน้าสุดของสำนักงาน พื้นทางเดินสีขาวเทา ราวสะพานสีแดง โครงสร้างเสาเหล็กสีดำ พร้อมจุดชมวิวทั้งฝั่งซ้ายและฝั่งขวา และต้นมะขามขนาดใหญ่ 6 ต้นเรียงรายด้านในแนวโค้ง',
    details: [
      'มีจุดชมวิวทรงแปดเหลี่ยมยกสูงทั้งปลายสะพานฝั่งซ้ายและฝั่งขวา',
      'ต้นมะขามขนาดใหญ่ 6 ต้น เรียงตามแนวโค้งฝั่งสนามหญ้า',
      'เชื่อมต่อทางเดินตรงสู่ศาลาพักผ่อน พร้อมไฟประดับราวสะพานยามค่ำคืน',
    ],
    tourDuration: 6.5,
    iconKey: 'route',
  },
  {
    id: 'viewpoint',
    name: 'จุดชมวิวสกายวอล์ก',
    labelText: 'จุดชมวิว',
    primaryLabel: true,
    labelAnchor: [24.2, 4.9, 22.4],
    cameraPos: [32.0, 8.2, 31.8],
    cameraTarget: [23.6, 2.5, 21.8],
    description:
      'ลานชมวิวยกระดับทรงแปดเหลี่ยมบริเวณปลายสกายวอล์กอีกฝั่งหนึ่งถัดจากศาลาพักผ่อน ล้อมรอบด้วยราวสะพานสีแดง โครงสร้างเสาเหล็กสีดำ ม้านั่งชมวิว และโคมไฟหัวเสาที่ส่องสว่างในยามค่ำคืน',
    details: [
      'มีจุดชมวิวรองรับทั้งฝั่งซ้าย (ข้างสนามกีฬา) และฝั่งขวา (ข้างศาลาพักผ่อน)',
      'ติดตั้งม้านั่งพักผ่อนชมทิวทัศน์สนามหญ้าและภูเขา',
      'เสาเหล็กสีดำแข็งแรงพร้อมไฟประดับทรงกลมอบอุ่น',
    ],
    tourDuration: 5.0,
    iconKey: 'viewpoint',
  },
  {
    id: 'pavilion',
    name: 'ศาลาพักผ่อน',
    labelText: 'ศาลาพักผ่อน',
    primaryLabel: true,
    labelAnchor: [20.6, 7.6, 16.4],
    cameraPos: [31.5, 9.2, 29.5],
    cameraTarget: [20.0, 3.0, 16.0],
    description:
      'ศาลาพักผ่อนชั้นเดียวตั้งอยู่ทางด้านขวาของสนามหญ้า เชื่อมต่อกับปลายสกายวอล์ก โดยมีถนนคั่นระหว่างศาลาพักผ่อนกับป้าย @SESAO LOEI-NONGBUALAMPHU',
    details: [
      'ทางเดินเชื่อมต่อตรงเข้าสู่สกายวอล์ก',
      'ชุดโต๊ะและเก้าอี้หินอ่อนสีชมพูสำหรับพักผ่อนสนทนา',
      'มีถนนผ่านด้านหลังศาลาเชื่อมไปยังถนนรอบสำนักงาน',
    ],
    tourDuration: 5.5,
    iconKey: 'pavilion',
  },
  {
    id: 'garden',
    name: 'สวนและป้ายชื่อสำนักงาน',
    labelText: 'สวนป้ายชื่อ',
    primaryLabel: false,
    labelAnchor: [15.5, 5.2, 8.2],
    cameraPos: [26.5, 8.8, 22.0],
    cameraTarget: [14.5, 2.4, 6.4],
    description:
      'สวนหย่อมด้านหน้าปีกขวาของอาคารสำนักงาน ประดับด้วยต้นปาล์ม ไม้ดอกสีชมพู-เหลือง ภาพวาดวิวภูเขาสีฟ้าบนผนังอาคาร และป้ายตัวอักษรสีขาว "@SESAO LOEI-NONGBUALAMPHU" โดยมีถนนคั่นกลางก่อนถึงศาลาพักผ่อน',
    details: [
      'ป้ายตัวอักษร 3 มิติสีขาว "@SESAO LOEI-NONGBUALAMPHU"',
      'จิตรกรรมฝาผนังวิวภูเขาและธรรมชาติจังหวัดเลย',
      'มีถนนเชื่อมผ่านด้านหน้าป้ายไปยังถนนฝั่งขวา',
    ],
    tourDuration: 5.5,
    iconKey: 'flower',
  },
];

export const TOUR_ORDER: LocationId[] = [
  'overview',
  'office',
  'entrance',
  'shrine',
  'flagpole',
  'parking',
  'garden',
  'pavilion',
  'viewpoint',
  'skywalk',
  'sportsCourt',
  'carport',
  'rearBuilding',
  'overview',
];

export interface TimePreset {
  id: TimeOfDay;
  label: string;
  skyTop: number;
  skyMid: number;
  skyBottom: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  ambientColor: number;
  ambientIntensity: number;
  fillColor: number;
  fillIntensity: number;
  exposure: number;
  nightFactor: number;
  cloudColor: number;
  cloudOpacity: number;
  mountainTint: number;
}

export const TIME_PRESETS: Record<TimeOfDay, TimePreset> = {
  morning: {
    id: 'morning',
    label: 'เช้า',
    skyTop: 0x4b93de,
    skyMid: 0x99d1f7,
    skyBottom: 0xffe4c4,
    fogColor: 0xdfeaf4,
    fogDensity: 0.0042,
    sunColor: 0xffd7a8,
    sunIntensity: 2.3,
    sunPos: [46, 26, 28],
    hemiSky: 0xaad8ff,
    hemiGround: 0x7da36b,
    hemiIntensity: 1.05,
    ambientColor: 0xfff0dc,
    ambientIntensity: 0.35,
    fillColor: 0x9ec8f8,
    fillIntensity: 0.55,
    exposure: 1.06,
    nightFactor: 0.08,
    cloudColor: 0xfff4e8,
    cloudOpacity: 0.94,
    mountainTint: 0x9cc0d6,
  },
  day: {
    id: 'day',
    label: 'กลางวัน',
    skyTop: 0x2f8be8,
    skyMid: 0x7bc2fa,
    skyBottom: 0xdff2ff,
    fogColor: 0xcbe6fb,
    fogDensity: 0.0036,
    sunColor: 0xfff5e0,
    sunIntensity: 2.75,
    sunPos: [26, 52, 34],
    hemiSky: 0xb7e0ff,
    hemiGround: 0x7aa859,
    hemiIntensity: 1.15,
    ambientColor: 0xffffff,
    ambientIntensity: 0.38,
    fillColor: 0xaad4ff,
    fillIntensity: 0.65,
    exposure: 1.08,
    nightFactor: 0.0,
    cloudColor: 0xffffff,
    cloudOpacity: 0.96,
    mountainTint: 0x80b5e0,
  },
  evening: {
    id: 'evening',
    label: 'เย็น',
    skyTop: 0x3b4d8c,
    skyMid: 0xc96f7b,
    skyBottom: 0xffbc78,
    fogColor: 0xe3a888,
    fogDensity: 0.0046,
    sunColor: 0xff9d52,
    sunIntensity: 2.4,
    sunPos: [-48, 19, 26],
    hemiSky: 0xffb388,
    hemiGround: 0x4c4d3e,
    hemiIntensity: 0.9,
    ambientColor: 0xffc699,
    ambientIntensity: 0.32,
    fillColor: 0x8094cf,
    fillIntensity: 0.52,
    exposure: 1.04,
    nightFactor: 0.45,
    cloudColor: 0xffcfa8,
    cloudOpacity: 0.9,
    mountainTint: 0x90708e,
  },
  night: {
    id: 'night',
    label: 'กลางคืน',
    skyTop: 0x061028,
    skyMid: 0x10244d,
    skyBottom: 0x1f3d70,
    fogColor: 0x10203d,
    fogDensity: 0.0054,
    sunColor: 0x9bbcff,
    sunIntensity: 0.72,
    sunPos: [-30, 42, 26],
    hemiSky: 0x315494,
    hemiGround: 0x16241f,
    hemiIntensity: 0.58,
    ambientColor: 0x20355a,
    ambientIntensity: 0.38,
    fillColor: 0x385b9a,
    fillIntensity: 0.35,
    exposure: 1.15,
    nightFactor: 1.0,
    cloudColor: 0x2f466e,
    cloudOpacity: 0.42,
    mountainTint: 0x1d3152,
  },
};
