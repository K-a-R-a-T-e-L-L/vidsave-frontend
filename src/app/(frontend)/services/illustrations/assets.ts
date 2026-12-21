type Marker = { pin: [number, number, number, number]; beam?: never } | { pin: [number, number]; beam: string };
export type DiagramAsset = {
  name: string;
  image: string;
  kind: 'video' | 'air' | 'rack' | 'wall' | 'record' | 'electric' | 'cable' | 'network' | 'drive';
  markers: [Marker, Marker, Marker, Marker];
};
export const diagramAssets = new Map<string, DiagramAsset>(
  Object.entries<DiagramAsset>({
    ahd: {
      image: '/images/services-guides/ahd.svg',
      kind: 'video',
      name: 'Установка аналоговых камер AHD',
      markers: [
        {
          pin: [110, 64, 134, 115],
        },
        {
          pin: [96, 294, 152, 290],
        },
        {
          pin: [352, 413, 356, 370],
        },
        {
          pin: [638, 118, 581, 158],
        },
      ],
    },
    rack: {
      image: '/images/services-guides/rack.svg',
      kind: 'rack',
      name: 'Сборка телекоммуникационного шкафа',
      markers: [
        {
          pin: [99, 123, 185, 158],
        },
        {
          pin: [80, 329, 139, 239],
        },
        {
          pin: [586, 245, 437, 286],
        },
        {
          pin: [570, 381, 420, 358],
        },
      ],
    },
    ip: {
      image: '/images/ip-camera-zones.svg',
      kind: 'video',
      name: 'Монтаж IP-камер видеонаблюдения',
      markers: [
        {
          pin: [347, 169],
          beam: 'M337 229 L283 346 Q217 329 196 292 Z',
        },
        {
          pin: [453, 158],
          beam: 'M451 219 L552 313 Q476 387 365 339 Z',
        },
        {
          pin: [192, 87],
          beam: 'M197 149 L63 245 Q120 302 220 306 Z',
        },
        {
          pin: [566, 110],
          beam: 'M534 154 L674 218 Q662 253 598 268 Z',
        },
      ],
    },
    airflow: {
      image: '/images/services-guides/airflow.svg',
      kind: 'air',
      name: 'Чистка и обслуживание кондиционера',
      markers: [
        {
          pin: [110, 70, 168, 115],
        },
        {
          pin: [91, 288, 191, 305],
        },
        {
          pin: [393, 402, 335, 355],
        },
        {
          pin: [642, 161, 500, 237],
        },
      ],
    },
    split: {
      image: '/images/services-guides/split.svg',
      kind: 'air',
      name: 'Монтаж кондиционера под ключ',
      markers: [
        {
          pin: [117, 56, 163, 122],
        },
        {
          pin: [570, 83, 502, 146],
        },
        {
          pin: [616, 192, 578, 249],
        },
        {
          pin: [442, 403, 485, 342],
        },
      ],
    },
    outlets: {
      image: '/images/services-guides/outlets.svg',
      kind: 'air',
      name: 'Монтаж кондиционера на готовую трассу',
      markers: [
        {
          pin: [157, 57, 154, 127],
        },
        {
          pin: [210, 257, 253, 189],
        },
        {
          pin: [383, 99, 382, 199],
        },
        {
          pin: [641, 235, 590, 281],
        },
      ],
    },
    groove: {
      image: '/images/services-guides/groove.svg',
      kind: 'wall',
      name: 'Штрабление стен под коммуникации',
      markers: [
        {
          pin: [104, 224, 165, 245],
        },
        {
          pin: [323, 52, 334, 114],
        },
        {
          pin: [616, 150, 500, 160],
        },
        {
          pin: [454, 400, 501, 296],
        },
      ],
    },
    pipes: {
      image: '/images/services-guides/pipes.svg',
      kind: 'air',
      name: 'Прокладка трассы кондиционера до отделки',
      markers: [
        {
          pin: [117, 62, 143, 127],
        },
        {
          pin: [369, 241, 386, 178],
        },
        {
          pin: [605, 118, 498, 173],
        },
        {
          pin: [609, 357, 541, 332],
        },
      ],
    },
    nvr: {
      image: '/images/services-guides/nvr.svg',
      kind: 'record',
      name: 'Настройка NVR для IP-камер',
      markers: [
        {
          pin: [86, 137, 202, 126],
        },
        {
          pin: [74, 350, 178, 355],
        },
        {
          pin: [353, 65, 363, 173],
        },
        {
          pin: [641, 163, 604, 245],
        },
      ],
    },
    dvr: {
      image: '/images/services-guides/dvr.svg',
      kind: 'record',
      name: 'Настройка видеорегистратора DVR для аналоговых камер',
      markers: [
        {
          pin: [611, 59, 565, 131],
        },
        {
          pin: [89, 285, 177, 260],
        },
        {
          pin: [403, 43, 407, 148],
        },
        {
          pin: [619, 398, 548, 358],
        },
      ],
    },
    studio: {
      image: '/images/services-guides/studio.svg',
      kind: 'electric',
      name: 'Электромонтаж в однокомнатной квартире или частном доме',
      markers: [
        {
          pin: [107, 49, 143, 126],
        },
        {
          pin: [264, 268, 217, 215],
        },
        {
          pin: [396, 226, 427, 159],
        },
        {
          pin: [589, 48, 554, 123],
        },
      ],
    },
    'two-rooms': {
      image: '/images/services-guides/two-rooms.svg',
      kind: 'electric',
      name: 'Электромонтаж в двухкомнатной квартире',
      markers: [
        {
          pin: [98, 201, 149, 158],
        },
        {
          pin: [362, 57, 351, 150],
        },
        {
          pin: [637, 173, 568, 126],
        },
        {
          pin: [544, 397, 528, 345],
        },
      ],
    },
    'three-rooms': {
      image: '/images/services-guides/three-rooms.svg',
      kind: 'electric',
      name: 'Электромонтаж в трёхкомнатной квартире',
      markers: [
        {
          pin: [108, 61, 163, 124],
        },
        {
          pin: [611, 59, 541, 137],
        },
        {
          pin: [96, 396, 158, 330],
        },
        {
          pin: [589, 401, 560, 339],
        },
      ],
    },
    'four-rooms': {
      image: '/images/services-guides/four-rooms.svg',
      kind: 'electric',
      name: 'Электромонтаж в четырёхкомнатной квартире',
      markers: [
        {
          pin: [118, 250, 184, 246],
        },
        {
          pin: [346, 47, 346, 107],
        },
        {
          pin: [629, 332, 573, 322],
        },
        {
          pin: [534, 249, 532, 195],
        },
      ],
    },
    panel: {
      image: '/images/services-guides/panel.svg',
      kind: 'electric',
      name: 'Сборка электрического щита',
      markers: [
        {
          pin: [96, 88, 209, 127],
        },
        {
          pin: [606, 136, 460, 160],
        },
        {
          pin: [87, 316, 222, 319],
        },
        {
          pin: [590, 363, 468, 294],
        },
      ],
    },
    test: {
      image: '/images/services-guides/test.svg',
      kind: 'cable',
      name: 'Поиск обрыва кабеля видеонаблюдения',
      markers: [
        {
          pin: [89, 61, 125, 155],
        },
        {
          pin: [373, 54, 376, 126],
        },
        {
          pin: [343, 401, 344, 334],
        },
        {
          pin: [609, 63, 552, 146],
        },
      ],
    },
    trench: {
      image: '/images/services-guides/trench.svg',
      kind: 'cable',
      name: 'Прокладка кабеля в земле',
      markers: [
        {
          pin: [76, 99, 111, 196],
        },
        {
          pin: [332, 81, 346, 175],
        },
        {
          pin: [277, 390, 276, 305],
        },
        {
          pin: [615, 312, 505, 282],
        },
      ],
    },
    span: {
      image: '/images/services-guides/span.svg',
      kind: 'cable',
      name: 'Прокладка кабеля по воздуху между зданиями',
      markers: [
        {
          pin: [199, 66, 251, 181],
        },
        {
          pin: [387, 53, 384, 145],
        },
        {
          pin: [403, 387, 387, 305],
        },
        {
          pin: [601, 95, 522, 207],
        },
      ],
    },
    conduit: {
      image: '/images/services-guides/conduit.svg',
      kind: 'cable',
      name: 'Прокладка кабеля в гофре',
      markers: [
        {
          pin: [79, 233, 139, 223],
        },
        {
          pin: [249, 70, 310, 136],
        },
        {
          pin: [460, 61, 455, 142],
        },
        {
          pin: [636, 256, 540, 291],
        },
      ],
    },
    utp: {
      image: '/images/services-guides/utp.svg',
      kind: 'cable',
      name: 'Прокладка сетевого кабеля UTP Cat.5e',
      markers: [
        {
          pin: [89, 57, 139, 106],
        },
        {
          pin: [626, 56, 567, 98],
        },
        {
          pin: [340, 199, 329, 139],
        },
        {
          pin: [546, 376, 427, 349],
        },
      ],
    },
    router: {
      image: '/images/services-guides/router.svg',
      kind: 'network',
      name: 'Установка и настройка 4G Wi-Fi-роутера',
      markers: [
        {
          pin: [91, 53, 133, 139],
        },
        {
          pin: [274, 392, 290, 327],
        },
        {
          pin: [385, 73, 369, 151],
        },
        {
          pin: [615, 87, 593, 182],
        },
      ],
    },
    hdd: {
      image: '/images/services-guides/hdd.svg',
      kind: 'drive',
      name: 'Замена жёсткого диска в видеорегистраторе',
      markers: [
        {
          pin: [93, 76, 132, 142],
        },
        {
          pin: [149, 389, 163, 277],
        },
        {
          pin: [413, 53, 477, 133],
        },
        {
          pin: [612, 391, 555, 305],
        },
      ],
    },
    poe: {
      image: '/images/services-guides/poe.svg',
      kind: 'rack',
      name: 'Подключение PoE-коммутатора для IP-камер',
      markers: [
        {
          pin: [121, 48, 143, 102],
        },
        {
          pin: [398, 189, 328, 224],
        },
        {
          pin: [104, 367, 200, 338],
        },
        {
          pin: [576, 355, 458, 338],
        },
      ],
    },
  }),
);
