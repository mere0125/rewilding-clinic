// Dimensions are in metres. The bed deck is the common datum for the body,
// bedding and fittings, so fitting the pieces does not depend on the camera.
export function buildPatient(T, { root, bedX, mattressTop, materials, M, mesh, sphere, pipe, rod, texture, seeded }) {
  const lin = new T.Group();
  lin.name = 'Lin resting on the clinic bed';
  root.add(lin);
  const skinGrain = texture(224, 256, (ctx, width, height) => {
    const random = seeded(9734);
    ctx.fillStyle = '#d9b69a';
    ctx.fillRect(0, 0, width, height);
    for (let i = 0; i < 7500; i++) {
      const alpha = random() * .095;
      ctx.fillStyle = i % 3 ? `rgba(112,75,69,${alpha})` : `rgba(245,225,205,${alpha})`;
      const size = .18 + random() * 1.18;
      ctx.fillRect(random() * width, random() * height, size, size * 1.16);
    }
  });
  const skin = M(skinGrain ? '#ebd0c2' : '#ba9483', { roughness: .79, map: skinGrain, side: T.DoubleSide });
  const lip = M('#9c756e', { roughness: .89 });
  const earShadow = M('#a37a71', { roughness: .86 });
  const eyelid = M('#8b665c', { roughness: .93 });
  const nail = M('#b8907b', { roughness: .53 });
  const hairLoom=texture(448,320,(ctx,w,h)=>{
    const grain=seeded(33442);
    ctx.fillStyle='#221b17';
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<1120;i++){
      const x=grain()*w;
      const bend=(grain()-.33)*15, color=30+grain()*27;
      ctx.strokeStyle=`rgba(${Math.floor(color*1.16)},${Math.floor(color*.89)},${Math.floor(color*.74)},${.19+grain()*.54})`;
      ctx.lineWidth=.30+grain()*.75;
      ctx.beginPath();
      ctx.moveTo(x-8,h+2);
      ctx.bezierCurveTo(x+1,h*.72,x+bend,h*.36,x+bend*1.7,-4);
      ctx.stroke();
    }
  });
  const hairCap=M(hairLoom?'#ded5ce':'#2a211c',{map:hairLoom,roughness:.90});
  const hairColors = ['#27201d', '#342925', '#483930', '#312521'].map(color => M(color, { roughness: .9 }));
  const suitWeave = texture(288, 288, (ctx, width, height) => {
    const random = seeded(25193);
    ctx.fillStyle = '#e2e8eb';
    ctx.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 3) {
      for (let x = 0; x < width; x += 3) {
        const shift = (x + y) % 6 === 0;
        ctx.fillStyle = shift ? `rgba(255,255,255,${.20 + random() * .34})` : `rgba(91,112,125,${.12 + random() * .17})`;
        ctx.fillRect(x, y, shift ? 2.5 : 1.6, 1.4);
      }
    }
  }, [4, 5]);
  const fabric = new T.MeshPhysicalMaterial({color:'#a8b8c2', roughness:.34, metalness:.34, map:suitWeave,
    bumpMap:suitWeave, bumpScale:.00074, sheen:.87, sheenColor:'#e5f1f4', sheenRoughness:.71, clearcoat:.39,
    clearcoatRoughness:.37, side:T.DoubleSide});
  const edgeThread = M('#78959e',{roughness:.52,metalness:.23});
  const silverRail = M('#adbfca',{roughness:.44,metalness:.31});
  const gasket = M('#445b5e',{roughness:.59,metalness:.13});
  const quilt = materials.sheet.clone();
  quilt.side = T.DoubleSide;

  function skinSurface(sample, rows, rings, material, parent, reverse = false) {
    const positions = [], indices = [], uv = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= rings; i++) {
        positions.push(...sample(j / rows, i / rings));
        uv.push(i / rings, j / rows);
        const last = j * (rings + 1) + i;
        if (!j || !i) continue;
        const previous = last - rings - 1;
        indices.push(...(reverse ? [last, previous, last - 1, last - 1, previous, previous - 1] : [last, last - 1, previous, last - 1, previous - 1, previous]));
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    g.computeVertexNormals();
    return mesh(g, material, 0, 0, 0, parent);
  }

  function makeLoft(sections) {
    return function sample(z, angle, thickness = 0) {
      let index = sections.findIndex(row => row[0] >= z) - 1;
      if (index < 0) index = z <= sections[0][0] ? 0 : sections.length - 2;
      const a = sections[index], b = sections[index + 1];
      const before = sections[index - 1] || a;
      const after = sections[index + 2] || b;
      const span = b[0] - a[0];
      const t = T.MathUtils.clamp((z - a[0]) / span, 0, 1);
      const t2 = t * t, t3 = t2 * t;
      const mix = axis => {
        const first = (b[axis] - before[axis]) / (b[0] - before[0]) * span;
        const second = (after[axis] - a[axis]) / (after[0] - a[0]) * span;
        return (2*t3 - 3*t2 + 1)*a[axis] + (t3 - 2*t2 + t)*first + (-2*t3 + 3*t2)*b[axis] + (t3 - t2)*second;
      };
      return [mix(1) + Math.cos(angle) * (Math.max(.001, mix(3)) + thickness),
        mix(2) + Math.sin(angle) * (Math.max(.001, mix(4)) + thickness), z];
    };
  }

  function limb(points, widths, material, parent = lin, rows = 22, rings = 14) {
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    return skinSurface((t, u) => {
      const center = curve.getPoint(t);
      const along = curve.getTangent(t).normalize();
      const across = new T.Vector3(0, 1, 0).cross(along).normalize();
      const up = along.clone().cross(across).normalize();
      const progress = t * (widths.length - 1);
      const i = Math.min(Math.floor(progress), widths.length - 2), f = progress - i;
      const rx = T.MathUtils.lerp(widths[i][0], widths[i + 1][0], f);
      const ry = T.MathUtils.lerp(widths[i][1], widths[i + 1][1], f);
      const angle = u * Math.PI * 2;
      return center.addScaledVector(across, rx * Math.cos(angle)).addScaledVector(up, ry * Math.sin(angle)).toArray();
    }, rows, rings, material, parent);
  }

  const gauss = (distance, width) => Math.exp(-((distance / width) ** 2));
  const faceProfile = makeLoft([
    [-.134, 0,-.016,.004,.010],[-.122,0,-.018,.046,.052],[-.094,0,-.009,.071,.077],[-.050,0,-.001,.081,.084],
    [-.008,0,.001,.081,.08],[.029,0,-.003,.077,.076],[.058,0,-.008,.074,.073],[.088,0,-.020,.056,.066],
    [.115,0,-.026,.039,.047],[.127,0,-.028,.005,.012],
  ]);
  function facePoint(z, angle, thickness = 0) {
    const p = faceProfile(z, angle, thickness);
    const front = Math.max(0, Math.sin(angle)) ** 2;
    const noseBridge = .017 * gauss(p[0]-.001, .016) * gauss(z - .024, .036);
    const noseTip = .019 * gauss(p[0], .015) * gauss(z - .048, .013);
    const cheeks = .0075 * gauss(Math.abs(p[0]) - .045, .025) * gauss(z - .047, .033);
    const sockets = -.005 * gauss(Math.abs(p[0]) - .035, .020) * gauss(z - .007, .018);
    const mouth = .0042 * gauss(p[0], .034) * gauss(z - .080, .014);
    p[1] += front * (noseBridge + noseTip + cheeks + sockets + mouth);
    return p;
  }

  const head = new T.Group();
  head.name = 'Supported head turned gently to the right';
  head.position.set(bedX - .013, mattressTop + .109, -.448);
  head.rotation.set(.065, -.085, -.21);
  lin.add(head);
  const faceMaterial=skin.clone();
  faceMaterial.vertexColors=true;
  const face=skinSurface((t,u) => facePoint(-.134 + t * .261, u * 2 * Math.PI), 82, 80, faceMaterial, head);
  const faceVertices=face.geometry.getAttribute('position');
  const tones=new Float32Array(faceVertices.count*3);
  for(let i=0;i<faceVertices.count;i++){
    const x=faceVertices.getX(i), y=faceVertices.getY(i), z=faceVertices.getZ(i);
    const forward=T.MathUtils.smoothstep(y,.012,.064);
    const warmth=gauss(Math.abs(x)-.048,.026)*gauss(z-.046,.025)*forward;
    const crease=gauss(Math.abs(x)-.034,.023)*gauss(z-.010,.011)*forward;
    const lowerLip=gauss(x,.024)*gauss(z-.090,.007)*forward;
    const temple=gauss(Math.abs(x)-.060,.019)*gauss(z+.013,.048)*forward;
    const nostril=gauss(Math.abs(x)-.011,.005)*gauss(z-.056,.0045)*forward;
    const base=1-.054*crease-.12*nostril-.022*temple;
    tones.set([base,base-.081*warmth-.09*lowerLip,base-.062*warmth-.053*lowerLip],i*3);
  }
  face.geometry.setAttribute('color',new T.BufferAttribute(tones,3));
  const gaussHairLine = angle => {
    const front = Math.max(0, Math.sin(angle));
    return .066 - .124 * front ** 2 + .006 * Math.sin(angle * 5) - .003 * Math.sin(angle * 13);
  };
  function hairPoint(t, a, lift = 0) {
    const z = -.133 + t * (gaussHairLine(a) + .133);
    return facePoint(z, a, .003 + .010 * Math.sin(Math.PI * t * .83) + lift);
  }
  skinSurface((t, u) => hairPoint(t, u * Math.PI * 2), 44, 64, hairCap, head);
  for (let i = 0; i < 76; i++) {
    const angle = (i+i%5*.18) / 76 * 2 * Math.PI;
    const start = .30 + .32 * Math.sin(i * 1.9) ** 2;
    const finish = .94 + .038 * Math.sin(i * 2.2);
    const points = Array.from({ length: 6 }, (_, k) => {
      const t = start + k / 5 * (finish - start);
      return hairPoint(t, angle + .18 * Math.sin(t * 2.6), .0007);
    });
    pipe(points, .00027 + .00009 * (i % 3), hairColors[i % hairColors.length], head, false);
  }
  for (const side of [-1, 1]) {
    sphere(side * .076, -.017, .029, .010, .019, .023, skin, head).rotation.y=side*.18;
    sphere(side * .082, -.009, .034, .004, .008, .011, earShadow, head);
    const eye = Array.from({ length: 10 }, (_, i) => {
      const t=i/9;
      const a = Math.PI/2 + side * (.217 + t*.32);
      return facePoint(.011 + (.0044+side*.0007) * Math.sin(t*Math.PI) - .001*t, a, .0011);
    });
    pipe(eye, .00057, eyelid, head, false);
    for(let i=0;i<15;i++){
      const t=i/14;
      const a=Math.PI/2+side*(.181+t*.366);
      const z=-.009-.006*Math.sin(t*Math.PI)+.001*Math.sin(i*2.6);
      pipe([facePoint(z,a,.001),facePoint(z-.0021,a+side*.020,.0012),
        facePoint(z-.0036*(1-t),a+side*.031,.001)],.00019,hairColors[(i+2)%4],head,false);
    }
  }
  pipe(Array.from({ length: 11 }, (_, i) => facePoint(.084 + .0013 * Math.sin(i * Math.PI / 5), 1.215 + i * .067, .0009)), .00055, lip, head, false);
  limb([[bedX, mattressTop+.067,-.381],[bedX+.004,mattressTop+.055,-.307],[bedX+.01,mattressTop+.058,-.224]],
    [[.056,.055],[.055,.046],[.079,.048]], skin);

  const torsoRows = [
    [-.291,.005,.038,.067,.042],[-.264,.003,.055,.124,.055],[-.220,0,.074,.197,.073],[-.139,.006,.086,.178,.083],
    [-.038,.010,.079,.157,.078],[.112,.014,.066,.134,.065],[.223,.017,.061,.154,.060],[.348,.016,.056,.174,.055],
    [.398,.017,.054,.154,.052],[.432,.018,.047,.058,.042],
  ].map(([z, x, y, width, thickness]) => [z, bedX + x, mattressTop + y, width, thickness]);
  const garmentProfile = makeLoft(torsoRows);
  function garmentPoint(z, angle, lift = 0) {
    const wave = Math.sin(z * 91 + 5 * angle) * .00068 + Math.sin(z * 38 - 10 * angle) * .00047;
    const point = garmentProfile(z, angle, lift + wave);
    point[1] = Math.max(mattressTop - .0009, point[1]);
    return point;
  }
  const scoop = angle => -.291 + .071 * Math.max(0, Math.sin(angle)) ** 4;
  skinSurface((t,u) => garmentProfile(-.288 + t*.123,u*2*Math.PI,-.0030), 24, 44, skin, lin);
  const knit = skinSurface((t,u) => {
    const angle = u*2*Math.PI;
    return garmentPoint(T.MathUtils.lerp(scoop(angle),.432,t),angle);
  }, 70, 56, fabric, lin);
  knit.name='Silver second-skin cooling garment';
  for (const [trim, radius, offset] of [[edgeThread,.0025,0],[silverRail,.0012,.006]]) {
    const outline = Array.from({length:45},(_,i) => {
      const angle = i/44*Math.PI*2;
      return garmentPoint(scoop(angle)+offset,angle,.0017);
    });
    pipe(outline,radius,trim,lin,false);
  }

  for (const side of [-1, 1]) {
    const elbowCenter = bedX + side * (side > 0 ? .263 : .291);
    const wristCenter = bedX + side * (side > 0 ? .210 : .277);
    const upperArmEnd = [elbowCenter, mattressTop + .052, -.005];
    const cap = [bedX+side*.226,mattressTop+.067,-.151];
    limb([[bedX+side*.159, mattressTop+.077,-.210],[bedX+side*.221,mattressTop+.067,-.155],
      cap], [[.052,.056],[.054,.052],[.053,.050]], fabric);
    limb([[cap[0]-side*.011,cap[1]+.002,cap[2]-.015],cap,[cap[0]+side*.003,cap[1]-.001,cap[2]+.004]],
      [[.053,.052],[.054,.051],[.053,.050]], edgeThread);
    limb([cap,[bedX+side*.247,mattressTop+.055,-.073],upperArmEnd],
      [[.052,.049],[.049,.045],[.042,.034]],skin);
    limb([upperArmEnd,[elbowCenter+side*.014,mattressTop+.043,.059],
      [elbowCenter-side*.006,mattressTop+.037,.140],[wristCenter,mattressTop+.026,.231]],
    [[.042,.033],[.046,.035],[.036,.028],[.026,.020]],skin);
    limb([[wristCenter,mattressTop+.025,.220],[wristCenter-side*.006,mattressTop+.023,.258],[wristCenter-side*.013,mattressTop+.022,.295]],
      [[.026,.020],[.036,.020],[.030,.018]],skin);
    for (let i = 0; i < 4; i++) {
      const x = wristCenter - side * .012 + (i - 1.5) * .0158;
      const reach = [.033,.045,.045,.036][i];
      limb([[x,mattressTop+.023,.289],[x+side*.003,mattressTop+.021,.307],
        [x+side*.006,mattressTop+.013,.298+reach],[x+side*.007,mattressTop+.011,.305+reach]],
      [[.010,.011],[.0084,.010],[.0068,.007],[.0022,.0022]], skin, lin, 12, 10);
      sphere(x + side*.006, mattressTop + .0195, .298 + reach, .0052, .0019, .0085, nail, lin);
    }
    limb([[wristCenter-side*.023,mattressTop+.027,.241],[wristCenter-side*.048,mattressTop+.022,.270],
      [wristCenter-side*.045,mattressTop+.017,.306],[wristCenter-side*.044,mattressTop+.016,.312]],
    [[.015,.016],[.011,.011],[.007,.008],[.002,.002]], skin, lin, 14, 12);
    const seamAngle = side > 0 ? .36 : Math.PI-.36;
    pipe(Array.from({length:24}, (_,i) => garmentPoint(-.257+i/23*.557,seamAngle,.0019)),.0014,edgeThread,lin,false);
    // The shoulder channels are bonded to the garment on either side of the scoop.
    for (let lane=0; lane<4; lane++) {
      const channel = Array.from({length:15},(_,i) => {
        const t=i/14;
        const near=.33+.87*t;
        const angle=side>0 ? near : Math.PI-near;
        return garmentPoint(-.220+.014*lane+.022*t+.018*Math.sin(Math.PI*t),angle,.0024);
      });
      pipe(channel,.0015,silverRail,lin,false);
    }
  }

  const ports = [];
  for (const [z, angle, color] of [[-.183,.72,materials.tubeShoulder],[.060,.70,materials.tubeBack]]) {
    const foot = garmentPoint(z, angle, .005);
    const center = new T.Vector3(...foot);
    const normal = new T.Vector3(.60,.80,0).normalize();
    const end = center.clone().addScaledVector(normal,.023);
    const flange = mesh(new T.CylinderGeometry(.021,.027,.010,30), gasket, ...center.toArray(), lin);
    flange.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal);
    rod(center.toArray(),end.toArray(),.0135,materials.alloy,lin);
    for (const g of [.007,.011,.015]) {
      rod(center.clone().addScaledVector(normal,g).toArray(),center.clone().addScaledVector(normal,g+.0018).toArray(),.015,edgeThread,lin);
    }
    rod(end.clone().addScaledVector(normal,-.004).toArray(),end.clone().addScaledVector(normal,.008).toArray(),.011,color,lin);
    ports.push(end.clone().addScaledVector(normal,.008).toArray());
  }

  // A quilt field drapes over two covered legs and meets the bed at its edges.
  // Wrinkles decay near the fabric seam. The blanket side and hem use the
  // same samples, so no stitching can float independently in space.
  const startZ=.295, blanketEndZ=1.38, left = bedX-.648, right = bedX+.646;
  function coverPoint(t, u) {
    const z = T.MathUtils.lerp(startZ,blanketEndZ,t);
    const x = T.MathUtils.lerp(left,right,u);
    const center = x-bedX-.013;
    const hip = .117 * gauss(z-.353,.163) * gauss(center,.244);
    const knee = .092 * gauss(z-.659,.233);
    const calf = .048 * gauss(z-.877,.150);
    const toes = .123 * gauss(z-1.074,.120);
    const spread = .091 + t*.038;
    const legs=(gauss(center+spread,.129)+gauss(center-spread,.131));
    const folds = .007 * Math.sin(24 * u + 17 * t) * Math.sin(t*Math.PI) * Math.sin(u*Math.PI)
      + .0028 * Math.sin(t*55 + u*8) * Math.sin(u*Math.PI);
    const overhang = .045 * T.MathUtils.smoothstep(Math.abs(center),.540,.638);
    return [x+.002*Math.sin(t*13+u*18),mattressTop+.012+hip+(knee+calf+toes)*legs*.86+folds-overhang,z+.007*Math.sin(u*10)*gauss(Math.min(t,1-t),.113)];
  }
  skinSurface(coverPoint, 68, 84, quilt, lin, true);
  const hem = M('#9d9a83', { roughness: .99 });
  const edge = (t,u) => { const p=coverPoint(t,u);p[1]+=.0007;return p; };
  for (const side of [0,1]) {
    pipe(Array.from({length:26},(_,i) => edge(i/25,side)),.0024,hem,lin,false);
    pipe(Array.from({length:26},(_,i) => edge(side,i/25)),.0024,hem,lin,false);
  }
  return { lin, ports };
}
