import * as THREE from "three";
import type {ResourceNodeSnapshot} from "../network/MultiplayerClient";
interface Visual{root:THREE.Group;snapshot:ResourceNodeSnapshot;}
export class ResourceNodeView{
 private readonly visuals=new Map<string,Visual>();
 constructor(private readonly scene:THREE.Scene){}
 setNodes(nodes:ResourceNodeSnapshot[]):void{
  const seen=new Set<string>();
  for(const node of nodes){
   seen.add(node.id);let v=this.visuals.get(node.id);
   if(!v){
    const root=new THREE.Group();root.position.set(node.x,node.y-0.25,node.z);
    const color=node.type==="wood"?0x9a7049:node.type==="stone"?0x8c9da7:0x65c5d5;
    const mat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0.22,roughness:0.76,metalness:0.28});
    if(node.type==="wood"){
     for(let i=0;i<2;i++){const log=new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.22,1.25,8),mat);log.rotation.z=Math.PI/2;log.position.set((i-0.5)*0.34,0.24+i*0.16,0);root.add(log);}
     const leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(0.42,0),new THREE.MeshStandardMaterial({color:0x4c9b6b,roughness:0.9}));leaf.position.y=0.88;root.add(leaf);
    }else{
     const ore=new THREE.Mesh(new THREE.IcosahedronGeometry(0.58,1),mat);ore.position.y=0.55;ore.scale.set(1,1.25,0.9);root.add(ore);
     const shard=new THREE.Mesh(new THREE.OctahedronGeometry(0.27,0),mat);shard.position.set(0.45,0.37,0.18);root.add(shard);
    }
    const ring=new THREE.Mesh(new THREE.TorusGeometry(0.72,0.035,6,32),new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.6}));
    ring.rotation.x=Math.PI/2;ring.position.y=0.08;root.add(ring);this.scene.add(root);v={root,snapshot:node};this.visuals.set(node.id,v);
   }
   v.snapshot=node;v.root.visible=node.available;
  }
  for(const id of this.visuals.keys())if(!seen.has(id))this.remove(id);
 }
 nearest(pos:THREE.Vector3,max=4.8):ResourceNodeSnapshot|null{
  let best:ResourceNodeSnapshot|null=null,d=max;
  for(const v of this.visuals.values()){if(!v.root.visible)continue;const n=v.snapshot,dist=Math.hypot(pos.x-n.x,pos.z-n.z);if(dist<d){best=n;d=dist;}}
  return best;
 }
 dispose():void{for(const id of this.visuals.keys())this.remove(id);}
 private remove(id:string):void{
  const v=this.visuals.get(id);if(!v)return;this.scene.remove(v.root);
  v.root.traverse(o=>{if(!(o instanceof THREE.Mesh))return;o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose();});
  this.visuals.delete(id);
 }
}
