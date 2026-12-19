// Presentation-only detail. The basic room supplies the pipework and simulation.
export function addPrescriptionDetail(T, root) {
  const detail = new T.Group();
  detail.name = 'Ward fittings, seals and practical illumination';
  root.add(detail);
  const mat = (color, roughness, metalness = 0, extras = {}) =>
    new T.MeshStandardMaterial({color, roughness, metalness, ...extras});
  const steel = mat('#9daaa2', .28, .86);
  const brightSteel = mat('#c8d2bc', .19, .79);
  const weakSteel = mat('#4d665a', .49, .64);
  const anodized = mat('#2c423a', .39, .66);
  const bronze = mat('#a78456', .28, .81);
  const darkBronze = mat('#554932', .48, .78);
  const seal = mat('#182823', .79);
  const warmLED = mat('#f9d4a2', .36, .13, {emissive:'#ffca87',emissiveIntensity:1.62});
  const status = mat('#a4dbc2', .35, .15, {emissive:'#70bc9a',emissiveIntensity:.92});
  const viewingGlass = new T.MeshPhysicalMaterial({
    color:'#adcbad', roughness:.12, metalness:.03, clearcoat:1,
    clearcoatRoughness:.11, transparent:true, opacity:.19, depthWrite:false,
  });
  const laminatedEdge = mat('#4f826b', .21, .18);
  const jacket = mat('#6b9a76', .23, .18, {transparent:true,opacity:.48,depthWrite:false});
  const almostClear = mat('#c5ead0', .17, .04, {transparent:true,opacity:.08,depthWrite:false});
  const position = point => new T.Vector3(...point);
  const xAxis = new T.Vector3(1,0,0);
  const yAxis = new T.Vector3(0,1,0);
  const zAxis = new T.Vector3(0,0,1);
  const boxGeometry = new T.BoxGeometry();
  function mesh(geometry, material, x, y, z) {
    const item = new T.Mesh(geometry, material);
    item.position.set(x,y,z);
    item.receiveShadow = true;
    detail.add(item);
    return item;
  }
  function box(x,y,z,w,h,d,material) {
    const item = mesh(boxGeometry,material,x,y,z);
    item.scale.set(w,h,d);
    return item;
  }
  function cylinder(at, direction, radius, length, material, facets=16, endRadius=radius) {
    const item=mesh(new T.CylinderGeometry(radius,endRadius,length,facets),material,at.x,at.y,at.z);
    item.quaternion.setFromUnitVectors(yAxis,direction);
    return item;
  }
  function ring(x,y,z,radius,size,material) {
    const item=mesh(new T.TorusGeometry(radius,size,7,64),material,x,y,z);
    item.rotation.x=Math.PI/2;
    return item;
  }
  function fixingCircle(x,y,z,num,radius) {
    const item=new T.InstancedMesh(new T.CylinderGeometry(.019,.017,.019,6),brightSteel,num);
    const bolt=new T.Object3D();
    for(let i=0;i<num;i++) {
      const angle=i*Math.PI*2/num;
      bolt.position.set(x+Math.cos(angle)*radius,y,z+Math.sin(angle)*radius);
      bolt.rotation.y=angle*.23;
      bolt.updateMatrix();
      item.setMatrixAt(i,bolt.matrix);
    }
    item.instanceMatrix.needsUpdate=true;
    detail.add(item);
  }
  function collar(at, direction, scale, sleeve) {
    const part=(distance,radius,length,material,facets=18,endRadius=radius) =>
      cylinder(at.clone().addScaledVector(direction,distance*scale),direction,radius*scale,
        length*scale,material,facets,endRadius*scale);
    part(.008,.019,.020,seal);
    part(.025,.0205,.020,bronze,6);
    part(.042,.015,.017,steel);
    part(.058,.015,.019,sleeve,22,.0101);
    for(const distance of [.0375,.043,.0485]) part(distance,.016,.0028,brightSteel);
    part(.064,.0095,.0035,seal);
  }

  // Read the exact centers from the original TubeGeometry rather than drawing
  // an approximation over the patient or introducing disconnected fittings.
  const feeds=[];
  root.traverse(item=>{
    if(item.isMesh&&item.name.startsWith('Suit ')&&item.geometry.parameters?.path) feeds.push(item);
  });
  for(const [index, hose] of feeds.entries()) {
    const path=hose.geometry.parameters.path;
    const p=path.getPointAt(0);
    const direction=path.getTangentAt(0).normalize();
    collar(p,direction,.71,index===0 ? jacket : darkBronze);
    const inlet=path.getPointAt(1);
    const intoHose=path.getTangentAt(1).negate().normalize();
    for(const distance of [.005,.013,.022]) {
      cylinder(inlet.clone().addScaledVector(intoHose,distance),intoHose,.018,.0045,steel);
    }
  }
  for(const z of [-.243,.032]) {
    const at=position([1.237,1.119,z]);
    cylinder(at,xAxis,.023,.026,steel,8);
    for(const displacement of [.010,.018,.026]) {
      cylinder(at.clone().addScaledVector(xAxis,displacement),xAxis,.021,.004,brightSteel);
    }
  }
  box(1.057,1.197,-.111,.244,.009,.456,anodized);
  const lenses=[];
  for(const z of [-.243,.032]) {
    for(const x of [.958,1.155]) cylinder(position([x,1.203,z]),yAxis,.013,.009,brightSteel,6);
    box(1.135,1.204,z+.039,.078,.012,.030,seal);
    lenses.push(box(1.136,1.212,z+.039,.060,.005,.009,status.clone()));
  }

  // Vessel wall seals, fastened ring plates, and actual glazed liquid surfaces.
  for(const [cx,cz] of [[4.68,-2.46],[6.81,-2.58]]) {
    const candidates=root.children.filter(o=>o.isMesh&&
      Math.abs(o.position.x-cx)<.006&&Math.abs(o.position.z-cz)<.006);
    const glass=candidates.find(o=>o.geometry.parameters?.radiusTop===.6&&o.geometry.parameters?.openEnded);
    if(glass) glass.material=viewingGlass;
    for(const [y,radius,width,material] of [
      [.666,.608,.014,seal],[.687,.611,.011,bronze],
      [2.061,.611,.011,seal],[2.082,.618,.008,bronze],
      [2.161,.652,.009,brightSteel],[2.183,.648,.006,anodized],
      [1.749,.550,.004,jacket]
    ]) ring(cx,y,cz,radius,width,material);
    fixingCircle(cx,2.198,cz,16,.635);
    fixingCircle(cx,.665,cz,12,.627);
    // Subtle reflecting strips follow the curvature of the real glass, never
    // floating beyond its side wall or occluding the coil.
    const highlight=new T.CylinderGeometry(.602,.602,1.34,3,1,true,.46,.055);
    mesh(highlight,almostClear,cx,1.345,cz);
    mesh(new T.CylinderGeometry(.602,.602,1.34,5,1,true,.57,.112),almostClear,cx,1.345,cz);
    const at=position([cx+.266,2.247,cz+.183]);
    cylinder(at,yAxis,.050,.029,bronze,6);
    cylinder(at.clone().addScaledVector(yAxis,.032),yAxis,.045,.025,brightSteel);
    for(const dy of [.025,.031,.039]) cylinder(at.clone().addScaledVector(yAxis,dy),yAxis,.047,.0039,steel);
    const gauge=mesh(new T.TorusGeometry(.085,.0087,7,28),darkBronze,cx+.618,1.91,cz+.426);
    gauge.name='Protective gauge bezel';
    for(let tick=0;tick<11;tick++) {
      const theta=-2.3+tick*.46;
      const item=box(cx+.618+.064*Math.sin(theta),1.91+.064*Math.cos(theta),cz+.423,
        .0036,tick%5===0?.014:.008,.0028,anodized);
      item.rotation.z=-theta;
    }
    // These low fixtures read as real grazing light on the glass rim.
    const ribZ=-2.08;
    box(cx,2.624,ribZ,1.01,.051,.093,anodized);
    box(cx,2.592,ribZ,.886,.014,.066,warmLED);
    for(const offset of [-.44,.44]) {
      box(cx+offset,2.742,ribZ,.043,.227,.040,weakSteel);
    }
    const reflected=new T.PointLight('#ffcf94',1.65,2.75,2.0);
    reflected.position.set(cx,2.568,ribZ+.017);
    detail.add(reflected);
  }

  // Laminated window edges, black seats and tiny retaining bolts attach to
  // the existing aluminum mullions rather than adding a second glazing plane.
  for(let frame=0;frame<=6;frame++) {
    const z=-4.42+frame*1.46;
    for(const side of [-1,1]) box(8.026,1.672,z+side*.048,.029,2.60,.014,seal);
    for(const y of [.285,2.214,2.903]) {
      box(7.980,y,z,.014,.079,.108,weakSteel);
      cylinder(position([7.968,y,z]),xAxis,.013,.013,steel,6);
    }
    if(frame<6) {
      box(8.029,.341,z+.73,.016,.014,1.35,laminatedEdge);
      box(8.029,2.938,z+.73,.016,.014,1.35,laminatedEdge);
    }
  }

  // The cart's exposed ferrules meet the actual modeled backup paths.
  for(const [i,dz] of [[0,-.17],[1,.026]]) {
    const at=position([1.616,.765+i*.121,1.58+dz]);
    cylinder(at,xAxis,.035,.025,bronze,6);
    cylinder(at.clone().addScaledVector(xAxis,-.018),xAxis,.027,.012,steel);
    for(const delta of [.007,.013,.022]) {
      cylinder(at.clone().addScaledVector(xAxis,-delta),xAxis,.028,.003,brightSteel);
    }
  }
  for(const x of [1.801,2.420]) {
    for(const y of [.684,.825]) cylinder(position([x,y,1.967]),zAxis,.009,.008,weakSteel,6);
  }
  for(const x of [2.46,2.70,3.13,3.61]) {
    box(x,.048,-1.281,.076,.022,.338,weakSteel);
    for(const z of [-1.418,-1.145]) cylinder(position([x,.066,z]),yAxis,.011,.012,brightSteel,6);
  }

  return {
    update({phase}={}) {
      const relay=lenses[1]?.material;
      if(!relay) return;
      relay.color.set(phase==='clinic'?'#e6b47d':'#a4dbc2');
      relay.emissive.set(phase==='clinic'?'#dc8553':'#70bc9a');
      relay.emissiveIntensity=phase==='switching'?.26:.92;
    },
  };
}
