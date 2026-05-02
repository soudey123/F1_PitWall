// All working URLs verified against F1's CDN (2025 assets, still valid for 2026)

const F1_CDN = "https://media.formula1.com/image/upload/f_auto,c_limit,q_auto,w_1320/content/dam/fom-website";
const F1_PORTRAIT = "https://www.formula1.com/content/dam/fom-website/drivers";

// Team car render images (side-view, transparent background)
export const CAR_IMAGES: Record<string, string> = {
  mercedes:     `${F1_CDN}/teams/2025/mercedes.png`,
  ferrari:      `${F1_CDN}/teams/2025/ferrari.png`,
  red_bull:     `${F1_CDN}/teams/2025/red-bull-racing.png`,
  mclaren:      `${F1_CDN}/teams/2025/mclaren.png`,
  aston_martin: `${F1_CDN}/teams/2025/aston-martin.png`,
  alpine:       `${F1_CDN}/teams/2025/alpine.png`,
  williams:     `${F1_CDN}/teams/2025/williams.png`,
  haas:         `${F1_CDN}/teams/2025/haas.png`,
  rb:           `${F1_CDN}/teams/2025/rb.png`,
  audi:         `${F1_CDN}/teams/2025/kick-sauber.png`,
  cadillac:     "https://media.formula1.com/image/upload/c_lfill,w_1320/q_auto/v1740000001/common/f1/2026/cadillac/2026cadillaccarright.webp",
};

// Driver portrait (seated in cockpit / official headshot)
export const DRIVER_PHOTOS: Record<string, string> = {
  hamilton:      `${F1_PORTRAIT}/L/LEWHAM01_Lewis_Hamilton/lewham01.png`,
  leclerc:       `${F1_PORTRAIT}/C/CHALEC01_Charles_Leclerc/chalec01.png`,
  max_verstappen:`${F1_PORTRAIT}/M/MAXVER01_Max_Verstappen/maxver01.png`,
  norris:        `${F1_PORTRAIT}/L/LANNOR01_Lando_Norris/lannor01.png`,
  piastri:       `${F1_PORTRAIT}/O/OSCPIA01_Oscar_Piastri/oscpia01.png`,
  alonso:        `${F1_PORTRAIT}/F/FERALO01_Fernando_Alonso/feralo01.png`,
  russell:       `${F1_PORTRAIT}/G/GEORUS01_George_Russell/georus01.png`,
  sainz:         `${F1_PORTRAIT}/C/CARSAI01_Carlos_Sainz/carsai01.png`,
  stroll:        `${F1_PORTRAIT}/L/LANSTR01_Lance_Stroll/lanstr01.png`,
  gasly:         `${F1_PORTRAIT}/P/PIEGAS01_Pierre_Gasly/piegas01.png`,
  ocon:          `${F1_PORTRAIT}/E/ESTOCO01_Esteban_Ocon/estoco01.png`,
  albon:         `${F1_PORTRAIT}/A/ALEALB01_Alexander_Albon/alealb01.png`,
  tsunoda:       `${F1_PORTRAIT}/Y/YUKTSU01_Yuki_Tsunoda/yuktsu01.png`,
  hulkenberg:    `${F1_PORTRAIT}/N/NICHUL01_Nico_Hulkenberg/nichul01.png`,
  bottas:        `${F1_PORTRAIT}/V/VALBOT01_Valtteri_Bottas/valbot01.png`,
  perez:         `${F1_PORTRAIT}/S/SERPER01_Sergio_Perez/serper01.png`,
  lawson:        `${F1_PORTRAIT}/L/LIALAW01_Liam_Lawson/lialaw01.png`,
  bearman:       `${F1_PORTRAIT}/O/OLIBEA01_Oliver_Bearman/olibea01.png`,
  bortoleto:     `${F1_PORTRAIT}/G/GABBOR01_Gabriel_Bortoleto/gabbor01.png`,
  hadjar:        `${F1_PORTRAIT}/I/ISAHAD01_Isack_Hadjar/isahad01.png`,
  doohan:        `${F1_PORTRAIT}/J/JACDOO01_Jack_Doohan/jacdoo01.png`,
};
