export type Point = [x: number, y: number]

export interface Paper {
  photo: { w: number; h: number }
  /** The page that turns. Its first and last point are at the spine. */
  page: Point[]
  /** The page it lands on, or else some empty paper to make its other side from. */
  back: Point[]
  lands: boolean
  /** Where the cover ends at the left, if you can see that a page with nowhere to land goes behind the book. */
  cover?: number
  /** Her paw holds the book, so it stays in front of the page. */
  paw?: {
    outline: Point[]
    /** The paw together with its shadow on the page. */
    withShadow: Point[]
    /** How far below it the paper is empty. */
    emptyBelow: number
  }
}

// Where the paper is on each photo, in its pixels.
export const wide: Paper = {
  photo: { w: 2688, h: 1520 },
  page: [
    [1458, 267], [1467, 262], [1482, 257], [1530, 254], [2400, 253], [2424, 259], [2434, 275], [2437, 400],
    [2440, 800], [2444, 1180], [2444, 1262], [2434, 1284], [2412, 1295], [1950, 1297], [1480, 1297], [1459, 1295],
  ],
  back: [
    [1457, 267], [1450, 260], [1427, 253], [1340, 252], [1300, 255], [1273, 258], [1262, 265], [1253, 285],
    [1243, 385], [1236, 800], [1232, 1160], [1230, 1253], [1233, 1286], [1241, 1297], [1353, 1297], [1457, 1295],
  ],
  lands: true,
}

export const tall: Paper = {
  photo: { w: 1520, h: 2688 },
  page: [
    [127, 1000], [131, 955], [141, 933], [190, 923], [260, 919], [760, 917], [1290, 921], [1335, 926],
    [1350, 940], [1356, 980], [1357, 1500], [1357, 2420], [1352, 2458], [1336, 2478], [1200, 2481], [760, 2481],
    [170, 2481], [142, 2474], [129, 2445], [126, 1700],
  ],
  // the empty paper at the right of the boxes
  back: [[1262, 935], [1340, 935], [1340, 2470], [1262, 2470]],
  lands: false,
  // with the bangle
  paw: {
    outline: [
      [996, 890], [992, 870], [992, 845], [1000, 817], [1017, 795], [1042, 775], [1070, 762], [1095, 756],
      [1130, 758], [1155, 770], [1175, 787], [1190, 807], [1197, 832], [1195, 860], [1187, 880], [1180, 892],
      [1177, 910], [1176, 922], [1172, 935], [1167, 950], [1160, 960], [1155, 970], [1145, 975], [1138, 982],
      [1135, 990], [1122, 996], [1107, 1000], [1096, 997], [1085, 1004], [1070, 1001], [1060, 997], [1045, 990],
      [1037, 980], [1027, 972], [1019, 960], [1012, 940], [1008, 920], [1003, 908],
    ],
    withShadow: [
      [975, 745], [1235, 745], [1215, 905], [1202, 950], [1193, 985], [1178, 1001], [1160, 1004], [1148, 1001],
      [1136, 1004], [1124, 1012], [1112, 1015], [1098, 1024], [1085, 1030], [1060, 1029], [1035, 1017], [1013, 997],
      [998, 970], [988, 940], [980, 905],
    ],
    // that's inside the Name box
    emptyBelow: 290,
  },
}

// The tall photo with more wall at both sides.
const SIDE = 584
const aside = (points: Point[]) => points.map(([x, y]): Point => [x + SIDE, y])

export const square: Paper = {
  ...tall,
  photo: { w: SIDE + tall.photo.w + SIDE, h: tall.photo.h },
  page: aside(tall.page),
  back: aside(tall.back),
  cover: SIDE + 97,
  paw: tall.paw && { ...tall.paw, outline: aside(tall.paw.outline), withShadow: aside(tall.paw.withShadow) },
}
