import * as T from "three";
import type { DistrictKit } from "./DistrictKit";

// A flush, uninterrupted floor between the covered entrance and open bowl.
// Seating is cut around this aisle; the exit is entirely a camera movement.
export function buildStadiumWalk(d: DistrictKit) {
  const geo = new T.PlaneGeometry(5.2, 17.25);
  geo.rotateX(-Math.PI/2);
  geo.translate(0,.153,5.075);
  const aisle = new T.Mesh(geo,new T.MeshStandardMaterial({color:0x82788a,roughness:.81}));
  aisle.name = "continuous stadium entrance aisle";
  aisle.receiveShadow = true;
  d.root.add(aisle);
}
