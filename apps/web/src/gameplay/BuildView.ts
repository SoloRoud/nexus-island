import * as THREE from "three";
import type {BuildPieceSnapshot} from "../network/MultiplayerClient";
export class BuildView{
 private readonly pieces=new Map<string,THREE.Group>();
 constructor(private readonly scene:THREE.Scene){}
 setPieces(snapshots:BuildPieceSnapshot[]):void{
  const seen=new Set<string>();
  for(const p of snapshots){
   seen.add(p.id);if(this.pieces.has(p.id))continue;
   const g=new THREE.Group();g.position.set(p.x,p.y,p.z);g.rotation.y=p.yaw;
   const m=new THREE.MeshStandardMaterial({color:p.type==="wall"?0x8b6846:p.type==="floor"?0xb08a5e:0x9a754f,roughness:0.82,metalness:0.08});
   const geo=p.type==="wall"?new THREE.BoxGeometry(3,3,0.18):p.type==="floor"?new THREE.BoxGeometry(3,0.18,3):new THREE.BoxGeometry(3,0.22,4);
   const mesh=new THREE.Mesh(geo,m);mesh.castShadow=true;mesh.receiveShadow=true;if(p.type==="ramp")mesh.rotation.x=-0.42;g.add(mesh);
   const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo),new THREE.LineBasicMaterial({color:0x35271c,transparent:true,opacity:0.55}));if(p.type==="ramp")edges.rotation.x=-0.42;g.add(edges);
   this.scene.add(g);this.pieces.set(p.id,g);
  }
  for(const id of this.pieces.keys())if(!seen.has(id))this.remove(id);
 }
 dispose():void{for(const id of this.pieces.keys())this.remove(id);}
 private remove(id:string):void{
  const g=this.pieces.get(id);if(!g)return;this.scene.remove(g);
  g.traverse(o=>{if(!(o instanceof THREE.Mesh)&&!(o instanceof THREE.LineSegments))return;o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose();});
  this.pieces.delete(id);
 }
}
