const baseWidth = 1100;
const baseHeight = 660;
const spreadWidth = .586;
const spreadDepth = .353;
const paperTop = .024;

export function roomNotebook(T) {
  const book = new T.Group();
  book.name = 'Lin’s diary on the desk';
  book.position.set(-.383, .8345, -1.300);
  book.rotation.y = -.052;

  const cloth = new T.MeshStandardMaterial({color: 0x33463c, roughness: .94});
  const paper = new T.MeshStandardMaterial({color: 0xe7d9b6, roughness: 1});
  const edge = new T.MeshStandardMaterial({color: 0xc7b48c, roughness: .96});
  const ribbon = new T.MeshStandardMaterial({color: 0x8d553a, roughness: 1});
  const coverWidth = spreadWidth + .018;
  const coverDepth = spreadDepth + .016;

  function piece(width, height, depth, x, y, z, finish) {
    const mesh = new T.Mesh(new T.BoxGeometry(width, height, depth), finish);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    book.add(mesh);
  }

  piece(coverWidth, .006, coverDepth, 0, .003, 0, cloth);
  piece(.024, .012, coverDepth, 0, .008, 0, cloth);
  for (const side of [-1, 1]) {
    const leafWidth = spreadWidth / 2 - .003;
    const x = side * (spreadWidth / 4 + .002);
    piece(leafWidth, .018, spreadDepth, x, .014, 0, paper);
    for (const y of [.007, .011, .015, .019]) {
      piece(leafWidth + .0006, .00036, spreadDepth + .00035, x, y, 0, edge);
    }
  }
  piece(.011, .0015, .048, .012, .001, spreadDepth / 2 + .019, ribbon);
  return book;
}

// Homography from a rectangular reading layer to the four projected page corners.
// Content stays in HTML so the diary font and original text retain their resolution.
export function projectDiary(T, book, camera, view, width, height) {
  const toScreen = ([x, z]) => {
    const point = book.localToWorld(new T.Vector3(x, paperTop, z)).project(camera);
    return [(point.x + 1) * .5 * width, (1 - point.y) * .5 * height];
  };
  const w = spreadWidth / 2;
  const d = spreadDepth / 2;
  const [[x0,y0], [x1,y1], [x2,y2], [x3,y3]] =
    [[-w,-d], [w,-d], [w,d], [-w,d]].map(toScreen);
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3;
  const dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const determinant = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(determinant) < .0001) return;
  const g = (dx3 * dy2 - dx2 * dy3) / determinant;
  const h = (dx1 * dy3 - dx3 * dy1) / determinant;
  const matrix = [
    (x1 - x0 + g*x1) / baseWidth, (y1 - y0 + g*y1) / baseWidth, 0, g / baseWidth,
    (x3 - x0 + h*x3) / baseHeight, (y3 - y0 + h*y3) / baseHeight, 0, h / baseHeight,
    0, 0, 1, 0, x0, y0, 0, 1
  ];
  view.style.setProperty('--desk-projection', `matrix3d(${matrix.join(',')})`);
}
